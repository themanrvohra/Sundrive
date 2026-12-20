// East/up/north frame. SI internally. Independent of animation frame rate.
const Aviation=(()=>{
 const {sin,cos,asin,atan2,sqrt,abs,exp,min,max,hypot,PI}=Math
 const {field,H,Z,gap}=Transit
 const clip=(n,a,b)=>min(b,max(a,n)),wrap=a=>atan2(sin(a),cos(a)),rad=PI/180
 // mass, area, span, length, static thrust, cruise, empty drag, fuel kg, burn kg/s, price
 const types=[
 ['Cessna 172','Single piston',1070,16.4,11,8.28,3350,66,.032,128,.010,0],
 ['ATR 72-600','Twin turboprop',19300,61,27.05,27.166,56700,142,.024,4600,.209,218000],
 ['Embraer ERJ-135','Regional jet',16600,51.2,20.04,26.33,62600,229,.023,5100,.39,790000],
 ['F-15E Strike Eagle','Twin jet',21600,56.5,13.05,19.43,158000,315,.027,6100,1.37,3600000],
 ['Air France A318-100','Airbus',61100,122.6,34.1,31.44,221000,229,.02,16400,1.02,5520000],
 ['Delta A350-900','Airbus',236000,443,64.75,66.8,768000,254,.018,93000,3.2,12000000],
 ['Airbus A380-800','Double deck',522000,845,79.75,72.72,1260000,250,.019,186000,7.4,20100000]
 ].map(([name,kind,mass,area,span,length,thrust,cruise,cd,tank,burn,price],id)=>({name,kind,mass,area,span,length,thrust,cruise,cd,tank,burn,price,id,prop:id<2,level:[18,20,21,24,25,28,30][id]}))
 // Game tuning in degrees per second. Separate response rates give
 // light trainers, fighters and long-span transports different inertia.
 const controls=[
  [52,23,13],[32,14,9],[38,16,10],[134,48,24],[28,13,8],[21,10,7],[17,8,6]
 ]
 const runways=[[0,4419.6,60.96],[-1080,3657.6,60.96],[1160,3048,45.72],[-1780,2560.32,45.72]]
 function runwayName(id,from){
  return (from?'27':'09')+['C',from?'L':'R',from?'R':'L','S'][id]
 }
 // Use the same strip at both fields. Shorter strips restrict heavy jets.
 function allowed(id,lane){
  return runways[lane]&&runways[lane][1]>=[1,1300,1700,2200,2450,3450,4200][id]
 }
 function runway(x,z){
  for(let i=0;i<2;i++)for(const [offset,length,width] of runways)if(abs(x-field(i))<length/2&&abs(z-Z-offset)<=width/2)return i
  return -1
 }
 // Flight plan is specified in local east/up/north coordinates. The
 // airways rejoin the extended centerline before the instrument approach.
 const routes=['Reef S-turns','North Passage','South Passage']
 // Smooth joins at both ends, leaving room for liftoff and a wings-level final.
 const amplitude=[470,840,-935],entry=540,span=gap-3500,rate=PI/span
 const fixes=[entry,entry+span/3,entry+span*.5,entry+span*2/3,entry+span],aimOffset=530
 function deviation(d,via=0){
  if(d<=entry||d>=entry+span)return 0
  const u=(d-entry)*rate,a=sin(u)
  return amplitude[via]*a*a*(via?1:sin(2*u))
 }
 function routeLength(via){
  let total=0
  for(let j=1;j<=128;j++)total+=hypot(gap/128,deviation(j*gap/128,via)-deviation((j-1)*gap/128,via))
  return total
 }
 const fixNames=[['COAST','REEF','CHANNEL','BEACON','MERGE'],
  ['COAST','CLIMB','NORTH','INLET','MERGE'],['COAST','CLIMB','SOUTH','INLET','MERGE']]
 function nextFix(s){
  const dx=gap-s.remaining
  for(let i=0;i<fixes.length;i++){
   const d=fixes[i]
   if(dx<d)return {name:fixNames[s.via][i],distance:hypot(d-dx,s.center+deviation(d,s.via)-s.z)}
  }
  const final=gap-s.length*.5
  if(dx<final)return {name:'RWY '+runwayName(s.lane,s.from),distance:hypot(final-dx,s.center-s.z)}
  return {name:'ROLLOUT',distance:0}
 }
 function start(id,from,cold=false,lane=0){
  let m=types[id],sign=from?-1:1
  if(!allowed(id,lane))throw RangeError('Runway too short for this aircraft')
  const [side,length]=runways[lane],center=Z+side
  return {id,from,via:0,sign,lane,center,length,remaining:gap+length/2+80,x:field(from)-sign*(length/2+80),y:H,z:center,vx:0,vy:0,vz:0,yaw:sign*PI/2,roll:0,pitch:0,p:0,q:0,r:0,
   throttle:0,spool:cold?0:.05,fuel:m.tank,battery:!cold,engine:!cold,brake:true,gear:true,gearDown:1,flaps:1,flapTravel:1,fan:0,spoilers:false,reverse:false,lights:!cold,ground:true,airborne:false,
   ap:false,nav:true,autoSpeed:true,targetSpeed:m.cruise*.83,targetAlt:Math.round(m.cruise*5.1),heading:from?270:90,vs:0,
   mode:0,camera:1,phase:'Stand',elapsed:0,distance:0,comfort:5,damage:0,impact:0,ias:0,aoa:0,gearLoad:0,alt:0,wind:0,pressure:1009,maxAlt:0,training:false}
 }
 // South ramp, Bravo taxiway and a 54 m radius return onto the runway.
 // Compute steering from the cross-track error and curvature, never by
 // snapping position or velocity. The reciprocal route mirrors the turn.
 function lineup(s){
  // The short flight starts on the centerline, clear of the turning pad.
  const behind=min(1640,s.length*.5-120)
  s.x=field(s.from)-s.sign*behind;s.z=s.center;s.remaining=gap+behind
  return s
 }
 function apron(s){
  s.x=field(s.from)+s.sign*(465-s.length/2);s.z=s.center-108
  s.yaw=-s.sign*PI/2;s.taxi=true;s.longTaxi=true;s.taxiStep=0
  s.taxiLeft=465+54*PI;s.centerError=0;s.remaining=gap+s.length/2-465
  return s
 }
 function groundPath(s){
  const u=(s.x-field(s.from))*s.sign+s.length/2,v=s.z-s.center
  let err=0,theta=0,rate=0
  if(u<0||s.taxiStep===1){
   s.taxiStep=1
   theta=clip(atan2(-u,-v-54),0,PI)
   err=hypot(u,v+54)-54;rate=1/54
   s.taxiLeft=(PI-theta)*54
   if(u>=0&&v>-27){s.taxi=false;s.taxiStep=2;s.taxiLeft=0;return 0}
  }else{
   err=-v-108;s.taxiLeft=u+54*PI
  }
  s.centerError=err
  s.steerAim=s.sign*(theta-PI/2+clip(.065*err,-.66,.66))
  const speed=hypot(s.vx,s.vz)
  const curvature=rate/Math.max(.02,min(.6/max(1,speed),.065)/(1+.013*speed))
  return clip(s.sign*curvature+wrap(s.steerAim-s.yaw)*2.34,-1,1)
 }
 function step(s,c,dt,weather=0){
  if(s.failed||s.secured)return
  const m=types[s.id],g=9.80665,prop=m.prop
  const h=max(0,s.y-H),rho=1.225*exp(-s.y/9100),mass=m.mass-(m.tank-s.fuel)+(s.payload||0)
  s.pressure=1013.25*exp(-s.y/8430)
  s.elapsed+=dt
  // Engine-driven pumps move control surfaces continuously under load.
  const pressure=s.battery||s.spool>.21?1:0
  const gearRate=dt*pressure/(m.id>=4?6.1:3.55)
  s.gearDown=clip(s.gearDown+clip(+s.gear-s.gearDown,-gearRate,gearRate),0,1)
  const flapRate=dt*pressure/(m.id>=4?4.6:2.9)
  s.flapTravel+=clip(s.flaps-s.flapTravel,-flapRate,flapRate)
  s.fan=(s.fan+dt*(prop?168:354)*s.spool)%(PI*2)
  const gust=weather*(1.7*sin(s.elapsed*1.91)+1.1*sin(s.elapsed*3.9))
  s.wind=weather*4+gust
  const wx=weather*1.4,wz=s.wind,wy=gust*.22
  let sy=sin(s.yaw),cy=cos(s.yaw),ct=cos(s.pitch),st=sin(s.pitch),sr=sin(s.roll),cr=cos(s.roll)
  const vx=s.vx-wx,vz=s.vz-wz,vy=s.vy-wy
  const speed=hypot(vx,vz,vy),fwd=vx*sy+vz*cy,side=vx*cy-vz*sy
  const along=s.vx*sy+s.vz*cy,slip=s.vx*cy-s.vz*sy
  const air=max(0,fwd*ct+vy*st),q=.5*rho*speed*speed
  // Resolve the airstream against the banked wing. Right wing down
  // rotates body up toward the right and body right toward the ground.
  const down=fwd*st-vy*ct
  const alpha=atan2(down*cr-side*sr,max(4,air))
  const beta=atan2(side*cr+down*sr,max(8,air))
  s.aoa=alpha/rad;s.ias=speed*sqrt(rho/1.225);s.slipAngle=beta/rad
  const stallAngle=(15.6-1.1*s.flapTravel)*rad
  const cl0=.24+.19*s.flapTravel,slope=5.25
  const stallSpeed=sqrt(2*mass*g/(rho*m.area*(cl0+slope*stallAngle)))
  s.vr=stallSpeed*1.15;s.stallSpeed=stallSpeed
  const left=(field(1-s.from)-s.x)*s.sign,aim=left-s.length/2+aimOffset
  s.remaining=left
  const d=gap-left
  const bend=d>entry&&d<entry+span
  s.guidance=s.center+deviation(d,s.via)
  s.crossTrack=(s.z-s.guidance)*s.sign
  // Analytical slope and horizontal curvature feed forward the bank demand.
  const phaseAngle=(d-entry)*rate,turnScale=bend?amplitude[s.via]*rate:0
  const tangent=turnScale*(s.via?sin(2*phaseAngle):cos(2*phaseAngle)-cos(4*phaseAngle))
  const curve=2*turnScale*rate*(s.via?cos(2*phaseAngle):2*sin(4*phaseAngle)-sin(2*phaseAngle))/(1+tangent*tangent)**1.5
  s.glide=aim>0?h-aim*.052:0
  s.rangeToAim=aim
  const auto=s.ap&&s.battery
  let pitch=c.pitch||0,roll=c.roll||0,rudder=c.rudder||0
  let targetPitch,bank
  let height=s.targetAlt,target=s.targetSpeed
  let descending=aim<height*20+3500&&s.nav
  // Intercept the glide from below. Do not enter final on liftoff.
  const land=descending&&s.airborne&&(h>=aim*.052-8||aim<1500)
  if(auto){
   if(s.nav){
    const approach=1.27*sqrt(2*mass*g/(rho*m.area*1.85))
    target=min(target,approach+max(0,aim-2700)*.009)
    if(s.airborne){
     height=min(height,max(0,aim*.052))
     s.flaps=aim<1650?2:1
     s.gear=s.id===0||aim<2060||h<48
     // Never dump lift to chase a transient gust during final.
     // Unload the speed brakes before adding approach flaps.
     s.spoilers=descending&&aim>8800&&h>260&&s.flaps===0&&speed>target*1.14&&alpha<.085&&speed>stallSpeed*1.62
    }
    if(land&&h<12)target=approach*.96
   }
   let angle=s.nav?s.sign*(PI/2-atan2(tangent,1))+clip(s.crossTrack/max(95,speed*(bend?10:6)),-.62,.62)+s.sign*wz/max(25,speed):s.heading*rad
   bank=clip(wrap(angle-s.yaw)*2-(s.nav?s.sign*atan2(curve*speed*speed,g):0),-.44,.44)
   s.commandBank=bank
   if(s.ground)rudder=clip(s.crossTrack*.13+wrap(s.sign*PI/2-s.yaw)*3,-1,1)
   let climb=clip((height-h)*.28+(land&&aim>0&&aim*.052<s.targetAlt+5?-speed*.052:0),-min(18,speed*.105),min(15,speed*.105))
   if(!s.nav&&s.vs)climb=s.vs
   if(land&&h<13)climb=-min(max(.64,h*.29),speed*.055)
   if(land&&aim<0)climb=-.85
   const trim=(mass*g/(max(1,q)*m.area*max(.7,cr))-cl0)/slope
   targetPitch=clip(atan2(climb,max(12,speed))+trim+clip((climb-s.vy)*.011,-.07,.08),-.16,.235)
   if(s.autoSpeed){
    const drag=q*m.area*(m.cd+.045*(cl0+alpha*slope)**2+.011*s.flapTravel+s.gearDown*.023)
    const feed=(drag+mass*g*climb/max(speed,20))/(m.thrust*max(.35,1-(prop?.6:.21)*speed/m.cruise))
    s.throttle=clip(feed+(target-speed)*.06,.035,1)
    if(!s.airborne)s.throttle=(s.x-field(s.from))*s.sign< -s.length/2+25?clip(.09+(7.6-along)*.1,.035,.56):1
    if(land&&h<5)s.throttle=0
   }
   if(s.ground&&s.airborne){s.brake=true;s.spoilers=true;s.throttle=0;s.reverse=!prop&&along>15}
  }
  if(s.taxi){
   const steering=groundPath(s)
   if(auto&&s.taxi){
    rudder=steering
    if(s.autoSpeed){
     const goal=6.1+clip((s.taxiLeft-180)/29,0,3.2)
     const idle=mass*g*.018/m.thrust
     s.throttle=s.brake?0:clip(idle+(goal-along)*(prop?.19:.122),0,.43)
    }
   }
  }
  s.tiller=rudder
  if(s.fuel<=0)s.engine=false
  s.spool+=((s.engine?max(.045,s.reverse?.65:s.throttle):0)-s.spool)*(1-exp(-dt/(prop?.56:1.65)))
  s.fuel=max(0,s.fuel-dt*m.burn*(s.engine?.09+.91*s.spool:0))
  const thrust=m.thrust*s.spool*(rho/1.225)**.76*max(.26,1-(prop?.60:.21)*speed/m.cruise)*(s.reverse&&s.ground?-.52:1)
  // Airflow detaches progressively beyond the critical angle. Lowering
  // the nose restores attached flow with a short lag, even at low speed.
  const excess=abs(alpha)-stallAngle
  const detached=s.ground?0:clip(excess/.19,0,1)
  const previous=s.separation||0
  const stall=s.separation=previous+(detached-previous)*(1-exp(-dt/(detached>previous?.1:.29)))
  s.stall=!s.ground&&(excess>0||stall>.17)
  s.slow=!s.ground&&!s.stall&&speed<stallSpeed*.96
  s.overspeed=s.ias>m.cruise*1.11||s.gearDown>.1&&s.id>0&&s.ias>m.cruise*.79
  let cl=clip(cl0+alpha*slope,-1.3,2.02)*(1-.69*stall)*(s.spoilers?.37:1)
  let lift=q*m.area*cl,drag=q*m.area*(m.cd+.045*cl*cl*(1-.43*exp(-max(0,s.agl??h)/(m.span*.22)))+.011*s.flapTravel+s.gearDown*.023+(s.spoilers?.14:0)+.36*stall+.45*beta*beta)
  const inertia=clip(1.22-m.length*.009,.53,1.2)
  const authority=clip((speed/stallSpeed)**2,.08,1.15)*(1-.48*stall)
  const [rollLimit,pitchLimit,yawLimit]=controls[s.id]
  const assist=s.mode===0?1:s.mode===1?.38:0
  if(!auto){
   const trim=(mass*g/(max(1,q)*m.area*max(.7,cr))-cl0)/slope
   targetPitch=clip(trim,-.055,.145)+pitch*.23
   bank=roll*.71
  }
  const flightRate=auto||s.mode===0?clip((targetPitch-s.pitch)*2.5,-.62,.62):pitch*.58-(alpha-.04)*.58-.08*s.pitch
  const groundPitch=fwd>s.vr*.93&&!s.airborne?(auto?.156:Math.max(0,pitch)*.195):0
  const pitchRate=s.ground?(groundPitch-s.pitch)*3.1:flightRate-Math.sign(alpha)*stall*.43
  const rollRate=s.ground?-s.roll*5:auto||s.mode===0?wrap(bank-s.roll)*2.5:roll*rollLimit*rad-s.roll*assist
  const yawRate=s.ground?rudder*min(.6,abs(along)*.065)/(1+.013*abs(along)):
    lift*sr/(mass*max(12,speed))+rudder*yawLimit*rad*authority+beta*(auto?.32:1.3)
  const turnLimit=rollLimit*rad,rotationLimit=pitchLimit*rad
  s.q+=(clip(pitchRate*authority,-rotationLimit,rotationLimit)-s.q)*(1-exp(-dt*5.2*inertia))
  s.p+=(clip(rollRate*authority,-turnLimit,turnLimit)-s.p)*(1-exp(-dt*5.1*inertia))
  s.r+=(yawRate-s.r)*dt*(s.ground?9:3.4)
  s.pitch=clip(s.pitch+s.q*dt,-1.46,1.46);s.roll=wrap(s.roll+s.p*dt);s.yaw=wrap(s.yaw+s.r*dt)
  // Wind axes in the horizontal heading frame (forward, right, up).
  // Lift is perpendicular to both airflow and wing span. Drag opposes
  // the air-relative velocity, including vertical gusts and sideslip.
  const inv=1/max(.01,speed),fx=fwd*inv,fy=vy*inv,fz=side*inv
  const lx=-fz*ct*sr-fy*cr,lz=(fx*ct+fy*st)*sr,ly=fx*cr-fz*st*sr
  const liftScale=lift/max(.01,hypot(lx,ly,lz))
  const sideForce=-q*m.area*.68*beta
  const acc=(thrust*ct-drag*fx+liftScale*lx+sideForce*(lz*fy-ly*fz))/mass
  const lateral=(-drag*fz+liftScale*lz+sideForce*(ly*fx-lx*fy))/mass
  const normal=(thrust*st-drag*fy+liftScale*ly+sideForce*(lx*fz-lz*fx))/mass
  // Wheel braking builds as weight returns to the tires. Spoilers dump
  // lift after touchdown, reverse thrust stays independent of grip.
  const wet=clip((weather-.18)/.82,0,1),weight=clip(1-normal/g,0,1.5)
  const rolling=(s.brake?.47-.13*wet:.018)*weight*g
  const v=s.ground?max(0,along+(acc-rolling)*dt):along+acc*dt
  const u=s.ground?slip*exp(-dt*(6-1.45*wet)):slip+lateral*dt
  s.loadFactor=s.ground?1:(normal*ct*cr-acc*st*cr+lateral*sr)/g
  s.vx=v*sy+u*cy;s.vz=v*cy-u*sy
  if(s.ground&&(fwd<stallSpeed*.85||normal<g||s.brake))s.vy=0
  else s.vy+=dt*(normal-g)
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.distance+=dt*hypot(s.vx,s.vz)
  // Damped shock strut travel drives the wheels and cockpit together.
  const sag=s.ground?.12*weight:0
  s.strutRate=(s.strutRate||0)+dt*(145*(sag-s.gearLoad)-18*(s.strutRate||0))
  s.gearLoad=clip(s.gearLoad+dt*s.strutRate,0,1)
  if(s.y<=H){
   if(!s.ground){
    const k=runway(s.x,s.z)
    const sink=abs(s.vy)
    s.impact=max(s.impact,sink);s.landed=k;s.strutRate=min(21,sink*4.1)
    s.damage=max(s.damage,clip((sink-2)*.14+abs(s.roll)*.82,0,1))
    if(!s.gear||s.gearDown<.975||k<0||abs(s.roll)>.32||s.impact>7.2||abs(slip)>10){s.failed='Hard landing or outside a runway';return}
   }
   // A firm arrival can rebound. Do not latch rollout or autobrakes
   // until the aircraft settles, and retain the worst impact for grading.
   if(!s.ground&&s.vy< -3.6&&!s.spoilers&&v>stallSpeed*.9){
    s.vy=min(1.65,(-s.vy-3.6)*.55);s.y=H+.001;s.phase='Bounce'
    s.bounces=(s.bounces||0)+1;s.alt=.001;return
   }
   s.ground=true;s.y=H;s.vy=0
   if(s.taxi){
    const u=(s.x-field(s.from))*s.sign+s.length/2,off=s.z-s.center
    const dist=u<0||s.taxiStep===1?abs(hypot(u,off+54)-54):abs(off+108)
    if(dist>19||u>515){s.failed='Left taxiway Bravo';return}
   }else if(runway(s.x,s.z)<0&&!(abs(s.x-field(s.from))<s.length/2+105&&abs(s.z-s.center)<30&&!s.airborne))s.failed='Left the runway'
   if(s.airborne&&s.landed!=null&&v<1){s.secured=true;s.brake=true;s.reverse=false}
  }else{
   s.ground=false;if(s.y>H+1)s.airborne=true
  }
  s.alt=max(0,s.y-H);s.maxAlt=max(s.alt,s.maxAlt)
  s.comfort=max(1,s.comfort-dt*(max(0,abs(s.loadFactor-1)-.52)*.12+(s.stall?.2:0)))
  s.phase=s.secured?'Parked':s.ground?(s.airborne?'Rollout':s.brake?'Stand':s.taxi||v<10?'Taxi':'Takeoff'):land?(h<15?'Flare':aim<2000?'Final':'Descent'):s.vy>2||!s.airborne?'Climb':s.vy< -2?'Descent':'Cruise'
 }
 return {routes,fixes,fixNames,aimOffset,deviation,routeLength,nextFix,types,start,apron,lineup,step,runway,runways,allowed,runwayName}
})()
