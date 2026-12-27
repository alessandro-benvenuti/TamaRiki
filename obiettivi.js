// Motore obiettivi/achievement: metriche dal diario, catalogo estendibile, valutazione e formattazione.
const Obiettivi=(()=>{
 const CATEGORIES=[
  {id:'distanza',label:'Distanze'},
  {id:'tempo',label:'Tempi'},
  {id:'esplorazione',label:'Esplorazione'},
  {id:'segreti',label:'Segreti'}
 ]
 const CATEGORY_IDS=new Set(CATEGORIES.map(c=>c.id))

 const catalog=[]
 const byId=new Map()

 function register(def){
  if(!def||typeof def.id!=='string'||!def.id.trim())throw Error('ID obiettivo mancante')
  if(!CATEGORY_IDS.has(def.category))throw Error('Categoria obiettivo non valida: '+def.category)
  const item={
   id:def.id.trim(),
   category:def.category,
   title:String(def.title||'').trim(),
   desc:String(def.desc||'').trim(),
   secret:!!def.secret, xp:def.xp||10, series:def.series, tier:def.tier,
   hint:def.hint?String(def.hint).trim():'',
   target:Number.isFinite(def.target)&&def.target>0?def.target:1,
   unit:def.unit||null,
   progress:typeof def.progress==='function'?def.progress:null,
   check:typeof def.check==='function'?def.check:null
  }
  if(byId.has(item.id)){
   const idx=catalog.findIndex(x=>x.id===item.id)
   catalog[idx]=item
  }else{
   catalog.push(item)
  }
  byId.set(item.id,item)
  return item
 }

 const series=[]
 function medal(id,category,title,desc,unit,key,targets,legacy={}){
  const levels=targets.map((target,i)=>register({
   id:legacy[i]||id+'_'+(i+1),series:id,tier:i+1,category,title,desc,unit,
   target,xp:(i+1)*10,progress:m=>unit==='km'?m[key]/1000:m[key]
  }))
  series.push({id,levels})
 }
 medal('fondista','distanza','Fondista','Chilometri in una tappa','km','maxRideMeters',[10,20,50,100,150])
 medal('viandante','distanza','Viandante','Chilometri in un viaggio','km','maxTripMeters',[150,300,500,750,1000])
 medal('macina','distanza','Macinachilometri','Chilometri totali','km','totalMeters',[500,1000,2000,3500,5000],{1:'thousand'})
 medal('scalatore','distanza','Scalatore','Dislivello positivo in una tappa GPX','m','gpxClimb',[100,250,500,750,1000])
 medal('inarrestabile','tempo','Inarrestabile','Durata di una tappa','min','maxRideMinutes',[60,120,240,360,480])
 medal('pellegrino','tempo','Pellegrino','Giorni di pedalata in un viaggio','giorni','maxTripDays',[2,3,4,5,6])
 medal('veterano','tempo','Veterano','Tempo totale in sella','min','totalMinutes',[600,1500,3000,6000,15000],{0:'saddle_10h'})
 medal('tour','esplorazione','Grand Tour','Regioni italiane visitate','regioni','italianRegionCount',[2,4,6,10,16])
 medal('passaggio','esplorazione','Di passaggio','Città della mappa in una tappa','città','maxCities',[2,3,4,5,7])
 medal('cartografo','esplorazione','Cartografo','Città della mappa visitate','città','cityCount',[5,15,30,60,100])
 medal('confine','esplorazione','Oltreconfine','Stati in una tappa','stati','maxCountries',[1,2,3])
 medal('globo','esplorazione','Globetrotter','Stati visitati','stati','countryCount',[2,4,6,10,15],{0:'countries_2'})
 medal('natura','esplorazione','Naturalista','Ambienti diversi in una tappa','ambienti','maxNature',[2,3,4,5,6])
 for(const [id,title,desc,hint,check] of [
  ['sixseven','Six seven','I chilometri che farebbe Jack','Due cifre da meme.',m=>m.sixseven],
  ['alba',"Alba all’alba","Parti tra le 5 e le 6:59 da un luogo con Alba nel nome.","Quando il luogo e l’ora coincidono.",m=>m.alba],
  ['duo','Duolingo può aspettare','Arriva tra le 23:55 e le 23:59.','Il gufo sta perdendo la pazienza.',m=>m.duo],
  ['italia','Giro d’Italia','Pedala in tutte le 20 regioni italiane.','Dalle Alpi alle isole.',m=>m.italianRegionCount>=20],
  ['anello','Punto e a capo','Torna alla partenza dopo almeno 100 km in una tappa.','Un lungo giro per tornare a casa.',m=>m.loop],
  ['paris','vienimi a trovare','Parti dall’Italia e arriva a Parigi in un viaggio.','Il traguardo è sugli Champs-Élysées.',m=>m.paris],
  ['birthday','Buon compleanno, Riki!','Pedala l’11 novembre.','Undici e undici.',m=>m.birthday],
  ['panorama','Cartoline','Sblocca tutti gli otto paesaggi.','Una casa per ogni panorama.',m=>m.unlockedScenes>=8]
 ])register({id,title,desc,hint,category:'segreti',secret:true,xp:30,progress:m=>Number(check(m))})

 const thresholds=[0,30,90,170,270,400,550,730,930,1150,1400,1680,2000]
 function rank(data){
  const ids=new Set([...(data.profile?.awards||[]),...(data.achievements||[]).map(r=>r.id)])
  let xp=0
  for(const id of ids)xp+=byId.get(id)?.xp||0
  const level=thresholds.filter(n=>xp>=n).length
  return {xp,level,next:thresholds[level],base:thresholds[level-1]}
 }
 function near(a,b,km){
  if(!a||!b)return false
  return Math.hypot((a[0]-b[0])*Math.cos(a[1]*Math.PI/180),a[1]-b[1])*111.195<=km
 }
 function rideMeters(r){
  return r.declaredMeters??r.estimatedMeters??0
 }
 function localHour(iso){
  if(typeof iso!=='string')return null
  const m=iso.match(/T(\d{2}):(\d{2})/)
  return m?Number(m[1])+Number(m[2])/60:null
 }
 function countryForRegion(id){
  if(typeof countryOf==='function')return countryOf(id)
  if(id>=1&&id<=20)return 'IT'
  return ''
 }

 // Calcola in un'unica passata tutte le metriche utili per obiettivi di distanza, tempo, geografia e diario.
 function metrics(data){
  const rides=Array.isArray(data?.rides)?data.rides:[]
  const trips=Array.isArray(data?.trips)?data.trips:[]
  const profile=data?.profile||{}
  const dayMeters=new Map()
  const regions=new Set()
  const italianRegions=new Set()
  const countriesVisited=new Set()
  const ridesById=new Map()
  let totalMeters=0,maxRideMeters=0,totalMs=0,maxRideMs=0
  let totalAscentMeters=0,maxRideAscent=0,gpxCount=0,crossBorderRides=0
  const cities=new Set()
  let maxCities=0,maxNature=0,maxCountries=0,maxTripMeters=0,gpxClimb=0
  let alba=false,birthday=false,duo=false,sixseven=false,loop=false,paris=false
  let earlyRides=0,nightRides=0

  for(const ride of rides){
   ridesById.set(ride.id,ride)
   const m=rideMeters(ride)
   totalMeters+=m
   if(m>maxRideMeters)maxRideMeters=m
   const startDay=typeof ride.start==='string'?ride.start.slice(0,10):''
   const endDay=typeof ride.end==='string'?ride.end.slice(0,10):''
   if(startDay)dayMeters.set(startDay,(dayMeters.get(startDay)||0)+m)

   const ms=Math.max(0,Date.parse(ride.end)-Date.parse(ride.start))
   if(Number.isFinite(ms)){
    totalMs+=ms
    if(ms>maxRideMs)maxRideMs=ms
   }

   if(ride.kind==='gpx')gpxCount++
   if(typeof ride.ascentMeters==='number'&&Number.isFinite(ride.ascentMeters)&&ride.ascentMeters>0){
    totalAscentMeters+=ride.ascentMeters
    if(ride.ascentMeters>maxRideAscent)maxRideAscent=ride.ascentMeters
   }

   const sh=localHour(ride.start),eh=localHour(ride.end)
   if(ride.kind==='gpx'&&Number.isFinite(ride.ascentMeters))gpxClimb=Math.max(gpxClimb,ride.ascentMeters)
   alba||=sh>=5&&sh<7&&[ride.from?.name,ride.from?.town].some(n=>/alba/i.test(n))
   birthday||=[startDay,endDay].some(day=>day.endsWith('-11-11'))
   duo||=eh>=23+55/60
   sixseven||=Math.round(m/1000)===67
   const a=ride.from,b=ride.to
   loop||=m>=100000&&(near(a?.coords,b?.coords,2)||
    (near(a?.coords,b?.coords,15)&&a.name&&a.country===b.country&&
     (a.town||a.name).toLowerCase()===(b.town||b.name||'').toLowerCase()))
   const stops=new Set(ride.visits?.cities||[])
   for(const id of stops)cities.add(id)
   maxCities=Math.max(maxCities,stops.size)
   maxNature=Math.max(maxNature,ride.visits?.nature||0)
   if(sh!==null&&sh<7)earlyRides++
   if((eh!==null&&eh>=21)||(startDay&&endDay&&endDay>startDay))nightRides++

   const rideCountries=new Set()
   const addRegion=rid=>{
    if(!Number.isInteger(rid)||rid<=0||(typeof atlasRegions!=='undefined'&&!atlasRegions[rid]))return
    regions.add(rid)
    if(rid>=1&&rid<=20)italianRegions.add(rid)
    const cc=countryForRegion(rid)
    if(cc){countriesVisited.add(cc);rideCountries.add(cc)}
   }
   for(const rid of ride.regions||[])addRegion(rid)
   addRegion(ride.from?.region)
   addRegion(ride.to?.region)
   for(const stop of ride.stops||[])addRegion(stop?.region)
   for(const cc of [ride.from?.country,ride.to?.country,...(ride.stops||[]).map(s=>s?.country)]){
    if(typeof cc==='string'&&/^[A-Z]{2}$/.test(cc)&&(typeof countries==='undefined'||countries[cc])){countriesVisited.add(cc);rideCountries.add(cc)}
   }
   maxCountries=Math.max(maxCountries,rideCountries.size)
   if(rideCountries.size>=2)crossBorderRides++
  }

  let maxTripDays=0
  for(const trip of trips){
   const days=new Set()
   let meters=0
   const order=[...new Set(trip.order||[])]
   const from=ridesById.get(order[0])?.from,to=ridesById.get(order.at(-1))?.to
   paris||=(from?.country==='IT'||(!from?.country&&countryForRegion(from?.region)==='IT'))&&
    (near(to?.coords,[2.3522,48.8566],8)||(to?.country==='FR'&&/^(paris|parigi)$/i.test(to.town||to.name)))
   for(const rid of order){
    const r=ridesById.get(rid)
    if(r)meters+=rideMeters(r)
    if(r?.start)days.add(r.start.slice(0,10))
   }
   maxTripMeters=Math.max(maxTripMeters,meters)
   if(days.size>maxTripDays)maxTripDays=days.size
  }

  const maxDayMeters=dayMeters.size?Math.max(...dayMeters.values()):0
  return {
   maxTripMeters,gpxClimb,maxCities,maxNature,maxCountries,cityCount:cities.size,alba,birthday,duo,sixseven,loop,paris,
   totalMeters,maxRideMeters,maxDayMeters,century:maxDayMeters>=100000,
   totalMinutes:totalMs/60000,maxRideMinutes:maxRideMs/60000,
   totalAscentMeters,maxRideAscent,
   rideCount:rides.length,tripCount:trips.length,gpxCount,
   distinctDays:dayMeters.size,maxTripDays,
   regions,regionCount:regions.size,
   italianRegions,italianRegionCount:italianRegions.size,
   countries:countriesVisited,countryCount:countriesVisited.size,
   crossBorderRides,
   unlockedScenes:Array.isArray(profile.unlocked)?profile.unlocked.length:1,
   earlyRides,nightRides
  }
 }

 // Valuta tutti gli obiettivi del catalogo preservando quelli già sbloccati nel DB.
 function evaluate(data,savedList=[],nowISO=new Date().toISOString()){
  const m=metrics(data)
  const existing=new Map()
  for(const rec of savedList||[])if(rec&&typeof rec.id==='string')existing.set(rec.id,rec)
  for(const id of data?.profile?.awards||[]){
   if(byId.has(id)&&!existing.has(id))existing.set(id,{id,unlockedAt:null,progress:byId.get(id).target,target:byId.get(id).target})
  }
  // Un premio precedente può corrispondere al secondo grado della nuova serie.
  for(const group of series){
   const last=group.levels.findLast(d=>existing.has(d.id))
   if(last)for(const d of group.levels.slice(0,last.tier-1)){
    if(!existing.has(d.id))existing.set(d.id,{id:d.id,unlockedAt:existing.get(last.id).unlockedAt})
   }
  }
  const records=[]
  const newlyUnlocked=[]
  for(const def of catalog){
   const prev=existing.get(def.id)||null
   const rawValue=def.progress?Number(def.progress(m))||0:0
   const value=Math.max(0,rawValue)
   const reached=def.check?!!def.check(m,data):value>=def.target
   const alreadyUnlocked=!!prev&&prev.unlocked!==false
   if(alreadyUnlocked){
    const rec={
     id:def.id,
     unlockedAt:prev.unlockedAt||null,
     progress:Math.max(def.target,prev.progress||0,value),
     target:def.target
    }
    if(prev.rideId)rec.rideId=prev.rideId
    records.push(rec)
   }else if(reached){
    const rec={
     id:def.id,
     unlockedAt:nowISO,
     progress:Math.max(def.target,value),
     target:def.target
    }
    records.push(rec)
    newlyUnlocked.push(def)
   }
  }
  return {metrics:m,records,newlyUnlocked}
 }

 function formatDuration(minutes){
  const mins=Math.max(0,Math.round(minutes))
  if(mins<60)return mins+' min'
  const h=Math.floor(mins/60),rem=mins%60
  return rem?h+'h'+String(rem).padStart(2,'0'):h+'h'
 }
 function formatValue(value,unit){
  if(unit==='km')return Number(value).toLocaleString('it-IT',{maximumFractionDigits:1})+' km'
  if(unit==='min')return formatDuration(value)
  if(unit==='m')return Math.round(value).toLocaleString('it-IT')+' m'
  return String(Math.floor(value))
 }
 function formatProgress(value,target,unit){
  const clamped=Math.min(value,target)
  if(unit==='km')return (Math.floor(clamped*10)/10).toLocaleString('it-IT',{maximumFractionDigits:1})+' / '+Number(target).toLocaleString('it-IT')+' km'
  if(unit==='min')return formatDuration(Math.floor(clamped))+' / '+formatDuration(target)
  if(unit==='m')return Math.floor(clamped).toLocaleString('it-IT')+' / '+Math.round(target).toLocaleString('it-IT')+' m'
  return Math.floor(clamped)+' / '+target+(unit?' '+unit:'')
 }

 function viewModel(data){
  const m=metrics(data)
  const saved=new Map()
  for(const rec of data?.achievements||[])if(rec?.id)saved.set(rec.id,rec)
  for(const id of data?.profile?.awards||[]){
   if(byId.has(id)&&!saved.has(id))saved.set(id,{id,unlockedAt:null,progress:byId.get(id).target,target:byId.get(id).target})
  }
  const items=catalog.map(def=>{
   const rec=saved.get(def.id)||null
   const unlocked=!!rec
   const current=def.progress?Math.max(0,Number(def.progress(m))||0):(unlocked?def.target:0)
   const shown=unlocked?Math.max(def.target,current):Math.min(current,def.target)
   return {
    ...def,
    unlocked,
    unlockedAt:rec?.unlockedAt||null,
    current:shown,
    ratio:Math.min(1,shown/def.target),
    progressText:formatProgress(shown,def.target,def.unit)
   }
  })
  return {
   metrics:m,
   categories:CATEGORIES,
   items,
   unlockedCount:items.filter(x=>x.unlocked).length,
   totalCount:items.length
  }
 }

 function validIds(){
  return new Set(byId.keys())
 }
 function get(id){
  return byId.get(id)||null
 }

 return {series,rank,thresholds,CATEGORIES,catalog,register,get,validIds,metrics,evaluate,viewModel,formatValue,formatProgress}
})()
