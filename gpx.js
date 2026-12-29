// Importazione locale. Conserviamo la geometria e i dati riepilogativi,
// senza salvare il file originale, le estensioni o i sensori personali.
const GPX=(()=>{
 const maxBytes=16*1024*1024,maxPoints=100000
 function checkSize(bytes){
  if(!bytes)throw Error('Il file è vuoto.')
  if(bytes>maxBytes)throw Error('File troppo grande. Importa una traccia fino a 16 MB.')
 }
 function timestamp(value){
  if(!value)return null
  const match=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(Z|[+-]\d\d:\d\d)?$/i.exec(value)
  const ms=Date.parse(value)
  if(!match||!Number.isFinite(ms)||new Date(match[1]).toISOString().slice(0,10)!==match[1])
   throw Error('Data o ora GPX non valida.')
  // Senza fuso non possiamo dedurre un istante esatto.
  return match[3]?ms:null
 }
 function number(value){
  const text=value?.trim()
  return text&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)?Number(text):NaN
 }
 function parse(xml){
  if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(xml))throw Error('Il GPX contiene riferimenti XML non supportati.')
  const doc=new DOMParser().parseFromString(xml,'application/xml')
  const root=doc.documentElement
  if(root.localName!=='gpx'||doc.getElementsByTagNameNS('*','parsererror').length)
   throw Error('File GPX non valido. Controlla il formato del file.')
  const ns=root.namespaceURI
  if(ns&&!/^https?:\/\/www\.topografix\.com\/GPX\/1\/[01]\/?$/.test(ns))throw Error('Formato GPX non supportato.')
  function* children(el,name){
   for(let c=el.firstElementChild;c;c=c.nextElementSibling)
    if(c.localName===name&&c.namespaceURI===ns)yield c
  }
  const value=(el,name)=>children(el,name).next().value?.textContent.trim()
  const tracks=[]
  let count=0
  for(const trk of children(root,'trk')){
   const segments=[]
   for(const seg of children(trk,'trkseg')){
    const points=[]
    for(const node of children(seg,'trkpt')){
     if(++count>maxPoints)throw Error('La traccia supera i 100.000 punti. Suddividila prima di importarla.')
     const lon=number(node.getAttribute('lon')),lat=number(node.getAttribute('lat'))
     if(!(Math.abs(lon)<=180&&Math.abs(lat)<=90))throw Error('Coordinate GPS mancanti o non valide.')
     const ele=number(value(node,'ele'))
     points.push({coords:[lon,lat],time:timestamp(value(node,'time')),ele:Number.isFinite(ele)?ele:null})
    }
    if(points.length)segments.push(points)
   }
   if(segments.length)tracks.push(segments)
  }
  if(!tracks.length)throw Error('Nessuna traccia GPS. Esporta la pedalata registrata, non il percorso pianificato.')
  return tracks
 }
 function summarize(samples){
  let lastTime=null,meters=0
  for(const seg of samples)for(const [i,p] of seg.entries()){
   if(p.time!==null){
    if(lastTime!==null&&p.time<lastTime)throw Error('I punti GPS non sono in ordine cronologico.')
    lastTime=p.time
   }
   if(i)meters+=haversine(seg[i-1].coords,p.coords)
  }
  if(Math.round(meters)<1)throw Error('La traccia non contiene spostamenti sufficienti.')
  const segments=samples.map(seg=>seg.map(p=>p.coords))
  const start=samples[0][0].time,end=samples.at(-1).at(-1).time
  return {segments,estimatedMeters:Math.round(meters),declaredMeters:null,
   recordedStart:start,recordedEnd:end===start?null:end,speedWindowMs:SPEED_WINDOW_MS,...gpxStats(samples,haversine)}
 }
 function nearest(coords,index){
  let best=Infinity,near
  for(const {place} of index){
   const dx=(place.coords[0]-coords[0])*.73,dy=place.coords[1]-coords[1]
   const score=dx*dx+dy*dy
   if(score<best){best=score;near=place}
  }
  const within=near&&haversine(coords,near.coords)<=5000
  const name=within?near.name:coords.map(x=>x.toFixed(3)).reverse().join(', ')
  const region=atlasRegion(...coords)||(within&&best<.004?near.region:0)
  const country=countryOf(region)||euCountryAt(...coords)||''
  return {name,coords,region,country,source:'gpx',rawLabel:!within}
 }
 function prepare(samples,index){
  const stats=summarize(samples),{segments}=stats
  const from=nearest(segments[0][0],index),to=nearest(segments.at(-1).at(-1),index)
  if(segments.some(seg=>seg.some(p=>!inEurope(p[0],p[1]))))
   throw Error('La traccia è fuori dalla mappa disponibile.')
  const needed=Atlas.packsForSegments(segments,[from.coords,to.coords])
  const missingPacks=needed.filter(id=>!Atlas.isLoaded(id))
  const regions=rideRegions([from,to],segments)
  const geoPending=missingPacks.length>0
  if(!regions.length&&!geoPending)throw Error('La traccia è fuori dalla mappa disponibile.')
  return {...stats,from,to,regions,geoPending,stops:[],source:'gpx',kind:'gpx',tripId:null,
   id:crypto.randomUUID(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone}
 }
 function duplicate(a,b){
  if(a.kind!=='gpx'||b.kind!=='gpx'||a.id===b.id)return false
  if(a.recordedStart!=null&&b.recordedStart!=null&&a.recordedStart!==b.recordedStart)return false
  if(a.segments.length!==b.segments.length)return false
  return a.segments.every((s,i)=>s.length===b.segments[i].length&&s.every((p,j)=>
   p.every((v,k)=>Math.round(v*1e6)===Math.round(b.segments[i][j][k]*1e6))))
 }
 return {checkSize,timestamp,parse,summarize,nearest,prepare,duplicate}
})()
