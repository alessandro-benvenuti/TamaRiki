// Motore di impaginazione e disegno dell'atlante su Canvas (ImageData + poligoni scanline).
const LITTLE_ENDIAN=new Uint32Array(new Uint8Array([1,0,0,0]).buffer)[0]===1
function hex32(hex){
 const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255
 return LITTLE_ENDIAN?(0xff000000|b<<16|g<<8|r)>>>0:(r<<24|g<<16|b<<8|0xff)>>>0
}
const PAL_DEEP=hex32('#256595'),PAL_SEA=hex32('#358faf'),PAL_SHOAL=hex32('#58c5c6'),PAL_SURF=hex32('#c1f3db')
const PAL_SAND=hex32('#ffd78a'),PAL_INK=hex32('#3e3044'),PAL_WALL=hex32('#ffe1a1')
const PAL_ACTIVE=new Uint32Array(['#256595','#358faf','#bdd65f','#c6da73','#9dcf5b','#82b756','#969966','#908381'].map(hex32))
const PAL_MUTED=new Uint32Array(['#256595','#358faf','#a4b67a','#aebd79','#94ad78','#82a075','#8b987c','#808887'].map(hex32))
const PAL_BG_COAST=hex32('#d5ca87'),PAL_BG_A=hex32('#99ac72'),PAL_BG_B=hex32('#aaba7b')
const PAL_LAV_A=hex32('#9382b6'),PAL_LAV_B=hex32('#c6a9dc'),PAL_FIELD=hex32('#acc552')
const PAL_MICRO_A=hex32('#b4d768'),PAL_MICRO_B=hex32('#9db475')
const PAL_LAKE_RIM=hex32('#53bfca'),PAL_LAKE_A=hex32('#328bab'),PAL_LAKE_B=hex32('#2e80a8')
const PAL_CREST_RIM=hex32('#9ae5d5'),PAL_CREST_A=hex32('#a0edde'),PAL_CREST_B=hex32('#62c9d2')
const PAL_BORDER_WATER=hex32('#245d89'),PAL_BORDER_NAT=hex32('#624457')

function countryAspect(code){
 if(!code||!atlasCatalog.countries[code])return 1
 const {b,e}=nationBounds(code)
 const midLat=ATLAS_WORLD.north-((b+e)/2)/ATLAS_WORLD.sy
 return midLat>53.5?Math.min(1.85,.75/Math.cos(midLat*Math.PI/180)):1
}
function regionAspect(id){
 return id?countryAspect(countryOf(id)):1
}
function isSingleRegion(id){
 return !!(id&&atlasCatalog.countries[countryOf(id)]?.single===id)
}
function regionScale(id,W,H){
 const [,a,b,c,e]=atlasRegions[id]
 const z=zoomLimit(id),asp=regionAspect(id)
 const cap=isSingleRegion(id)?z/1.5:z>3?2.45:2.6
 return Math.min(cap,(W-24)/(c-a),(H-30)/((e-b)*asp))
}

function regionLayout(id,k,W,H){
 const list=centriItalia[id]
 if(!list||!list.length)return []
 const {west,north,sx,sy}=ATLAS_WORLD,fit=regionScale(id,W,H)
 const asp=regionAspect(id),ky=verticalScale(k,asp),fitY=verticalScale(fit,asp)
 const {round,abs,sign,max}=Math
 const all=k>=Math.min(zoomLimit(id),fit*1.42)
 const fine=k>=Math.min(zoomLimit(id),fit*2)
 const cc=countryOf(id)
 const places=list.filter(([name],i)=>{
  if(!i)return true
  if(fineDetail.has(name))return fine
  return all||k>=fit*.85&&majorCities.has(name)
 }).map(city=>{
  const [name,lon,lat]=city
  const gx=(lon-west)*sx,gy=(north-lat)*sy
  const [dx,dy,shift]=labelOffsets[name]||[0,0,0]
  const x=round(gx*k),y=round(gy*ky)
  const a=round(gx*fit)+dx,b=round(gy*fitY)+dy
  const w=italyNameWidth(mapCityLabel(name,cc)),lim=max(0,w-7)
  return {city,x,y,a,b,shift:Math.max(-lim,Math.min(lim,shift)),w}
 })
 function overlaps(p,q){
  const dy=p.b-q.b,dx=p.a-q.a
  return (abs(dy)<26&&abs(dx)<22)||
   (abs(dy)<16&&abs(dx+p.shift-q.shift)<p.w+q.w+2)||
   (abs(dy+16)<21&&abs(dx+p.shift)<p.w+12)||
   (abs(dy-16)<21&&abs(dx-q.shift)<q.w+12)
 }
 if(k<fit-1e-8){
  const placed=[]
  for(const p of places){
   p.a=p.x;p.b=p.y;p.shift=0
   const coversPoint=places.some(q=>q!==p&&(
    (abs(q.x-p.a)<14&&abs(q.y-p.b+6)<17)||
    (abs(q.x-p.a)<p.w+5&&abs(q.y-p.b-10)<12)
   ))
   p.compact=coversPoint||placed.some(q=>overlaps(p,q))
   if(!p.compact)placed.push(p)
  }
  return places
 }
 const ratio=k/fit,ratioY=ky/fitY
 for(const p of places){
  p.a=round(p.a*ratio);p.b=round(p.b*ratioY)
 }
 const [,westR,topR,eastR,botR]=atlasRegions[id]
 const margin=round((westR+eastR)*fit/2-W/2)
 // Gli offset del catalogo sono tarati su 268 pixel e sui nomi originali.
 // Safari può ridurre l'altezza utile e alcuni nomi italiani possono essere più larghi.
 // Risolvi solo eventuali collisioni o sforamenti nel mondo, senza toccare i piazzamenti validi.
 const top=round((topR+botR)*ky/2-H/2),left=margin
 const inside=p=>ratio>1.000001||(
  p.a+p.shift-p.w>left&&p.a+p.shift+p.w<left+W&&
  (H===268||(p.b-20>=top&&p.b+18<=top+H)))
 const fixed=[]
 for(const p of places){
  const valid=q=>inside(q)&&!fixed.some(other=>overlaps(q,other))
  if(!valid(p)){
   let best=Infinity,adjusted
   const q={...p},side=Math.min(20,p.w-7)
   for(const shift of new Set([p.shift,0,-side,side])){
    for(let dy=-64;dy<=64;dy++){
     const cost=dy*dy+.35*(shift-p.shift)**2
     if(cost>=best)continue
     for(let dx=-52;dx<=52;dx++){
      const score=cost+dx*dx
      if(score>=best)continue
      q.a=p.a+dx;q.b=p.b+dy;q.shift=shift
      if(valid(q)){best=score;adjusted=[q.a,q.b,shift]}
     }
    }
   }
   if(adjusted)[p.a,p.b,p.shift]=adjusted
  }
  fixed.push(p)
 }
 if(k<=fit+1e-8&&(H<268||all))return places
 const move=(p,field,goal)=>{
  if(p[field]===goal)return false
  const step=sign(goal-p[field])
  p[field]+=step
  const centre=p.a+p.shift-margin
  const clipped=ratio<=1.000001&&(centre<p.w+1||centre>W-p.w-1)
  if(!clipped&&!places.some(q=>p!==q&&overlaps(p,q)))return true
  p[field]-=step
  return false
 }
 const spread=all?max(0,3-2*ratio):0
 for(const p of places)p.desiredShift=round(p.shift*spread)
 let changed
 do{
  changed=false
  for(const p of places){
   changed=move(p,'shift',p.desiredShift)||changed
   changed=move(p,'a',p.x)||changed
   changed=move(p,'b',p.y)||changed
  }
 }while(changed)
 if(all){
  for(const p of places){
   let best=(p.a-p.x)**2+(p.b-p.y)**2
   if(best<225)continue
   const candidate={...p}
   const side=Math.min(15,p.w-7)
   for(const shift of [0,-side,side])for(let dy=-32;dy<=32;dy+=2){
    if(dy*dy>=best)continue
    for(let dx=-32;dx<=32;dx+=2){
     const score=dx*dx+dy*dy+shift*shift*.4
     if(score>=best)continue
     candidate.a=p.x+dx;candidate.b=p.y+dy;candidate.shift=shift
     if(places.some(q=>q!==p&&overlaps(candidate,q)))continue
     best=score;p.a=candidate.a;p.b=candidate.b;p.shift=shift
    }
   }
  }
 }
 return places
}

