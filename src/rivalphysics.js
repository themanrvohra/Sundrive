// Each race entrant owns a chassis and four wheel states. The driver only
// supplies pedals and a rack angle. The Simulation tire solver in physics.js
// supplies all tire forces, including during a spin or after a retirement.
const RivalPhysics=(()=>{
 function init(b){
  const v=b.spec
  const tires=Array.from({length:4},()=>({
   temp:26,wear:0,load:0,ratio:0,angle:0,rim:b.v||0,fx:0,fy:0,brake:0,bent:0,flat:0,travel:0,rotor:26,fade:0
  }))
  b.tires=tires
  b.rolls=new Float64Array(4)
  b.chassis={
   tireState:tires,wheelRoll:b.rolls,wheelRise:new Float32Array(4),compression:new Float32Array(4),
   damperVelocity:new Float32Array(4),wheelGrip:new Float32Array(4),brakeSlip:new Float32Array(4),releaseValve:new Uint8Array(4),
   runningGear:{engine:0,cooling:0,gearbox:0,brakes:0,coolant:85,clutch:0,toe:0,ax:0,ay:0,initialized:false},
   directRack:true,lock:v.lock||.66,radius:v.radius||.35,physicsMode:3,handling:1,
   tractionControl:0,antiLock:true,steerFactor:1,pedalFactor:1,tread:0,steer:0,brakePressure:0,
   launch:0,gasBrake:0,impactGlide:0,spinFront:0,spinRear:0,longAcc:0,drift:0,wheelUse:0,
   curb:0,curbPitch:0,curbRoll:0,heave:0,heaveSpeed:0,bumpLoad:0,rollRate:0,pitchRate:0,
   gears:Array.from({length:7},(_,i)=>gearCeiling(v,i+1)),gear:0,cut:0
  }
  b.v=b.v||0;b.lat=b.lat||0;b.spin=b.spin||0
  b.ox=b.oz=b.oa=b.vx=b.vz=b.roll=b.dive=b.heave=b.turn=0
  b.braking=false
  return b
 }
 function steering(b,curvature){
  return clamp(Math.atan(b.spec.wb*curvature)/(b.spec.lock||.66),-1,1)
 }
 // A tow unloads the springs and stops the wheels. Keep the distances,
 // tread, temperatures and damage accumulated before the recovery.
 function settle(b){
  const q=b.chassis
  if(!q)return
  const h=q.runningGear
  h.ax=h.ay=h.clutch=0;h.initialized=false
  q.curb=q.curbPitch=q.curbRoll=q.heave=q.heaveSpeed=q.bumpLoad=0
  q.rollRate=q.pitchRate=q.steer=q.longAcc=q.brakePressure=q.impactGlide=0
  q.spinFront=q.spinRear=q.drift=q.wheelUse=q.gear=q.cut=0
  b.v=b.lat=b.spin=b.turn=b.roll=b.dive=b.heave=0
  q.wheelRise.fill(0);q.damperVelocity.fill(0);q.compression.fill(0)
  q.brakeSlip.fill(0);q.releaseValve.fill(0)
  for(const t of b.tires)t.rim=t.fx=t.fy=t.ratio=t.angle=t.travel=t.brake=t.load=0
 }
 function impact(b,dv,X,Z){
  if(!b.chassis||dv<1)return
  const q=b.chassis,v=b.spec
  q.impactGlide=max(q.impactGlide,min(.63,.021*dv))
  if(dv<6)return
  // The suspension takes most of the hit near a wheel. A central nose
  // strike strains the cooling system rather than bending both uprights.
  const k=clamp((dv-6)/28,0,1),h=q.runningGear
  const side=clamp(abs(X)/(v.hub||.81),0,1)
  const face=clamp(abs(Z)/(v.len||2.2),0,1)
  h.cooling=min(1,h.cooling+(Z>0?k*face*.68:0))
  const corner=k*side*clamp(face*2.5,0,1)
  const t=b.tires[(Z>0?0:2)+(X>0?1:0)]
  t.bent=min(1,t.bent+.64*corner)
  t.flat=min(1,t.flat+1.65*max(0,corner-.47))
  if(Z>0)h.toe=clamp(h.toe+Math.sign(X)*corner*.024,-.038,.038)
 }
 function surface(r,X,Z){
  if(r?.c?.park&&typeof RacePark!=='undefined'&&RacePark.surface)return RacePark.surface(X,Z)
  if(r?.c?.dirt)return 2
  if(typeof onHighway==='undefined')return 1
  if(onHighway(X,Z))return typeof paved==='undefined'||paved(X,Z)?1:0
  return sidewalkHeight(X,Z)>.08?0:1
 }
 function drive(b,q,v,speed,throttle,dt){
  const a=abs(speed),h=q.runningGear,gears=q.gears
  let g=1
  if(!v.ev)while(g<7&&a>gears[g-1]*.957)g++
  if(q.gear===g+1&&a>gears[g-1]*.9)g=q.gear
  if(q.gear&&q.gear!==g&&throttle>0&&speed>0)q.cut=(v.style==='classic'?.23:v.style==='hyper'?.064:.119)*(1+h.gearbox)
  q.gear=b.gear=g
  q.rimLimit=gears[g-1]
  q.cut=max(0,q.cut-dt)
  const loss=clamp(b.damage||0,0,1)
  h.engine=loss*.82;h.gearbox=loss*.49;h.brakes=loss*.38
  const force=min(v.drive,v.power/max(a,1))
  let transmission=engineHealth(dt,throttle,a,h)
  if(!v.ev&&throttle>0){
   const limit=gears[g-1]
   transmission*=powerBand(v,max(.18,a/limit))*min(1,v.power/max(1,limit*.76)/force)
   h.clutch=smooth(h.clutch,q.cut>.04?.24:1,31,dt)
   transmission*=.42+.58*h.clutch
  }
  const gov=throttle>0?clamp(((v.limit??78)-speed)*(v.launchGrip?8:.72),0,1):clamp((speed+12)*1.5,0,1)
  return throttle*transmission*gov*(1-.66*min(1,q.cut*22))*force*(throttle<0?.56:1)
 }
 function tick(b,control,dt,r){
  const q=b.chassis,v=b.spec
  q.x=b.x;q.z=b.z;q.yaw=b.a;q.speed=b.v;q.lat=b.lat;q.omega=b.spin
  const a=abs(b.v),s=sin(b.a),c=cos(b.a)
  const terrain=surface(r,b.x,b.z),off=terrain!==1
  wheelSuspension(q,dt,v,a,off)
  const film=roadWater(),wet=film>.001&&(typeof interiorZone==='undefined'||!interiorZone(b.x,b.z)),storm=climate===4
  const track=v.hub??((v.width||1)-.16)
  const left=.5+clamp(b.spin*b.v*v.height/(19.62*track),-.41,.41)
  let grip=0,water=0,flats=0
  for(let i=0;i<4;i++){
   const t=b.tires[i],side=(i&1?1:-1)*track,end=v.wb*((i<2?1:0)-v.front)
   const X=b.x+s*end+c*side,Z=b.z+c*end-s*side
   const road=surface(r,X,Z),depth=wet?filmAt(X,Z):0
   const weight=i&1?1-left:left
   const mu=v.mu*(road===2?(v.style==='rally'?.86:.741):!road?(v.cab===1||v.style==='rally'?.83:.61):1)
   q.wheelGrip[i]=mu*clamp(1+(q.wheelRise[i]-q.compression[i])*.72,.9,1.055)*tireCondition(t,0)*
    (wet?1-(1-wetTraction(depth,a,storm,0))*film:1)
   grip+=q.wheelGrip[i]*weight*(i<2?v.front:1-v.front)
   water+=depth*weight;flats+=t.flat
  }
  // The automatic selector must arrest forward motion before engaging reverse.
  const direction=control.reverse?-1:1
  const pedal=b.retired?0:clamp(control.throttle||0,0,1)
  const brake=b.retired?.46:clamp(max(control.brake||0,b.v*direction<-.15?pedal:0),0,1)
  const throttle=brake>0?0:pedal*direction
  b.braking=brake>.04
  q.brakePressure=smooth(q.brakePressure,brake,brake?34:44,dt)
  q.steer=smooth(q.steer,b.retired?0:clamp(control.steer||0,-1,1),21,dt)
  const force=drive(b,q,v,b.v,throttle,dt)
  const loss=1.25*flats+(wet?min(.26,film*(storm?.000113:.000069)*a*a*water):0)+
   (terrain===2?.82:off?1.85:.21)+(throttle?0:.39)+a*.008+v.drag*a*a/v.mass
  const grade=b.x>1250&&typeof Lands!=='undefined'&&Lands.extension(b.x,b.z)?
   .5*(Lands.height(b.x+s,b.z+c)-Lands.height(b.x-s,b.z-c)):
   (b.z>1118||b.z< -2820)&&typeof E!=='undefined'&&E.ground?(E.ground(b.z+1)-E.ground(b.z-1))*.5*c:0
  const ay=solveTires(q,dt,v,force,v.awd??.12,brake>0,false,throttle,loss,grade,grip,wet,off)
  b.v=q.speed;b.lat=q.lat;b.spin=q.omega;b.turn=q.steering
  b.a+=b.spin*dt
  b.x+=(sin(b.a)*b.v+cos(b.a)*b.lat)*dt
  b.z+=(cos(b.a)*b.v-sin(b.a)*b.lat)*dt
  const softness=clamp((v.height-.38)/.4,0,1)
  const wr=22-5*softness,wp=wr+1
  const bank=clamp(ay*min(.86,v.height)*(.0047+.00054*softness),-.054,.054)
  const pitch=clamp(q.longAcc*min(.86,v.height)*.0037,-.046,.042)
  q.rollRate+=((bank-b.roll)*wr-1.91*q.rollRate)*wr*dt
  q.pitchRate+=((pitch-b.dive)*wp-1.84*q.pitchRate)*wp*dt
  b.roll+=q.rollRate*dt;b.dive+=q.pitchRate*dt;b.heave=q.heave
 }
 function step(b,control,dt,r){
  if(!b.chassis)init(b)
  if(!(dt>0))return
  const n=dt>1/120+1e-8?Math.ceil(dt*120):1
  for(let j=0;j<n;j++)tick(b,control,dt/n,r)
 }
 return {init,step,impact,steering,settle}
})()
