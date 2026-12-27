const dateLabel=r=>r.start.slice(0,10).split('-').reverse().join('/')
function duration(r){
 const min=Math.round((Date.parse(r.end)-Date.parse(r.start))/60000)
 return min<60?min+' min':Math.floor(min/60)+'h'+String(min%60).padStart(2,'0')
}
const summary=r=>dateLabel(r)+' · '+distanceOf(r)+' · '+duration(r)
const findRide=id=>state.rides.find(r=>r.id===id)
const findTrip=id=>state.trips.find(t=>t.id===id)
function diary(origin=1,grouped=false,offset=0){
 begin(1,'diary journal')
 const backToList=()=>diary(origin,grouped,pageOffset)
 let pageOffset=offset
 let html=heading('Diario')+'<div class="totals">'+km(Archivio.stats(state.rides).total)+' · '+state.rides.length+' '+(state.rides.length===1?'tappa':'tappe')+'</div>'
 function list(){
  render('<div class="entries">'+html+'</div>'+add,()=>show(origin))
  const entries=page.querySelector('.entries')
  entries.scrollTop=offset
  page.querySelector('.cta').onclick=()=>{
   pageOffset=entries.scrollTop
   newRide(backToList)
  }
  return entries
 }
 if(!state.rides.length){
  html+='<div class="empty">'+book+'<h2>La prima pagina è vuota</h2></div>'
  list()
  return
 }
 html+='<div class="tabs"><button aria-pressed="'+!grouped+'">Tappe</button><button aria-pressed="'+grouped+'">Viaggi</button></div>'
 let month=''
 const rows=grouped?state.trips:state.rides
 if(grouped)html+='<button class="card newTrip">+ Nuovo viaggio</button>'
 for(const row of rows){
  if(!grouped&&month!==row.start.slice(0,7)){
   month=row.start.slice(0,7)
   html+='<h2 class="month">'+new Date(month+'-01T12:00').toLocaleString('it-IT',{month:'long',year:'numeric'})+'</h2>'
  }
  const trip=grouped?null:findTrip(row.tripId)
  const detail=grouped?row.order.length+' tappe · '+km(row.order.reduce((n,id)=>n+Archivio.meters(findRide(id)),0)):summary(row)
  html+='<div class="card diaryRow"><button class="details"><b>'+esc(grouped?row.title:routeName(row))+'</b><small>'+detail+'</small>'+(trip?'<small>'+esc(trip.title)+'</small>':'')+'</button><button class="level play" aria-label="Riproduci '+esc(grouped?row.title:routeName(row))+'"><svg width="20" height="22" aria-hidden="true" viewBox="0 0 10 11" shape-rendering="crispEdges"><path fill="#633446" d="M1 0h2v1h2v1h2v1h2v2h1v1H9v2H7v1H5v1H3v1H1Z"/></svg></button></div>'
 }
 const entries=list()
 page.querySelectorAll('.tabs button').forEach((btn,i)=>btn.onclick=()=>diary(origin,!!i))
 if(grouped)page.querySelector('.newTrip').onclick=()=>tripForm(null,backToList)
 page.querySelectorAll('.diaryRow').forEach((el,i)=>{
  const row=rows[i]
  el.querySelector('.details').onclick=()=>{
   pageOffset=entries.scrollTop
   if(grouped)tripForm(row,backToList)
   else rideDetail(row,backToList)
  }
  el.querySelector('.play').onclick=()=>{
   pageOffset=entries.scrollTop
   replay(grouped?row.order.map(findRide):[row],backToList)
  }
 })
}
function preview(canvas,ride){
 const cam=fitTrack([ride])
 renderLeg(canvas,ride,cam)(1,0)
 Atlas.ensurePacksForRide(ride).then(res=>{
  if(res.loaded.length&&canvas.isConnected)renderLeg(canvas,ride,fitTrack([ride]))(1,0)
 })
}
function rideDetail(r,backToList){
 begin(1,'diary')
 const trip=findTrip(r.tripId)
 render(heading('Tappa')+'<h2>'+esc(routeName(r))+'</h2><p>'+summary(r)+'</p>'+
  '<canvas class="preview" width="195" height="268" aria-label="Anteprima tappa"></canvas>'+
  '<div class="row"><button id="watch" class="level">Riproduci</button><button id="edit" class="link">Modifica</button></div>'+
  '<p>Partenza · '+r.start.slice(11,16)+'<br>Arrivo · '+r.end.slice(11,16)+(r.end.slice(0,10)!==r.start.slice(0,10)?' del '+r.end.slice(0,10).split('-').reverse().join('/'):'')+'</p>'+
  (r.kind==='gpx'?'<p class="metrics">'+esc(gpxMetrics(r))+'</p>':'')+
  (r.stops.length?'<p>Via '+esc(r.stops.map(s=>displayPlaceName(s.name,s.country)).join(', '))+'</p>':'')+
  (r.autoVia?.length?'<p>Passaggi automatici · '+esc(r.autoVia.map(n=>displayPlaceName(n)).join(', '))+'</p>':'')+
  (trip?'<p>Viaggio · '+esc(trip.title)+'</p>':'')+
  '<small>'+traceInfo(r)+'</small>'+'<button class="danger">Elimina tappa</button>',backToList)
 preview(page.querySelector('canvas'),r)
 page.querySelector('#watch').onclick=()=>replay([r],backToList)
 page.querySelector('#edit').onclick=()=>r.kind==='gpx'?gpxForm(r,r,backToList,backToList):editRide(r,backToList)
 page.querySelector('.danger').onclick=()=>{
  if(confirm('Eliminare la tappa '+routeName(r)+'?'))commit(api=>api.remove(r.id),backToList)
 }
}
function traceInfo(r){
 if(r.kind==='gpx')return 'Traccia GPS · GPX'
 if(r.kind==='bici')return 'Stima in bici · © OpenStreetMap'
 if(!r.segments.length)return 'Calcola il percorso per riprodurre la tappa'
 return r.kind==='illustrativo'?'Traccia illustrativa di sviluppo':'Traccia disegnata a mano'
}
function tripForm(trip,backToList){
 begin(1,'diary')
 const ids=trip?[...trip.order]:[]
 render(heading('Viaggio')+'<form><label>Titolo<input name="title" maxlength="60" required value="'+esc(trip?.title||'')+'"></label><p>Seleziona le tappe nell’ordine del viaggio.</p><div id="steps"></div><button class="cta">Salva viaggio</button></form>'+(trip?'<button class="danger">Sciogli viaggio</button>':''),backToList)
 const form=page.querySelector('form'),steps=form.querySelector('#steps')
 function list(){
  steps.replaceChildren()
  for(const ride of state.rides.slice().reverse()){
   const i=ids.indexOf(ride.id)
   const btn=document.createElement('button')
   btn.type='button';btn.className='card';btn.setAttribute('aria-pressed',String(i!==-1))
   btn.textContent=(i<0?'＋ ':i+1+'. ')+routeName(ride)+' · '+dateLabel(ride)
   const other=findTrip(ride.tripId)
   if(other&&other.id!==trip?.id)btn.textContent+=' · '+other.title
   btn.onclick=()=>{if(i<0)ids.push(ride.id);else ids.splice(i,1);list()}
   steps.append(btn)
  }
  form.querySelector('.cta').disabled=!ids.length
 }
 list()
 form.onsubmit=e=>{
  e.preventDefault()
  const title=form.elements.title.value.trim()
  if(!title)return alert('Scegli un titolo.')
  if(ids.some(id=>findRide(id).tripId&&findRide(id).tripId!==trip?.id)&&!confirm('Spostare le tappe selezionate dagli altri viaggi?'))return
  commit(api=>api.group(trip?.id||crypto.randomUUID(),title,[...ids]),backToList)
 }
 if(trip)page.querySelector('.danger').onclick=()=>{
  if(confirm('Sciogliere il viaggio mantenendo le singole tappe?'))commit(api=>api.ungroup(trip.id),backToList)
 }
}
function replay(rides,backToList,fresh=[]){
 const missing=rides.find(r=>!r.segments.length)
 if(missing)return editRide(missing,backToList,true)
 begin(1,'replay')
 render('<canvas aria-label="Riproduzione percorso"></canvas>'+
  '<div class="row">'+backButton('Torna al diario','return')+'<progress aria-label="Avanzamento" max="1" value="0"></progress><button class="level skip">Salta</button></div>'+
  '<div class="replayInfo" aria-live="polite"></div>')
 const canvas=page.querySelector('canvas'),info=page.querySelector('.replayInfo'),bar=page.querySelector('progress'),skip=page.querySelector('.skip')
 page.querySelector('.return').onclick=backToList
 let frame,wait,active=true,resize
 const observer=new ResizeObserver(()=>resize?.())
 observer.observe(canvas)
 observer.observe(info)
 disposeView=()=>{active=false;observer.disconnect();cancelAnimationFrame(frame);clearTimeout(wait)}
 function play(index){
  if(!active)return
  page.classList.remove('finished')
  const ride=rides[index],track=buildTrack(ride.segments)
  const title='<b>'+(rides.length>1?(index+1)+'/'+rides.length+' · ':'')+esc(routeName(ride))+'</b>'
  info.innerHTML=title+'<small>'+summary(ride)+'</small><small>'+traceInfo(ride)+'</small>'
  let renderFrame,fraction=0,time=0,tiny
  function layout(){
   const rect=canvas.getBoundingClientRect()
   const scale=195/rect.width
   canvas.width=195
   canvas.height=Math.round(rect.height*scale)
   const top=(page.querySelector('.row').getBoundingClientRect().bottom-rect.top+12)*scale
   const bottom=(info.getBoundingClientRect().top-rect.top-8)*scale
   const cam=fitTrack([ride],Math.max(60,bottom-top-68))
   cam.y+=(canvas.height-top-bottom)/(2*verticalScale(cam.k,cam.aspect||1))
   renderFrame=renderLeg(canvas,ride,cam,track)
   const {screen}=atlasProjection(cam,canvas.width,canvas.height)
   const startPixel=screen(ride.from.coords)
   tiny=!track.meters||ride.segments.every(s=>s.every(p=>screen(p).every((n,i)=>n===startPixel[i])))
   renderFrame(fraction,time)
  }
  resize=layout
  layout()
  Atlas.ensurePacksForRide(ride).then(res=>{
   if(active&&res.loaded.length)layout()
  })
  const ms=replayMs(ride)
  const animate=ms>0&&!tiny
  const duration=Math.max(ms,1500)
  let previous,elapsed=0,last=-Infinity,done=false,paused=false
  function paint(f,elapsed){
   fraction=f;time=elapsed
   renderFrame(f,elapsed)
   bar.value=f
  }
  function finish(){
   if(done||!active)return
   done=true;cancelAnimationFrame(frame)
   Suoni.wheel(false)
   const fractionBeforeFinish=fraction>0
   paint(1,0)
   const more=index<rides.length-1
   skip.innerHTML=pixelText(more?'Avanti':'Rivedi')
   skip.onclick=()=>{clearTimeout(wait);play(more?index+1:0)}
   if(!more){
    page.classList.add('finished')
    if(animate&&fractionBeforeFinish)Suoni.fx('arrive')
   }
   if(more&&animate)wait=setTimeout(()=>play(index+1),1500)
  }
  skip.innerHTML=pixelText('Salta');skip.onclick=finish
  function tick(now){
   if(done||!active)return
   if(document.hidden||portraitGuard.open){
    if(!paused)Suoni.wheel(false)
    paused=true;previous=undefined
    frame=requestAnimationFrame(tick);return
   }
   if(paused){paused=false;Suoni.wheel(true)}
   // Il caricamento della carta e il ritorno in primo piano non consumano la tappa.
   elapsed+=Math.min(100,now-(previous??now))
   previous=now
   if(elapsed>=duration){finish();return}
   if(elapsed-last>=Math.min(72,duration/24)){paint(elapsed/duration,elapsed);last=elapsed}
   frame=requestAnimationFrame(tick)
  }
  function start(){
   if(!active||done)return
   if(animate){Suoni.wheel(true);frame=requestAnimationFrame(tick)}
   else finish()
  }
  // Il cronometro parte solo dopo aver chiuso il pannello degli sblocchi.
  if(fresh.length){
   document.querySelector('#scenes').addEventListener('close',start,{once:true})
   scenePicker(fresh)
   fresh=[]
  }else start()
 }
 if(riderImage.complete)play(0)
 else riderImage.decode().catch(()=>{}).then(()=>play(0))
}
