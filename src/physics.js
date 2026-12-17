// Distances in metres, forces in newtons. Body axes are right and forward.
const models=[
 {name:'Aera GT',mass:1480,wb:2.89,front:.46,height:.48,drive:9500,power:297000,drag:.39,mu:1.08},
 {name:'Crest SUV',mass:2180,wb:3.06,front:.54,height:.75,drive:11200,power:254000,drag:.59,mu:.92},
 {name:'Vela Spider',mass:1180,wb:2.57,front:.48,height:.42,drive:8400,power:230000,drag:.43,mu:1.13},
 {name:'Tesla Roadster',mass:1950,wb:2.89,front:.49,height:.437,drive:27600,power:1060000,drag:.32,mu:1.26,ev:true},
 {name:'Ridge V8',style:'pickup',mass:2450,wb:3.52,front:.554,height:.83,drive:15800,power:371000,drag:.71,mu:.94,awd:.44,len:2.971,width:1.099,cab:1,lock:.668,rate:20,limit:65,base:23},
 {name:'Comet RS',style:'rally',mass:1240,wb:2.53,front:.58,height:.511,drive:11400,power:222000,drag:.434,mu:1.076,awd:.55,len:2.048,width:.96,lock:.73,rate:32,limit:72,base:46},
 {name:'Falcon 68',style:'classic',mass:1730,wb:2.955,front:.532,height:.548,drive:13100,power:316000,drag:.49,mu:.979,awd:0,len:2.592,width:1.035,lock:.63,rate:22,limit:82,base:20},
 {name:'Arc One',style:'sedan',mass:2050,wb:3.12,front:.485,height:.46,drive:19600,power:542000,drag:.259,mu:1.17,awd:.46,len:2.52,width:1.022,lock:.644,rate:26,limit:91,ev:true},
 {name:'Corsa R',style:'track',mass:1320,wb:2.735,front:.428,height:.394,drive:15400,power:609000,drag:.45,mu:1.362,awd:.24,len:2.32,width:1.086,lock:.734,rate:32,limit:110,base:53},
 {name:'Terra 4x4',style:'safari',mass:2280,wb:2.908,front:.545,height:.891,drive:14500,power:251000,drag:.793,mu:.945,awd:.5,len:2.332,width:1.086,cab:1,lock:.689,rate:19,limit:58,base:26},
 {name:'Solstice S',style:'estate',mass:1865,wb:2.93,front:.56,height:.534,drive:13750,power:410000,drag:.385,mu:1.123,awd:.438,len:2.539,width:1.032,lock:.644,rate:24,limit:86,base:32},
 {name:'Kyoto XR',style:'drift',mass:1385,wb:2.687,front:.511,height:.472,drive:12700,power:389000,drag:.405,mu:1.01,awd:0,len:2.272,width:.99,lock:.86,rate:34,limit:89,base:39},
 {name:'Ion E-X',style:'hyper',mass:1925,wb:2.88,front:.465,height:.342,drive:33500,power:1475000,drag:.285,mu:1.44,awd:.35,len:2.39,width:1.082,lock:.68,rate:34,limit:121,ev:true},
 {name:'Strada V12',style:'hyper',mass:1505,wb:2.76,front:.418,height:.37,drive:18300,power:757000,drag:.361,mu:1.32,awd:.17,len:2.405,width:1.071,lock:.725,rate:33,limit:106,base:61},
 {name:'Kestrel R',style:'hyper',mass:1160,wb:2.69,front:.405,height:.335,drive:15100,power:623000,drag:.438,mu:1.45,awd:0,len:2.345,width:1.103,lock:.744,rate:37,limit:102,base:48},
 {name:'Flux EV',style:'hyper',mass:1580,wb:2.71,front:.467,height:.354,drive:22400,power:866000,drag:.278,mu:1.34,awd:.39,len:2.267,width:1.046,lock:.736,rate:35,limit:108,ev:true}
]
// Negative means standalone physics, with instantaneous preset weather.
const wheelRise=new Float32Array(4),wheelRoll=new Float64Array(4)
const damperVelocity=new Float32Array(4),compression=new Float32Array(4),wheelGrip=new Float32Array(4)
let differential=0,tractionControl=0,engineTune=0,spinFront=0,spinRear=0,tractionCut=0
function axleDrive(v,load){
 if(differential)return [0,0,1,.5][differential]
 return v.awd??(vehicle===3?load:vehicle===1?.48:.12)
}
function powerBand(v,rpm){
 if(v.ev)return 1
 // Torque builds through the midrange and drops just ahead of redline.
 let t=clamp((rpm-.11)/.59,0,1),drop=clamp((rpm-.84)/.16,0,1)
 let bottom=v.style==='classic'||v.style==='pickup'?.84:v.style==='track'||v.style==='hyper'?.66:.755
 return bottom+(1-bottom)*t*(2-t)-.107*drop*drop
}
let turnSwitch=0,turnStarted=false
let roughTires=false,surfaceFilm=-1,downpour=0
function roadWater(){return surfaceFilm<0?+rain:surfaceFilm}
let steerFactor=1,pedalFactor=1,tread=0,manual=false,selectedGear=1
const pad={axis:0,acc:0,dec:0,hand:false,jet:false}
const ratios=[14.1,24.9,35.5,47.4,59,73,119]
function gearFor(a){
 if(physicsMode>=2&&models[vehicle].ev)return 1
 let g=1
 while(g<7&&a>gearLimit(g)*.957)g++
 return g
}
const gearRPM=a=>clamp(a/gearLimit(manual?selectedGear:gearFor(a)),.09,1)
let antiLock=true
const brakeSlip=new Float32Array(4),releaseValve=new Uint8Array(4)
let brakeHold=true
let boostMode=1,pressure=1,gasBrake=0,boostLock=false,boostDelay=0
let handling=1,brakePressure=0,shiftHold=0,climate=0,glassShade=1,superUltra=false,driftSide=0
let launch=0,armed=true,powerSlide=0
let rollRate=0,pitchRate=0
let curb=0,curbPitch=0,curbRoll=0,heave=0,heaveSpeed=0,bumpLoad=0,roadFeel=1
let torqueCut=0,lastGear=0,wheelUse=0,brakeCycle=0
// Sidewalk elevation at each tire. The older, inner blocks are 84 m
// across. Service lanes and highway splines use a different road mesh.
function sidewalkHeight(X,Z){
 if(Z>178&&Z<509||onHighway(X,Z))return 0
 let sub=Z>=509,b=Z-(sub?516:0)
 let gap=min(abs(X-84*Math.round(X/84)),abs(b-84*Math.round(b/84)))
 let t=clamp((gap-(sub?6.54:9.86))/.52,0,1)
 return t*t*(3-2*t)*(sub?.15:.163)
}
function suspension(dt,v,a,off){
 const q=driverFrame
 q.x=x;q.z=z;q.yaw=yaw;q.curb=curb;q.curbRoll=curbRoll;q.curbPitch=curbPitch
 q.heave=heave;q.heaveSpeed=heaveSpeed;q.bumpLoad=bumpLoad
 wheelSuspension(q,dt,v,a,off)
 curb=q.curb;curbRoll=q.curbRoll;curbPitch=q.curbPitch
 heave=q.heave;heaveSpeed=q.heaveSpeed;bumpLoad=q.bumpLoad
}
function wheelSuspension(q,dt,v,a,off){
 const {x,z,yaw,wheelRise,compression,damperVelocity,tireState}=q
 let {curb,curbRoll,curbPitch,heave,heaveSpeed,bumpLoad}=q
 const A=sin(yaw),B=cos(yaw),track=v.hub??((v.width||1)-.16),L=v.wb*.5
 const dx=B*track,dz=-A*track,g=A*L,h=B*L
 const fl=sidewalkHeight(x+g-dx,z+h-dz),fr=sidewalkHeight(x+g+dx,z+h+dz)
 const rl=sidewalkHeight(x-g-dx,z-h-dz),rr=sidewalkHeight(x-g+dx,z-h+dz)
 const k=1-Math.exp(-72*dt)
 wheelRise[0]+=(fl-wheelRise[0])*k;wheelRise[1]+=(fr-wheelRise[1])*k
 wheelRise[2]+=(rl-wheelRise[2])*k;wheelRise[3]+=(rr-wheelRise[3])*k
 const target=(fl+fr+rl+rr)*.25,prev=curb
 curb=smooth(curb,target,56,dt)
 curbRoll=smooth(curbRoll,(fr+rr-fl-rl)/max(2,4*track),40,dt)
 curbPitch=smooth(curbPitch,(fr+fl-rr-rl)/(2*v.wb),40,dt)
 // A damped spring isolates the sprung mass from sharp steps. The camera
 // samples broad road ripples in metres, independent of display frame rate.
 const move=clamp(a/10,0,1),flex=clamp((v.height-.32)*1.6,0,1)
 const ripple=sin(.45*x+.823*z)+.46*sin(1.23*x-.64*z)+.31*sin(2.83*x+1.79*z)
 // Four unsprung contact targets and damped corner travel feed the
 // shared body. Damping is higher on rebound to settle after a curb.
 let heightSum=0
 for(let i=0;i<4;i++){
  let side=(i&1?1:-1)*track,end=i<2?L:-L
  let u=x+B*side+A*end,t=z-A*side+B*end
  let signal=sin(.45*u+.823*t)+.46*sin(1.23*u-.64*t)+.31*sin(2.83*u+1.79*t)
  let road=wheelRise[i]+move*signal*(off?.021:.0033)
  // A bent upright reduces available spring rate and rebound control on
  // that corner. The wheel still follows the pavement instead of sinking.
  const bend=tireState[i].bent
  let freq=(35-flex*9)*(1-.19*bend),damping=(damperVelocity[i]>0?1.23:1.64)*(1-.43*bend)
  damperVelocity[i]+=((road-compression[i])*freq-damping*damperVelocity[i])*freq*dt
  compression[i]+=damperVelocity[i]*dt
  heightSum+=compression[i]
 }
 const base=heightSum*.25+move*ripple*(off?.004:.00049)
 const rate=19-6*flex
 heaveSpeed+=((base-heave)*rate-1.19*heaveSpeed)*rate*dt
 heave+=heaveSpeed*dt
 q.curb=curb;q.curbRoll=curbRoll;q.curbPitch=curbPitch
 q.heave=heave;q.heaveSpeed=heaveSpeed
 q.bumpLoad=max(bumpLoad*Math.exp(-12*dt),min(1,abs(curb-prev)/(3.5*dt)))
}
let impactGlide=0,drift=0,vehicle=0,lat=0,omega=0,longAcc=0,roll=0,dive=0,spin=0,steering=0,slip=0,hitTimer=0
let stopTrace=null
function clearDynamics(){repair();resetChassis();turnSwitch=0;turnStarted=false;wheelRise.fill(0);wheelRoll.fill(0);brakeSlip.fill(0);releaseValve.fill(0);compression.fill(0);damperVelocity.fill(0);spinFront=spinRear=tractionCut=0;curb=curbPitch=curbRoll=heave=heaveSpeed=bumpLoad=torqueCut=lastGear=wheelUse=brakeCycle=0;rollRate=pitchRate=impactGlide=0;stopTrace=null;selectedGear=1;pressure=1;gasBrake=boostDelay=0;boostLock=false;brakePressure=shiftHold=driftSide=launch=powerSlide=0;armed=true;steer=drift=lat=omega=longAcc=roll=dive=steering=spin=slip=0}
const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
// A periodic drainage map, shared with both renderers. Values describe relative
// water accumulation, not a measured depth. Each texel spans 25 cm.
const filmTile=new Uint8Array(256*256)
for(let j=0;j<256;j++)for(let i=0;i<256;i++){
 let u=i*Math.PI/128,v=j*Math.PI/128
 let p=u+.037*sin(v*5+u)+.011*sin(19*v-u),q=v+.053*sin(u*4-v)+.016*sin(17*u+v)
 let depth=.45+.171*sin(3*p+4*q)+.166*cos(p*9-q*2)+.136*sin(3*p-12*q)+.097*sin(13*q+19*p)+.054*cos(31*p-28*q)+.034*sin(47*q+39*p)
 filmTile[j*256+i]=Math.round(255*clamp(depth,0,1))
}
function filmAt(X,Z){
 let u=X*4,v=Z*4,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j
 let a=(j&255)<<8,b=((j+1)&255)<<8,l=i&255,r=(i+1)&255
 return ((1-t)*((1-s)*filmTile[a+l]+s*filmTile[a+r])+t*((1-s)*filmTile[b+l]+s*filmTile[b+r]))/255
}
function wetTraction(depth,velocity,storm,tire){
 let t=clamp((velocity-9)/36,0,1)
 let lift=t*t*(3-2*t)*(tire===1?1.22:tire===2?.83:1)
 return clamp((storm?.788:.885)-depth*(storm?.078:.067)-lift*(.051+depth*.063),.685,.9)
}
// Arcade and Balanced use the steering rack below. Realistic and Simulation
// integrate individual tire forces, chassis yaw and wheel angular momentum.
// Drive mode (Street, Sport, Drift) is a separate choice of assists and tune.
let physicsMode=1
const tireState=Array.from({length:4},()=>({
 temp:26,wear:0,load:0,ratio:0,angle:0,rim:0,fx:0,fy:0,brake:0,bent:0,flat:0,travel:0,rotor:26,fade:0
}))
const runningGear={engine:0,cooling:0,brakes:0,gearbox:0,toe:0,glass:0,lamps:0,
 coolant:85,ax:0,ay:0,initialized:false,mode:-1,clutch:0,regen:0,impact:0,absorbed:0,scrape:0,lastPanel:0,
 flip:0,rate:0,roof:0,rest:0,foot:0,mirrors:0,detached:0}