function shortLabel(name){
 return ({'Cherbourg-en-Cotentin':'Cherbourg','Saint-Denis':'St-Denis','Saint-Nazaire':'St-Nazaire','Saint-Tropez':'St-Tropez','Sarlat-la-Canéda':'Sarlat','Évry-Courcouronnes':'Évry','Bourg-en-Bresse':'Bourg','Le Puy-en-Velay':'Le Puy','Clermont-Ferrand':'Clermont','Chamonix-Mont-Blanc':'Chamonix','Charleville-Mézières':'Charleville','Châlons-en-Champagne':'Châlons','Digne-les-Bains':'Digne','Aix-en-Provence':'Aix','La Roche-sur-Yon':'La Roche','Lons-le-Saunier':'Lons','Saint-Étienne':'St-Étienne','Saint-Malo':'St-Malo','Saint-Brieuc':'St-Brieuc','Mont-de-Marsan':'Mont-de-M.',"'s-Hertogenbosch":'Den Bosch','Frankfurt (Oder)':'Frankfurt/O.','Santiago de Compostela':'Santiago','Vitoria-Gasteiz':'Vitoria','Alcalá de Henares':'Alcalá','Castro-Urdiales':'Castro-U.','Andorra la Vella':'Andorra','Viana do Castelo':'Viana','Castelo Branco':'C. Branco','Newcastle upon Tyne':'Newcastle','Kingston upon Hull':'Hull','Stratford-upon-Avon':'Stratford','Bournemouth':'Bournem.','Slavonski Brod':'Sl. Brod','Székesfehérvár':'Fehérvár','Alexandroúpoli':'Alexandroup.','Ágios Nikólaos':'Ag. Nikolaos','České Budějovice':'Budějovice','Ústí nad Labem':'Ústí n.L.','Hradec Králové':'Hradec Kr.','Mladá Boleslav':'Ml. Boleslav','Liptovský Mikuláš':'L. Mikuláš','Banská Bystrica':'B. Bystrica','Banská Štiavnica':'B. Štiavnica','Gorzów Wielkopolski':'Gorzów Wlkp.','Veliko Tarnovo':'V. Tarnovo','Kristiansand':'Kristians.','Lillehammer':'Lilleham.','Marijampolė':'Marijamp.'})[name]||name
}
function mapCityLabel(name,country=''){
 return shortLabel(typeof Nomi!=='undefined'?Nomi.mapShort(name,country):name)
}
function shortRegionLabel(name){
 return ({
  "Provence-Alpes-Côte d'Azur":'Provenza',
  'Auvergne-Rhône-Alpes':'Auvergne-Rhône',
  'Bourgogne-Franche-Comté':'Bourgogne',
  'Centre-Val de Loire':'Centre-Loire',
  'Hauts-de-France':'Hauts-de-Fr.',
  'Nouvelle-Aquitaine':'N.-Aquitaine',
  'Pays de la Loire':'Pays Loire',
  'Emilia-Romagna':'Emilia-Rom.',
  'Friuli-Venezia Giulia':'Friuli-V.G.',
  'Trentino-Alto Adige':'Trentino-A.A.',
  "Valle d'Aosta":"Val d'Aosta",
  'Appenzell Ausserrhoden':'Appenzell A.',
  'Appenzell Innerrhoden':'Appenzell I.',
  'Basel-Landschaft':'Basilea C.',
  'Basel-Stadt':'Basilea',
  'Baden-Württemberg':'Baden-Württ.',
  'Mecklenburg-Vorpommern':'Mecklenburg',
  'Nordrhein-Westfalen':'Nordrhein-W.',
  'Rheinland-Pfalz':'Rheinland-Pf.',
  'Sachsen-Anhalt':'Sachsen-Anh.',
  'Schleswig-Holstein':'Schleswig-H.',
  'Comunitat Valenciana':'Valenciana',
  'Castilla-La Mancha':'Castilla-L.M.',
  'Oeste e Vale do Tejo':'Vale do Tejo',
  'Península de Setúbal':'Setúbal',
  'Yorkshire & Humber':'Yorkshire',
  'Northern Ireland':'N. Ireland',
  'East of England':'East England',
  'Croazia Settentrionale':'Croazia N.',
  'Croazia Pannonica':'Croazia Pan.',
  'Croazia Adriatica':'Croazia Adr.',
  'Transdanubio Centrale':'Transdan. C.',
  'Transdanubio Occidentale':'Transdan. O.',
  'Transdanubio Meridionale':'Transdan. S.',
  'Ungheria Settentrionale':'Ungheria N.',
  'Grande Pianura Settentrionale':'Gr. Pianura N.',
  'Grande Pianura Meridionale':'Gr. Pianura S.',
  'Macedonia Orientale e Tracia':'Mac. Or. Tracia',
  'Macedonia Centrale':'Mac. Centrale',
  'Macedonia Occidentale':'Mac. Occid.',
  'Macedonia del Nord':'Macedonia N.',
  'Albania Settentrionale':'Albania N.',
  'Albania Centrale':'Albania C.',
  'Albania Meridionale':'Albania S.',
  'Serbia Occidentale':'Serbia O.',
  'Serbia Meridionale':'Serbia S.',
  'Bulgaria Nord-Occidentale':'Bulgaria N.-O.',
  'Bulgaria Centro-Settentrionale':'Bulgaria C.-N.',
  'Bulgaria Nord-Orientale':'Bulgaria N.-E.',
  'Bulgaria Sud-Orientale':'Bulgaria S.-E.',
  'Sofia e Sud-Ovest':'Sofia',
  'Pomerania Occidentale':'Pomerania O.',
  'Cuiavia-Pomerania':'Cuiavia-Pom.',
  'Transilvania Centrale':'Transilvania',
  'Copenaghen e Hovedstaden':'Hovedstaden',
  'Danimarca Meridionale':'Danimarca S.',
  'Jutland Settentrionale':'Jutland N.',
  'Jutland Centrale':'Jutland C.',
  'Agder e Sør-Østlandet':'Sør-Østlandet',
  'Vestlandet (Fiordi)':'Vestlandet',
  'Norvegia Settentrionale':'Norvegia N.',
  'Svezia Centro-Orientale':'Svezia C.-E.',
  'Svezia Centro-Settentrionale':'Svezia C.-N.',
  'Svezia Meridionale':'Svezia S.',
  'Svezia Occidentale':'Svezia O.',
  'Alto Norrland e Lapponia':'Lapponia',
  'Finlandia Sett. e Lapponia':'Lapponia',
  'Finlandia Meridionale':'Finlandia S.',
  'Finlandia Occidentale':'Finlandia O.',
  'Helsinki e Uusimaa':'Uusimaa',
  'Estonia Settentrionale':'Estonia N.',
  'Estonia Occidentale':'Estonia O.',
  'Estonia Meridionale':'Estonia S.',
  'Estonia Centrale':'Estonia C.',
  'Estonia Nord-Orientale':'Estonia N.-E.',
  'Jugovzhodna Slovenija':'Jugovzhodna',
  'Primorsko-notranjska':'Prim.-Notr.'
 })[name]||name
}
function italyNameWidth(name){
 const pixels=[...name].reduce((s,c)=>s+(c===' '?4:33-Math.clz32(Math.max(...(testo[c]||[0])))),-1)
 return Math.ceil(pixels/2)+4
}

// Rasterizzatore scanline su schermo per poligoni vettoriali con eventuali fori (k >= 1.5 e microstati).
function scanlinePoly(rings,rid,forcePlain,cells,origTer,W,H,west,north,sx,sy,k,ky,left,top){
 const proj=[]
 let minY=H,maxY=-1
 for(let r=0;r<rings.length;r++){
  const ring=rings[r],n=ring.length
  if(n<3)continue
  const xs=new Float64Array(n),ys=new Float64Array(n)
  for(let i=0;i<n;i++){
   const x=(ring[i][0]-west)*sx*k-left
   const y=(north-ring[i][1])*sy*ky-top
   xs[i]=x;ys[i]=y
   if(y<minY)minY=y
   if(y>maxY)maxY=y
  }
  proj.push([xs,ys,n])
 }
 const y0=Math.max(0,Math.ceil(minY)),y1=Math.min(H-1,Math.floor(maxY))
 if(y0>y1)return
 const cuts=[]
 const idBits=rid<<3
 for(let y=y0;y<=y1;y++){
  cuts.length=0
  for(let p=0;p<proj.length;p++){
   const [xs,ys,n]=proj[p]
   for(let i=1;i<n;i++){
    const ay=ys[i-1],by=ys[i]
    if((ay>y)!==(by>y))cuts.push(xs[i-1]+(y-ay)*(xs[i]-xs[i-1])/(by-ay))
   }
  }
  if(cuts.length<2)continue
  cuts.sort((a,b)=>a-b)
  const row=y*W
  for(let c=0;c+1<cuts.length;c+=2){
   const a=Math.max(0,Math.ceil(cuts[c])),b=Math.min(W-1,Math.floor(cuts[c+1]))
   for(let x=a;x<=b;x++){
    if(rid===null){
     // Cambia solo il terreno, conservando il confine e la selezione della regione.
     const i=row+x
     cells[i]=((cells[i]&~7)||BG_FLAG)|1
     continue
    }
    const ter=forcePlain?2:(origTer[row+x]||2)
    cells[row+x]=idBits|ter
   }
  }
 }
}

function scratchBuffers(canvas,g,W,H){
 let buf=canvas._buf
 if(!buf||buf.W!==W||buf.H!==H){
  const n=W*H
  const img=typeof g.createImageData==='function'?g.createImageData(W,H):null
  buf=canvas._buf={
   W,H,
   cells:new Uint16Array(n),
   dist:new Uint8Array(n),
   occupied:new Uint8Array(n),
   img,
   px32:img?new Uint32Array(img.data.buffer):new Uint32Array(n)
  }
 }
 return buf
}

