const page=document.querySelector('#page'),nav=document.querySelector('nav')
const titles=['Home','Mappa','Obiettivi','Impostazioni']
const release=document.documentElement.hasAttribute('data-release')
const testProfile=!release&&location.hash==='#prova'
let store,state,disposeView=()=>{},camera={},busy=false,current=0,goalFilter='all'
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const km=n=>(n/1000).toLocaleString('it-IT',{maximumFractionDigits:2})+' km'
const distanceOf=r=>km(Archivio.meters(r))
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const latest=()=>state.rides[0]
const routeName=r=>displayPlaceName(r.from.name,r.from.country)+' → '+displayPlaceName(r.to.name,r.to.country)
const add='<button class="cta" onclick="newRide()">+ Aggiungi tappa</button>'
const backIcon='<svg aria-hidden="true" width="16" height="24" viewBox="0 0 8 12" shape-rendering="crispEdges"><path fill="currentColor" d="M5 0h3v2H6v2H4v1H3v2h1v1h2v2h2v2H5v-2H3V9H2V8H0V4h2V3h1V2h2Z"/></svg>'
function backButton(label='Indietro',extra=''){
 return '<button class="level back '+extra+'" aria-label="'+label+'">'+backIcon+'</button>'
}
function heading(title){return '<header>'+backButton()+'<h1>'+title+'</h1></header>'}
function begin(tab,cls=''){
 disposeView();disposeView=()=>{}
 Suoni.leave()
 current=tab
 main.classList.toggle('home',tab===0)
 if(release){
  let credit=main.querySelector('.geoLegend')
  if(!credit){
   credit=document.createElement('a')
   credit.className='geoLegend'
   credit.href='./FONTI.html';credit.target='_blank';credit.rel='noopener'
   credit.textContent='© EuroGeographics per i confini amministrativi'
   main.append(credit)
  }
  credit.hidden=cls!=='mapPage'&&cls!=='replay'
 }
 main.classList.toggle('dark',cls==='mapPage'||cls==='replay')
 page.className=cls;page.replaceChildren();page.scrollTop=0
 nav.innerHTML=titles.map((title,j)=>'<button aria-label="'+title+'" title="'+title+'" '+(tab===j?'class="on" aria-current="page"':'')+' onclick="show('+j+')"><img src="icona'+(j+1)+'.png" alt=""></button>').join('')
 dev.hidden=true;sceneOn(tab===0)
 Musica.scene(tab,cls)
}
function render(html,onBack){
 page.innerHTML=html
 if(onBack)page.querySelector('.back').onclick=onBack
 labelButtons(page)
}
async function commit(action,after){
 if(busy)return
 busy=true
 const old=latest(),before=new Set(state.profile.awards),restoring=page.classList.contains('backupPage')
 const buttons=[...document.querySelectorAll('main button:not(:disabled),main input:not(:disabled),main select:not(:disabled)')]
 buttons.forEach(el=>el.disabled=true)
 try{
  state=await store.write(action)
  if(old?.id!==latest()?.id||JSON.stringify(old?.to)!==JSON.stringify(latest()?.to))camera={}
 }catch(error){
  Suoni.fx('error')
  if(error?.name==='DuplicateRide'){
   alert(error.message)
   return
  }
  console.warn(error)
  alert('Salvataggio non riuscito. I dati precedenti sono intatti. Riprova.')
  return
 }finally{
  busy=false;buttons.forEach(el=>el.disabled=false)
 }
 after()
 if(!state.achievements.length){clearTimeout(noticeTimer);notice?.remove()}
 else if(!restoring)rewardNotice(before)
}
function mapSources(){
 return '<details class="card"><summary>Mappe e privacy</summary><p>'+mapCredits+'</p><a href="./FONTI.html" target="_blank" rel="noopener">Fonti della mappa</a>'+
 '<p>La ricerca invia il testo a <a href="https://photon.komoot.io/" target="_blank" rel="noopener">Photon</a> da tre caratteri. Per calcolare il percorso inviamo le coordinate a <a href="https://valhalla.github.io/valhalla/#demo-server" target="_blank" rel="noopener">Valhalla di FOSSGIS</a>.</p><p>I file GPX restano sul dispositivo.</p></details>'
}
function show(i){
 if(busy)return
 if(i===1)return mapPage()
 if(i===4)return newRide()
 if(i===5)return diary()
 begin(i)
 const header='<header><h1>'+titles[i]+'</h1></header>'
 if(i===0){
  render('<header><h1><button title="Paesaggi della home" aria-haspopup="dialog" onclick="scenePicker()">TamaRiki</button></h1><button class="level" aria-label="Livello, statistiche e diario" onclick="diary(0)">Liv. '+Obiettivi.rank(state).level+'</button></header>'+add)
 }else if(i===2){
  return goalsPage(goalFilter)
 }else{
  render(header+'<button class="card" onclick="backupPage()">Backup e ripristino ›</button><button class="card" onclick="offlineMaps()">Mappe offline ›</button>'+(release?'':'<button class="card" onclick="develop()">Sviluppo ›</button>')+''+Suoni.controls+Musica.controls+mapSources()+'<label class="row card">Nomi di città e paesi in italiano<input id="italianNames" type="checkbox" '+(state.profile.italianNames!==false?'checked':'')+'></label><label class="row card">Riproduci le tappe automaticamente<input id="motion" type="checkbox" '+(state.profile.motion?'checked':'')+'></label><p class="note">Se cancelli i dati del sito perdi il diario.</p>'+
   '<button class="card resetData">Azzera dati<small>'+(testProfile?'Solo il profilo di prova':'Solo il profilo principale')+'</small></button><p role="status" id="resetStatus"></p><footer class="appCredit">App sviluppata da Benvi</footer>')
  page.querySelector('.resetData').onclick=()=>{
   const profile=testProfile?'di prova':'principale'
   if(!confirm('Azzerare il profilo '+profile+'? Perderai tappe, viaggi, trofei, paesaggi sbloccati e preferenze. Non puoi annullare questa operazione.'))return
   commit(api=>api.reset(),()=>{
    camera={}
    show(3)
    page.querySelector('#resetStatus').textContent='Profilo '+profile+' azzerato.'
   })
  }
  Suoni.settings()
  const namesBox=page.querySelector('#italianNames')
  namesBox.onchange=async()=>{
   const value=namesBox.checked
   await commit((_,s)=>s.profile.italianNames=value,()=>{})
   namesBox.checked=state.profile.italianNames!==false
   if(camera.layoutKey)camera.layoutKey=''
  }
  const box=page.querySelector('#motion')
  box.onchange=async()=>{
   const value=box.checked
   await commit((_,s)=>s.profile.motion=value,()=>{})
   box.checked=state.profile.motion
  }
 }
}
const goalIcons={
 unlocked:'<svg aria-hidden="true" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges"><path fill="#392437" d="M3 1h10v2h2v4h-1v1h-2v1h-1v2H9v1h2v2H5v-2h2v-1H5V9H4V8H2V7H1V3h2z"/><path fill="#ffc644" d="M4 2h8v6h-1v1H9v1H7V9H5V8H4z"/><path fill="#fff3b0" d="M5 3h2v4H5z"/><path fill="#e39235" d="M2 4h2v2H2zm10 0h2v2h-2zM7 10h2v2H7zm-1 3h4v1H6z"/></svg>',
 secret:'<svg aria-hidden="true" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges"><path fill="#392437" d="M2 2h12v12H2z"/><path fill="#52435f" d="M3 3h10v10H3z"/><path fill="#ffd98c" d="M6 4h4v1h1v2h-1v1H9v1H7V7h2V6H6zm1 7h2v2H7z"/></svg>',
 distanza:'<svg aria-hidden="true" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges"><path fill="#392437" d="M1 3h14v10H1z"/><path fill="#ffedb9" d="M2 4h12v8H2z"/><path fill="#c87846" d="M2 10h12v2H2z"/><path fill="#392437" d="M4 5h1v3H4zm3 0h1v2H7zm3 0h1v3h-1z"/></svg>',
 tempo:'<svg aria-hidden="true" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges"><path fill="#392437" d="M6 1h4v2H6zm-1 2h6v1h2v2h1v5h-1v2h-2v1H5v-1H3v-2H2V6h1V4h2z"/><path fill="#fff3c6" d="M5 4h6v1h1v1h1v5h-1v1h-1v1H5v-1H4v-1H3V6h1V5h1z"/><path fill="#b83e36" d="M7 5h2v4H7zm2 3h2v1H9z"/></svg>',
 esplorazione:'<svg aria-hidden="true" viewBox="0 0 16 16" width="28" height="28" shape-rendering="crispEdges"><path fill="#392437" d="M5 1h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2z"/><path fill="#b8e3a8" d="M5 2h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V4h1V3h1z"/><path fill="#d4453a" d="M8 4h1v3H8zm-1 3h2v1H7z"/><path fill="#2d6386" d="M7 8h1v3H7z"/></svg>',
}
// Sagome 7x7, un disegno per serie. La tinta indica il grado raggiunto.
const emblems={
 fondista:'3e41494949413e',viandante:'083e7f4149417f',macina:'1c22494941221c',
 scalatore:'081c2a4941417f',inarrestabile:'060c187f060c18',pellegrino:'227f417f55417f',
 veterano:'7f22140814227f',tour:'203c3f27202020',passaggio:'081c3e6b7f2a2a',
 cartografo:'304d4949495936',confine:'08147f087f1408',globo:'1c2a497f492a1c',natura:'081c3e1c3e7f08'
}
function badge(id,tier){
 const color=['#ddc9aa','#ed9852','#d5e0e9','#ffcf34','#66df98','#70e7ff'][tier]
 const rows=emblems[id].match(/../g)
 let cells=''
 rows.forEach((v,y)=>{for(let x=0;x<7;x++)if(parseInt(v,16)&(64>>x))cells+='M'+(x+3)+' '+(y+3)+'h1v1h-1z'})
 return '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 13 13" shape-rendering="crispEdges"><path fill="#41263b" d="M3 0h7v1h2v2h1v7h-1v2h-2v1H3v-1H1v-2H0V3h1V1h2z"/><path fill="'+color+'" d="M3 1h7v1h1v1h1v7h-1v1h-1v1H3v-1H2v-1H1V3h1V2h1z"/><path fill="#392437" d="'+cells+'"/></svg>'
}
const dateGoal=iso=>iso?new Date(iso).toLocaleDateString('it-IT'):''
function medalCard(group,items){
 const levels=group.levels.map(l=>items.get(l.id))
 const tier=levels.filter(l=>l.unlocked).length
 const next=levels.find(l=>!l.unlocked)||levels.at(-1)
 const complete=tier===levels.length
 const hint=group.id==='passaggio'||group.id==='cartografo'?'Entro 2 km dal centro, una volta per città.':
  group.id==='natura'?'Montagna, mare, pianura, lago, bosco e collina.':''
 const rows=levels.map(l=>'<small class="row"><span>'+Obiettivi.formatValue(l.target,l.unit)+
  (['km','min','m'].includes(l.unit)?'':' '+l.unit)+'</span><span>'+(l.unlocked?dateGoal(l.unlockedAt)||'Preso':'')+' +'+l.xp+' XP</span></small>').join('')
 return '<article class="card goalCard'+(complete?' unlocked':'')+'" data-goal="'+group.id+'" data-cat="'+next.category+'">'+
  '<div class="goalIcon">'+badge(group.id,tier)+'</div><div class="goalBody"><div class="row"><b>'+next.title+'</b><b>'+tier+'/'+levels.length+'</b></div><p>'+next.desc+'</p>'+
  '<progress max="'+next.target+'" value="'+next.current+'"></progress><small class="goalMeta">'+(complete?'Completato':next.progressText+' · +'+next.xp+' XP')+'</small>'+
  '<details'+(group.id==='scalatore'?' open':'')+'><summary><span>Traguardi</span></summary>'+rows+(hint?'<small>'+hint+'</small>':'')+'</details></div></article>'
}
let noticeTimer,notice
function rewardNotice(before){
 const gained=state.achievements.filter(a=>!before.has(a.id)).map(a=>Obiettivi.get(a.id)).filter(Boolean)
 if(!gained.length)return
 const {level,xp}=Obiettivi.rank(state)
 const old=Obiettivi.rank({profile:{awards:[...before]}}).level
 const priority=d=>d.id==='birthday'?3:d.id==='alba'?2:d.secret?1:0
 gained.sort((a,b)=>priority(b)-priority(a))
 const names=[...new Set(gained.map(d=>d.title))]
 const label=names.length<=2?names.join(' · '):names[0]+'\n'+names[1]+' e '+(names.length-2)+(names.length===3?' altro':' altri')
 const bonus=level>old?'Liv. '+level+' · '+(level-old>1?'Nuovi capi in guardaroba':unlockLabel(level)):''
 clearTimeout(noticeTimer)
 notice?.remove()
 notice=document.createElement('div')
 notice.className='reward';notice.role='status'
 notice.textContent='+'+gained.reduce((n,d)=>n+d.xp,0)+' XP · '+label+(bonus?'\n'+bonus:'')
 function present(){
  if(Obiettivi.rank(state).xp<xp)return
  if(document.querySelector('dialog[open],.replay:not(.finished)')){noticeTimer=setTimeout(present,300);return}
  Suoni.fx(level>old?'level':'medal')
  document.body.append(notice)
  noticeTimer=setTimeout(()=>notice.remove(),4400)
 }
 noticeTimer=setTimeout(present,200)
}
function goalsPage(filter='all'){
 goalFilter=filter
 begin(2,'diary goalsPage')
 const vm=Obiettivi.viewModel(state)
 const m=vm.metrics
 const dateIt=iso=>new Date(iso).toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'})
 const visible=filter==='all'?vm.items:vm.items.filter(x=>x.category===filter)
 const catButtons=[{id:'all',label:'Tutti'},...vm.categories].map(c=>
  '<button type="button" class="goalFilter" data-cat="'+c.id+'" aria-pressed="'+(filter===c.id)+'"><span>'+esc(c.label)+'</span></button>'
 ).join('')
 const {level,xp,base,next}=Obiettivi.rank(state)
 const items=new Map(vm.items.map(d=>[d.id,d]))
 const medals=Obiettivi.series.filter(g=>filter==='all'||g.levels[0].category===filter).map(g=>medalCard(g,items)).join('')
 const cards=visible.filter(d=>!d.series).map(item=>{
  const hiddenSecret=item.secret&&!item.unlocked
  const icon=item.unlocked?goalIcons.unlocked:hiddenSecret?goalIcons.secret:(goalIcons[item.category]||goalIcons.secret)
  const title=hiddenSecret?'???':item.title
  const desc=hiddenSecret&&item.id!=='sixseven'?(item.hint||'Obiettivo segreto'):item.desc
  const showBar=!hiddenSecret&&item.target>1
  const statusText=item.unlocked
   ?'Sbloccato'+(item.unlockedAt?' · '+dateIt(item.unlockedAt):'')+(item.target>1?' · '+item.progressText:'')
   :(hiddenSecret?'Da sbloccare':(item.target>1?item.progressText:'Da sbloccare'))
  return '<article class="card goalCard'+(item.unlocked?' unlocked':'')+(hiddenSecret?' secret':'')+'" data-goal="'+esc(item.id)+'" data-cat="'+esc(item.category)+'">'+
   '<div class="goalIcon">'+icon+'</div>'+
   '<div class="goalBody"><b>'+esc(title)+'</b><p>'+esc(desc)+'</p>'+
   (showBar?'<progress max="'+item.target+'" value="'+Math.min(item.current,item.target)+'"></progress>':'')+
   '<small class="goalMeta">'+esc(statusText)+' · +'+item.xp+' XP</small></div></article>'
 }).join('')
 const summaryBits=[
  km(m.totalMeters),
  m.regionCount+' '+(m.regionCount===1?'regione':'regioni'),
  m.countryCount+' '+(m.countryCount===1?'stato':'stati')
 ].join(' · ')
 render('<header><h1>Obiettivi</h1><button class="level" onclick="wardrobe()"><span>Guardaroba</span></button></header>'+
  '<div class="card goalsSummary"><b>'+vm.unlockedCount+' / '+vm.totalCount+' obiettivi sbloccati</b>'+
  '<div class="row"><span>Liv. '+level+'</span><span>'+xp+(next?' / '+next:'')+' XP</span></div>'+
  '<progress aria-label="Esperienza" max="'+(next?next-base:1)+'" value="'+(next?xp-base:1)+'"></progress>'+
  '<small>'+(next?'Al prossimo livello · '+unlockLabel(level+1):'Guardaroba completo')+'</small>'+
  '<small>'+esc(summaryBits)+'</small></div>'+
  '<div class="goalFilters" role="group" aria-label="Filtra obiettivi per categoria">'+catButtons+'</div>'+
  '<div class="goalList">'+medals+cards+'</div>')
 page.querySelectorAll('.goalFilter').forEach(btn=>{
  btn.onclick=()=>goalsPage(btn.dataset.cat)
 })
}
const book='<svg aria-hidden="true" viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges"><path fill="#392437" d="M3 3h16v2h2v16H4v-1H2V4h1z"/><path fill="#fff3c6" d="M4 16h15v3H4z"/><path fill="#945638" d="M5 17h14v1H5z"/><path fill="#a43c36" d="M4 4h15v11H4z"/><path fill="#f06441" d="M7 4h11v10H7z"/><path fill="#ffd47a" d="M9 6h7v4H9z"/><path fill="#804039" d="M10 7h5v1h-5z"/><path fill="#1e866d" d="M14 13h3v9h-1v-1h-1v1h-1z"/></svg>'
function backupPage(){
 begin(3,'diary backupPage')
 const {total}=Archivio.stats(state.rides)
 const profLabel=testProfile?'Profilo di prova':'Profilo principale'
 render(heading('Backup')+
  '<div class="card backupSummary"><b>'+profLabel+'</b><small id="backupStats">'+state.rides.length+' '+(state.rides.length===1?'tappa':'tappe')+' · '+state.trips.length+' '+(state.trips.length===1?'viaggio':'viaggi')+' · '+km(total)+' · '+state.profile.unlocked.length+'/'+sceneRules.length+' paesaggi</small></div>'+
  '<button type="button" class="cta exportBackup">Esporta backup JSON</button>'+
  '<button type="button" class="card chooseBackup">Ripristina da file JSON</button>'+
  '<input type="file" id="backupFile" accept=".json,application/json,application/octet-stream" hidden>'+
  '<div class="backupPreview" hidden></div>'+
  '<p role="status" id="backupStatus"></p><p role="alert" id="backupError"></p>'+
  '<p class="note">Il backup non include le mappe offline.</p>',()=>show(3))
 const status=page.querySelector('#backupStatus'),errEl=page.querySelector('#backupError')
 const input=page.querySelector('#backupFile'),previewBox=page.querySelector('.backupPreview')
 const clearMsg=()=>{status.textContent='';errEl.textContent=''}
 const updateStats=()=>{
  const st=Archivio.stats(state.rides)
  const el=page.querySelector('#backupStats')
  if(el)el.textContent=state.rides.length+' '+(state.rides.length===1?'tappa':'tappe')+' · '+state.trips.length+' '+(state.trips.length===1?'viaggio':'viaggi')+' · '+km(st.total)+' · '+state.profile.unlocked.length+'/'+sceneRules.length+' paesaggi'
 }
 page.querySelector('.exportBackup').onclick=()=>{
  clearMsg()
  try{
   const {name,bytes}=Backup.download(state,testProfile)
   const kb=Math.max(1,Math.round(bytes/1024))
   status.textContent='Backup esportato · '+name+' ('+kb+' KB)'
  }catch(err){
   errEl.textContent=err.message||'Esportazione non riuscita.'
  }
 }
 page.querySelector('.chooseBackup').onclick=()=>{clearMsg();input.click()}
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  input.value=''
  clearMsg()
  previewBox.hidden=true;previewBox.replaceChildren()
  try{
   const parsed=await Backup.readFile(file)
   if(!previewBox.isConnected)return
   const info=Backup.summary(parsed)
   const when=info.exportedAt?new Date(info.exportedAt).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'}):'data sconosciuta'
   previewBox.innerHTML='<div class="card backupConfirm"><b>Backup pronto · '+esc(when)+'</b>'+
    '<small>'+info.rides+' '+(info.rides===1?'tappa':'tappe')+' · '+info.trips+' '+(info.trips===1?'viaggio':'viaggi')+' · '+km(info.totalMeters)+' · '+info.unlocked+' paesaggi</small>'+
    '<div class="backupActions"><button type="button" class="cta restoreMerge">Unisci al diario</button>'+
    '<button type="button" class="danger restoreReplace">Sostituisci tutto</button>'+
    '<button type="button" class="link cancelRestore">Annulla</button></div></div>'
   previewBox.hidden=false
   labelButtons(previewBox)
   const runRestore=mode=>{
    if(mode==='replace'&&state.rides.length&&!confirm('Sostituire l’intero diario attuale ('+state.rides.length+' tappe) con questo backup?'))return
    let report
    commit(api=>{report=api.restore(parsed.data,mode)},()=>{
     camera={}
     previewBox.hidden=true;previewBox.replaceChildren()
     updateStats()
     if(mode==='replace'){
      status.textContent='Ripristino completato · '+report.addedRides+' '+(report.addedRides===1?'tappa':'tappe')+' e '+report.addedTrips+' '+(report.addedTrips===1?'viaggio':'viaggi')+'.'
     }else{
      const parts=[(report.addedRides===1?'Aggiunta 1 tappa':'Aggiunte '+report.addedRides+' tappe')]
      if(report.addedTrips)parts.push(report.addedTrips+' '+(report.addedTrips===1?'viaggio':'viaggi'))
      if(report.skippedRides)parts.push(report.skippedRides+' già presenti')
      status.textContent='Unione completata · '+parts.join(' · ')+'.'
     }
     reconcilePendingRides()
    })
   }
   previewBox.querySelector('.restoreMerge').onclick=()=>runRestore('merge')
   previewBox.querySelector('.restoreReplace').onclick=()=>runRestore('replace')
   previewBox.querySelector('.cancelRestore').onclick=()=>{previewBox.hidden=true;previewBox.replaceChildren();clearMsg()}
  }catch(err){
   errEl.textContent=err.message||'Impossibile leggere il file di backup.'
  }
 }
}
function offlineMaps(){
 begin(3,'diary offlineMaps')
 render(heading('Mappe offline')+'<div class="packList"></div><p role="status" id="packStatus"></p>',()=>show(3))
 const list=page.querySelector('.packList'),status=page.querySelector('#packStatus')
 async function refresh(){
  const cached=await Atlas.cachedPackIds()
  if(!list.isConnected)return
  list.replaceChildren()
  let totalBytes=0
  for(const [id,info] of Object.entries(atlasCatalog.packs)){
   const saved=cached.has(id)
   if(saved)totalBytes+=info.bytes
   const kb=Math.max(1,Math.round(info.bytes/1024))
   const row=document.createElement('div')
   row.className='card packRow'
   row.dataset.pack=id
   row.innerHTML='<div><b>'+esc(info.label)+'</b><small>'+(info.core?'Inclusa offline · '+kb+' KB':saved?'Salvata offline · '+kb+' KB':'Su richiesta · '+kb+' KB')+'</small></div>'+
    (info.core?'<span class="tag">Base</span>':saved?'<button type="button" class="link removePack">Rimuovi</button>':'<button type="button" class="level downloadPack">Scarica</button>')
   const dl=row.querySelector('.downloadPack')
   if(dl)dl.onclick=async()=>{
    dl.disabled=true;status.textContent='Scarico '+info.label+'…'
    const res=await Atlas.ensurePack(id,true)
    const saved=res.ok&&(await Atlas.cachedPackIds()).has(id)
    if(!list.isConnected)return
    status.textContent=saved?info.label+' salvata offline.':res.ok?'Mappa aperta, ma non salvata. Controlla lo spazio libero e riprova.':'Connessione non disponibile.'
    if(res.ok)reconcilePendingRides()
    refresh()
   }
   const rm=row.querySelector('.removePack')
   if(rm)rm.onclick=async()=>{
    rm.disabled=true
    await Atlas.deleteCachedPack(id)
    if(!list.isConnected)return
    status.textContent=info.label+' rimossa dalla cache offline.'
    refresh()
   }
   list.append(row)
  }
  const mb=(totalBytes/1048576).toLocaleString('it-IT',{maximumFractionDigits:2})
  if(!status.textContent)status.textContent='Spazio mappe offline · '+mb+' MB'
 }
 refresh()
}
function mapPage(initial=latest()?.to.region||latest()?.to.country){
 begin(1,'mapPage')
 page.innerHTML='<div class="world"></div>'+add
 const host=page.querySelector('.world')
 const layers={
  paths(g,screen){
   drawTracks(g,screen,state.rides)
  },
  position:latest()?.to
 }
 const view=mountItaly(host,{camera,initial,layers,header:
  '<header><button class="level book" aria-label="Diario" onclick="diary(1)">'+book+'</button></header>'})
 const bar=host.querySelector('header'),controls=host.querySelector('.controls')
 bar.prepend(controls)
 const nationBox=document.createElement('button')
 nationBox.type='button'
 nationBox.className='nationBox'
 nationBox.setAttribute('aria-live','polite')
 nationBox.onclick=()=>view.recenter()
 controls.querySelector('select').replaceWith(nationBox)
 view.syncBox()
 disposeView=view.dispose
 labelButtons(page)
}

