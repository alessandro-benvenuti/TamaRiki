// Un solo elemento audio per mantenere la posizione fra mappa, diario e replay.
const Musica=(()=>{
 const player=new Audio()
 player.loop=true
 player.preload='none'
 const tracks=['amberlight','simplicity','simplicity','amberlight','moonlight']
 let selected='',started=false,blocked=false,failed=false,playing=false
 let pending,gain
 const level=()=>pending??volumePercent(state?.profile.music)
 const enabled=()=>level()>0
 // Su iOS controlliamo il segnale prima dell'uscita audio di sistema.
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 function mix(){
  if(!ios){player.volume=level()/100;return}
  const ctx=Suoni.wake(true)
  if(ctx&&!gain){
   const source=ctx.createMediaElementSource(player)
   gain=ctx.createGain()
   source.connect(gain).connect(ctx.destination)
  }
  if(gain)gain.gain.setTargetAtTime(level()/100,ctx.currentTime,.015)
  else player.volume=level()/100
 }
 function play(){
  if(!started||document.hidden||!enabled()||!selected||failed||playing||!player.paused)return
  mix()
  const track=selected
  playing=true
  player.play().catch(error=>{
   if(track!==selected||error.name==='AbortError')return
   if(error.name==='NotAllowedError')blocked=true
   else failed=true
  }).finally(()=>{if(track===selected)playing=false})
 }
 function sync(){
  if(!enabled()||document.hidden){player.pause();return}
  if(started&&!player.paused)mix()
  if(!started)return
  if(!selected)return
  if(!blocked)play()
 }
 function select(track){
  if(selected!==track){
   player.pause()
   selected=track
   playing=failed=false
   player.src='musica/'+track+'.mp3'
  }
  sync()
 }
 function scene(tab,cls){
  if(cls==='mapPage'||cls==='replay')select('echoes-of-home')
  else if(tab===0||!selected)light(actual()[1])
  else sync()
 }
 function light(hour){
  if(selected!==tracks[hour])select(tracks[hour])
 }
 function retry(){
  if(!failed||!enabled()||document.hidden)return
  failed=false
  player.load()
  sync()
 }
 window.addEventListener('online',retry)
 function gesture(){
  if(!state||!enabled())return
  started=true
  blocked=false
  if(failed&&navigator.onLine)retry()
  play()
 }
 document.addEventListener('touchend',gesture,{capture:true,passive:true})
 document.addEventListener('click',gesture,true)
 document.addEventListener('keydown',gesture,true)
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>player.pause())
 window.addEventListener('pageshow',sync)
 function adjust(value){
  pending=value
  if(!enabled()&&(!ios||gain))mix()
  if(enabled()){
   started=true
   blocked=false
   if(failed){player.load();failed=false}
   mix()
  }
  sync()
 }
 const controls='<details class="card"><summary>Crediti musicali</summary><p>Musica di <a href="https://www.scottbuckley.com.au/" target="_blank" rel="noopener">Scott Buckley</a></p>'+
 ['Simplicity','Amberlight','Moonlight','Echoes Of Home'].map(title=>'<a class="link" target="_blank" rel="noopener" href="https://www.scottbuckley.com.au/library/'+title.toLowerCase().replaceAll(' ','-')+'/">'+title+'</a>').join(' · ')+
 '<p>Brani originali in loop · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p></details>'
 return {scene,light,controls,adjust}
})()
