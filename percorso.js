// Distanza sferica di Haversine in metri tra due coordinate [lon, lat].
function haversine(a, b) {
  const R=6371008.8, RAD=Math.PI/180;
  const dLat = (b[1] - a[1]) * RAD;
  const dLon = (b[0] - a[0]) * RAD;
  const sLat = Math.sin(dLat / 2);
  const sLon = Math.sin(dLon / 2);
  const h = sLat * sLat + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * sLon * sLon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

// Costruisce un percorso misurato in metri da segmenti [lon, lat] senza colmare i vuoti.
function buildTrack(segments) {
  const edges = [];
  let total = 0;
  let fallback = null;

  // Indicizza solo i lati di lunghezza positiva interni a ciascun segmento.
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    if (!seg.length) continue;
    if (!fallback) fallback = { x: seg[0][0], y: seg[0][1], s };
    for (let i = 0; i < seg.length - 1; i++) {
      const a = seg[i];
      const b = seg[i + 1];
      const end = total + haversine(a, b);
      if (end > total) {
        edges.push({ s, i, ax: a[0], ay: a[1], bx: b[0], by: b[1], start: total, end, west: b[0] < a[0] });
        total = end;
      }
    }
  }

  // Restituisce punto, indici e orientamento ovest alla frazione [0, 1] del percorso.
  function at(fraction) {
    if (!edges.length) {
      return fallback
        ? { point: [fallback.x, fallback.y], segment: fallback.s, edge: 0, west: false }
        : { point: null, segment: -1, edge: -1, west: false };
    }
    const f = fraction <= 0 ? 0 : fraction >= 1 ? 1 : fraction;
    const target = f * total;

    // Ricerca binaria del primo lato la cui lunghezza cumulata raggiunge target.
    let lo = 0;
    let hi = edges.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (edges[mid].end < target) lo = mid + 1;
      else hi = mid;
    }

    const e = edges[lo];
    const t = target <= e.start ? 0 : target >= e.end ? 1 : (target - e.start) / (e.end - e.start);
    const point = t === 0 ? [e.ax, e.ay] : t === 1 ? [e.bx, e.by] : [e.ax + (e.bx - e.ax) * t, e.ay + (e.by - e.ay) * t];
    return { point, segment: e.s, edge: e.i, west: e.west };
  }

  return { meters: total, at };
}