function italyArt(canvas,camera,layers={}){
 const {west,north,sx,sy}=ATLAS_WORLD
 const {x:cx,y:cy,k,id}=camera
 const W=canvas.width,H=canvas.height,g=canvas.getContext('2d')
 const {round,floor,min,max,abs,cos,sin}=Math
 const {sea,shoal,sand,forest,leaf,tip,ink,rock,cliff,snow,roof,wall,dot,oval,line,mountain,tree,label,sail}=mapSymbols(g,1,true)
 const {left,top,px,py,ky,screen,geo}=atlasProjection(camera,W,H)
 const {cells,dist,occupied,img,px32}=scratchBuffers(canvas,g,W,H)
 const N=W*H
 const detailed=k>.34
 const eu=euData()
 const euGrid=eu.grid,euSurf=eu.surface,euIso=eu.iso,euW=eu.W,euH=eu.H,euX0=eu.x0,euY0=eu.y0
 const fallbackNation=camera.nation&&!Atlas.isCountryLoaded(camera.nation)?camera.nation:''

 // Filtra solo i pacchetti caricati che intersecano il riquadro visibile.
 const uMin=floor(left/k)-1,uMax=Math.ceil((left+W)/k)+1
 const vMin=floor(top/ky)-1,vMax=Math.ceil((top+H)/ky)+1
 const loadedAll=Atlas.loadedPacks()
 const visPacks=[]
 const loadedIso=new Set()
 for(let i=0;i<loadedAll.length;i++){
  const p=loadedAll[i]
  for(const cc of p.countries)loadedIso.add(cc)
  if(p.W>0&&uMax>=p.ox&&uMin<p.ox+p.W&&vMax>=p.oy&&vMin<p.oy+p.H){
   visPacks.push(p)
  }
 }
 if(visPacks.length>1)visPacks.sort((a,b)=>(b.polyBboxes.length>0?1:0)-(a.polyBboxes.length>0?1:0))
 const euMask=new Uint8Array(euIso.length)
 for(let i=1;i<euIso.length;i++)if(loadedIso.has(euIso[i]))euMask[i]=1

 // Precalcola le coordinate u e gli indici Europa per colonna (evita divisioni/closure per pixel).
 const uCol=new Int32Array(W),euCol=new Int32Array(W)
 for(let x=0;x<W;x++){
  const u=round((left+x)/k)
  uCol[x]=u
  euCol[x]=round(euX0+u/6)
 }

 // 1. Campionamento base 1 km / sfondo Europa.
 // Completa il campionamento di ciascuna griglia prima di richiedere
 // la successiva. La LRU può così espellerla senza invalidare il frame.
 cells.fill(0)
 for(const pack of visPacks){
  const grid=Atlas.getGrid(pack),terrain=pack.terrain
  let x0=0,x1=W
  while(x0<W&&uCol[x0]<pack.ox)x0++
  while(x1>x0&&uCol[x1-1]>=pack.ox+pack.W)x1--
  for(let y=0;y<H;y++){
   const ly=round((top+y)/ky)-pack.oy
   if(ly<0||ly>=pack.H)continue
   const base=ly*pack.W-pack.ox
   for(let x=x0,i=y*W+x0;x<x1;x++,i++){
    if(cells[i]>=8)continue
    const idx=base+uCol[x],c=grid[idx]
    if(!c)continue
    if(pack.packed)cells[i]=c>=8?pack.idMap[c>>3]*8+(c&7):2
    else cells[i]=pack.idMap[c]*8+(terrain?terrain[idx]:2)
   }
  }
 }
 for(let y=0;y<H;y++){
  const v=round((top+y)/ky),row=y*W
  const ejRaw=round(euY0+v/6.5),ej=ejRaw>=euH?euH-1:ejRaw,ejValid=ej>=0&&ej<euH,ejRow=ej*euW
  for(let x=0;x<W;x++){
   let value=cells[row+x]
   if(value<8&&ejValid){
    const ei=euCol[x]
    if(ei>=0&&ei<euW){
     const n=ejRow+ei,r=euGrid[n]
     if(r&&!euMask[r]){
      value=BG_FLAG|(r<<3)|euSurf[n]
     }else{
      // Se una cella di europa-dati mascherata si trova su un confine terrestre
      // (vicini diretti tutti terra e un altro stato entro ~12 km in euGrid),
      // evita fessure di mare tra due confini nazionali; lontano dai confini
      // lascia 0 così baie, fiordi ed estuari restano acqua pulita.
      if(!value&&r&&euMask[r]&&ei>1&&ei<euW-2&&ej>1&&ej<euH-2){
       const nL=euGrid[n-1],nR=euGrid[n+1],nU=euGrid[n-euW],nD=euGrid[n+euW]
       if(nL&&nR&&nU&&nD){
        const nL2=euGrid[n-2],nR2=euGrid[n+2],nU2=euGrid[n-2*euW],nD2=euGrid[n+2*euW]
        const nUL=euGrid[n-euW-1],nUR=euGrid[n-euW+1],nDL=euGrid[n+euW-1],nDR=euGrid[n+euW+1]
        if((nL!==r)||(nR!==r)||(nU!==r)||(nD!==r)||(nL2&&nL2!==r)||(nR2&&nR2!==r)||(nU2&&nU2!==r)||(nD2&&nD2!==r)||(nUL&&nUL!==r)||(nUR&&nUR!==r)||(nDL&&nDL!==r)||(nDR&&nDR!==r)){
         const other=(!euMask[nL]&&nL)||(!euMask[nR]&&nR)||(!euMask[nU]&&nU)||(!euMask[nD]&&nD)
         value=other?(BG_FLAG|(other<<3)|euSurf[n]):2
        }
       }
      }
     }
    }
   }
   cells[row+x]=value
   dist[row+x]=value?0:30
  }
 }

 // 2. Raffinamento poligonale scanline ad alto zoom (k >= 1.5) per paesi con poligoni fini e microstati.
 if(k>=1.5){
  const [lonMin,latMax]=geo(0,0),[lonMax,latMin]=geo(W-1,H-1)
  const finePacks=loadedAll.filter(p=>p.polyBboxes.length>0&&lonMax>=p.bbox[0]&&lonMin<=p.bbox[2]&&latMax>=p.bbox[1]&&latMin<=p.bbox[3])
  const micros=Atlas.getMicroPolys().filter(m=>lonMax>=m.l&&lonMin<=m.r&&latMax>=m.b&&latMin<=m.t)
  if(finePacks.length||micros.length){
   const fineIds=new Set()
   for(const p of finePacks)for(const rid of p.idMap)if(rid)fineIds.add(rid)
   for(const m of micros)fineIds.add(m.id)
   const microPack=Atlas.getPack('micro')
   const mcCoast=id===82&&microPack?.meta.micro?.['82']?.coast
   // Conserva il terreno 1 km in occupied (non ancora usato) prima di tagliare i bordi vettoriali.
   for(let i=0;i<N;i++)occupied[i]=(cells[i]&&!(cells[i]&BG_FLAG)&&fineIds.has(cells[i]>>3))?(cells[i]&7):0
   if(mcCoast){
    const cMin=mcCoast[0][0],cMax=mcCoast[mcCoast.length-1][0]
    const yTop=max(0,Math.floor((north-43.78)*sy*ky-top))
    const yBot=min(H-1,Math.ceil((north-43.70)*sy*ky-top))
    for(let x=0;x<W;x++){
     const lon=west+(left+x)/k/sx
     if(lon<cMin||lon>cMax)continue
     // Intersezioni della polilinea costiera con la verticale lon (di solito 1 solo punto).
     const cuts=[]
     for(let s=1;s<mcCoast.length;s++){
      const [ax,ay]=mcCoast[s-1],[bx,by]=mcCoast[s]
      if((lon>bx)!==(lon>ax))cuts.push(ay+(lon-ax)*(by-ay)/(bx-ax))
     }
     for(let y=yTop;y<=yBot;y++){
      const lat=north-(top+y)/ky/sy
      let land=false
      for(let c=0;c<cuts.length;c++)if(lat>cuts[c])land=!land
      cells[y*W+x]=land?(32*8+2):0
     }
    }
   }else if(id===84){
    cells.fill(12*8+2)
   }else if(finePacks.length){
    // Calcola la distanza dal mare (riusa dist prima del passaggio 3) così le coste/baie
    // vengano ripulite a mare (0) mentre l'entroterra profondo mantiene un fondo terrestre (2).
    for(let i=0;i<N;i++)dist[i]=cells[i]?30:0
    for(let i=0;i<N;i++){
     let d=dist[i]
     if(i%W){const a=dist[i-1]+1;if(a<d)d=a}
     if(i>=W){const b=dist[i-W]+1;if(b<d)d=b}
     dist[i]=d
    }
    for(let i=N-1;i>=0;i--){
     let d=dist[i]
     if((i+1)%W){const a=dist[i+1]+1;if(a<d)d=a}
     if(i<N-W){const b=dist[i+W]+1;if(b<d)d=b}
     dist[i]=d
    }
    const seaRad=max(3,round(k*3.5))
    for(let y=0;y<H;y++){
     const row=y*W,vy=round((top+y)/ky)
     const ejRaw=round(euY0+vy/6.5),ej=ejRaw>=euH?euH-1:ejRaw,ejValid=ej>=0&&ej<euH,ejRow=ej*euW
     for(let x=0;x<W;x++){
      const c=cells[row+x]
      if(c&&!(c&BG_FLAG)&&fineIds.has(c>>3)){
       let bg=nationalCell(uCol[x],vy,true)
       if(!bg&&ejValid){
        const ei=euCol[x]
        if(ei>=0&&ei<euW){
         const n=ejRow+ei,r=euGrid[n]
         if(r&&!euMask[r]){
          bg=BG_FLAG|(r<<3)|euSurf[n]
         }else if(dist[row+x]>seaRad&&r&&euMask[r]&&ei>0&&ei<euW-1&&ej>0&&ej<euH-1){
          const nL=euGrid[n-1],nR=euGrid[n+1],nU=euGrid[n-euW],nD=euGrid[n+euW]
          if(nL&&nR&&nU&&nD&&(fineIds.size>1||nL!==r||nR!==r||nU!==r||nD!==r)){
           const other=(!euMask[nL]&&nL)||(!euMask[nR]&&nR)||(!euMask[nU]&&nU)||(!euMask[nD]&&nD)
           bg=other?(BG_FLAG|(other<<3)|euSurf[n]):2
          }
         }
        }
       }
       cells[row+x]=bg
      }
     }
    }
   }
   for(const p of finePacks){
    for(const poly of p.polyBboxes){
     if(lonMax<poly.l||lonMin>poly.r||latMax<poly.b||latMin>poly.t)continue
     scanlinePoly(poly.rings,poly.id,false,cells,occupied,W,H,west,north,sx,sy,k,ky,left,top)
    }
   }
   for(const poly of micros){
    scanlinePoly(poly.rings,poly.id,poly.id===82||poly.id===84,cells,occupied,W,H,west,north,sx,sy,k,ky,left,top)
   }
   for(let i=0;i<N;i++)dist[i]=cells[i]?0:30
  }
 }

 // I laghi transfrontalieri condividono contorno e texture con lo sfondo.
 for(const {rings,bounds:[l,b,r,t]} of eu.lakeShapes||[]){
  if(uMax<(l-west)*sx||uMin>(r-west)*sx||vMax<(north-t)*sy||vMin>(north-b)*sy)continue
  scanlinePoly(rings,null,false,cells,null,W,H,west,north,sx,sy,k,ky,left,top)
 }
 // Le isole minori possono cadere fra due campioni a scala nazionale.
 if(k<.55&&Atlas.isCountryLoaded('IT')){
  for(const [lon,lat,r] of [[12.6,35.5,19],[12.86,35.86,19],[11.98,36.78,19],[14.95,38.49,19],[10.27,42.77,9],[10.88,42.36,9],[15.21,38.79,19],[13.93,40.73,15],[14.23,40.55,15],[15.5,42.12,16]]){
   const x=px((lon-west)*sx),y=py((north-lat)*sy)
   if(x>=0&&x<W&&y>=0&&y<H){cells[y*W+x]=8*r+2;dist[y*W+x]=0}
  }
 }
 if(k<.55&&Atlas.isCountryLoaded('GB')){
  for(const [lon,lat,r] of [[-2.13,49.21,157],[-2.54,49.45,157],[-2.20,49.71,157],[-6.30,49.92,157],[-4.55,54.23,150]]){
   const x=px((lon-west)*sx),y=py((north-lat)*sy)
   if(x>=0&&x<W&&y>=0&&y<H){cells[y*W+x]=8*r+2;dist[y*W+x]=0}
  }
 }

 // 3. Distanza dalla costa (due passaggi lineari, zero allocazioni).
 for(let i=0;i<N;i++){
  let d=dist[i]
  if(i%W){const a=dist[i-1]+1;if(a<d)d=a}
  if(i>=W){const b=dist[i-W]+1;if(b<d)d=b}
  dist[i]=d
 }
 for(let i=N-1;i>=0;i--){
  let d=dist[i]
  if((i+1)%W){const a=dist[i+1]+1;if(a<d)d=a}
  if(i<N-W){const b=dist[i+W]+1;if(b<d)d=b}
  dist[i]=d
 }

 // Tabella rapida per l'appartenenza allo stato attivo (evita string lookup nel loop pixel).
 const nation=camera.nation||''
 const isActiveReg=v=>{
  if(v&BG_FLAG)return fallbackNation&&euIso[(v>>3)&0xfff]===fallbackNation
  const r=v>>3
  if(!r)return false
  return id?r===id:(!nation||regionCountryMap[r]===nation)
 }

 const borders=[],otherBorders=[],decor=[],lakes=[]
 const hash=(x,y)=>Math.abs(Math.imul(x,73856093)^Math.imul(y,19349663))
 const invK=1/min(k,3),invKy=1/min(ky,3)
 const shoalLim=detailed?4:3,seaLim=detailed?9:6
 const singleView=isSingleRegion(id)

 // 4. Passaggio pixel-art diretto in Uint32Array (zero chiamate fillRect per il fondo).
 for(let y=0;y<H;y++){
  const row=y*W,hy=round((top+y)*invKy)
  for(let x=0;x<W;x++){
   const i=row+x,v=cells[i]
   if(!v){
    const d=dist[i]
    px32[i]=d===1?PAL_SURF:d<shoalLim?PAL_SHOAL:d<seaLim?PAL_SEA:PAL_DEEP
    continue
   }
   const t=v&7,isBg=(v&BG_FLAG)!==0,r=isBg?((v>>3)&0xfff):(v>>3)
   const n=hash(round((left+x)*invK),hy)
   const coast=(x>0&&!cells[i-1])||(x<W-1&&!cells[i+1])||(y>0&&!cells[i-W])||(y<H-1&&!cells[i+W])

   if(isBg){
    if(fallbackNation&&euIso[r]===fallbackNation){
     px32[i]=coast?PAL_SAND:PAL_ACTIVE[t]
     if(t===1&&!coast)lakes.push(i)
     if(!coast){
      const diff=(x>0&&cells[i-1]&&cells[i-1]>>3!==v>>3)||(x<W-1&&cells[i+1]&&cells[i+1]>>3!==v>>3)||
       (y>0&&cells[i-W]&&cells[i-W]>>3!==v>>3)||(y<H-1&&cells[i+W]&&cells[i+W]>>3!==v>>3)
      if(diff)borders.push(i)
      if(t===3&&n%5===0)px32[i]=PAL_FIELD
      if(t>=5&&n%(t===5?(detailed?61:27):13)===0)decor.push([x,y,t,n])
     }
    }else{
     if(detailed&&id){
      if(t===1&&!coast)lakes.push(i)
      px32[i]=coast?PAL_BG_COAST:t===1?PAL_SEA:n%17===0?PAL_BG_A:PAL_BG_B
     }else{
      px32[i]=coast?PAL_SAND:PAL_MUTED[t]
      if(t===1&&!coast)lakes.push(i)
     }
     if(!coast){
      const myCc=euIso[r]
      if(myCc){
       const L=x>0?cells[i-1]:0,R=x<W-1?cells[i+1]:0,U=y>0?cells[i-W]:0,D=y<H-1?cells[i+W]:0
       let ob=false
       for(let s=0;s<4;s++){
        const nb=s===0?L:s===1?R:s===2?U:D
        if(!nb)continue
        if(nb&BG_FLAG){
         const nbCc=euIso[(nb>>3)&0xfff]
         if(nbCc&&nbCc!==myCc&&nbCc!==fallbackNation&&nbCc<myCc){ob=true;break}
        }else{
         const nbR=nb>>3
         if(!nbR)continue
         if(id){
          if(nbR!==id&&regionCountryMap[nbR]!==myCc){ob=true;break}
         }else{
          const nbCc=regionCountryMap[nbR]
          if(nbCc&&nbCc!==myCc&&nbCc!==nation&&nbCc<myCc){ob=true;break}
         }
        }
       }
       if(ob)otherBorders.push(i)
      }
     }
    }
    continue
   }
   if(!r){
    px32[i]=coast?PAL_BG_COAST:n%17===0?PAL_BG_A:PAL_BG_B
    continue
   }
   const active=id?r===id:(!nation||regionCountryMap[r]===nation)
   px32[i]=coast?PAL_SAND:(active?PAL_ACTIVE:PAL_MUTED)[t]
   if(t===1&&!coast)lakes.push(i)
   if(singleView&&t===2&&n%9===0&&!coast)px32[i]=active?PAL_MICRO_A:PAL_MICRO_B
   if(!active){
    if(!coast){
     const L=x>0?cells[i-1]:0,R=x<W-1?cells[i+1]:0,U=y>0?cells[i-W]:0,D=y<H-1?cells[i+W]:0
     const myCc=regionCountryMap[r]
     let ob=false
     for(let s=0;s<4;s++){
      const nb=s===0?L:s===1?R:s===2?U:D
      if(!nb)continue
      if(id){
       if(!(nb&BG_FLAG)){
        const nbR=nb>>3
        if(nbR&&nbR!==id&&nbR<r){ob=true;break}
       }
      }else{
       const nbCc=(nb&BG_FLAG)?euIso[(nb>>3)&0xfff]:regionCountryMap[nb>>3]
       if(nbCc&&nbCc!==myCc&&nbCc!==nation&&nbCc<myCc){ob=true;break}
      }
     }
     if(ob)otherBorders.push(i)
    }
    continue
   }
   if(!coast){
    const L=x>0?cells[i-1]:0,R=x<W-1?cells[i+1]:0,U=y>0?cells[i-W]:0,D=y<H-1?cells[i+W]:0
    if(id){
     if((L&&((L&BG_FLAG)||(L>>3)!==id))||(R&&((R&BG_FLAG)||(R>>3)!==id))||(U&&((U&BG_FLAG)||(U>>3)!==id))||(D&&((D&BG_FLAG)||(D>>3)!==id)))borders.push(i)
    }else{
     if((L&&((L&BG_FLAG)||(nation&&regionCountryMap[L>>3]!==nation)||(L>>3)<r))||
        (R&&((R&BG_FLAG)||(nation&&regionCountryMap[R>>3]!==nation)||(R>>3)<r))||
        (U&&((U&BG_FLAG)||(nation&&regionCountryMap[U>>3]!==nation)||(U>>3)<r))||
        (D&&((D&BG_FLAG)||(nation&&regionCountryMap[D>>3]!==nation)||(D>>3)<r)))borders.push(i)
    }
   }
   if(r===32&&t===3&&detailed&&n%4===0)px32[i]=n%8?PAL_LAV_A:PAL_LAV_B
   else if(!coast&&t===3&&n%5===0)px32[i]=PAL_FIELD
   if(!coast&&t>=5&&n%(t===5?(detailed?61:27):13)===0)decor.push([x,y,t,n])
  }
 }

 // Increspature del mare aperto direttamente nel buffer.
 for(let y=5;y<H;y+=7){
  for(let x=hash(y,17)%15;x<W-5;x+=16+hash(x,y)%11){
   if(dist[y*W+x]>5){
    const r0=y*W+x
    for(let j=0;j<4&&x+j<W;j++)px32[r0+j]=PAL_SEA
    if(y>0){
     const r1=(y-1)*W+x+2
     if(x+2<W)px32[r1]=PAL_SHOAL
     if(x+3<W)px32[r1+1]=PAL_SHOAL
    }
   }
  }
 }

 // Primo upload GPU per tutto il terreno/mare (una sola chiamata).
 if(img&&typeof g.putImageData==='function')g.putImageData(img,0,0)

 // 5. Strade e fiumi dai pacchetti caricati nel riquadro visibile.
 const paths=(list,color,width=1,ox=0,oy=0)=>{
  for(const path of list){
   const pts=[]
   for(let i=0;i<path.length;i+=2){
    const x=px(path[i]+ox),y=py(path[i+1]+oy)
    if(x>=0&&x<W&&y>=0&&y<H&&isActiveReg(cells[y*W+x]))pts.push(x,y)
    else if(pts.length){line(pts,color,width);pts.length=0}
   }
   line(pts,color,width)
  }
 }
 if(detailed){
  const uMin=left/k,uMax=(left+W)/k,vMin=top/ky,vMax=(top+H)/ky
  for(const pack of Atlas.loadedPacks()){
   if(!pack.W)continue
   if(uMax<pack.ox||uMin>pack.ox+pack.W||vMax<pack.oy||vMin>pack.oy+pack.H)continue
   paths(pack.meta.rivers,'#328eb9',1,pack.ox,pack.oy)
   paths(pack.meta.roads,'#c4884e',2,pack.ox,pack.oy)
   paths(pack.meta.roads,'#fff8c4',1,pack.ox,pack.oy)
  }
 }

 // Prepara gli ingombri delle città prima di scegliere i dettagli locali.
 const boxes=[],labels=[]
 camera.hits=[]
 const free=(x,y,w,h)=>!boxes.some(([a,b,c,e])=>abs(a-x)<w+c&&abs(b-y)<h+e)
 const markers=[],signs=[],points=[]
 if(id){
  const loadedFlag=Atlas.isCountryLoaded(countryOf(id))?1:0
  const langFlag=typeof Nomi!=='undefined'&&Nomi.useItalian()?1:0
  const key=[id,k,W,camera.usable||H,loadedFlag,langFlag].join('/')
  if(camera.layoutKey!==key){
   const layoutHeight=camera.usable||H
   camera.layout=regionLayout(id,k,W,layoutHeight)
   camera.layoutKey=key
  }
  for(const p of camera.layout){
   const {w,city}=p,a=p.a-left,b=p.b-top,z=a+p.shift,x=p.x-left,y=p.y-top
   if(p.compact){
    points.push([x,y,city]);boxes.push([x,y,4,4])
    labels.push([city,x,y,id]);continue
   }
   boxes.push([a,b-6,11,13],[z,b+10,w+1,8])
   markers.push([a,b,x,y,city])
   signs.push([z,b+10,w,id,city,a])
  }
 }else{
  const cc=nation||'IT'
  const cMeta=atlasCatalog.countries[cc]||{}
  const featured=cMeta.featured||null
  const labelSet=new Set(cMeta.labels||[])
  if(Atlas.isCountryLoaded(cc)){
   for(let r=1;r<centriItalia.length;r++){
    const group=centriItalia[r]
    if(!group||!group.length||countryOf(r)!==cc)continue
    if(featured&&!featured.includes(r))continue
    const city=group[0],[,lon,lat]=city
    const x=px((lon-west)*sx),y=py((north-lat)*sy)
    points.push([x,y]);boxes.push([x,y-2,4,5]);camera.hits.push([x,y,5,r,null,5])
    if(labelSet.has(r))labels.push([city,x,y,r])
   }
  }else{
   // Vista offline di base: mostra i centri principali dal catalogo core.
   const seenR=new Set()
   for(const [r,name,lon,lat] of atlasCatalog.coreCities){
    if(countryOf(r)!==cc||seenR.has(r))continue
    if(featured&&!featured.includes(r))continue
    seenR.add(r)
    const city=[name,lon,lat,'','s','']
    const x=px((lon-west)*sx),y=py((north-lat)*sy)
    points.push([x,y]);boxes.push([x,y-2,4,5])
    if(!labelSet.size||labelSet.has(r))labels.push([city,x,y,r])
   }
  }
  if(featured)labels.sort((a,b)=>featured.indexOf(a[3])-featured.indexOf(b[3]))
 }
 for(const [city,x,y,r] of labels){
  const w=italyNameWidth(mapCityLabel(city[0],countryOf(r)))
  const positions=id?[[0,11],[-w+7,11],[w-7,11]]:[[0,11],[0,-14],[-w-9,-5],[w+9,-5],[w,14],[w-6,11],[w-6,-14],[-w+6,11],[-w+6,-14],[w+9,0],[w+9,-1],[w+9,1],[-w-9,1],[w+9,4],[-w-9,4],[-w+12,13],[w-12,13]]
  for(const [dx,dy] of positions){
   const a=x+dx,b=y+dy
   if(a-w<1||a+w>=W)continue
   if(camera.usable&&abs(b-H/2+camera.offset)>camera.usable/2-9)continue
   if(!free(a,b,w,7))continue
   boxes.push([a,b,w,7]);signs.push([a,b,w,r,city,x]);break
  }
 }
 const {items,overlay:tracks}=Dettagli.plan({g,W,H,id,nation,k,screen,cells,px32,boxes,markers,layers})
 canvas.dettagli=items
 canvas.animateDetails=null
 // 6. Rilievi e alberi.
 occupied.fill(0)
 for(const [x,y,t,n] of decor){
  if(occupied[y*W+x]||detailed&&t===5&&id&&y>=4&&((cells[(y-4)*W+x]&BG_FLAG)||(cells[(y-4)*W+x]>>3)!==id))continue
  const size=t===7?14:10,r=detailed?size:6
  if(items.length){
   const radius=t>=6?Math.ceil((size+n%4)*.83):5
   if(items.some(p=>abs(p.x-x)<=p.w+radius&&abs(p.y-y+4)<=p.h+(t>=6?11:9)))continue
  }
  if(detailed&&t>=6)mountain(x,y+3,size+n%4)
  else if(detailed)tree(x,y+3)
  else if(t>=6){
   for(let j=0;j<6;j++){dot(x-j,y-4+j,rock,j*2+1);dot(x-j,y-4+j,j<2?snow:cliff,j+1)}
  }else{dot(x,y-2,forest,2,4);dot(x-1,y-1,leaf,3,2);dot(x,y-2,tip)}
  for(let j=y;j<min(H,y+r*.73);j++)occupied.fill(1,j*W+max(0,x-r),j*W+min(W,x+r))
 }

 // 7. Laghi sopra i rilievi e confini amministrativi.
 for(const i of lakes){
  const x=i%W,y=floor(i/W),u=x+left,v=y+top
  const rim=(x>0&&(cells[i-1]&7)!==1)||(x<W-1&&(cells[i+1]&7)!==1)||(y>0&&(cells[i-W]&7)!==1)||(y<H-1&&(cells[i+W]&7)!==1)
  const row=floor(v/4),stagger=hash(row,31)%9,col=floor((u+stagger)/9)
  const seed=hash(col,row),phase=(u+stagger)%9-(seed%5)
  const crest=v%4===(seed>>6)%3&&phase>=0&&phase<=1+(seed>>4)%3
  let c=rim?'#53bfca':(v+floor(u/6))%7<2?'#328bab':'#2e80a8'
  if(crest)c=rim?'#9ae5d5':phase===0&&seed%3?'#a0edde':'#62c9d2'
  dot(x,y,c)
 }
 const obColor=id?'#5d565e':'#6c626a'
 for(const i of otherBorders){
  const x=i%W,y=floor(i/W)
  dot(x,y,(cells[i]&7)===1?'#2a688c':obColor)
 }
 const bColor=id||fallbackNation?ink:'#624457'
 for(const i of borders){
  const x=i%W,y=floor(i/W)
  dot(x,y,(cells[i]&7)===1?'#245d89':bColor)
 }
 if(id){
  for(const i of borders){
   const x=i%W,y=floor(i/W)
   if(x+1<W&&(cells[i+1]&7)!==1&&((cells[i+1]&BG_FLAG)||(cells[i+1]>>3)!==id))dot(x+1,y,wall)
  }
 }

 if(items.length){
  canvas.animateDetails=Dettagli.paint(g,items)
  for(const p of items)boxes.push([p.x,p.y,p.w+1,p.h+1])
 }
 if(tracks)g.drawImage(tracks,0,0)
 else layers.paths?.(g,screen)
 if(layers.terrainOnly){camera.hits=[];return cells}

 // 8. Rosa dei venti, monumenti, etichette e velieri.
 if(!id&&k===.19&&cx>300&&(!nation||nation==='IT')){
  const rcx=169,rcy=camera.usable?Math.round((H-camera.usable)/2)-camera.offset+24:30
  for(let a=0;a<6.29;a+=.04)dot(rcx+10*cos(a),rcy+10*sin(a),ink)
  for(let i=0;i<4;i++){
   const u=[0,1,0,-1][i],v=[-1,0,1,0][i]
   for(let j=0;j<15;j++)for(let kk=-3;kk<=3;kk++)if(abs(kk)*4+j<15)
    dot(rcx+u*j+v*kk,rcy+v*j-u*kk,abs(kk)*4+j>=12?ink:kk<0?wall:i===0?roof:rock)
  }
  oval(rcx,rcy,2,2,ink);dot(rcx,rcy,snow)
  label('N',rcx,rcy-24)
  boxes.push([rcx,rcy-5,17,22])
 }
 g.imageSmoothingEnabled=false
 for(const [a,b,x,y] of markers){
  if(abs(a-x)>4||abs(b-y)>4){line([a,b,x,y],wall);dot(x-1,y-1,ink,3,3);dot(x,y,sand)}
 }
 for(const [a,b,,,city] of markers){
  oval(a,b+1,8,2,forest);oval(a,b,8,1,sand)
  g.drawImage(monumento(city),a-10,b-20)
  camera.hits.push([a,b-6,10,id,city,10])
 }
 for(const [a,b,w,r,city,anchor] of signs){
  label(mapCityLabel(city[0],countryOf(r)),a,b-3,true);camera.hits.push([a,b,w,r,id?city:null,7])
  if(id){
   for(let j=0;j<=3;j++){
    dot(anchor-j,b-8+j,ink,2*j+1)
    if(j>=2)dot(anchor-j+2,b-8+j,'#fff3c6',2*j-3)
   }
  }
 }
 for(const [x,y,city] of points){
  dot(x-2,y-2,ink,5,5);dot(x-1,y-1,wall,3,3);dot(x-1,y-2,roof,3);dot(x,y,ink)
  if(city)camera.hits.unshift([x,y,4,id,city,4])
 }
 for(const [lon,lat] of [[-4.7,46.6],[-2.8,45.3],[-3,49.6],[3.6,42.8],[5.65,42.5],[7.35,42.4],[8.65,43.72],[9.78,43.32],[10.78,41.45],[11.68,40.4],[13.2,39.46],[15.51,42.9],[16.9,42.15],[18.2,41.7],[17.71,38.52],[18.18,36.73],[13.32,36.48],[11.48,38.14],[7.54,39.78],[10.61,38.3],[14.12,38.74],[13.51,43.98],[12.35,41.1],[16.01,39.25],[2.6,52.3],[4.2,53.7],[7.0,54.6],[11.8,54.6],[13.8,54.6],[-10.5,41.3],[-10.2,38.4],[-7.2,36.3],[-2.2,36.1],[0.9,39.2],[3.5,40.8],[-5.4,44.4],[1.8,56.5],[-7.5,58.5],[-11.2,53.4],[-5.3,53.2],[-7.2,50.8],[1.5,54.2],[14.7,43.6],[16.2,42.7],[18.7,40.8],[19.5,38.8],[21.2,36.6],[24.3,39.5],[24.8,36.8],[26.3,35.8],[14.8,35.5],[31.8,34.8],[34.3,34.4],[16.5,55.2],[19.2,55.1],[29.5,44.2],[28.8,42.9],[6.8,57.2],[11.3,57.1],[3.8,61.2],[8.0,65.8],[14.5,69.5],[19.8,57.5],[20.0,62.2],[21.8,64.8],[22.8,59.7],[-25.0,64.8],[-18.0,67.2],[-13.5,63.5]]){
  const x=px((lon-west)*sx),y=py((north-lat)*sy)
  if(x<8||x>=W-8||y<18||y>=H-2)continue
  if(dist[y*W+x]>11&&dist[(y-12)*W+x]>9&&free(x,y-8,11,12)){
   sail(x,y);boxes.push([x,y-8,15,15])
  }
 }

 // 9. Nomi cartografici degli altri stati (vista stato) o delle altre regioni/stati (vista regione).
 if(layers.position?.coords){
  const [mx,my]=screen(layers.position.coords)
  if(mx>=0&&mx<W&&my>=0&&my<H)boxes.push([mx,my,11,11])
 }
 const yTop=camera.usable?round((H-camera.usable)/2)-(camera.offset||0)+7:8
 const yBot=camera.usable?round((H+camera.usable)/2)-(camera.offset||0)-7:H-8
 const cellNeighborKey=v=>{
  if(!v||isActiveReg(v))return ''
  if(!id){
   const cc=(v&BG_FLAG)?euIso[(v>>3)&0xfff]:regionCountryMap[v>>3]
   return cc&&cc!==nation&&countries[cc]?'C'+cc:''
  }
  if(!(v&BG_FLAG)){
   const reg=v>>3
   return reg&&reg!==id&&atlasRegions[reg]?'R'+reg:''
  }
  const cc=euIso[(v>>3)&0xfff]
  return cc&&countries[cc]?'C'+cc:''
 }
 const neighbors=new Map()
 for(let y=max(2,yTop);y<=min(H-3,yBot);y+=2){
  const row=y*W
  for(let x=2;x<=W-3;x+=2){
   const key=cellNeighborKey(cells[row+x])
   if(!key)continue
   let entry=neighbors.get(key)
   if(!entry){
    const text=key[0]==='C'?countries[key.slice(1)]:shortRegionLabel(atlasRegions[+key.slice(1)][0])
    entry={key,text,sumX:0,sumY:0,count:0,pts:[]}
    neighbors.set(key,entry)
   }
   entry.sumX+=x;entry.sumY+=y;entry.count++
   if(entry.pts.length<64||entry.count%4===0)entry.pts.push([x,y])
  }
 }
 const neighborList=[...neighbors.values()].filter(e=>e.count>=(id?18:20)).sort((a,b)=>b.count-a.count)
 function neighborLabel(t,x,y){
  const letters=[...t].map(ch=>testo[ch]||glifi[ch]||[0])
  const width=r=>32-Math.clz32(Math.max(...r))||3
  const w=letters.reduce((v,r)=>v+width(r)+1,-1)
  const a=round(x-w/2)
  for(const [ox,oy,col] of [[-1,0,'#392d42cc'],[1,0,'#392d42cc'],[0,-1,'#392d42cc'],[0,1,'#392d42dd'],[0,0,'#f4eccd']]){
   let cx=a
   for(const rows of letters){
    const n=width(rows)
    rows.forEach((v,j)=>{for(let kk=0;kk<n;kk++)if(v&(1<<(n-1-kk)))dot(cx+kk+ox,y+j+oy,col)})
    cx+=n+1
   }
  }
 }
 const placedNeighbors=[]
 for(const entry of neighborList){
  const w=max(6,italyNameWidth(entry.text)-2)
  let ax0=round(entry.sumX/entry.count),ay0=round(entry.sumY/entry.count)
  if(cellNeighborKey(cells[ay0*W+ax0])!==entry.key&&entry.pts.length){
   const cx0=ax0,cy0=ay0
   let best=Infinity
   for(const [px0,py0] of entry.pts){
    const d=(px0-cx0)**2+(py0-cy0)**2
    if(d<best){best=d;ax0=px0;ay0=py0}
   }
  }
  for(const [dx,dy] of [[0,0],[0,-9],[0,9],[-12,0],[12,0],[0,-18],[0,18],[-20,0],[20,0],[-12,-9],[12,-9],[-12,9],[12,9]]){
   const ax=ax0+dx,ay=ay0+dy
   if(ax-w<2||ax+w>W-2||ay<yTop+4||ay>yBot-4)continue
   if(cellNeighborKey(cells[ay*W+ax])!==entry.key)continue
   if(!free(ax,ay,w+1,6))continue
   neighborLabel(entry.text,ax,ay-3)
   boxes.push([ax,ay,w+1,6])
   placedNeighbors.push([entry.text,ax,ay,entry.key])
   break
  }
 }
 camera.neighborLabels=placedNeighbors
 return cells
}

