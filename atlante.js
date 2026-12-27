function mapSymbols(g,style,geo){
 const classic=style===0,rich=style===1,paper=style===2
 const {sin,cos,round,abs,floor}=Math
 const [deep,sea,shoal,surf,sand,meadow,grass,shade,forest,leaf,tip,ink,rock,cliff,snow,roof,wall,route]=[
 ['#2455b7','#3989de','#48cbe4','#dcfff2','#fadd7f','#c4e458','#93ce51','#68b954','#14554d','#279651','#81d54b','#312843','#786487','#c58b72','#fff3d3','#ee5035','#fff0ad','#ce3043'],
 ['#256595','#358faf','#58c5c6','#c1f3db','#ffd78a','#e8d678','#bdd65f','#82b756','#205956','#428b58','#9dcf5b','#3e3044','#696687','#b28b87','#fff0d5','#d75137','#ffe1a1','#b62c4c'],
 ['#79a8a4','#99c2b6','#b7d5bd','#f2e5b6','#d19b54','#f6dfa4','#f2d594','#dfba76','#71573b','#a89856','#ddd280','#603d32','#a46845','#ce985c','#fff0bf','#b13d29','#ffe3a3','#ac3422']
 ][style]
 function dot(x,y,c,w=1,h=1){g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
 function oval(x,y,w,h,c){for(let j=-h;j<=h;j++){let r=round(w*Math.sqrt(1-(j/(h+.2))**2));dot(x-r,y+j,c,2*r+1)}}
 function line(points,c,width=1,on=1,period=1){
  let k=0
  for(let i=2;i<points.length;i+=2){
   const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y,n=Math.max(abs(dx),abs(dy))
   for(let j=0;j<n;j++,k++)if(k%period<on)dot(x+j*dx/n-floor(width/2),y+j*dy/n-floor(width/2),c,width,width)
  }
 }
 function mountain(x,y,h){
  const w=round(h*.83)
  for(let j=0;j<=h;j++){
   let l=round(j*w/h)+((j%6===4&&!classic)?1:0),r=round(j*w/h*.9),k=round(j*.24+sin(j*.8))
   dot(x-l,y-h+j,paper?ink:rock,l+r+1)
   if(j>1)dot(x-l+1,y-h+j,paper?meadow:cliff,l+k)
   if(j>3)dot(x-l+2,y-h+j,paper?wall:'#efb382',Math.max(1,floor(j*.24)))
   if(j<h*.36+sin(j*3)&&j>0){dot(x-l+1,y-h+j,snow,l+r-1);dot(x+k,y-h+j,paper?sand:'#c7c7de',Math.max(1,r-k))}
   if(paper&&j%3===0)dot(x+k+1,y-h+j,grass,Math.max(1,r-k-1))
   if(rich&&j>h*.55)dot(x+k+2,y-h+j,'#565578',Math.max(1,floor(j/5)))
  }
  if(!paper){
   oval(x,y+1,w,2,shade);dot(x-w,y,forest,w*2)
   if(rich)for(let k=-w;k<w;k+=2){
    const j=round(2*sin(x+k*.7)+sin(k*1.6))
    dot(x+k,y-2+j,forest,2,3);dot(x+k,y-2+j,leaf,2,2)
    if(k%3===0)dot(x+k,y-3+j,tip,1,2)
   }
  }
 }
 function tree(x,y){
  dot(x,y-2,ink,1,3)
  if(classic){
   for(let j=0;j<3;j++){dot(x-j-1,y-7+j*2,forest,3+j*2,2);dot(x-j-1,y-7+j*2,leaf,j+2);dot(x-j-1,y-7+j*2,tip)}
   dot(x,y-8,forest)
  }else if(paper){
   line([x-2,y-2,x,y-9,x+2,y-2,x-2,y-2],forest)
   dot(x,y-6,leaf,1,4)
  }else{
   oval(x+1,y,4,1,'#36644966')
   oval(x+1,y-4,3,3,forest);oval(x,y-6,3,3,leaf)
   oval(x-1,y-7,2,2,tip);dot(x-2,y-8,'#deec87',2)
  }
 }
 function house(x,y,w,h,tower=false){
  dot(x,y-h,ink,w,h);dot(x+1,y-h+1,wall,w-2,h-2)
  dot(x+w-3,y-h+1,cliff,2,h-2)
  dot(x+2,y-4,ink,2,4)
  if(tower){
   for(let j=0;j<w;j+=3)dot(x+j,y-h-2,ink,2,3)
   dot(x+2,y-h+3,ink,2,2)
  }else{
   for(let j=0;j<4;j++){dot(x-1+j,y-h-j,ink,w+2-2*j);if(j<3)dot(x+j,y-h-j,roof,w-2*j)}
   dot(x+2,y-h-2,'#ffb155',2)
  }
 }
 function town(name,x,y){
  if(name==='Elba'){
   if(geo){house(x-2,y+1,6,5);return}
   oval(x-10,y,4,2,shade);house(x-9,y,6,5);house(x+3,y+1,6,6)
   return
  }
  if(geo&&name==='Pisa'){x+=2;y+=5}
  oval(x,y,10,3,paper?cliff:forest);oval(x,y-1,10,2,sand)
  if(name==='Firenze'){
   house(x-9,y,6,14);house(x+3,y,8,7)
   oval(x+2,y-9,6,8,ink);oval(x+2,y-9,5,7,roof)
   dot(x+1,y-16,wall,1,7);dot(x+2,y-20,ink,1,5);dot(x+1,y-19,ink,3)
   dot(x-4,y-10,ink,13,10);dot(x-3,y-9,wall,11,8)
   for(let i=0;i<3;i++){dot(x-2+4*i,y-6,ink,2,5);dot(x-2+4*i,y-8,roof,2)}
  }else if(name==='Pisa'){
   house(x-4,y,9,6)
   for(let j=0;j<17;j++){
    const u=x-9+round(j/6)
    dot(u,y-j,ink,8);dot(u+1,y-j,wall,6)
    if(j%3){dot(u+2,y-j,rock);dot(u+4,y-j,rock)}
    else dot(u,y-j,ink,8)
   }
  }else{
   house(x-8,y,7,6);house(x+2,y,7,7)
   house(x-3,y-1,6,name==='Siena'?15:11,true)
   if(name==='Lucca')dot(x-9,y-2,ink,19,2)
  }
 }
 function label(t,x,y,banner=false){
  const letters=[...t].map(ch=>testo[ch]||glifi[ch]||[0])
  const width=r=>32-Math.clz32(Math.max(...r))||3
  const w=letters.reduce((v,r)=>v+width(r)+1,-1)
  let a=round(x-w/2)
  if(banner&&!paper){
   dot(a-3,y-2,ink,w+6,12);dot(a-4,y-1,ink,w+8,10)
   dot(a-2,y-1,paper?snow:'#fff3c6',w+4,9);dot(a-3,y,paper?snow:'#fff3c6',w+6,7)
  }
  if(banner&&paper){
   dot(a-2,y-1,meadow,w+4,10)
   dot(a-2,y+9,rock,w+4)
  }
  for(const rows of letters){
   const n=width(rows)
   rows.forEach((v,j)=>{for(let k=0;k<n;k++)if(v&(1<<(n-1-k)))dot(a+k,y+j,banner?ink:surf)})
   a+=n+1
  }
 }
 function sail(x,y){
  dot(x-8,y+1,surf,17);dot(x-6,y-2,ink,13,2);dot(x-4,y,ink,9)
  dot(x,y-17,ink,1,16);dot(x+1,y-17,roof,4,2)
  for(let i=0;i<10;i++){
   const w=1+floor(i*.55)
   dot(x-w,y-13+i,snow,w);dot(x+1,y-13+i,paper?meadow:wall,w)
  }
 }
 return {deep,sea,shoal,surf,sand,meadow,grass,shade,forest,leaf,tip,ink,rock,cliff,snow,roof,wall,route,dot,oval,line,mountain,tree,house,town,label,sail}
}
// Griglia di 195 pixel, nord in alto. Profilo costiero e rilievi disegnati a mano.
// Proiezione locale semplificata, 81 px per grado di longitudine e 112 di latitudine.
function toscanaArt(canvas,style){
 const geo=style===3?geoToscana:null
 if(geo)style=1
 const W=195,H=292, g=canvas.getContext('2d')
 canvas.width=W;canvas.height=H
 const classic=style===0,rich=style===1,paper=style===2
 const {sin,cos,round,abs,floor}=Math
 let state=222
 const random=n=>{state=state*16807%2147483647;return floor(state/2147483647*n)}
 const pos=(lon,lat)=>[round((lon-9.79)*81),round((44.55-lat)*112)]
 const cities=[
  ['Lucca',...pos(10.502,43.843),0,-29],['Pisa',...pos(10.402,43.723),-19,14],
  ['Firenze',...pos(11.255,43.77),7,-40],['Siena',...pos(11.33,43.318),0,8],
  ['Arezzo',...pos(11.88,43.46),-5,8],['Grosseto',...pos(11.11,42.76),0,8],
  ['Elba',...pos(10.30,42.78),0,12]
 ]
 // Stessi simboli di B. Il riquadro geografico comprende l'intera regione.
 const project=([lon,lat])=>[round((lon-geo.west)*geo.sx),round((geo.north-lat)*geo.sy)]
 const cells=new Uint8Array(W*H)
 if(geo){
  if(geo.width!==W||geo.height!==H)throw Error('Dimensione griglia inattesa')
  geo.terrain.forEach((row,y)=>{
   for(let i=0;i<row.length;i+=2)cells.fill(row[i+1],y*W+row[i],y*W+(row[i+2]??W))
  })
  for(const city of cities){
   city.splice(1,2,...project(geo.cities[city[0]]))
   if(city[0]==='Arezzo')city[3]=5
   if(city[0]==='Pisa')city.splice(3,2,-25,17)
   if(city[0]==='Siena')city[3]=-3
  }
 }
 const {deep,sea,shoal,surf,sand,meadow,grass,shade,forest,leaf,tip,ink,rock,cliff,snow,roof,wall,route,dot,oval,line,mountain,tree,house,town,label,sail}=mapSymbols(g,style,geo)
 function region(points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath()
 }
 const coastline=[-1,-1,196,-1,196,293,145,293,143,278,149,270,144,262,138,260,134,249,129,244,125,236,118,233,116,237,111,238,108,233,110,229,115,230,110,223,105,219,100,208,92,203,87,198,79,197,77,192,74,191,73,186,68,181,62,179,57,180,56,184,52,182,51,172,54,164,50,151,47,146,46,139,41,131,39,119,38,116,39,111,42,106,38,97,39,91,36,82,32,77,29,71,20,65,13,60,8,56,5,52,0,50]
 const elba=[24,197,26,193,33,192,36,195,40,192,44,194,50,190,52,194,51,198,55,202,52,205,48,202,44,205,42,200,37,202,34,199,28,201]
 const islands=[coastline,elba,[1,168,4,166,6,169,4,175,2,173],[92,232,95,229,97,233,94,238,91,237],[42,243,44,239,46,242,44,246],[9,215,12,214,11,217],[13,125,15,124,16,127,13,127],[0,197,2,205,1,218,5,231,9,240,9,270,5,287,0,293]]
 if(!geo)for(const poly of islands){region(poly);g.fill()}
 const mask=g.getImageData(0,0,W,H).data
 const cell=(x,y)=>cells[Math.max(0,Math.min(W-1,x))+Math.max(0,Math.min(H-1,y))*W]
 const landAt=(x,y)=>geo?(cell(x,y)&7)>1:mask[(Math.max(0,Math.min(W-1,x))+Math.max(0,Math.min(H-1,y))*W)*4+3]>120
 const distance=new Float32Array(W*H).fill(99)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(landAt(x,y)!==landAt(x+dx,y+dy))distance[i]=0
 }
 for(const s of [1,-1])for(let n=0;n<W*H;n++){
  const i=s===1?n:W*H-1-n
  const prev=i-s*W
  distance[i]=Math.min(distance[i],(distance[prev]??99)+1,(i%W===(s===1?0:W-1)?99:distance[i-s])+1)
  if(!classic&&i%W>0&&i%W<W-1)distance[i]=Math.min(distance[i],(distance[prev-1]??99)+1.414,(distance[prev+1]??99)+1.414)
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let d=distance[y*W+x],land=landAt(x,y)
  const wave=sin(x*.14+y*.07)+cos(y*.31+x*.1)+sin(x*.057-y*.18)
  let c
  if(!land){
   const v=d+wave*1.6
   c=d===0?surf:v<5?shoal:v<(paper?11:20)?sea:deep
   if(geo&&(cell(x,y)&7)===1)c=d===0?shoal:sea
   if(paper)c=d===0?ink:floor(d)===2||floor(d)===5||floor(d)===9?surf:d<10?shoal:sea
  }else{
   const a=classic?floor(x/9)*9:x,b=classic?floor(y/8)*8:y
   const field=sin(a*.13+b*.26+sin(a*.17))+cos(b*.12-a*.16)+sin(b*.075+a*.075)
   c=field>1?meadow:field< -1.35?shade:grass
   if(geo){
    const type=cell(x,y)&7
    c=type===6?'#779868':type===5?'#7fb45c':type===4?'#a2c65a':type===3?(field>0?meadow:'#d3da6d'):field>1?meadow:grass
   }
   if(geo&&cell(x,y)<8)c=['#c5d699','#d9d993','#b0c888','#95b979','#8daa7b'][cell(x,y)-2]
   if(paper)c=field>1.8?meadow:grass
   if(d<2)c=d===0&&classic?ink:sand
   else if(rich&&d<4)c=meadow
  }
  dot(x,y,c)
 }
 for(let i=0;i<2000;i++){
  const x=random(W),y=random(H),d=distance[y*W+x]
  if(landAt(x,y)){
   if(paper)dot(x,y,random(2)?'#a85c2824':'#fff6bb70',random(3)+1)
   else if(d>2&&i%3===0){dot(x,y,'#4c862655',2);dot(x+1,y-1,'#fffa8a99')}
  }else if(d>4&&i%5===0){
   dot(x,y,paper?'#47818655':'#bcfbed66',random(4)+1)
   if(i%4===0)dot(x+2,y+1,surf,2)
  }
 }
 if(rich){
  for(let i=0;i<(geo?geo.farms.length:48);i++){
   const [x,y]=geo?geo.farms[i]:[random(W),75+random(173)]
   if(!landAt(x,y)||distance[y*W+x]<12)continue
   for(let k=0;k<6;k++)line([x-7+k*2,y+2,x-3+k*2,y-2],i%2?'#b18c4066':'#fff19888')
  }
 }
 // Arno, Serchio, Ombrone, Tevere e lago Trasimeno.
 const rivers=[[39,96,50,94,59,97,71,97,78,93,89,90,94,92,99,87,108,87,119,87,130,86,140,93,148,104,161,111,166,109,162,94,157,86,159,78],[38,88,48,83,56,79,54,69,46,62,41,53,35,47],[96,206,107,200,108,194,123,185,123,177,128,169,136,165,134,154,141,148],[191,92,188,109,197,123]]
 if(!geo)for(const points of rivers){line(points,paper?cliff:meadow,3);line(points,paper?'#568a86':sea,2);line(points,shoal)}
 if(!geo){oval(188,160,6,5,sea);oval(186,159,4,4,shoal)}
 const paths=[[119,87,111,103,112,118,125,138,121,154,112,168,108,183,107,200],[125,138,146,137,156,129,178,122],[49,93,62,115,75,124,95,120,112,118],[119,87,135,88,145,103,178,122],[107,200,90,194,73,172,66,156,47,127,49,93]]
 for(const path of geo?geo.roads:paths){
  if(!paper)line(path,geo?'#99592750':'#a37b4566',3)
  line(path,paper?rock:geo?'#ffedacdd':'#ffedac',1,paper?2:1,paper?4:1)
 }
 const ridge=[[2,29],[21,25],[40,31],[60,36],[80,40],[99,44],[121,46],[144,53],[166,61],[185,66],[193,81]]
 if(geo){
  for(const [x,y,z] of geo.peaks){
   const h=Math.min(round(z/80),floor(distance[y*W+x]*1.12))
   if(h>=8)mountain(x,y,h)
  }
 }else if(classic){
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
   const x=i*14+(j%2)*7,y=7+floor(i*.38)*9+j*10
   if(x<192&&landAt(x,y))mountain(x,y,10)
  }
 }else{
  for(const [x,y] of ridge){mountain(x-10,y-9,15+random(11));mountain(x+4,y-8,20+random(10))}
  for(const [x,y] of ridge)mountain(x,y,16+random(10))
 }
 if(!geo)for(const [x,y,h] of [[22,52,14],[32,58,18],[42,62,11],[149,75,12],[176,86,16],[190,92,15],[143,186,13],[156,192,17],[165,201,10]])mountain(x,y,classic?11:h)
 const groves=[[6,43,9],[41,41,11],[69,53,15],[89,65,11],[127,61,11],[151,82,9],[179,103,12],[84,118,9],[65,135,8],[91,150,13],[155,150,9],[77,170,11],[172,179,10],[142,207,9],[120,222,10],[161,232,14],[173,261,19],[178,284,22],[36,198,2]]
 // Proteggi le silhouette delle montagne e i nomi delle città.
 function crowded(x,y){
  return cities.some(([,a,b,u,v])=>(abs(x-a)<13&&y>b-19&&y<b+9)||
   (abs(x-a-u)<21&&abs(y-b-v-6)<10))||
   geo.peaks.some(([a,b,z])=>abs(x-a)<z/110&&y>b-z/80&&y<b+5)
 }
 if(geo){
  for(const [x,y] of geo.woods){
   for(const [dx,dy] of [[0,-3],[-4,1],[4,2],[0,5]]){
    const a=x+dx,b=y+dy
    if(a<0||a>=W||b<0||b>=H||distance[b*W+a]<4||crowded(a,b))continue
    if((cell(a,b)&7)===5&&(cell(a,b)>=8||dx===0))tree(a,b)
   }
  }
 }else for(const [x,y,n] of groves){
  const count=paper?Math.ceil(n*.55):n
  for(let i=0;i<count;i++){
   const a=x+(i%5-2)*6+(classic?0:random(8)-4)
   const b=y+floor(i/5)*5+(classic?0:random(7)-3+abs(i%5-2)*2)
   if((a>46&&a<68&&b>52&&b<80)||(a>106&&a<132&&b>49&&b<87))continue
   if(!classic&&i%5===4&&random(2))continue
   if(landAt(a,b)&&distance[b*W+a]>2){
    if(rich&&i%4===0)oval(a,b,6,3,shade)
    tree(a,b)
   }
  }
 }
 function hill(x,y){
  for(let j=0;j<6;j++){
   const w=round(Math.sqrt(j)*5)
   dot(x-w,y-5+j,paper?cliff:shade,w*2+1)
   if(j)dot(x-w+1,y-5+j,paper?grass:meadow,w+round(w*.6))
  }
  for(const i of [-5,1,4]){dot(x+i,y-8,forest,1,6);dot(x+i-1,y-7,paper?leaf:forest,3,4);dot(x+i-1,y-7,leaf,1,3)}
 }
 if(geo){
  for(const [x,y] of geo.hills)if(!crowded(x,y)&&!geo.villages.some(([a,b])=>abs(x-a)<8&&abs(y-b)<6))hill(x,y)
  // Mantieni visibili i fiumi anche tra i simboli dei boschi.
  for(const path of geo.rivers){
   line(path,'#216879',2)
   line(path,'#70d6e0')
  }
  // Confine amministrativo, limitato alla terraferma.
  const boundary=[]
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(cell(x,y)<8||distance[y*W+x]<2)continue
   if([cell(x-1,y),cell(x+1,y),cell(x,y-1),cell(x,y+1)].some(v=>v<8)){
    boundary.push([x,y])
   }
  }
  for(const [x,y] of boundary)dot(x-1,y-1,'#82514eaa',3,3)
  for(const [x,y] of boundary)dot(x,y,'#fff4bf')
 }else for(const [x,y] of [[79,110],[99,130],[145,119],[111,164],[144,164],[90,184],[133,218],[180,224],[169,246],[66,153]])hill(x,y)
 // Tappa illustrativa, svincolata dal diario.
 const road=[58,79,67,81,73,81,77,85,81,87,91,87,95,84,105,82,112,84,119,87]
 if(geo){
  for(let i=0;i<road.length;i+=2){
   const [x,y]=project([9.79+road[i]/81,44.55-road[i+1]/112])
   road[i]=x;road[i+1]=y
  }
 }
 line(road,paper?wall:'#fff7c0',paper?3:5)
 line(road,route,paper?2:3,paper?3:1,paper?5:1)
 if(!paper)line(road,'#ffb048',1,3,6)
 if(geo){
  for(const [x,y] of geo.villages){
   if(cities.some(([,a,b,u,v])=>(abs(x-a)<14&&abs(y-b)<18)||(abs(x-a-u)<22&&abs(y-b-v-6)<10)))continue
   if(landAt(x,y))house(x-3,y-(distance[y*W+x]<3?3:1),6,5)
  }
 }else for(const [x,y] of [[74,99],[105,115],[152,137],[134,174],[60,165],[86,69],[157,213],[69,123],[143,245]])house(x,y,6,5)
 for(const [name,x,y] of cities){
  if(paper&&name!=='Elba'){
   const symbol=document.createElement('canvas')
   symbol.width=26;symbol.height=26
   const grab=symbol.getContext('2d')
   const saved=g.getImageData(x-13,y-22,26,26)
   g.clearRect(x-13,y-22,26,26)
   town(name,x,y)
   grab.drawImage(canvas,x-13,y-22,26,26,0,0,26,26)
   g.putImageData(saved,x-13,y-22)
   g.imageSmoothingEnabled=false
   g.drawImage(symbol,x-16+(name==='Pisa'?-4:0),y-27+(name==='Pisa'?5:0),32,32)
  }else town(name,x,y+(name==='Pisa'?4:0))
 }
 for(const [name,x,y,u,v] of cities)label(name,x+u,y+v,true)
 // Veliero, gabbiani e rosa dei venti.
 sail(geo?14:22,geo?151:146);sail(geo?63:67,geo?235:211)
 for(const [x,y] of [[11,109],[19,106],[20,179],[60,230],[75,201]])line([x-3,y,x-1,y,x,y+2,x+1,y,x+4,y],paper?ink:surf)
 label('TIRRENO',geo?84:72,262,paper)
 const cx=geo?27:25,cy=254
 for(let a=0;a<6.29;a+=.04)dot(cx+10*cos(a),cy+10*sin(a),ink)
 for(let i=0;i<4;i++){
  const u=[0,1,0,-1][i],v=[-1,0,1,0][i]
  for(let j=0;j<15;j++)for(let k=-3;k<=3;k++)if(abs(k)*4+j<15)
   dot(cx+u*j+v*k,cy+v*j-u*k,abs(k)*4+j>=12?ink:k<0?wall:i===0?roof:rock)
 }
 oval(cx,cy,2,2,ink);dot(cx,cy,snow)
 label('N',cx,cy-24)
 if(paper){
  for(let i=0;i<1400;i++)dot(random(W),random(H),'#86451813',random(3)+1)
  for(const k of [0,3]){
   dot(k,k,ink,W-2*k);dot(k,H-1-k,ink,W-2*k);dot(k,k,ink,1,H-2*k);dot(W-1-k,k,ink,1,H-2*k)

  }
 }
 if(paper)for(const x of [6,W-7])for(const y of [6,H-7]){
  oval(x,y,4,4,ink);oval(x,y,3,3,sand);dot(x-1,y-1,snow,3,3)
 }
 const waves=[]
 for(let i=0;i<58;i++){
  const x=random(W),y=random(H)
  if(geo&&((x<45&&y>109&&y<155)||(x>47&&y>211)))continue
  if(!landAt(x,y)&&distance[y*W+x]>6&&x<90&&y<222&&!(x<45&&y>95&&y<116)&&!(x<60&&y>184)&&!(x>74&&y>203)&&!(x<34&&y>125&&y<151)&&!(x>52&&y>190))waves.push([x,y])
 }
 return {waves,surf}
}

