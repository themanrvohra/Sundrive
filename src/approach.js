// Landside circulation and the airport parkway. All deck samples are also
// used by the camera and suspension. Heights are absolute, including ramps.
function makeApproach({hit,treeAt,carAt,structure,disc,sign,ribbon}){
 const {P,U,H,Z}=Transit, terminalSuite=suite|0x40000000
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
   b.save();b.scale(1,.875)
   panels.forEach(([title,note,id],i)=>{
    const u=i%2*256,v=floor(i/2)*64,green=i===4||i===7
    b.fillStyle=green?'#075545':i===8?'#213751':'#122b42';b.fillRect(u,v,256,64)
    b.strokeStyle=green?'#ecf6df':'#9ab2c3';b.lineWidth=1.5;b.strokeRect(u+3,v+3,250,58)
    b.fillStyle=i===3||i===15?'#52d6ca':'#ffbc48';b.fillRect(u+8,v+8,43,48)
    b.textAlign='center';b.fillStyle='#142e42';b.font='bold 22px Arial';b.fillText(id,u+29,v+40,38)
    b.fillStyle='#fff';b.font='bold 23px Arial';b.textAlign='left';b.fillText(title,u+59,v+30,188)
    b.fillStyle='#dbe9f4';b.font='bold 13px Arial';b.fillText(note,u+60,v+50,184)
   })
   b.restore()
   // Keep two flight-information displays in the bottom strip of the same
   // atlas as the roadsigns. No new texture layer or per-frame canvas.
   b.textAlign='left'
   for(let k=0;k<2;k++){
    const u=k*256
    b.fillStyle='#111d2d';b.fillRect(u,448,256,64)
    b.fillStyle='#375d79';b.fillRect(u,448,256,14)
    b.fillStyle='#fdca5b';b.font='bold 10px Arial'
    b.fillText(k?'↓  ARRIVALS':'↑  DEPARTURES',u+8,459)
    b.fillStyle='#f1f4fa';b.font='bold 8px Arial'
    b.fillText(k?'BELT     STATUS':'GATE     STATUS',u+159,459)
    for(let n=0;n<5;n++){
     const y=463+n*9.4
     b.fillStyle=n%2?'#172337':'#27364a';b.fillRect(u+3,y,250,8.6)
     b.fillStyle='#dcebfa';b.fillText('1'+(3+n)+':'+(12+8*n),u+9,y+7.5)
     b.fillStyle='#ffd179';b.fillText('SD '+(134+k*315+n*47),u+49,y+7.5)
     b.fillStyle='#fbfaf1';b.fillText(k?'AURELIA':'PACIFICA',u+95,y+7.5)
     b.fillText((k?'0':'C')+(9-n),u+163,y+7.5)
     b.fillStyle=n===0?'#ffbf64':'#7ae4d3'
     b.fillText(n===0?k?'LANDED':'BOARDING':'ON TIME',u+195,y+7.5)
    }
   }
  })
 }
 function flights(u,y,v,w,h,d){
  const a=[u+w*.5,H+y+h,v],b=[u-w*.5,H+y+h,v],c=[u-w*.5,H+y,v],e=[u+w*.5,H+y,v]
  const s=d*.5+.003
  tri(a,b,c,W,placards|solid,s,.877,s+.494,.877,s+.494,.997)
  tri(a,c,e,W,placards|solid,s,.877,s+.494,.997,s,.997)
 }
 // dir is the travel heading of the approaching driver, in quarter turns.
 function panel(u,h,v,w,d,id,dir=0){
  const a=sin(dir*PI*.5),b=cos(dir*PI*.5)
  const p=(i,j)=>[u+i*b,h+j,v-i*a],s=(id%2)*.5+.003,t=floor(id/2)*.109375+.002
  const l=p(-w*.5,d),r=p(w*.5,d),f=p(w*.5,0),g=p(-w*.5,0)
  tri(l,r,f,W,placards|solid,s,t,s+.494,t,s+.494,t+.105)
  tri(l,f,g,W,placards|solid,s,t,s+.494,t+.105,s,t+.105)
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
  const w=cols*3.22+3,d=rows*16+4,close=near(u,v,196)
  rect(u,v,w+2,d+2,H+.036,0xcac6bf,paving|256,w/6,d/6)
  rect(u,v,w,d,H+.053,0x999b9c,asphalt|road,w/8,d/8)
  if(!near(u,v,395))return
  const slots=[]
  for(let l=0;l<rows;l++){
   const b=v+(l-(rows-1)*.5)*16
   for(let j=0;j<=cols;j++){
    const a=u+3.22*(j-cols/2)
    for(let s of [-1,1]){
     rect(a,b+s*5.19,.098,5.22,H+.091,white,paint)
     if(j===cols||!near(a,b,172))continue
     rect(a+1.61,b+s*7.75,3.19,.084,H+.094,white,paint)
     if((j+2*l+(s<0?2:0))%4===0){
      box(a+1.6,H+.05,b+s*6.93,1.76,.11,.18,0xe8c476)
      slots.push([a+1.61,b+s*5.07,s<0?0:PI,(j+3*l+9)%8])
     }
    }
   }
   // One-way arrows point down the actual open aisle between stall rows.
   if(close)for(const m of [-1,1]){
    const sign=l%2?1:-1,c=u+m*w*.27
    rect(c,b,2.3,.19,H+.095,white,paint)
    tri([c+1.86*sign,H+.097,b],[c+.76*sign,H+.097,b-.69],[c+.76*sign,H+.097,b+.69],white,paint)
   }
  }
  // A shallow butterfly canopy. Its pair of solar arrays slopes to the
  // centre drain, where all posts sit between the back-to-back bays.
  if(rows>=3){
   const b=v+(rows%2?-8:0),L=3.22*(cols-2)*.5
   for(let q of [-1,1]){
    const edge=b+5.44*q
    quad([u-L,H+3.69,b],[u+L,H+3.69,b],[u+L,H+4.53,edge],[u-L,H+4.53,edge],0x324458)
    box(u,H+4.32,edge,L*2+.12,.28,.13,silver)
    if(close){
     box(u,H+4.21,edge,L*2,.105,.086,0xffdfa2,solid)
     for(let j=0;j<=cols-2;j++){
      const t=u-L+j*3.22
      line([t,H+3.7,b],[t,H+4.54,edge],.058,silver)
      if(j%4===0)line([t,H+2.69,b],[t,H+4.42,edge],.115,slate)
     }
    }
   }
   for(let j=0;j<=cols-2;j+=4){
    const a=u-L+j*3.22
    box(a,H,b,.32,3.72,.39,slate)
    box(a,H,b,.55,.67,.54,0xe5a940)
    hit(a,b,.5,.5)
   }
  }
  if(!close)return
  // Stream the nearest parked vehicles first, even in a full terminal.
  const dist=([a,b])=>(a-x)**2+(b-z)**2
  slots.sort((a,b)=>dist(a)-dist(b))
  for(let j=0;j<min(slots.length,8);j++)carAt(...slots[j])
  for(const s of [-1,1]){
   const a=u+(w*.5-.82)*s,b=v-d*.5+1.17
   box(a,H,b,1.45,.19,1.68,0xd3c8b4)
   if(near(a,b,85))streetAsset('pay',a,H+.19,b,0)
   box(a,H,b+.82,.16,3.35,.16,slate)
   panel(a,H+2.24,b+.91,3.68,.93,15,2)
   hit(a,b,1.41,1.62)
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
   carAt(p.x,p.z,turn,k%8,clock*v,false,true,500+i*50+k,v)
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

 // Wrap the short ends with a service level, full-height stair cores, a
 // continuous shaded lounge and a roof eave following each terminal profile.
 function endCap(u,V,h,s,j,profile){
  const e=u+170*s,brand=airlines[j]
  if(!near(e,V,842))return
  const close=near(e,V,low?159:215),edge=e+s*2.46
  box(e+s*.82,H,V,1.75,6.11,108,0xa39f9a,stone,27,2)
  box(e+s*1.36,H+5.75,V,3.37,.49,109,brand)
  box(e+s*1.68,H+6.24,V,3.89,.44,110,0xeee2c9)
  side(e+s*.15,H+6.56,V,108,h-6.56,W,glass[j===2?8:1]|terminalSuite|across,5,round((h-6.56)/3.72)/6)
  for(let k=-1;k<=0;k++){
   const a=V+k*63,b=a+63,top=profile(170,k),last=profile(170,k+1)
   quad([e+s*.12,top,a],[e+s*.12,last,b],[e+s*.12,H+h-.2,b],[e+s*.12,H+h-.2,a],0xa0b0b5,vent,7,.76)
   line([e+s*.5,top,a],[e+s*.5,last,b],.46,white)
  }
  for(let k=-6;k<=6;k++){
   const v=V+k*8.32
   box(e+s*.61,H+6.71,v-4.11,1.16,h-6.71,.37,0xeae0d1)
   if(abs(k)===4){
    box(edge,H,v,5.39,h+1.9,10.43,0xb8aba0,stone,2,h/4)
    side(edge+s*2.73,H+.4,v,6.9,h+.86,0xc5d9ea,glass[8]|terminalSuite|across,.5,round(h/3.5)/6)
    box(edge,H+h+1.87,v,5.9,.55,11.02,brand)
    box(edge,H+5.54,v,7.34,.42,10.92,white)
    panel(edge+s*2.81,H+6.7,v,9.47,2.58,j+10,-s)
    if(close){
     hit(edge,v,5.39,10.43)
     for(let q of [-1,1])box(edge+s*2.96,H,v+q*3.68,.54,h+1.81,.46,brand)
     for(let l=1;l<h/3.57;l++)box(edge+s*2.83,H+3.55*l,v,.42,.18,7.42,silver)
    }
    continue
   }
   if(!close)continue
   const service=abs(k)<=2
   side(e+s*1.77,H+.22,v,6.83,4.95,slate)
   side(e+s*1.84,H+.28,v,6.43,4.71,0xc7ced0,service?vent:glass[1]|across|terminalSuite,service?2:.34,service?.64:1/6)
   box(edge,H+5.47,v,1.49,.159,4.47,0xffdea6,solid)
   if(service)for(const n of [-1,1]){
    side(e+s*1.9,H+2.76,v+n*1.55,2.75,.66,0x284650)
    box(edge+s*1.13,H+.08,v+n*3.36,.22,1.32,.22,yellow)
    rect(edge+s*6.61,v+n*3.68,9.21,.097,H+.137,white,paint)
   }
  }
  // Maintenance strip and turning loop stay out of the gate envelopes.
  rect(e+s*14,V,28,112,H+.025,0xaeacad,paving|256,5,18)
  rect(e+s*22,V,9.29,122,H+.042,0xbdbdbc,road|asphalt,1.1,15)
  if(!close)return
  // The road leads back to the apron service lane. A pair of parallel
  // loading bays leaves a full 9 m to pass stationary equipment.
  const aisle=e+s*22
  rect(aisle,V-73,9.29,27,H+.044,0xbdbdbc,road|asphalt,1.1,3.4)
  for(let k=-9;k<=6;k++)rect(aisle,V+k*9,.103,3.93,H+.082,white,paint)
  for(let i of [-1,1])post(e+s*27,V+i*36,H,false,s)
  for(let l=1;l<floor((h-6.56)/3.72);l++)box(e+s*.86,H+6.56+l*3.72,V,1.52,.18,107,0x938e80)
  for(const t of [-1,1]){
   const b=V+16*t,a=e+s*12.93
   rect(a,b,5.15,18,H+.111,0x989895,asphalt|road,.72,2.64)
   for(const q of [-1,1]){
    rect(a+s*q*2.37,b,.123,17.85,H+.141,yellow,paint)
    rect(a,b+q*8.94,4.86,.132,H+.141,white,paint)
   }
   rect(e+s*16.78,b,.177,19,H+.156,0xc94829,paint)
   for(let n=-4;n<=4;n++){
    const pos=V+16*t+n*1.63
    quad([e+s*15.68,H+.151,pos+.18],[e+s*15.68,H+.151,pos+.39],
     [e+s*16.66,H+.151,pos+1.28],[e+s*16.66,H+.151,pos+1.07],white,paint)
   }
   if(!near(a,b,low?86:118))continue
   if(t===-1&&(j+s+3)%3!==0){
    if(streetAsset('tanker',a,H+.116,b-6.48,1))hit(a,b,2.4,12.9)
   }else if(streetAsset('van',a,H+.12,b+1.47*t,t)){
    hit(a,b+1.47*t,2.03,5.31)
    side(a+.963*s,H+.97,b+2.41*t,1.7,.38,brand)
    sign(a+.972*s,H+1.04,b+2.41*t,s*1.6,.24,47,true)
   }
   // Cone triangle on the apron-facing side, outside the travel lane.
   for(let r=-1;r<=1;r++){
    const x=e+s*(14.96-1.2*abs(r)),z=b+t*(6.71+r*.9)
    box(x,H+.128,z,.44,.06,.44,slate)
    rod([x,H+.19,z],[x,H+.93,z],.186,.045,0xef662d,7)
    rod([x,H+.51,z],[x,H+.67,z],.144,.106,white,7)
   }
  }
  // Weather screen over the loading doors, with tapered steel braces.
  box(e+s*5.31,H+5.56,V,7.84,.34,39.61,0xc0c5c6)
  rect(e+s*5.31,V,7.81,39.56,H+5.536,0x7d8a92)
  box(e+s*9.28,H+5.37,V,.26,.39,39.93,brand)
  for(let k=-2;k<=2;k++){
   const b=V+k*8.32
   box(e+s*7,H+5.45,b,1.13,.08,4.3,0xffe1a6,solid)
   line([e+s*1.71,H+8.14,b-3.7],[e+s*8.9,H+5.68,b-3.7],.078,slate)
  }
 }
 // Curbside passenger hall. The external apron is a floor below departures.
 // Furniture is directly behind the window jambs on the traveller's side.
 function passengerBay(q,f,j,k){
  if(!near(q,f,144))return
  const color=airlines[j]
  for(let s of [-1,1]){
   const u=q+s*8.83
   front(u,H+.28,f+.16,12.88,4.82,0xb3a489,cedar,3,1.21)
   front(u,H+1.79,f+.25,9.6,2.36,0x1f2732)
   flights(u,1.91,f+.28,9.26,2.14,s>0?1:0)
   rect(u,f+1.18,12.84,2.21,H+.198,0xcbb799,paving|solid,2,.53)
   rect(u,f+1.18,12.84,2.21,H+5.26,0xfff1ca,solid)
   box(u,H+.21,f+1.2,11.29,.91,.72,0x9c846c,cedar)
   box(u,H+1.14,f+1.2,11.42,.123,.86,0xd9d7d6)
   for(let n=-2;n<=2;n++){
    const x=u+n*2.23
    box(x,H+1.24,f+1.23,.72,.42,.12,slate)
    box(x,H+4.03,f+1.56,1.96,.84,.15,color)
    if(near(x,f,80))panel(x,H+4.1,f+1.655,1.83,.69,j+10,2)
    if(n%2===0)box(x,H+5.18,f+1.44,1.98,.087,.33,0xffe6ae,solid)
   }
   // In front of the desks, behind the glazed wall. Alternate ticket
   // machines, queue belts and carry-on baggage by terminal and pier.
   if(near(u,f,72)){
    const row=(Math.abs(k*7+j*5+(s>0?1:0)))%3
    for(let o of [-1,1]){
     const a=u+o*3.5, d=f+1.975
     if(row===0){
      box(a,H+.214,d,.52,1.21,.38,silver)
      box(a,H+1.35,d,.62,.57,.33,slate)
      front(a,H+1.41,d+.175,.51,.44,0x76cde8,solid)
      box(a,H+1.2,d+.19,.36,.075,.076,slate)
     }else if(row===1){
      for(let t of [-1,1]){
       box(a+t*1.56,H+.2,d,.24,.047,.25,slate)
       box(a+t*1.56,H+.25,d,.052,.94,.052,silver)
      }
      box(a,H+1.075,d,3.14,.089,.028,color)
     }else{
      box(a,H+.23,d,.51,.65,.36,o>0?0x865047:0x234958)
      box(a+.06,H+.245,d+.188,.32,.45,.03,slate)
      for(let t of [-1,1])box(a+t*.1,H+.835,d,.029,.43,.034,silver)
      box(a,H+1.25,d,.25,.054,.049,slate)
     }
    }
   }
   box(q+s*2.16,H+.16,f+1.23,.31,4.96,2.43,color)
  }
  box(q,H+.16,f+.37,4.15,4.93,.55,slate)
  front(q,H+.27,f+.66,3.87,3.32,W,glass[1]|terminalSuite,1/6,1/6)
  box(q,H+.17,f+.73,.092,3.68,.12,silver)
  sign(q,H+4.14,f+2.39,-8.13,.93,53)
 }
 function baggageDoors(q,b){
  for(let s of [-1,1]){
   const a=q+s*1.52
   front(a,H+.29,b,2.85,3.7,0x7c8c96,vent,.96,.65)
   box(a,H+.46,b-.72,2.86,.37,1.5,slate)
   box(a,H+.81,b-.72,2.48,.09,1.44,0x171720)
   if(near(a,b,91)){
    for(let r of [-1,1])box(a+r*1.35,H+.85,b-.74,.11,.17,1.43,silver)
    box(a,H+.9,b-.54,1.35,.49,.91,s<0?0x8c5947:0x345161)
   }
  }
  sign(q,H+4.26,b-.039,6.63,.74,52)
 }
 function curbRoof(q,floor,k,close,color){
  // Smooth sectors share identical heights at the joins between bays.
  const rise=t=>6.66+1.16*cos((k+t)*PI)
  const count=close?8:2
  for(let n=0;n<count;n++){
   const a=n/count-.5,b=(n+1)/count-.5
   const A=rise(a),B=rise(b),l=q+a*30,r=q+b*30
   const p=(x,y,d)=>[x,H+y,floor+d]
   quad(p(l,A,-5.51),p(r,B,-5.51),p(r,B+.61,6.72),p(l,A+.61,6.72),0xe0e1da)
   quad(p(l,A+.61,6.72),p(r,B+.61,6.72),p(r,B+.24,6.72),p(l,A+.24,6.72),color)
   if(!close)continue
   quad(p(l,A-.4,-5.51),p(r,B-.4,-5.51),p(r,B+.23,6.72),p(l,A+.23,6.72),0xe3d4bb,cedar,.75,2)
   line(p(l,A+.2,6.75),p(r,B+.2,6.75),.073,0xffdda2,solid)
   if(n%2===0)line(p(l,A-.48,-5.58),p(l,A+.16,6.73),.09,0xd8dbd9)
   if(n%4===1)line(p(l,A-.43,-5),p(l,A+.11,5.97),.081,0xffe5bc,solid)
  }
  if(!close)return
  box(q,H,floor,.55,rise(0)-.16,.47,slate)
  for(const n of [-1,1]){
   const top=rise(n*.36)
   rod([q,H+3.58,floor],[q+n*10.8,H+top+.23,floor+5.87],.16,.12,0xf4eee4,7)
  }
  if(near(q,floor,105)){
   hit(q,floor,.56,.48)
   const lifted=near(q,Z+425,88)
   for(let s of [-1,1]){
    const a=q+s*11.87
    if(lifted&&k%2===0)streetAsset('kiosk',a,H+6.86,Z+423.63,0)
    if(k%2===0){
     box(a,H+.15,floor+4.13,.62,1.08,.58,0x35434b)
     box(a,H+.94,floor+4.13,.64,.09,.61,color)
    }else if(k!==-1&&k!==1&&s>0)streetAsset('shelter',a,H+.182,floor+3.52,0)
   }
  }
 }
 // The terminal forecourt has two parallel curbside levels. A lower
 // pickup lane looks under cantilevered bays and roof trusses.
 const airlines=[0x376c7a,0x1e566f,0x395271,0x29615b,0x75524a]
 function terminal(u,j,skyline=false){
  const V=Z+365,h=[19,22,29,24,16][j],color=airlines[j]
  const wall=V+54,close=near(u,wall,615),mid=near(u,V,1410)
  const frontage=340
  // The apron and passenger elevations occlude one another from street
  // height. Allow a full cache radius plus the chase camera before hiding
  // the reverse wall, and never use this test when the pilot can see over it.
  const airside=!!Dispatch.plane||z<V+32
  const landside=!!Dispatch.plane||z>V-32
  const detail=low?232:ultra?397:323
  const profile=(d,f)=>{
   const t=abs(d)/170
   return H+h+[
    4.93*(1-t*t),4.71*abs(cos(d*.019)),9.5*(1-t*t),2.4+2.2*cos(d*.054),6*t*t
   ][j]+f*f*(j===4?2.7:1.4)
  }
  const wing=(d,f)=>[u+d,profile(d,f),V+f*63]
  // The five rooflines stay visible from the opposite shoreline. Reuse
  // the full terminal profile here so the silhouettes agree during flight.
  if(skyline){
   box(u,H,V,340,h,108,0xd4e2e4,glass[j===2?8:1],14,round(h/3.68)/6)
   const n=j===3?10:6
   for(let i=0;i<n;i++){
    const a=340*i/n-170,b=340*(i+1)/n-170
    for(const k of [-1,1]){
     const p=wing(a,k),q=wing(b,k)
     quad(p,q,wing(b,0),wing(a,0),k<0?0xbcc7cb:white)
     quad(p,q,[q[0],H+h,q[2]],[p[0],H+h,p[2]],0x71939d)
    }
   }
   return
  }
  structure(u,V,frontage,108,h,0xd4e2e4,glass[j===2?8:1]|terminalSuite,14,round(h/3.68)/6)
  for(const s of [-1,1])endCap(u,V,h,s,j,profile)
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
     if(near(link,end,detail))for(let t=0;t<=42;t+=6)box(link+k*2.67,H+3.67,end+t,.16,3.44,.24,white)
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
    if(airside&&near(q,e,detail))for(let n=-2;n<=2;n++){
     const a=q+n*5.78
     front(a,H+.13,e-2.19,4.96,4.73,0x172d43)
     front(a,H+.33,e-2.23,4.53,4.15,0x97a6b1,n===0?vent:glass[5],n===0?1:.34,n===0?.81:1/6)
     if(!n&&near(a,e,168))baggageDoors(a,e-2.31)
     box(a,H+5.63,e-3.71,3.86,.14,.19,0xffe8b8,solid)
     box(a-2.61,H,e-2.7,.22,1.23,.24,0xffb536)
     line([a,H+6.81,e-.76],[a,H+h-2.17,e-.76],.153,silver)
    }
   }

   if(!landside||!close)continue
   // Sloped glass entry above the concourse. The lower doors are divided
   // by metal stiles and pull handles instead of a single tinted wall.
   const point=(o,y,z)=>[q+o,H+y,wall+z]
   quad(point(-15.47,h,5.6),point(15.47,h,5.6),point(15.47,7,1),point(-15.47,7,1),0xd9e5eb,glass[j===2?8:1]|terminalSuite,1.5,round((h-7)/3.65)/6)
   box(q,H+h-.36,wall+4.8,30.97,.69,2.37,white)
   const doors=near(q,wall,144)
   if(doors)passengerBay(q,wall,j,b)
   else box(q,H+.16,wall+1.26,30.81,5.66,2.03,0x244052)
   box(q,H+6.06,wall+3.38,30.98,.68,7.32,0xb9bebc)
   box(q,H+5.91,wall+5.22,26,.15,.31,0xffecc2,solid)
   if(!near(q,wall,detail))front(q,H+.49,wall+2.34,30.81,4.65,0xc3d1d7,glass[6],1.5,1/6)
   else for(let m=-4;m<=4;m++){
    let f=m*3.41
    line(point(f,7,1.13),point(f,h,5.79),.104,white)
    if(!doors)front(q+f,H+.49,wall+2.34,3.16,4.65,0xc3d1d7,glass[6]|terminalSuite,1/6,1/6)
    else box(q+f+1.62,H+.19,wall+2.34,.13,5.64,.24,slate)
    front(q+f,H+2.05,wall+2.38,3.16,.121,white)
    if(abs(m)===1&&abs(q-x)<315){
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
   const curb=landside&&near(q,floor,detail)
   curbRoof(q,floor,k,curb,color)
   if(!curb){
    if(mid)box(q,H,floor,.55,6.1,.47,slate)
    continue
   }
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
   if(near(q,Z+426,144)){
    const strip=Z+421.2
    front(q,H+7.04,strip+1.67,28.63,5.41,0xe8dfc8,stone,7,1.37)
    for(const s of [-1,1]){
     front(q+8.63*s,H+7.27,strip+1.81,10.29,2.38,0xabbdbd,glass[1]|terminalSuite,.5,1/6)
     if(k%2===0)flights(q+8.63*s,9.74,strip+1.9,9.72,2.15,0)
     else front(q+8.63*s,H+9.74,strip+1.9,10.33,2.15,0xbbd8e2,glass[1]|terminalSuite,.5,1/6)
     box(q+s*1.24,H+6.87,strip+1.9,2.47,3.23,.21,0x334351)
     front(q+1.24*s,H+7,strip+2.05,2.3,2.94,W,glass[5]|terminalSuite,1/6,1/6)
     box(q+s*.27,H+7.77,strip+2.12,.074,.91,.08,silver)
    }
    box(q,H+10.47,strip+1.98,7.16,1.35,.36,color)
    sign(q,H+10.65,strip+2.22,-6.84,.97,53)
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
 function garageForecourt(u,j,close){
  const v=Z+491,accent=airlines[j]
  // Terraces replace bare strips between the rail line and arrivals.
  // Both drives remain 15 m clear including the GPS path to the chargers.
  for(const s of [-1,1]){
   const a=u+63*s
   rect(a,v,109,26,H+.031,0xcfc5b9,paving|256,17,4)
   rect(a,v+11,108,3,H+.043,0x766858,cedar,17,.7)
   for(let k=0;k<4;k++){
    const t=u+s*(19.85+k*26.1)
    box(t,H+.074,v-7.51,21.41,.43,4.18,0xc8bdb1)
    box(t,H+.43,v-7.51,20.89,.75,3.48,0x59783c,hedging,8,2)
    if(k>1)treeAt(t,v-7.51,8.1)
    if(close){
     for(let r of [-1,1])box(t+r*6.8,H+.25,v-10.13,5.3,.35,.86,0xa77f65,cedar,3,1)
     box(t,H+.16,v-9.55,16.2,.16,.18,0xffdfa4,solid)
    }
   }
   if(!close)continue
   for(const t of [-1,1]){
    const b=Z+(t<0?505:605)
    // Gate cameras, upright arms and ticket controls sit at the edge.
    box(u+8.66*s,H,b,1.39,.23,6.27,0xb3b1a4)
    box(u+8.66*s,H+.2,b,.5,.97,.71,accent)
    box(u+8.66*s,H+1.16,b,.63,.28,.84,slate)
    box(u+8.66*s,H+1.15,b-t*.65,.13,3.11,.13,white)
    for(let k=0;k<4;k++)box(u+8.66*s,H+1.61+k*.68,b-t*.65,.154,.32,.16,0xd45837)
    hit(u+8.66*s,b,1.44,6.16)
    if(near(u,b,79)&&t===-s)streetAsset('pay',u+8.69*s,H+.23,b+1.97*t,t<0?2:0)
   }
   const b=Z+489
   const pt=(x,z)=>[u+x*s,H+.119,b+z*s]
   rect(u+3.5*s,b,.21,4.39,H+.112,white,paint)
   tri(pt(2.75,1.47),pt(4.25,1.47),pt(3.5,3.05),white,paint)
   for(let i=0;i<3;i++){
    const e=u+s*(10.15+1.58*i)
    rect(e,Z+481,.7,4.01,H+.127,white,paint)
   }
  }
  if(close)for(let i=-7;i<=7;i++)rect(u+i*.95,v+5.44,.47,3.37,H+.122,white,paint)
 }
 // The rail footbridges terminate in lift cores at both kerbs. Previously
 // the passages hung in mid-air over the rightmost arrivals lane.
 function linkWalk(a,b,length,width,y,c){
  box(a,H+y,b,width,.86,length,slate)
  box(a,H+y+.79,b,width-.24,3.18,length,0xb7d2df,glass[1],length/23,1/6)
  box(a,H+y+3.91,b,width+.38,.41,length,white)
  if(!near(a,b,265))return
  for(const s of [-1,1]){
   const e=a+s*width*.5
   box(e,H+y+.13,b,.16,.51,length,c)
   box(e,H+y+.68,b,.12,.108,length,0xffe6a6,solid)
   const n=ceil(length/5)
   for(let k=0;k<n;k++){
    const v=b-length*.5+length*k/n
    line([e,H+y+.82,v],[e,H+y+4.06,v],.1,silver)
    line([e,H+y+.84,v],[e,H+y+4,v+length/n],.087,silver)
   }
  }
  rect(a,b,width,length,H+y-.021,0xc5c9ca,vent,2,length/9)
  for(let k=-1;k<=1;k++)box(a+width*k*.32,H+y-.065,b,.131,.037,length,0xffe6ae,solid)
 }
 function platformLink(u,k,c){
  const a=u+30*k,v=Z+452
  linkWalk(a,Z+469.5,32,7.16,10.64,c)
  linkWalk(u+37*k,Z+501.54,10.48,6.42,10.58,c)
  box(a,H+.14,v,7.26,15.83,6.82,c)
  box(a,H+15.93,v,7.74,.46,7.23,white)
  hit(a,v,7.26,6.82)
  if(!near(a,v,315))return
  front(a,H+.4,v+3.47,6.24,10.09,0xc5d0d2,glass[1]|terminalSuite,.5,.5)
  front(a,H+.27,v+3.59,3.35,3.11,slate)
  front(a,H+.36,v+3.62,3.07,2.87,0x908a78)
  front(a,H+.36,v+3.66,.04,2.87,slate)
  sign(a,H+3.71,v+3.54,-6.21,.92,49)
  for(const q of [-1,1]){
   side(a+3.65*q,H+.39,v,6.27,15.18,0xceced0,glass[1]|terminalSuite|across,.5,4/6)
   box(a+3.64*q,H,v+3.31,.38,15.98,.36,white)
   box(a+3.64*q,H,v-3.31,.38,15.98,.36,white)
  }
 }
 function garage(u,j){
  const v=Z+555,nearby=near(u,v,low?315:414),close=near(u,v,203)
  // The first deck clears tall vehicles along the GPS through-lane.
  // Ground parking, chargers and the service bay are accessible from both sides.
  rect(u,v,237,98,H+.024,0xafafae,paving|256,32,16)
  box(u,H+5.4,v,208,13.6,67,0x434750)
  if(near(u,v,390))garageForecourt(u,j,close)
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
        if(abs(pos-u)<59&&abs(b-z)<60&&abs(pos-x)<62&&E.size()<1690000)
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
    rect(u,v,234,93,y-.035,0x7c7a79)
    if(a<4)for(const side of [-1,1]){
     const z=v+46.27*side
     box(u,y+.53,z,234,.72,.41,0xcac3b8)
     box(u,y+1.52,z,234,.118,.17,slate)
     box(u,y+1.28,z,234,.091,.145,airlines[j])
     if(close)for(let k=-5;k<=5;k++){
      const e=u+20*k
      box(e,y+3.24,z-side*4.08,7.65,.14,.57,0xffedb9,solid)
      box(e,y+.53,z-side*5.37,.61,3.13,.61,0xb0b1b4)
     }
    }
   }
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
    box(a,H,v+46,.83,19.62,.89,0xd7cdbd)
    if(abs(k)%3!==0)for(let q=0;q<3;q++)box(a+q*2,H,v-47.73,.45,19.67,2,0x879693)
   }
   for(let k of [-1,1]){
    const a=u+k*37
    box(a,H,v-47.14,15,22.18,6,airlines[j]);hit(a,v-47.14,15,6)
    front(a,H+.21,v-50.2,11.6,21,0xc0d3e5,glass[1]|terminalSuite,.66,1)
    box(a,H+22.13,v-47,15.47,.48,6.61,white)
    if(close)for(const d of [-1,1]){
     box(a+d*4.7,H+.16,v-50.24,.25,22,.47,white)
     box(a+d*3.2,H+.19,v-50.34,2.72,3.62,.18,slate)
     front(a+d*3.2,H+.24,v-50.45,2.53,3.36,0xa4a5a2)
     front(a+d*3.2,H+.24,v-50.5,.069,3.36,slate)
    }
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
   const visible=carAt(u,v,d*PI/2,n%8,travel,false,false,800+i*50+n,d===1?11:10.7)
   if(visible&&n%4===1)box(u,H+1.58,v,.67,.23,.42,0xffc531,solid)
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
 // The towers sit on a public podium with a 16 m open reception bay.
 // All elevations keep the same silhouette. Only fins, rails and fixtures
 // drop away before the full airport transitions to the skyline mesh.
 function hotelTower(a,b,w,d,levels,accent,stonework,skin){
  const top=H+10.45+levels*3.58,nearby=near(a,b,690)
  const surf=glass[skin]|terminalSuite
  for(let s of [-1,1]){
   front(a,H+10.42,b+s*d/2,w,top-H-10.42,W,surf,round(w/3.86)/6,levels/6)
   side(a+s*w/2,H+10.42,b,d,top-H-10.42,W,surf|across,round(d/3.96)/6,levels/6)
   // Deep, continuous piers and lift cores frame the curtain wall.
   const e=a+s*(w*.5-.82)
   box(e,H+10,b+s*(d*.5-5.18),4.72,top-H-8.92,12.9,stonework,stone,1.6,levels)
   box(e,H+10,b+s*(d*.5+1.39),1.8,top-H-8.09,.44,accent)
   if(nearby){
    box(e,H+10,b+s*(d*.5+1.64),.15,top-H-8.18,.1,0xf8d187,solid)
    box(e+s*2.42,H+10,b+s*(d*.5-5.2),.13,top-H-8.36,4.05,0x726e62,vent,1,levels)
   }
  }
  box(a,top,b,w+1.66,.82,d+1.66,stonework)
  box(a,top+.8,b,w+.39,.42,d+.39,accent)
  box(a,top+1,b,w*.59,3.14,d*.56,slate,vent,4,.9)
  box(a,top+4.14,b,w*.61,.35,d*.58,0xc2c4bf)
  if(!nearby)return
  if(near(a,b,137)&&E.size()<1667000)streetAsset('hvac',a-1.63,top+4.5,b+.8)
  // Recessed upper lounge, visible service plant and lighted roof edge.
  for(let s of [-1,1]){
   const X=a+s*(w/2+.31),V=b+s*(d/2+.32)
   box(X,top-.43,b,.29,.26,d,accent)
   box(a,top-.43,V,w,.26,.29,accent)
   box(a,top-.12,V,w,.088,.12,0xffe0a4,solid)
   box(a+s*w*.365,top+1.27,b,2.71,2.03,7.06,0xc1c7c5)
   for(let k of [-1,1])disc(a+s*w*.365,b+k*1.73,1.09,1.09,top+3.32,slate,0,10)
   // Two staggered banks of private terraces with low metal railings.
   for(let l=1;l<levels;l++){
    const y=H+10.46+l*3.58
    const x=a-s*w*.245
    box(x,y,V+s*.72,w*.36,.28,2.1,stonework)
    box(x,y+1.24,V+s*1.66,w*.36,.082,.096,accent)
    front(x,y+.31,V+s*1.65,w*.36,.52,0x729099)
    if(near(x,V,237))for(let j=-2;j<=2;j++)line([x+j*w*.087,y+.13,V+s*1.68],[x+j*w*.087,y+1.28,V+s*1.68],.039,slate)
   }
   for(let k=-3;k<=3;k++){
    const x=a+k*w*.119,z=b+k*d*.119
    if(k*s>=0)box(x,H+10.46,V,.25,top-H-10.46,.9,stonework)
    if(k*s<2)box(X,H+10.46,z,.66,top-H-10.46,.27,stonework)
   }
  }
 }
 function courtGarden(u,v,r){
  // Stone basin, a raised reflecting pool, central jets and a clipped edge.
  disc(u,v,r,11,H+.111,0xc4b9ab,paving,36)
  disc(u,v,r-1.3,9.76,H+.119,0x8eb565,lawn,36)
  disc(u,v,14.91,6.42,H+.137,0xd5c7b4,paving,32)
  shell([[H+.13,14.1,5.82,u,v],[H+.74,14.1,5.82,u,v],[H+.82,14.36,5.92,u,v]],0xc5b8a7,28)
  disc(u,v,14.36,5.92,H+.821,0xf0e8ca,0,28)
  disc(u,v,13.86,5.43,H+.842,0x4396a2,lagoon,28)
  hit(u,v,25,9.17)
  if(!near(u,v,295))return
  for(let s of [-1,1]){
   for(let k=0;k<3;k++){
    const a=u+s*(18+k*8)
    treeAt(a,v,8.6+k*.9,true)
    box(a,H+.14,v,7.8,.75,6,0x638042,hedging,3,2)
    for(let q of [-1,1])box(a,H+.14,v+q*3.28,6,.45,.61,0xc9b186,cedar)
   }
   for(let j=-3;j<=3;j++){
    const x=u+j*3.05
    const p=k=>[x,H+.85+sin(k*PI/7)*(j===0?1.42:.8),v+s*(.54+k*.32)]
    for(let k=0;k<7;k++)line(p(k),p(k+1),.015,0xc3d6dc)
   }
  }
 }
 function landmark(X,s,skyline=false){
  const u=X+s*1650,v=Z+317,f=v-32,rear=v+34
  if(skyline||!near(u,v,1910)){
   box(u,H,v+1,108,10.5,66,0xd8cfb8,glass[6],4.5,.5)
   box(u+s*22.5,H+10.45,v+4,45,(s<0?13:10)*3.58+1,41,0xd1d7dc,glass[s<0?1:8],2,2)
   box(u-s*23,H+10.45,v-6,36,(s<0?7:9)*3.58+1,32,0xded0b7,glass[7],1.5,1.33)
   return
  }
  const ink=s<0?0x294043:0x363746,rock=s<0?0xe8d6b2:0xe1d7ca
  const detail=near(u,v,311),nearby=near(u,v,742)
  const bronze=s<0?0xae7e4b:0x846053
  rect(u,v,344,167,H+.013,0xc9c3b7,paving|256,63,31)
  // The podium is deliberately hollow at the centre. This lets a driver
  // see the imported furniture through the lobby doors without z fighting.
  hit(u,v+1,108,66)
  box(u,H+5.14,v+1,108,5.19,66,0xd0d5cc,glass[6]|terminalSuite,4.5,1/6)
  box(u,H,v+7.5,108,5.13,53,ink)
  for(const q of [-1,1])box(u+q*31.12,H,v-25.47,45.76,5.14,13.05,ink)
  box(u,H+9.85,v+1,111,.77,69,rock)
  box(u,H+9.58,v+1,110.96,.3,68.97,ink)
  hotelTower(u+s*22.5,v+4,45,41,s<0?13:10,ink,rock,s<0?1:8)
  hotelTower(u-s*23,v-6,36,32,s<0?7:9,bronze,rock,7)
  box(u-s*2.55,H+10.52,v,12,18.19,19,0x867667,stone,3,4)
  if(!nearby)return
  // Stay open all the way to the through street. The upper ramp starts
  // south of this loop. No vehicle lane crosses a surface parking stall.
  const approach=[[u-s*200,f-9],[u+s*145,f-9],[u+s*168,f-10],[u+s*188,f-17],[u+s*196,f-17]]
  ribbon(approach,12.7,H+.092,tar,asphalt|road)
  ribbon(approach,.156,H+.104,yellow,paint)
  boulevard(u,v+60,150,12)
  for(const q of [-1,1]){
   const a=u+q*71
   boulevard(a,v+8,12,110)
   boulevard(a,v-64,12,40)
   rect(a,f-9,13,13,H+.119,tar,asphalt|road,1.63,1.63)
   rect(a,v+60,12,12,H+.106,tar,asphalt|road)
   rect(a,Z+233,12,10,H+.11,tar,asphalt|road)
   rect(a,Z+234,9,.14,H+.122,yellow,paint)
   // Side entries and parking. Keep a full lane clear along the curb.
   surfaceLot(u+q*116,v+11,4,19)
   boulevard(u+q*117,v-28,85,10)
   boulevard(u+q*156,v+10,10,78)
   for(let j=0;j<4;j++){
    const b=v-13+16*j
    rect(u+q*81,b,22,6,H+.075,tar,asphalt|road,3,.85)
    rect(u+q*151,b,12,6,H+.075,tar,asphalt|road,1.4,.85)
   }
   garden(u+q*115,v-62,65,21)
   garden(u+q*115,v+55,66,10)
   post(a+q*7.84,v+49,H,false,q)
   post(a+q*7.84,v-50,H,false,q)
  }
  courtGarden(u,v-66,43)
  // Covered valet lane. Recessed timber soffit and separate lamps below it.
  box(u,H,f-2.67,110,.25,5.46,0xcbbfae,paving,34,1.4)
  box(u,H+.13,f-5.36,107,.17,.23,0xdca63b)
  box(u,H+5.02,f-8,35,.54,16.41,ink)
  box(u,H+5.53,f-8,35.54,.24,16.84,bronze)
  rect(u,f-8,34.94,16.37,H+5.01,0xb3896b,cedar,9,4)
  box(u,H+4.92,f-16.23,35,.12,.09,0xffdd9c,solid)
  box(u,H+5.74,f-.4,29,3.37,1.1,rock)
  box(u,H+5.86,f-1.03,27.85,2.87,.38,ink)
  sign(u,H+6.02,f-1.24,25.1,2.47,45)
  // Freestanding fins and cap over the sky lounge. Keep the hotel name
  // to one floor instead of a billboard over several floors of guest rooms.
  const crown=H+10.45+(s<0?13:10)*3.58
  box(u+s*22.5,crown+1,v-14.32,26,2.93,1.33,ink)
  sign(u+s*22.5,crown+1.23,v-15.01,24,2.43,45)
  box(u+s*44,crown+1,v+5,1.21,2.93,25,ink)
  sign(u+s*44.63,crown+1.22,v+5,s*23,2.37,45,true)
  for(const q of [-1,1]){
   const e=u+q*54
   box(e+q*2,H,v+1,4,.25,67,0xe3d3ba,paving,1,15)
   box(e+q*4,H+5.53,v+1,8.27,.59,67.41,ink)
   box(e+q*4,H+6.06,v+1,8.42,.22,67.52,bronze)
   rect(e+q*4,v+1,8.25,67.39,H+5.51,0xbf9982,cedar,2,17)
   box(e+q*8.14,H+5.42,v+1,.16,.13,67,0xffe8b3,solid)
   box(e+q*.31,H+6.41,v+1,.92,2.89,24.56,ink)
   sign(e+q*.79,H+6.7,v+1,q*22.42,2.27,45,true)
   for(let j=-5;j<=5;j++){
    const b=v+1+j*5.94
    side(e+q*.066,H+.34,b,5.65,4.76,0xe4d5b6,shop,1,.97)
    box(e+q*.47,H,b-2.83,.84,9.67,.39,rock,stone,.33,2)
    if(!detail)continue
    box(e+q*1.33,H+5.32,b,1.23,.15,.35,0xffde95,solid)
    box(e+q*.15,H+.26,b,.28,4.86,.12,bronze)
    side(e+q*.17,H+3.77,b,5.69,.13,ink)
    if(j%2===0){
     box(e+q*7.43,H,b,.45,5.64,.45,bronze)
     hit(e+q*7.43,b,.43,.43)
     box(e+q*7.43,H+.23,b,1.23,.63,5.53,rock)
     box(e+q*7.43,H+.82,b,1.02,.75,5.23,0x578842,hedging,2,1)
    }
   }
   const a=u+q*14.76
   for(const b of [f-2.22,f-16]){
    box(a,H,b,1,5.09,.88,rock,stone,.28,1.17)
    box(a+q*.52,H,b,.17,5.08,.93,bronze)
    hit(a,b,1,.88)
   }
   for(let j=0;j<4;j++){
    const t=u+q*(14.15+11.26*j)
    front(t,H+.27,f-.05,10.96,4.76,W,shop,1,1)
    box(t,H+5.14,f-1.29,11.42,.31,2.78,bronze)
    box(t+5.54*q,H+.17,f-.21,.44,9.51,.67,rock,stone,.2,2)
    if(detail)for(let k=-1;k<=1;k++){
     box(t+k*2.74,H+.17,f-.22,.126,4.99,.26,ink)
     box(t+k*2.74,H+4.97,f-1.77,1.36,.1,.17,0xffdfa7,solid)
    }
   }
   box(u+q*8.19,H,f-.16,.63,5.27,.81,bronze)
   box(u+q*4.78,H,f-.07,.124,5.08,.164,ink)
   box(u+q*2.06,H,f-.064,.16,4.89,.16,ink)
   for(let j=0;j<3;j++){
    const x=u+q*(22.45+j*10.45)
    garden(x,f-19.42,8.1,3.6)
    garden(x,rear+10,9,9)
   }
   post(u+q*41,f-21,H,true,-1)
   garden(u+q*13,rear+11,13,9)
   for(let j=0;j<6;j++){
    const a=u+q*(4.44+8.98*j)
    front(a,H+.32,rear+.09,8.69,4.72,W,shop,1,1)
    box(a,H+5.18,rear+1.28,9,.55,2.86,bronze)
    box(a+q*4.31,H,rear+.3,.45,9.63,.79,rock)
    if(detail)box(a,H+.25,rear+.18,.12,4.88,.26,ink)
   }
  }
  if(!detail)return
  // The entrance faces the loop. Wall finishes line up with the desk and
  // lounge columns of the imported room, whose local origin is the sill.
  rect(u,f+5.94,16.38,12.21,H+.23,0xccbea6,paving,4,3)
  rect(u,f+6.04,16.37,12.46,H+5.092,0x806451,cedar,5,3)
  front(u,H+.32,f+12.46,16.44,4.78,0xe6cfab,cedar,4,1)
  if(near(u,f,115)){
   streetAsset('lobby',u,H+.268,f+.08,2)
   // Timber lift surrounds and a low, indirectly lit desk plinth.
   front(u,H+.29,f+12.007,16.12,4.82,0xc3996c,cedar,4,1)
   front(u,H+.51,f+11.966,6.85,4.03,ink,stone,2,1)
   front(u,H+.31,f+9.373,5.97,.91,0x956c46,cedar,2,.5)
   front(u,H+.38,f+9.345,5.98,.069,0xffdfa5,solid)
   front(u,H+1.29,f+9.34,6.08,.087,0xe2b372)
   for(const n of [-1,1]){
    const a=u+n*5.54
    front(a,H+.3,f+11.952,2.51,3.12,ink)
    front(a,H+.34,f+11.917,2.24,2.96,0xae9781)
    front(a,H+.34,f+11.89,.038,2.96,ink)
    front(a,H+3.57,f+11.916,.78,.12,0xffd383,solid)
    for(let k=0;k<6;k++){
     const x=u+n*(3.49+k*.124)
     front(x,H+.28,f+11.88,.068,4.36,bronze)
     front(x+n*3.56,H+.28,f+11.88,.068,4.36,bronze)
    }
    box(u+n*4.83,H+4.56,f+6.01,6.2,.44,12.07,0xa88056,cedar,3,3)
    box(u+n*1.72,H+4.44,f+6.02,.144,.107,12.02,0xffdda1,solid)
    for(let k=0;k<3;k++){
     const x=u+n*(.49+k*.86),b=f+6.19+k*.43,y=H+3.32+k*.26
     line([x,y,b],[x,H+5.13,b],.035,ink)
     box(x,y-.09,b,.5,.16,.5,0xffd9a0,solid)
    }
   }
  }
  front(u,H+2.66,f+11.937,5.94,.84,0xefe2bb)
  sign(u,H+2.75,f+11.916,5.72,.65,45)
  for(let k=-2;k<=2;k++){
   box(u+k*7.22,H+4.93,f-8,.105,.12,14.81,0xffe8b6,solid)
   box(u+k*7.22,H+4.83,f-4,1.2,.14,.35,0xffd68c,solid)
  }
  box(u,H+3.48,f-.12,16.48,.29,.32,ink)
  for(const q of [-1,1]){
   box(u+q*3.53,H+.32,f-.21,.069,3.33,.15,bronze)
   box(u+q*2.3,H+1.22,f-.29,.083,1.41,.16,0xe6c27c)
   front(u+q*5.14,H+1.73,f-.18,6.11,.09,0xebdfc7)
   for(let j=0;j<5;j++){
    const a=u+q*(3.42+2.12*j)
    box(a,H+.16,f-4.77,.22,1.02,.22,ink)
    box(a,H+1.14,f-4.77,.237,.1,.24,0xffebae,solid)
   }
   const a=u+q*21.68
   if(near(a,f,98)){
    for(let j=0;j<8;j++)rect(a,f-6.55-j*1.32,3.21,.68,H+.142,white,paint)
    streetAsset('shelter',u+q*33.58,H+.254,f-2.12,2)
   }
   if(near(a,f,147))carAt(u+q*43.14,f-7.11,q*PI*.5,q<0?5:2)
   for(let j=0;j<4;j++){
    const a=u+q*(25+6*j)
    box(a,H+.33,rear+3.11,2.62,.47,.7,0x96684c,cedar)
    box(a,H+.72,rear+3.39,2.62,.61,.17,0x72503c,cedar)
   }
  }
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
  landmark(X,s)
  if(!near(u,Z+377,810))return
  const side=i?1:-1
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
   if(!near(u,b,746)){
    box(u,H+10.53,b-4.69,102,1.36,5.48,0xa9afbc)
    box(u,H+14.5,b-1,104,2.51,15.4,0xa8b2aa)
    for(let q of [-1,1]){
     box(u+30*q,H+10.64,Z+469.5,7.16,4.09,32,0x8a9aa4)
     box(u+30*q,H,Z+452,7.26,16.29,6.82,c)
    }
    continue
   }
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
    platformLink(u,k,c)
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
 return {init,rail,train,boulevardEdges,controlTower,airportLife,access,terminal,garage,elevation,panel,gantry,post,parkway,boulevard,garden,surfaceLot,crossing,landmark}
}
