let clock=0,rain=false,traffic=true,walkers=true,movers=[],people=[],fleet=[],localTraffic=[]
const lights=axis=>{let t=(clock+axis*12)%24;return t<8.8?0:t<10.6?1:2}
const carColors=[0x414955,0x993734,0x43819d,0xccc6bd,0xe6a323,0x29323d,0xc9cdcc,0x194244]
function makeTraffic(){
 trafficHardware()
 for(let detail of [true,false])for(let [i,c] of carColors.entries())for(let braking of [false,true]){
  let start=E.size();sedan(0,0,c,1,braking,detail);fleet.push([start,E.size()])
 }
 // Each boulevard is a loop with a semicircular turn at either end.
 function lane(axis,base,start,end,offset,density,limit){
  let length=end-start,total=2*(length+PI*offset)
  for(let i=0;i<density;i++){
   let p=(i+rnd()*.65)*total/density
   let b={axis,base,start,end,offset,p,total,length,v:limit*.8,limit:limit*(.91+.13*rnd()),color:floor(rnd()*carColors.length),stopAt:null,wait:0,cleared:null}
   if(!axis&&base===0&&i===0)b.p=245
   locate(b);if(hypot(b.x-2.5,b.z-31)<19){b.p+=37;locate(b)}movers.push(b)
  }
 }
 for(let i=-5;i<=5;i++)lane(0,i*84,-588,i?168:1020,i?2.36:2.55,i?7:12,13)
 for(let i=-6;i<2;i++)lane(1,i*84,-504,504,2.6,9,12.8)
 for(let i=-3;i<=3;i++)if(i)lane(0,i*84,516,1020,2.73,2,9)
 for(let j=0;j<6;j++)lane(1,516+j*84,-336,336,2.55,2,8)
 for(let i of [0,1,2,3,4,5,6,...avenues.concat(districtRoads).map(r=>routes.indexOf(r))]){
  let path=routes[i],fast=path.half>9,length=path.dist-34,offset=fast?5.96:2.46,limit=fast?26:13
  let total=2*(length+PI*offset),n=floor(total/(i>=18?515:fast?246:334))
  for(let j=0;j<n;j++){
   let p=total*(j+.42*rnd())/n
   let b={path,p,limit:limit*(.89+rnd()*.18),v:limit*.88,offset,total,length,start:17,end:path.dist-17,color:floor(rnd()*carColors.length)}
   locate(b);movers.push(b)
  }
 }
 movers.forEach((b,i)=>{b.patrol=i%16===7||(!b.axis&&!b.path&&b.base===0&&b.z>45&&b.z<80)})
 for(let [X,Z,h,w] of [...streets,...trailheads.flatMap(([x,z])=>[[x,z-36,true,11,1],[x,z+36,true,11,1],[x-36,z,false,11,1],[x+36,z,false,11,1]])]){
  let n=Z>1027?5:w>15?3:1
  for(let i=0;i<n;i++)people.push({X,Z,h,w,s:rnd()<.5?-1:1,phase:rnd()*114,rate:1.05+.6*rnd(),size:.91+rnd()*.16,shirt:pick([0xcb6846,0x3b4e60,0x38685f,0xebe5de,0x342c43,0xd7b34c,0xc7dafa]),skin:pick([0x87543e,0xce8f6b,0xf4c7a3,0x754536]),pants:pick([0x31344b,0x222a2c,0x466688,0x725453])})
 }
}
function locate(b){
 let half=b.total*.5,s=b.p<half?1:-1,u=b.p%half,bend=max(0,(u-b.length)/b.offset)
 let along=(s>0?b.start:b.end)+s*(min(u,b.length)+sin(bend)*b.offset),side=s*cos(bend)*b.offset
 if(b.path){
  let [x,z,a]=roadSample(b.path,along,side,true)
  b.x=x;b.z=z;b.a=a+(s<0?PI:0)-bend;b.dir=s;b.straight=u<b.length;return
 }
 b.x=b.axis?along:b.base+side;b.z=b.axis?b.base-side:along
 b.a=b.axis*PI*.5+(s<0?PI:0)-bend;b.dir=s;b.straight=u<b.length
}
// Reuse a coarse grid. Only cars in adjacent cells can affect braking.
const carsByCell=new Map()
function clearSpawn(){
 for(let b of movers)if(abs(b.x-x)<6&&abs(b.z-z)<6){
  if(b.trail){b.p+=14;trailCar(b)}else{b.p=(b.p+14)%b.total;locate(b)}
 }
 localTraffic=traffic?movers.filter(b=>abs(b.x-x)<28&&abs(b.z-z)<28):[]
}
function animateTraffic(dt){
 if(!traffic)return
 carsByCell.clear()
 for(let o of movers){
  let k=128*floor(o.x/98)+floor(o.z/98)
  o.behind=carsByCell.get(k);carsByCell.set(k,o)
 }
 for(let b of parkedCars)if(b.stun||abs(b.ox)+abs(b.oz)>.0001)recoverTraffic(b,dt)
 for(let b of movers){
  if(b.stun||abs(b.ox)+abs(b.oz)>.0001)recoverTraffic(b,dt)
  if(b.parkedWarning){
   if(police&&hypot(x-b.x,z-b.z)<85)continue
   b.parkedWarning=false
   if(b.trail)trailCar(b);else locate(b)
  }
  if(pursuit?.car===b){chaseStep(b,dt);continue}
  if(b.stun>0){b.braking=true;continue}
  let prevX=b.x,prevZ=b.z,prevA=b.a
  if(b.trail){trailCar(b,dt);rollTraffic(b,prevX,prevZ,prevA,dt);continue}
  let p=b.axis?b.x:b.z,s=b.dir,sub=b.z>=509,shift=b.axis?0:(sub?516:0)
  let target=b.straight?(b.path?b.limit:sub?8.2:b.limit):4
  if(b.straight){
   // Leave enough room to slow for the end of a boulevard, even at 60 mph.
   let remaining=b.length-b.p%(b.total*.5)
   target=min(target,sqrt(16+max(0,remaining-.4)*7.6))
  }
  const crossing=shift+(s>0?ceil((p-shift+.02)/84):floor((p-shift-.02)/84))*84
  const ahead=s*(crossing-p),gap=ahead-(sub?12.2:16.6)
  if(!b.path&&b.straight&&crossing>b.start&&crossing<b.end&&gap>-.8){
   if(sub){
    if(b.cleared!==crossing){
     if(gap<.55&&b.v<1){b.wait+=dt;if(b.wait>1+(b.axis?.5:0)){b.cleared=crossing;b.wait=0}}
     target=min(target,sqrt(max(0,gap)*7))
    }
   }else if((b.axis||crossing<168)&&lights(b.axis)!==0)target=min(target,sqrt(max(0,gap)*9))
  }
  if(ahead>35)b.cleared=null
  if(b.path&&b.path.grid&&b.straight&&b.z<170){
   let axis=b.path.grid-1,dir=axis?Math.sign(sin(b.a)):Math.sign(cos(b.a)),u=axis?b.x:b.z+588
   let next=168*(dir>0?ceil(u/168):floor(u/168)),dist=dir*(next-u)-16.6
   if(dist>-.8&&dist<101&&lights(axis)!==0)target=min(target,sqrt(max(0,dist)*9))
  }
  let A=sin(b.a),B=cos(b.a)
  function yieldTo(xx,zz,dist){
   let dx=xx-b.x,dz=zz-b.z,q=dx*A+dz*B
   if(q>0&&q<(b.path?94:31)&&abs(dx*B-dz*A)<1.98)target=min(target,sqrt(max(0,q-dist)*9))
  }
  yieldTo(x,z,6)
  let base=128*floor(b.x/98)+floor(b.z/98)
  for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++)for(let o=carsByCell.get(base+i+j);o;o=o.behind)if(o!==b){
   if(cos(o.a-b.a)>.6||b.axis&&sub)yieldTo(o.x,o.z,5.7)
  }
  b.braking=target+1<b.v||b.v<.4
  b.v+=clamp(target-b.v,-6*dt,2.7*dt)
  b.p=(b.p+dt*b.v)%b.total;locate(b);rollTraffic(b,prevX,prevZ,prevA,dt)
 }
 localTraffic=movers.filter(b=>abs(b.x-x)<28&&abs(b.z-z)<28)
}
function pedestrian(b){
 let progress=(clock*b.rate+b.phase)%112,t=28-abs(56-progress),s=progress<56?1:-1,side=b.pier?-18.23:b.Z>1027?b.s*13:b.s*(b.w>15?13.17:9.01)
 let X=b.X+(b.h?t:side),Z=b.Z+(b.h?side:t)
 if((X-x)**2+(Z-z)**2>(superUltra?185:ultra?150:102)**2||!b.outer&&Z<1027&&(abs(X)>512||abs(Z)>1026||Z< -597||Z>177&&Z<510))return
 let distance=hypot(X-x,Z-z),near=distance<(low?20:ultra?70:49),close=distance<(low?9:ultra?32:22),n=close?14:near?9:6
 // Step aside smoothly on the sidewalk.
 let shift=clamp((7-distance)*.19,0,.87)*b.s
 if(b.h)Z+=shift;else X+=shift
 let q=progress*4.47,swing=sin(q),bob=.026*(1-swing*swing),k=b.size
 let first=E.size(),style=floor(b.phase)%4,hair=[0x322420,0x8f5033,0x221922,0xb78047][style]
 shell([[.77+bob,.156,.11],[.896+bob,.172,.117],[1.067+bob,.144,.107],[1.279+bob,.194,.138,0,.025],[1.372+bob,.183,.103],[1.417+bob,.089,.08]],b.shirt,n)
 rod([0,1.375+bob,0],[0,1.491+bob,.024],.065,.059,b.skin,n)
 if(near){
  let firstHead=E.size()
  faceDetail(0,1.551+bob,.035,b.skin,hair,style,0,close?14:9)
  if(close){
   if(style===3||style===0){
    for(let s of [-1,1]){
     oval(.046*s,1.562+bob,.139,.041,.022,.009,0x171f30,12,6)
     line([.08*s,1.567+bob,.122],[.099*s,1.58+bob,.03],.0034,0x11141b)
     line([.028*s,1.573+bob,.146],[.054*s,1.577+bob,.146],.0018,0x8b95aa)
    }
    line([-.015,1.565+bob,.145],[.015,1.565+bob,.145],.003,0x151520)
   }else{
    for(let s of [-1,1])oval(.027*s,1.499+bob,.137,.028,.015,.012,shadeColor(b.skin,.92),7,4)
   }
   for(let i=0;i<12;i++){
    let a=i*tau/12
    oval(.079*sin(a),1.624+bob+.014*sin(a*4),.018+.084*cos(a),.034,.055,.038,shadeColor(hair,.75+.32*cos(3*a)),6,4)
   }
   let angle=.153*sin(clock*1.181+b.phase)+.05*swing
   E.pose(firstHead,0,0,0,sin(angle),cos(angle))
   // Jacket seams, collar, pockets and buttons.
   let seam=shadeColor(b.shirt,.64)
   for(let a of [-1,1]){
    line([a*.104,1.377+bob,.084],[0,1.292+bob,.156],.01,seam)
    line([a*.088,1.382+bob,.094],[0,1.3+bob,.16],.006,shadeColor(b.shirt,1.34))
    line([a*.119,.895+bob,.085],[a*.062,.826+bob,.116],.006,seam)
    line([a*.032,1.217+bob,.152],[a*.135,1.213+bob,.119],.004,seam)
   }
   if(style!==2){
    line([0,1.282+bob,.164],[0,1.035+bob,.109],.003,seam)
    line([0,1.035+bob,.109],[0,.79+bob,.115],.003,seam)
    for(let j=0;j<5;j++)oval(0,.892+bob+j*.089,.118+.004*j*j*.83,.006,.006,.005,0xddd6ba,5,3)
   }
   if(style===3){
    rod([.096,1.364+bob,.075],[-.164,1.01+bob,.051],.021,.021,0x614529,6)
    oval(-.166,.944+bob,.031,.066,.127,.152,0x85523b,12,7)
   }
  }
  if(style===1||style===3)oval(0,1.48+bob,-.065,.105,.184,.066,hair,8,5)
  if(style===0){
   oval(0,1.139+bob,-.154,.137,.202,.109,0x232430,8,6)
   for(let i of [-1,1])rod([.142*i,1.368+bob,.012],[.127*i,1.137+bob,.138],.016,.019,ink)
  }
  if(style===2)rod([0,1.394+bob,0],[0,1.412+bob,0],.1,.091,0xf4f4ef,10)
 }else{
  oval(0,1.554+bob,.029,.111,.14,.119,b.skin,6,4)
  oval(0,1.624+bob,.013,.121,.09,.131,hair,6,3)
 }
 const gait=[]
 for(let a of [-1,1]){
  let moving=max(0,cos(q)*a)
  let v=swing*a,t=.092*a,foot=.075+.149*moving**1.8,l=[t,.45+bob+.02*moving,.135*v+.053+.148*moving],ankle=[t,foot,.292*v-.047*moving]
  if(close){
   let calf=l.map((n,j)=>n*.68+ankle[j]*.32)
   let mid=l.map((n,j)=>n*.48+[t,.849+bob,0][j]*.52)
   rod([t,.85+bob,0],mid,.103,.101,b.pants,n);rod(mid,l,.099,.076,b.pants,n)
   rod(l,calf,.074,.082,b.pants,n);rod(calf,ankle,.082,.052,b.pants,n)
   for(let j=0;j<3;j++){
    let A=[t,foot+.074+j*.025,ankle[2]+j*.011],B=[t,A[1]+.018,A[2]+.003]
    rod(A,B,.062+j*.003,.059+j*.003,shadeColor(b.pants,.9+.116*j),9)
   }
   for(let j=0;j<4;j++)line([t-.037,foot+.035-j*.002,ankle[2]+.043+.022*j],[t+.037,foot+.035-j*.002,ankle[2]+.043+.022*j],.003,0xd2c3b0)
  }else{
  rod([t,.864+bob,0],l,.093,.073,b.pants,n);rod(l,ankle,.074,.05,b.pants,n)}
  let shoe=style%2?0xe0dccc:0x242326
  oval(t,foot-.018,ankle[2]+.056,.067,.056,.135,shoe,n,4)
  if(near)oval(t,foot-.052,ankle[2]+.062,.068,.017,.138,0x978b80,7,3)
  let shoulder=[a*.172,1.312+bob,0],elbow=[a*.246,1.055+bob,-v*.136-.044],p=rain&&a>0?[.26,1.153+bob,.14]:[a*.224,.834+bob+.033*v*v,-v*.253+.086]
  gait.push({ankle,knee:l,hip:[t,.849+bob,0],shoulder,elbow,hand:p})
  oval(...shoulder,.086,.074,.093,b.shirt,n,4)
  rod(shoulder,elbow,.079,.055,b.shirt,n)
  rod(elbow,p,.058,.032,style===0?b.shirt:b.skin,n)
  oval(...p,.041,.07,.047,b.skin,n,3)
  if(close){
   let u=p.map((v,j)=>v*.812+.188*elbow[j])
   rod(elbow,u,.063,.038,style===0?b.shirt:b.skin,n)
   oval(...elbow,.058,.062,.061,b.shirt,n,5)
   if(a>0){
    let cuff=p.map((v,j)=>v*.778+.222*elbow[j])
    rod(cuff,u,.043,.044,0x172027,12)
    oval(u[0]+.036,u[1],u[2],.007,.022,.024,silver,8,4)
   }
   for(let i=0;i<4;i++)oval(p[0]+a*.01,p[1]-.049,p[2]-.026+i*.015,.012,.036,.01,b.skin,6,4)
  }
  if(near)oval(...l,.074,.083,.074,b.pants,6,4)
 }
 if(rain){
  line([.26,.87,.14],[.26,1.94,.14],.014,metal)
  let k=near?32:12,color=[0x30415c,0xd68027,0xb83e38,0x165766][style]
  for(let j=0;j<k;j++){
   let pt=(a,t)=>[.184+.666*t*cos(a),1.833+.263*(1-t*t)+.035*t*cos(a*8),.061+.656*t*sin(a)]
   let a=j*tau/k,c=(j+1)*tau/k
   for(let i=0;i<(near?4:1);i++){
    let t=i/(near?4:1),u=(i+1)/(near?4:1)
    quad(pt(a,t),pt(c,t),pt(c,u),pt(a,u),shadeColor(color,.92+.17*sin(a)+.14*(1-t)))
   }
   if(near)line(pt(a,1),pt(c,1),.007,0xe6e3d7)
  }
 }
 let turn=.5+.5*clamp((progress-56)/.53,-1,1)-.5-.5*clamp((progress-111.47)/.53,-1,1)
 let a=(b.h?PI/2:0)+PI*turn+.033*sin(q+.7)
 let floorY=b.pier?.029:b.outer?(Z>509?-.103:.065):Z>1027?-.02:Z>509?.18:.164
 E.pose(first,X,floorY,Z,sin(a)*k,cos(a)*k)
 if(distance<60)walkerShade(X,Z,a,k,gait,bob,distance)
}
function actors(A=0,B=1){
 function visible(X,Z,r){
  let u=X-x,v=Z-z,d=u*u+v*v
  if(d<(ultra?55:41)**2)return true
  if(d>r*r)return false
  let l=u*A+v*B
  return l>0&&abs(B*u-A*v)<l*(w/f*.5)+18
 }
 E.rewind(dynamicStart);turbines();promenadeMotion()
 E.clearBeams(x,z);prepareLighting();cityNightDetails()
 let dark=climate>=2||interiorZone(x,z)
 E.beam(x,z,sin(yaw),cos(yaw),2,+(!!keys[' ']||pad.hand||brakePressure>.08||shiftHold>0),+dark,models[vehicle].len||2.32)
 if(traffic){
  for(let b of parkedCars)if(abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),0,0,0,2.25)
  for(let b of movers)if(abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),1,+!!b.braking,+(dark||interiorZone(b.x,b.z)),2.25)
 }
 const variant=(b)=>((b.x-x)**2+(b.z-z)**2<(low?32:superUltra?196:ultra?145:86)**2)?0:16
 if(traffic){
  for(let b of parkedCars)if(visible(b.x,b.z,low?116:ultra?322:230))showTraffic(b,variant(b),true)
  for(let b of movers)if(visible(b.x,b.z,low?155:ultra?433:310))showTraffic(b,variant(b),false)
 }
 if(race)raceObjects()
 if(walkers)for(let b of people)if(visible(b.X,b.Z,low?72:superUltra?198:ultra?172:125))pedestrian(b)
}