const atlasNames=['JRPG classico','Avventura moderna','Mappa illustrata']
const compareMaps=[1,3]
let atlasVariant=1
function openAtlas(index){
 const overlay=document.querySelector('#atlas')
 if(overlay.hidden){
  overlay.hidden=false
  overlay.showModal()
  overlay.oncancel=e=>{e.preventDefault();closeAtlas()}
  sceneOn(false)
  overlay.innerHTML='<header><h1>Toscana</h1><button aria-label="Chiudi mappa" class="level">×</button></header>'+
   '<div class="paper"><canvas aria-label="Toscana, itinerario di esempio da Lucca a Firenze"></canvas></div>'+
   '<div class="caption" aria-live="polite"></div><div class="versions"></div>'
  overlay.querySelector('header button').onclick=closeAtlas
  compareMaps.forEach(i=>{
   const name=i===1?'Concept B':'Dati reali'
   const b=document.createElement('button')
   b.className='level';b.setAttribute('aria-label',name)
   b.innerHTML=pixelText(name)
   b.onclick=()=>openAtlas(i)
   overlay.querySelector('.versions').append(b)
  })
  overlay.querySelector('header button').blur()
 }
 atlasVariant=index
 const canvas=overlay.querySelector('canvas'),g=canvas.getContext('2d')
 const {waves,surf}=toscanaArt(canvas,index)
 overlay.querySelector('.caption').innerHTML=pixelText(index===3?'Toscana geografica':atlasNames[index])
 overlay.querySelectorAll('.versions button').forEach((b,i)=>b.setAttribute('aria-pressed',String(compareMaps[i]===index)))
 clearInterval(overlay.ripple)
 if((index===1||index===3)&&moving){
  const clean=g.getImageData(0,0,canvas.width,canvas.height)
  let frame=0
  overlay.ripple=setInterval(()=>{
   if(document.hidden)return
   g.putImageData(clean,0,0);g.fillStyle=surf
   waves.forEach(([x,y],i)=>{const a=(frame+i*7)%24;if(a<6)g.fillRect(x+Math.floor(a/2),y,1+Math.min(a,6-a),1)})
   frame++
  },200)
 }

}
function closeAtlas(){
 const overlay=document.querySelector('#atlas')
 clearInterval(overlay.ripple)
 overlay.close();overlay.hidden=true
 resumePreview()
 dev.querySelectorAll('.versions .atlasChoice')[Math.max(0,compareMaps.indexOf(atlasVariant))]?.focus()
}
