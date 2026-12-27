// Catalogo popolato dai pacchetti binari caricati su richiesta (Italia inclusa nel core).
const centriItalia=[]

// Coordinate locali in pixel, con l'origine al piede del monumento.
function monumento(city){
 if(city.sprite)return city.sprite
 const [name,,,place,tone,shape]=city
 const canvas=document.createElement('canvas')
 canvas.width=21;canvas.height=22
 const g=canvas.getContext('2d')
 const [light,shadow]={w:['#fff4d7','#c8aaa0'],s:['#ded0b8','#918094'],o:['#ffd991','#ca8055'],r:['#ea8953','#aa4741']}[tone]
 const ink='#39293e',gold='#ffbc45',red='#c84137',white='#fff7da',blue='#397f80'
 const p=(x,y,w=1,h=1,c=ink)=>{g.fillStyle=c;g.fillRect(10+x,21-y-h,w,h)}
 function block(x,y,r,h){
  p(x-r,y,2*r+1,h)
  p(x-r+1,y+1,2*r-1,h-2,light)
  p(x+r-2,y+1,2,h-2,shadow)
  p(x-r+1,y+h-2,2*r-1,1,white)
 }
 function roof(x,y,r,h,c=red){
  for(let i=0;i<h;i++){
   const a=Math.round(r*(1-i/h))
   p(x-a,y+i,2*a+1)
   if(a)p(x-a+1,y+i,2*a-1,1,c)
   if(a>1)p(x-a+1,y+i,1,1,gold)
  }
  p(x,y+h)
 }
 function arcade(x,y,r){
  for(let j=x-r;j<=x+r;j+=3){p(j,y,2,2);p(j,y+2)}
 }
 const dome=['Venezia','Padova','Como','Vicenza','Brescia'].includes(name)?blue:red
 for(const part of shape.split(' ')){
  const [x,h]=part.slice(1).split(':').map(Number)
  switch(part[0]){
   case 'x': // Tour Eiffel
    for(let i=0;i<18;i++){
     const a=Math.round(6*(1-i/18)**2)
     for(const side of [-1,1]){
      p(side*a-1,i,3);p(side*a,i,1,1,i%3?shadow:gold)
     }
    }
    for(const [y,r] of [[4,5],[9,3],[16,1]]){
     p(-r-1,y,2*r+3,2);p(-r,y+1,2*r+1,1,gold)
    }
    p(0,18,1,2);p(0,20,1,1,red)
    break
   case 'p': // palazzo
    block(x,0,7,h);p(x-7,h-1,15,1,red);arcade(x,1,5)
    if(h>=7)for(let j=-5;j<=5;j+=2)p(x+j,5)
    break
   case 'q':case 't':case 's':{
    const spire=part[0]==='s',clock=part[0]==='t',a=spire?h-5:h
    block(x,0,2,a);p(x,a-4,1,2)
    if(spire)roof(x,a-1,2,5,tone==='s'?blue:red)
    else if(clock){
     p(x-3,a-1,7);p(x-1,a-5,3,3,white);p(x,a-4);roof(x,a,3,2)
    }else for(let j=-2;j<=2;j+=2)p(x+j,a)
    if(a>8)p(x,3,1,2)
    break
   }
   case 'f': // facciata con rosone
    block(x,0,5,h-3);roof(x,h-4,5,4,light)
    p(x-1,0,3,4);p(x-1,h-6,3,3);p(x,h-5,1,1,gold)
    for(const j of [-3,3])p(x+j,2,1,3)
    break
   case 'c':
    block(x,0,6,h-3);p(x-1,0,3,4)
    for(const j of [-5,5]){
     block(x+j,0,2,h)
     for(let i=-2;i<=2;i+=2)p(x+j+i,h)
     p(x+j,h-4,1,2)
    }
    break
   case 'b':
    block(x,0,4,h-1);roof(x,h-2,4,2)
    for(let i=2;i<h-2;i+=3){p(x-3,i,7,1,shadow);p(x-2,i+1);p(x+2,i+1)}
    break
   case 'd':
    block(x,0,4,h-5)
    for(let i=0;i<6;i++){
     const a=[5,5,4,4,3,1][i]
     p(x-a,h-6+i,2*a+1);p(x-a+1,h-6+i,2*a-1,1,dome);p(x-1,h-6+i,1,1,gold)
    }
    p(x,h,1,2);p(x-1,h+1,3);break
   case 'm':
    block(0,0,6,6);arcade(0,1,4)
    roof(0,5,6,6,'#69607c');block(0,10,2,4)
    p(0,14,1,6);p(-1,15,3);p(0,19,1,1,gold);break
   case 'i':
    for(let i=0;i<5;i++){
     const u=Math.round(i*.75)-2
     block(u,3*i,4,4);for(let j=-2;j<=2;j+=2)p(u+j,3*i+1,1,2)
    }
    block(1,15,3,3);break
   case 'l':
    block(x,0,3,8);block(x,7,2,h-9);p(x-3,7,7);p(x-3,h-3,7)
    p(x-1,h-2,3,2,gold);roof(x,h,2,1);break
   case 'v':
    for(const j of [-3,0,3]){p(j,h-3,1,3);p(j-2,h-1,5,3,'#174c40');p(j-1,h,3,3,'#419154');p(j-1,h+1,2,1,'#b4d954')}
    break
   case 'e':
    for(let i=0;i<h;i++){
     const r=i===0||i===h-1?6:8
     const end=h>9&&i>7?2:r
     p(-r,i,r+end+1);p(-r+1,i,r+end-1,1,i%4?light:shadow)
     if(i%4&&i<h-1)for(let j=-6;j<end-1;j+=3)p(j,i,i%4===3?1:2)
    }
    break
   case 'a':
    block(x,0,5,h);p(x-6,h-3,13);p(x-2,0,5,h-6);p(x-1,h-6,3)
    for(const j of [-4,4])p(x+j,1,1,h-5,white)
    break
   case 'g':
    roof(x,h-4,7,4,light)
    for(let j=-6;j<=6;j+=3){p(x+j-1,0,3,h-4);p(x+j,1,1,h-5,light)}
    p(x-8,0,17);break
   case 'h':
    p(-9,0,19,1,blue);block(x,1,8,h-1)
    if(name==='Catanzaro'){p(-6,1,13,3);p(-4,4,9,2)}
    else for(const j of [-5,0,5]){p(j-1,1,3,h-4);p(j,h-3)}
    if(name==='Pavia')p(-8,h,17,2,red)
    break
   case 'j':
    p(-9,1,19,2);p(0,2,2,h-2)
    for(let j=-8;j<=8;j++)p(j,h-2-Math.abs(j),1,2,white)
    p(-9,0,19,1,blue);break
   case 'n':
    block(x,0,3,4);p(x-1,3,3,h-3);p(x,3,1,h-4,light)
    if(name==='Terni')p(x,h,1,2)
    else p(x-2,h-1,5)
    break
   case 'u':
    block(x,0,4,4);roof(x,3,3,h-7,shadow);p(x-1,h-3,3,3);p(x-1,h-2,2,2,light)
    if(name==='Maratea'){p(-8,h-5,17,2);p(-7,h-4,15,1,white)}
    else p(-3,h-7,6,2)
    break
   case 'z':
    block(x,0,5,4);p(-5,5,10,5);p(-6,4,2,5);p(-4,3,2,4);p(2,3,2,4)
    p(-4,8,7,1,shadow);p(-1,10,3,5);p(0,11,1,5,white);break
   case 'k': // mulino a vento
    block(x,0,4,Math.max(6,h-8));block(x,Math.max(5,h-9),3,5);roof(x,h-5,3,3)
    for(let i=-5;i<=5;i++){
     p(x+i,h-5+i,1,1,ink);p(x+i,h-5-i,1,1,ink)
     if(Math.abs(i)>1){p(x+i+(i>0?-1:1),h-5+i,1,1,gold);p(x+i+(i>0?-1:1),h-5-i,1,1,gold)}
    }
    break
  }
 }
 city.sprite=canvas
 return canvas
}