function freshTires(){
 for(const t of tireState){t.temp=t.rotor=26;t.fade=t.wear=t.rim=t.angle=t.ratio=t.fx=t.fy=t.load=t.brake=t.bent=t.flat=t.travel=0}
}
function resetChassis(){
 freshTires()
 for(let k in runningGear)runningGear[k]=0
 runningGear.coolant=85;runningGear.mode=-1
}
function axleRadius(v){return v.radius??(vehicle===1||v.cab===1?.415:.363)}
// Radius of gyration about the vertical axis, shared with the contact
// solver. Both systems must use the same inertia when a tire force and
// a barrier impulse act on the car during the same tick.
function yawInertia(v){
 const track=v.hub??((v.width||1.01)-.16)
 return v.mass*(.226*v.wb*v.wb+.36*track*track)
}
// Rotors retain heat between stops. Brake energy is the work actually
// done on the wheel, rather than pressure times vehicle speed. A locked
// wheel heats the tire against the road while the disc stops rotating.
function heatBrake(t,v,front,work,dt,velocity,wet){
 const sport=v.style==='hyper'||v.style==='track'
 const capacity=clamp(v.mass*(front?2.88:2.25),2600,8100)*(sport?1.2:1)
 const onset=sport?510:v.style==='classic'?305:365
 const loss=(.005+.00044*velocity)*(wet?1.52:1)
 t.rotor=clamp(t.rotor+.91*max(0,work)/capacity-dt*loss*(t.rotor-(wet?19:26)),10,925)
 const hot=clamp((t.rotor-onset)/235,0,1)
 t.fade=.54*hot*hot*(3-2*hot)
}
function gearLimit(g){
 if(physicsMode<2)return ratios[g-1]
 return gearCeiling(models[vehicle],g)
}
function gearCeiling(v,g){
 const top=v.limit||78
 // Stage the reductions around each drivetrain's available power and
 // terminal speed. Single-speed EVs have no torque interruptions.
 if(v.ev)return top
 const first=clamp(10.9+v.power/v.mass*.021+(v.radius||.35)*7,8.4,26)
 const high=max(top*1.078,first*1.8),t=(g-1)/6
 return first*Math.pow(high/first,t*(1.72-.72*t))
}
function tireCondition(t,treadType=tread){
 const ideal=treadType===1?82:treadType===2?43:58,d=t.temp-ideal
 const thermal=1-clamp(d*d*(d<0?.000044:.000069),0,.34)
 return thermal*(1-.41*t.wear*t.wear)*(1-.57*t.flat-.092*t.bent)
}
function tireWork(t,watts,dt,airSpeed,wet,treadType=tread){
 // Per-corner energy balance. About 17 kJ/K reaches the tread and carcass.
 // Water extracts heat faster and track rubber wears faster under slip.
 const drag=wet?1.92:1
 const cooling=drag*(.009+.00034*airSpeed)*(t.temp-(wet?19:26))
 t.temp=clamp(t.temp+dt*(watts/17000-cooling),5,224)
 t.wear=clamp(t.wear+dt*(airSpeed/1760000+watts*(treadType===1?1.55:1)/46000000*
             (1+max(0,t.temp-105)*.027)),0,1)
 if(t.wear>=1&&watts>4500)t.flat=min(1,t.flat+dt*.27)
}
function engineHealth(dt,throttle,a,h=runningGear){
 const leak=h.cooling
 h.coolant=clamp(h.coolant+dt*((throttle?1.04:.41)+4*leak*abs(throttle)-
             (.11+.002*a)*(1-.94*leak)*(h.coolant-82)),70,145)
 return (1-.6*h.engine)*(1-.29*h.gearbox)*clamp(1-.018*(h.coolant-108),.38,1)
}
function recordTireMotion(t,normal,velocity,slipVel,slipSide,load,dt,wet,treadType=tread){
 t.load=normal
 t.ratio=slipVel/max(3,abs(velocity))
 t.angle=Math.atan2(slipSide,max(2,abs(velocity)))
 tireWork(t,load,dt,abs(velocity),wet,treadType)
}
// The driver retains the original controls and telemetry. Race opponents
// each supply a separate frame and arrays to the same tire integrator.
const driverFrame={wheelRise,wheelRoll,compression,damperVelocity,wheelGrip,tireState,
 runningGear,brakeSlip,releaseValve,directRack:false}
