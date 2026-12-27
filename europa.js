// Motore atlante europeo modulare: caricamento pacchetti binari TMK1 su richiesta,
// cache LRU in memoria (tetto 12 MB) e sfondo europeo leggero sempre disponibile offline.
const BG_FLAG=0x8000
const MAPS_CACHE='tamariki-maps-v1'
const MAX_GRID_RAM=12*1024*1024

function decodeRLEBytes(bytes,size){
 const grid=new Uint8Array(size)
 let p=0
 for(let i=0;i<bytes.length;i+=2){
  const end=p+bytes[i]
  grid.fill(bytes[i+1],p,end);p=end
 }
 if(p!==size)throw Error('Griglia geografica incompleta')
 return grid
}
function decodeGrid(data,size){
 const runs=atob(data),grid=new Uint8Array(size)
 let p=0
 for(let i=0;i<runs.length;i+=2){
  const end=p+runs.charCodeAt(i)
  grid.fill(runs.charCodeAt(i+1),p,end);p=end
 }
 if(p!==size)throw Error('Griglia geografica incompleta')
 return grid
}

const countries=Object.fromEntries(Object.entries(atlasCatalog.countries).map(([c,v])=>[c,v.name]))
const atlasRegions={}
const regionCountryMap={}
const regionZoomLimit={}
for(const [id,[name,a,b,c,e,cc,zlim]] of Object.entries(atlasCatalog.regions)){
 const n=+id
 atlasRegions[n]=[name,a,b,c,e]
 regionCountryMap[n]=cc
 regionZoomLimit[n]=zlim
}
function countryOf(id){
 return regionCountryMap[id]||''
}
function zoomLimit(id){
 return regionZoomLimit[id]||(id>=34?9:2.6)
}

const majorCities=new Set()
const fineDetail=new Set()
const labelOffsets={}

