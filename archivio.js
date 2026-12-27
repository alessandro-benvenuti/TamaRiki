// Un database per profilo. Le tappe di sviluppo non entrano mai nel diario reale.
const Archivio=(()=>{
 const defaults={id:'profilo',filter:'all',motion:true,italianNames:true,background:'colline',unlocked:['colline'],awards:[]}
 const meters=r=>r.declaredMeters??r.estimatedMeters
 // Unione conservativa: stesso istante, stessi estremi e stessa traccia.
 function sameManual(a,b){
  if(a.kind==='gpx'||b.kind==='gpx'||Date.parse(a.start)!==Date.parse(b.start)||Date.parse(a.end)!==Date.parse(b.end))return false
  const same=(p,q)=>p[0]===q[0]&&p[1]===q[1]
  return same(a.from.coords,b.from.coords)&&same(a.to.coords,b.to.coords)&&
   a.segments.length===b.segments.length&&a.segments.every((seg,i)=>
    seg.length===b.segments[i].length&&seg.every((p,j)=>same(p,b.segments[i][j])))
 }
 const byTime=(a,b)=>Date.parse(b.end)-Date.parse(a.end)||Date.parse(b.start)-Date.parse(a.start)||b.id.localeCompare(a.id)
 function stats(rides){
  const days=new Map()
  let total=0
  for(const ride of rides){
   const day=ride.start.slice(0,10)
   total+=meters(ride)
   days.set(day,(days.get(day)||0)+meters(ride))
  }
  return {total,century:[...days.values()].some(n=>n>=100000)}
 }
 async function open(test=false){
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('tamariki-italia'+(test?'-sviluppo':''),2)
   req.onupgradeneeded=()=>{
    for(const store of ['rides','trips','settings','achievements']){
     if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store,{keyPath:'id'})
    }
   }
   req.onerror=()=>reject(req.error)
   let blocked=false
   req.onblocked=()=>{blocked=true;reject(new Error('Archivio in uso'))}
   req.onsuccess=()=>blocked?req.result.close():resolve(req.result)
  })
  db.onversionchange=()=>db.close()
  // Lettura e mutazione nella stessa transazione. Lo stato UI viene pubblicato solo al commit.
  function run(action){
   return new Promise((resolve,reject)=>{
    const tx=db.transaction(['rides','trips','settings','achievements'],action?'readwrite':'readonly')
    const rides=tx.objectStore('rides'),trips=tx.objectStore('trips'),settings=tx.objectStore('settings'),achievements=tx.objectStore('achievements')
    const rs=rides.getAll(),ts=trips.getAll(),ach=achievements.getAll(),profile=settings.get('profilo')
    let state,reason,needsSync=false
    tx.onerror=e=>{reason??=e.target.error}
    tx.onabort=()=>reject(reason||tx.error||new Error('Scrittura interrotta'))
    // Se il diario precede il catalogo, rivalutalo una volta in scrittura.
    // La seconda transazione rilegge i dati per non sovrascrivere modifiche concorrenti.
    tx.oncomplete=()=>resolve(needsSync?run(()=>{}):state)
    profile.onsuccess=()=>{
     try{
      const mergedProfile={...structuredClone(defaults),...profile.result}
      const achList=Array.isArray(ach.result)?ach.result.slice():[]
      const achIds=new Set(achList.map(a=>a.id))
      for(const id of mergedProfile.awards||[]){
       if(!achIds.has(id)){
        const def=typeof Obiettivi!=='undefined'?Obiettivi.get(id):null
        achList.push({id,unlockedAt:null,progress:def?.target||1,target:def?.target||1})
        achIds.add(id)
       }
      }
      const data={rides:rs.result,trips:ts.result,achievements:achList,profile:mergedProfile}
      if(!action&&typeof Obiettivi!=='undefined'){
       const evaluated=Obiettivi.evaluate(data,achList)
       needsSync=achList.some(a=>!Obiettivi.get(a.id))||achList.length!==ach.result.length||
        (typeof surveyRides==='function'&&data.rides.some(r=>!r.visits))||
        evaluated.records.length>achList.length||evaluated.newlyUnlocked.length>0
      }
      if(action){
       const api={
        reset(){
         rides.clear()
         trips.clear()
         settings.clear()
         achievements.clear()
         data.rides=[]
         data.trips=[]
         data.achievements=[]
         data.profile=structuredClone(defaults)
         // Dopo un reset anche il diario di prova resta vuoto al riavvio.
         if(test)data.profile.seeded=true
        },
        unlockAchievement(id,extra={}){
         const def=typeof Obiettivi!=='undefined'?Obiettivi.get(id):null
         if(typeof Obiettivi!=='undefined'&&!def)throw Error('Obiettivo sconosciuto: '+id)
         const idx=data.achievements.findIndex(a=>a.id===id)
         const prev=idx>=0?data.achievements[idx]:null
         const target=def?.target||extra.target||1
         const rec={
          id,
          unlockedAt:prev?.unlockedAt||extra.unlockedAt||new Date().toISOString(),
          progress:Math.max(target,prev?.progress||0,Number.isFinite(extra.progress)?extra.progress:target),
          target
         }
         if(extra.rideId||prev?.rideId)rec.rideId=extra.rideId||prev.rideId
         if(idx>=0)data.achievements[idx]=rec
         else data.achievements.push(rec)
         achievements.put(rec)
         if(!data.profile.awards.includes(id))data.profile.awards=[...data.profile.awards,id]
         return rec
        },
        save(ride){
         // Ricontrollo atomico anche se due finestre avevano entrambe l’anteprima aperta.
         if(ride.kind==='gpx'&&data.rides.some(r=>GPX.duplicate(ride,r)))
          throw new DOMException('Questa traccia è già nel diario.','DuplicateRide')
         if(!ride.id?.trim()||!Number.isFinite(meters(ride))||meters(ride)<=0||!(Date.parse(ride.end)>Date.parse(ride.start)))throw Error('Tappa non valida')
         if(ride.tripId!=null&&!data.trips.some(t=>t.id===ride.tripId))throw Error('Viaggio assente')
         for(const trip of data.trips){
          const inTrip=trip.order.includes(ride.id)
          if(inTrip===(trip.id===ride.tripId))continue
          trip.order=inTrip?trip.order.filter(i=>i!==ride.id):[...trip.order,ride.id]
          trips.put(trip)
         }
         rides.put(ride)
         data.rides=data.rides.filter(r=>r.id!==ride.id).concat(ride)
        },
        remove(id){
         rides.delete(id)
         data.rides=data.rides.filter(r=>r.id!==id)
         for(const trip of data.trips)if(trip.order.includes(id)){
          trip.order=trip.order.filter(i=>i!==id);trips.put(trip)
         }
        },
        group(id,title,order){
         const ids=new Set(order)
         if(!Array.isArray(order)||!id?.trim()||!title.trim()||!ids.size||order.length!==ids.size||data.rides.filter(r=>ids.has(r.id)).length!==ids.size)throw Error('Viaggio non valido')
         const trip={id,title:title.trim(),order:[...order]}
         data.trips=data.trips.filter(t=>t.id!==id).concat(trip)
         trips.put(trip)
         for(const ride of [...data.rides]){
          if(ids.has(ride.id))api.save({...ride,tripId:id})
          else if(ride.tripId===id)api.save({...ride,tripId:null})
         }
        },
        ungroup(id){
         trips.delete(id)
         data.trips=data.trips.filter(t=>t.id!==id)
         for(const r of [...data.rides])if(r.tripId===id)api.save({...r,tripId:null})
        },
        restore(payload,mode='replace'){
         if(!payload||!Array.isArray(payload.rides)||!Array.isArray(payload.trips)||!payload.profile)
          throw Error('Backup non valido')
         if(mode!=='replace'&&mode!=='merge')throw Error('Modalità ripristino non valida')
         if(mode==='replace'){
          rides.clear()
          trips.clear()
          settings.clear()
          achievements.clear()
          data.rides=[]
          data.trips=[]
          data.achievements=[]
          data.profile={...structuredClone(defaults),...structuredClone(payload.profile),id:'profilo'}
          if(test)data.profile.seeded=true
          if(Array.isArray(payload.achievements)){
           for(const rec of payload.achievements){
            const copy=structuredClone(rec)
            achievements.put(copy)
            data.achievements.push(copy)
           }
          }
          for(const trip of payload.trips){
           const copy={id:trip.id,title:trip.title.trim(),order:[...trip.order]}
           trips.put(copy)
           data.trips.push(copy)
          }
          for(const ride of payload.rides){
           const copy=structuredClone(ride)
           if(!copy.id?.trim()||!Number.isFinite(meters(copy))||meters(copy)<=0||!(Date.parse(copy.end)>Date.parse(copy.start)))
            throw Error('Tappa non valida nel backup')
           if(copy.tripId!=null&&!data.trips.some(t=>t.id===copy.tripId))throw Error('Viaggio assente nel backup')
           rides.put(copy)
           data.rides.push(copy)
          }
          return {addedRides:data.rides.length,skippedRides:0,addedTrips:data.trips.length,skippedTrips:0}
         }
         // Modalità merge: mantiene i dati esistenti e importa tappe/viaggi mancanti.
         let addedRides=0,skippedRides=0,addedTrips=0,skippedTrips=0
         const dupGpx=typeof GPX!=='undefined'&&typeof GPX.duplicate==='function'?GPX.duplicate:()=>false
         const aliases=new Map()
         for(const ride of payload.rides){
          const duplicate=data.rides.find(r=>r.id===ride.id)||data.rides.find(r=>ride.kind==='gpx'?dupGpx(ride,r):sameManual(ride,r))
          if(duplicate){
           aliases.set(ride.id,duplicate.id)
           skippedRides++
           continue
          }
          const copy={...structuredClone(ride),tripId:null}
          api.save(copy)
          addedRides++
         }
         for(const trip of payload.trips){
          if(data.trips.some(t=>t.id===trip.id)){skippedTrips++;continue}
          const eligible=[...new Set(trip.order.map(id=>aliases.get(id)||id))].filter(rid=>{
           const r=data.rides.find(item=>item.id===rid)
           return r&&r.tripId==null
          })
          if(!eligible.length){skippedTrips++;continue}
          api.group(trip.id,trip.title,eligible)
          addedTrips++
         }
         if(Array.isArray(payload.achievements)){
          const byId=new Map(data.achievements.map(a=>[a.id,a]))
          for(const original of payload.achievements){
           const incoming=aliases.has(original.rideId)?{...original,rideId:aliases.get(original.rideId)}:original
           const prev=byId.get(incoming.id)
           if(!prev){
            const copy=structuredClone(incoming)
            byId.set(copy.id,copy)
           }else{
            const aTime=prev.unlockedAt?Date.parse(prev.unlockedAt):Infinity
            const bTime=incoming.unlockedAt?Date.parse(incoming.unlockedAt):Infinity
            const merged={
             ...prev,
             unlockedAt:bTime<aTime?incoming.unlockedAt:prev.unlockedAt,
             progress:Math.max(prev.progress||0,incoming.progress||0),
             target:Math.max(prev.target||1,incoming.target||1)
            }
            if(incoming.rideId&&(!merged.rideId||bTime<aTime))merged.rideId=incoming.rideId
            byId.set(merged.id,merged)
           }
          }
          data.achievements=[...byId.values()]
         }
         data.profile.unlocked=[...new Set([...data.profile.unlocked,...(payload.profile.unlocked||[])])]
         data.profile.awards=[...new Set([...data.profile.awards,...(payload.profile.awards||[])])]
         return {addedRides,skippedRides,addedTrips,skippedTrips}
        }
       }
       const result=action(api,data)
       if(result?.then){
        result.catch(()=>{})
        throw Error('La transazione richiede una funzione sincrona')
       }
       for(const t of data.trips)if(!t.order.length)api.ungroup(t.id)
       if(typeof Obiettivi!=='undefined'){
        if(typeof surveyRides==='function'){
         const missing=data.rides.filter(r=>!r.visits)
         if(missing.length){
          surveyRides(missing)
          for(const r of missing)rides.put(r)
         }
        }
        const {records}=Obiettivi.evaluate(data,data.achievements)
        for(const a of data.achievements)if(!Obiettivi.get(a.id))achievements.delete(a.id)
        data.achievements=records
        for(const rec of records)achievements.put(rec)
        data.profile.awards=records.map(r=>r.id)
        if(data.profile.outfit!=null)data.profile.outfit=cleanOutfit(data.profile.outfit,Obiettivi.rank(data).level)
       }else{
        const {total}=stats(data.rides)
        const awards=new Set(data.profile.awards)
        if(total>=1000000)awards.add('thousand')
        data.profile.awards=[...awards]
       }
       settings.put(data.profile)
      }
      data.rides.sort(byTime)
      state=data
     }catch(error){reason=error;tx.abort()}
    }
   })
  }
  return {read:()=>run(),write:run,close:()=>db.close()}
 }
 return {open,meters,stats}
})()
