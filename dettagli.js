// Centri geografici dei motivi illustrati, non punti di navigazione.
// Le varianti piccole condividono l'ancora di quelle grandi.
const Dettagli=(()=>{
 const sites=[]
 function add(r,type,...pairs){
  for(let i=0;i<pairs.length;i+=2)sites.push({r,type,lon:pairs[i],lat:pairs[i+1]})
 }
 add(19,'etna',14.994,37.751)
 add(306,'vulcano',-19.67,63.98,-16.86,65.07) // Hekla e Askja
 add(306,'geyser',-20.3,64.365,-16.81,65.63)
 add(28,'faro',-4.6,48.55,-4.485,48.02,-4.705,48.36,-4.57,48.58,-4.71,48.05,-3.47,48.81,-3.065,47.605,-2.31,48.68)
 add(28,'gabbiani',-4.97,48.33,-4.47,47.87,-3.76,49,-2.66,47.34)
 add(118,'mulino',4.89,52.74,4.925,52.48,5.08,52.695)
 add(121,'mulino',4.81,51.88,4.71,52.13) // Polder a est di Kinderdijk e di Leida
 add(16,'trulli',17.24,40.78,17.475,40.655,17.065,40.915)
 add(9,'casale',11.61,43.135,11.38,43.47,10.81,43.31)
 add(159,'castello',-4.85,57.11,-5.565,57.215,-4.385,57.265,-3.74,56.615,-4.775,56.31,-3.12,57.46)
 add(205,'grecia',25.39,36.4,25.47,37.08,25.37,37.45,27.98,36.225,24.94,37.05)
 add(204,'grecia',26.29,39.16,25.985,38.445)
 add(206,'grecia',24.415,35.225,25.56,35.205)
 add(1,'viti',7.93,44.5,8.15,44.46,7.94,44.61,8.17,44.6,8.07,44.54,8.24,44.69,7.94,44.61,8.17,44.6,8.33,44.77,8.02,44.48,8.41,44.92,8.15,44.84,8.52,44.71,7.91,44.68)
 add(23,'viti',4.47,46.84,4.65,46.66,4.63,46.85,4.84,47.14,4.8,46.94,4.74,46.78,4.71,46.44,4.75,46.33,4.56,47.04,3.8,47.81,3.64,47.75,4.99,47.22)
 add(32,'lavanda',6.05,43.86,5.93,43.89,6.12,43.95,6.21,43.85,5.87,43.8,5.42,44.1,5.31,43.97,5.56,44.02,5.74,44.08,5.01,44.28)
 add(9,'grano',11.68,43.02,11.43,43.13,11.54,43.21,11.78,43.14,11.14,43.36,10.85,43.24,11.21,43.01,11.03,42.84)
 add(118,'tulipani',4.78,52.86,4.86,52.81,4.83,52.68,4.94,52.69,4.96,52.85,4.74,52.75,5.04,52.77)
 add(19,'agrumi',15.11,37.57,14.82,37.59,14.87,37.41,14.74,37.48,14.92,37.32,14.63,37.39,15.03,37.24,14.25,37.14)
 add(16,'ulivi',17.56,40.75,17.64,40.65,17.08,40.74,16.79,40.98,17.32,40.62,18.19,40.12,17.98,40.24,16.31,41.2,17.91,40.5)
 add(139,'ulivi',-3.68,37.88,-3.86,37.72,-3.43,37.93,-3.22,38.09,-4.21,37.78,-4.42,37.55,-4.11,37.42,-3.71,38.16,-5.24,37.46,-5.04,37.32)
 add(139,'andalusia',-3.98,37.57,-5.39,36.76,-5.195,36.86,-4.77,36.88,-3.36,36.92,-4.17,37.46)
 add(1,'riso',8.39,45.26,8.57,45.32,8.28,45.38,8.48,45.46,8.18,45.28)
 add(3,'riso',8.72,45.18,8.85,45.29,8.96,45.12,9.19,45.09)
 add(1,'cascina',8.345,45.435)
 add(3,'cascina',8.87,45.21,9.66,45.335,10.33,45.105)
 add(5,'cascina',11.57,45.23,11.44,45.17,12.08,45.11)
 add(8,'cascina',11.835,44.825,10.51,44.89,11.19,44.79)
 add(159,'erica',-4.39,57.02,-4.71,57.14,-4.94,57.43,-4.95,56.9,-4.28,56.67,-3.38,57.03,-4.48,57.89,-4.23,58.25,-3.61,55.55)
 add(159,'pecore',-4.78,57.2,-4.21,57.1,-3.15,56.97,-3.87,56.56,-4.66,56.68,-3.34,55.49,-4.9,58.14)
 add(267,'stuga',9.18,60.29)
 add(267,'abeti',8.85,60.43,9.5,60.2,9.75,60.57)
 add(268,'stuga',8,58.65)
 add(268,'abeti',7.67,58.79,8.32,58.56,8.57,58.93)
 add(269,'stuga',6.57,60.49,7.18,61.66)
 add(269,'abeti',6.24,60.63,6.89,60.4,7.14,60.77,6.85,61.8,7.5,61.57,7.75,61.94)
 add(270,'stuga',10.47,61.61)
 add(270,'abeti',10.14,61.75,10.79,61.52,11.04,61.89)
 add(271,'stuga',12,63.85)
 add(271,'abeti',11.67,63.99,12.32,63.76,12.57,64.13)
 add(272,'stuga',18.8,68.83)
 add(272,'abeti',18.47,68.97,19.12,68.74,19.37,69.11)
 add(273,'stuga',17.785,59.625)
 add(273,'abeti',17.4,59.82,18.05,59.59,18.3,59.96)
 add(274,'stuga',15.45,58.945)
 add(274,'abeti',15.12,59.03,15.77,58.8,16.02,59.17)
 add(275,'stuga',14.91,57.14)
 add(275,'abeti',14.58,57.28,15.23,57.05,15.48,57.42)
 add(276,'stuga',13.55,56.21)
 add(276,'abeti',13.22,56.35,13.87,56.12,14.12,56.49)
 add(277,'stuga',12.67,58.08)
 add(277,'abeti',12.34,58.22,12.99,57.99,13.24,58.36)
 add(278,'stuga',14.43,60.83)
 add(278,'abeti',14.1,60.97,14.75,60.74,15,61.11)
 add(279,'stuga',14.4,63.56)
 add(279,'abeti',14.07,63.7,14.72,63.47,14.97,63.84)
 add(280,'stuga',19.65,65.48)
 add(280,'abeti',19.32,65.62,19.97,65.39,20.22,65.76)
 add(281,'stuga',24.16,60.455)
 add(281,'abeti',23.83,60.54,24.48,60.31,24.73,60.68)
 add(282,'stuga',26.22,61.215)
 add(282,'abeti',25.89,61.3,26.54,61.07,26.79,61.44)
 add(283,'stuga',23.41,62.67)
 add(283,'abeti',23.08,62.81,23.73,62.58,23.98,62.95)
 add(284,'stuga',26.12,66.97)
 add(284,'abeti',25.79,67.11,26.44,66.88,26.69,67.25)
 add(269,'cascata',7.31,60.57,7.25,60.375,7.09,62.155,6.63,61.34,6.48,59.85)
 add(272,'cascata',15.74,68.2,18.54,69.125)
 add(279,'cascata',12.46,63.39)
 const colors={k:'#412e44',w:'#fff4cb',s:'#c59069',r:'#d45138',o:'#ff9842',b:'#3365a0',l:'#a6c970',g:'#26593e',m:'#678c42',h:'#d9e68c',d:'#685774',p:'#aea0ae',u:'#85d6dc',v:'#9161ab',a:'#fffefe'}
 const ink=colors.k
 const patterns={
  trulli:'...w.....w/...k..w..k/..kpk.k.kpk/.kpddkpkpddk/kdddkpddkdddk/.kwkpdddkws k/.kwkkkkkkwsk/.kwkwwsskksk/...kwkksk',
  ulivi:'.glhg../gllmgg/gmlgmg/.gggg/..sk./..k../.mmm',
  agrumi:'.ggg./glmlg/gogog/gmlgg/.ggg/..k',
  casale:'..k.....kkk/.gkg...krook/.gmg..krrrrok/.gmg.kwwwwssk/.gmg.kwkwkssk/.gmg.kwwwkssk/..k..kkkkkkkk',
  cascina:'......kk/...kkkrkk/..kroorrkk/.krrrrrrrkk/kwwwwwwsssk/kwkkwkksssk/kwkkwkksssk',
  stuga:'....kw/..kkk/..krkk/.koorkk/krrrrrkk/.krwwrk/.krkkrk/.krkkrk/wwwwwwww',
  andalusia:'.........k/..kkk..kkk/.krrrkkrrrk/kwwwskwwwwsk/kwkwskwkwksk/kwwkwwwwkk sk',
  grecia:'...b/..bub...bb/.bbbb..buub/.aawwkbbbbbb/.abawkawwwb/.aaawkaabaw/.abawkaabaw',
  castello:'k.k.k....k.k.k/kkkkk....kkkkk/.wpd......wpd/.wkd.kkk..wkd/.wpdkrorkkwpd/.wpdwwwwsdwpd/.wkdwkkwsdwkd/.wpdwkkwsdwpd/gggggggggggggg',
  pecore:'.wwww/wwwwwkk/wppwwk/.k..k',
  abeti:'...g/..gm../..glg/.gmgg/..glg/.glggg/gmgggg/...k',
  faro:'...k/..krk/.kkkkk/.kowok/kkkkkkk/.kwwsk/.krrrk/.kwwsk/krrrrrk/kwwkwsk/kkkkkkk',
  cascata:'...dddddk/..dpuawdk/.ddpuawdk/.pdbuawdk/dpdbuuwdd/dpdbuwudd/dddwuawud/..uuwwuuu/...bbuub',
  erica:'..v..l.v./mvplvmpvm/gmgmmggmm'
 }
 const fields={lavanda:['#817544','#70457e','#a861ce','#f7baff'],viti:['#d39b61','#38523c','#759033','#bdd04b'],grano:['#c48f45','#e4ab4e','#f6cd61','#fff1a0'],tulipani:['#9c843b','#af394a','#ff7054','#ffd29b'],riso:['#8c9a45','#51978b','#8bcf9b','#cef5c6']}
 const timing={mulino:260,vulcano:680,etna:580,gabbiani:450,geyser:260,cascata:310}
 function draw(g,type,x,y,small,f){
  const p=(a,b,c,w=1,h=1)=>{g.fillStyle=colors[c]||c;g.fillRect(x+Math.round(a),y+Math.round(b),w,h)}
  function icon(t,a=0,b=0){
   const rows=patterns[t].split('/'),left=a-Math.floor(Math.max(...rows.map(s=>s.length))/2)
   rows.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(colors[s[i]])p(left+i,b+j-Math.floor(rows.length/2),s[i])})
  }
  if(fields[type]){
   const [earth,dark,light,hi]=fields[type],h=small?5:9,w=small?9:16
   for(let j=0;j<h;j++){
    const a=-Math.floor(w/2)+Math.floor((h/2-j)*.55),b=j-Math.floor(h/2)
    p(a,b+1,earth,w)
    for(let i=0;i<w;i++){
     const n=(i+Math.floor(j/3))%4
     const c=type==='tulipani'&&i>w/2?'#ffd356':light
     p(a+i,b,n===0?earth:n===1?dark:n===2&&(i+j)%3===0?hi:c)
     if(type==='viti'&&n===2&&(i+j*3)%7===2)p(a+i,b,'#783569')
    }
   }
  }else if(type==='etna'){
   const h=small?7:15
   for(let i=0;i<h;i++){
    const r=2+Math.floor(i*.9),a=i-Math.floor(h/2)+3
    p(-r,a,'#473953',2*r+1);p(-r+1,a,'#866173',r)
    p(-r+1,a,'#ca8965',1+Math.floor(i/4))
    if(i>2){p(-Math.floor(i*.42),a,'#654453',2);p(Math.floor(i*.54),a,'#624e67',1+i%3)}
    if(i>h-3)p(-r,a,'#456444',r*2+1)
    if(i===h-2)for(let j=-r+1;j<r;j+=3)p(j,a-1+(j%2),'m',2,2)
    if(i<3)p(-i,a,i?'r':'o',2)
   }
   const top=3-Math.floor(h/2)
   p(-3,top,'k',7);p(-2,top,'r',5);p(-1,top,'o',2)
   for(let i=0;i<3;i++){
    const t=(i*4+f)%12,a=Math.floor(t*t/20),b=top-2-Math.floor(t*(small ? .43 : .83))
    p(a-1,b,'#9b8490',3);p(a-1,b-1,'#e1c4ad',3);p(a,b-2,'w',2)
   }
  }else if(type==='vulcano'){
   // Roccia basaltica, lingue di neve e un bagliore nella caldera.
   const h=small?5:10,top=small?-2:-4
   for(let j=0;j<h;j++){
    const r=2+Math.floor(j*1.25),b=top+j
    p(-r,b,'#39354e',2*r+1)
    p(1-r,b,'#756680',r)
    if(j>1){
     p(1-r,b,'#aca1ae',Math.ceil(j/3))
     p(Math.floor(j*.65),b,'#565575',Math.ceil(j/4))
    }
    if(j>0&&j<=h/2){
     p(1-r,b,'#fff5df',Math.max(1,4-j))
     p(r-2,b,'#bcd4ee',2)
    }
   }
   p(-2,top,'k',5)
   p(-1,top,f%4===0?'o':'r',3)
   p(0,top+1,'o')
   for(let i=0;i<2;i++){
    const t=(f+4*i)%8,b=top-2-Math.floor(t*(small ? .45 : .85)),a=Math.floor(t*t/12)
    p(a-1,b,'#908093',3);p(a,b-1,'#eee0d5',2)
   }
  }else if(type==='mulino'){
   for(let j=0;j<10;j++){const w=1+Math.floor(j/3);p(-w,j-2,'k',2*w+1);p(1-w,j-2,j<3?'r':'w',w*2-1)}
   p(-1,5,'k',2,3)
   for(let i=0;i<4;i++){
    const angle=Math.PI*(i/2+.24+f/16),u=Math.cos(angle),v=Math.sin(angle)
    for(let j=1;j<=7;j++){p(j*u,j*v,'k',2,2);if(j>2)p(j*u-v,j*v+u,'w',2,1)}
   }
   p(0,0,'s',2,2)
  }else if(type==='geyser'){
   p(-6,4,'d',13,2);p(-4,4,'u',9);p(-2,3,'w',5)
   p(-4,5,'b',8);p(-2,4,'a',5)
   const h=[1,3,7,10,8,4,2][f%32]||0
   for(let j=0;j<h;j++){p(-1,3-j,'u',3);p(0,3-j,'a')}
   if(h>4){p(-3,3-h,'w',6);p(-4,5-h,'w');p(4,6-h,'a')}
  }else if(type==='gabbiani'){
   for(let i=0;i<2;i++){const a=i*8-4,b=i*3-1,t=[-1,0,1,0][(f+i)%4];p(a,b,'k');p(a-2,b+t,'w',2);p(a+1,b+t,'w',2)}
  }else if(type==='casale'){
   icon(type,3,1)
   for(let i=0;i<3;i++){const a=-10+i*3;p(a,3-i,'k',1,3);p(a-1,-2-i,'g',2,6);p(a,-5-i,'g',1,6);p(a-1,-1-i,'m',1,3)}
  }else if(['ulivi','agrumi','abeti','pecore','erica'].includes(type)&&!small){
   icon(type,-4,1);icon(type,4,-2)
  }else{
   icon(type)
   if(type==='cascata')p(0,f%6-3,'a',1,2)
  }
 }
 // Riserva l'unione degli ingombri di tutti i fotogrammi, anche a moto ridotto.
 const sizes=new Map()
 function bounds(type,small){
  const key=type+small
  if(!sizes.has(key)){
   let w=0,h=0
   const measure={fillRect(x,y,a,b){w=Math.max(w,-x,x+a-1);h=Math.max(h,-y,y+b-1)}}
   for(let f=0;f<(timing[type]?32:1);f++)draw(measure,type,0,0,small,f)
   sizes.set(key,[w,h])
  }
  return sizes.get(key)
 }
 function plan({g,W,H,id,nation,k,screen,cells,px32,boxes,markers,layers}){
  if((k<.21&&id!==306)||!g.getImageData||layers.terrainOnly)return {items:[]}
  const candidates=[]
  const isolated=new Set(['faro','cascata','castello','andalusia','geyser','casale','grecia','cascina','trulli','mulino','stuga'])
  for(const s of sites){
   if(id?s.r!==id:countryOf(s.r)!==nation)continue
   if(k<.64&&!['etna','vulcano','geyser','viti','lavanda','castello','cascata','faro','stuga','grecia'].includes(s.type))continue
   const [x,y]=screen([s.lon,s.lat])
   if(x>0&&x<W&&y>0&&y<H)candidates.push([s,x,y])
  }
  if(!candidates.length)return {items:[]}
  const mask=new Uint32Array(g.getImageData(0,0,W,H).data.buffer)
  let tracks,overlay
  if(layers.paths&&layers.position){
   overlay=document.createElement('canvas');overlay.width=W;overlay.height=H
   const ctx=overlay.getContext('2d')
   layers.paths(ctx,screen)
   tracks=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer)
  }
  const busy=boxes.slice(),result=[]
  for(const [a,b,x,y] of markers)busy.push([(a+x)/2,(b+y)/2,Math.abs(a-x)/2+3,Math.abs(b-y)/2+3])
  if(layers.position)busy.push([...screen(layers.position.coords),7,7])
  for(const [s,x,y] of candidates){
   const {type,r}=s,water=type==='gabbiani',coastal=type==='faro'||type==='grecia'
   if(x<1||x>=W-1||y<1||y>=H-1||!water&&(cells[y*W+x]>>3)!==r)continue
   if(type==='grecia'&&cells[(y+2)*W+x]>>3!==r)continue
   if(type==='faro'){
    let near=false
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(x+j>=0&&x+j<W&&cells[(y+i)*W+x+j]===0)near=true
    if(!near)continue
   }
   if(isolated.has(type)&&result.some(p=>p.type===type&&Math.hypot(x-p.x,y-p.y)<46))continue
   for(const small of k<1.17?[true]:[false,true]){
    const [w,h]=bounds(type,small)
    if(x<=w||x+w>=W-1||y<=h||y+h>=H-1)continue
    if(busy.some(([a,b,c,d])=>Math.abs(a-x)<=w+c+1&&Math.abs(b-y)<=h+d+1))continue
    let blocked=false
    for(let j=y-h-1;j<=y+h+1&&!blocked;j++)for(let i=x-w-1;i<=x+w+1;i++){
     const n=j*W+i,v=cells[n]
     const land=(v>>3)===r&&(v&7)!==1
     const fits=water?!v:land||(coastal&&!v)
     if(!fits||mask[n]!==px32[n]||tracks?.[n]){
      blocked=true;break
     }
    }
    if(blocked)continue
    busy.push([x,y,w+2,h+2])
    result.push({x,y,w,h,type,small,site:s})
    break
   }
  }
  return {items:result,overlay}
 }
 function paint(g,items){
  const animated=[]
  for(const {x,y,w,h,type,small} of items){
   if(timing[type]){
    const bg=g.getImageData(x-w,y-h,w*2+1,h*2+1)
    let last=0
    animated.push(ms=>{
     const f=Math.floor(ms/timing[type])
     if(f===last)return
     last=f
     g.putImageData(bg,x-w,y-h)
     draw(g,type,x,y,small,f)
    })
   }
   draw(g,type,x,y,small,0)
  }
  return animated.length?ms=>animated.forEach(fn=>fn(ms)):null
 }
 return {sites,plan,paint}
})()