function openItaly(initial=0){
 const overlay=document.querySelector('#atlas')
 overlay.hidden=false;overlay.showModal()
 sceneOn(false)
 const view=mountItaly(overlay,{initial,close:()=>{
  view.dispose();overlay.close();overlay.hidden=true
  resumePreview()
 }})
 overlay.oncancel=e=>{e.preventDefault();view.close()}
 overlay.querySelector('button').blur()
}

function mountItaly(overlay,options={}){
 const {initial=0,close:exit,header,layers={},camera={},onPoint}=options
 const {west,north,sx,sy}=ATLAS_WORLD,W=195
 const [euW,euS,euE,euN]=atlasCatalog.euBounds
 const minX=(euW-west)*sx,maxX=(euE-west)*sx,minY=(north-euN)*sy,maxY=(north-euS)*sy
 let H=268,usable=268,offset=0,disposed=false
 const names=Object.keys(atlasRegions).sort((a,b)=>atlasRegions[a][0].localeCompare(atlasRegions[b][0],'it'))
 overlay.innerHTML=(header||'<header><h1>Mappa</h1><button aria-label="Chiudi mappa" class="level">×</button></header>')+
  '<div class="paper"><canvas width="195" height="268" aria-label="Atlante"></canvas></div>'+
  '<div class="packNotice" role="status" hidden></div>'+
  '<div class="caption" aria-live="polite"></div><div class="controls">'+
  '<button class="level" aria-label="Mostra tutta Italia">Italia</button>'+
  '<select aria-label="Scegli regione"><option value="0">Regioni</option>'+names.map(i=>'<option value="'+i+'">'+atlasRegions[i][0]+'</option>').join('')+'</select>'+
  '<button class="level" aria-label="Riduci">−</button><button class="level" aria-label="Ingrandisci">+</button></div>'
 const canvas=overlay.querySelector('.paper canvas'),select=overlay.querySelector('.controls select')
 const notice=overlay.querySelector('.packNotice')
 const [reset,minus,plus]=overlay.querySelectorAll('.controls button')
 const clamp=(v,l,h)=>l>h?(l+h)/2:Math.max(l,Math.min(v,h))
 const floating=overlay.closest('.mapPage')
 const marker=layers.position&&document.createElement('span')
 if(marker){
  marker.className='positionLight'
  marker.setAttribute('role','img')
  marker.setAttribute('aria-label','Ultimo arrivo · '+(typeof displayPlaceName==='function'?displayPlaceName(layers.position.name,layers.position.country):layers.position.name))
  canvas.after(marker)
 }
 let base=.19,minimum=.15
 function measure(){
  if(!floating)return
  const rect=canvas.getBoundingClientRect()
  if(!rect.width)return
  const scale=W/rect.width
  const upper=(overlay.querySelector('header').getBoundingClientRect().bottom-rect.top+14)*scale
  const bottom=floating.querySelector('.cta').getBoundingClientRect().top-12
  const lower=(rect.bottom-bottom)*scale
  canvas.height=H=Math.round(rect.height*scale)
  usable=Math.max(150,Math.min(268,H-upper-lower))
  offset=Math.round((lower-upper)/2)
  base=Math.min(.19,(usable-10)/1205)
  minimum=Math.min(.15,base,(usable-15)/1010)
 }
 measure()
 let cells,frame,panTimer
 function showNotice(text,retryCode=''){
  if(!text){notice.hidden=true;notice.replaceChildren();return}
  notice.hidden=false
  notice.innerHTML='<span>'+esc(text)+'</span>'+(retryCode?'<button type="button" class="retryPack">Scarica</button>':'')
  if(retryCode)notice.querySelector('.retryPack').onclick=()=>loadCountryPack(retryCode,true)
 }
 async function loadCountryPack(code,force=false){
  const pid=Atlas.packForCountry(code)
  if(!pid||Atlas.isLoaded(pid)){
   if(camera.nation===code)showNotice('')
   return
  }
  const info=atlasCatalog.packs[pid]
  const kb=Math.max(1,Math.round(info.bytes/1024))
  if(!navigator.onLine&&!force){
   // Prova comunque la cache del Service Worker: potrebbe essere già salvato offline.
   const res=await Atlas.ensurePack(pid)
   if(disposed)return
   if(res.ok){
    if(camera.nation===code){showNotice('');draw()}
   }else if(camera.nation===code){
    showNotice('Mappa di base offline · '+countries[code]+' non scaricata ('+kb+' KB)',code)
   }
   return
  }
  if(camera.nation===code)showNotice('Carico '+countries[code]+'…')
  const res=await Atlas.ensurePack(pid)
  if(disposed)return
  if(res.ok){
   if(camera.nation===code){showNotice('');draw()}
  }else if(camera.nation===code){
   showNotice('Mappa di base offline · '+countries[code]+' non scaricata ('+kb+' KB)',code)
  }
 }
 function prefetchVisible(){
  clearTimeout(panTimer)
  if(!navigator.onLine)return
  panTimer=setTimeout(async()=>{
   if(disposed||!navigator.onLine)return
   const view=floating?{...camera,y:camera.y+offset/verticalScale(camera.k,camera.aspect||1),usable,offset}:camera
   const {geo}=atlasProjection(view,W,H)
   const [lonMin,latMax]=geo(0,0),[lonMax,latMin]=geo(W-1,H-1)
   const needed=Atlas.packsForBounds(lonMin,latMin,lonMax,latMax).filter(id=>!Atlas.isLoaded(id))
   if(!needed.length)return
   const res=await Atlas.ensurePacks(needed)
   if(!disposed&&res.loaded.length)draw()
  },220)
 }
 let animationTimer
 function draw(){
  clearInterval(animationTimer)
  const {k}=camera
  camera.x=clamp(camera.x,minX,maxX)
  camera.y=clamp(camera.y,minY,maxY)
  const activePid=Atlas.packForCountry(camera.nation||'IT')
  if(activePid)Atlas.pin([activePid])
  const view=floating?{...camera,y:camera.y+offset/verticalScale(k,camera.aspect||1),usable,offset}:camera
  cells=italyArt(canvas,view,layers)
  if(canvas.animateDetails&&state?.profile.motion&&!reduced()){
   const start=performance.now()
   animationTimer=setInterval(()=>{
    if(!document.hidden&&!disposed&&!reduced())canvas.animateDetails(performance.now()-start)
   },130)
  }
  if(marker){
   const [x,y]=atlasProjection(view,W,H).screen(layers.position.coords)
   marker.hidden=x<0||x>=W||y<0||y>=H
   marker.style.left=(x+.5)*100/W+'%'
   marker.style.top=(y+.5)*100/H+'%'
  }
  if(floating)Object.assign(camera,{hits:view.hits,layout:view.layout,layoutKey:view.layoutKey,neighborLabels:view.neighborLabels,offset})
  minus.disabled=k<=floorZoom();plus.disabled=k>=maxZoom()
  const back=camera.id&&!isSingleRegion(camera.id)?countries[camera.nation]:'Stati'
  if(reset.dataset.back!==back){
   reset.dataset.back=back
   const returning=!!(camera.id&&!isSingleRegion(camera.id))
   reset.classList.toggle('back',returning)
   reset.innerHTML=returning?backIcon:pixelText(back,2)
   reset.setAttribute('aria-label','Mostra '+back)
  }
  syncBox()
 }
 function syncBox(){
  const nationBox=overlay.querySelector('.nationBox')
  if(!nationBox)return
  const nationLabel=countries[camera.nation]||''
  const showRegion=!!(camera.id&&!isSingleRegion(camera.id)&&atlasRegions[camera.id])
  const fullReg=showRegion?atlasRegions[camera.id][0]:''
  const regLabel=showRegion?(fullReg.length>16?shortRegionLabel(fullReg):fullReg):''
  const key=camera.nation+'|'+fullReg
  if(nationBox.dataset.key===key)return
  nationBox.dataset.key=key
  nationBox.classList.toggle('hasRegion',showRegion)
  nationBox.classList.toggle('compact',!showRegion&&nationLabel.length>10)
  nationBox.setAttribute('aria-label','Centra '+(showRegion?fullReg:nationLabel))
  if(showRegion){
   nationBox.innerHTML='<span class="nationName'+(nationLabel.length>10?' compact':'')+'">'+esc(nationLabel)+'</span><small class="regionName'+(regLabel.length>11?' compact':'')+'">'+esc(regLabel)+'</small>'
   const region=nationBox.querySelector('.regionName')
   if(region.scrollWidth>region.clientWidth)region.textContent=shortRegionLabel(fullReg)
  }else{
   nationBox.innerHTML='<span class="nationOnly">'+esc(nationLabel)+'</span>'
  }
 }
 function update(){
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 function nationalScale(code){
  if(code==='IT')return base
  if(code==='FR')return minimum
  const {a,b,c,e,single}=nationBounds(code)
  const asp=countryAspect(code)
  return single?regionScale(single,W,usable):Math.min((W-20)/(c-a),(usable-42)/((e-b)*asp))
 }
 function floorZoom(){return ['IT','FR'].includes(camera.nation)?minimum:nationalScale(camera.nation)}
 function maxZoom(){return zoomLimit(camera.id||(['IT','FR'].includes(camera.nation)?1:34))}
 function focus(target){
  clearTimeout(pending);pending=null
  const nation=target===-1?'FR':countries[target]?target:countryOf(target)||'IT'
  const bounds=nationBounds(nation)
  const id=typeof target==='number'&&target>0?target:bounds.single
  const [,a,b,c,e]=atlasRegions[id]||['',bounds.a,bounds.b,bounds.c,bounds.e]
  const aspect=countryAspect(nation)
  Object.assign(camera,{id,nation,aspect,x:(a+c)/2,y:(b+e)/2,k:id?regionScale(id,W,usable):nationalScale(nation)})
  const preset=atlasCatalog.countries[nation]?.view
  if(!id&&preset)Object.assign(camera,{x:preset.x,y:preset.y})
  select.value=id
  overlay.querySelector('.caption').innerHTML=pixelText(id?atlasRegions[id][0]:'Tocca una regione')
  showNotice('')
  draw()
  loadCountryPack(nation)
 }
 function zoom(factor,x=0,y=0,dx=0,dy=0){
  clearTimeout(pending);pending=null
  const old=camera.k,asp=camera.aspect||1
  let k=clamp(old*factor,floorZoom(),maxZoom())
  if(camera.id){
   const fit=regionScale(camera.id,W,usable)
   if(Math.abs(k-fit)<1e-8)k=fit
  }
  camera.x+=(x-dx)/old-x/k;camera.y+=(y-dy)/verticalScale(old,asp)-y/verticalScale(k,asp);camera.k=k
  update()
  prefetchVisible()
 }
 const pointers=new Set()
 let start,last,tap,blocked,pending
 function pos(e){
  const b=canvas.getBoundingClientRect(),s=Math.min(b.width/W,b.height/H)
  return [(e.clientX-b.left-b.width/2)/s,(e.clientY-b.top-b.height/2)/s]
 }
 canvas.style.touchAction='none'
 canvas.ondblclick=()=>{
  clearTimeout(pending);pending=null;tap=false
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.add(e.pointerId)
  blocked=pointers.size>1||!!pending
  clearTimeout(pending);pending=null
  start=last=pos(e);tap=!blocked
 }
 canvas.onpointermove=e=>{
  if(blocked||!pointers.has(e.pointerId))return
  const p=pos(e)
  if(tap&&Math.hypot(p[0]-start[0],p[1]-start[1])<3)return
  tap=false
  zoom(1,0,0,p[0]-last[0],p[1]-last[1]);last=p
 }
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);tap=false}
 canvas.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||!tap)return
  const [u,v]=pos(e),x=Math.round(u+W/2),y=Math.round(v+H/2)
  if(x<0||x>=W||y<0||y>=H)return
  if(e.pointerType==='touch'){
   pending=setTimeout(()=>{pending=null;choose(x,y)},280)
  }else choose(x,y)
 }
 function choose(x,y){
  if(onPoint){onPoint(atlasProjection(camera,W,H).geo(x,y));draw();return}
  const hits=camera.hits.filter(([a,b,w,,,h])=>Math.abs(x-a)<w&&Math.abs(y-b)<h)
  const distance=([a,b])=>(x-a)**2+(y-b)**2
  if(hits.length){
   const [,,,r,city]=hits.sort((a,b)=>distance(a)-distance(b))[0]
   if(!city){
    if(Atlas.isCountryLoaded(countryOf(r)))focus(r)
    else loadCountryPack(countryOf(r),true)
    return
   }
   const caption=overlay.querySelector('.caption')
   caption.innerHTML='<canvas width="21" height="22"></canvas><div><b></b><small></small></div>'
   caption.querySelector('canvas').getContext('2d').drawImage(monumento(city),0,0)
   caption.querySelector('b').textContent=typeof displayPlaceName==='function'?displayPlaceName(city[0],countryOf(r)):city[0]
   caption.querySelector('small').textContent=city[3]
   return
  }
  // Cerca la cella terrestre più vicina al tocco (da pack dettagliato o sfondo Europa).
  let hitReg=0,hitBgCountry='',best=26
  const euIso=geoEuropa.iso
  for(let j=Math.max(0,y-5);j<=Math.min(H-1,y+5);j++)for(let i=Math.max(0,x-5);i<=Math.min(W-1,x+5);i++){
   const raw=cells[j*W+i]
   if(!raw)continue
   const d2=(x-i)**2+(y-j)**2
   if(d2>=best)continue
   if(raw&BG_FLAG){
    const cc=euIso[(raw>>3)&0xfff]||''
    if(cc&&countries[cc]){hitReg=0;hitBgCountry=cc;best=d2}
   }else{
    const r=raw>>3
    if(r&&atlasRegions[r]){hitReg=r;hitBgCountry='';best=d2}
   }
  }
  const atCountryLevel=!camera.id||isSingleRegion(camera.id)
  if(hitReg){
   const targetNation=countryOf(hitReg)
   if(atCountryLevel&&targetNation&&targetNation!==camera.nation){
    focus(targetNation)
    return
   }
   if(hitReg!==camera.id)focus(hitReg)
   return
  }
  if(hitBgCountry&&hitBgCountry!==camera.nation){
   if(atCountryLevel){
    focus(hitBgCountry)
   }else{
    const view=floating?{...camera,y:camera.y+offset/verticalScale(camera.k,camera.aspect||1),usable,offset}:camera
    const [lon,lat]=atlasProjection(view,W,H).geo(x,y)
    const pid=Atlas.packForCountry(hitBgCountry)
    if(navigator.onLine&&pid){
     showNotice('Carico '+countries[hitBgCountry]+'…')
     Atlas.ensurePack(pid).then(res=>{
      if(disposed)return
      const targetReg=res.ok?atlasRegion(lon,lat):0
      focus(targetReg||hitBgCountry)
     })
    }else focus(hitBgCountry)
   }
  }
 }
 canvas.onwheel=e=>{e.preventDefault();if(e.ctrlKey)return;zoom(e.deltaY<0?1.25:.8,...pos(e))}
 select.onchange=()=>focus(+select.value)
 let picker
 reset.onclick=()=>{
  if(camera.id&&!isSingleRegion(camera.id))focus(camera.nation)
  else picker=chooseNation(camera.nation,focus)
 }
 minus.onclick=()=>zoom(1/1.5);plus.onclick=()=>zoom(1.5)
 const observer=floating?new ResizeObserver(()=>{
  const fit=camera.id?regionScale(camera.id,W,usable):nationalScale(camera.nation)
  measure()
  const box=overlay.querySelector('.nationBox')
  if(box)delete box.dataset.key
  if(camera.k===fit)camera.k=camera.id?regionScale(camera.id,W,usable):nationalScale(camera.nation)
  draw()
 }):null
 observer?.observe(canvas)
 function dispose(){
  disposed=true;clearInterval(animationTimer)
  picker?.remove()
  observer?.disconnect()
  clearTimeout(pending);clearTimeout(panTimer);cancelAnimationFrame(frame)
  overlay.replaceChildren()
 }
 if(exit)overlay.querySelector('header button').onclick=exit
 labelButtons(overlay)
 if(camera.k){
  select.value=camera.id
  overlay.querySelector('.caption').innerHTML=pixelText(camera.id?atlasRegions[camera.id][0]:'Tocca una regione')
  draw()
  loadCountryPack(camera.nation||'IT')
 }else focus(initial)
 return {draw,focus,dispose,close:exit,syncBox,recenter:()=>focus(camera.id||camera.nation)}
}
