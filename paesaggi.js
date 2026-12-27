const landscapes=['Colline','Alpi','Costa mediterranea','Pianura','Lago','Borgo medievale','Provenza','Bosco']

// Le scene occupano solo il piano dietro Riki. La luce viene applicata dalla Home.
function drawLandscape(id,{box,oval,S,H,t,far,mid,field,light,ink,green,lime,snow,blueIce,illuminate,lightWindows,celestialX,celestialY}){
 const winter=S===3, sin=Math.sin, round=Math.round
 const bark='#59373b',wood='#995441',tile='#d2663d',cream='#ffdf98',wall='#cc865c'
 const grass=winter?light:field, honey=winter?snow:'#ffce62'
 function line(c,x,y,u,v){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,1,1,c)
 }
 function ridge(c,points){
  for(let i=2;i<points.length;i+=2){
   const x=points[i-2],y=points[i-1],u=points[i],v=points[i+1]
   for(let j=x;j<=u;j++){
    const top=round(y+(v-y)*(j-x)/(u-x))
    box(j,top,1,Math.max(0,172-top),c)
   }
  }
 }
 const hillHeight=(x,y,a,phase=0)=>round(y+a*sin(x/19+phase)+2*sin(x/8))
 function hill(y,a,c,phase=0){
  for(let x=0;x<130;x++){
   const h=hillHeight(x,y,a,phase)
   box(x,h,1,172-h,c)
  }
 }
 const lamps=[]
 function finishWindows(){
  lightWindows(lamps)
  lamps.length=0
 }
 function windowAt(x,y){
  box(x,y,2,3,bark)
  const early=H===0&&(
   (id===3&&((x===81&&y===130)||(x===99&&y===126)))||
   (id===5&&[[50,125],[73,111],[110,115],[106,126]].some(([u,v])=>x===u&&y===v))
  )
  if(H>=3||early)lamps.push([x,y])
 }
 function cottage(x,y,w,h){
  box(x,y,w,h,cream);box(x,y,round(w*.3),h,wall)
  box(x+w-4,y-6,2,5,wood)
  for(let j=0;j<4;j++)box(x+j-2,y-j-1,w+4-j*2,1,j===0?bark:winter?snow:tile)
  const side=round(w*.3)
  if(id===4){
   const center=x+side+Math.floor((w-side)/2)
   windowAt(x+Math.floor((side-2)/2),y+3)
   windowAt(center-5,y+3);windowAt(center+4,y+3)
   box(center-2,y+h-6,5,6,bark)
   box(center-1,y+h-5,3,5,wood)
   box(center+1,y+h-3,1,1,honey)
   finishWindows()
   return
  }
  const centered=id===5||id===6
  if(centered)windowAt(x+Math.floor((side-2)/2),y+(id===6?1:2))
  const firstWindow=centered?side+2:(h<10?6:4)
  for(let i=firstWindow;i<w-1;i+=5)windowAt(x+i,y+2)
  box(x+2,y+h-5,3,5,wood)
  finishWindows()
 }
 function pine(x,y,h){
  const sway=wind(t,x)
  const axis=v=>x+round(sway*(y-v)/h)
  for(let v=y-h+5;v<y;v++)box(axis(v)-1,v,2,1,bark)
  for(let j=0;j<4;j++){
   const size=round(h*(.16+.025*j))
   for(let k=0;k<=size;k++){
    const r=round(k*.64),v=round(y-h+j*h*.19)+k,u=axis(v)
    box(u-r,v,r*2+1,1,ink)
    box(u-r,v,r+1,1,k<size-1?green:ink)
    if(k<size*.58)box(u-r,v,winter?2*r+1:1,1,winter?snow:lime)
   }
  }
 }
 function crown(x,y,r){
  const u=x+round(wind(t,x))
  for(const [a,b] of [[-.55,0],[.55,.1],[0,-.55],[0,.28]]){
   const i=u+round(r*a),j=y+round(r*b)
   oval(i,j,r,r,ink);oval(i-1,j-2,r-1,r-2,green)
   oval(i-2,j-4,r-2,Math.max(1,r-4),lime)
   if(r>6)for(let k=0;k<r;k++){
    const dx=round(.67*r*sin(k*7.7+i)),dy=round(.54*r*sin(k*4.3+j))
    box(i+dx,j+dy,3,1,dy<0?light:green)
    box(i+dx+1,j+dy-1,2,1,dy<0?light:green)
   }
   if(winter)oval(i-1,j-r+1,r-2,2,snow)
   if(S===0)for(let k=0;k<4;k++)box(i-3+k*2,j-3+round(sin(k+i)*2),1,1,'#ffd6bc')
  }
 }
 function oak(x,y,r){
  box(x-1,y-r*3,3,r*3,bark);box(x-1,y-r*3,1,r*3,wood)
  line(bark,x,y-r,x-r,y-r*2);line(bark,x,y-r,x+r,y-r*2)
  crown(x,y-2*r,r)
 }
 function water(y,ocean,mountains){
  const skyline=mountains?.skyline
  // Il bordo inferiore della sagoma specchiata segue le increspature.
  const shore=[],reflection=[],foothills=[]
  if(!ocean)for(let x=0;x<130;x++){
   const bank=round(y+2*((x-73)/46)**2)
   shore.push(bank)
   const hillTop=hillHeight(x,124,4)
   foothills.push(bank+round(Math.max(0,bank-hillTop)*.32))
   reflection.push(Math.max(foothills[x],bank+round(Math.max(0,bank-skyline[x])*.38)))
  }
  function sourceX(x,row){
   const drift=round(sin(row*2.7+t*.8)+.6*sin(row*.7-t))
   return Math.min(129,Math.max(0,x+drift))
  }
  const sea=[
   ['#f794af','#cd83a6','#a38cb4'],
   ['#3286bb','#3daece','#65d4d0'],
   ['#3286bb','#3daece','#65d4d0'],
   ['#ff9149','#b45988','#6a478b'],
   ['#345890','#265188','#25477a']
  ]
  const tone=ocean?sea[H]:['#397d9b','#539fae','#80c1bd']
  for(let j=ocean?y:y-4;j<171;j++){
   const color=tone[Math.max(0,Math.min(2,Math.floor((j-y)/13)))]
   let tint=null
   if(!ocean&&H===0)tint='#ff90b138'
   if(!ocean&&H===3){
    const k=Math.max(0,Math.min(1,(j-y)/27))
    tint=`rgba(${round(255-122*k)},${round(151-65*k)},${round(72+137*k)},.24)`
   }
   if(ocean)box(0,j,130,1,color)
   else for(let x=0;x<130;x++){
    if(j<shore[x])continue
    box(x,j,1,1,color)
    const u=sourceX(x,j)
    if(j<foothills[u])box(x,j,1,1,mid+'91')
    else if(j<reflection[u]){
     const snowEdge=reflection[u]-round(mountains.cover[u]*.38)
     box(x,j,1,1,j>=snowEdge?'#e4f5ff83':mountains.sunlit[u]?'#899ac480':'#29395b76')
    }
    if(tint)box(x,j,1,1,tint)
    if(j===shore[x])box(x,j,1,1,'#213d526e')
   }
   for(let i=0;i<3;i++){
    const x=(j*31+i*47+round(sin(t*.9+i+j)*3))%130
    if(ocean||j>=y+4)box(x,j,2+j%5,1,i===0?'#ffffff72':'#22507738')
   }
  }
  // La porzione di sole sopra il crinale determina posizione e intensità.
  let center=celestialX,visibility=1
  if(skyline&&H!==4){
   let total=0,visible=0,sum=0
   for(let dx=-11;dx<=11;dx++)for(let dy=-11;dy<=11;dy++){
    if(dx*dx+dy*dy>11.4**2)continue
    total++
    const column=celestialX+dx
    if(celestialY+dy<skyline[column]){
     visible++
     sum+=column
    }
   }
   if(!visible)return
   center=round(sum/visible)
   visibility=visible/total
  }
  const [halo,ripple,glint,width]=[
   ['#ffb27b55','#ffbd8b','#ffe8ba',.8],
   ['#fff8bc54','#b3f1e7','#ffffe0',.95],
   ['#effff96b','#b2f6ff','#ffffff',1.15],
   ['#ffad5366','#ffbe56','#fff1a8',1],
   ['#b3c9fa48','#a9c5e8','#fff8d8',1]
  ][H]
  const opacity=ocean?1:.9*visibility
  const tint=c=>ocean?c:c.slice(0,7)+round(parseInt(c.slice(7)||'ff',16)*opacity).toString(16).padStart(2,'0')
  const [base,wave,shine]=[halo,ripple,glint].map(tint)
  function streak(x,row,length,color){
   if(ocean)return box(x,row,length,1,color)
   for(let i=x;i<x+length;i++){
    if(row>=shore[i]&&row>=reflection[sourceX(i,row)])box(i,row,1,1,color)
   }
  }
  illuminate(()=>{
   for(let j=0;j<(ocean?39:34);j++){
    const x=center+round((ocean?2:1)*sin(j*4+t*1.6)+sin(j+t))
    const r=round((4+j*.14+2*sin(j*2.7+t))*width*(ocean?1:.72))
    streak(x-r,y+j,r*2,base)
    if(j%3!==1){
     const n=round(2+r*(.4+.3*sin(t+j)))
     streak(x-n,y+j,2*n,wave)
     streak(x-2,y+j,round((3+j%3)*width),shine)
    }
   }
  })
 }
 // Ogni colonna di neve parte dalla stessa quota del profilo roccioso.
 function peaks(y){
  const skyline=Array(130).fill(Infinity),snowDepth=[],litFace=[]
  function summit(x,top,left,right,depth){
   const foot=y+46
   for(let i=Math.max(0,x-left);i<=Math.min(129,x+right);i++){
    const dx=i-x
    const slope=dx<0?left:right
    const z=round(top+Math.abs(dx)*(foot-top)/slope)
    if(z>=skyline[i])continue
    skyline[i]=z
    const sunlit=dx<=0
    const rock=sunlit?'#8597af':'#5f7193'
    box(i,z,1,foot-z+1,rock)
    const facet=round(Math.abs(dx)*.8)
    if(facet)box(i,z,1,facet,sunlit?'#a1afc0':'#7184a1')
    const limit=top+depth+[3,0,1,14][S]+round(2*sin(dx*.55)+1.4*sin(dx*.93)+dx*.09)
    const cover=Math.min(foot,limit)-z+1
    snowDepth[i]=Math.max(0,cover)
    litFace[i]=sunlit
    if(cover<=0)continue
    box(i,z,1,cover,sunlit?snow:blueIce)
    if(dx>0&&cover>3)box(i,z,1,Math.min(cover,round(dx*.48)),"#e1eff5")
    if(dx<0&&cover>3)box(i,z+cover-2,1,2,blueIce)
   }
  }
  summit(15,y,46,49,6)
  summit(55,y-7,50,45,8)
  summit(129,y-9,43,47,7)
  summit(90,y-20,48,42,11)
  return {skyline,cover:snowDepth,sunlit:litFace}
 }
 function fence(x,y){
  for(let j=0;j<2;j++){
   box(x,y+j*5,36,3,bark);box(x,y+j*5,36,1,winter?snow:wall)
  }
  for(let k=0;k<=3;k++){box(x+k*12,y-3,3,17,bark);box(x+k*12,y-3,1,16,wood)}
 }
 if(id===1){
  peaks(103)
  hill(126,9,mid);hill(139,5,grass,2)
  for(let x=0;x<130;x+=5)pine(x,138+round(sin(x)*3),10+x%11)
  cottage(71,133,22,14)
  box(70,139,24,3,wood)
  for(let i=71;i<95;i+=3)box(i,138,1,4,bark)
  hill(151,6,grass)
  // I tronchi cadono tra i pali e si fermano prima del sentiero.
  pine(110,151,42);pine(122,151,58);pine(5,165,55);pine(14,150,31)
  fence(91,153)
 }else if(id===2){
  water(125,true)
  ridge('#608ba0',[0,106,14,113,18,125,27,129,38,136])
  ridge('#ab7152',[0,115,10,120,18,138,33,144,39,166])

  for(let i=92;i<130;i++){
   const level=round(135-16*Math.min(1,Math.max(0,(i-107)/10))+sin(i*.7)*1.5)
   const depth=round(11+(i-92)*.55+sin(i)*3)
   box(i,level,1,depth,i%7<3?wall:cream)
   box(i,level-4,1,6,green);box(i,level-4,1,2,lime)
   box(i,level+depth,1,2,snow)
  }
  for(let j=0;j<4;j++)oval(117+j*4,144+j*4,6,7,ink)
  // Faro a fasce rosse e vela latina
  for(let j=0;j<24;j++){
   const r=j<12?3:4
   box(105-r,108+j,2*r+1,1,Math.floor(j/6)%2?'#da5542':snow)
   box(105+r-1,108+j,2,1,'#683b513f')
  }
  box(99,107,13,2,bark);box(102,102,7,5,bark);box(103,103,5,4,honey)
  for(let j=0;j<4;j++)box(101+j,101-j,9-2*j,1,tile)
  // Finestra incassata nella fascia bianca della torre.
  box(104,121,3,4,bark);box(105,122,1,2,'#83adc1')
  if(H===1||H===2){
   box(103,103,5,4,'#6495ac');box(104,103,1,3,'#cef4ef')
   box(105,103,1,4,bark)
  }else illuminate(()=>{
   const night=H===4
   oval(105,105,night?13:7,night?13:7,night?'#ffbe4538':'#ffb74a20')
   oval(105,105,night?8:4,night?8:4,night?'#ffdb686b':'#ffd26742')
   box(103,103,5,4,H===0?'#ffe59c':'#fff9c6')
  })
  const v=142+round(sin(t*1.6))
  box(67,v,15,2,bark);box(69,v+2,11,1,wood);box(75,v-16,1,16,bark)
  for(let j=1;j<15;j++){
   const w=Math.ceil(j/2)
   box(75-w,v-16+j,w,1,snow);if(j>4)box(76,v-16+j,w-2,1,cream)
  }
  hill(162,4,field)
  box(7,119,3,47,bark);line(bark,8,145,20,126)
  oval(11,119,18,7,ink);oval(10,116,16,6,green);oval(4,113,9,3,lime)
  oval(124,154,12,9,green)
 }else if(id===3){
  hill(122,3,far);hill(130,2,mid)
  for(let x=1;x<130;x+=4)oval(x,129,3,4+x%5,green)
  box(0,133,130,39,grass)
  for(let x=-100;x<250;x+=20)line(winter?blueIce:'#cb913e',78+(x-78)*.1,135,x,169)
  cottage(85,124,23,10);cottage(75,128,15,7)
  // Canale d'irrigazione
  for(let y=0;y<27;y++){
   const x=round(58-y*2.7)
   box(x,136+y,3+y,1,'#548daa');box(x,136+y,1+y,1,'#88c9c4')
  }
  for(const x of [3,14,47,62,121]){box(x,111,2,29,bark);oval(x,115,4,16,ink);oval(x-1,111,3,13,lime)}
  if(!winter)for(let x=78;x<130;x+=6){
   const y=145+round(sin(x)*4)
   box(x,y,1,18,green);oval(x,y,3,3,honey);oval(x,y,1,1,bark)
  }
  hill(160,2,grass)
  fence(-7,151)
 }else if(id===4){
  const mountains=peaks(116)
  hill(124,4,mid)
  water(130,false,mountains)
  // Sponda destra sotto gli abeti.
  function bank(x,top,bottom){
   box(x,top,1,bottom-top+1,green)
   box(x,top,1,Math.min(2,bottom-top+1),winter?snow:lime)
   box(x,bottom,1,1,ink)
   box(x,bottom+1,1,1,'#c7e7d77a')
  }
  for(let x=106;x<130;x++){
   const p=(x-106)/23
   const arc=Math.sqrt(1-(1-p)**2)
   bank(x,round(140-11*arc-2*p),round(141+8*arc+16*p**3))
  }
  pine(121,142,36);pine(127,142,46)
  // Pontile con pali e rimessa sull'acqua
  for(const x of [70,84,98,112]){box(x,146,2,13,bark);box(x,159,2,4,'#17385755')}
  box(67,149,63,3,wood);box(67,149,63,1,cream)
  cottage(95,137,19,12)
  box(79,142,1,7,bark);box(80,142,5,3,'#ed523d')
  hill(164,2,grass);oak(5,166,11)
 }else if(id===5){
  hill(124,6,far);hill(139,7,mid)
  for(const x of [0,18,42,60,98,116])cottage(x,120+x%13,20,34)
  function tower(x,y,w){
   box(x,y,w,170-y,'#e1a56d');box(x+w-5,y,5,170-y,wood)
   for(let k=0;k<w;k+=5){
    box(x+k,y-4,3,5,wall)
    if(winter)box(x+k,y-5,3,1,snow)
   }
   if(winter)for(let k=3;k<w-2;k+=5)box(x+k,y-1,2,1,blueIce)
   box(x-1,y+2,w+2,2,bark)
   // Sopra la prima fila della torre sinistra c’è il quadrante.
   for(let j=y+(x===69?20:9);j+3<=132;j+=11){windowAt(x+4,j);windowAt(x+8,j)}
   finishWindows()
  }
  tower(69,91,17);tower(102,106,17)
  oval(77,102,5,5,bark);oval(77,102,4,4,cream)
  line(bark,77,102,77,99);line(bark,77,102,79,103)
  box(0,137,130,35,wall)
  for(let j=0;j<5;j++)for(let x=j%2*4;x<130;x+=9)box(x,140+5*j,7,1,'#aa6549')
  box(0,135,130,3,wood)
  for(let x=0;x<130;x+=7)box(x,132,4,4,wall)
  // L'arco inquadra il basamento in ombra della torre dell'orologio.
  const gate=77
  oval(gate,151,9,9,cream);box(gate-9,151,19,19,cream)
  oval(gate,151,7,7,bark);box(gate-7,151,15,19,bark)
  oval(gate,153,5,6,'#a9664a');box(gate-5,153,11,17,'#a9664a')
  box(gate+4,151,2,18,'#874737')
  for(let j=0;j<3;j++)box(gate-4+j%2*4,153+j*4,3,1,wall)
  box(gate-5,164,11,5,'#c48557')
  if(winter)box(0,135,130,2,snow)
  oak(8,166,14);oak(122,166,11)
 }else if(id===6){
  hill(113,6,far);hill(125,6,mid,2);hill(139,4,field)
  cottage(47,129,19,10)
  for(let x=0;x<130;x+=10)oval(x,142,7,5,green)
  // Mulino in pietra
  for(let j=0;j<26;j++){
   const w=7+Math.floor(j/9)
   box(91-w,114+j,2*w+1,1,cream);box(91+w-4,114+j,5,1,wall)
  }
  for(let j=0;j<11;j++)box(80+j,113-j,23-2*j,1,j===0?bark:tile)
  windowAt(91,126);finishWindows();box(87,133,4,7,wood)
  for(let j=0;j<4;j++){
   const a=.43+j*Math.PI/2,dx=sin(a),dy=Math.cos(a)
   for(let k=0;k<24;k++)for(let b=0;b<=(k>7?4:0);b++)
    box(91+k*dx+b*dy,115+k*dy-b*dx,1,1,b===0||b===4?bark:b===1?wall:snow)
  }
  oval(91,115,2,2,bark)
  box(0,144,130,28,winter?light:green)
  for(let j=0;j<26;j++)for(let i=-6;i<=6;i++){
   const x=round(75+i*(6+j*.77)),w=1+Math.floor(j/4)
   const colors=[['#755798','#c78ed2'],['#60418d','#b37ee9'],['#946045','#e6a152'],[blueIce,snow]][S]
   box(x-w,144+j,2*w+1,1,colors[0]);box(x-w,144+j,w+1,1,colors[1])
   if((j+i)%3===0)box(x,144+j,2,1,light)
  }
  oak(7,156,14);oak(125,147,8)
 }else{
  hill(105,10,far);hill(129,6,field)
  for(let i=0;i<18;i++){
   const x=i*9%131,y=82+i%4*10
   box(x,y,3,72,mid);oval(x,y,13,18,mid)
  }
  hill(147,7,green)
  for(const [x,y,r] of [[16,156,23],[52,141,18],[101,144,20],[122,168,26],[4,172,26]]){
   const top=y-r*3
   box(x-2,top,5,168-top,bark);box(x-1,top,2,168-top,wood)
   for(let j=0;j<3;j++)line(wood,x,155,x+8*j-8,161)
   line(wood,x,y-r,x-12,y-r-15);line(wood,x,y-r,x+13,y-r-18)
   crown(x,y-2*r-10,r-3)
  }
  for(let i=0;i<17;i++){
   const x=i*8,y=161+round(sin(i)*3)
   oval(x,y,7,8,ink);oval(x-1,y-3,6,5,green);oval(x-2,y-5,4,2,winter?snow:lime)
  }
  box(83,126,3,40,bark)
  for(let j=0;j<2;j++){
   const y=130+j*9,x=76-j*7
   box(x,y,18,7,wood);box(x,y,18,1,cream)
   for(let k=0;k<4;k++)box(j?x-k:x+17,y+k,k+1,7-2*k,wood)
   line(cream,x+4,y+3,x+12,y+3)
  }
  for(const x of [55,64,108,116]){
   const y=160+round(sin(x)*2)
   box(x,y,2,6,cream);oval(x,y,4,2,winter?snow:'#dc4937');box(x-2,y-1,1,1,snow)
  }
 }
}
