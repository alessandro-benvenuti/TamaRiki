// Griglia della scena Aseprite. Il tempo è espresso in secondi.
const seasons=['Primavera','Estate','Autunno','Inverno']
const hours=['Alba','Mattina','Pomeriggio','Tramonto','Notte']
const skies=[
 ['846baa','e795ab','ffbc95','ffe3a0','fff4c9','ffd8bd',20,112,'#c46c9670'],
 ['55b3de','84d6ee','ade9ea','ffefc2','fff6ca','fffdf0',32,77,'#ffe79312'],
 ['419dda','6bc4eb','99dbec','ffd590','fff1a0','fffcec',99,69,'#ffb03716'],
 ['625198','bb608e','f68368','ffb34e','ffe483','ffc387',91,111,'#c24b5560'],
 ['161733','242453','393b74','65649c','fff1c8','444674',88,70,'#11194eb8']
]
const land=[
 ['81b7ab','6eaa79','99ce66','d0e879','285748','498554','89be5d','ffc1cc','fff2e3','f5c27b'],
 ['77aba3','719f5f','adc757','edd365','1f5141','427948','8eac41','ed5834','ffe178','f3bf72'],
 ['b59088','b56640','d48b32','f1b645','563d38','985037','d97827','d94322','ffcf54','e8a65b'],
 ['9bb5c2','7a989f','b3c9c4','e7eee6','344c5a','497479','85a3a2','effbff','cde9fa','c3b4a1']
]
const buffer=document.createElement('canvas')
buffer.width=130;buffer.height=282
const layer=buffer.getContext('2d')
// Un fondale per fascia oraria. Calcolato una volta sola per mantenere il disegno stabile.
const backgrounds=skies.map(sky=>{
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=130
 const g=canvas.getContext('2d')
 const gradient=g.createLinearGradient(0,0,0,124)
 ;[0,.38,.73,1].forEach((stop,i)=>gradient.addColorStop(stop,'#'+sky[i]))
 g.fillStyle=gradient
 g.fillRect(0,0,130,130)
 return canvas
})

// Calcolata una sola volta: l'alone segue la distanza dalla falce, anche nella concavità.
const moon=(()=>{
 const sprite=document.createElement('canvas')
 const scale=.75
 const inner=Math.round(3*scale),outer=Math.round(8*scale)
 const body=Math.floor(11.4*scale)
 const radius=body+outer
 sprite.width=sprite.height=2*radius+1
 const g=sprite.getContext('2d')
 const lit=[]
 for(let y=-body;y<=body;y++){
  for(let x=-body;x<=body;x++){
   const u=x/scale,v=y/scale
   if(u*u+v*v<=11.4**2 && (u-5)**2+(v+4)**2>10.2**2)lit.push([x,y])
  }
 }
 g.fillStyle='#'+skies[4][4]
 for(let y=-radius;y<=radius;y++){
  for(let x=-radius;x<=radius;x++){
   let d2=Infinity
   for(const [u,v] of lit)d2=Math.min(d2,(x-u)**2+(y-v)**2)
   if(d2>outer**2)continue
   g.globalAlpha=d2===0?1:d2<=inner**2?.42:.15
   g.fillRect(x+radius,y+radius,1,1)
  }
 }
 return sprite
})()

// Una folata ogni due vecchi cicli, seguita da una pausa. Arriva prima a sinistra.
function wind(t,x){
 const period=4*Math.PI/1.3
 const time=t+period-x*.008
 const phase=(time%period)/7
 if(phase>=1)return 0
 return (Math.floor(time/period)%2?1:-1)*Math.sin(Math.PI*phase)**2
}

function eyesClosed(t){
 const beat=Math.floor(t/5.3)
 const elapsed=t%5.3-4.7
 const double=[1,5,8].includes(beat%12)
 return (elapsed>=0&&elapsed<.17)||(double&&elapsed>=.34&&elapsed<.51)
}

