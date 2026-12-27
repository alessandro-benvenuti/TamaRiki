// I numeri delle skin sono persistenti. Aggiungere nuove voci in fondo.
const outfits=[
 ['Bianca',0xfff2ce,0xd9cfcd],
 ['Langhe',0x943750,0xffcf65],
 ['Riviera',0x228cad,0xfff1cc],
 ['Bosco',0x28655a,0xabe472,true],
 ['Girasole',0xffb52e,0x482d48],
 ['Provenza',0x8357ad,0xf3b5fa],
 ['Bretagna',0xfff2ce,0x275885,true],
 ['Officina',0xd64932,0xffcb43,true],
 ['Ghiacciaio',0x93e2ef,0xffffff,true],
 ['Tramonto',0xee6650,0xffbf57],
 ['Notturno',0x333061,0xffdf74,true],
 ['Maglia rosa',0xf980ad,0xffedd4],
 ['Campione',0xfff4da,0xe44c3d]
]
const wardrobeSlots={
 shirt:['Magliette',outfits.map(([name,color,trim,long],i)=>[name,i+1,color,trim,long])],
 pants:['Pantaloni',[
  ['Jeans',1,0x416499,0x7094bc,true],['Classici',2,0x393459,0x565589],
  ['Cargo',4,0x977044,0xe0b66c,true],['Ciclista',5,0x312c46,0xff6c4a],
  ['Salvia',7,0x537259,0xa6c57f],['Grafite',9,0x393752,0x8789a6,true],
  ['Neve',12,0xb7d8db,0xfdf6db,true]
 ]],
 jacket:['Giacche',[
  ['Nessuna',1],['Cerata',3,0xf79823,0xffdf69],
  ['Pino',5,0x1e685d,0x8dcfa5],['College',8,0x9c3548,0xffedc4],
  ['Alpina',10,0x33609a,0x94e6f4],['Aurora',13,0x583f84,0xf68f89]
 ]],
 helmet:['Caschi',[
  ['Nessuno',1],['Corallo',2,0xe54739,0xff9661],['Menta',4,0x228882,0x8fe6bc],
  ['Avorio',6,0xe4cfa9,0xfff9df],['Carbonio',9,0x3e3959,0x8586a6],
  ['Oro',13,0xeb962d,0xffe569]
 ]],
 bike:['Bici',[
  ['Pellegrina',1],['Langhe',2],['Randagia',3],['Stambecco',4],
  ['Saetta',5],['Costa Azzurra',6],['Giramondo',7],['Officina',8],
  ['Campionessa',9],['Geppetto',10],['Meccanica razionale',11],
  ['Via ferrata',12],['Senza prenotazione',13],['Graziella',13]
 ]]
}
function cleanOutfit(value,level=outfits.length){
 // Fino alla v51 veniva salvato l'indice della maglia dell'intero completo.
 if(Number.isInteger(value))value={shirt:value,pants:value>0?1:0}
 const result={}
 for(const [key,[,options]] of Object.entries(wardrobeSlots)){
  const id=value?.[key]
  result[key]=Number.isInteger(id)&&id>=0&&options[id]?.[1]<=level?id:0
 }
 return result
}
function wornOutfit(profile){
 if(profile.devOutfit!=null)return cleanOutfit(profile.devOutfit)
 // Anche la bici già equipaggiata in un vecchio salvataggio rispetta il livello.
 return cleanOutfit(profile.outfit,Obiettivi.rank({profile}).level)
}
function unlockLabel(level){
 return Object.entries(wardrobeSlots).flatMap(([slot,[,items]])=>
  items.filter(([,required])=>required===level).map(([name])=>slot==='bike'?'Bici '+name:name)
 ).join(' · ')
}
function shadeColor(color,k){
 let v=0
 for(const n of [16,8,0])v=v*256+Math.min(255,Math.round(((color>>n)&255)*k))
 return v
}
// Manteniamo solo le combinazioni recenti, anche durante una prova completa.
const dressedSprites=new Map()
function recolor(source,key,paintPixels){
 if(!source.naturalWidth)return source
 if(dressedSprites.has(key))return dressedSprites.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=source.naturalWidth;canvas.height=source.naturalHeight
 const c=canvas.getContext('2d')
 c.drawImage(source,0,0)
 const img=c.getImageData(0,0,canvas.width,canvas.height),d=img.data
 function pos(x,y){return 4*(canvas.width*y+x)}
 function get(x,y){
  const i=pos(x,y)
  return d[i+3]?d[i]*65536+d[i+1]*256+d[i+2]:null
 }
 function put(x,y,color){
  const i=pos(x,y)
  d[i]=color>>16;d[i+1]=(color>>8)&255;d[i+2]=color&255;d[i+3]=color==null?0:255
 }
 function line(x,y,w,color){for(let j=0;j<w;j++)put(x+j,y,color)}
 paintPixels(get,put,line)
 c.putImageData(img,0,0)
 if(dressedSprites.size>=32)dressedSprites.delete(dressedSprites.keys().next().value)
 dressedSprites.set(key,canvas)
 return canvas
}
// Tutti i modelli condividono la linea di terra al pixel 59.
const bikeSheet=typeof Image==='function'?new Image():null
if(bikeSheet){
 bikeSheet.onload=()=>redraw()
 bikeSheet.src='Bici-14.png'
}
function drawBike(ctx,id,x,y){
 if(bikeSheet?.naturalWidth)ctx.drawImage(bikeSheet,0,id*62,96,62,x,y,96,62)
 else if(bike.naturalWidth)ctx.drawImage(bike,25,139,87,43,x+4,y+17,87,43)
}
function outfitSprite({shirt:id,pants,jacket,helmet}){
 const [,shirt,trim,long]=outfits[id]
 const [,,cloth,edge,full]=wardrobeSlots.pants[1][pants]
 const [,,coat,accent]=wardrobeSlots.jacket[1][jacket]
 const ink=0x271d34
 function motif(x,y){
  switch(id){
   case 1:return y===145||y===148
   case 2:return y>=143&&y<147
   case 3:return (x+y)%9<2
   case 4:return x>=32&&x<35||y===151
   case 5:return Math.abs(x-31)+Math.abs(y-146)<=3
   case 6:return y%4<2
   case 7:return x===30||x===32||y===150
   case 8:return y>=144+Math.abs(x-30)%6&&y<147+Math.abs(x-30)%6
   case 9:return y<141||y===142
   case 10:return x%7===y%6&&y%3===0||y===152
   case 11:return y>=145&&y<=148
  }
 }
 return recolor(riki,[id,pants,jacket,helmet].join(':'),(get,put,line)=>{
  // Ripristina la stoffa sotto la vecchia collana prima di applicare i motivi.
  for(let y=134;y<=144;y++)for(let x=26;x<=35;x++){
   if([0x603443,0x986342].includes(get(x,y)))put(x,y,0xfff2ce)
  }
  // La fascia centrale resta visibile sotto la giacca aperta.
  for(let y=134;y<=154;y++)for(let x=15;x<=53;x++){
   const p=get(x,y)
   if(p!==0xfff2ce&&p!==0xd9cfcd&&p!==0xfffff0)continue
   let base=motif(x,y)?trim:shirt
   if(id===12)base=[0x2879bd,0xe74035,0x342339,0xffc42c,0x34975e][y-144]||shirt
   put(x,y,shadeColor(base,p===0xd9cfcd?.94:p===0xfffff0?1.02:1))
   if(jacket&&(x<29||x>34)){
    const sleeve=x<24
    let color=sleeve&&jacket===3?accent:coat
    if(x===28||x===35||y===153||y===136||jacket===4&&y%4===0)color=accent
    if(y===154||x===27||x===36)color=shadeColor(coat,.6)
    if(sleeve&&y===141)color=accent
    put(x,y,color)
   }
  }
  if(jacket){
   line(23,135,5,accent);line(24,136,4,coat);line(25,137,3,accent)
   line(24,147,3,accent);line(25,148,2,shadeColor(coat,.55))
   for(let y=140;y<=152;y+=4)put(28,y,0xfff3ce)
  }
  for(let y=156;y<=166;y++)for(let x=19;x<=39;x++){
   const p=get(x,y)
   if(p===0x393459||p===0x565589)put(x,y,p===0x565589?edge:cloth)
   if(!full&&pants!==1&&y===164&&p===0x393459)put(x,y,edge)
  }
  if(full)for(const x of [19,30]){
   const shadow=shadeColor(cloth,.66)
   for(let y=164;y<=177;y++){
    const inset=y>=172?1:0
    line(x+inset,y,9-inset*2,ink)
    line(x+1+inset,y,7-inset*2,cloth)
    put(x+1+inset,y,shadow)
    if(y<=169)put(x+6,y,edge)
    if(y===170)line(x+2,y,3,shadow)
    if(y===171)line(x+4,y,2,edge)
    if(y===176)line(x+2,y,5,edge)
   }
   if(pants===2){line(x+1,165,5,shadow);line(x+1,166,5,edge);put(x+3,167,ink)}
  }
  // Mantieni la sagoma sottile senza ridimensionare i pixel del volto.
  for(let y=136;y<=177;y++){
   const upper=y<=161
   const row=[]
   for(let x=15;x<=44;x++){
    if(upper?(x===(y>=159?24:20)||x===26||x===36):(x===25||x===34))continue
    row.push(get(x,y))
   }
   const start=upper?17:16
   for(let x=15;x<=43;x++)put(x,y,row[x-start]??null)
  }
  // Manica in primo piano. Il bordo interno segue la curva della spalla.
  const covered=long||jacket
  const fabric=jacket?(jacket===3?accent:coat):shirt
  const cuff=jacket?(jacket===3?coat:accent):trim
  function sleeve(x,y){
   if(y>=155)return cuff
   if(jacket)return y===141?accent:fabric
   return motif(x,y)?trim:fabric
  }
  line(22,135,2,ink)
  line(21,136,2,ink)
  put(23,136,sleeve(23,136))
  put(17,144,null)
  put(18,144,ink)
  put(18,145,ink)
  // Sulla spalla continua il tessuto. Due toni intermedi raccordano
  // la cucitura al bordo scuro sotto l'ascella.
  function seamColor(x,y){
   if(y>=143)return ink
   const color=sleeve(x,y)
   return y<141?color:shadeColor(color,y===141?.86:.60)
  }
  line(24,136,2,sleeve(24,136))
  const seam=[26,26,26,26,26,25,25,24,24,23,23]
  seam.forEach((x,i)=>put(x,137+i,seamColor(x,137+i)))
  if(covered){
   for(let y=146;y<=156;y++){
    const left=y<=149?18:19,right=y<=149?23:24
    line(left+1,y,right-left-1,sleeve(left+1,y))
    put(left,y,ink);put(right,y,ink)
   }
   line(20,157,4,ink)
  }else{
   line(18,146,2,ink);line(20,147,2,ink);line(22,148,2,ink)
   put(19,147,0xffc17c);line(19,148,3,0xffc17c)
  }
  // Il braccio sinistro scende dietro il fianco. La mano resta libera
  // all'altezza della tasca anche con giacca e maniche lunghe.
  for(let y=137;y<=160;y++){
   const inner=y>=146&&y<=152?37:38
   const outer=y<143?[39,40,40,41,41,42][y-137]:y<156?42:y<159?41:y===159?40:39
   for(let x=inner+1;x<=53;x++)put(x,y,null)
   put(inner,y,seamColor(inner,y))
   if(y===160){put(39,y,ink);continue}
   const hem=covered?156:146
   for(let x=inner+1;x<outer;x++){
    let color
    if(y<hem)color=shadeColor(sleeve(x,y),.97)
    else if(y===hem)color=ink
    else color=x===inner+1?0xf5985e:0xffc17c
    put(x,y,color)
   }
   put(outer,y,ink)
  }
  // Cordino corto sul colletto e ciondolo appena sotto il collo.
  for(const [x,y] of [[27,134],[28,135],[29,136],[30,136],[31,137],[32,136],[33,135],[34,134]])put(x,y,0x603443)
  line(30,138,3,0x986342);put(31,138,0xffc257);put(31,139,0x986342)
  if(helmet){
   const [,,shell,light]=wardrobeSlots.helmet[1][helmet]
   const dark=shadeColor(shell,.62)
   // Calotta, prese d'aria, visiera e cinturino dietro l'orecchio.
   const rows=[[25,35],[22,38],[20,40],[19,41],[18,42],[17,42],[17,43],[17,43],[17,44],[18,43],[18,30],[19,28],[20,26]]
   rows.forEach(([a,b],i)=>{
    const y=108+i
    line(a,y,b-a+1,ink)
    if(!i)return
    line(a+1,y,b-a-1,i<=2?light:i>=9?dark:shell)
    if(i>=3&&i<=6)for(const x of [21,27,34]){
     line(x+Math.floor((6-i)/2),y,3,i===6?light:ink)
    }
   })
   line(22,109,3,ink);line(36,109,3,ink)
   line(20,110,2,ink);line(39,110,2,ink)
   line(30,117,15,ink);line(33,116,10,light)
   for(let i=0;i<8;i++)put(21+Math.floor(i*.38),120+i,ink)
   for(let i=0;i<5;i++)put(24+i,128+i,ink)
  }
 })
}
function toggleOutfits(){
 commit((_,s)=>{
  if(s.profile.devOutfit==null)s.profile.devOutfit=wornOutfit(s.profile)
  else delete s.profile.devOutfit
 },()=>{
  if(state.profile.devOutfit!=null)wardrobe()
  else {drawControls();redraw()}
 })
}
// Silhouette a un solo colore, ereditato dal pulsante.
const slotIcons={
 shirt:['0011001100','0111111110','1111111111','1111111111','1011111101','0011111100','0011111100','0011111100','0011111100'],
 pants:['0111111110','0111111110','0111111110','0111111110','0111001110','0111001110','0111001110','0111001110','0111001110'],
 jacket:['0011001100','0111111110','1111111111','1111111111','1011111101','1011111101','1011111101','1011111101','0011111100'],
 helmet:['0000000000','0001111000','0011111100','0101010110','1111111110','1111111111','0110000000','0010000000','0000000000'],
 bike:['0000000000','0000000110','0011000100','0001111100','0010100100','0111011110','1010100101','1001101001','0110000110']
}
function slotIcon(key){
 const paths=slotIcons[key].flatMap((row,y)=>[...row].map((n,x)=>n==='0'?'':'M'+x+' '+y+'h1v1h-1z')).join('')
 return '<svg aria-hidden="true" viewBox="0 0 10 9" width="30" height="27" shape-rendering="crispEdges"><path fill="currentColor" d="'+paths+'"/></svg>'
}
function noItemIcon(ctx){
 // Anello ocra a gradini con barra diagonale.
 for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
  const r=x*x+y*y
  if(r>166)continue
  const stripe=Math.abs(x-y)
  if(r<81&&stripe>3)continue
  ctx.fillStyle=r>148||r<100&&stripe>=3?'#875128':y<0?'#e4a332':'#cf8524'
  ctx.fillRect(24+x,17+y,1,1)
 }
}
function wardrobe(slot='shirt',scroll=0){
 begin(2,'diary wardrobe')
 const {level}=Obiettivi.rank(state),worn=wornOutfit(state.profile)
 const preview=state.profile.devOutfit!=null
 const [title,items]=wardrobeSlots[slot]
 const buttons=Object.entries(wardrobeSlots).map(([key,[label]])=>
  '<button class="goalFilter" data-slot="'+key+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(slot===key)+'">'+slotIcon(key)+'</button>').join('')
 const cards=items.map(([name,required,,,long],i)=>{
  const selected=worn[slot]===i,locked=!preview&&required>level
  const length=slot==='shirt'?(long?'Manica lunga':'Manica corta'):slot==='pants'?(long?'Lunghi':'Corti'):''
  return '<button class="card" data-outfit="'+i+'" aria-pressed="'+selected+'" '+(locked?'disabled':'')+'><canvas width="48" height="36"></canvas><b>'+name+'</b>'+
   (length?'<span>'+length+'</span>':'')+'<small>'+(selected?'In uso':locked?'Liv. '+required:i===0&&['jacket','helmet'].includes(slot)?'Togli':'Usa')+'</small></button>'
 }).join('')
 render(heading('Guardaroba')+
  '<div class="fitting"><canvas width="130" height="84" aria-label="Riki e la bici"></canvas>'+
  '<div class="slots">'+buttons+'</div><div class="row"><b>'+title+'</b><small>'+(preview?'Prova attiva':'Liv. '+level)+' · '+items[worn[slot]][0]+'</small></div></div>'+
  '<div class="clothes '+slot+'">'+cards+'</div>',()=>show(2))
 const container=page.querySelector('.fitting')
 const choices=page.querySelectorAll('[data-outfit]')
 const draw=()=>{
  if(!container.isConnected||!bike.naturalWidth||!riki.naturalWidth)return
  const c=container.querySelector('canvas').getContext('2d')
  c.clearRect(0,0,130,84)
  c.fillStyle='#ba7351'
  const mini=worn.bike===13
  const shadows=mini?[[6,23],[47,21],[93,21]]:[[6,23],[43,27],[94,27]]
  for(const [x,w] of shadows)c.fillRect(x,79,w,2)
  c.drawImage(outfitSprite(worn),14,105,41,79,1,1,41,79)
  drawBike(c,worn.bike,mini?32:34,20)
  choices.forEach((b,i)=>{
   const cv=b.querySelector('canvas')
   if(i===0&&(slot==='helmet'||slot==='jacket'))return noItemIcon(cv.getContext('2d'))
   if(slot==='bike'){
    cv.width=96;cv.height=62
    drawBike(cv.getContext('2d'),i,0,0)
    return
   }
   const look={...worn,[slot]:i}
   if(slot==='shirt')look.jacket=0
   const [x,y,w,h]=slot==='helmet'?[14,105,32,29]:slot==='pants'?[14,155,30,29]:[15,133,30,29]
   cv.getContext('2d').drawImage(outfitSprite(look),x,y,w,h,Math.floor((48-w)/2),3,w,h)
  })
 }
 draw()
 for(const source of [riki,bike,bikeSheet])if(!source.naturalWidth)source.addEventListener('load',draw,{once:true})
 for(const b of container.querySelectorAll('[data-slot]'))b.onclick=()=>wardrobe(b.dataset.slot)
 choices.forEach((b,i)=>b.onclick=()=>{
  if(worn[slot]===i)return
  const offset=page.scrollTop
  commit((_,s)=>{
   const field=s.profile.devOutfit!=null?'devOutfit':'outfit'
   if(field==='devOutfit'||items[i][1]<=Obiettivi.rank(s).level)
    s.profile[field]={...wornOutfit(s.profile),[slot]:i}
  },()=>{Suoni.fx(slot==='bike'?'ding':'cloth');wardrobe(slot,offset)})
 })
 page.scrollTop=scroll
}
