// Landside circulation and the airport parkway. All deck samples are also
// used by the camera and suspension. Heights are absolute, including ramps.
function makeApproach({hit,treeAt,carAt,structure,disc,sign}){
 const {P,U,H,Z}=Transit
 const white=0xfffbee,tar=0xb0b0b3,yellow=0xf2b644,slate=0x343e4d,silver=0xafb7be
 const near=(a,b,r)=>abs(x-a)<r&&abs(z-b)<r
 const paint=256
 let placards
 function init(){
  const panels=[
   ['Pacifica Intl','ALL TERMINALS   ↑','PCA'],['Flight School','↑   THEN LEFT','P'],
   ['Departures','T1  T2  T3  T4  T5','01'],['Arrivals','TAXIS & RENTALS','02'],
   ['Cape Loop','↑    COAST ROAD','16'],['Aurelia Intl','ALL TERMINALS   ↑','AUR'],
   ['Flight School','↑   THEN RIGHT','P'],['Hudson Heights','↑    WASHINGTON ST','03'],
   ['Flight Academy','GROUND SCHOOL   /   AIR OPS','✈'],['Private Aviation','CHARTER   /   LOUNGE','01'],
   ['Terminal 1','DOMESTIC   •   CHECK-IN','1'],['Terminal 2','DOMESTIC   •   ARRIVALS','2'],
   ['Terminal 3','INTERNATIONAL','3'],['Terminal 4','INTERNATIONAL','4'],
   ['Terminal 5','VIP   /   CHARTERS','5'],['Parking','SHORT STAY  /  GARAGE','P']]
  placards=texture(9,(b,n)=>{
   panels.forEach(([title,note,id],i)=>{
    const u=i%2*256,v=floor(i/2)*64,green=i===4||i===7
    b.fillStyle=green?'#075545':i===8?'#213751':'#122b42';b.fillRect(u,v,256,64)
    b.strokeStyle=green?'#ecf6df':'#9ab2c3';b.lineWidth=1.5;b.strokeRect(u+3,v+3,250,58)
    b.fillStyle=i===3||i===15?'#52d6ca':'#ffbc48';b.fillRect(u+8,v+8,43,48)
    b.textAlign='center';b.fillStyle='#142e42';b.font='bold 22px Arial';b.fillText(id,u+29,v+40,38)
    b.fillStyle='#fff';b.font='bold 23px Arial';b.textAlign='left';b.fillText(title,u+59,v+30,188)
    b.fillStyle='#dbe9f4';b.font='bold 13px Arial';b.fillText(note,u+60,v+50,184)
   })
  })
 }
 // dir is the travel heading of the approaching driver, in quarter turns.
 function panel(u,h,v,w,d,id,dir=0){
  const a=sin(dir*PI*.5),b=cos(dir*PI*.5)
  const p=(i,j)=>[u+i*b,h+j,v-i*a],s=(id%2)*.5+.003,t=floor(id/2)*.125+.002
  const l=p(-w*.5,d),r=p(w*.5,d),f=p(w*.5,0),g=p(-w*.5,0)
  tri(l,r,f,W,placards|solid,s,t,s+.494,t,s+.494,t+.121)
  tri(l,f,g,W,placards|solid,s,t,s+.494,t+.121,s,t+.121)
 }
 function gantry(X,V,dir,left,right,h=H){
  const a=sin(dir*PI*.5),b=cos(dir*PI*.5)
  const pt=(r,y,z=0)=>[X+r*b+z*a,h+y,V-r*a+z*b]
  for(let s of [-1,1]){
   const foot=pt(s*9.84,0)
   box(...foot,.63,1,.64,0x80858b)
   rod(pt(s*9.84,.8),pt(s*9.84,8.55),.162,.137,0x677582,9)
   rod(pt(s*9.84,6.16),pt(s*7.52,8.13),.073,.073,silver)
   rod(pt(-9.85,7.93+s*.43),pt(9.85,7.93+s*.43),.088,.088,slate)
   const [u,y,v]=pt(s*4.66,6.54,-.28)
   panel(u,y,v,9,2.47,s<0?left:right,dir)
   for(let j=-1;j<=1;j++)box(...pt(4.66*s+j*3.25,9.09,-.38),abs(b)>.5?.34:.24,.142,abs(b)>.5?.24:.34,slate)
  }
  for(let j=-9;j<=9;j++)line(pt(j,7.93+(j%2?.4:-.4)),pt(j+1,7.93+(j%2?-.4:.4)),.044,slate)
 }
 function post(u,v,h,along,s){
  const off=(r,y)=>[u+(along?0:r*s),h+y,v+(along?r*s:0)]
  box(u,h,v,.46,.72,.46,0x68707a)
  rod(off(0,.62),off(0,8.6),.108,.073,0x4d5660,7)
  rod(off(0,8.6),off(-.68,9.2),.079,.075,0x4d5660,7)
  rod(off(-.68,9.2),off(-2.4,9.5),.068,.066,0x4d5660,7)
  box(...off(-2.57,9.4),along?.37:1.12,.17,along?1.12:.37,slate)
  box(...off(-2.57,9.37),along?.32:1,.06,along?1:.32,0xffecb0,solid)
 }
 function elevation(u,v){
  const t=clamp((u-1500)/250,0,1)
  return E.ground(v)+(H-E.ground(v))*t*t*(3-2*t)
 }
 function access(){
  const v=4080
  const grade=(u,t,y=0)=>[u,elevation(u,v+t)+y,v+t]
  function strip(u,b,t,w,y,c,m=paint){
   quad(grade(u,t-w/2,y),grade(b,t-w/2,y),grade(b,t+w/2,y),grade(u,t+w/2,y),c,m,(b-u)/7,w/7)
  }
  for(let j=0;j<50;j++){
   const u=1250+j*10,b=u+10
   // Terrain along Cape Loop is higher than the airport. Follow the
   // terrain exactly until the seawall, then ease down over open water.
   strip(u,b,0,20.32,.038,tar,road|asphalt)
   if(j<2)continue
   for(let s of [-1,1]){
    strip(u,b,.165*s,.126,.077,yellow)
    strip(u,u+3.65,4.18*s,.153,.078,white)
    strip(u,b,8.29*s,.17,.077,white)
    const t=s*9.83
    if(j<25||j>=48)continue
    const side=(o,y,q,k,c)=>quad(grade(u,t+s*o,y),grade(b,t+s*o,y),grade(b,t+s*q,k),grade(u,t+s*q,k),c)
    side(-.37,-.75,-.37,.33,0x938e85)
    side(-.37,.33,-.144,.67,0xc4bdb3)
    side(-.144,.67,-.14,1.04,0x998d82)
    side(-.14,1.04,.23,1.04,0xd6d0bd)
    side(.23,1.04,.25,-.78,0x95867b)
    side(-.37,-.75,-4.54,-1.12,0x645e5b)
    line(grade(u,t,1.33),grade(b,t,1.33),.048,slate)
    for(let n=0;n<2;n++)line(grade(u+5*n,t,1),grade(u+5*n,t,1.33),.061,slate)
    if(j%2===0)box(...grade(u,t-s*.19,.74),.21,.16,.095,0xff9e34,solid)
    if(j%4===0)box(...grade(u,5*s,-53),2.57,52.3,3.65,0xb5b1a8)
   }
  }
  for(let u=1300;u<1741;u+=55)for(let s of [-1,1])post(u,v+s*9.57,elevation(u,v+9.57*s),true,s)
  gantry(1356,v,1,0,1,elevation(1356,v))
  gantry(1460,v,-1,4,4,elevation(1460,v))
  // Stop bar and broad painted ladder at the Cape Loop junction.
  for(let i=0;i<10;i++)strip(1263,1267,-8.1+i*1.79,.63,.08,white)
  strip(1269,1269.34,4.19,7.94,.084,white)
  for(let s of [-1,1]){
   const u=1275,t=s*10.9,h=elevation(u,v+t)
   box(u,h,v+t,.11,3.4,.11,slate)
   for(let j=0;j<3;j++)box(u,h+2.77+j*.23,v+t,.17,.18,.88,j%2?slate:white,solid)
  }
 }
 function boulevard(X,V,width,depth,wide=false){
  const along=width>depth,span=max(width,depth),w=min(width,depth)/2
  const pos=(u,v)=>[X+(along?u:v),V+(along?v:u)]
  const stroke=(u,v,l,b,level,c,mat=paint)=>{
   rect(...pos(u,v),along?l:b,along?b:l,H+level,c,mat)
  }
  rect(X,V,width,depth,H+.021,0xccbeb0,paving|256,width*.18,depth*.18)
  rect(X,V,width-(along?0:1.4),depth-(along?1.4:0),H+.046,tar,asphalt|road,width/8,depth/8)
  for(const s of [-1,1]){
   stroke(0,s*.154,span,.128,.08,yellow)
   stroke(0,s*(w-1.26),span,.166,.084,white)
   if(wide)for(let i=-span*.5+5;i<span*.5-3;i+=11){
    const [u,v]=pos(i,s*4.3)
    if(near(u,v,710))stroke(i,s*4.3,3.62,.153,.083,white)
   }
  }
 }
 function crossing(X,V,size=20,walk=true){
  rect(X,V,size,size,H+.098,tar,road|asphalt,size/8,size/8)
  if(!near(X,V,407))return
  for(let side of [-1,1]){
   rect(X+side*8,V+side*4.33,.43,7.51,H+.11,white,paint)
   rect(X-side*4.33,V+side*8,7.51,.43,H+.11,white,paint)
   if(walk)for(let j=-7;j<=7;j++){
    rect(X+side*5.77,V+j,2.61,.48,H+.12,white,paint)
   }
  }
 }
 function garden(u,v,w,d,shade=0x87a85a){
  box(u,H+.03,v,w,.17,d,0xd2c6b4)
  rect(u,v,w-.63,d-.63,H+.206,shade,lawn,w/6,d/6)
  if(near(u,v,235))for(const sign of [-1,1]){
   let a=u+sign*w*.31,b=v+sign*d*.32
   treeAt(a,b,8.2+sin(a)*1.39)
   box(a,H+.12,b,min(w-1,4.1),1.24,min(d-1,4.93),0x608344,hedging,3,2)
  }
 }
 function surfaceLot(u,v,rows=3,cols=13){
  const w=cols*3.22+3,d=rows*16+4
  rect(u,v,w+2,d+2,H+.036,0xcac6bf,paving|256,w/6,d/6)
  rect(u,v,w,d,H+.053,0x90979b,asphalt|road,w/8,d/8)
  if(!near(u,v,377))return
  for(let l=0;l<rows;l++){
   const b=v+(l-(rows-1)*.5)*16
   for(let j=0;j<=cols;j++){
    const a=u+3.22*(j-cols/2)
    for(let s of [-1,1]){
     rect(a,b+s*5.19,.098,5.22,H+.091,white,paint)
     if(j===cols||!near(a,b,136))continue
     rect(a+1.61,b+s*7.75,3.19,.084,H+.094,white,paint)
     if((j+2*l+(s<0?2:0))%4===0){
      box(a+1.6,H+.05,b+s*6.93,1.76,.11,.18,0xe8c476)
      carAt(a+1.61,b+s*5.07,s<0?0:PI,j+3*l)
     }
    }
   }
  }
 }
 function school(center,i){
  const s=i?1:-1,a=center+s*2010,b=Z+268
  // One paved forecourt wraps the outside of the pickup lane. Keep all
  // passenger cars and curbs clear of the GPS centerline and turning space.
  rect(a,b-2,226,197,H+.006,0xb2b2b3,paving|256,38,32)
  boulevard(a,Z+192,20,152)
  boulevard(a-80*s,b,160,18)
  rect(a,b-8,96,45,H+.091,0xb1b3b9,asphalt|road,13,6)
  const roof=0xebe3d6,blue=0x173d5b
  structure(a,b+42,106,39,13.2,0xdbe7e9,glass[1],5.6,.78)
  structure(a+46*s,b+61,58,57,18.45,0x718da5,glass[5],3,1.25)
  box(a,H+13.2,b+42,109,.83,42,roof)
  box(a+46*s,H+18.5,b+61,61,1.05,60,0xc0bbb6)
  for(let q of [-1,1]){
   const u=a+q*17
   box(u,H+11.3,b+19,34,.89,8,roof)
   box(u,H+10.7,b+15.05,33.97,.6,.3,blue)
  }
  // Terminal-scale stacked glazing and a skylit porte-cochère.
  box(a,H,b+17,91,.31,10.77,0xcbc3b7,paving,16,2)
  box(a,H+6.32,b+15,69,.47,14.8,0x808c94)
  box(a,H+6.77,b+15,70,.21,15.4,roof)
  box(a,H+6,b+7.66,69,.53,.22,slate)
  box(a,H+5.76,b+7.47,68,.17,.17,0xffdc97,solid)
  panel(a,H+7.1,b+14.8,16,3.61,8)
  for(let q of [-1,1]){
   const u=a+q*39
   box(u,H,b+20.25,8,13.65,5,0x987a63,cedar,3,3)
   box(u,H+13.45,b+20.25,8.25,.45,5.33,roof)
   panel(a+q*25,H+7.4,b+17.6,9,2.41,9)
  }

  if(!near(a,b,525))return
  for(let n=-7;n<=7;n++){
   const X=a+n*4.56
   box(X,H,b+22,.24,11.52,.57,slate)
   box(X+2.27,H+5.55,b+21.85,4.54,.22,.31,roof)
   if(abs(n)>1)continue
   box(X,H+.274,b+21.32,4.12,4.8,.45,slate)
   for(let k of [-1,1]){
    front(X+k*.96,H+.48,b+21.076,1.73,4,0xdeecfc,glass[6],.22,.28)
    front(X+k*.96,H+2.01,b+21,1.73,.22,0xffcb58)
    box(X+k*.33,H+1.31,b+20.94,.05,1.57,.095,white)
   }
  }
  for(let q=-3;q<=3;q++){
   const X=a+q*10.71
   box(X,H+6.81,b+14,10,.24,11.72,0x84aec8,glass[7],2,.73)
   box(X,H+5.845,b+11,7.66,.13,.27,0xffdf9f,solid)
   if(!q)continue
   rod([X,H,b+12.4],[X,H+6.33,b+12.4],.27,.22,0xc1bfc0,10)
   for(const r of [-1,1])rod([X,H+3.63,b+12.4],[X+r*2.27,H+6.26,b+8],.136,.105,white,7)
  }
  for(let q=-9;q<=9;q++){
   const X=a+q*2.83
   box(X,H+.23,b+11.99,.22,.95,.22,0x475266)
   box(X,H+1,b+11.99,.23,.12,.23,0xffcb45,solid)
  }
  for(let side of [-1,1]){
   for(let n=0;n<4;n++)garden(a+side*23,b-113+n*23,17,18,n%2?0x829e4c:0x7c9a53)
   garden(a+side*43,b+13,12,6.11)
   box(a+side*34,H,b+11.13,13,.26,.44,yellow)
   if(side===s){
    carAt(a+side*31,b+6.29,PI*.5,6)
    carAt(a+side*19,b+6.29,-PI*.5,1)
   }
   post(a+side*10.34,b-94,H,false,side)
   post(a+side*10.34,b-49,H,false,side)
  }
  surfaceLot(a+s*78,b-38,4,15)
  surfaceLot(a-s*78,b-46,3,15)
  for(let q=-3;q<=3;q++)rect(a+q*1.12,b+9,.58,4.6,H+.158,white,paint)
 }
 function curveRoad(i,s,upper){
  const X=Transit.field(i),r=upper?72:83
  const f=k=>k*PI/32
  const p=(j,off=0,h=0)=>{
   const a=f(j)
   return upper?[X+s*(1850-r+(r+off)*cos(a)),H+h,Z+436-r+(r+off)*sin(a)]:
    [X+s*(1850+r-(r+off)*sin(a)),H+h,Z+116+r-(r+off)*cos(a)]
  }
  const stroke=(a,b,o,w,h,c,mat=paint)=>quad(p(a,o-w/2,h),p(b,o-w/2,h),p(b,o+w/2,h),p(a,o+w/2,h),c,mat,(b-a)*r*.098/7,w/7)
  for(let k=0;k<16;k++){
   stroke(k,k+1,0,20,.114,0xadaeb0,road|asphalt)
   for(const sign of [-1,1]){
    stroke(k,k+1,sign*.145,.117,.149,yellow)
    stroke(k,k+.48,sign*4.3,.135,.151,white)
    stroke(k,k+1,sign*8.74,.16,.15,white)
    const edge=sign*9.79
    if(upper&&sign===1&&k<9)continue
    quad(p(k,edge,.045),p(k+1,edge,.045),p(k+1,edge,.36),p(k,edge,.36),0x89878a)
    stroke(k,k+1,edge,.42,.37,0xd3d0ce,paving)
    if(k%2===0)line(p(k,edge,.32),p(k,edge,.97),.074,slate)
    line(p(k,edge,.79),p(k+1,edge,.79),.073,silver)
    line(p(k,edge,.937),p(k+1,edge,.937),.063,silver)
    if(!(k%4)&&near(X+s*1850,Z+300,490)){
     const [a,h,b]=p(k,sign*12.21)
     post(a,b,h,true,sign)
    }
   }
  }
  if(!upper){
   for(let k=1;k<=13;k+=2){
    const [a,y,b]=p(k,-15.37)
    treeAt(a,b,8.7+1.57*sin(k))
    box(a,H,b,5.2,.97,3.8,0x6f913c,hedging)
   }
  }
 }
 function trafficOnRamp(i,cap){
  const way=Transit.connectors[i]
  for(let k=0;k<42&&E.size()<cap;k++){
   const dir=k%2?1:-1,v=k%3?13.5:14.6
   const d=((k*4117+clock*v*dir)%way.length+way.length)%way.length
   const p=way.sample(d,dir*(k%5?2.23:6.19))
   if(!near(p.x,p.z,138))continue
   const u=way.sample(d-2),b=way.sample(d+2)
   const turn=Math.atan2(dir*(b.x-u.x),dir*(b.z-u.z))
   carAt(p.x,p.z,turn,k%8,clock*v,false,true)
  }
 }
 function parkway(X,i){
  const V=Z+116,sign=i?1:-1
  boulevard(X+2141.5*sign,V,417,20,true)
  curveRoad(i,sign,false)
  if(i)boulevard(X+2375,V,50,20,true)
  const p=X+sign*2010
  school(X,i)
  crossing(p,V,21.1,false)
  crossing(p-sign*160,Z+268)
  const approach=i?-1:1
  if(near(p,V,1370)){
   gantry(p+sign*98,V,approach,i?5:0,i?6:1)
   gantry(p+sign*230,V,-approach,i?7:4,i?7:4)
   for(let j=0;j<7;j++)for(let t of [-1,1]){
    const a=p+sign*(27+45*j),b=V+t*10.57
    post(a,b,H,true,t)
    if(t>0)garden(a,b+12,39,13)
    if(t<0)box(a,H,b-4,39,.83,1.4,0x46683e,hedging,9)
   }
  }
  for(const s of [-1,1]){
   let u=X+s*1850
   boulevard(u,Z+427,20,456,true)
   curveRoad(i,s,true)
   for(const k of [465,655])crossing(u,Z+k,20,k===465)
   if(near(u,Z+328,670)){
    if(s===sign)gantry(u,Z+319,0,i?2:3,i?3:2)
    for(let j=2;j<11;j++)for(let t of [-1,1]){
     const b=Z+151+j*43
     if(abs(b-Z-268)<25||abs(b-Z-425)<53||t===-s&&b-Z>325&&b-Z<473)continue
     post(u+t*10.37,b,H,false,t)
     garden(u+t*21,b,10,34)
    }
   }
  }
 }

 // The terminal forecourt has two parallel curbside levels. A lower
 // pickup lane looks under cantilevered bays and roof trusses.
 const airlines=[0x376c7a,0x1e566f,0x395271,0x29615b,0x75524a]
 function terminal(u,j){
  const V=Z+365,h=[19,22,29,24,16][j],color=airlines[j]
  const wall=V+54,close=near(u,wall,615),mid=near(u,V,1410)
  const frontage=340
  const profile=(d,f)=>{
   const t=abs(d)/170
   return H+h+[
    4.93*(1-t*t),4.71*abs(cos(d*.019)),9.5*(1-t*t),2.4+2.2*cos(d*.054),6*t*t
   ][j]+f*f*(j===4?2.7:1.4)
  }
  const wing=(d,f)=>[u+d,profile(d,f),V+f*63]
  structure(u,V,frontage,108,h,0xb6c8d2,glass[1+j],13,h/18)
  // Distinct continuous roof silhouettes, clerestories, parapets.
  for(let b=-5;b<=5;b++){
   const d=b*30.94,a=d-15.47,c=d+15.47,q=u+d
   for(let r=-1;r<1;r++)quad(wing(a,r),wing(c,r),wing(c,r+1),wing(a,r+1),r<0?0xbcc7cb:white)
   for(const k of [-1,1]){
    const [x,y,z]=wing(a,k),[X,Y]=wing(c,k)
    quad([x,y,z],[X,Y,z],[X,H+h-.02,z],[x,H+h-.02,z],0x71939d,glass[7],2,.25)
    if(mid){
     box(x,H+h,z,.54,y-H-h+.42,1.04,white)
     line([x,y+.16,z],[X,Y+.16,z],.25,white)
    }
   }
   // Fixed link to each rotunda. The mobile cab is updated with the
   // gate's pushback cycle in Lands.jetBridge, including both end gates.
   if(mid&&abs(b)===4){
    const stand=u+Math.sign(b)*120
    const link=stand-(j===2||j===3?7.08:5.72)
    const end=Z+269
    box(link,H+3.57,end+21.5,5.23,3.47,43.5,0xe1ddd4)
    box(link,H+3.38,end+21.5,5.56,.31,43.67,slate)
    box(link,H+7.02,end+21.5,5.51,.24,43.87,white)
    for(let k of [-1,1]){
     side(link+k*2.643,H+4.36,end+21.43,42.14,1.62,0x93bdcc,glass[5],4,.29)
     if(close)for(let t=0;t<=42;t+=6)box(link+k*2.67,H+3.67,end+t,.16,3.44,.24,white)
     box(link+k*1.76,H,end+24,.74,3.47,.57,0x646d72)
     rect(stand+40*k,V-148,.21,76,H+.107,0xb94435,paint)
    }
    rect(stand,V-107,80,.21,H+.11,0xb94435,paint)
    rect(stand,V-141,.31,38,H+.117,yellow,paint)
    for(let n=-2;n<=2;n++)rect(stand,V-143+3*n,6,.24,H+.12,yellow,paint)
   }
   if(mid){
    // Apron facade. Continuous mechanical gallery above numbered
    // loading bays, separated from the long glazed passenger lounge.
    const e=V-54
    box(q,H,e-1,30.96,5.92,2.25,0x5f7078)
    box(q,H+5.77,e-2.3,30.95,.71,4.86,white)
    box(q,H+h-2.43,e-.91,30.96,1.17,2.01,color)
    box(q,H+6.41,e-1.8,30.93,.63,3.88,color)
    box(q-15.41,H,e-1.14,.67,h-1.84,2.82,white)
    if(b%2===0){
     panel(q,H+8.52,e-.59,14.69,3.63,10+j)
     box(q,H+12.37,e-.54,14.66,.17,.12,0xffe4a2,solid)
    }
    if(close)for(let n=-2;n<=2;n++){
     const a=q+n*5.78
     front(a,H+.13,e-2.19,4.96,4.73,0x172d43)
     front(a,H+.33,e-2.23,4.53,4.15,0x789cb1,glass[5],.38,.27)
     box(a,H+5.63,e-3.71,3.86,.14,.19,0xffe8b8,solid)
     box(a-2.61,H,e-2.7,.22,1.23,.24,0xffb536)
     line([a,H+6.81,e-.76],[a,H+h-2.17,e-.76],.153,silver)
    }
   }

   if(!close)continue
   // Sloped glass entry above the concourse. The lower doors are divided
   // by metal stiles and pull handles instead of a single tinted wall.
   const point=(o,y,z)=>[q+o,H+y,wall+z]
   quad(point(-15.47,h,5.6),point(15.47,h,5.6),point(15.47,7,1),point(-15.47,7,1),0xb1ccde,glass[2+j],1.57,.77)
   box(q,H+h-.36,wall+4.8,30.97,.69,2.37,white)
   box(q,H+.16,wall+1.26,30.81,5.66,2.03,0x244052)
   box(q,H+6.06,wall+3.38,30.98,.68,7.32,0xb9bebc)
   box(q,H+5.91,wall+5.22,26,.15,.31,0xffecc2,solid)
   for(let m=-4;m<=4;m++){
    let f=m*3.41
    line(point(f,7,1.13),point(f,h,5.79),.104,white)
    front(q+f,H+.49,wall+2.34,3.16,4.65,0xb3c6cd,glass[6],.18,.275)
    front(q+f,H+2.05,wall+2.38,3.16,.121,white)
    if(abs(m)===1){
     box(q+f,H+.24,wall+2.59,.09,4.87,.23,white)
     for(const r of [-1,1])box(q+f+.36*r,H+1.36,wall+2.68,.064,1.14,.14,0xd2d5d5)
    }
   }
   if(b%2===0){
    box(q,H+8.4,wall+5.35,16.92,4,.29,color)
    panel(q,H+8.52,wall+5.55,16.8,3.77,10+j,2)
    box(q,H+12.49,wall+5.57,16.9,.18,.21,0xffebaf,solid)
   }
  }
  // Continuous passenger sidewalks on either side of the deck.
  rect(u,Z+454.32,344,12.5,H+.169,0xdfd5c7,paving,52,2)
  box(u,H,Z+458,343,.24,.33,yellow)
  box(u,H+6.27,Z+423.45,345,.58,7.32,0xc6bfaf)
  if(!mid)return
  for(let k=-5;k<=5;k++){
   const q=u+k*30
   const floor=Z+451
   const rise=t=>5.57+2.37*t*t+.39*cos((k+5)*.71)
   for(let a=-1;a<1;a++){
    const A=rise(a),B=rise(a+1),l=q+15*a,r=l+15
    quad([l,H+A,floor-5.3],[r,H+B,floor-5.3],[r,H+B+.8,floor+6.81],[l,H+A+.8,floor+6.81],0xd5e0e6)
    quad([l,H+A+.8,floor+6.81],[r,H+B+.8,floor+6.81],[r,H+B+.27,floor+6.81],[l,H+A+.27,floor+6.81],color)
    if(close)line([l,H+A+.21,floor+6.82],[r,H+B+.21,floor+6.82],.068,0xffdf9e,solid)
   }
   if(!close)continue
   box(q,H,floor, .55,5.9,.47,slate)
   rod([q,H+3.37,floor],[q-11,H+6.95,floor+5.87],.16,.12,0xe8e5dc,7)
   rod([q,H+3.37,floor],[q+11,H+6.95,floor+5.87],.16,.12,0xe8e5dc,7)
   if(k%2===0){
    box(q,H+3.74,floor+3.2,10.67,2.46,.22,color)
    panel(q,H+3.81,floor+3.34,10.61,2.35,j+10,2)
    for(let side of [-1,1]){
     const b=q+side*8.5
     box(b,H+.18,floor+2.6,6.39,.57,1.3,0x8f7461,cedar)
     box(b,H+.31,floor+2.08,6.39,1.29,.21,slate)
     box(b,H+.11,floor+6.38,.21,.95,.22,slate)
     box(b,H+.97,floor+6.38,.21,.15,.22,yellow,solid)
    }
   }
   for(let s of [-1,1]){
    let hi=H+6.9
    const r=q+s*14.95
    line([r,hi,wall+5.87],[r,hi+7.67,wall+8],.22,0xf7eedb)
    line([r,hi+3.7,wall+6.99],[r-s*11,hi+7.46,wall+16],.157,white)
    quad([q,hi+6.52,wall+4.1],[r,hi+7.91,wall+4.1],[r,hi+7.44,wall+18],[q,hi+6.09,wall+18],0x91bcc6)
    line([r,hi+7.48,wall+18],[q,hi+6.12,wall+18],.197,white)
   }
   if(abs(k)%3===1){
    for(let s of [-1,1]){
     box(q,H+11.62,Z+435,.45,2.41,10.12,color)
     panel(q-s*.252,H+11.76,Z+435,9.74,2.13,10+j,s)
    }
    for(let s of [-1,1])line([q,H+12.32,Z+433+s*3.86],[q,H+14.6,Z+433+s*3.86],.08,slate)
   }
  }
 }
 function garage(u,j){
  const v=Z+555,nearby=near(u,v,492),close=near(u,v,203)
  // The first deck clears tall vehicles along the GPS through-lane.
  // Ground parking, chargers and the service bay are accessible from both sides.
  rect(u,v,237,98,H+.024,0xafafae,paving|256,32,16)
  box(u,H+5.4,v,230,13.6,88,0x444954)
  if(nearby){
   rect(u,v,226,91,H+.038,0x9b9e9f,asphalt|road,27,11)
   boulevard(u,Z+561,15,168)
   for(let q of [-1,1]){
    for(let l=-2;l<=2;l++){
     const a=u+q*62,b=v+17*l
     if(close){
      for(let i=-13;i<=13;i++){
       const X=a+i*3.62
       rect(X,b,.123,5.92,H+.072,white,paint)
       if(i%4===0){
        const pos=X+1.76
        box(pos,H,b+2.47,2,.14,.28,0xa98240)
        if(abs(pos-u)<59&&abs(b-z)<60&&E.size()<dynamicStart+78400)
         carAt(pos,b-.4,l%2?PI:0,abs(i+l+j))
       }
      }
      for(let k=0;k<=4;k++){
       const X=u+q*(11+k*24)
       box(X,H,b,1,5.5,1,0xb9b4ae)
       box(X,H+.56,b,1.02,1.58,1.02,airlines[j]);hit(X,b,1,1)
       box(X,H+5.14,b,4,.26,.47,0xffe6ae,solid)
      }
     }
    }
    for(let t of [-1,1]){
     box(u+q*61,H,v+t*44,106,1.07,.5,0xcdc6ba);hit(u+q*61,v+t*44,106,.5)
     box(u+q*14,H,v+t*44,1,5.8,1,0xe9ebe3)
     box(u+q*8.2,H,v+t*41,.34,2.48,.34,slate)
     box(u+q*8.2,H+2.41,v+t*41,.35,.16,.35,0x6df297,solid)
    }
    if(close)for(let l=-1;l<2;l++){
     const a=u+q*8.61,b=v+8*l
     box(a,H,b,1.32,2.17,.68,white)
     box(a,H+.82,b,1.39,1.11,.7,slate)
     box(a,H+2.1,b,1.36,.15,.71,0x6bf3bd,solid)
     rect(a-q*1.1,b,1.76,5.44,H+.088,0x558b81,256)
    }
   }
  }
  for(let a=0;a<5;a++){
   const y=H+5.4+a*3.47
   box(u,y,v,234,.58,93,a===4?white:0xb9b3ac)
   if(nearby){
    box(u,y-.38,v-46.08,230,.17,.17,0xf6cd84,solid)
    box(u,y+.67,v-46.04,230,.14,.13,slate)
   }
  }
  if(nearby){
   for(let k=-9;k<=9;k++){
    if(!k)continue
    const a=u+12*k
    box(a,H,v-46,.83,19.62,.89,0xd7cdbd)
    for(let q=0;q<3;q++)box(a+q*2,H,v-47.73,.45,19.67,2,0x8d999a)
   }
   for(let k of [-1,1]){
    const a=u+k*37
    box(a,H,v-47.14,15,22.18,6,airlines[j]);hit(a,v-47.14,15,6)
    front(a,H+.21,v-50.2,11.6,21,0xc0d3e5,glass[2],1,1.36)
    box(a,H+13.28,v-51,15,3.35,1.34,slate)
    panel(a,H+13.47,v-51.75,14.49,3.06,15)
    box(u,H+5.6,v+k*47.4,23.76,4.42,2,slate)
    panel(u,H+5.72,v+k*48.57,17.81,4.17,15,k>0?2:0)
   }
  }
 }
 function airportLife(X,i){
  // Taxi and arrival flows run in opposite lanes. Never place a moving
  // service vehicle at a flight-school stop.
  if(Dispatch.plane)return
  const cap=min(E.size()+(low?8200:18400),1712000)
  if(traffic)trafficOnRamp(i,cap)
  if(traffic)for(let n=0;n<50;n++){
   const d=n%2?1:-1,travel=(n*3769+clock*(d===1?11:10.7))%3560
   const u=X+d*(travel-1780),v=Z+465-d*5.9
   if(E.size()>=cap||!near(u,v,141))continue
   carAt(u,v,d*PI/2,n%8,travel)
   if(n%4===1)box(u,H+1.58,v,.67,.23,.42,0xffc531,solid)
  }
  const local=round((x-X)/480)
  const school=X+(i?2010:-2010)
  if(!walkers||!people.length)return
  const start=E.size()
  function foot(a,b,k,rise=.23){
   if(!near(a,b,99)||E.size()>min(1737500,start+(low?5900:12700)))return
   const seed=abs(k*23+41),person=people[seed%people.length],from=E.size()
   pedestrian({...person,X:a,Z:b,h:true,s:k%2?1:-1,outer:true,beach:true,pier:false,phase:(person.phase+12*k)%112})
   E.pose(from,0,H+rise,0,0,1)
  }
  for(let k=0;k<5;k++)foot(school,Z+283+(k%2)*1.27,k+5,.31)
  if(abs(local)>2)return
  for(let k=0;k<5;k++){
   let u=X+local*480+(k-2)*61
   for(let t=0;t<4;t++){
    foot(u,Z+455+t*.59,k+8*t)
    foot(u,Z+424+.51*t,33+5*k+t,6.9)
   }
  }
 }
 // Smaller service districts give the interchange recognizable landmarks.
 // The hotel and tower silhouettes stay on the chart side of the airport.
 function landmark(X,s){
  const u=X+s*1650,v=Z+317,ink=s<0?0x426a81:0x62888b
  const nearby=near(u,v,670),detail=near(u,v,317)
  const h=s<0?53:42
  rect(u,v,264,164,H+.032,0xb1aea4,paving|256,44,29)
  structure(u,v,126,79,10,0xe4d6bd,glass[2],6,.58)
  structure(u+19*s,v-3,51,60,h,0xb4c8da,glass[s<0?1:6],2.63,h/18)
  structure(u-26*s,v-8,43,51,h*.79,0x9eb3c2,glass[3],2,h/23)
  box(u+19*s,H+h,v-3,54,1.2,65,white)
  box(u+19*s,H+h+1,v-3,33,3.73,43,slate)
  box(u-26*s,H+h*.79,v-8,45,.91,54,white)
  box(u,H+10,v,132,.79,87,0xd5c7bc)
  if(!nearby)return
  for(let k=12;k<h;k+=4){
   box(u+19*s,H+k,v-3,52.7,.29,61.56,0xcdc8c2)
   if(k<h*.79)box(u-26*s,H+k,v-8,44.3,.24,52,white)
  }
  for(let k=0;k<8;k++)box(u+s*45.3,H+10,v-33+k*8.53,1.2,h-10,.57,0xd5c5b8)
  box(u+s*45.89,H+h-12.32,v-3,1.43,11,43,ink)
  panelHotel(u+s*46.69,H+h-11.4,v-3,40,8.44,s)
  box(u+s*19,H+h-13,v-33,39,11,1,ink)
  const hSign=45
  for(let r of [-1,1])sign(u+19*s,H+h-11,v+r*30.68-3,-r*32,6.8,hSign)
  box(u+s*71,H+6.14,v,25,.64,48,white)
  box(u+s*71,H+5.86,v,25.2,.32,48.1,ink)
  // A continuous pair of retail arcades now face the former blank
  // podium. The service loop connects to the east/west road on each side.
  for(const sgn of [-1,1]){
   const f=v+39.5*sgn
   box(u,H+.05,f+2.1*sgn,126,.27,5.62,0xcfcac0,paving,24,1)
   box(u,H+5.64,f+2.34*sgn,126,.55,5.82,white)
   box(u,H+5.39,f+5.22*sgn,126,.31,.32,ink)
   box(u,H+9.23,f+.34*sgn,126,.55,.89,ink)
   box(u,H+6.08,f+.15*sgn,29,2.98,.79,ink)
   sign(u,H+6.29,f+.59*sgn,-sgn*27,2.49,hSign)
   for(let k=-7;k<=7;k++){
    const a=u+8.17*k
    box(a-4.07,H,f+.2*sgn,.37,9.71,.68,white)
    box(a,H+.24,f+.2*sgn,7.64,5.22,.36,0x324453)
    if(!detail)continue
    box(a,H+5.25,f+2.91*sgn,5.9,.22,.18,0xffdf97,solid)
    for(const side of [-1,1]){
     const door=k%3===0
     front(a+side*1.79,H+.48,f+.413*sgn,3.43,4.5,0xa5c9cd,glass[3],.28,.32)
     front(a+side*1.79,H+1.99,f+.43*sgn,3.42,.13,0xd2b789)
     if(door)box(a+.32*side,H+1.44,f+.49*sgn,.066,1.57,.12,white)
    }
    if(k%2)rod([a,H+.29,f+4.16*sgn],[a,H+5.62,f+4.16*sgn],.19,.14,0x7f8b91,7)
   }
  }
  boulevard(u,v-66,188,10)
  boulevard(u-s*89,v-1,11,130)
  boulevard(u+s*146,v-46,108,11)
  for(const k of [-2,-1,1,2]){
   garden(u+20*k,v-50,17,7.64)
   post(u+20*k,v-58,H,true,1)
  }

  if(!detail)return
  for(let k=-3;k<=3;k++){
   const a=u+s*81,b=v+6*k
   rod([a,H,b],[a,H+6.07,b],.196,.15,0x6f7b85,7)
   box(a-s*7,H+5.75,b,12,.14,.158,0xffeeac,solid)
   if(k%2===0)garden(u+s*108,b+9*k,11,10)
  }
  for(let a of [-1,1]){
   boulevard(u+60*a,v+63,120,13)
  }
  if(near(u,v,187))surfaceLot(u-s*98,v+23,3,12)
  boulevard(u+s*89,v+1,11,123)
  for(let k=-2;k<=2;k++){
   const a=u+k*22
   garden(a,v+46,19,8.28)
   post(a,v+55,H,true,-1)
  }
 }
 function panelHotel(u,y,v,w,h,s){
  // Hotel slot on the shared landmark atlas.
  sign(u,y,v,s*w,h,45,true)
 }
 function controlTower(X){
  const u=X-230,v=Z+615
  const n=near(u,v,760)?16:9
  const rings=[[0,11],[12,8.6],[74,6.33],[79,12],[82,16],[84,15.3],[88,18.43],[90,18.62],[91,15],[93,10]]
  const pt=(j,h,r)=>[u+sin(j*tau/n)*r,H+h,v+cos(j*tau/n)*r]
  hit(u,v,17,17)
  for(let k=1;k<rings.length;k++){
   const [a,b]=rings[k-1],[c,d]=rings[k]
   for(let j=0;j<n;j++){
    const t=pt(j,c,d),g=pt(j+1,c,d),p=pt(j+1,a,b),q=pt(j,a,b)
    const col=k===6?0x1e4153:k===7||k===4?0x4e565d:k===2&&j%3?0xb1b5b2:0xe3e3da
    quad(t,g,p,q,shadeColor(col,.86+.13*cos(j*tau/n)),k===6?glass[5]:0)
    if(k===6){
     line(q,t,.157,silver)
     line(t,g,.08,0xffdfaf,solid)
    }
    if(k===2&&j%4===0)line(q,t,.47,slate)
   }
  }
  disc(u,v,10.2,10.2,H+93,0x898780)
  box(u,H+93,v,.45,19,.45,slate)
  for(let k=0;k<6;k++){
   const a=pt(k*n/6,93,7.7),b=pt(k*n/6,100+k%3*3,7.7)
   line(a,b,.093,slate);box(...b,.28,.34,.28,0xf74239,solid)
  }
  box(u,H+112,v,.8,.81,.8,0xff3c28,solid)
 }
 function boulevardEdges(X,s,i){
  // Plant the approaches, separate airside from the public loop and
  // illuminate the approach to the first covered entry.
  const u=X+s*1850,a=X+s*2010
  if(!near(u,Z+377,810))return
  const side=i?1:-1
  landmark(X,s)
  if(s===side){
   rect(a-s*81,Z+168,126,75,H+.002,0x789053,lawn|256,18,10)
   for(let k=0;k<10;k++){
    const p=a+s*(14+k*31.77),b=Z+88
    if(!near(p,b,491))continue
    const pile=(n,h)=>[p+s*n,H+h,b]
    box(p,H,b,.122,2.73,.16,slate)
    for(let j=0;j<4;j++){
     let x=p+s*7.94*j
     box(x,H,b,.1,2.4,.1,slate)
     if(!near(x,b,119))continue
     for(let y=0;y<20;y++)for(let d of [-1,1]){
      let off=j*7.94+y*.397
      line(pile(off,.26),pile(off+d*.41,2.38),.014,0x878688)
     }
    }
    for(let n of [.2,2.36,2.68])line(pile(0,n),pile(31.79,n),.034,slate)
   }
   for(let k=0;k<4;k++){
    const u=a-s*28,v=Z+136+k*22
    if(k>=1)garden(u-s*4,v,7,15)
   }
  }
  for(let k=0;k<6;k++){
   const a=u-s*(104+k*74),v=Z+399
   if(!near(a,v,441))continue
   garden(a,v+8.7,59,12.72,0x729652)
   box(a,H+.15,v+15,51,.94,.73,0x4e6a38,hedging,17,1)
   if(k%2===0)post(a,v+17,H,true,-1)
  }
  const q=X+s*1370
  if(near(q,Z+442,349)){
   gantry(q,Z+436,-s,s<0?10:14,s<0?11:13,H+6.9)
   for(let k=0;k<8;k++){
    const u=q+s*39*k
    garden(u,Z+484,29,8.3)
    post(u,Z+477,H,true,1)
   }
  }
 }
 function rail(X){
  const b=Z+491
  box(X,H+9.61,b,3716,.83,7.76,0xbab6ae)
  box(X,H+10.44,b,3716,.17,6.86,0x5f6366)
  for(let s of [-1,1]){
   box(X,H+10.55,b+s*1.1,3716,.18,.21,0x41444b)
   box(X,H+10.36,b+s*3.6,3716,1.04,.23,0x9c9f9f)
   box(X,H+11.36,b+s*3.6,3716,.13,.31,0x4f5864)
  }
  for(let j=-28;j<=28;j++){
   // Offset the pylons around all five garage entrances.
   const u=X+64*j+25
   if(abs(u-X)>1790||abs(u-X-480*round((u-X)/480))<14||abs(u-X-300)<25||abs(u-X+1330)<21)continue
   box(u,H,b,1.94,9.65,1.75,0xb4b3aa)
   hit(u,b,1.94,1.75)
   if(near(u,b,405)){
    box(u,H,b,2.69,.77,2.68,0x777981)
    for(let k of [-1,1]){
     rod([u,H+6.72,b],[u,H+9.56,b+k*3.14],.87,.73,0xc8c6c0,6)
     box(u,H+9.42,b+k*1.9,5.81,.19,.37,white)
     box(u,H+9.36,b+k*1.9,4.13,.08,.23,0xfbdfa8,solid)
    }
   }
  }
  for(let j=-2;j<=2;j++){
   const u=X+j*480
   if(!near(u,b,1570))continue
   const c=airlines[j+2]
   box(u,H+10.53,b-4.69,102,1.36,5.48,0xa9afbc)
   box(u,H+10.29,b-4.79,102,.4,5.7,c)
   const pt=(k,q)=>[u+q,H+14.5+4*sin(PI*k/12),b-1+7.7*cos(PI*k/12)]
   for(let l=0;l<12;l++){
    quad(pt(l,-52),pt(l,52),pt(l+1,52),pt(l+1,-52),l%3?0x90a7ac:0xd4d7d4)
    if(near(u,b,328))for(let f=-52;f<=52;f+=13){
     line(pt(l,f),pt(l+1,f),.114,white)
    }
   }
   for(let k of [-1,1]){
    const v=b+k*4.73-1
    for(let n=-4;n<=4;n++)box(u+n*12,H+11.11,v,.23,4.73,.24,0x555b65)
    const a=u+30*k
    box(a,H+10.64,b-12.15,10,.92,15,slate)
    box(a,H+11.51,b-13.79,9.6,3.08,16,0x91a6b4,glass[5],1,.28)
    box(a,H+14.5,b-13.71,10,.38,16.5,white)
   }
   sign(u,H+12.4,b-8.75,22,2.21,49)
   panel(u,H+11.51,b+5.12,15.73,3.69,12+j,2)
  }
 }
 function train(X){
  // 36 seconds between stations with a seven-second dwell. A smooth
  // turnaround avoids flipping the train at either end of its route.
  const sec=clock%344,step=floor(sec/43)
  const t=clamp((sec%43-7)/36,0,1),r=step+t*t*(3-2*t)
  const a=X+480*(2-abs(4-r)),v=Z+491
  if(!near(a,v,1440))return
  const doors=clamp(min(sec%43-1,6-sec%43),0,1)
  for(let j=0;j<4;j++){
   const u=a+20*(j-1.5)
   box(u,H+11.04,v,19.11,.43,2.78,slate)
   if(near(u,v,300))for(let b of [-6.34,6.34]){
    box(u+b,H+10.84,v,3.43,.35,2.21,0x1c2125)
    for(let f of [-1,1])rod([u+b+f,H+11.004,v-1.28],[u+b+f,H+11.004,v+1.28],.29,.29,0x2d3239,8)
   }
   box(u,H+11.39,v,19.73,2.59,3.6,white)
   box(u,H+13.96,v,19.31,.22,3.49,silver)
   box(u,H+14.1,v,7,.44,2.34,0x65676a)
   for(let s of [-1,1]){
    const side=v+s*1.812
    front(u,H+12.13,side,19.58,1.52,0x24405a)
    front(u,H+11.81,side,19.67,.32,0xde8741,solid)
    if(!near(u,v,300))continue
    for(let n=-4;n<=4;n++)if(abs(n)!==2){
     front(u+n*2.14,H+12.23,side+s*.01,1.92,1.2,0x9baeb3,glass[4],.17,.146)
    }else{
     const a=u+n*2.14
     front(a,H+11.4,side+s*.01,2.04,2.34,0x182335)
     for(let q of [-1,1]){
      const b=a+q*(.51+(s<0?doors*.92:0))
      front(b,H+11.4,side+s*.027,.97,2.34,0xdbdee1)
      front(b,H+12.25,side+s*.042,.72,1.18,0x213446)
     }
    }
    if(j===0||j===3){
     let r=j===0?-1:1
     box(u+9.86*r,H+12.13,v,.095,1.59,3.46,0x1c2b37)
     box(u+9.92*r,H+11.61,v+s*1.31,.13,.22,.32,r===(step<4?1:-1)?white:0xff3527,solid)
    }
   }
  }
 }
 return {init,rail,train,boulevardEdges,controlTower,airportLife,access,terminal,garage,elevation,panel,gantry,post,parkway,boulevard,garden,surfaceLot,crossing}
}