function cornerForces(dt,v,drive,split,brake,hand,throttle,loss,grade,grip,wet,off){
 const q=driverFrame
 q.speed=speed;q.lat=lat;q.omega=omega;q.steer=steer;q.curb=curb;q.brakePressure=brakePressure
 q.tractionControl=tractionControl;q.physicsMode=physicsMode;q.handling=handling;q.pedalFactor=pedalFactor
 q.antiLock=antiLock;q.steerFactor=steerFactor;q.tread=tread;q.radius=axleRadius(v)
 q.lock=v.lock??[.676,.616,.713,.683][vehicle]??.661
 q.rimLimit=v.ev?v.limit||100:gearLimit(lastGear||1)
 q.gasBrake=gasBrake;q.launch=launch;q.impactGlide=impactGlide;q.longAcc=longAcc
 q.spinFront=spinFront;q.spinRear=spinRear;q.wheelUse=wheelUse;q.drift=drift
 const ay=solveTires(q,dt,v,drive,split,brake,hand,throttle,loss,grade,grip,wet,off)
 speed=q.speed;lat=q.lat;omega=q.omega;steering=q.steering;brakeCycle=q.brakeCycle
 launch=q.launch;impactGlide=q.impactGlide;longAcc=q.longAcc
 spinFront=q.spinFront;spinRear=q.spinRear;tractionCut=q.tractionCut;wheelUse=q.wheelUse
 slide=q.slide;drift=q.drift;slip=q.slip
 return ay
}
// Integrate the four corners. Rim velocity is omega * loaded radius, so
// I/r² is the equivalent mass. Backward Euler on the small-slip slope is
// stable at walking speed and lets a stationary vehicle hold on a grade.
function solveTires(q,dt,v,drive,split,brake,hand,throttle,loss,grade,grip,wet,off){
 const {wheelRise,wheelRoll,compression,wheelGrip,tireState,runningGear,brakeSlip,releaseValve,
  steer,curb,brakePressure,tractionControl,physicsMode,handling,pedalFactor,antiLock,steerFactor,
  tread,radius,lock,gasBrake}=q
 let {speed,lat,omega,impactGlide,launch,spinFront,spinRear,drift,wheelUse,longAcc}=q
 let brakeCycle=0
 const m=v.mass,L=v.wb,front=L*(1-v.front),rear=L-front
 const a=abs(speed),track=v.hub??((v.width||1.01)-.16)
 const h=runningGear,strict=physicsMode===3,tall=clamp((v.height-.37)*2.4,0,1)
 const roadsterLaunch=launch>0
 const inertia=yawInertia(v)
 const traction=(handling===2?.12:1)*[1,.49,0][tractionControl]
 const motor=v.ev?min(1850,v.power/42):v.style==='classic'?670:515
 const coast=(!throttle&&!hand&&speed>0)?motor*clamp(a*.36,0,1):0
 h.regen=v.ev?clamp((coast+brakePressure*m*1.2)*a/max(18000,v.power*.16),0,1):0
 const downforce=clamp(v.power/m/500,0,1)*(1-.85*tall)*(v.style==='track'?.99:.56)*speed*speed
 const total=m*9.81+downforce
 const frontLoad=clamp((m*(9.81*v.front-h.ax*v.height/L)+.425*downforce)/total,.095,.893)
 const transfer=clamp(h.ay*v.height*m/(2*track*total),-.495,.495)
 const brakeForce=brake?brakePressure*pedalFactor*total*1.37*(1-.53*h.brakes):0
 const frontBias=clamp(v.front+.168,.56,.735)
 // Speed-sensitive steering keeps useful range at freeway speed while
 // retaining full lock for parking. Slip-angle headroom permits turn-in.
 const angleCap=(strict?.061:.047)+(handling===1?.017:0)+(handling===2?.108:0)
 const speedCap=(1+clamp((a-4)*.09,0,1)*angleCap*a*a/(grip*9.81*L))
 const want=q.directRack?Math.tan(steer*lock):steer*speedCap*(1+(steerFactor-1)*.68)/Math.hypot(1/Math.tan(lock),a*a/(grip*9.81*L))
 const beta=Math.atan2(lat,max(3,a)),counter=(handling!==2&&speed>5&&!hand)?clamp(beta*(strict?.28+.12*tall:.46),-.13,.13):0
 const steering=clamp((q.directRack?steer*lock:Math.atan(want)+counter)+h.toe,-lock,lock)
 const curve=Math.tan(steering)/L
 const targetYaw=clamp(want*speed/L,-grip*9.81/max(a,4),grip*9.81/max(a,4))
 if(!h.initialized||h.mode!==physicsMode){
  h.initialized=true;h.mode=physicsMode
  for(const t of tireState){t.rim=speed;t.brake=0;t.fy=0}
  brakeSlip.fill(0);releaseValve.fill(0)
 }
 // Stability control brakes the outside front on oversteer, or the
 // inside rear on understeer. Its actuator goes through the same tire
 // friction limit, brake wear and ABS valves as the driver's pedal.
 const canAssist=!hand&&handling!==2&&tractionControl!==2&&speed>5
 const excessYaw=max(0,abs(omega)-abs(targetYaw)-.018)
 const esc=canAssist?clamp((abs(beta)-.019)*19+excessYaw*6,0,1):0
 const correction=targetYaw-omega+beta*1.91
 const over=correction*omega<0||abs(beta)>.064
 const active=(correction<0?0:1)+(over?0:2)
 const response=clamp(abs(correction)*3.79,0,1)*esc*(strict?.84:1)
 let prevLeft=0,fx=0,fy=0,moment=0,peak=0,burnF=0,burnR=0,cut=0
 for(let i=0;i<4;i++){
  const t=tireState[i],side=i&1?1:-1,u=track*side,zp=i<2?front:-rear
  const axle=i<2?frontLoad:1-frontLoad
  const deflect=(wheelRise[i]-compression[i])*.95
  // Front roll stiffness is higher on road cars. Divide load transfer
  // between axles, with the unloaded inside tires able to leave the road.
  const stiffness=i<2?.555:.445
  const normal=total*axle*clamp(.5-side*transfer*stiffness/axle,.001,.999)*clamp(1+deflect,.85,1.14)
  t.travel=(compression[i]-curb)+clamp((normal/(m*9.81*.25)-1)*(.054+.037*tall),-.088,.105)
  const cap=normal*wheelGrip[i]*clamp(1-.07*(normal*4/total-1),.88,1.06)
  const angle=(i<2?Math.atan2(curve*L,1-curve*u):0)+side*t.bent*.067
  const ca=cos(angle),sa=sin(angle),vx=speed-u*omega,vy=lat+zp*omega
  const along=vx*ca+vy*sa,across=vy*ca-vx*sa,ref=max(3,abs(along))
  const slipRatio=(t.rim-along)/ref
  const bias=i<2?split:1-split
  // Equal torque open differential with limited-slip reaction scaled by
  // wheel speed difference. A lifted wheel cannot power the car on its own.
  const other=tireState[i^1]
  if(!(i&1))prevLeft=t.rim
  const diff=clamp(((i&1?prevLeft:other.rim)-t.rim)*39,-abs(drive)*.075,abs(drive)*.075)
  const allowed=cap*1.054
  const raw=drive*bias*.5+diff*bias
  let driveForce=raw
  if(raw>0&&slipRatio>.048){
   const intervene=traction*clamp((slipRatio-.048)*13,0,1)
   driveForce-=intervene*max(0,raw-allowed*clamp(.87-(slipRatio-.092)*6,0,.87))
   if(driveForce<raw)cut=max(cut,intervene)
  }
  driveForce-=coast*bias*.5
  const assist=i===active?response*cap*(1-.53*h.brakes):0
  const foot=max(assist,brakeForce*.5*(i<2?frontBias:1-frontBias))
  let pressureNow=foot*(1-t.fade)*(1-.41*t.bent)
  if(foot>0&&antiLock&&a>2&&!hand){
   const neg=-Math.sign(along)*slipRatio
   if(neg>.145)releaseValve[i]=1
   else if(neg<.072)releaseValve[i]=0
   t.brake=clamp(t.brake+dt*(releaseValve[i]?-14:8),.18,1)
   pressureNow*=t.brake
   if(t.brake<.999||releaseValve[i])brakeCycle=1
  }else{releaseValve[i]=0;t.brake=1}
  if(hand&&i>=2)pressureNow=normal*2.15*(1-.41*t.bent)*(1-t.fade)
  const massEq=clamp(m*.0107,11,35)+bias*m*.004
  const free=t.rim+dt*driveForce/massEq
  const forecast=free-clamp(free,-dt*pressureNow/massEq,dt*pressureNow/massEq)
  // Combined slip on a friction ellipse. The nonlinear drop beyond peak
  // models sliding rubber, without separately allocating two full grips.
  const stiff=(off?8:14)*cap/ref
  const trialX=stiff*(forecast-along)/(1+dt*stiff/massEq)
  const alpha=Math.atan2(across,ref)
  const trialY=-cap*alpha*(off?6.2:10.4)
  const utilization=Math.hypot(trialX,trialY)/max(1,cap)
  const skid=clamp((abs(slipRatio)-.16)*1.28+max(0,abs(alpha)-.16)*1.53,0,1)
  const fade=1-skid*(wet?.31:.19)
  const scale=fade/max(fade,utilization)
  const longitudinal=trialX*scale
  const targetY=trialY*scale
  t.fy=smooth(t.fy,targetY,ref/.224,dt)
  const lateral=clamp(t.fy,-sqrt(max(0,cap*cap-longitudinal*longitudinal)),sqrt(max(0,cap*cap-longitudinal*longitudinal)))
  const predicted=free-dt*longitudinal/massEq
  const maxChange=dt*pressureNow/massEq
  const braked=predicted-clamp(predicted,-maxChange,maxChange)
  const work=.5*massEq*(predicted*predicted-braked*braked)
  heatBrake(t,v,i<2,work,dt,a,wet)
  t.rim=clamp(braked,-38,1.07*q.rimLimit)
  if(hand&&i>=2)t.rim=0
  if(!driveForce&&!pressureNow&&a<.03&&abs(t.rim)<.05)t.rim=0
  t.fx=longitudinal
  const bodyX=longitudinal*ca-lateral*sa,bodyY=longitudinal*sa+lateral*ca
  fx+=bodyX;fy+=bodyY;moment+=zp*bodyY-u*bodyX
  const shear=abs(longitudinal*(t.rim-along))+abs(lateral*across)
  recordTireMotion(t,normal,along,t.rim-along,across,shear,dt,wet,tread)
  brakeSlip[i]=brake?clamp(-t.ratio*Math.sign(along),0,1):0
  peak=max(peak,min(1,utilization))
  const burn=max(0,t.ratio)
  if(i<2)burnF=max(burnF,burn);else burnR=max(burnR,burn)
  wheelRoll[i]=(wheelRoll[i]+dt*t.rim/((v.wheelRadii?.[i]??radius)*(1-.19*t.flat)))%(2*Math.PI)
 }
 let ax=fx/m-loss*Math.sign(speed)-9.81*grade-gasBrake*9.1
 let ay=fy/m
 h.ax=smooth(h.ax,ax,13,dt);h.ay=smooth(h.ay,ay,15,dt)
 const old=speed
 omega=clamp(omega+moment/inertia*dt,-5.7,5.7)
 // Rotate momentum back into body axes. Integration order conserves
 // world linear momentum for a spinning car with negligible tire forces.
 let d=omega*dt,sv=speed+ax*dt,lv=lat+ay*dt
 speed=sv*cos(d)+lv*sin(d)
 lat=lv*cos(d)-sv*sin(d)
 if(!throttle&&(brake||hand||abs(grade)<.017)&&abs(old)<.28&&(speed*old<=0||abs(speed)<.064)){
  speed=0
  if(abs(lat)<.18&&abs(omega)<.12){lat=omega=0;for(let t of tireState)t.rim=t.fy=0}
 }
 if(roadsterLaunch){
  const pulse=min(dt,launch)
  speed=old+pulse*60/2.237/.6+ax*(dt-pulse)
  launch=launch-pulse<1e-7?0:launch-pulse
  for(const t of tireState)t.rim=speed
 }
 const parking=clamp(1-a/3,0,1)
 if(parking>0&&!impactGlide&&!hand){
  omega=smooth(omega,speed*curve,parking*18,dt)
  lat=smooth(lat,omega*rear,parking*18,dt)
 }
 if(!steer&&!hand&&!impactGlide&&abs(omega)<.001&&abs(lat)<.005)lat=omega=0
 impactGlide=max(0,impactGlide-dt)
 if(!strict&&!steer&&!hand&&!impactGlide&&abs(beta)<.04){
  // The assisted rack damps a small residual wobble near centre.
  omega*=Math.exp(-8*dt);lat*=Math.exp(-8*dt)
 }
 spinFront=smooth(spinFront,min(1.6,burnF),17,dt);spinRear=smooth(spinRear,min(1.6,burnR),17,dt)
 q.tractionCut=cut
 wheelUse=smooth(wheelUse,peak,16,dt)
 const slide=Math.atan2(lat,max(a,3))
 drift=smooth(drift,a>4.7?clamp((abs(slide)-.068)*3.2,0,1):0,8,dt)
 q.slip=abs(slide)+.52*max(brakeSlip[0],brakeSlip[1],brakeSlip[2],brakeSlip[3])+.35*max(spinFront,spinRear)
 longAcc=smooth(longAcc,ax,9,dt)
 q.speed=speed;q.lat=lat;q.omega=omega;q.steering=steering;q.brakeCycle=brakeCycle
 q.launch=launch;q.impactGlide=impactGlide;q.longAcc=longAcc;q.slide=slide
 q.spinFront=spinFront;q.spinRear=spinRear;q.drift=drift;q.wheelUse=wheelUse
 return ay
}