// Registro pacchetti caricati e cache LRU delle griglie decodificate.
const Atlas=(()=>{
 const loaded=new Map() // packId -> pack object
 const inflight=new Map() // packId -> Promise
 const lru=[] // [{id, bytes}] in ordine di uso (più recente in coda)
 const microPolys=[] // [{id, ring, l, r, t, b, packId}]
 const regionPolys=new Map() // regionId -> [{ring, l, r, t, b}]
 const countryCodeToPack=Object.fromEntries(Object.entries(atlasCatalog.countries).map(([c,v])=>[c,v.pack]))
 let decodedBytes=0
 const cachedCities=new Map()
 let placesCache=null
 let pinnedPacks=new Set()

 function touchLRU(pack){
  const idx=lru.findIndex(e=>e.id===pack.id)
  if(idx>=0)lru.splice(idx,1)
  if(pack.grid)lru.push({id:pack.id,bytes:pack.grid.byteLength})
 }
 function evictIfNeeded(){
  while(decodedBytes>MAX_GRID_RAM&&lru.length>1){
   const victimIdx=lru.findIndex(e=>!pinnedPacks.has(e.id))
   if(victimIdx<0)break
   const [{id}]=lru.splice(victimIdx,1)
   const pack=loaded.get(id)
   if(pack?.grid){
    decodedBytes-=pack.grid.byteLength
    pack.grid=null
    if(pack.terrain){decodedBytes-=pack.terrain.byteLength;pack.terrain=null}
   }
  }
 }
 function getGrid(pack){
  if(!pack||!pack.W||!pack.H)return null
  if(!pack.grid){
   pack.grid=decodeRLEBytes(pack.idsRle,pack.W*pack.H)
   decodedBytes+=pack.grid.byteLength
   if(!pack.meta.packed&&pack.terRle.length){
    pack.terrain=decodeRLEBytes(pack.terRle,pack.W*pack.H)
    decodedBytes+=pack.terrain.byteLength
   }
   touchLRU(pack)
   evictIfNeeded()
  }else touchLRU(pack)
  return pack.grid
 }
 function pin(ids){pinnedPacks=new Set(ids)}
 function withFlags(pack,fn){
  if(!pack)return fn(null)
  if(!pack.flgRle||!pack.flgRle.length)return fn(null)
  const grid=decodeRLEBytes(pack.flgRle,pack.W*pack.H)
  return fn(grid)
 }
 function parseTMK1(buffer){
  const view=new DataView(buffer)
  if(view.byteLength<20||view.getUint8(0)!==84||view.getUint8(1)!==77||view.getUint8(2)!==75||view.getUint8(3)!==49)
   throw Error('Pacchetto geografico non valido')
  const metaLen=view.getUint32(4,true)
  const idsLen=view.getUint32(8,true)
  const terLen=view.getUint32(12,true)
  const flgLen=view.getUint32(16,true)
  const raw=new Uint8Array(buffer)
  let off=20
  const meta=JSON.parse(new TextDecoder().decode(raw.subarray(off,off+metaLen)));off+=metaLen
  const idsRle=raw.subarray(off,off+idsLen);off+=idsLen
  const terRle=raw.subarray(off,off+terLen);off+=terLen
  const flgRle=raw.subarray(off,off+flgLen)
  const pack={
   id:meta.id,meta,W:meta.W,H:meta.H,ox:meta.ox,oy:meta.oy,
   idMap:new Uint16Array(meta.idMap),
   packed:meta.packed!==false,
   countries:new Set(meta.countries||[]),
   idsRle,terRle,flgRle,
   grid:null,terrain:null,
   bbox:atlasCatalog.packs[meta.id]?.bbox||[-180,-90,180,90],
   polyBboxes:[]
  }
  if(meta.polys){
   for(const [rid,polys] of Object.entries(meta.polys)){
    const id=+rid
    const isMicro=!!(meta.micro&&meta.micro[rid])
    const items=[]
    for(const rings of polys){
     const outer=rings[0]
     let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity
     for(const [x,y] of outer){if(x<l)l=x;if(x>r)r=x;if(y>t)t=y;if(y<b)b=y}
     const entry={id,rings,l,r,t,b,packId:pack.id}
     items.push(entry)
     if(isMicro)microPolys.push(entry)
     else pack.polyBboxes.push(entry)
    }
    regionPolys.set(id,items)
   }
  }
  return pack
 }
 function registerPackBuffer(packId,buffer){
  if(loaded.has(packId))return loaded.get(packId)
  const pack=parseTMK1(buffer)
  loaded.set(packId,pack)
  cachedCities.delete(packId)
  const {cities,offsets,major,fine}=pack.meta
  if(cities&&typeof centriItalia!=='undefined'){
   for(const [rid,list] of Object.entries(cities))centriItalia[+rid]=list
  }
  if(offsets)Object.assign(labelOffsets,offsets)
  if(major)for(const n of major)majorCities.add(n)
  if(fine)for(const n of fine)fineDetail.add(n)
  placesCache=null
  return pack
 }
 function packUrl(packId){
  const info=atlasCatalog.packs[packId]
  if(!info)return null
  return info.file+(info.core?'':'?v='+info.ver)
 }
 async function ensurePack(packId,saveOffline=false){
  if(!packId||!atlasCatalog.packs[packId])return {ok:false,missing:true}
  if(loaded.has(packId)&&!saveOffline)return {ok:true,pack:loaded.get(packId)}
  if(inflight.has(packId))return inflight.get(packId)
  const promise=(async()=>{
   try{
    const info=atlasCatalog.packs[packId]
    const url=packUrl(packId)
    if(typeof navigator!=='undefined'&&navigator.onLine===false){
     // Offline: leggi solo dalla Cache Storage locale senza tentare richieste di rete.
     if(typeof caches==='undefined')return {ok:false,offline:true}
     const abs=new URL(url,location.href).href
     const hit=info.core?await caches.match(abs):await (await caches.open(MAPS_CACHE)).match(abs)
     if(!hit)return {ok:false,offline:true}
     const pack=registerPackBuffer(packId,await hit.arrayBuffer())
     return {ok:true,pack}
    }
    const res=await fetch(url,{credentials:'omit'})
    if(!res.ok)return {ok:false,offline:!navigator.onLine,status:res.status}
    if(loaded.has(packId))return {ok:true,pack:loaded.get(packId)}
    const buf=await res.arrayBuffer()
    const pack=registerPackBuffer(packId,buf)
    return {ok:true,pack}
   }catch{
    return {ok:false,offline:true}
   }finally{inflight.delete(packId)}
  })()
  inflight.set(packId,promise)
  return promise
 }
 function packsForBounds(lonMin,latMin,lonMax,latMax){
  const out=[]
  for(const [id,info] of Object.entries(atlasCatalog.packs)){
   const [a,b,c,d]=info.bbox
   if(lonMax>=a&&lonMin<=c&&latMax>=b&&latMin<=d)out.push(id)
  }
  return out
 }
 function packsForPoints(points){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
  for(const p of points){
   if(!p)continue
   if(p[0]<l)l=p[0];if(p[0]>r)r=p[0]
   if(p[1]<b)b=p[1];if(p[1]>t)t=p[1]
  }
  if(!Number.isFinite(l))return []
  return packsForBounds(l,b,r,t)
 }
 // I rettangoli nazionali comprendono ampie zone fra territori separati
 // (es. Francia continentale e Corsica). Incrocia singole aree e porzioni
 // contigue della traccia, senza creare ponti fra segmenti GPS separati.
 const regionsByPack=new Map()
 for(const [rid,[,l,t,r,b]] of Object.entries(atlasRegions)){
  const pid=packForRegion(+rid)
  if(!regionsByPack.has(pid))regionsByPack.set(pid,[])
  regionsByPack.get(pid).push([l,t,r,b])
 }
 function packsForSegments(segments,extra=[]){
  const found=new Set()
  function include(seg,start,end){
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=start;i<end;i++){
    if(!seg[i])continue
    const [x,y]=worldPoint(seg[i])
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
   if(!Number.isFinite(l))return
   for(const [pid,areas] of regionsByPack){
    if(!found.has(pid)&&areas.some(([x,y,u,v])=>l<=u+1&&r>=x-1&&t<=v+1&&b>=y-1))found.add(pid)
   }
  }
  for(const seg of segments||[])for(let i=0;i<seg.length;i+=64)
   include(seg,i,Math.min(i+65,seg.length))
  for(let i=0;i<extra.length;i++)include(extra,i,i+1)
  return [...found]
 }
 async function ensurePacks(packIds){
  const unique=[...new Set(packIds.filter(Boolean))]
  const results=await Promise.all(unique.map(ensurePack))
  return {
   ok:results.every(r=>r.ok),
   missing:unique.filter((_,i)=>!results[i].ok),
   loaded:unique.filter((_,i)=>results[i].ok)
  }
 }
 function ensurePacksForBounds(lonMin,latMin,lonMax,latMax){
  return ensurePacks(packsForBounds(lonMin,latMin,lonMax,latMax))
 }
 function ensurePacksForRide(ride){
  const extra=[ride.from?.coords,ride.to?.coords,...(ride.stops||[]).map(s=>s.coords)]
  return ensurePacks(packsForSegments(ride.segments,extra))
 }
 function ensurePacksForSegments(segments,extra=[]){
  return ensurePacks(packsForSegments(segments,extra))
 }
 async function cachedPackIds(){
  const set=new Set(['it'])
  if(typeof caches==='undefined')return set
  try{
   const cache=await caches.open(MAPS_CACHE)
   const keys=await cache.keys()
   for(const [id,info] of Object.entries(atlasCatalog.packs)){
    if(info.core){set.add(id);continue}
    const target=new URL(packUrl(id),location.href).href
    if(keys.some(req=>req.url===target))set.add(id)
   }
  }catch{}
  return set
 }
 // Ricostruisce solo i nomi dai metadati TMK1 già salvati. Non registra
 // poligoni o griglie e non esegue richieste di rete al riavvio.
 async function indexCachedPlaces(){
  if(typeof caches==='undefined')return
  const ids=await cachedPackIds()
  for(const id of ids){
   if(atlasCatalog.packs[id].core||loaded.has(id))continue
   try{
    const cache=await caches.open(MAPS_CACHE)
    const hit=await cache.match(new URL(packUrl(id),location.href).href)
    if(!hit)continue
    const blob=await hit.blob()
    const header=new DataView(await blob.slice(0,20).arrayBuffer())
    if(header.getUint32(0)!==0x544d4b31)continue
    const meta=JSON.parse(await blob.slice(20,20+header.getUint32(4,true)).text())
    if(meta.id===id&&meta.cities&&!loaded.has(id)){
     cachedCities.set(id,meta.cities)
     placesCache=null
    }
   }catch{ /* Un pacchetto illeggibile non deve bloccare il diario. */ }
  }
 }
 async function deleteCachedPack(packId){
  const info=atlasCatalog.packs[packId]
  if(!info||info.core)return false
  if(typeof caches!=='undefined'){
   try{
    const cache=await caches.open(MAPS_CACHE)
    const base=new URL(info.file,location.href).href
    for(const req of await cache.keys()){
     if(req.url===base||req.url.startsWith(base+'?'))await cache.delete(req)
    }
   }catch{}
  }
  if(cachedCities.delete(packId))placesCache=null
  const pack=loaded.get(packId)
  if(pack){
   if(pack.grid){decodedBytes-=pack.grid.byteLength;pack.grid=null}
   if(pack.terrain){decodedBytes-=pack.terrain.byteLength;pack.terrain=null}
   const idx=lru.findIndex(e=>e.id===packId)
   if(idx>=0)lru.splice(idx,1)
   for(const rid of Object.keys(pack.meta.regions||{})){
    if(typeof centriItalia!=='undefined')delete centriItalia[+rid]
    regionPolys.delete(+rid)
   }
   for(let i=microPolys.length-1;i>=0;i--)if(microPolys[i].packId===packId)microPolys.splice(i,1)
   loaded.delete(packId)
   placesCache=null
  }
  return true
 }
 function places(){
  if(placesCache)return placesCache
  const out=[],seen=new Set()
  if(typeof centriItalia!=='undefined'){
   for(let r=1;r<centriItalia.length;r++){
    const group=centriItalia[r]
    if(!group)continue
    const cc=countryOf(r)
    for(const [name,lon,lat] of group){
     seen.add(r+':'+name)
     out.push({name,coords:[lon,lat],region:r,country:cc,source:'catalogo'})
    }
   }
  }
  for(const cities of cachedCities.values())for(const [rid,list] of Object.entries(cities)){
   const region=+rid
   for(const [name,lon,lat] of list){
    seen.add(region+':'+name)
    out.push({name,coords:[lon,lat],region,country:countryOf(region),source:'catalogo'})
   }
  }
  for(const [r,name,lon,lat] of atlasCatalog.coreCities){
   if(seen.has(r+':'+name))continue
   out.push({name,coords:[lon,lat],region:r,country:countryOf(r),source:'catalogo'})
  }
  out.sort((a,b)=>a.name.localeCompare(b.name,'it'))
  return placesCache=out
 }
 function isLoaded(packId){return loaded.has(packId)}
 function packForCountry(cc){return countryCodeToPack[cc]||''}
 function packForRegion(id){return packForCountry(countryOf(id))}
 function isCountryLoaded(cc){return loaded.has(packForCountry(cc))}
 function loadedPacks(){return [...loaded.values()]}
 function getPack(packId){return loaded.get(packId)||null}
 function getRegionPolys(id){return regionPolys.get(id)||null}
 function getMicroPolys(){return microPolys}
 function memoryStats(){
  return {decodedBytes,lru:lru.map(e=>e.id),loaded:[...loaded.keys()]}
 }
 return {
  parseTMK1,registerPackBuffer,ensurePack,ensurePacks,ensurePacksForBounds,
  ensurePacksForRide,ensurePacksForSegments,packsForBounds,packsForSegments,
  indexCachedPlaces,cachedPackIds,deleteCachedPack,getGrid,withFlags,pin,places,
  isLoaded,isCountryLoaded,packForCountry,packForRegion,loadedPacks,getPack,
  getRegionPolys,getMicroPolys,memoryStats,packUrl
 }
})()

