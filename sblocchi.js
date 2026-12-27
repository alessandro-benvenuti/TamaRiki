'use strict';

const MAX_STEP_METERS = 400;
const EARTH_RADIUS_METERS = 6371000;
const DEG_TO_RAD = Math.PI / 180;

function isValidCoord(coord) {
  if (!Array.isArray(coord) || coord.length < 2) {
    return false;
  }
  const lon = coord[0];
  const lat = coord[1];
  return (
    typeof lon === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

function equirectangularDistanceMeters(lon1, lat1, lon2, lat2) {
  const cosLat =
    lat1 * lat2 <= 0
      ? 1
      : Math.cos(Math.min(Math.abs(lat1), Math.abs(lat2)) * DEG_TO_RAD);
  const dx = (lon2 - lon1) * DEG_TO_RAD * cosLat;
  const dy = (lat2 - lat1) * DEG_TO_RAD;
  return EARTH_RADIUS_METERS * Math.hypot(dx, dy);
}

function visitRide(ride, visit) {
  if (!ride || typeof ride !== 'object' || typeof visit !== 'function') {
    return;
  }

  let hasLast = false;
  let lastLon = 0;
  let lastLat = 0;

  function emit(lon, lat) {
    const cleanLon = lon === 0 ? 0 : lon;
    const cleanLat = lat === 0 ? 0 : lat;
    if (hasLast && cleanLon === lastLon && cleanLat === lastLat) {
      return;
    }
    hasLast = true;
    lastLon = cleanLon;
    lastLat = cleanLat;
    visit([cleanLon, cleanLat]);
  }

  function emitPlace(place) {
    if (place && typeof place === 'object' && isValidCoord(place.coords)) {
      emit(place.coords[0], place.coords[1]);
    }
  }

  emitPlace(ride.from);

  if (Array.isArray(ride.segments)) {
    for (let i = 0; i < ride.segments.length; i++) {
      const segment = ride.segments[i];
      if (!Array.isArray(segment)) {
        continue;
      }

      let hasPrev = false;
      let prevLon = 0;
      let prevLat = 0;

      for (let j = 0; j < segment.length; j++) {
        const coord = segment[j];
        if (!isValidCoord(coord)) {
          hasPrev = false;
          continue;
        }

        const lon = coord[0];
        const lat = coord[1];

        if (!hasPrev) {
          emit(lon, lat);
          prevLon = lon;
          prevLat = lat;
          hasPrev = true;
          continue;
        }

        const dist = equirectangularDistanceMeters(prevLon, prevLat, lon, lat);
        if (dist > MAX_STEP_METERS) {
          const steps = Math.ceil(dist / MAX_STEP_METERS);
          const dLon = lon - prevLon;
          const dLat = lat - prevLat;
          for (let k = 1; k < steps; k++) {
            const t = k / steps;
            emit(prevLon + dLon * t, prevLat + dLat * t);
          }
        }

        emit(lon, lat);
        prevLon = lon;
        prevLat = lat;
      }
    }
  }

  if (Array.isArray(ride.stops)) {
    for (let i = 0; i < ride.stops.length; i++) {
      emitPlace(ride.stops[i]);
    }
  }

  emitPlace(ride.to);
}

// Gli indici delle scene servono al disegno. Solo gli ID finiscono nel profilo.
const sceneRules=[
 ['colline',0,'Disponibile dalla partenza'],
 ['alpi',1,'Attraversa le Alpi o una valle alpina.'],
 ['costa',2,'Pedala lungo la costa, entro circa 2 km dal mare.'],
 ['pianura',4,'Attraversa una zona pianeggiante sotto i 300 m.'],
 ['lago',8,'Passa vicino a un lago, per esempio il Garda.'],
 ['borgo',32,'Visita un borgo come San Gimignano, Alba o Assisi.'],
 ['provenza',64,'Pedala in Provenza o sulla Costa Azzurra.'],
 ['bosco',16,'Attraversa una zona di bosco fitto.']
].map(([id,bit,hint],index)=>({id,bit,hint,index,name:landscapes[index]}))
function homeIndex(profile){
 const found=sceneRules.find(s=>s.id===profile.background&&profile.unlocked.includes(s.id))
 return found?.index||0
}
function landscapeFlags(point,flagCache){
 const id=atlasRegion(...point)
 const [x,y]=worldPoint(point).map(Math.round)
 // Prima controlla eventuali flag espliciti dei microstati (es. MC -> costa, VA -> pianura).
 const microPack=Atlas.getPack('micro')
 const microFlags=microPack?.meta.micro?.[String(id)]?.flags
 if(microFlags)return microFlags
 // Individua il pacchetto proprietario della regione (o, se id===0, il pacchetto contenente la cella).
 const pid=id?Atlas.packForRegion(id):''
 const candidates=pid?[Atlas.getPack(pid)]:Atlas.loadedPacks()
 for(const pack of candidates){
  if(!pack||!pack.W)continue
  const lx=x-pack.ox,ly=y-pack.oy
  if(lx<0||ly<0||lx>=pack.W||ly>=pack.H)continue
  let grid=flagCache?.get(pack.id)
  if(grid===undefined){
   grid=pack.flgRle&&pack.flgRle.length?decodeRLEBytes(pack.flgRle,pack.W*pack.H):null
   flagCache?.set(pack.id,grid)
  }
  if(!grid)continue
  const v=grid[ly*pack.W+lx]
  if(v||id)return v
 }
 return 0
}
// Indice a celle di 0,25°. Ogni centro compare nelle celle che possono
// intersecare il suo raggio di 2 km, anche alle latitudini del Nord Europa.
function cityBins(){
 const bins=new Map()
 for(const {name,coords:[x,y],region} of Atlas.places()){
  const dx=.0181/Math.cos(y*DEG_TO_RAD)
  const city={id:region+':'+name,x,y}
  for(let i=Math.floor((x-dx)*4);i<=Math.floor((x+dx)*4);i++)
   for(let j=Math.floor((y-.0181)*4);j<=Math.floor((y+.0181)*4);j++){
    const key=i*1000+j
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(city)
   }
 }
 return bins
}
function surveyRides(rides){
 const bins=cityBins(),sample=atlasSampler(),cache=new Map()
 for(const ride of rides){
  const cities=new Set()
  let flags=0,nature=0,lastCell
  visitRide(ride,p=>{
   const [lon,lat]=p
   const nearby=bins.get(Math.floor(lon*4)*1000+Math.floor(lat*4))
   if(nearby)for(const c of nearby){
    if(!cities.has(c.id)&&equirectangularDistanceMeters(lon,lat,c.x,c.y)<=2000)cities.add(c.id)
   }
   const [x,y]=worldPoint(p).map(Math.round)
   const cell=x*100000+y
   if(cell===lastCell)return
   lastCell=cell
   const bits=landscapeFlags(p,cache)
   flags|=bits
   nature|=bits&31
   const terrain=sample(x,y)&7
   if(terrain>=6)nature|=1
   // Collina stimata dai terreni intermedi non già classificati.
   else if(terrain>=2&&terrain<=4&&!(bits&31)&&!ride.geoPending)nature|=32
  })
  ride.visits={cities:[...cities],nature:nature.toString(2).split('1').length-1,flags}
 }
}
function discover(profile,rides){
 const pending=rides.filter(r=>!r.visits)
 if(pending.length)surveyRides(pending)
 let flags=0
 for(const ride of rides)flags|=ride.visits.flags
 const fresh=sceneRules.filter(s=>(flags&s.bit)&&!profile.unlocked.includes(s.id))
 profile.unlocked.push(...fresh.map(s=>s.id))
 return fresh
}

function scenePicker(fresh=null){
 if(fresh?.length)Suoni.fx('sparkle')
 const dialog=document.querySelector('#scenes')
 const available=sceneRules
 const count=available.filter(s=>state.profile.unlocked.includes(s.id)).length
 const title=fresh?(fresh.length===1?'Nuovo paesaggio':'Nuovi paesaggi'):'Paesaggi · '+count+'/'+available.length
 dialog.innerHTML='<header><h2 tabindex="-1" autofocus>'+title+'</h2><button class="dismiss" aria-label="Chiudi">×</button></header>'+
  '<div class="sceneList"></div>'+(fresh?'<button class="later">Più tardi</button>':'')
 dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 if(fresh)dialog.querySelector('.later').onclick=()=>dialog.close()
 const sample=document.createElement('canvas')
 sample.width=130;sample.height=282
 for(const s of fresh||available){
  const open=state.profile.unlocked.includes(s.id),chosen=s.index===homeIndex(state.profile)
  const btn=document.createElement('button')
  btn.type='button';btn.className='sceneChoice'
  btn.disabled=!open
  btn.setAttribute('aria-pressed',String(chosen))
  btn.innerHTML='<canvas aria-hidden="true" width="124" height="74"></canvas><span>'+s.name+'<small>'+
   (chosen?'In uso':open?(fresh?'Usa':'Scegli'):s.hint)+'</small></span>'
  paint(sample.getContext('2d'),0,1,0,{}, {},s.index)
  btn.querySelector('canvas').getContext('2d').drawImage(sample,3,111,124,74,0,0,124,74)
  btn.onclick=()=>{
   if(chosen)return dialog.close()
   commit((_,data)=>{
    if(!data.profile.unlocked.includes(s.id))throw Error('Paesaggio bloccato')
    data.profile.background=s.id
   },()=>{
    dialog.close()
    // Dalla raccolta aggiorna la scena già aperta. Altrimenti resta sulla tappa.
    if(!fresh&&main.classList.contains('home'))sceneOn(true)
   })
  }
  dialog.querySelector('.sceneList').append(btn)
 }
 dialog.showModal()
 dialog.querySelector('h2').focus({preventScroll:true})
 dialog.querySelector('.sceneList').scrollTop=0
}