// Un'unica proiezione per l'atlante, i tocchi e le tracce.
const ATLAS_WORLD=(typeof atlasCatalog!=='undefined'&&atlasCatalog.world)||{west:5,north:49,sx:78,sy:104}
function worldPoint([lon,lat]){
 const {west,north,sx,sy}=ATLAS_WORLD
 return [(lon-west)*sx,(north-lat)*sy]
}
// A scala continentale aumenta la distanza tra paralleli, con transizione
// continua alla scala storica italiana. La stessa trasformazione vale per i tocchi.
// Per latitudini elevate (>53° N) aspect compensa lo schiacciamento di plate carrée.
function verticalScale(k,aspect=1){
 return (k+Math.max(0,.115-k)*.28)*aspect
}
function atlasProjection(camera,W,H){
 const {x,y,k,aspect=1}=camera,ky=verticalScale(k,aspect)
 const left=Math.round(x*k-W/2),top=Math.round(y*ky-H/2)
 const px=u=>Math.round(u*k)-left,py=v=>Math.round(v*ky)-top
 return {left,top,px,py,ky,screen(point){
  const [u,v]=worldPoint(point)
  return [px(u),py(v)]
 },geo(i,j){
  const {west,north,sx,sy}=ATLAS_WORLD
  return [west+(i+left)/k/sx,north-(j+top)/ky/sy]
 }}
}
function fitTrack(rides,height=196){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 const include=point=>{
  const [x,y]=worldPoint(point)
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 for(const ride of rides){
  include(ride.from.coords);include(ride.to.coords)
  for(const seg of ride.segments)for(const p of seg)include(p)
 }
 const id=rides[0].to.region||0
 const single=id&&rides.every(v=>v.regions.length&&v.regions.every(n=>n===id))
 const midLat=ATLAS_WORLD.north-((t+b)/2)/ATLAS_WORLD.sy
 const aspect=midLat>53.5?Math.min(1.85,.75/Math.cos(midLat*Math.PI/180)):1
 const spanX=Math.max(1e-3,r-l),spanY=Math.max(1e-3,(b-t)*aspect)
 return {x:(l+r)/2,y:(t+b)/2-3,k:Math.min(9,149/spanX,height/spanY),id:single?id:0,aspect}
}

const riderImage=new Image()
riderImage.src='ciclo.png'
function drawRider(g,screen,point,frame=0,west=false){
 const [x,y]=screen(point)
 if(!riderImage.naturalWidth)return
 g.save()
 g.imageSmoothingEnabled=false
 g.translate(x,y)
 if(west)g.scale(-1,1)
 g.drawImage(riderImage,96*(frame%12),0,96,80,-15,-24,30,25)
 g.restore()
}
function drawTracks(g,screen,rides,cursor=null){
 const paths=[]
 for(const ride of rides){
  for(const [index,seg] of ride.segments.entries()){
   if(cursor&&index>cursor.segment)break
   const partial=cursor&&index===cursor.segment
   const points=partial?seg.slice(0,cursor.edge+1).concat([cursor.point]):seg
   const path=[]
   for(const point of points){
    const [x,y]=screen(point)
    if(x!==path.at(-2)||y!==path.at(-1))path.push(x,y)
   }
   if(path.length>2)paths.push(path)
  }
 }
 const {line,oval}=mapSymbols(g,1,true)
 for(const path of paths)line(path,'#fff1c1',4)
 for(const path of paths)line(path,'#ad3546',2,5,7)
 for(const ride of rides){
  for(const [point,color] of [[ride.from.coords,'#20866a'],[ride.to.coords,'#ef5b33']]){
   const [x,y]=screen(point)
   oval(x,y,3,3,'#392437');oval(x,y,2,2,color)
  }
 }
}

// Una vera ora in sella corrisponde a un secondo di replay.
function replayMs(ride){
 return (Date.parse(ride.end)-Date.parse(ride.start))/3600
}

// Un solo fondale con margine per l'inseguimento. Il terreno non viene
// rigenerato ad ogni fotogramma e i tratti separati restano indipendenti.
function renderLeg(canvas,ride,cam,track=buildTrack(ride.segments)){
 const terrain=document.createElement('canvas'),margin=Math.ceil(canvas.height*.08)+12
 terrain.width=canvas.width+2*margin;terrain.height=canvas.height+2*margin
 italyArt(terrain,cam,{terrainOnly:true})
 const g=canvas.getContext('2d'),{label}=mapSymbols(g,1,true)
 return (fraction,elapsed)=>{
  const cursor=track.at(fraction)
  const point=fraction===1?ride.to.coords:cursor.point
  const [x,y]=worldPoint(point),follow=typeof reduced==="function"&&reduced()?0:.16*Math.sin(Math.PI*fraction)
  const frame={...cam,x:cam.x+(x-cam.x)*follow,y:cam.y+(y-cam.y)*follow}
  const view=atlasProjection(frame,canvas.width,canvas.height)
  const bg=atlasProjection(cam,terrain.width,terrain.height)
  g.drawImage(terrain,bg.left-view.left,bg.top-view.top)
  drawTracks(g,view.screen,[ride],fraction===1?null:cursor)
  const [rx,ry]=view.screen(point)
  const taken=[]
  for(const stop of [ride.to,ride.from]){
   const rawName=typeof displayPlaceName==='function'?displayPlaceName(stop.name,stop.country):stop.name
   const name=[...rawName].map(c=>testo[c]?c:c.normalize('NFD')[0]).filter(c=>c===' '||testo[c]).join('').slice(0,29)
   const [u,v]=view.screen(stop.coords),w=italyNameWidth(name)
   const a=Math.max(w+1,Math.min(194-w,u))
   for(const b of [v+12,v-14]){
    if(b<7||b>canvas.height-8||Math.abs(a-rx)<w+14&&Math.abs(b-ry+12)<18)continue
    if(taken.some(([xx,yy,ww])=>Math.abs(xx-a)<w+ww&&Math.abs(yy-b)<14))continue
    label(name,a,b-3,true);taken.push([a,b,w]);break
   }
   if(ride.to.coords.join()===ride.from.coords.join())break
  }
  drawRider(g,view.screen,point,fraction===1?0:Math.floor(elapsed/80),cursor.west)
 }
}
