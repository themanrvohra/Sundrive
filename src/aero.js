// East/up/north frame. SI internally. Independent of animation frame rate.
const Aviation=(()=>{
 const {sin,cos,asin,atan2,sqrt,abs,exp,min,max,hypot,PI}=Math
 const {field,H,Z,gap}=Transit
 const clip=(n,a,b)=>min(b,max(a,n)),wrap=a=>atan2(sin(a),cos(a)),rad=PI/180
 // mass, area, span, length, static thrust, cruise, empty drag, fuel kg, burn kg/s, price
 const types=[
 ['Piperfin 4','Trainer',1070,16.4,11,8.5,3350,66,.032,128,.010,0],
 ['Swift 22','Sport piston',1490,13.7,11.7,8,4750,94,.022,225,.017,54000],
 ['Mistral','Turboprop',4570,25.8,16.4,14.5,14300,145,.021,1100,.101,160000],
 ['Kestrel Twin','Twin prop',6400,28.2,17.7,15.2,20900,158,.023,1500,.153,218000],
 ['Nova 4','Light jet',7320,30.7,15.4,16.3,32000,191,.020,2480,.22,360000],
 ['Meridian 7','Private jet',42100,119,31.4,33.5,157000,246,.019,16400,.76,3600000],
 ['Arrow 320','Narrow body',69000,123,35.8,37.6,238000,232,.019,17600,1.06,5800000],
 ['Vantage 8','Airliner',73500,127,35.9,39.5,256000,237,.020,18400,1.12,6400000],
 ['Cascade 77','Wide body',268000,427,65,73.8,904000,245,.019,96000,3.55,9800000],
 ['Horizon 35','Long haul',236000,443,64.7,66.8,768000,254,.018,93000,3.2,12000000],
 ['Regent 47','Jumbo',368000,541,68,75,1140000,246,.021,140000,5.3,16400000]
 ].map(([name,kind,mass,area,span,length,thrust,cruise,cd,tank,burn,price],id)=>({name,kind,mass,area,span,length,thrust,cruise,cd,tank,burn,price,id,prop:id<4,level:id===0?18:id===1?20:id===5?30:id>=6?25:20}))
 const runways=[[0,4300],[-1080,3640],[1160,3150],[-1780,2580]]
 function runwayName(id,from){
  return (from?'27':'09')+['C',from?'L':'R',from?'R':'L','S'][id]
 }
 // Use the same strip at both fields. Shorter strips restrict heavy jets.
 function allowed(id,lane){
  return runways[lane]&&runways[lane][1]>=[1,1,1,1,1,2400,2750,2750,3450,3450,4000][id]
 }
 function runway(x,z){
  for(let i=0;i<2;i++)for(const [offset,length] of runways)if(abs(x-field(i))<length/2&&abs(z-Z-offset)<32)return i
  return -1
 }
 function start(id,from,cold=false,lane=0){
  let m=types[id],sign=from?-1:1
  if(!allowed(id,lane))throw RangeError('Runway too short for this aircraft')
  const [side,length]=runways[lane],center=Z+side
  return {id,from,sign,lane,center,length,remaining:gap+length/2+80,x:field(from)-sign*(length/2+80),y:H,z:center,vx:0,vy:0,vz:0,yaw:sign*PI/2,roll:0,pitch:0,p:0,q:0,r:0,
   throttle:0,spool:cold?0:.05,fuel:m.tank,battery:!cold,engine:!cold,brake:true,gear:true,flaps:1,spoilers:false,reverse:false,lights:!cold,ground:true,airborne:false,
   ap:false,nav:true,autoSpeed:true,targetSpeed:m.cruise*.83,targetAlt:Math.round(m.cruise*5.1),heading:from?270:90,vs:0,
   mode:0,camera:1,phase:'Stand',elapsed:0,distance:0,comfort:5,damage:0,impact:0,ias:0,aoa:0,gearLoad:0,alt:0,wind:0,pressure:1009,maxAlt:0,training:false}
 }
 function step(s,c,dt,weather=0){
  if(s.failed||s.secured)return
  const m=types[s.id],g=9.80665,prop=m.prop
  const h=max(0,s.y-H),rho=1.225*exp(-s.y/9100),mass=m.mass-(m.tank-s.fuel)+(s.payload||0)
  s.pressure=1013.25*exp(-s.y/8430)
  s.elapsed+=dt
  const gust=weather*(1.7*sin(s.elapsed*1.91)+1.1*sin(s.elapsed*3.9))
  s.wind=weather*4+gust
  const wx=weather*1.4,wz=s.wind,wy=gust*.22
  let sy=sin(s.yaw),cy=cos(s.yaw),ct=cos(s.pitch),st=sin(s.pitch),sr=sin(s.roll),cr=cos(s.roll)
  const vx=s.vx-wx,vz=s.vz-wz,vy=s.vy-wy
  const speed=hypot(vx,vz,vy),fwd=vx*sy+vz*cy,side=vx*cy-vz*sy
  const along=s.vx*sy+s.vz*cy,slip=s.vx*cy-s.vz*sy
  const air=max(0,fwd*ct+vy*st),q=.5*rho*speed*speed
  const alpha=atan2((fwd*st-vy*ct)*cr+side*sr,max(4,air))
  const beta=atan2(side*cr+(vy*ct-fwd*st)*sr,max(8,air))
  s.aoa=alpha/rad;s.ias=speed*sqrt(rho/1.225)
  const stallAngle=(15.6-1.1*s.flaps)*rad
  const cl0=.24+.19*s.flaps,slope=5.25
  const stallSpeed=sqrt(2*mass*g/(rho*m.area*(cl0+slope*stallAngle)))
  s.vr=stallSpeed*1.15;s.stallSpeed=stallSpeed
  const left=(field(1-s.from)-s.x)*s.sign,aim=left-s.length/2+530
  s.remaining=left
  s.crossTrack=(s.z-s.center)*s.sign
  s.glide=aim>0?h-aim*.052:0
  s.rangeToAim=aim
  const auto=s.ap&&s.battery
  let pitch=c.pitch||0,roll=c.roll||0,rudder=c.rudder||0
  let gamma=atan2(s.vy,max(5,along)),targetPitch,bank
  let height=s.targetAlt,target=s.targetSpeed
  let descending=aim<height*20+3500&&s.nav
  const land=descending&&s.airborne
  if(auto){
   if(s.nav){
    const approach=1.27*sqrt(2*mass*g/(rho*m.area*1.85))
    target=min(target,approach+max(0,aim-2700)*.009)
    if(s.airborne){
     height=min(height,max(0,aim*.052))
     s.flaps=aim<4200?2:aim<8600?1:h>75?0:1
     s.gear=s.id===0||aim<6800||h<65
     s.spoilers=speed>target*1.08&&aim>2200&&descending
    }
    if(land&&h<12)target=approach*.96
   }
   let angle=s.nav?s.sign*PI/2+clip(s.crossTrack/max(95,speed*6),-.62,.62)+s.sign*wz/max(25,speed):s.heading*rad
   bank=clip(wrap(angle-s.yaw)*2,-.44,.44)
   if(s.ground)rudder=clip(s.crossTrack*.13+wrap(s.sign*PI/2-s.yaw)*3,-1,1)
   let climb=clip((height-h)*.28+(land&&aim>0&&aim*.052<s.targetAlt+5?-speed*.052:0),-min(18,speed*.105),min(15,speed*.105))
   if(!s.nav&&s.vs)climb=s.vs
   if(land&&h<13)climb=-min(max(.64,h*.29),speed*.055)
   if(land&&aim<0)climb=-.85
   const trim=(mass*g/(max(1,q)*m.area*max(.7,cr))-cl0)/slope
   targetPitch=clip(atan2(climb,max(12,speed))+trim+clip((climb-s.vy)*.011,-.07,.08),-.16,.235)
   if(s.autoSpeed){
    const drag=q*m.area*(m.cd+.045*(cl0+alpha*slope)**2+.011*s.flaps+(s.gear?.023:0))
    const feed=(drag+mass*g*climb/max(speed,20))/(m.thrust*max(.35,1-(prop?.6:.21)*speed/m.cruise))
    s.throttle=clip(feed+(target-speed)*.06,.035,1)
    if(!s.airborne)s.throttle=(s.x-field(s.from))*s.sign< -s.length/2+25?clip(.09+(7.6-along)*.1,.035,.56):1
    if(land&&h<5)s.throttle=0
   }
   if(s.ground&&s.airborne){s.brake=true;s.spoilers=true;s.throttle=0;s.reverse=!prop&&along>15}
  }
  if(s.fuel<=0)s.engine=false
  s.spool+=((s.engine?max(.045,s.reverse?.65:s.throttle):0)-s.spool)*(1-exp(-dt/(prop?.56:1.65)))
  s.fuel=max(0,s.fuel-dt*m.burn*(s.engine?.09+.91*s.spool:0))
  const thrust=m.thrust*s.spool*(rho/1.225)**.76*max(.26,1-(prop?.60:.21)*speed/m.cruise)*(s.reverse&&s.ground?-.52:1)
  let stall=clip((abs(alpha)-stallAngle)/.2,0,1)
  s.stall=!s.ground&&(abs(alpha)>stallAngle||speed<stallSpeed*.93)
  s.overspeed=s.ias>m.cruise*1.11||s.gear&&s.id>0&&s.ias>m.cruise*.79
  let cl=clip(cl0+alpha*slope,-1.3,2.02)*(1-.69*stall)*(s.spoilers?.37:1)
  let lift=q*m.area*cl,drag=q*m.area*(m.cd+.045*cl*cl*(1-.39*exp(-h/(m.span*.20)))+.011*s.flaps+(s.gear?.023:0)+(s.spoilers?.14:0)+.36*stall+.45*beta*beta)
  const inertia=clip(1.22-m.length*.009,.53,1.2),authority=clip(speed/stallSpeed,.12,1.18)
  const assist=s.mode===0?1:s.mode===1?.38:0
  if(!auto){
   const trim=(mass*g/(max(1,q)*m.area*max(.7,cr))-cl0)/slope
   targetPitch=clip(trim,-.055,.145)+pitch*.23
   bank=roll*.71
  }
  const flightRate=auto||s.mode===0?clip((targetPitch-s.pitch)*2.5,-.62,.62):pitch*.58-(alpha-.04)*.58-.08*s.pitch
  const groundPitch=along>s.vr*.93&&!(s.ground&&s.airborne)?(auto?.156:Math.max(0,pitch)*.195):0
  const pitchRate=s.ground?(groundPitch-s.pitch)*3.1:flightRate-stall*.35
  const rollRate=s.ground?-s.roll*5:auto||s.mode===0?(bank-s.roll)*2.5:roll*1.52-s.roll*assist
  const yawRate=s.ground?rudder*min(.6,abs(along)*.065)/(1+.013*abs(along)):
    g*sr/max(9,speed*max(.3,cr))+rudder*.21+beta*(auto?.32:1.3)
  s.q+=(pitchRate*authority-s.q)*dt*5.2*inertia
  s.p+=(rollRate*authority-s.p)*dt*5.1*inertia
  s.r+=(yawRate-s.r)*dt*(s.ground?9:3.4)
  s.pitch=clip(s.pitch+s.q*dt,-1.46,1.46);s.roll=wrap(s.roll+s.p*dt);s.yaw=wrap(s.yaw+s.r*dt)
  const acc=(thrust*ct-drag*cos(gamma)-lift*sin(gamma)*cr)/mass
  const axial=s.ground?acc-(s.brake?(weather?.34:.47):.018)*g:acc
  const lateral=lift*sr/mass-q*m.area*.68*beta/mass
  const v=s.ground?max(0,along+axial*dt):along+axial*dt,u=s.ground?slip*exp(-dt*6):slip+lateral*dt
  s.vx=v*sy+u*cy;s.vz=v*cy-u*sy
  const normal=(thrust*st+lift*cr*cos(gamma)-drag*sin(gamma))/mass
  if(s.ground&&(along<stallSpeed*.85||normal<g||s.brake))s.vy=0
  else s.vy+=dt*(normal-g)
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.distance+=dt*hypot(s.vx,s.vz)
  s.gearLoad*=exp(-dt*6)
  if(s.y<=H){
   if(!s.ground){
    const k=runway(s.x,s.z)
    s.impact=abs(s.vy);s.landed=k;s.gearLoad=min(1,s.impact/4)
    s.damage=clip((s.impact-2)*.14+abs(s.roll)*.82,0,1)
    if(!s.gear||k<0||abs(s.roll)>.32||s.impact>7.2||abs(slip)>10){s.failed='Hard landing or outside a runway';return}
   }
   s.ground=true;s.y=H;s.vy=0
   if(runway(s.x,s.z)<0&&!(abs(s.x-field(s.from))<s.length/2+105&&abs(s.z-s.center)<30&&!s.airborne))s.failed='Left the runway'
   if(s.airborne&&s.landed!=null&&v<1){s.secured=true;s.brake=true;s.reverse=false}
  }else{
   s.ground=false;if(s.y>H+1)s.airborne=true
  }
  s.alt=max(0,s.y-H);s.maxAlt=max(s.alt,s.maxAlt)
  s.comfort=max(1,s.comfort-dt*(max(0,abs(normal/g-1)-.52)*.12+(s.stall?.2:0)))
  s.phase=s.secured?'Parked':s.ground?(s.airborne?'Rollout':s.brake?'Stand':v<10?'Taxi':'Takeoff'):land?(h<15?'Flare':aim<6600?'Final':'Descent'):s.vy>2||!s.airborne?'Climb':s.vy< -2?'Descent':'Cruise'
 }
 return {types,start,step,runway,runways,allowed,runwayName}
})()