function pointInRings(x,y,rings){
 let inside=false
 for(let r=0;r<rings.length;r++){
  const ring=rings[r]
  for(let i=1;i<ring.length;i++){
   const [a,c]=ring[i-1],[u,v]=ring[i]
   if((c>y)!==(v>y)&&x<a+(u-a)*(y-c)/(v-c))inside=!inside
  }
 }
 return inside
}
function microRegion(lon,lat){
 for(const {id,rings,l,r,t,b} of Atlas.getMicroPolys()){
  if(lon<l||lon>r||lat>t||lat<b)continue
  if(pointInRings(lon,lat,rings))return id
 }
 return 0
}
function polyRegion(lon,lat){
 for(const pack of Atlas.loadedPacks()){
  if(!pack.polyBboxes.length)continue
  const [a,b,c,d]=pack.bbox
  if(lon<a||lon>c||lat<b||lat>d)continue
  for(const {id,rings,l,r,t,b:bot} of pack.polyBboxes){
   if(lon<l||lon>r||lat>t||lat<bot)continue
   if(pointInRings(lon,lat,rings))return id
  }
 }
 return 0
}
function samplePackCell(pack,x,y){
 const lx=x-pack.ox,ly=y-pack.oy
 if(lx<0||ly<0||lx>=pack.W||ly>=pack.H)return 0
 const grid=Atlas.getGrid(pack)
 if(!grid)return 0
 const idx=ly*pack.W+lx
 if(pack.packed){
  const v=grid[idx]
  if(v<8)return 0
  return pack.idMap[v>>3]*8+(v&7)
 }
 const localId=grid[idx]
 if(!localId)return 0
 return pack.idMap[localId]*8+(pack.terrain?pack.terrain[idx]:2)
}
function nationalCell(x,y,baseOnly=false){
 const packs=Atlas.loadedPacks()
 // I pack con poligoni/confini (CH, AT, SI) hanno precedenza sui margini 1 km di IT/FR.
 for(const pass of [0,1]){
  for(const pack of packs){
   if(!pack.W)continue
   const isFine=pack.polyBboxes.length>0
   if((pass===0)!==isFine)continue
   if(baseOnly&&isFine)continue
   const v=samplePackCell(pack,x,y)
   if(v)return v
  }
 }
 return 0
}
function atlasRegion(lon,lat){
 const micro=microRegion(lon,lat)
 if(micro)return micro
 const poly=polyRegion(lon,lat)
 if(poly)return poly
 const [x,y]=worldPoint([lon,lat])
 return nationalCell(Math.round(x),Math.round(y),true)>>3
}
function atlasCountry(lon,lat){
 return countryOf(atlasRegion(lon,lat))
}