function paint(ctx,S,H,t,riki,bike,place=0,bikeId=null){
 const screen=ctx
 const shade=alpha=>{
  ctx.globalCompositeOperation='source-atop'
  ctx.globalAlpha=alpha
  box(0,0,130,282,sky[8])
  ctx.globalAlpha=1
  ctx.globalCompositeOperation='source-over'
  screen.drawImage(buffer,0,0)
  ctx.clearRect(0,0,130,282)
 }
 // Conserva la disposizione originale di stelle, nuvole e vegetazione.
 let seed=324661600
 const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
 const sky=skies[H], [far,mid,field,light,ink,green,lime,flower,petal,dirt]=land[S].map(x=>'#'+x)
 const night=H===4, winter=S===3, sin=Math.sin
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function oval(x,y,w,h,c){
  for(let i=-h;i<=h;i++){
   const a=Math.round(w*Math.sqrt(1-i*i/(h+.2)**2))
   box(x-a,y+i,2*a+1,1,c)
  }
 }
 ctx.drawImage(backgrounds[H],0,0)
 // Stelle e costellazioni
 for(let i=0;i<60;i++){
  const x=rand(130),y=rand(105)
  if(night){
   const b=sin(t*1.6+i)
   box(x,y,1,1,b>0?'#fffbd9':'#838abe')
   if(b>.8&&i%7===0){box(x-1,y,3,1,'#fff6cb');box(x,y-1,1,3,'#fff6cb')}
  }
 }
 // Sulla costa il sole sorge sul tratto di mare visibile tra le scogliere.
 // Sul lago il sole attraversa il valico tra le cime.
 const coastX=place===2&&H<3?[46,56,86][H]:sky[6]
 const x=place===4?[55,63,80,74,88][H]:coastX,y=sky[7]
 if(night){
  ctx.drawImage(moon,x-(moon.width-1)/2,y-(moon.height-1)/2)
 }else{
  oval(x,y,19,19,'#fff1c327');oval(x,y,14,14,'#fffacc50')
  oval(x,y,11,11,'#'+sky[4])
 }
 for(let i=0;i<5;i++){
  const x=(t*(.55+i*.26)+[44,157,86,184,6][i])%204-37
  const y=[54,73,93,105,110][i],w=[9,7,5,4,6][i]
  for(let j=-2;j<=2;j++){
   const r=w-Math.abs(j)*2+rand(3)
   oval(x+j*w,y-r,r+2,r,'#'+sky[5])
  }
  box(x-w*4,y,w*8,1,'#'+sky[5]);box(x-w*3,y+1,w*6,1,'#ffffff60')
 }
 if(!night)for(let j=0;j<3;j++){
  const x=(t*4+57)%175-25+j*8,y=78+sin(t*.6)*2+(j===1?-4:0)
  box(x,y,2,1,'#433954')
  for(const d of [-1,1])box(x+d*2,y+sin(t*5+j),2,1,'#433954')
 }
 ctx=layer
 box(0,170,130,112,green)
 const snow='#fffdf6',blueIce='#c2dae8'
 // Componi la luce sul piano della sorgente, prima di disegnare gli oggetti davanti.
 function illuminate(draw){
  shade(winter?.75:.85)
  ctx=screen
  draw()
  ctx=layer
 }
 function lightWindows(lamps){
  if(!lamps.length||(H<3&&!(H===0&&(place===3||place===5))))return
  illuminate(()=>{
   for(const [x,y] of lamps){
    oval(x+1,y+1,3,3,'#ff9b3530')
    box(x,y,2,2,'#ffda67')
   }
  })
 }
 if(place===0){
  // Creste, campi e filari
  for(let i=0;i<130;i++){
   const ridge=118+5*sin(i/14)+3*sin(i/6),hill=131+7*sin((i-21)/15)
   const meadow=144+6*sin(i/20),rows=151+8*sin(i/27)
   box(i,ridge,1,60,far)
   if(winter)box(i,ridge,1,Math.round(4+2*sin(i/5)+sin(i/2)),light)
   box(i,hill,1,50,mid)
   if(winter){
    const depth=Math.round(5+2*sin(i/8)+sin(i/3))
    box(i,hill,1,depth+2,blueIce)
    box(i,hill,1,depth,snow)
   }
   box(i,meadow,1,35,field)
   if(winter)box(i,meadow,1,Math.round(3+2*sin(i/7)),snow)
   box(i,rows,1,25,light)
   for(let j=0;j<4;j++)box(i,154+j*4+8*sin(i/27),1,1,field)
   if(winter)box(i,rows,1,2,snow)
  }
  function house(x,y,w,h){
   box(x,y,w,h,'#ffdc96');box(x,y,3,h,'#bd7350')
   for(let j=0;j<4;j++)box(x+j-1,y-1-j,w+2-2*j,1,j===0?'#8f4039':'#ce5b36')
   if(winter){
    box(x,y-2,w,1,blueIce)
    box(x+1,y-3,w-2,1,snow)
    box(x+2,y-4,w-4,1,snow)
    box(x+1,y-2,Math.floor(w/3),1,snow)
   }
   for(let j=4;j<w-1;j+=4)box(x+j,y+2,2,3,'#462e40')
   box(x+w-4,y+h-4,2,4,'#65353c')
  }
  house(73,132,12,8);house(86,123,7,14);house(82,134,14,8);house(98,130,10,8)
  function tree(x,y,h){
   // Il legno è visibile solo nei quattro pixel alla base della chioma.
   box(x-1,y-4,2,4,'#663633')
   const bend=wind(t,x)
   for(let j=0;j<h-4;j++){
    const w=Math.round(Math.sin(j/h*3)*h*.118),k=x+Math.round(bend*(1-j/h)**2)
    box(k-w,y-h+j,2*w+1,1,ink)
    box(k-w,y-h+j,w+1,1,green)
    if(winter){
     // Il manto segue la stessa flessione della chioma.
     const band=(j+Math.floor(x/3))%9
     if(j<4)box(k-w,y-h+j,2*w+1,1,j===3?blueIce:snow)
     else if(band<3&&w>0){
      const side=(j+Math.floor(x/3))%18<9?-1:1
      const length=Math.min(w+1,band===0?w:band===1?w+1:Math.ceil(w/2))
      box(side<0?k-w:k+w-length+1,y-h+j,length,1,band===2?blueIce:snow)
     }
    }else if(j<h*.64&&j%4)box(k-w,y-h+j,1,1,lime)
   }
  }
  tree(70,140,21);tree(110,140,25);tree(118,156,38)
  tree(4,166,67);tree(13,162,43);tree(126,168,60)
  lightWindows([[77,134],[90,125],[86,136],[90,136],[102,132],[106,132]])
 }else{
  drawLandscape(place,{box,oval,S,H,t,far,mid,field,light,ink,green,lime,snow,blueIce,illuminate,lightWindows,celestialX:x,celestialY:y})
 }
 // Sentiero e piante in primo piano
 for(let i=0;i<130;i++)box(i,167+2*sin(i/25),1,55,dirt)
 for(let i=0;i<98;i++)box(rand(130),170+rand(24),1+rand(5),1,i%2?'#fff6b456':'#8c393339')
 const riderOffset=4
 const mini=bikeId===13
 oval(65,182+riderOffset,mini?52:59,3,'#78343a50')
 // La siepe comincia intorno alla riga 205, circa 18 pixel sopra il pulsante.
 const base=209
 for(let x=0;x<130;x++){
  const top=Math.round(base+4*sin(x/25+.6)+2*sin(x/5))
  box(x,top,1,282-top,ink)
 }
 for(let row=0;row<8;row++){
  for(let x=-6+rand(7);x<142;x+=6+rand(6)){
   const y=base+1+row*10+4*sin(x/25+.6)+rand(6)
   const w=6+rand(6),h=5+rand(4)
   oval(x,y,w,h,ink)
   oval(x-1,y-2,w-1,h-2,green)
   oval(x-2,y-3,w-3,h-3,lime)
   const covered=row===0||rand(4)
   const cap=covered?w-1-rand(3):0
   if(winter){
    if(covered){
     oval(x-1,y-h+2,cap,3,blueIce)
     oval(x-2,y-h+1,cap-1,2,row===0?snow:light)
     box(x-1,y-h,cap,1,snow)
    }
   }else{
    // Piccoli germogli mossi dal vento, ancorati al fogliame.
    for(const dx of [-3,1,4]){
     const k=x+dx+sin(t*2+(x+dx)*.15)
     const tip=y-h+(dx===1?-1:2)
     box(k,tip,1,3,lime)
     box(k+1,tip,1,1,light)
     if((x+row+dx)%3===0){
      oval(k,tip-1,1,1,(x+dx)%2?flower:petal)
      box(k,tip-1,1,1,'#ffbe39')
     }
    }
   }
  }
 }
 // Granelli sul tratto di sentiero ora visibile.
 for(let i=0;i<32;i++)box(rand(130),193+rand(7),1+rand(4),1,i%2?'#fff6b456':'#8c393339')
 shade(winter?.75:.85)
 // Lucciole lontane, dietro al personaggio e alla bici.
 if(place===7&&night&&S===1){
  for(let i=0;i<18;i++){
   const phase=i*2.39
   const pulse=sin(t*(1.1+i%4*.2)+phase)
   if(pulse<.12)continue
   const u=6+i*37%118+sin(t*.72+phase)*3
   const v=105+i*17%48+sin(t*.93+i)*2
   screen.globalAlpha=.4+.6*pulse
   const px=Math.round(u),py=Math.round(v)
   screen.fillStyle='#edff7238'
   screen.fillRect(px-1,py-1,3,3)
   screen.fillStyle='#fff9a4'
   screen.fillRect(px,py,1,1)
  }
  screen.globalAlpha=1
 }
 ctx.save()
 ctx.translate(0,riderOffset)
 if(riki.width&&(riki.complete!==false)){
  ctx.save()
  if(bikeId!=null)ctx.translate(mini?-7:-11,0)
  const dy=sin(t*1.65)>.36?-1:0
  ctx.drawImage(riki,0,105,130,49,0,105+dy,130,49)
  ctx.drawImage(riki,0,153,130,40,0,153,130,40)
  if(eyesClosed(t)){box(34,125+dy,3,2,'#ffc17c');box(34,126+dy,3,1,'#41263b')}
  ctx.restore()
 }
 if(bikeId!=null)drawBike(ctx,bikeId,mini?28:31,122)
 else if(bike.width&&bike.complete!==false)ctx.drawImage(bike,0,0)
 ctx.restore()
 shade(.47)
 ctx=screen
 seed=442835353 // Le particelle mantengono le stesse traiettorie al variare della siepe.
 for(let i=0;i<28;i++){
  const x=rand(130),y=rand(200)
  if(night&&S<2){
   if(sin(t*2+i)>.2){
    const u=x+sin(t+i)*4,v=150+y%58+sin(t*1.4+i)*3
    oval(u,v,2,2,'#fff67035');box(u,v,1,1,'#fff7a4')
   }
  }else if(S!==1&&i<(winter?26:12)){
   const u=(x+t*(winter?2:6)+5*sin(t+i))%130,v=(y+t*(winter?5:9))%206
   if(v<110+riderOffset||v>186+riderOffset||u<6||u>124)box(u,v,winter?1:2,1,i%2?flower:petal)
  }
 }
}

