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
const gearFor=a=>1+ratios.slice(0,6).filter(v=>a>v*.957).length
const gearRPM=a=>clamp(a/ratios[(manual?selectedGear:gearFor(a))-1],.09,1)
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
  let freq=35-flex*9,damping=damperVelocity[i]>0?1.23:1.64
  damperVelocity[i]+=((road-compression[i])*freq-damping*damperVelocity[i])*freq*dt
  compression[i]+=damperVelocity[i]*dt
  heightSum+=compression[i]
 }
 const base=heightSum*.25+move*ripple*(off?.004:.00049)
 const rate=19-6*flex
 heaveSpeed+=((base-heave)*rate-1.19*heaveSpeed)*rate*dt
 heave+=heaveSpeed*dt
 bumpLoad=max(bumpLoad*Math.exp(-12*dt),min(1,abs(curb-prev)/(3.5*dt)))
}
let impactGlide=0,drift=0,vehicle=0,lat=0,omega=0,longAcc=0,roll=0,dive=0,spin=0,steering=0,slip=0,hitTimer=0
let stopTrace=null
function clearDynamics(){repair();turnSwitch=0;turnStarted=false;wheelRise.fill(0);wheelRoll.fill(0);brakeSlip.fill(0);releaseValve.fill(0);compression.fill(0);damperVelocity.fill(0);spinFront=spinRear=tractionCut=0;curb=curbPitch=curbRoll=heave=heaveSpeed=bumpLoad=torqueCut=lastGear=wheelUse=brakeCycle=0;rollRate=pitchRate=impactGlide=0;stopTrace=null;selectedGear=1;pressure=1;gasBrake=boostDelay=0;boostLock=false;brakePressure=shiftHold=driftSide=launch=powerSlide=0;armed=true;steer=drift=lat=omega=longAcc=roll=dive=steering=spin=slip=0}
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
function step(dt){
 const v=models[vehicle],m=v.mass,L=v.wb,lf=L*(1-v.front),lr=L-lf,a=abs(speed)
 const gas=keys.w?1:pad.acc,pedal=keys.s?1:pad.dec
 const fwd=gas>.04,back=pedal>.04,hand=!!keys[' ']||pad.hand,input=keys.a||keys.d?(keys.d?1:0)-(keys.a?1:0):pad.axis
 const off=onHighway(x,z)?!paved(x,z):(z<=178||z>=509)&&min(abs(x-84*round(x/84)),abs((z>=509?z-516:z)-84*round((z>=509?z-516:z)/84)))>(z>=509?6.6:10)
 roughTires=off
 suspension(dt,v,a,off)
 const ford=off&&(z< -2926||typeof shallows!=="undefined"&&shallows(x,z))
 const film=ford?1:roadWater(),wet=film>.001&&!interiorZone(x,z),storm=climate===4
 const compound=tread===1?(off?.73:wet?1.118-.248*film:1.118):tread===2?(off?1.33:.957):1
 const surfaceGrip=v.mu*compound*(off?(v.cab===1||v.style==='rally'?.83:.61):1)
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
  if(handling===0){
   let loose=onHighway(u,t)?!paved(u,t):sidewalkHeight(u,t)>.08
   if(loose!==off)mu=loose?surfaceGrip*(tread===2?.85:.67):surfaceGrip*(tread===2?1.12:1.41)
   mu*=clamp(1+(wheelRise[i]-compression[i])*.72,.9,1.055)
  }
  wheelGrip[i]=mu*(wet?1-(1-wetTraction(water,a,storm,tread))*film:1)
 }
 let muF=left*wheelGrip[0]+right*wheelGrip[1]
 let muR=left*wheelGrip[2]+right*wheelGrip[3]
 const grip=v.front*muF+(1-v.front)*muR
 // Neutral dwell prevents overshooting a stop into reverse.
 if(back&&speed>.15)shiftHold=.47
 else shiftHold=back?(brakeHold?shiftHold:max(0,shiftHold-dt)):0
 const brake=fwd&&speed<-.15||back&&(speed>.15||shiftHold>0)||fwd&&back
 if(brake&&a<.16)speed=0
 const throttle=brake?0:fwd?gas:back?-pedal:0
 let transmission=1
 let ratio=manual?selectedGear:gearFor(a)
 if(lastGear&&lastGear!==ratio&&!v.ev&&throttle>0&&handling===0&&speed>0)
  torqueCut=v.style==='classic'?.23:v.style==='hyper'?.064:.119
 lastGear=ratio
 torqueCut=max(0,torqueCut-dt)
 if(manual&&!v.ev&&throttle>0){
  let rpm=a/ratios[selectedGear-1]
  transmission=clamp((1.035-rpm)*23,0,1)*clamp(.97-(selectedGear-1)*.165+rpm*.82,.23,1)
 }
 if(handling===0&&throttle>0)transmission*=powerBand(v,max(.18,a/ratios[ratio-1]))
 const tune=engineTune===1?1.105:engineTune===2?1.216:1
 // Limit commanded torque, not an existing velocity after a downgrade or impact.
 const top=v.limit??(vehicle===3?115:78)
 const governor=throttle>0?clamp((top-speed)*.72,0,1):throttle<0?clamp((speed+12)*1.5,0,1):1
 const force=throttle*transmission*tune*governor*(1-.66*min(1,torqueCut*22))*min(v.drive,v.power/max(a,1))*(throttle<0?.56:1)
 brakePressure=smooth(brakePressure,brake?(back?pedal:gas):0,brake?34:44,dt)
 let loadF=clamp(v.front-longAcc*v.height/(9.81*L),.25,.8)
 let capF=muF*m*9.81*loadF,capR=muR*m*9.81*(1-loadF)
 let driveF=axleDrive(v,loadF)
 let F=clamp(force*driveF,-capF,capF),R=clamp(force*(1-driveF),-capR,capR)
 let assist=clamp((a-6)/22,0,1),quick=handling!==0
 let slipControl=[.046,.32,.91][tractionControl]
 let excessF=clamp(force*driveF/capF-1,0,1.5),excessR=clamp(force*(1-driveF)/capR-1,0,1.5)
 spinFront=smooth(spinFront,excessF*slipControl,throttle?17:26,dt)
 spinRear=smooth(spinRear,excessR*slipControl,throttle?17:26,dt)
 tractionCut=tractionControl!==2&&throttle>0?(1-slipControl)*max(excessF,excessR):0
 if(tractionControl&&throttle>0){
  F*=1-.21*min(spinFront,1)
  R*=1-.23*min(spinRear,1)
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
  F=capF*braking*(1-skidPenalty*lockFront)
  R=capR*braking*(1-.082*drift)*(1-skidPenalty*lockRear)
 }else if(hand){R=-sgn*capR*.95;F=throttle>0&&effort>.1?F*.36:-sgn*capF*.36}
 if(!quick&&!brake&&!hand){
  let traction=1-.32*effort*effort*assist
  F=clamp(F,-capF*traction,capF*traction)
  R=clamp(R,-capR*traction,capR*traction)
 }
 const loss=(ford?min(7,a*a*.015):0)+(wet?min(.26,film*(storm?.000113:.000069)*a*a*(frontWater+rearWater)):0)+(off?1.85:.21)+(throttle?0:.39)+a*.008+v.drag*a*a/m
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
 if(vehicle===3&&armed&&gas>.86&&!back&&!hand&&!off&&a<.19&&bump<.01){
  launch=.6;armed=false
 }
 if(!fwd||back||hand||bump>.03||off||vehicle!==3)launch=0
 if(launch>0){
  let t=min(launch,dt)
  next=speed+(60/2.237/.6)*t+accel*(dt-t);launch=max(0,launch-dt)
  if(launch<1e-7)launch=0
 }
 if((!throttle||hand)&&next*speed<=0)next=0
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
 let curve=steer/Math.hypot(L/Math.tan(lock),a*a/usable)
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
 let sideAccel=clamp(omega*speed,-usable,usable)
 wheelUse=smooth(wheelUse,min(1,Math.hypot(used,sideAccel/(9.81*grip))),13,dt)
 slide=Math.atan2(lat,max(3,a));slip=.57*max(lockFront,lockRear)+abs(slide)+drift*abs(steer)*.5+.36*max(spinFront,spinRear)
 // Independent sprung-body response. Tall vehicles take longer to settle.
 const softness=clamp((v.height-.38)/.4,0,1)
 const wr=15-6*softness,wp=wr+2
 const bank=clamp(sideAccel*v.height*.008,-.09,.09)
 const pitch=clamp(launch?.044:longAcc*v.height*.005,-.064,.054)
 rollRate+=((bank-roll)*wr-1.36*rollRate)*wr*dt
 pitchRate+=((pitch-dive)*wp-1.29*pitchRate)*wp*dt
 roll+=rollRate*dt
 dive+=pitchRate*dt
 let radius=v.radius??(vehicle===1||v.cab===1?.415:.363)
 spin+=speed*dt/radius
 for(let i=0;i<4;i++){
  let side=(i&1?1:-1)*track
  let planar=speed-side*omega
  let velocity=i<2?planar*cos(steering)+(lat+lf*omega)*sin(steering):planar
  // Hard braking targets small negative slip. Handbrake locks the rear.
  velocity*=hand&&i>=2?0:1-brakeSlip[i]
  if(throttle>0&&!(hand&&i>=2))velocity+=min(16,abs(speed)+4)*(i<2?spinFront:spinRear)
  wheelRoll[i]=(wheelRoll[i]+velocity*dt/radius)%(2*Math.PI)
 }
 yaw+=omega*dt
 x+=(sin(yaw)*speed+cos(yaw)*lat)*dt
 z+=(cos(yaw)*speed-sin(yaw)*lat)*dt
 contacts(dt)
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
 angle=smooth(angle,yaw+slide*.68*drift,drift||bump>.08?10:input?21:34,dt)
 if(!drag&&a>.4){orbit*=Math.exp(-dt*3);tilt*=Math.exp(-dt*3)}
}