function euData(){
 const eu=geoEuropa
 eu.grid??=decodeGrid(eu.land,eu.W*eu.H)
 eu.surface??=decodeGrid(eu.terrain,eu.W*eu.H)
 // Libera le stringhe Base64 una volta decodificate.
 eu.land='';eu.terrain=''
 return eu
}
function euCountryAt(lon,lat){
 const eu=euData()
 const [x,y]=worldPoint([lon,lat])
 const cx=Math.round(eu.x0+x/6),cy=Math.round(eu.y0+y/6.5)
 const pick=(i,j)=>i>=0&&j>=0&&i<eu.W&&j<eu.H?eu.iso[eu.grid[j*eu.W+i]]||'':''
 const direct=pick(cx,cy)
 if(direct)return direct
 // Piccolo margine costiero (~6 km) per punti GPS lungo riva.
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const cc=pick(cx+dx,cy+dy)
  if(cc)return cc
 }
 return ''
}
function inEurope(lon,lat){
 const [a,b,c,d]=atlasCatalog.euBounds
 if(lon<a||lon>c||lat<b||lat>d)return false
 if(atlasRegion(lon,lat))return true
 const cc=euCountryAt(lon,lat)
 return !!cc&&!!countries[cc]
}

function atlasSampler(){
 const eu=euData()
 const land=eu.grid,terrain=eu.surface,iso=eu.iso
 const packs=Atlas.loadedPacks().filter(p=>p.W>0)
 // Ordina i pack con confini fini prima dei grandi pack 1 km (IT/FR).
 packs.sort((a,b)=>(b.polyBboxes.length>0?1:0)-(a.polyBboxes.length>0?1:0))
 const loadedIso=new Set()
 for(const p of Atlas.loadedPacks())for(const cc of p.countries)loadedIso.add(cc)

 return (x,y)=>{
  for(let p=0;p<packs.length;p++){
   const pack=packs[p],lx=x-pack.ox,ly=y-pack.oy
   if(lx>=0&&ly>=0&&lx<pack.W&&ly<pack.H){
    const grid=Atlas.getGrid(pack),idx=ly*pack.W+lx
    if(pack.packed){
     const v=grid[idx]
     if(v>=8)return pack.idMap[v>>3]*8+(v&7)
    }else{
     const id=grid[idx]
     if(id)return pack.idMap[id]*8+(pack.terrain?pack.terrain[idx]:2)
    }
   }
  }
  const i=Math.round(eu.x0+x/6),j=Math.round(eu.y0+y/6.5)
  if(i<0||j<0||i>=eu.W||j>=eu.H)return 0
  const n=j*eu.W+i,r=land[n]
  if(!r||loadedIso.has(iso[r])){
   // Dove c'è il dettaglio nazionale, la costa dettagliata ha precedenza sul campione europeo;
   // conserva comunque la terraferma residua dei pack (celle 1..7) tra costa NE e GISCO.
   for(let p=0;p<packs.length;p++){
    const pack=packs[p],lx=x-pack.ox,ly=y-pack.oy
    if(lx>=0&&ly>=0&&lx<pack.W&&ly<pack.H&&Atlas.getGrid(pack)[ly*pack.W+lx])return 2
   }
   return 0
  }
  return BG_FLAG|(r<<3)|terrain[n]
 }
}

