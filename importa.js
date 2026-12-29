function newRide(returnTo=null){
 const dialog=document.querySelector('#newRide')
 const origin=current
 const cancel=returnTo||(()=>show(origin))
 // Su iOS octet-stream corrisponde a public.data, che include anche i GPX
 // generici senza richiedere sorgenti multimediali. GPX.parse valida il file.
 dialog.innerHTML='<header><h2>Nuova tappa</h2><button class="dismiss" aria-label="Chiudi">×</button></header>'+
  '<button class="card chooseGpx">Importa GPX</button>'+
  '<input type="file" id="gpxFile" accept=".gpx,application/octet-stream" hidden>'+
  '<button class="card manual">Inserisci a mano</button>'+
  '<div role="status"></div><div class="tracks"></div>'
 const input=dialog.querySelector('input'),status=dialog.querySelector('[role=status]'),tracks=dialog.querySelector('.tracks')
 const alive=()=>dialog.open&&input.isConnected
 dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 dialog.querySelector('.manual').onclick=()=>{dialog.close();editRide(null,returnTo)}
 dialog.querySelector('.chooseGpx').onclick=()=>input.click()
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  input.value=''
  tracks.replaceChildren()
  status.textContent='Leggo la traccia…'
  const pick=dialog.querySelector('.chooseGpx')
  pick.disabled=true
  try{
   GPX.checkSize(file.size)
   const text=await file.text()
   if(!alive())return
   const samples=GPX.parse(text)
   if(!alive())return
   async function choose(track){
    try{
     const segs=track.map(seg=>seg.map(p=>p.coords))
     status.textContent='Preparo la mappa…'
     await Atlas.ensurePacksForSegments(segs)
     if(!alive())return
     const index=mapPlaces()
     const ride=GPX.prepare(track,index)
     const match=state.rides.find(other=>GPX.duplicate(ride,other))
     if(match){
      const message='Traccia già importata · '+routeName(match)+' · '+dateLabel(match)
      status.textContent=message
      if(canRefreshSpeed(match,ride)&&!busy){
       status.textContent='Aggiorno la velocità…'
       await commit((api,data)=>{
        // Rileggi nella transazione: conserva anche le modifiche da altre finestre.
        const saved=data.rides.find(r=>r.id===match.id)
        if(saved&&canRefreshSpeed(saved,ride)){
         api.save({...saved,maxKmh:ride.maxKmh,speedWindowMs:ride.speedWindowMs})
        }
       },()=>{})
       const saved=findRide(match.id)
       if(alive())status.textContent=saved?.speedWindowMs===ride.speedWindowMs&&saved.maxKmh===ride.maxKmh
        ?message+' · Max aggiornata a '+formatMaxSpeed(saved.maxKmh)
        :message+' · Velocità non aggiornata'
      }
      return
     }
     dialog.close()
     gpxForm(ride,null,returnTo,cancel)
    }catch(error){Suoni.fx('error');status.textContent=error.message}
   }
   if(samples.length===1)return await choose(samples[0])
   status.textContent='Il file contiene più tracce. Scegline una.'
   samples.forEach((s,i)=>{
    const b=document.createElement('button')
    b.className='card'
    b.textContent='Traccia '+(i+1)+(s[0][0].time!=null?' · '+new Date(s[0][0].time).toLocaleString('it-IT'):'')+' · '+s.reduce((n,seg)=>n+seg.length,0)+' punti'
    b.onclick=()=>choose(s)
    tracks.append(b)
   })
  }catch(error){Suoni.fx('error');status.textContent=error.message}
  finally{pick.disabled=false}
 }
 dialog.showModal()
}
function canRefreshSpeed(saved,ride){
 return saved.speedWindowMs!==ride.speedWindowMs&&ride.maxKmh!=null&&
  saved.recordedStart!=null&&saved.recordedStart===ride.recordedStart&&
  saved.recordedEnd!=null&&saved.recordedEnd===ride.recordedEnd&&GPX.duplicate(ride,saved)
}
function formatMaxSpeed(kmh){
 return kmh.toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+' km/h'
}
function gpxMetrics(ride){
 const values=[]
 if(ride.ascentMeters!=null)values.push('Salita '+ride.ascentMeters+' m')
 const hours=(Date.parse(ride.end)-Date.parse(ride.start))/3600000
 if(hours>0)values.push('Media '+(ride.estimatedMeters/1000/hours).toLocaleString('it-IT',{maximumFractionDigits:1})+' km/h')
 if(ride.maxKmh!=null)values.push('Max '+formatMaxSpeed(ride.maxKmh)+(ride.speedWindowMs?'':' (istantanea)'))
 return values.join(' · ')
}
function gpxForm(ride,existing,returnTo,cancel){
 begin(1,'diary gpx')
 const times={start:ride.start??ride.recordedStart,end:ride.end??ride.recordedEnd}
 const local=value=>{
  if(value==null)return ''
  const d=new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19)
 }
 function field(key,title){
  return '<label>'+title+'<input name="'+key+'" required type="datetime-local" step="1" value="'+local(times[key])+'"></label>'
 }
 render(heading(existing?'Modifica GPX':'Importa GPX')+
  '<form><h2>'+esc(routeName(ride))+'</h2>'+
  '<canvas class="preview" width="195" height="268" aria-label="Anteprima GPX"></canvas>'+
  '<div class="totals"></div><small class="metrics"></small>'+
  (ride.segments.length>1?'<small>'+ride.segments.length+' segmenti separati</small>':'')+
  (ride.geoPending?'<p class="note">Regioni e paesaggi si aggiorneranno al ritorno online.</p>':'')+
  (times.start==null||times.end==null?'<p class="note">Orari GPS incompleti. Inserisci quelli mancanti.</p>':'')+
  '<details class="gpxOrigin"><summary><span>Precisa il luogo di partenza</span></summary>'+
  '<small>Entro 10 km</small>'+
  '<input name="origin" aria-label="Località di partenza" autocomplete="off" placeholder="Città o paese"><div class="matches" hidden></div></details>'+
  field('start','Partenza')+field('end','Arrivo')+
  '<small role="alert"></small><button class="cta">Salva tappa</button></form>',cancel)
 preview(page.querySelector('canvas'),ride)
 const form=page.querySelector('form'),fields=form.elements
 const input=fields.origin,list=form.querySelector('.matches')
 let from=ride.from,search,timer
 function closeSearch(){
  clearTimeout(timer);search?.abort();list.hidden=true;list.replaceChildren()
 }
 disposeView=closeSearch
 function setFrom(p){
  from=p
  form.querySelector('h2').textContent=routeName({...ride,from})
 }
 input.oninput=()=>{
  closeSearch()
  setFrom(ride.from)
  const text=input.value.trim()
  input.setCustomValidity(text?'Seleziona un risultato o lascia vuoto il campo.':'')
  if(!text)return
  list.hidden=false
  if(searchKey(text).length<2){list.textContent='Scrivi almeno due caratteri.';return}
  list.textContent='Cerco…'
  timer=setTimeout(async()=>{
   const request=search=new AbortController()
   const timeout=setTimeout(()=>request.abort(),8000)
   let rows
   try{rows=await searchPlaces(text,request.signal)}
   catch{rows=localPlaces(text)}
   finally{clearTimeout(timeout)}
   if(search!==request||!input.isConnected||list.hidden)return
   list.replaceChildren()
   for(const p of rows){
    if(haversine(p.coords,ride.from.coords)>10000||ride.from.country&&p.country!==ride.from.country)continue
    const btn=document.createElement('button')
    btn.type='button';btn.textContent=placeLabel(p)
    btn.onclick=()=>{
     setFrom({...ride.from,name:p.name,town:p.town||p.name,rawLabel:false})
     input.value=placeLabel(p);input.setCustomValidity('');closeSearch();input.blur()
    }
    list.append(btn)
   }
   if(!list.children.length)list.textContent='Nessuna località vicina. Prova un altro nome o lascia vuoto il campo.'
  },450)
 }
 const initial={start:fields.start.value,end:fields.end.value}
 function instant(key){
  const value=fields[key].value
  if(!value)return null
  if(value===initial[key]&&ride[key])return ride[key]
  const date=new Date(value===initial[key]?times[key]:value)
  if(!Number.isFinite(+date))return null
  const offset=-date.getTimezoneOffset(),abs=Math.abs(offset)
  const wall=new Date(+date+offset*60000).toISOString().slice(0,-1)
  return wall+(offset<0?'-':'+')+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0')
 }
 function update(){
  const start=instant('start'),end=instant('end')
  const valid=start&&end&&Date.parse(end)>Date.parse(start)
  form.querySelector('.totals').textContent=distanceOf(ride)+(valid?' · '+duration({start,end}):'')
  form.querySelector('.metrics').textContent=gpxMetrics({...ride,start,end})
  form.querySelector('[role=alert]').textContent=start&&end&&!valid?'L’arrivo deve essere successivo alla partenza.':''
  form.querySelector('.cta').disabled=!valid
  return valid
 }
 form.oninput=update
 update()
 form.onsubmit=e=>{
  e.preventDefault()
  if(!update())return
  const start=instant('start'),end=instant('end')
  const candidate={...ride,from,start,end}
  saveRide(candidate,existing,returnTo)
 }
}
