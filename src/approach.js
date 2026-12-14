// Landside circulation and the airport parkway. All deck samples are also
// used by the camera and suspension. Heights are absolute, including ramps.
function makeApproach({hit,treeAt,carAt,structure,disc}){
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
 function parkway(X,i){
  const V=Z+116,sign=i?1:-1
  boulevard(X,V,4700,20,true)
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
   boulevard(u,Z+385.5,20,539,true)
   for(const k of [116,436,465,655])crossing(u,Z+k,20,k===465)
   if(near(u,Z+328,670)){
    if(s===sign)gantry(u,Z+385,0,2,3)
    for(let j=0;j<11;j++)for(let t of [-1,1]){
     const b=Z+151+j*43
     if(abs(b-Z-268)<22||abs(b-Z-442)<39)continue
     post(u+t*10.37,b,H,false,t)
     garden(u+t*21,b,10,34)
    }
   }
  }
 }

 return {init,access,elevation,panel,gantry,post,parkway,boulevard,garden,surfaceLot,crossing}
}