function step(dt){
 // This remains a fixed 120 Hz solver even if callers request a large step.
 if(dt>1/120+1e-8){
  const n=Math.ceil(dt*120)
  for(let j=0;j<n;j++)step(dt/n)
  return
 }
 const oldX=x,oldZ=z,oldYaw=yaw
 if(runningGear.flip||runningGear.rate){
  tumble(dt);return
 }
 if(physicsMode<2)runningGear.initialized=false
 const v=models[vehicle],m=v.mass,L=v.wb,lf=L*(1-v.front),lr=L-lf,a=abs(speed)
 const auto=typeof roadPilot!=='undefined'&&roadPilot.active?roadPilot.command(dt,v):null
 const gas=auto?auto.gas:keys.w?1:pad.acc,pedal=auto?auto.brake:keys.s?1:pad.dec
 const fwd=gas>.04,back=pedal>.04,hand=!!keys[' ']||pad.hand,input=auto?auto.axis:keys.a||keys.d?(keys.d?1:0)-(keys.a?1:0):pad.axis
 const soil=typeof Aurelia!=='undefined'&&!endless&&x>Transit.U+6090?Aurelia.onRoad(x,z):0
 const gravel=soil===2
 const off=soil?gravel:onHighway(x,z)?!paved(x,z):(z<=178||z>=509)&&min(abs(x-84*round(x/84)),abs((z>=509?z-516:z)-84*round((z>=509?z-516:z)/84)))>(z>=509?6.6:10)
 roughTires=off
 suspension(dt,v,a,off)
 const ford=off&&(z< -2926||typeof shallows!=="undefined"&&shallows(x,z))
 const film=ford?1:roadWater(),wet=film>.001&&!interiorZone(x,z),storm=climate===4
 const compound=tread===1?(off?.73:wet?1.118-.248*film:1.118):tread===2?(off?1.33:.957):1
 const surfaceGrip=v.mu*compound*(gravel?(v.style==='rally'?.86:.741):off?(v.cab===1||v.style==='rally'?.83:.61):1)
 // Four contact patches. Lateral load transfer makes the outside
 // patch count more. One tire in a puddle no longer wets an entire axle.
 let track=v.hub??((v.width||1.01)-.16),A=sin(yaw),B=cos(yaw)
 let transfer=clamp(omega*speed*v.height/(19.62*track),-.41,.41)
 let left=.5+transfer,right=1-left,frontWater=0,rearWater=0
 for(let i=0;i<4;i++){
  let side=(i&1?1:-1)*track,offset=i<2?lf:-lr
  let u=x+A*offset+B*side,t=z+B*offset-A*side
  let water=ford?1:wet?filmAt(u,t):0
  let weight=i&1?right:left
  if(i<2)frontWater+=weight*water;else rearWater+=weight*water
  let mu=surfaceGrip
  if(handling===0||physicsMode>=2){
   let loose=onHighway(u,t)?!paved(u,t):sidewalkHeight(u,t)>.08
   if(loose!==off)mu=loose?surfaceGrip*(tread===2?.85:.67):surfaceGrip*(tread===2?1.12:1.41)
   mu*=clamp(1+(wheelRise[i]-compression[i])*.72,.9,1.055)
  }
  wheelGrip[i]=mu*(physicsMode>=2?tireCondition(tireState[i]):1-.47*tireState[i].flat-.063*tireState[i].bent-.18*tireState[i].wear)*(wet?1-(1-wetTraction(water,a,storm,tread))*film:1)
 }
 let muF=left*wheelGrip[0]+right*wheelGrip[1]
 let muR=left*wheelGrip[2]+right*wheelGrip[3]
 const grip=v.front*muF+(1-v.front)*muR
 // Neutral dwell prevents overshooting a stop into reverse.
 if(back&&speed>.15)shiftHold=.47
 else shiftHold=back?(brakeHold?shiftHold:max(0,shiftHold-dt)):0
 const brake=!!auto&&back||fwd&&speed<-.15||back&&(speed>.15||shiftHold>0)||fwd&&back
 if(brake&&a<.16)speed=0
 const throttle=brake?0:fwd?gas:back?-pedal:0
 let transmission=1
 let ratio=manual&&!auto?selectedGear:gearFor(a)
 // Hysteresis keeps low-power vehicles from hunting between gears when
 // the interruption in torque causes a slight slowdown during an upshift.
 if((!manual||auto)&&!v.ev&&lastGear===ratio+1&&a>gearLimit(ratio)*.9)ratio=lastGear
 if(lastGear&&lastGear!==ratio&&!v.ev&&throttle>0&&(handling===0||physicsMode>=2)&&speed>0)
  torqueCut=(v.style==='classic'?.23:v.style==='hyper'?.064:.119)*(1+runningGear.gearbox)
 lastGear=ratio
 torqueCut=max(0,torqueCut-dt)
 if(manual&&!auto&&!v.ev&&throttle>0){
  let rpm=a/gearLimit(selectedGear)
  transmission=clamp((1.035-rpm)*23,0,1)*clamp(.97-(selectedGear-1)*.165+rpm*.82,.23,1)
 }
 if((handling===0||physicsMode>=2)&&throttle>0)transmission*=powerBand(v,max(.18,a/gearLimit(ratio)))
 if(physicsMode>=2&&!v.ev&&throttle>0){
  // Auto clutch with a launch slip allowance and a short disengagement
  // between ratios. The wheel torque ceiling follows gearbox reduction.
  const speedRed=gearLimit(ratio),ratioForce=v.power/max(1,speedRed*.76)
  transmission*=min(1,ratioForce/min(v.drive,v.power/max(1,a)))
  runningGear.clutch=smooth(runningGear.clutch,torqueCut>.04?.24:1,31,dt)
  transmission*=.42+.58*runningGear.clutch
 }
 transmission*=engineHealth(dt,throttle,a)
 if(typeof Dispatch!=='undefined'&&Dispatch.driveFactor)transmission*=Dispatch.driveFactor(a)
 const tune=engineTune===1?1.105:engineTune===2?1.216:1
 // Limit commanded torque, not an existing velocity after a downgrade or impact.
 const top=v.limit??(vehicle===3?115:78)
 const governor=throttle>0?clamp((top-speed)*(v.launchGrip?8:.72),0,1):throttle<0?clamp((speed+12)*1.5,0,1):1
 const force=throttle*transmission*tune*governor*(1-.66*min(1,torqueCut*22))*min(v.drive,v.power/max(a,1))*(throttle<0?.56:1)
 brakePressure=smooth(brakePressure,brake?(back?pedal:gas):0,brake?34:44,dt)
 let loadF=clamp(v.front-longAcc*v.height/(9.81*L),.25,.8)
 let capF=muF*m*9.81*loadF,capR=muR*m*9.81*(1-loadF)
 // Launch tire calibration changes forward traction only. It tapers away
 // after 60 mph and never alters braking, cornering grip or four-wheel mode.
 if(physicsMode<2&&throttle>0&&!hand&&v.launchGrip>1&&a<36){
  const traction=1+(v.launchGrip-1)*clamp((36-a)/9,0,1)
  capF*=traction;capR*=traction
 }
 let driveF=axleDrive(v,loadF)
 let F=clamp(force*driveF,-capF,capF),R=clamp(force*(1-driveF),-capR,capR)
 let assist=clamp((a-6)/22,0,1),quick=handling!==0||physicsMode===0
 let slipControl=[.046,.32,.91][tractionControl]
 let excessF=clamp(force*driveF/capF-1,0,1.5),excessR=clamp(force*(1-driveF)/capR-1,0,1.5)
 if(physicsMode<2){
 spinFront=smooth(spinFront,excessF*slipControl,throttle?17:26,dt)
 spinRear=smooth(spinRear,excessR*slipControl,throttle?17:26,dt)
 tractionCut=tractionControl!==2&&throttle>0?(1-slipControl)*max(excessF,excessR):0
 if(tractionControl&&throttle>0){
  F*=1-.21*min(spinFront,1)
  R*=1-.23*min(spinRear,1)
 }
 }
 let rate=input?(steer*input<0?38:quick?23-4*assist:17-3*assist):34+12*assist
 steer=smooth(steer,input,rate*steerFactor,dt)
 if(!input&&abs(steer)<.001)steer=0
 if(turnSwitch*steer>.6&&a>1.5)turnStarted=true
 if(turnStarted&&abs(steer)<.17){turnSwitch=0;turnStarted=false}
 let effort=abs(steer),sgn=Math.sign(speed)
 // Each caliper has an independent pressure-release valve. Hysteresis
 // prevents the modulator switching twice at the same slip threshold.
 let lockFront=0,lockRear=0
 if(physicsMode<2){
 brakeCycle=0
 for(let i=0;i<4;i++){
  const mu=wheelGrip[i],gripRatio=mu/(v.mu*compound)
  let command=brake?brakePressure*pedalFactor*(i<2?1.24:1.14):0
  let spinning=command>.03&&a>1.32&&!(hand&&i>=2)
  let demand=spinning?command/max(.34,gripRatio):0
  let target=demand<=1?.105*demand:.105+min(.895,(demand-1)*6)
  let control=antiLock&&a>2.26
  if(!control||demand<1||brakeSlip[i]<.074)releaseValve[i]=0
  else if(brakeSlip[i]>.137)releaseValve[i]=1
  if(control&&demand>1){
   brakeCycle=1
   target=releaseValve[i]?.042:min(target,.19)
  }
  brakeSlip[i]=smooth(brakeSlip[i],target,control?26:17,dt)
  let sliding=clamp((brakeSlip[i]-.16)/.78,0,1)*(i&1?right:left)
  if(i<2)lockFront+=sliding
  else lockRear+=sliding
 }
 if(brake){
  let braking=-sgn*min(!quick||v.style==="hyper"?1:Infinity,brakePressure*pedalFactor*(1.17+.17*assist))*(1-(quick?.144:.265)*effort*effort)
  const skidPenalty=wet?.31:.21
  braking*=1-.46*runningGear.brakes
  F=capF*braking*(1-skidPenalty*lockFront)
  R=capR*braking*(1-.082*drift)*(1-skidPenalty*lockRear)
 }else if(hand){R=-sgn*capR*.95;F=throttle>0&&effort>.1?F*.36:-sgn*capF*.36}
 if(!quick&&!brake&&!hand){
  let traction=1-.32*effort*effort*assist
  F=clamp(F,-capF*traction,capF*traction)
  R=clamp(R,-capR*traction,capR*traction)
 }
 }
 const loss=1.25*(tireState[0].flat+tireState[1].flat+tireState[2].flat+tireState[3].flat)+(ford?min(7,a*a*.015):0)+(wet?min(.26,film*(storm?.000113:.000069)*a*a*(frontWater+rearWater)):0)+(gravel?.82:off?1.85:.21)+(throttle?0:.39)+a*.008+v.drag*a*a/m
 let scrub=effort**3*assist*(min(8.1,max(0,a-21)*.214)+drift*1.5)
 // Independent fictional braking thrusters. A finite tank permits about
 // two hard 60 mph stops. Jets cut before reverse and while off asphalt.
 if(pressure<.002)boostLock=true
 if(pressure>.22&&!brake)boostLock=false
 let fire=brake&&speed>4&&!off&&!hand&&!boostLock&&(boostMode===1||boostMode===2&&(keys.b||pad.jet))
 gasBrake=fire?min(pressure*3.3/dt,brakePressure*clamp((a-4)*.26,0,1)):0
 if(gasBrake){pressure=max(0,pressure-gasBrake*dt/3.3);boostDelay=1.25}
 else if(boostDelay>0)boostDelay-=dt
 else if(!brake)pressure=min(1,pressure+dt/10)
 const slope=x>1250&&!endless&&typeof Lands!=='undefined'&&Lands.extension(x,z)?
  .5*(Lands.height(x+sin(yaw),z+cos(yaw))-Lands.height(x-sin(yaw),z-cos(yaw))):z>1118||z< -2820?(E.ground(z+1)-E.ground(z-1))*.5*cos(yaw):0
 const accel=(F+R)/m-sgn*(loss+scrub)-9.81*slope-gasBrake*(9.4-.75*effort)
 let next=clamp(speed+dt*accel,min(speed,-12),max(speed,top))
 // Fictional cold-gas launch. One boost per standing start.
 if(speed<-.15)armed=false
 if(a<.18&&!fwd&&!back)armed=true
 const coldGas=v.coldGas||vehicle===3&&v.name==='Tesla Roadster'
 if(coldGas&&(!v.coldGas||pressure>=.30)&&v.ev&&armed&&gas>.86&&!back&&!hand&&!off&&a<.19&&bump<.01){
  launch=.6;armed=false
  if(v.coldGas){pressure-=.30;boostDelay=1.8}
 }
 if(!fwd||back||hand||bump>.03||off||!coldGas||!v.ev)launch=0
 if(launch>0){
  let t=min(launch,dt)
  if(physicsMode<2){next=speed+(60/2.237/.6)*t+accel*(dt-t);launch=max(0,launch-dt)}
  if(launch<1e-7)launch=0
 }
 if((!throttle||hand)&&next*speed<=0)next=0
 let sideAccel
 if(physicsMode>=2){
  sideAccel=cornerForces(dt,v,force,driveF,brake,hand,throttle,loss,slope,grip,wet,off)
 }else{
 speed=next;longAcc=smooth(longAcc,accel,9,dt)
 // Assisted steering rack with a lateral reserve for braking into a turn.
 let used=clamp(abs((F+R)/(grip*m*9.81)),0,1)
 let reserve=sqrt(1-(brake?.47:hand?.22:.33)*used*used)
 let boost=quick?1.22+assist*1.42+clamp((a-35)*.019,0,.8):1.09+assist*.59
 let usable=(.7*muF+.3*muR)*9.81*reserve*boost*steerFactor
 // Street reserves lateral grip on each axle using a friction ellipse.
 if(!quick){
  let sideF=muF*loadF*sqrt(max(0,1-(F/capF)**2))
  let sideR=muR*(1-loadF)*sqrt(max(0,1-(R/capR)**2))
  let aero=1+((v.style==='hyper'||v.style==='track')?.13:.04)*clamp((a/47)**2,0,1)
  usable=9.81*aero*max(.12*grip,sideF+sideR)
 }
 let lock=v.lock??[.676,.616,.713,.683][vehicle]
 let curve=(steer+runningGear.toe*4)/Math.hypot(L/Math.tan(lock),a*a/usable)*(physicsMode===0?1.15:1)
 // Front wheelspin widens the arc, rear wheelspin lets the tail rotate.
 if(tractionControl)curve*=1-.32*min(spinFront,1)+.095*min(spinRear,1)
 curve*=1-.87*lockFront
 let desired=clamp(curve*speed,-1.59,1.59)
 steering=Math.atan(curve*L)+steer*assist*.04
 let initiate=speed>5&&effort>.13&&(hand||tractionControl===2&&spinRear>.38&&effort>.47||handling===2&&fwd&&speed>10&&effort>.84)
 if(initiate&&drift<.14)driftSide=Math.sign(steer)
 let catching=driftSide*input<0&&drift>.03
 if(initiate&&!catching)powerSlide=hand?(v.style==='drift'?.83:.56):.36
 else if(!catching&&drift>.56&&fwd&&effort>.35&&handling!==0)powerSlide=.22
 else powerSlide=max(0,powerSlide-dt)
 let sliding=(hand||fwd)&&powerSlide>0&&!catching&&!brake
 drift=clamp(drift+dt*(sliding?4.9:catching?-6.6:brake?-6:wet?-2.92:-3.55),0,1)
 if(speed<4.7)drift=powerSlide=0
 if(!drift)driftSide=0
 // After a collision the tires have to regain traction. Rotate the
 // local momentum as the chassis turns so the world velocity is conserved.
 impactGlide=max(0,impactGlide-dt*(input?1.48:1))
 let loose=clamp(impactGlide*5,0,1)
 let recovery=clamp(1-bump*1.75,0,1)*(1-.97*loose)
 let target=desired*(1+drift*(v.style==='drift'?.75:.58))+driftSide*drift*(hand?.49:.19)
 if(catching)target=desired*1.13
 let stiffness=v.rate??[26,21,29,28][vehicle]
 let yawRate=(input?stiffness:37+assist*9)*(1-.46*drift)*recovery
 omega=smooth(omega,target,yawRate,dt)
 let bodySlip=clamp(omega*lr/(1+.003*a*a),-1.6,1.6)
 if(loose>0){
  let phi=omega*dt*loose,forward=speed*cos(phi)+lat*sin(phi)
  lat=lat*cos(phi)-speed*sin(phi);speed=forward
  lat-=clamp(lat,-1,1)*loose*dt*grip*5
  omega*=Math.exp(-loose*1.3*dt)
 }else if(drift>0){
  let delta=omega*dt*drift,forward=speed*cos(delta)+lat*sin(delta)
  lat=lat*cos(delta)-speed*sin(delta);speed=forward
  lat+=clamp(-lat,-1,1)*dt*grip*(catching?14:hand?1.5:4)
  let maxSlide=abs(speed)*(.78-.27*assist)
  lat=clamp(lat,-maxSlide,maxSlide)
  steering+=drift*clamp(lat/max(a,4),-.34,.34)*.72
 }
 lat=smooth(lat,bodySlip,(input?22:31)*(1-.985*drift)*recovery,dt)
 if(!input&&!hand&&bump<.02&&drift===0&&steer===0){
  if(abs(omega)<.004)omega=0
  if(abs(lat)<.04)lat=0
 }
 if(a<.05&&bump<.03&&!loose){lat=omega=0}
 sideAccel=clamp(omega*speed,-usable,usable)
 wheelUse=smooth(wheelUse,min(1,Math.hypot(used,sideAccel/(9.81*grip))),13,dt)
 slide=Math.atan2(lat,max(3,a));slip=.57*max(lockFront,lockRear)+abs(slide)+drift*abs(steer)*.5+.36*max(spinFront,spinRear)
 }
 // Independent sprung-body response. Tall vehicles take longer to settle.
 const softness=clamp((v.height-.38)/.4,0,1)
 // Tune lateral travel independently of grip. Faster, nearly critically
 // damped compression prevents a delayed counter-roll after turn-in.
 const wr=22-5*softness,wp=wr+1
 const bank=clamp(sideAccel*min(.86,v.height)*(.0047+.00054*softness),-.054,.054)
 const pitch=clamp(launch?.028:longAcc*min(.86,v.height)*.0037,-.046,.042)
 rollRate+=((bank-roll)*wr-1.91*rollRate)*wr*dt
 pitchRate+=((pitch-dive)*wp-1.84*pitchRate)*wp*dt
 roll+=rollRate*dt
 dive+=pitchRate*dt
 let radius=axleRadius(v)
 spin+=speed*dt/radius
 if(physicsMode<2)for(let i=0;i<4;i++){
  let side=(i&1?1:-1)*track
  let planar=speed-side*omega
  let velocity=i<2?planar*cos(steering)+(lat+lf*omega)*sin(steering):planar
  // Hard braking targets small negative slip. Handbrake locks the rear.
  velocity*=hand&&i>=2?0:1-brakeSlip[i]
  if(throttle>0&&!(hand&&i>=2))velocity+=min(16,abs(speed)+4)*(i<2?spinFront:spinRear)
  const t=tireState[i],share=(i&1?right:left)*(i<2?loadF:1-loadF)
  const across=lat+(i<2?lf:-lr)*omega-(i<2?planar*sin(steering):0)
  const shear=abs(velocity-planar)*abs(i<2?F:R)*.5+abs(across*sideAccel)*share*m
  recordTireMotion(t,share*9.81*m,planar,velocity-planar,across,shear,dt,wet)
  // Assisted modes keep their simple braking law but allow heat from
  // simulation mode to dissipate after the player changes presets.
  if(t.rotor>26)heatBrake(t,v,i<2,0,dt,a,wet)
  t.travel=compression[i]-curb+(share-.25)*.096
  t.rim=velocity
  wheelRoll[i]=(wheelRoll[i]+velocity*dt/((v.wheelRadii?.[i]??radius)*(1-.19*t.flat)))%(2*Math.PI)
 }
 yaw+=omega*dt
 x+=(sin(yaw)*speed+cos(yaw)*lat)*dt
 z+=(cos(yaw)*speed-sin(yaw)*lat)*dt
 contacts(dt,oldX,oldZ,oldYaw)
 if(!brake||hand||bump>.03||hitTimer>0){
  if(stopTrace&&!stopTrace.done)stopTrace=null
 }else if(speed>=0){
  if(a>3&&(!stopTrace||stopTrace.done))stopTrace={from:a,dist:0,peak:0,time:0,done:false,jet:false}
  if(stopTrace&&!stopTrace.done){
   stopTrace.dist+=Math.hypot(speed,lat)*dt
   stopTrace.time+=dt
   stopTrace.peak=max(stopTrace.peak,(a-speed)/(dt*9.81))
   stopTrace.jet=stopTrace.jet||gasBrake>.01
   if(speed===0)stopTrace.done=true
  }
 }
 rubber(dt,off)
 const cameraError=yaw+slide*.57*drift-angle
 angle+=Math.atan2(sin(cameraError),cos(cameraError))*(1-Math.exp(-(drift||bump>.08?12:input?26:35)*dt))
 if(abs(angle-yaw)>Math.PI)angle+=Math.sign(yaw-angle)*2*Math.PI
 if(!drag&&a>.4){orbit*=Math.exp(-dt*3);tilt*=Math.exp(-dt*3)}
}
