// Esportazione e ripristino locale del diario in formato JSON (nessun server esterno).
// Le versioni fino alla 59 salvavano interruttori booleani.
function volumePercent(value){
 return value===false?0:[0,25,50,75,100].includes(value)?value:100
}
const Backup=(()=>{
 const FORMAT='tamariki-backup'
 const VERSION=1
 const MAX_BYTES=32*1024*1024
 const VALID_FILTERS=new Set(['all','last','none'])
 const VALID_KINDS=new Set(['gpx','bici','illustrativo','manuale'])

 function validSceneIds(){
  if(typeof sceneRules!=='undefined'&&Array.isArray(sceneRules))return new Set(sceneRules.map(s=>s.id))
  return new Set(['colline','alpi','costa','pianura','lago','borgo','provenza','bosco'])
 }
 function validAwardIds(){
  if(typeof Obiettivi!=='undefined'&&typeof Obiettivi.validIds==='function')return Obiettivi.validIds()
  return new Set()
 }
 function isPlainObject(v){
  return !!v&&typeof v==='object'&&!Array.isArray(v)
 }
 function cleanCoord(c){
  if(!Array.isArray(c)||c.length<2)return null
  const lon=c[0],lat=c[1]
  if(typeof lon!=='number'||typeof lat!=='number'||!Number.isFinite(lon)||!Number.isFinite(lat))return null
  if(Math.abs(lon)>180||Math.abs(lat)>90)return null
  return [lon===0?0:lon,lat===0?0:lat]
 }
 function cleanPlace(p,label){
  if(!isPlainObject(p))throw Error('Località non valida ('+label+').')
  const name=typeof p.name==='string'?p.name.trim():''
  const coords=cleanCoord(p.coords)
  if(!name||!coords)throw Error('Coordinate o nome mancanti ('+label+').')
  const out={name:name.slice(0,120),coords}
  if(Number.isInteger(p.region)&&p.region>=0&&p.region<=4095)out.region=p.region
  else out.region=0
  if(typeof p.country==='string'&&/^[A-Z]{2}$/.test(p.country))out.country=p.country
  else if(p.country==='')out.country=''
  if(typeof p.province==='string'&&p.province.trim())out.province=p.province.trim().slice(0,120)
  if(typeof p.town==='string'&&p.town.trim())out.town=p.town.trim().slice(0,120)
  if(typeof p.source==='string'&&p.source.trim())out.source=p.source.trim().slice(0,40)
  if(typeof p.rawLabel==='boolean')out.rawLabel=p.rawLabel
  return out
 }
 function validTimestamp(s){
  if(typeof s!=='string'||!s.trim())return false
  const ms=Date.parse(s)
  return Number.isFinite(ms)
 }
 function cleanRide(r,index){
  if(!isPlainObject(r))throw Error('Tappa #'+(index+1)+' non valida.')
  const id=typeof r.id==='string'?r.id.trim():''
  if(!id||id.length>128)throw Error('ID tappa mancante o non valido.')
  if(!validTimestamp(r.start)||!validTimestamp(r.end)||!(Date.parse(r.end)>Date.parse(r.start)))
   throw Error('Orari non validi nella tappa '+id+'.')
  const from=cleanPlace(r.from,'partenza '+id)
  const to=cleanPlace(r.to,'arrivo '+id)
  if(r.stops!=null&&!Array.isArray(r.stops))throw Error('Passaggi non validi nella tappa '+id+'.')
  const stops=(r.stops||[]).map((s,i)=>cleanPlace(s,'passaggio '+(i+1)+' '+id))
  if(!Array.isArray(r.segments))throw Error('Traccia mancante nella tappa '+id+'.')
  const segments=[]
  for(const seg of r.segments){
   if(!Array.isArray(seg)||seg.length===0)throw Error('Segmento traccia non valido nella tappa '+id+'.')
   const pts=[]
   for(const pt of seg){
    const c=cleanCoord(pt)
    if(!c)throw Error('Coordinata traccia non valida nella tappa '+id+'.')
    pts.push(c)
   }
   segments.push(pts)
  }
  // Un punto isolato conserva gli estremi GPS ma non aggiunge distanza.
  if(segments.length&&!segments.some(seg=>seg.some(([x,y])=>x!==seg[0][0]||y!==seg[0][1])))
   throw Error('Segmento senza spostamenti nella tappa '+id+'.')
  const estimatedMeters=typeof r.estimatedMeters==='number'&&Number.isFinite(r.estimatedMeters)&&r.estimatedMeters>=0?Math.round(r.estimatedMeters):null
  const declaredMeters=r.declaredMeters==null?null:(typeof r.declaredMeters==='number'&&Number.isFinite(r.declaredMeters)&&r.declaredMeters>0?Math.round(r.declaredMeters):NaN)
  if(estimatedMeters===null||Number.isNaN(declaredMeters))throw Error('Distanza non valida nella tappa '+id+'.')
  const eff=declaredMeters??estimatedMeters
  if(!(eff>0))throw Error('Distanza nulla o negativa nella tappa '+id+'.')
  const kind=typeof r.kind==='string'&&VALID_KINDS.has(r.kind)?r.kind:'manuale'
  const regions=[]
  if(Array.isArray(r.regions)){
   const seen=new Set()
   for(const reg of r.regions){
    if(Number.isInteger(reg)&&reg>=1&&reg<=4095&&!seen.has(reg)){seen.add(reg);regions.push(reg)}
   }
  }
  const out={
   id,from,to,stops,segments,
   start:r.start,end:r.end,
   estimatedMeters,declaredMeters,
   source:typeof r.source==='string'&&r.source.trim()?r.source.trim().slice(0,40):kind,
   kind,regions,
   tripId:typeof r.tripId==='string'&&r.tripId.trim()?r.tripId.trim():null
  }
  const v=r.visits
  if(v&&Number.isInteger(v.flags)&&v.flags>=0&&v.flags<=127&&Number.isInteger(v.nature)&&v.nature>=0&&v.nature<=6&&Array.isArray(v.cities))
   out.visits={nature:v.nature,flags:v.flags,cities:[...new Set(v.cities.filter(id=>typeof id==='string'&&/^\d{1,4}:.{1,100}$/.test(id)))]}
  if(typeof r.timeZone==='string'&&r.timeZone.trim())out.timeZone=r.timeZone.trim().slice(0,80)
  if(typeof r.geoPending==='boolean')out.geoPending=r.geoPending
  if(typeof r.landOnly==='boolean')out.landOnly=r.landOnly
  if(typeof r.provider==='string'&&r.provider.trim())out.provider=r.provider.trim().slice(0,80)
  if(typeof r.attribution==='string'&&r.attribution.trim())out.attribution=r.attribution.trim().slice(0,160)
  if(Array.isArray(r.autoVia))out.autoVia=r.autoVia.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim().slice(0,80))
  if(r.recordedStart==null||typeof r.recordedStart==='number'&&Number.isFinite(r.recordedStart))out.recordedStart=r.recordedStart??null
  if(r.recordedEnd==null||typeof r.recordedEnd==='number'&&Number.isFinite(r.recordedEnd))out.recordedEnd=r.recordedEnd??null
  if(r.ascentMeters==null||(typeof r.ascentMeters==='number'&&Number.isFinite(r.ascentMeters)&&r.ascentMeters>=0))out.ascentMeters=r.ascentMeters??null
  if(r.speedWindowMs===5000)out.speedWindowMs=5000
  if(r.maxKmh==null||(typeof r.maxKmh==='number'&&Number.isFinite(r.maxKmh)&&r.maxKmh>=0))out.maxKmh=r.maxKmh??null
  return out
 }
 function cleanTrip(t,index,rideIds,assignedRides){
  if(!isPlainObject(t))throw Error('Viaggio #'+(index+1)+' non valido.')
  const id=typeof t.id==='string'?t.id.trim():''
  const title=typeof t.title==='string'?t.title.trim().slice(0,60):''
  if(!id||id.length>128||!title)throw Error('Titolo o ID viaggio non valido.')
  if(!Array.isArray(t.order)||!t.order.length)throw Error('Il viaggio '+title+' non contiene tappe.')
  const seen=new Set(),order=[]
  for(const rid of t.order){
   if(typeof rid!=='string'||!rideIds.has(rid))throw Error('Il viaggio '+title+' fa riferimento a una tappa mancante.')
   if(seen.has(rid))throw Error('Il viaggio '+title+' contiene tappe duplicate.')
   if(assignedRides.has(rid))throw Error('Una tappa appartiene a più viaggi nel backup.')
   seen.add(rid);assignedRides.add(rid);order.push(rid)
  }
  return {id,title,order}
 }
 function cleanProfile(p){
  if(!isPlainObject(p))throw Error('Preferenze profilo mancanti nel backup.')
  const scenes=validSceneIds()
  const unlockedSet=new Set(['colline'])
  if(Array.isArray(p.unlocked)){
   for(const s of p.unlocked)if(typeof s==='string'&&scenes.has(s))unlockedSet.add(s)
  }
  const unlocked=[...unlockedSet]
  const background=typeof p.background==='string'&&unlockedSet.has(p.background)?p.background:'colline'
  const filter=typeof p.filter==='string'&&VALID_FILTERS.has(p.filter)?p.filter:'all'
  const motion=typeof p.motion==='boolean'?p.motion:true
  const italianNames=typeof p.italianNames==='boolean'?p.italianNames:true
  const validAwards=validAwardIds()
  const awardsSet=new Set()
  if(Array.isArray(p.awards)){
   for(const a of p.awards)if(typeof a==='string'&&validAwards.has(a))awardsSet.add(a)
  }
  const out={id:'profilo',filter,motion,music:volumePercent(p.music),effects:volumePercent(p.effects),ambient:volumePercent(p.ambient),italianNames,background,unlocked,awards:[...awardsSet]}
  if(p.outfit!=null)out.outfit=cleanOutfit(p.outfit)
  if(Number.isInteger(p.sceneVersion)&&p.sceneVersion>=1)out.sceneVersion=p.sceneVersion
  return out
 }
 function cleanAchievements(list,fallbackAwards=[]){
  const validAwards=validAwardIds()
  const byId=new Map()
  if(Array.isArray(list)){
   for(const rec of list){
    if(!isPlainObject(rec)||typeof rec.id!=='string'||!validAwards.has(rec.id))continue
    const unlockedAt=validTimestamp(rec.unlockedAt)?rec.unlockedAt:null
    const progress=typeof rec.progress==='number'&&Number.isFinite(rec.progress)&&rec.progress>=0?rec.progress:0
    const target=typeof rec.target==='number'&&Number.isFinite(rec.target)&&rec.target>0?rec.target:1
    const clean={id:rec.id,unlockedAt,progress,target}
    if(typeof rec.rideId==='string'&&rec.rideId.trim())clean.rideId=rec.rideId.trim().slice(0,128)
    const prev=byId.get(rec.id)
    if(!prev)byId.set(rec.id,clean)
    else{
     const aTime=prev.unlockedAt?Date.parse(prev.unlockedAt):Infinity
     const bTime=clean.unlockedAt?Date.parse(clean.unlockedAt):Infinity
     byId.set(rec.id,{
      ...prev,
      unlockedAt:bTime<aTime?clean.unlockedAt:prev.unlockedAt,
      progress:Math.max(prev.progress,clean.progress),
      target:Math.max(prev.target,clean.target),
      ...(prev.rideId||clean.rideId?{rideId:prev.rideId||clean.rideId}:{})
     })
    }
   }
  }
  for(const id of fallbackAwards||[]){
   if(typeof id==='string'&&validAwards.has(id)&&!byId.has(id)){
    const def=typeof Obiettivi!=='undefined'&&typeof Obiettivi.get==='function'?Obiettivi.get(id):null
    const target=def?.target||1
    byId.set(id,{id,unlockedAt:null,progress:target,target})
   }
  }
  return [...byId.values()]
 }
 function checkSize(bytes){
  if(!bytes)throw Error('Il file di backup è vuoto.')
  if(bytes>MAX_BYTES)throw Error('File troppo grande. Il limite del backup è 32 MB.')
 }
 function serialize(state,profileType='principale'){
  if(!isPlainObject(state)||!Array.isArray(state.rides)||!Array.isArray(state.trips)||!isPlainObject(state.profile))
   throw Error('Stato diario non esportabile.')
  const cleanProf=cleanProfile(state.profile)
  const payload={
   format:FORMAT,
   version:VERSION,
   exportedAt:new Date().toISOString(),
   profileType:profileType==='prova'?'prova':'principale',
   data:{
    profile:cleanProf,
    achievements:cleanAchievements(state.achievements,cleanProf.awards),
    trips:state.trips.map(t=>({id:t.id,title:t.title,order:[...t.order]})),
    rides:state.rides
   }
  }
  return JSON.stringify(payload)
 }
 function parse(text){
  if(typeof text!=='string'||!text.trim())throw Error('Il file di backup è vuoto.')
  checkSize(new Blob([text]).size)
  let raw
  try{raw=JSON.parse(text)}catch{throw Error('File JSON non valido. Controlla il file scelto.')}
  if(!isPlainObject(raw)||raw.format!==FORMAT)throw Error('Questo file non è un backup di TamaRiki.')
  if(!Number.isInteger(raw.version)||raw.version<1||raw.version>VERSION)
   throw Error('Versione del backup non supportata ('+String(raw.version)+').')
  if(!isPlainObject(raw.data)||!Array.isArray(raw.data.rides)||!Array.isArray(raw.data.trips))
   throw Error('Struttura del backup incompleta o corrotta.')
  const profile=cleanProfile(raw.data.profile)
  const achievements=cleanAchievements(raw.data.achievements,profile.awards)
  profile.awards=achievements.map(a=>a.id)
  const rides=[]
  const rideIds=new Set()
  for(let i=0;i<raw.data.rides.length;i++){
   const ride=cleanRide(raw.data.rides[i],i)
   if(rideIds.has(ride.id))throw Error('Tappa duplicata nel backup ('+ride.id+').')
   rideIds.add(ride.id)
   rides.push(ride)
  }
  const trips=[]
  const tripIds=new Set()
  const assignedRides=new Set()
  for(let i=0;i<raw.data.trips.length;i++){
   const trip=cleanTrip(raw.data.trips[i],i,rideIds,assignedRides)
   if(tripIds.has(trip.id))throw Error('Viaggio duplicato nel backup ('+trip.id+').')
   tripIds.add(trip.id)
   trips.push(trip)
  }
  // Sincronizza tripId su ogni tappa in base ai viaggi validati.
  const rideToTrip=new Map()
  for(const t of trips)for(const rid of t.order)rideToTrip.set(rid,t.id)
  for(const ride of rides)ride.tripId=rideToTrip.get(ride.id)||null
  const exportedAt=validTimestamp(raw.exportedAt)?raw.exportedAt:null
  return {
   format:FORMAT,
   version:raw.version,
   exportedAt,
   profileType:raw.profileType==='prova'?'prova':'principale',
   data:{profile,achievements,trips,rides}
  }
 }
 // I vecchi export indentati possono superare il limite solo per gli spazi.
 // Leggi a blocchi senza mai costruire l'intero JSON indentato in memoria.
 async function readFile(file){
  if(file.size<=MAX_BYTES)return parse(await file.text())
  const decoder=new TextDecoder('utf-8',{fatal:true}),parts=[]
  const block=256*1024
  let quoted=false,escaped=false,bytes=0
  for(let offset=0;offset<file.size;offset+=block){
   const data=await file.slice(offset,offset+block).arrayBuffer()
   const chunk=decoder.decode(data,{stream:offset+block<file.size})
   let start=0,compact=''
   for(let i=0;i<chunk.length;i++){
    const c=chunk[i]
    if(escaped){escaped=false;continue}
    if(quoted&&c==='\\'){escaped=true;continue}
    if(c==='"'){quoted=!quoted;continue}
    if(!quoted&&' \t\r\n'.includes(c)){
     compact+=chunk.slice(start,i)
     while(i+1<chunk.length&&' \t\r\n'.includes(chunk[i+1]))i++
     compact+=' '
     start=i+1
    }
   }
   compact+=chunk.slice(start)
   bytes+=new Blob([compact]).size
   if(bytes>MAX_BYTES)checkSize(bytes)
   parts.push(compact)
  }
  return parse(parts.join(''))
 }
 function filename(isTest=false,date=new Date()){
  const day=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
  return 'tamariki-backup-'+(isTest?'prova-':'')+day+'.json'
 }
 function summary(parsed){
  const {rides,trips,profile}=parsed.data
  const totalMeters=rides.reduce((s,r)=>s+(r.declaredMeters??r.estimatedMeters),0)
  return {
   rides:rides.length,
   trips:trips.length,
   totalMeters,
   unlocked:profile.unlocked.length,
   exportedAt:parsed.exportedAt,
   profileType:parsed.profileType
  }
 }
 function download(state,isTest=false){
  const json=serialize(state,isTest?'prova':'principale')
  const name=filename(isTest)
  const blob=new Blob([json],{type:'application/json'})
  if(blob.size>MAX_BYTES)throw Error('Backup oltre 32 MB anche in formato compatto. Nessun file esportato. Il diario è intatto.')
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url;a.download=name;a.rel='noopener'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
  return {name,bytes:blob.size}
 }
 return {FORMAT,VERSION,MAX_BYTES,checkSize,readFile,serialize,parse,filename,summary,download}
})()
