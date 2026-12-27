function editRide(existing=null,returnTo=null,watch=false){
 const origin=current
 const cancel=returnTo||(()=>show(origin))
 begin(1,'diary')
 const date=new Date()
 const localISO=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
 function zoned(d){
  const n=-d.getTimezoneOffset(),abs=Math.abs(n)
  return localISO(d)+':00'+(n<0?'-':'+')+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0')
 }
 const id=existing?.id||crypto.randomUUID()
 const places={from:existing?.from,to:existing?.to}
 const field=(title,key)=>'<label>'+title+'<input autocomplete="off" spellcheck="false" name="'+key+'" placeholder="Città o paese" value="'+esc(places[key]?placeLabel(places[key]):'')+'"></label><div class="matches" id="'+key+'List" hidden></div>'
 const time=(title,key,delta)=>'<label>'+title+'<input required type="datetime-local" name="'+key+'" value="'+(existing?localISO(new Date(existing[key])):localISO(new Date(+date+delta)))+'"></label>'
 render(heading(existing?'Modifica':'Nuova tappa')+
  '<form>'+field('Partenza','from')+'<div class="stops"></div><button type="button" class="addStop">'+pixelText('+ Aggiungi passaggio',2)+'</button>'+field('Arrivo','to')+
  time('Data e ora di partenza','start',-3600000)+time('Data e ora di arrivo','end',0)+
  '<small id="status" role="status"></small><canvas class="preview" width="195" height="268" hidden></canvas>'+
  (existing?.kind==='bici'&&!existing.landOnly?'<button type="button" class="link recalc">Ricalcola senza traghetti</button>':'')+
  '<button class="cta" type="submit">Calcola percorso</button></form>',cancel)
 const form=page.querySelector('form'),fields=form.elements,btn=form.querySelector('.cta'),status=form.querySelector('#status'),canvas=form.querySelector('canvas')
 let active=true,controller,route=existing?.kind==='bici'?existing:null
 const recalc=form.querySelector('.recalc')
 if(recalc)recalc.onclick=()=>{invalidate();form.requestSubmit()}
 const say=message=>{status.textContent=message}
 const fail=message=>{Suoni.fx('error');say(message)}
 const button=label=>btn.innerHTML=pixelText(label,2)
 const searches=new Map()
 disposeView=()=>{active=false;controller?.abort();for(const cancel of searches.values())cancel()}
 function invalidate(){
  if(recalc)recalc.hidden=true
  controller?.abort();controller=null;btn.disabled=false
  route=null;canvas.hidden=true;button('Calcola percorso');say('')
 }
 function bindPlace(key){
  const input=fields[key],list=form.querySelector('#'+key+'List')
  let timer,request
  function close(){
   clearTimeout(timer);request?.abort();request=null
   list.hidden=true;list.replaceChildren()
  }
  searches.set(key,close)
  function display(rows,notice=''){
   list.replaceChildren()
   if(notice)list.textContent=notice
   else if(!rows.length)list.textContent='Nessun risultato. Prova un altro nome.'
   for(const place of rows){
    const choice=document.createElement('button')
    choice.type='button';choice.textContent=placeLabel(place)
    choice.onclick=()=>{places[key]=place;input.value=placeLabel(place);close();input.blur();say('')}
    list.append(choice)
   }
  }
  input.oninput=()=>{
   places[key]=null;invalidate();close()
   const text=input.value.trim(),length=searchKey(text).length
   if(length<2)return
   list.hidden=false
   const local=localPlaces(text)
   if(!navigator.onLine)return display(local,'Offline · solo città della mappa')
   if(length<3)return display(local,local.length?'':'Scrivi almeno 3 caratteri.')
   display(local,local.length?'':'Cerco…')
   timer=setTimeout(async()=>{
    if(!active||!input.isConnected)return
    const search=request=new AbortController()
    const timeout=setTimeout(()=>search.abort(),8000)
    try{
     const rows=await searchPlaces(text,search.signal)
     if(request===search)display(rows)
    }catch{
     if(request===search)display(local,'Ricerca non disponibile · solo città della mappa')
    }finally{clearTimeout(timeout)}
   },550)
  }
  input.onfocus=()=>{if(places[key])input.select()}
  input.onkeydown=e=>{
   if(e.key==='Escape')close()
   if(!list.hidden&&['Enter','ArrowDown'].includes(e.key)){e.preventDefault();list.querySelector('button')?.focus()}
  }
 }
 bindPlace('from')
 bindPlace('to')
 // L'ordine visibile è anche l'ordine inviato al servizio e salvato nel diario.
 const list=form.querySelector('.stops')
 let serial=0
 function numberStops(){
  const rows=[...list.children]
  rows.forEach((row,i)=>{
   const title='Passaggio '+(i+1)
   row.querySelector('label').firstChild.textContent=title
   row.querySelector('.up').disabled=i===0
   row.querySelector('.down').disabled=i===rows.length-1
   for(const btn of row.querySelectorAll('button[data-action]'))
    btn.setAttribute('aria-label',btn.dataset.action+' '+title.toLowerCase())
  })
 }
 function addStop(place){
  const key='via'+(++serial)
  places[key]=place
  const row=document.createElement('div')
  row.className='stop'
  row.innerHTML=field('Passaggio',key)+
   '<div class="stopTools"><button type="button" class="up" data-action="Sposta su">▲</button>'+
   '<button type="button" class="down" data-action="Sposta giù">▼</button>'+
   '<button type="button" class="remove" data-action="Elimina">×</button></div>'
  list.append(row)
  bindPlace(key)
  function change(action){
   invalidate()
   if(action==='remove'){
    searches.get(key)();searches.delete(key)
    row.remove()
    delete places[key]
   }else if(action==='up')list.insertBefore(row,row.previousElementSibling)
   else list.insertBefore(row.nextElementSibling,row)
   numberStops()
   if(row.isConnected)row.scrollIntoView({block:'nearest'})
  }
  for(const action of ['up','down','remove'])
   row.querySelector('.'+action).onclick=()=>change(action)
  if(!place){
   invalidate()
   numberStops()
   fields[key].focus()
   row.scrollIntoView({block:'nearest'})
  }
 }
 for(const place of existing?.stops||[])addStop(place)
 numberStops()
 form.querySelector('.addStop').onclick=()=>addStop(null)
 function update(){
  if(!route)return
  const start=new Date(fields.start.value),end=new Date(fields.end.value)
  say(km(route.estimatedMeters)+' in bici · stima'+(end>start?' · '+duration({start:start.toISOString(),end:end.toISOString()}):'')+
   (route.autoVia?.length?' · Passaggi automatici · '+route.autoVia.map(n=>displayPlaceName(n)).join(', '):''))
  button('Salva tappa')
 }
 fields.start.oninput=fields.end.oninput=update
 if(route){
  preview(canvas,route);canvas.hidden=false;update()
 }
 else if(existing)say('Calcola il percorso per aggiornare i km e abilitare il replay.')
 form.onsubmit=async e=>{
  e.preventDefault()
  const {from,to}=places
  const stops=[...list.querySelectorAll('input')].map(input=>places[input.name])
  const points=[from,...stops,to]
  const inputs=[fields.from,...list.querySelectorAll('input'),fields.to]
  const missing=points.findIndex(p=>!p)
  if(missing>=0){
   inputs[missing].focus()
   return fail('Seleziona le località dai suggerimenti o elimina i passaggi vuoti.')
  }
  if(points.some((p,i)=>i&&p.coords.join()===points[i-1].coords.join())){
   return fail(stops.length?'Due località consecutive coincidono. Modifica o rimuovi una delle due.':'Per un anello aggiungi un passaggio intermedio diverso.')
  }
  const start=new Date(fields.start.value),end=new Date(fields.end.value)
  if(!(end>start))return fail('L’arrivo deve essere successivo alla partenza.')
  if(!route){
   if(controller)return
   const request=controller=new AbortController()
   const timeout=setTimeout(()=>request.abort(),90000)
   btn.disabled=true;say('Calcolo il percorso in bici…')
   try{
    const result=await cycleRoute(points,request.signal,message=>{
     if(active&&controller===request)say(message)
    })
    if(!active||controller!==request)return
    await Atlas.ensurePacksForSegments(result.segments,points.map(p=>p.coords))
    if(!active||controller!==request)return
    preview(canvas,{...result,from,to,regions:points.map(p=>p.region)})
    route=result;canvas.hidden=false;update()
    btn.scrollIntoView({block:'nearest'})
   }catch(err){
    if(active&&controller===request)fail(err.message)
   }finally{
    clearTimeout(timeout)
    if(controller===request){btn.disabled=false;controller=null}
   }
   return
  }
  const {segments}=route
  const packRes=await Atlas.ensurePacksForSegments(segments,points.map(p=>p.coords))
  for(const p of points)if(!p.region)p.region=atlasRegion(...p.coords)
  const regions=rideRegions(points,segments)
  const ride={...route,id,from,to,stops,regions,geoPending:!packRes.ok,source:'manuale',
   start:zoned(start),end:zoned(end),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,
   tripId:existing?.tripId||null}
  saveRide(ride,existing,returnTo,watch)
 }
}

function saveRide(ride,existing,returnTo,watch=false){
  const cancel=returnTo||(()=>diary(1))
  const similar=state.rides.find(r=>r.id!==ride.id&&Math.abs(Date.parse(r.start)-Date.parse(ride.start))<=300000&&
   Math.abs(Date.parse(r.end)-Date.parse(ride.end))<=600000&&haversine(r.from.coords,ride.from.coords)<3000&&haversine(r.to.coords,ride.to.coords)<3000)
  if(similar&&!confirm('Possibile doppione di '+routeName(similar)+' del '+dateLabel(similar)+'. Salvare comunque?'))return
  let fresh
  commit((api,data)=>{
   delete ride.visits
   fresh=discover(data.profile,[ride])
   api.save(ride)
  },()=>{
   if(!existing)Suoni.fx('save')
   if(watch||!existing&&state.profile.motion&&!reduced())return replay([ride],returnTo||(()=>diary(1)),fresh)
   else if(existing)rideDetail(ride,cancel)
   else if(returnTo)returnTo()
   else mapPage()
   if(fresh.length)scenePicker(fresh)
  })
 }