// NYC-inspired lighting is a local layer on top of ordinary night.
// Use the same night sky, wetness and fog on either side of the bay.
const renderClimate=()=>climate===8?6:climate
function cityExposure(){
 if(climate!==8)return 0
 if(endless)return endless===1?1:0
 let t=clamp((178-z)/68,0,1)
 return t*t*(3-2*t)
}
const streetSources=new Map(),nearLamps=[]
const streetKey=(u,v)=>floor(u/64)+floor(v/64)*128
function recordLamp(X,Z){
 const key=streetKey(X,Z)
 if(!streetSources.has(key))streetSources.set(key,[])
 streetSources.get(key).push([X,Z])
}
const lightingPixels=new Uint8Array(E.memory.buffer,E.beams(),384*384*4)
function prepareLighting(){
 nearLamps.length=0
 if(climate<5)return
 let exposure=cityExposure()
 if(!endless){
  let key=streetKey(x,z)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   let lamps=streetSources.get(key+i+128*j)
   if(!lamps)continue
   for(let p of lamps)if(abs(x-p[0])<78&&abs(z-p[1])<78)nearLamps.push(p)
  }
 }else if(endless===1){
  for(let j=floor((z-trailOrigin)/144)-1;j<=floor((z-trailOrigin)/144)+1;j++)
   for(let off of [39,81,123])for(let s of [-1,1])nearLamps.push([9.5*s,trailOrigin+144*j+off])
 }
 if(!exposure)return
 for(let [u,v] of nearLamps){
  if(!endless&&v>167)continue
  let tungsten=(round(abs(u)+abs(v)*.31)%4===1)
  streetPool(u,v,9,10,tungsten?[47,31,15]:[27,29,32],exposure)
 }
 // Actual retail frontages. A narrow apron of warm light under each canopy.
 if(endless===1){
  let base=floor((z-trailOrigin)/144)
  for(let j=base-1;j<=base+1;j++)for(let t of [39,81,123])for(let side of [-1,1])
   streetPool(side*17.8,trailOrigin+144*j+t,9,14,[73,47,25],exposure)
 }else{
  for(let w of windows){
   if(abs(w.x-x)>77||abs(w.z-z)>77||w.z>170)continue
   let side=abs(sin(w.a))>.5
   streetPool(w.x+sin(w.a)*1.4,w.z+cos(w.a)*1.4,side?6:12,side?12:6,w.style%4?[69,42,19]:[47,45,37],exposure)
  }
  if(z< -535||abs(x)>447){
   for(let i=round(x/168)-1;i<=round(x/168)+1;i++)for(let j=round((z+588)/168)-1;j<=round((z+588)/168)+1;j++){
    let X=i*168,Z=j*168-588
    if(abs(X)>1344||Z>84||Z< -2772)continue
    for(let s of [-1,1])for(let u of [-40,40]){
     if(abs(X+s*22)>504||Z+u< -588)streetPool(X+s*22,Z+u,12,15,[65,40,23],exposure)
     if(abs(X+u)>504||Z+s*22< -588)streetPool(X+u,Z+s*22,15,12,[59,39,24],exposure)
    }
   }
  }
 }
}
function streetPool(X,Z,rx,rz,color,gain){
 const u=191.5+3*(X-x),v=191.5+3*(Z-z)
 rx*=3;rz*=3
 if(u< -rx||u>384+rx||v< -rz||v>384+rz)return
 let left=max(0,ceil(u-rx)),right=min(383,floor(u+rx))
 for(let j=max(0,ceil(v-rz));j<=min(383,v+rz);j++){
  let b=((j-v)/rz)**2
  for(let i=left;i<=right;i++){
   let r=b+((i-u)/rx)**2
   if(r>=1)continue
   let f=gain*(1-r)**2/(1+2*r)*min(1,i/14,(383-i)/14,j/14,(383-j)/14)
   let n=4*(j*384+i)
   for(let a=0;a<3;a++)lightingPixels[n+a]=min(255,lightingPixels[n+a]+round(f*color[a]))
  }
 }
}
// Project the animated joints with the same horizontal sun vector used
// by the depth atlas. Night shadows diverge away from the nearest lamp.
function walkerShade(X,Z,a,k,legs,bob,distance){
 let dx=-.55,dz=1.75,density=.43,lightHeight=0
 if(climate>=2){density=.072;dx=-.12;dz=.31}
 if(climate>=5){
  let nearest=225
  for(let [u,v] of nearLamps){
   let d=(X-u)**2+(Z-v)**2
   if(d>=nearest)continue
   nearest=d;dx=(X-u)/7.8;dz=(Z-v)/7.8;lightHeight=7.8
  }
  density=.26*(1-nearest/225)**2
 }
 const A=sin(a),B=cos(a),fade=clamp((59-distance)/14,0,1)
 function point([u,y,v],contact=false){
  let h=contact?0:y*k,stretch=lightHeight?h/(1-h/lightHeight):h
  return [191.5+3*(X-x+(B*u+A*v)*k+dx*stretch),191.5+3*(Z-z+(B*v-A*u)*k+dz*stretch)]
 }
 // Smooth signed distance to a limb. Max coverage prevents double-dark
 // knees and overlapping arms. The mask is filtered by the road shader.
 function capsule(p,q,r,alpha,soft){
  let [u,v]=p,[m,n]=q,du=m-u,dv=n-v,inv=1/max(.0001,du*du+dv*dv)
  r*=3*k
  let e=r+soft,hi=min(383,floor(max(m,u)+e)),end=min(383,floor(max(v,n)+e)),lo=max(0,ceil(min(u,m)-e))
  for(let j=max(0,ceil(min(n,v)-e));j<=end;j++)for(let i=lo;i<=hi;i++){
   let t=clamp(((i-u)*du+(j-v)*dv)*inv,0,1)
   let val=clamp((e-hypot(i-u-t*du,j-v-t*dv))/(2*soft),0,1)
   let index=(j*384+i)*4+3
   lightingPixels[index]=max(lightingPixels[index],round(255*val*alpha*fade))
  }
 }
 for(let leg of legs){
  let [t,y,v]=leg.ankle
  capsule(point([t,0,v-.035],true),point([t,0,v+.151],true),.112,.65*clamp(1-(y-.075)*5,0,1),.63)
  if(density<.025)continue
  let foot=point(leg.ankle),knee=point(leg.knee),elbow=point(leg.elbow)
  capsule(foot,knee,.075,density,.64)
  capsule(knee,point(leg.hip),.098,density,.76)
  capsule(point(leg.shoulder),elbow,.072,density*.86,.87)
  capsule(elbow,point(leg.hand),.056,density*.75,.87)
 }
 if(density>=.025){
  capsule(point([0,.83+bob,0]),point([0,1.32+bob,.018]),.192,density,.83)
  capsule(point([0,1.46+bob,.03]),point([0,1.61+bob,.03]),.118,density*.87,.94)
  if(rain) capsule(point([.18,1.98,.06]),point([.18,1.98,.06]),.58,.095,1.21)
 }
}

