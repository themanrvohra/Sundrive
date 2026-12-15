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
 for(let [X,Z,h,w] of [...streets,...trailheads.flatMap(([x,z])=>[[x,z-36,true,11,1],[x,z+36,true,11,1],[x-36,z,false,11,1],[x+36,z,false,11,1]])]){
  let n=Z>1027?5:w>15?3:1
  for(let i=0;i<n;i++)people.push({X,Z,h,w,s:rnd()<.5?-1:1,phase:rnd()*114,rate:1.05+.6*rnd(),size:.91+rnd()*.16,shirt:pick([0xcb6846,0x3b4e60,0x38685f,0xebe5de,0x342c43,0xd7b34c,0xc7dafa]),skin:pick([0x87543e,0xce8f6b,0xf4c7a3,0x754536]),pants:pick([0x31344b,0x222a2c,0x466688,0x725453])})
 }
}
function locate(b){
 let half=b.total*.5,s=b.p<half?1:-1,u=b.p%half,bend=max(0,(u-b.length)/b.offset)
 let along=(s>0?b.start:b.end)+s*(min(u,b.length)+sin(bend)*b.offset),side=s*cos(bend)*b.offset
 if(b.path){
  let fraction=b.pass||0
  let p=fraction*fraction*(3-2*fraction)
  let [x,z,a]=roadSample(b.path,along,side-s*p*3.44,true)
  if(b.changing&&b.signalDelay<=0)a+=Math.atan2(3.44*6*fraction*(1-fraction)*b.indicator/2.88,max(7,b.v))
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
 localTraffic=traffic?movers.filter(b=>!b.offShift&&abs(b.x-x)<28&&abs(b.z-z)<28):[]
}
// Follow the right-hand lane until a slower vehicle is in range. A passing
// driver reserves an opening in the adjacent lane and checks both directions
// again before moving back. Longitudinal distance stays on the spline.
function passLane(b,dt,neighbors){
 if(!b.path||b.path.grid||b.offset<5.9)return
 let q=b.p%(b.total*.5)
 if(!b.straight||q<8){b.pass=0;b.indicator=0;b.changing=false;return}
 let t=b.pass||0
 if(!b.changing&&clock>=(b.decision||0)){
  b.decision=clock+.36
  let slow=false,blocked=false,center=t>.5?5.96:2.52
  function check(X,Z,V){
   let dx=X-b.x,dz=Z-b.z
   let f=dx*sin(b.a)+dz*cos(b.a)
   let l=dx*cos(b.a)-dz*sin(b.a)+b.offset-3.44*t
   if(abs(l-5.96)<1.98&&f>4&&f<60&&V<b.limit-1.26)slow=true
   if(abs(l-center)<2.14&&f> -max(13,11+(V-b.v)*2)&&f<max(17,10+(b.v-V)*2))blocked=true
  }
  check(x,z,speed*cos(yaw-b.a))
  for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++){
   for(let o=carsByCell.get(neighbors+i+j);o;o=o.behind){
    if(o===b||o.path!==b.path||o.dir!==b.dir)continue
    check(o.x,o.z,o.v)
    if(o.changing&&abs(o.p-b.p)<26)blocked=true
   }
  }
  let left=b.length-q
  if(!blocked&&((!t&&slow&&left>230&&q>77&&b.v>9)||(t===1&&(!slow||left<150)))){
   b.changing=true;b.indicator=t===1?1:-1;b.signalDelay=.54
  }
 }
 if(b.changing){
  b.signalDelay-=dt
  if(b.signalDelay<=0){
   t=clamp(t-(b.indicator||1)*dt/2.88,0,1)
   if(t===0||t===1){b.changing=false;b.indicator=0;b.decision=clock+2.48}
  }
 }
 if(b.length-q<74&&t>0){
  t=min(t,clamp((b.length-q-4)/70,0,1));b.indicator=t>0?1:0;b.changing=false
 }
 b.pass=t
}
// Cars join and leave the pool outside even the longest forward view.
// A fixed hash distributes commuters over all routes without reshuffling.
function trafficShare(h){
 const delta=t=>Math.abs(h-t)
 const peak=Math.max(0,1-Math.min(delta(8),delta(17.5))*.4)
 return clamp(.39+.43*clamp(min(h-4,23.5-h)/3,0,1)+.18*peak,.39,1)
}
function animateTraffic(dt){
 if(!traffic)return
 carsByCell.clear()
 const share=typeof dayMode!=="undefined"&&dayMode?trafficShare(islandHour):climate>=6?.48:1
 let id=0
 for(let o of movers){
  id++
  if(!o.trail&&!o.stun&&(abs(o.x-x)>460||abs(o.z-z)>460))o.offShift=(id*137%347)>=share*347
  if(o.offShift){o.rolls??=[0,0,0,0];continue}
  let k=128*floor(o.x/98)+floor(o.z/98)
  o.behind=carsByCell.get(k);carsByCell.set(k,o)
 }
 for(let b of parkedCars)if(b.stun||abs(b.ox)+abs(b.oz)>.0001)recoverTraffic(b,dt)
 for(let b of movers){
  if(b.offShift)continue
  if(b.stun||abs(b.ox)+abs(b.oz)>.0001)recoverTraffic(b,dt)
  if(b.stun>0){b.braking=true;continue}
  let prevX=b.x,prevZ=b.z,prevA=b.a
  if(b.trail){trailCar(b,dt);rollTraffic(b,prevX,prevZ,prevA,dt);continue}
  let p=b.axis?b.x:b.z,s=b.dir,sub=b.z>=509,shift=b.axis?0:(sub?516:0)
  let target=b.straight?(b.path?b.limit:sub?8.2:b.limit):4
  const slick=rain&&!interiorZone(b.x,b.z)
  if(slick)target*=climate===4?.78:.9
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
   if(q>0&&q<(b.path?94:31)&&abs(dx*B-dz*A)<1.98)target=min(target,sqrt(max(0,q-dist-(slick?b.v*.32:0))*(slick?7.4:9)))
  }
  yieldTo(x,z,6)
  let base=128*floor(b.x/98)+floor(b.z/98)
  passLane(b,dt,base)
  for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++)for(let o=carsByCell.get(base+i+j);o;o=o.behind)if(o!==b){
   if(cos(o.a-b.a)>.6||b.axis&&sub)yieldTo(o.x,o.z,5.7)
  }
  b.braking=target+1<b.v||b.v<.4
  b.v+=clamp(target-b.v,(slick?-5.25:-6)*dt,(slick?2.18:2.7)*dt)
  b.p=(b.p+dt*b.v)%b.total;locate(b);rollTraffic(b,prevX,prevZ,prevA,dt)
 }
 localTraffic=movers.filter(b=>!b.offShift&&abs(b.x-x)<28&&abs(b.z-z)<28)
}
function pedestrian(b){
 let progress=(clock*b.rate+b.phase)%112,t=28-abs(56-progress),s=progress<56?1:-1,side=b.beach?0:b.pier?(b.jog?-20.1:-18.23):b.Z>1027?b.s*13:b.s*(b.w>15?13.17:9.01)
 let X=b.X+(b.h?t:side),Z=b.Z+(b.h?side:t)
 if((X-x)**2+(Z-z)**2>(superUltra?185:ultra?150:102)**2||!b.outer&&Z<1027&&(abs(X)>512||abs(Z)>1026||Z< -597||Z>177&&Z<510))return
 let distance=hypot(X-x,Z-z),near=distance<(low?20:ultra?70:49),close=distance<(low?9:ultra?32:22),n=close?14:near?9:6
 // Step aside smoothly on the sidewalk.
 let shift=clamp((7-distance)*.19,0,.87)*b.s
 if(b.h)Z+=shift;else X+=shift
 let q=progress*(b.jog?3.43:4.47),swing=sin(q),bob=(b.jog?.077:.026)*(1-swing*swing),k=b.size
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
  let v=swing*a,t=.092*a,foot=.075+(b.jog?.291:.149)*moving**1.8,l=[t,.45+bob+.02*moving,.135*v+.053+.148*moving],ankle=[t,foot,(b.jog?.413:.292)*v-(b.jog?.17:.047)*moving]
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
  let shoulder=[a*.172,1.312+bob,0],elbow=[a*.246,1.055+bob,-v*.136-.044],p=rain&&a>0?[.26,1.153+bob,.14]:b.jog?[a*.215,1.165+bob-.156*v,.15-.21*v]:[a*.224,.834+bob+.033*v*v,-v*.253+.086]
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
 let floorY=b.beach?-.064:b.pier?.029:b.outer?(Z>509?-.103:.065):Z>1027?-.02:Z>509?.18:.164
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
 E.rewind(dynamicStart);egrets();seaBreak();turbines();promenadeMotion()
 E.clearBeams(x,z);prepareLighting();cityNightDetails()
 let dark=climate>=2||interiorZone(x,z)
 carShade(dark)
 E.beam(x,z,sin(yaw),cos(yaw),2,+(!!keys[' ']||pad.hand||brakePressure>.08||shiftHold>0),+dark,models[vehicle].len||2.32)
 if(traffic){
  for(let b of parkedCars)if(abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),0,0,0,2.25)
  for(let b of movers)if(!b.offShift&&abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),1,+!!b.braking,+(dark||interiorZone(b.x,b.z)),2.25)
 }
 const variant=(b)=>((b.x-x)**2+(b.z-z)**2<(low?32:superUltra?196:ultra?145:86)**2)?0:16
 if(traffic){
  for(let b of parkedCars)if(visible(b.x,b.z,low?116:ultra?322:230))showTraffic(b,variant(b),true)
  for(let b of movers)if(!b.offShift&&visible(b.x,b.z,low?155:ultra?433:310))showTraffic(b,variant(b),false)
 }
 if(race)raceObjects()
 if(walkers&&abs(z+2789)<137)cycleLane(visible)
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
// Sample continuously in car space to avoid a snapping, axis-aligned shadow.
function projectedSun(){
 if(typeof dayMode==='undefined'||!dayMode)return climate===1?[.245,-.17]:[.55,-1.75]
 let t=(islandHour-6)*PI/12,k=1/max(.388,sin(t))
 return [.194*k,cos(t)*k]
}
function carShade(dark){
 const layer=onUpperRoad()?384*384:0
 const [sx,sz]=projectedSun()
 let a=sin(yaw),b=cos(yaw),L=models[vehicle].len||2.32
 function lobe(u,v,w,l,fade){
  let q=(u/w)**2+(v/l)**2
  let t=clamp(.5+(1-q)*fade,0,1)
  return t*t*(3-2*t)
 }
 for(let j=173;j<205;j++)for(let i=174;i<210;i++){
  let dx=(i-191.5)/3,dz=(j-191.5)/3,u=dx*b-dz*a,v=dx*a+dz*b
  let oc=.66*lobe(u,v,1.13,L*1.12,.84)+.16*lobe(u,v,1.6,L*1.41,.51)
  let shade=0
  if(!dark){
   let p=sx*b-sz*a,q=sx*a+sz*b
   let body=lobe(u-.57*p,v-.57*q,1.12,L*1.08,1.22)
   let roof=lobe(u-1.22*p,v-1.22*q+.19,.98,L*.67,.84)
   shade=.38*max(body,roof)
  }
  let n=4*(layer+384*j+i)+3
  lightingPixels[n]=max(lightingPixels[n],round(255*(1-(1-oc)*(1-shade))))
 }
}
const lightingPixels=new Uint8Array(E.memory.buffer,E.beams(),384*384*8)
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
 // White and amber fixtures work independently of downtown signs.
 if(!endless&&z>445&&z<1095){
  for(let [X,Z,s] of gateLights){
   if(abs(X-x)>97||abs(Z-z)>100)continue
   let gain=climate===5?.46:.92
   for(let j of [-1,1]){
    streetPool(X+j*5.2,Z+s*33.9,5,5,[77,51,23],gain)
    streetPool(X+j*27.8,Z+s*33.9,4.5,4.5,[51,35,16],gain)
   }
   streetPool(X,Z+s*11,7,8,[104,72,36],gain)
   streetPool(X,Z-s*22,13,8,[8,52,55],gain)
  }
 }
 if(!exposure){
  for(let [u,v] of nearLamps)streetPool(u,v,11,12,[41,34,26],climate===5?.4:.81)
  return
 }
 for(let [u,v] of nearLamps){
  if(!endless&&v>167){streetPool(u,v,11,12,[41,34,26],.81);continue}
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
function walkerShade(X,Z,a,k,legs,bob,distance,bike=false){
 let [dx,dz]=projectedSun(),density=.43,lightHeight=0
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
 if(bike)for(let v of [-.534,.534]){
  capsule(point([0,0,v-.089]),point([0,0,v+.089]),.057,.68,.54)
  let q=a=>point([0,.34+.32*cos(a),v+.32*sin(a)])
  for(let j=0;j<10;j++)capsule(q(j*tau/10),q((j+1)*tau/10),.034,density*.75,.48)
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
  if(rain&&!bike) capsule(point([.18,1.98,.06]),point([.18,1.98,.06]),.58,.095,1.21)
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
const rollingRims=[]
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
}
function trafficWheel(b,i){
 let k=i%2?1:-1,t=b.turn||0
 return i<2?0:clamp(Math.atan2(t*2.886,1-k*.864*t),-.64,.64)
}
function showTraffic(b,far,parked){
 let a=b.a+b.oa,A=sin(a),B=cos(a),X=b.x+b.ox,Z=b.z+b.oz
 const body=fleet[far+(parked?(carColors.indexOf(b.c)>=0?2*carColors.indexOf(b.c):b.c%16&14):b.color*2+(b.braking?1:0))]
 E.instance(...body,X,Z,A,B)
 if(!far&&b.indicator&&clock% .72<.36){
  let u=b.indicator*.797
  for(let l of [-2.33,2.34]){
   let q=X+B*u+A*l,p=Z-B*u+B*l
   line([q-B*.078,.704,p+A*.078],[q+B*.078,.704,p-A*.078],.026,0xffa02c,solid)
  }
 }
 let frames=rollingRims[far?1:0]
 for(let i=0;i<4;i++){
  let k=i%2?1:-1,u=k*.864,v=i<2?-1.443:1.443
  let yaw=a+trafficWheel(b,i),spin=b.rolls?.[i]||0
  let phase=(round(-k*spin*5*frames.length/tau)%frames.length+frames.length)%frames.length
  E.instance(...frames[phase],X+B*u+A*v,Z+B*v-A*u,k*sin(yaw),k*cos(yaw))
 }
}

// Touring bicycles on two opposing lanes. Link crank, rear wheel and
// riders to distance traveled so a dropped frame cannot desync the feet.
function cycleLane(visible){
 if(climate===4||rain&&climate>=6)return
 for(let s of [-1,1])for(let i=0;i<12;i++){
  if((rain||climate>=6)&&i%3)continue
  const d=(clock*(s>0?4.9:5.7)+i*225+(s>0?139:54))%2700
  const X=s*(d-1350),Z=s>0?-2789.01:-2788.02
  if(!visible(X,Z,low?64:110))continue
  let dist=hypot(X-x,Z-z),fine=dist<32,n=fine?10:6
  let shirt=[0x008e8a,0xc75237,0x293467,0xf6b844,0xf0e9d9][i%5]
  let skin=[0x9b6049,0xefd4b9,0xd7986e][i%3],frame=[0xb0b8c5,0x305d80,0xeab069,0xd34834][i%4]
  const crank=d/(.342*2.89),gait=[],bob=.012*sin(crank*2),a=s*PI*.5
  orient(X,Z,a,()=>{
   const tube=(u,v,w,c)=>rod(u,v,w,w,c,fine?7:4)
   const hub=[0,.328,0],saddle=[0,.93,-.148],stem=[0,.92,.412]
   for(let side of [-1,1]){
    let offset=side*.534,center=[0,.371,offset]
    let count=fine?28:14
    let rim=(u,r,axle=0)=>[axle,.371+r*cos(u),offset+r*sin(u)]
    for(let j=0;j<count;j++){
     let u=tau*j/count,v=tau*(j+1)/count
     tube(rim(u,.322),rim(v,.322),.023,0x1d2326)
     if(fine){
      line(rim(u,.298),rim(v,.298),.008,0xabb2b9)
      if(j%2===0)line(rim(u+d/.342,.296),[0,.371,offset],.0025,0xa5a5a2)
     }
    }
    tube([-.064,.371,offset],[.064,.371,offset],.032,0x43434a)
    for(let u of [-1,1]){
     let axle=[.052*u,.371,offset]
     tube(axle,side<0?saddle:stem,.016,frame)
     if(side<0)tube(axle,hub,.016,frame)
    }
   }
   tube(hub,saddle,.02,frame);tube([0,.83,-.131],stem,.018,frame)
   tube(hub,[0,.737,.454],.024,frame)
   tube(stem,[0,1.032,.475],.017,metal)
   tube([-.269,1.032,.475],[.269,1.032,.475],.019,metal)
   oval(0,.951,-.151,.098,.042,.158,0x2a2730)
   if(fine){
    tube([-.111,.328,0],[.111,.328,0],.026,0xd7d8d3)
    tube([.077,.328,0],[.093,.328,0],.087,0x40404a)
    for(let u of [-1,1])line([.085,.328+u*.087,0],[.082,.371+u*.04,-.534],.008,0x393945)
   }
   oval(0,.865,-.266,.039,.025,.032,0xff3324,n,3,solid)
   if(climate>=5||rain)oval(0,.95,.477,.044,.035,.032,0xfff0c2,n,3,solid)
   shell([[.993,.15,.125,0,-.137],[1.105,.147,.127,0,-.086],[1.365,.2,.135,0,.051],[1.426,.111,.092,0,.108]],shirt,n)
   rod([0,1.37,.065],[0,1.5,.153],.085,.069,skin,n)
   if(fine)faceDetail(0,1.556,.146,skin,0x362321,0,0,9)
   else oval(0,1.555,.145,.106,.141,.119,skin,n)
   oval(0,1.65,.128,.129,.081,.174,0xfdf5e1,n,5)
   if(fine)for(let u of [-.051,0,.051])oval(u,1.716,.139,.012,.013,.086,0x303541,n,4)
   oval(0,.995,-.138,.169,.088,.128,0x242330,n,4)
   for(let side of [-1,1]){
    const t=.113*side,hip=[t,1.006,-.136],pedal=[t,.328+side*.163*cos(crank),side*.163*sin(crank)]
    let ankle=[t,pedal[1]+.085,pedal[2]-.058]
    // Two-link leg solution with the forward knee selected.
    let dy=hip[1]-ankle[1],dz=hip[2]-ankle[2],l=hypot(dy,dz)
    let h=sqrt(max(0,.401**2-l*l*.25))/l
    let knee=[t,ankle[1]+dy*.5-dz*h,ankle[2]+dz*.5+dy*h]
    let shoulder=[side*.172,1.378+bob,.065],elbow=[side*.244,1.137,.202],hand=[side*.218,1.04,.472]
    gait.push({ankle,knee,hip,shoulder,elbow,hand})
    tube([t*.74,.328,0],pedal,.013,0xb1b4bc)
    oval(t,pedal[1]+.046,pedal[2],.058,.046,.126,0xe6e3d7,n,3)
    rod(hip,knee,.087,.068,0x232836,n);rod(knee,ankle,.067,.041,skin,n)
    oval(...knee,.069,.071,.072,skin,n)
    rod(shoulder,elbow,.077,.053,shirt,n);rod(elbow,hand,.056,.033,skin,n)
    oval(...hand,.041,.047,.047,skin,n,3)
   }
  })
  if(dist<59)walkerShade(X,Z,a,1,gait,bob,dist,true)
 }
}
