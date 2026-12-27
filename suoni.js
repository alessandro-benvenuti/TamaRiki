// I campioni sono locali. Nessun contesto audio prima di un gesto dell'utente.
const Suoni=(()=>{
 const labels={tap:'Pulsante',back:'Indietro',cloth:'Vestiti',ding:'Bici',save:'Tappa salvata',wheel:'Ruota libera',arrive:'Arrivo',medal:'Obiettivo',level:'Livello',sparkle:'Paesaggio',error:'Errore'}
 const volumes={tap:.636,back:.42,cloth:.58,ding:.52,save:.44,wheel:.24,arrive:.43,medal:.38,level:.41,sparkle:.42,error:.32}
 const buffers=new Map(),channels=new Map()
 let ctx,land=null,sceneKey='',timer,riding=false,hidden=false
 const volume=key=>volumePercent(state?.profile[key])/100
 const enabled=key=>volume(key)>0
 const visible=()=>!document.hidden&&!hidden
 function load(name){
  if(!buffers.has(name)){
   const file='suoni/'+name+(name in labels?'.wav':'.mp3')
   buffers.set(name,fetch(file).then(r=>{
    if(!r.ok)throw Error(file)
    return r.arrayBuffer()
   }).then(data=>ctx.decodeAudioData(data)).catch(()=>{buffers.delete(name);return null}))
  }
  return buffers.get(name)
 }
 function stop(channel,fade=.045){
  const voice=channels.get(channel)
  channels.delete(channel)
  if(!voice?.gain)return
  const now=ctx.currentTime,g=voice.gain.gain
  g.cancelScheduledValues(now)
  g.setValueAtTime(g.value,now)
  g.linearRampToValueAtTime(0,now+fade)
  voice.source.stop(now+fade)
 }
 async function sound(channel,name,volume,loop=false,delay=0){
  stop(channel)
  if(!ctx||!visible())return
  const key=channel==='bed'||channel==='detail'?'ambient':'effects'
  const voice={key,base:volume}
  channels.set(channel,voice)
  const buffer=await load(name)
  if(channels.get(channel)!==voice||!visible())return
  if(!buffer){
   channels.delete(channel)
   const output=document.getElementById('soundStatus')
   if(output)output.textContent='Audio non disponibile · '+name
   return
  }
  const source=voice.source=ctx.createBufferSource(),gain=voice.gain=ctx.createGain()
  source.buffer=buffer
  source.loop=loop
  source.connect(gain).connect(ctx.destination)
  const at=ctx.currentTime+delay
  gain.gain.value=0
  gain.gain.setValueAtTime(0,at)
  gain.gain.linearRampToValueAtTime(volume*volumePercent(state.profile[key])/100,at+(loop ? .32 : .002))
  source.onended=()=>{if(channels.get(channel)===voice)channels.delete(channel)}
  source.start(at)
 }
 function fx(name){
  if(!enabled('effects')||!ctx||!visible())return
  if(name==='save'){
   sound('bell','ding',volumes.save)
   sound('echo','ding',volumes.save,false,.19)
  }else{
   const channel=['tap','back','cloth','ding'].includes(name)?'ui':'notice'
   sound(channel,name,volumes[name])
  }
 }
 function wheel(on){
  riding=on
  if(on&&enabled('effects'))sound('wheel','wheel',volumes.wheel,true)
  else stop('wheel')
 }
 function ambience(){
  const key=land&&ctx&&visible()&&enabled('ambient')?land.join('-'):''
  if(sceneKey===key)return
  sceneKey=key
  clearTimeout(timer)
  stop('bed',.4);stop('detail',.25)
  if(!key)return
  const [place,season,hour]=land
  const winter=season===3,summer=season===1,night=hour===4
  const bed=place===2?'sea':place===4?'lake':night&&summer&&place!==1?'night':'wind'
  // Compensa le differenze di livello fra le registrazioni.
  const volume={lake:.53,sea:.32,wind:season===2 ? .21 : .155,night:.135}[bed]
  sound('bed',bed,volume*(winter ? .75 : 1),true)
  const accents=[]
  if(night){
   if([0,5,7].includes(place))accents.push('owl')
   if(summer&&bed!=='night'&&place!==1)accents.push('night')
  }else{
   if(place===2)accents.push('gull')
   else if(place===1){if(!winter)accents.push('cows')}
   else{
    if(!winter)accents.push('birds')
    if(place===5)accents.push('tower')
    if(place===7&&!winter)accents.push('wood')
    if(place===6&&season<2&&hour!==3)accents.push('bee')
    if(summer&&[0,3,6,7].includes(place)&&[1,2].includes(hour))accents.unshift('cicada')
   }
  }
  if(!accents.length)return
  let i=0
  function detail(){
   const name=accents[i++%accents.length]
   sound('detail',name,name==='birds'&&hour===0 ? .28 : name==='bee' ? .1 : name==='cicada' ? .12 : .19)
   timer=setTimeout(detail,(night?38000:hour===0?13500:22000)+Math.random()*18000)
  }
  timer=setTimeout(detail,night?10000+Math.random()*15000:900+Math.random()*2200)
 }
 function landscape(p,s,h){
  if(land&&land[0]===p&&land[1]===s&&land[2]===h)return
  land=[p,s,h];ambience()
 }
 function leave(){
  land=null;ambience();wheel(false)
 }
 function status(){
  const output=document.getElementById('soundStatus')
  if(!output)return
  output.textContent=!enabled('effects')?'Effetti disattivati nelle impostazioni':
   ctx?.state==='running'?'Audio attivo · v61':'Tocca un pulsante per attivare l’audio'
 }
 function wake(force=false){
  if(!state||!visible())return
  if(force!==true&&!ctx&&!enabled('effects')&&!enabled('ambient'))return
  if(!ctx||ctx.state==='closed'){
   // Usa la stessa modalità di riproduzione della colonna sonora su iOS.
   try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}

   const AudioEngine=window.AudioContext||window.webkitAudioContext
   if(!AudioEngine)return
   try{ctx=new AudioEngine()}catch{return}
   ctx.onstatechange=status
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  ambience()
  return ctx
 }
 function visibility(){
  if(!ctx)return
  if(!visible()){
   ambience()
   for(const channel of channels.keys())stop(channel,0)
   ctx.suspend().catch(()=>{})
  }else{wake();if(riding)wheel(true)}
 }
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',()=>{hidden=true;visibility()})
 window.addEventListener('pageshow',()=>{hidden=false;visibility()})
 document.addEventListener('click',e=>{
  wake()
  const b=e.target.closest('button,summary')
  if(!b||b.disabled)return
  if(b.matches('summary,[data-sound]'))status()
  if(b.dataset.sound)return fx(b.dataset.sound)
  if(b.matches('[data-outfit],.skip,[data-step]'))return
  fx(b.matches('.back,.return,.dismiss,.later')?'back':'tap')
 },true)
 // Su iOS il tocco sul paesaggio può non produrre un click.
 document.addEventListener('touchend',wake,{capture:true,passive:true})
 document.addEventListener('keydown',wake,true)
 const groups={music:'Musica',ambient:'Effetti ambientali',effects:'Effetti sonori'}
 const controls='<div class="card mixer">'+Object.entries(groups).map(([key,title])=>
  '<div class="volume" id="'+key+'" role="group" aria-label="'+title+'">'+
  '<span>'+title+'</span><button class="level" data-step="-25" aria-label="Abbassa '+title+'"><i aria-hidden="true"></i></button>'+
  '<output aria-live="polite"></output><button class="level" data-step="25" aria-label="Alza '+title+'">'+pixelText('+',3)+'</button></div>'
 ).join('')+'</div>'
 function settings(){
  for(const key of Object.keys(groups)){
   const row=page.querySelector('#'+key)
   const buttons=row.querySelectorAll('button')
   function draw(){
    const n=volumePercent(state.profile[key])
    buttons[0].disabled=n===0
    buttons[1].disabled=n===100
    row.querySelector('output').innerHTML=pixelText(n+'%',2)
   }
   draw()
   for(const button of buttons)button.onclick=async()=>{
    if(busy)return
    const value=volumePercent(state.profile[key])+Number(button.dataset.step)
    if(value)wake(true)
    if(key==='music')Musica.adjust(value)
    await commit((_,s)=>s.profile[key]=value,()=>{})
    draw()
    if(key==='music')Musica.adjust()
    else{
     for(const [channel,voice] of channels){
      if(voice.key!==key)continue
      if(!enabled(key))stop(channel)
      else if(voice.gain)voice.gain.gain.setTargetAtTime(voice.base*volume(key),ctx.currentTime,.015)
     }
     if(key==='effects')fx('tap')
     else if(enabled(key))sound('detail','gull',.16)
    }
   }
  }
 }
 const demo='<details class="geoCredits"><summary>Prova effetti sonori</summary><p id="soundStatus" aria-live="polite"></p><div class="soundTests">'+
 Object.entries(labels).map(([id,title])=>'<button class="atlasChoice" data-sound="'+id+'">'+title+'</button>').join('')+
 '</div><p>Per ascoltarli attiva Effetti sonori nelle impostazioni.</p></details>'
 return {wake,fx,wheel,landscape,leave,controls,settings,demo}
})()