const marqueeArt=[
 ['ORCHARD DELI','#fbbe71','#203732'],['BLEECKER PIZZA','#ff7862','#381d19'],
 ['WEST END JAZZ','#f7c387','#201d23'],['CANAL DINER','#e3e9d2','#213533'],
 ['BOWERY','#ff7861','#231c1a'],['UNION COFFEE','#f5ce86','#352820']
].map(([name,light,wall])=>texture(8,(b,n)=>{
 b.fillStyle=wall;b.fillRect(0,0,n,n)
 b.scale(1,5.76);b.lineWidth=.6;b.strokeStyle=light;b.shadowColor=light;b.shadowBlur=6
 b.strokeRect(3,3,250,38)
 b.font='bold 27px Georgia,serif';b.textAlign='center';b.textBaseline='middle'
 b.lineWidth=1.05;b.strokeText(name,128,23,228);b.shadowBlur=1;b.strokeStyle='#ffefd1';b.lineWidth=.45;b.strokeText(name,128,23,228)
}))
function cityNightDetails(){
 if(endless||!cityExposure())return
 for(let o of windows){
  if(o.z>148||abs(o.x-x)>115||abs(o.z-z)>115)continue
  const id=abs(round(o.x*7+o.z*13+o.a*11))%6
  orient(o.x,o.z,o.a,()=>{
   let width=abs(sin(o.a))>.5?8.1:9.1
   front(0,3.34,.307,-width,1.58,W,marqueeArt[id]|solid)
   if(id%2===0){
    box(0,3.13,.66,width,.18,1.24,id===0?0x214239:0x542926)
    front(0,3.15,1.29,width,.036,0xc89b5f,solid)
    for(let j=-12;j<=12;j++)front(j*.31,3.19,1.291,.071,.071,0xffdf99,solid)
   }
  })
 }
}
// Tire geometry is local to an axle. A five-spoke rim repeats every 72 degrees.
// Sharing phase samples avoids regenerating every spoke on the JS thread.
const rollingRims=[],patrolBodies=[]
let police=true
const policeDoors=texture(8,(b,n)=>{
 b.fillStyle='#ecf0ef';b.fillRect(0,0,n,n)
 for(let y of [6,227]){b.fillStyle='#173967';b.fillRect(0,y,n,23)}
 b.textAlign='center';b.fillStyle='#0d284b'
 b.save();b.scale(1,2.45);b.font='italic 1000 62px Arial';b.fillText('POLICE',128,71,232);b.restore()
 b.font='bold 26px Arial';b.fillText('P A C I F I C A',128,211)
})
const policeRear=label('POLICE','#101c32','#fffefa','bold',64)
function trafficHardware(){
 for(let detail of [true,false]){
  let frames=[]
  for(let j=0;j<(detail?32:8);j++){
   const start=E.size(),n=detail?24:12,phase=tau*j/(5*(detail?32:8))
   const at=(a,u,r)=>[u,.345+r*sin(a),r*cos(a)]
   for(let k=0;k<n;k++){
    let a=tau*k/n,b=tau*(k+1)/n
    quad(at(a,.109,.338),at(b,.109,.338),at(b,-.122,.338),at(a,-.122,.338),0x16171c)
    tri(at(a,.115,.338),at(b,.115,.338),at(a,.115,0),0x171920)
    tri(at(a,.119,.23),at(b,.119,.23),at(a,.119,0),0x30313a)
    if(detail){
     quad(at(a,.12,.234),at(b,.12,.234),at(b,.12,.218),at(a,.12,.218),0xb8bdc2)
     tri(at(a,.132,.055),at(b,.132,.055),at(a,.132,0),0x666877)
     tri(at(a,-.122,.338),at(b,-.122,.338),at(a,-.122,0),0x121315)
    }
   }
   for(let k=0;k<5;k++){
    let a=phase+tau*k/5
    quad(at(a-.35,.128,.031),at(a+.43,.128,.031),at(a+.29,.125,.226),at(a+.042,.125,.226),0xe1e2de)
    if(detail)quad(at(a-.36,.127,.046),at(a+.042,.125,.226),at(a-.039,.125,.226),at(a-.51,.127,.046),0x878b98)
   }
   frames.push([start,E.size()])
  }
  rollingRims.push(frames)
  for(let braking of [false,true]){
   let start=E.size()
   sedan(0,0,carColors[5],1,braking,detail)
   for(let k of [-1,1]){
    side(k*.95,.319,-.075,1.72*k,.482,W,policeDoors|solid)
    box(k*.39,1.405,-.122,.093,.075,.143,ink)
    box(k*.305,1.493,-.122,.59,.093,.237,k<0?0x9d242e:0x174895,solid)
    box(k*.335,.26,2.31,.055,.46,.084,ink)
   }
   box(0,.47,2.319,.75,.057,.046,ink)
   box(0,1.47,-.122,1.27,.037,.261,ink)
   front(0,.717,-2.277,.748,.137,W,policeRear|solid)
   line([.52,.904,-1.887],[.511,1.659,-2.011],.009,ink)
   patrolBodies.push([start,E.size()])
  }
 }
}
function rollTraffic(b,prevX,prevZ,prevA,dt){
 let dx=b.x-prevX,dz=b.z-prevZ,d=hypot(dx,dz)
 if(d>10||!Number.isFinite(d)){b.turn=0;return}
 let delta=Math.atan2(sin(b.a-prevA),cos(b.a-prevA))
 let curve=d>.0001?delta/d:0
 b.turn=(b.turn||0)+(clamp(curve,-.27,.27)-(b.turn||0))*(1-Math.exp(-dt*19))
 // Inner tires take the shorter path. Integrate travel so braking freezes the rim.
 const rolls=b.rolls||(b.rolls=[0,0,0,0])
 for(let i=0;i<4;i++){
  let k=i%2?1:-1
  rolls[i]=(rolls[i]+hypot(d-k*.864*delta,i>=2?2.886*delta:0)/.338)%tau
 }
 if(police&&b.patrol&&!pursuit&&clock>=grace&&hypot(b.x-x,b.z-z)<51&&abs(speed)>max(22,b.limit*1.52))startChase(b)
}
function trafficWheel(b,i){
 let k=i%2?1:-1,t=b.turn||0
 return i<2?0:clamp(Math.atan2(t*2.886,1-k*.864*t),-.64,.64)
}
function showTraffic(b,far,parked){
 let a=b.a+b.oa,A=sin(a),B=cos(a),X=b.x+b.ox,Z=b.z+b.oz
 const officer=!parked&&police&&b.patrol
 const body=officer?patrolBodies[(far?2:0)+Number(!!b.braking)]:fleet[far+(parked?(carColors.indexOf(b.c)>=0?2*carColors.indexOf(b.c):b.c%16&14):b.color*2+(b.braking?1:0))]
 E.instance(...body,X,Z,A,B)
 let frames=rollingRims[far?1:0]
 for(let i=0;i<4;i++){
  let k=i%2?1:-1,u=k*.864,v=i<2?-1.443:1.443
  let yaw=a+trafficWheel(b,i),spin=b.rolls?.[i]||0
  let phase=(round(-k*spin*5*frames.length/tau)%frames.length+frames.length)%frames.length
  E.instance(...frames[phase],X+B*u+A*v,Z+B*v-A*u,k*sin(yaw),k*cos(yaw))
 }
 if(officer&&b.alertUntil>clock){
  let flash=sin(10*clock)>.0?1:-1
  orient(X,Z,a,()=>{
   for(let k of [-1,1]){
    let col=k<0?0xff3344:0x378eff
    if(k===flash){
     box(k*.306,1.501,-.122,.582,.093,.26,col,solid)
     box(k*.301,1.535,-.122,.5,.026,.265,0xfff4fa,solid)
     front(k*.22,.542,2.34,.164,.047,col,solid)
     front(k*.3,.827,-2.284,.182,.05,col,solid)
    }
   }
  })
  streetPool(X+B*flash*1.8,Z-A*flash*1.8,5,5,flash<0?[114,10,14]:[9,43,138],1)
 }
}