function devRides(){
 const place=name=>Atlas.places().find(p=>p.name===name)
 function fixture(id,from,to,date,start,end,points,via=[]){
  const a=place(from),b=place(to)
  const segments=[[a.coords,...points,b.coords]]
  return {id,from:a,to:b,start:date+'T'+start+':00+02:00',end:date+'T'+end+':00+02:00',stops:via.map(place),segments,
   estimatedMeters:Math.round(buildTrack(segments).meters),declaredMeters:null,source:'sviluppo',kind:'illustrativo',
   regions:[...new Set([a.region,b.region])],tripId:null}
 }
 return [
  fixture('demo1','Lucca','Firenze','2026-08-13','08:15','14:30',[[10.59,43.84],[10.67,43.81],[10.73,43.84],[10.78,43.88],[10.84,43.89],[10.92,43.93],[11.03,43.9],[11.1,43.88],[11.15,43.84],[11.21,43.81]],['Pistoia','Prato']),
  fixture('demo2','Firenze','Bologna','2026-08-14','07:30','18:45',[[11.28,43.86],[11.3,43.97],[11.26,44.08],[11.3,44.14],[11.24,44.21],[11.23,44.31],[11.33,44.43]]),
  fixture('demo3','Siena','Siena','2026-07-12','09:00','12:00',[[11.21,43.34],[11.15,43.42],[11.27,43.47],[11.38,43.41],[11.4,43.35]])
 ]
}
let reconciling=false
async function reconcilePendingRides(){
 if(reconciling||!state||!navigator.onLine)return []
 const pending=state.rides.filter(r=>r.geoPending)
 if(!pending.length)return []
 reconciling=true
 try{
  const needed=new Set()
  for(const ride of pending){
   const extra=[ride.from?.coords,ride.to?.coords,...(ride.stops||[]).map(s=>s.coords)]
   for(const pid of Atlas.packsForSegments(ride.segments,extra))needed.add(pid)
  }
  const res=await Atlas.ensurePacks([...needed])
  if(!res.loaded.length&&!res.ok)return []
  const index=mapPlaces()
  const updated=[]
  for(const ride of pending){
   const extra=[ride.from?.coords,ride.to?.coords,...(ride.stops||[]).map(s=>s.coords)]
   const allHere=Atlas.packsForSegments(ride.segments,extra).every(id=>Atlas.isLoaded(id))
   if(!allHere)continue
   const fixEndpoint=ep=>{
    if(!ep||!ep.coords)return ep
    const region=atlasRegion(...ep.coords)||ep.region||0
    const country=countryOf(region)||ep.country||''
    if(ep.source==='gpx'&&ep.rawLabel){
     const near=GPX.nearest(ep.coords,index)
     return {...ep,name:near.name,region:region||near.region,country:country||near.country,rawLabel:near.rawLabel}
    }
    return {...ep,region,country}
   }
   const from=fixEndpoint(ride.from),to=fixEndpoint(ride.to)
   const stops=(ride.stops||[]).map(fixEndpoint)
   const regions=rideRegions([from,...stops,to],ride.segments)
   updated.push({...ride,from,to,stops,regions,geoPending:false})
  }
  if(!updated.length)return []
  let fresh=[]
  const applied=[],before=new Set(state.profile.awards)
  state=await store.write((api,data)=>{
   for(const ride of updated){
    const live=data.rides.find(r=>r.id===ride.id&&r.geoPending)
    if(!live)continue
    const merged={...live,from:ride.from,to:ride.to,stops:ride.stops,regions:ride.regions,geoPending:false}
    delete merged.visits
    applied.push(merged)
   }
   if(applied.length){fresh=discover(data.profile,applied);for(const r of applied)api.save(r)}
  })
  if(page.classList.contains('goalsPage'))goalsPage(goalFilter)
  else if(page.classList.contains('wardrobe'))wardrobe()
  else if(main.classList.contains('home'))show(0)
  rewardNotice(before)
  if(fresh.length&&!document.querySelector('#scenes').open)scenePicker(fresh)
  return applied
 }catch(err){
  console.warn('Riconciliazione tappe',err)
  return []
 }finally{reconciling=false}
}
window.addEventListener('online',()=>{reconcilePendingRides()})
function switchProfile(){
 location.hash=testProfile?'':'prova'
 location.reload()
}
// Il dialogo conserva la schermata e i dati inseriti anche senza blocco nativo.
const portraitGuard=document.createElement('dialog')
portraitGuard.className='portraitGuard'
portraitGuard.innerHTML=pixelText('Ruota il telefono',2)
portraitGuard.oncancel=e=>e.preventDefault()
document.body.append(portraitGuard)
function checkPortrait(){
 const phone=matchMedia('(pointer: coarse) and (max-height: 540px) and (orientation: landscape)').matches
 const landscape=screen.orientation?.type?.startsWith('landscape')??
  (typeof window.orientation==='number'?Math.abs(window.orientation)===90:true)
 if(phone&&landscape){
  if(!portraitGuard.open)portraitGuard.showModal()
 }else if(portraitGuard.open)portraitGuard.close()
}
window.addEventListener('resize',checkPortrait)
window.addEventListener('pageshow',checkPortrait)
screen.orientation?.addEventListener?.('change',checkPortrait)
checkPortrait()
async function startApp(){
 try{
  const [opened,italy]=await Promise.all([Archivio.open(testProfile),Atlas.ensurePack('it'),Atlas.indexCachedPlaces()])
  if(!italy.ok){
   opened.close()
   page.innerHTML='<p>Mappa italiana non disponibile. Controlla la connessione e riprova.</p><button class="card" onclick="location.reload()">Riprova</button>'
   return
  }
  store=opened
  state=await store.read()
  if(testProfile){
   main.classList.add('testing')
   if(!state.profile.seeded)state=await store.write((api,s)=>{
    if(s.profile.seeded)return
    for(const ride of devRides())api.save(ride)
    api.group('demo','Dalla Toscana all’Emilia',['demo1','demo2'])
    s.profile.seeded=true
   })
  }
  if(release&&state.profile.devOutfit)state=await store.write((_,s)=>{delete s.profile.devOutfit})
  if(state.profile.sceneVersion!==1)state=await store.write((_,s)=>{
   discover(s.profile,s.rides)
   s.profile.sceneVersion=1
  })
 }catch(error){
  console.warn(error)
  page.innerHTML='<p>Diario non disponibile. Controlla lo spazio libero e riprova.</p><button class="card" onclick="location.reload()">Riprova</button>'
  return
 }
 show(testProfile?1:0)
 const deep=location.hash.match(/^#mappa-([a-z]{2}|[0-9]{1,4})$/i)?.[1].toUpperCase()
 if(deep&&(countries[deep]||atlasRegions[deep]))mapPage(countries[deep]?deep:Number(deep))
 if(release){reconcilePendingRides();return}
 if(location.hash==='#francia')mapPage(-1)
 if(/^#francia-(2[1-9]|3[0-3])$/.test(location.hash))mapPage(Number(location.hash.split('-')[1]))
 if(/^#italia(-\d+)?$/.test(location.hash))openItaly(Number(location.hash.split('-')[1])||0)
 if(location.hash==='#sviluppo')develop()
 if(location.hash==='#toscana-geo')openAtlas(3)
 if(/^#toscana-[abc]$/.test(location.hash))openAtlas('abc'.indexOf(location.hash.slice(-1)))
 reconcilePendingRides()
}