function rideRegions(points,segments){
 const regions=new Set(points.map(p=>p.region).filter(Boolean))
 const {west,north,sx,sy}=ATLAS_WORLD
 for(const seg of segments)for(const [i,p] of seg.entries()){
  const [x,y]=worldPoint(p),[a,b]=worldPoint(seg[i-1]||p)
  const steps=Math.max(1,Math.ceil(4*Math.hypot(x-a,y-b)))
  for(let j=1;j<=steps;j++){
   const r=j===steps?atlasRegion(...p):atlasRegion(west+(a+(x-a)*j/steps)/sx,north-(b+(y-b)*j/steps)/sy)
   if(r)regions.add(r)
  }
 }
 return [...regions]
}

function nationBounds(code){
 const rows=Object.entries(atlasRegions).filter(([id])=>countryOf(+id)===code)
 const edge=(i,fn)=>fn(...rows.map(([,row])=>row[i]))
 return {a:edge(1,Math.min),b:edge(2,Math.min),c:edge(3,Math.max),e:edge(4,Math.max),
  single:rows.length===1?Number(rows[0][0]):0}
}
function flag(canvas,code){
 const ctx=canvas.getContext('2d')
 const white='#fff8e4',red='#dc3746',blue='#24469c',gold='#ffc63d',black='#2b2330',sky='#57b4e4',green='#139066'
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const colors={IT:[green,white,red],FR:[blue,white,red],AT:[red,white,red],SI:[white,blue,red],
  SM:[white,'#73c6df'],LI:[blue,red],MC:[red,white],VA:[gold,white],CH:[red],
  DE:[black,red,gold],BE:[black,gold,red],NL:[red,white,blue],LU:[red,white,sky],
  ES:[red,gold,gold,red],PT:[green,red],AD:[blue,gold,red],
  GB:[blue],IE:[green,white,'#ee7f36'],
  HR:[red,white,blue],HU:[red,white,green],RS:[red,blue,white],
  BA:[blue],ME:[red],AL:[red],MK:[red],XK:[blue],GR:[blue],MT:[white,red],CY:[white],
  CZ:[white,red],SK:[white,blue,red],PL:[white,red],RO:[blue,gold,red],BG:[white,green,red],
  DK:[red],NO:[red],SE:[blue],FI:[white],IS:[blue],
  EE:[sky,black,white],LV:['#9e2a3b',white,'#9e2a3b'],LT:[gold,green,red]}[code]||[blue,white]
 if(code==='PT'){rect(green,0,0,10,18);rect(red,10,0,14,18);rect(gold,7,6,6,6);rect(red,8,7,4,4);rect(white,9,8,2,2)}
 else if(code==='GB'){
  rect(blue,0,0,24,18)
  for(let i=0;i<18;i++){
   const x=Math.round(i*24/18)
   rect(white,x-2,i,5,1);rect(white,21-x,i,5,1)
   rect(red,x-1,i,2,1);rect(red,23-x,i,2,1)
  }
  rect(white,9,0,6,18);rect(white,0,6,24,6)
  rect(red,10,0,4,18);rect(red,0,7,24,4)
 }
 else if(code==='GR'){
  for(let i=0;i<9;i++)rect(i%2?white:blue,0,i*2,24,2)
  rect(blue,0,0,10,10);rect(white,4,0,2,10);rect(white,0,4,10,2)
 }
 else if(code==='BA'){
  rect(blue,0,0,24,18)
  for(let i=0;i<18;i++){
   const w=Math.max(0,14-Math.round(i*14/18))
   if(w)rect(gold,6+14-w,i,w,1)
  }
  for(let i=0;i<6;i++)rect(white,4+i*2,1+i*3,2,2)
 }
 else if(code==='MK'){
  rect(red,0,0,24,18)
  rect(gold,0,8,24,2);rect(gold,11,0,2,18)
  for(let i=0;i<18;i++){
   const x=Math.round(i*24/18)
   rect(gold,x-1,i,2,1);rect(gold,23-x,i,2,1)
  }
  rect(red,9,6,6,6);rect(gold,10,7,4,4)
 }
 else if(code==='LV'){rect('#9e2a3b',0,0,24,7);rect(white,0,7,24,4);rect('#9e2a3b',0,11,24,7)}
 else colors.forEach((c,i)=>{
  if(['IT','FR','VA','BE','AD','IE','MT','RO'].includes(code))rect(c,i*24/colors.length,0,24/colors.length,18)
  else rect(c,0,i*18/colors.length,24,18/colors.length)
 })
 if(code==='ES'){rect(red,5,6,4,5);rect(gold,6,5,2,2);rect(white,6,7,2,3)}
 if(code==='AD'){rect(red,10,7,4,4);rect(gold,11,8,2,2)}
 if(code==='CH'){rect(white,10,3,4,12);rect(white,6,7,12,4)}
 if(code==='LI'){rect(gold,3,3,6,4);rect(blue,4,3,1,2);rect(blue,7,3,1,2)}
 if(code==='SI'){rect(blue,4,3,5,6);rect(white,5,6,3,2);rect(white,6,5,1,1)}
 if(code==='SM'){rect('#20855b',9,7,6,5);rect(gold,10,5,4,2);rect(white,10,7,4,4)}
 if(code==='VA'){rect(red,16,6,4,2);rect(gold,17,8,2,5)}
 if(code==='HR'){
  rect(sky,9,4,6,2)
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)rect((x+y)%2?white:red,9+x*2,6+y*2,2,2)
 }
 if(code==='RS'){rect(gold,6,5,4,2);rect(red,6,7,4,5);rect(white,7,8,2,3)}
 if(code==='ME'){rect(gold,0,0,24,1);rect(gold,0,17,24,1);rect(gold,0,0,1,18);rect(gold,23,0,1,18);rect(gold,9,6,6,6);rect(sky,11,8,2,2)}
 if(code==='AL'){rect(black,10,5,4,8);rect(black,7,6,3,4);rect(black,14,6,3,4);rect(black,9,4,2,2);rect(black,13,4,2,2);rect(black,9,13,2,2);rect(black,13,13,2,2)}
 if(code==='XK'){
  for(const [x,y] of [[7,4],[9,3],[11,2],[13,2],[15,3],[17,4]])rect(white,x,y,1,1)
  rect(gold,10,7,4,5);rect(gold,9,9,6,3);rect(gold,11,12,2,2)
 }
 if(code==='MT'){rect('#c9c4be',3,3,3,1);rect('#c9c4be',4,2,1,3)}
 if(code==='CY'){rect('#d88228',7,7,8,4);rect('#d88228',9,6,5,2);rect('#d88228',15,5,3,2);rect(green,8,13,8,1);rect(green,10,12,4,1)}
 if(code==='CZ'){for(let i=0;i<9;i++){const w=Math.round((i+1)*12/9);rect(blue,0,i,w,1);rect(blue,0,17-i,w,1)}}
 if(code==='SK'){rect(white,4,4,6,10);rect(red,5,5,4,8);rect(blue,5,11,4,2);rect(white,6,6,2,1);rect(white,5,8,4,1);rect(white,6,5,1,6)}
 if(code==='DK'){rect(white,7,0,3,18);rect(white,0,7,24,3)}
 if(code==='SE'){rect(gold,7,0,3,18);rect(gold,0,7,24,3)}
 if(code==='FI'){rect(blue,7,0,4,18);rect(blue,0,7,24,4)}
 if(code==='NO'){rect(white,6,0,5,18);rect(white,0,6,24,5);rect(blue,7,0,3,18);rect(blue,0,7,24,3)}
 if(code==='IS'){rect(white,6,0,5,18);rect(white,0,6,24,5);rect(red,7,0,3,18);rect(red,0,7,24,3)}
}
function chooseNation(active,choose){
 const dialog=document.createElement('dialog')
 dialog.className='nations'
 dialog.setAttribute('aria-label','Scegli stato')
 dialog.innerHTML='<header><h2>Scegli stato</h2><button aria-label="Chiudi">×</button></header><div></div><small>Confini amministrativi © EuroGeographics</small>'
 dialog.querySelector('button').onclick=()=>dialog.close()
 for(const [code,name] of Object.entries(countries)){
  const btn=document.createElement('button')
  btn.dataset.country=code
  btn.setAttribute('aria-pressed',String(active===code))
  btn.innerHTML='<canvas width="24" height="18"></canvas><span>'+name+'</span>'
  flag(btn.firstChild,code)
  btn.onclick=()=>{dialog.close();choose(code)}
  dialog.querySelector('div').append(btn)
 }
 Atlas.cachedPackIds().then(cached=>{
  if(!dialog.isConnected)return
  for(const btn of dialog.querySelectorAll('[data-country]')){
   const pid=Atlas.packForCountry(btn.dataset.country)
   if(cached.has(pid))btn.dataset.offline='1'
  }
 })
 dialog.onclose=()=>dialog.remove()
 document.querySelector('main').append(dialog)
 dialog.showModal()
 return dialog
}