const stage=document.getElementById('landscape'),ctx=stage.getContext('2d')
const riki=new Image(),bike=new Image()
riki.src='Riki.png';bike.src='Bici.png'
const main=document.querySelector('main'),dev=document.createElement('div')
dev.id='dev';dev.hidden=true
let place=0,S=-1,H=-1,moving=!matchMedia('(prefers-reduced-motion: reduce)').matches
let active=false,clock=0,timer,previous=0
function actual(){
 const d=new Date(),month=d.getMonth()
 const hour=d.getHours()+d.getMinutes()/60
 // Fasce indicative per la Toscana, nell'ora locale del dispositivo
 const rise=[7.75,7.25,6.6,6.5,5.9,5.55,5.8,6.3,6.9,7.45,7.1,7.65][month]
 const set=[17,17.7,18.3,20,20.6,21,20.9,20.3,19.5,18.55,16.9,16.7][month]
 return [S<0?Math.floor(((month+10)%12)/3):S,H<0?(hour<rise-0.65?4:hour<rise+.8?0:hour<12?1:hour<set-.85?2:hour<set+.6?3:4):H]
}
function redraw(){
 clearTimeout(timer)
 if(!active||document.hidden)return
 const now=performance.now()
 const dt=previous?Math.min(.2,(now-previous)/1000):0
 if(moving)clock+=dt
 previous=now
 const [s,h]=actual()
 if(typeof Musica!=='undefined'&&main.dataset.light!==String(h))Musica.light(h)
 if(typeof Suoni!=='undefined')Suoni.landscape(place,s,h)
 main.dataset.light=h
 const surface=dev.hidden?ctx:dev.querySelector('canvas').getContext('2d')
 const look=typeof wornOutfit==="function"?wornOutfit(state.profile):null
 paint(surface,s,h,clock,look?outfitSprite(look):riki,bike,place,look?.bike)
 if(!dev.hidden){
  const title=seasons[s]+' · '+hours[h]
  if(dev.querySelector('output').textContent!==title)dev.querySelector('output').textContent=title
 }
 timer=setTimeout(redraw,moving?85:30000)
}
riki.onload=bike.onload=redraw
document.addEventListener('visibilitychange',redraw)
function sceneOn(home){
 active=home
 previous=0
 if(home){
  place=homeIndex(state.profile)
  stage.setAttribute('aria-label','Riki · '+landscapes[place])
  S=H=-1
  moving=!reduced()
 }
 redraw()
}
function develop(){
 begin(3,'development')
 render(heading('Sviluppo'),()=>show(3))
 page.append(dev)
 dev.hidden=false
 place=homeIndex(state.profile);S=H=-1;moving=!reduced()
 drawControls()
 active=true
 redraw()
}
function resumePreview(){
 if(page.contains(dev)){
  active=true;previous=0;redraw()
 }else sceneOn(main.classList.contains('home'))
}
function drawControls(){
 const options=(list,index)=>['Auto',...list].map((v,i)=>'<option value="'+(i-1)+'" '+(index===i-1?'selected':'')+'>'+v+'</option>').join('')
 dev.innerHTML='<canvas width="130" height="282" aria-label="Anteprima di sviluppo"></canvas>'+
 '<select id="place" aria-label="Paesaggio">'+landscapes.map((name,i)=>'<option value="'+i+'" '+(i===place?'selected':'')+'>'+name+'</option>').join('')+'</select>'+
 '<div class="row"><label>Stagione<select id="season">'+options(seasons,S)+'</select></label><label>Luce<select id="hour">'+options(hours,H)+'</select></label></div>'+
 '<div class="row"><output></output><button id="freeze">'+(moving?'Pausa':'Anima')+'</button></div>'+
 '<button class="atlasChoice italyChoice" id="toggleOutfits" onclick="toggleOutfits()">'+(state.profile.devOutfit!=null?'Ripristina guardaroba':'Sblocca tutti gli outfit')+'</button>'+
 '<button class="atlasChoice italyChoice" onclick="switchProfile()">'+(testProfile?'Esci dalla prova':'Prova diario')+'</button>'+
 '<button class="atlasChoice italyChoice" onclick="openItaly()">Esplora Italia</button>'+
 '<div class="atlasTitle">Toscana · Confronta mappe</div><div class="versions">'+
 '<button class="atlasChoice" onclick="openAtlas(1)">Concept B</button><button class="atlasChoice" onclick="openAtlas(3)">Dati reali</button></div>'+
 (typeof Suoni==='undefined'?'':Suoni.demo)+
 '<details class="geoCredits"><summary>Fonti della mappa</summary><p>Tracciato Lucca–Firenze illustrativo. Il bordo chiaro indica il confine regionale. Le strade sono schematiche.</p>'+
 '<p>Confini ISTAT tramite openpolis, CC BY 4.0. Idrografia e strade da Natural Earth.</p>'+
 '<p>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium</p>'+
 '<p>produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved</p>'+
 '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></details>'
 dev.querySelector('#place').onchange=e=>{place=+e.target.value;redraw()}
 dev.querySelector('#season').onchange=e=>{S=+e.target.value;redraw()}
 dev.querySelector('#hour').onchange=e=>{H=+e.target.value;redraw()}
 labelButtons(dev)
 dev.querySelector('#freeze').onclick=e=>{moving=!moving;e.currentTarget.innerHTML=pixelText(moving?'Pausa':'Anima');previous=0;redraw()}
}
