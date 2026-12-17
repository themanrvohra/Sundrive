// Run node tests/rival-physics.js from the game directory. Uses the garage
// specifications and both production integrators without a DOM or renderer.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const shell=fs.readFileSync('tests/impact-work.js','utf8').split('new Function(\'assert\',`')[1].split('`+get(')[0]
const harness=shell.replace('onHighway=()=>false','onHighway=()=>true,paved=()=>true')
new Function('assert',harness+read('physics')+read('specs')+read('collection').split('let finishMode=')[0]+
 read('impacts')+read('rivalphysics')+';('+exercise.toString()+')()')(assert)
function exercise(){
 const R=RivalPhysics,dt=1/120,gas={throttle:1},brake={brake:1},dirt={c:{dirt:true}}
 const near=(a,b,tag,eps=1e-7)=>assert(abs(a-b)<eps,tag+' '+a+' '+b)
 const create=(id,v=0)=>R.init({x:0,z:242,a:0,v,spec:collection.find(c=>c.id===id).spec})
 function run(b,ticks,controls=gas,r){
  for(let i=0;i<ticks;i++)R.step(b,controls,dt,r)
 }
 function finite(b){
  assert([b.x,b.z,b.v,b.lat,b.spin,b.a,b.turn,b.roll,b.dive,b.heave,...b.rolls].every(Number.isFinite))
  assert(b.tires.every(t=>Object.values(t).every(Number.isFinite)))
  assert(!b.vx&&!b.vz&&!b.ox&&!b.oz&&!b.oa)
 }
 function stop(id,wet,terrain){
  const b=create(id,26.823)
  rain=wet
  for(let i=0;i<1200&&b.v!==0;i++)R.step(b,brake,dt,terrain)
  rain=false
  finite(b)
  assert.equal(b.v,0)
  assert(b.braking&&b.tires.every(t=>t.rotor>30&&t.wear>0))
  return b.z-242
 }
 const timing=[]
 for(const id of ['huracan','nine11','gtr','f430']){
  // With the same spec and pedals, stock dry straight-line motion must
  // match player Simulation with the optional braking boost disabled.
  const b=create(id)
  b.chassis.directRack=false // Compare with the same speed-sensitive steering assist.
  vehicle=0;models[0]={...b.spec}
  speed=yaw=angle=x=0;z=242;clearDynamics()
  physicsMode=3;handling=1;boostMode=0
  let sixty,highest=0
  for(let i=0;i<960;i++){
   keys=i<720?{w:true}:{s:true}
   step(dt);R.step(b,i<720?gas:brake,dt)
   highest=max(highest,b.gear)
   if(b.v>26.8224&&!sixty)sixty=(i+1)*dt
   near(speed,b.v,id+' speed')
   near(z,b.z,id+' distance')
   for(let k=0;k<4;k++)near(wheelRoll[k],b.rolls[k],id+' wheel '+k)
  }
  assert(sixty>2&&sixty<6&&highest>=2)
  assert(b.tires.every(t=>t.temp>26&&t.load>0&&t.wear>0))
  const dry=stop(id,false),wet=stop(id,true),gravel=stop(id,false,dirt)
  assert(dry>30&&dry<40&&wet>dry*1.09&&gravel>dry*1.15)
  timing.push([id,sixty.toFixed(2),dry.toFixed(2),wet.toFixed(2),gravel.toFixed(2)])
 }
 console.log('Garage car, 0–60 mph (s), 60–0 dry, rain, dirt (m)',timing)
 // Per-car state cannot alias another car or the player's garage settings.
 const left=create('gtr',15),right=create('gtr',15)
 assert.notEqual(left.rolls,right.rolls)
 assert.notEqual(left.chassis.runningGear,right.chassis.runningGear)
 assert(left.tires.every((t,i)=>t!==right.tires[i]&&t!==tireState[i]))
 const input=R.steering(left,1/42)
 run(left,120,{steer:-input,throttle:.17})
 assert(!right.x&&right.z===242&&!right.tires[0].wear)
 // Player-specific tread, transmission and ABS choices cannot change an
 // opponent's driving characteristics. Compare a mirrored right turn.
 tread=1;physicsMode=0;handling=2;antiLock=false;tractionControl=2;differential=1
 run(right,120,{steer:input,throttle:.17})
 finite(left);finite(right)
 // Road-ripple samples differ by direction, even on dry pavement.
 near(left.spin,-right.spin,'yaw symmetry',.002)
 near(left.x,-right.x,'lateral symmetry',.01)
 near(left.z,right.z,'travel symmetry',.01)
 assert(right.turn>0&&right.roll>0&&right.spin>.2&&right.x>1&&right.heave!==0)
 assert(right.tires[0].load>right.tires[1].load&&right.tires[2].load>right.tires[3].load)
 assert(abs(right.rolls[0]-right.rolls[1])>.1&&abs(right.rolls[2]-right.rolls[3])>.1)
 // Large incoming impulses must rotate world momentum, then dissipate
 // gradually through tire forces. Never recenter the car on a spline.
 const b=create('nine11',32)
 run(b,1,{})
 b.lat=18;b.spin=-2.4;b.damage=.48
 R.impact(b,25,.81,1.3)
 assert(b.tires[1].bent>.2&&b.tires[1].flat>.1&&b.tires.filter(t=>!t.bent).length===3)
 const vx=sin(b.a)*b.v+cos(b.a)*b.lat,vz=cos(b.a)*b.v-sin(b.a)*b.lat
 b.retired=true
 run(b,1,gas)
 near(vx,sin(b.a)*b.v+cos(b.a)*b.lat,'lateral momentum',.16)
 near(vz,cos(b.a)*b.v-sin(b.a)*b.lat,'longitudinal momentum',.16)
 assert(abs(b.spin)>1.7)
 run(b,2000,gas);finite(b)
 assert(abs(b.x)>4&&b.z>251)
 assert.equal(hypot(b.v,b.lat,b.spin),0)
 const parked=[b.x,b.z]
 run(b,80,gas);assert.deepEqual([b.x,b.z],parked)
 // A towed vehicle retains its damage, wear and temperatures, without
 // launching itself off the line from stale wheel speeds.
 const c=create('huracan')
 run(c,440);R.impact(c,20,.81,-1.5)
 const wheel=c.tires[3],saved=[wheel.bent,wheel.temp,wheel.wear,wheel.rotor]
 R.settle(c)
 assert.deepEqual([wheel.bent,wheel.temp,wheel.wear,wheel.rotor],saved)
 assert(c.tires.every(t=>!t.rim&&!t.fy&&!t.fx))
 const start=c.z
 run(c,24,{});near(c.z,start,'stationary after tow')
 run(c,150,{throttle:.5,reverse:true})
 assert(c.v< -1&&c.v>=-12.5&&c.z<start)
 // Fixed substeps and throttle limits apply even after a faster impact.
 const u=create('huracan'),v=create('huracan')
 run(u,120)
 for(let i=0;i<30;i++)R.step(v,gas,1/30)
 near(u.v,v.v,'frame independent acceleration')
 const paused=create('gtr',10)
 paused.spec={...paused.spec,limit:undefined}
 R.step(paused,gas,0)
 near(paused.z,242,'pause')
 run(paused,120)
 finite(paused)
 assert(paused.v>10)
 const over=create('gtr',114)
 run(over,1)
 assert(over.v>113&&over.v<114,'speed governor must cut torque, never clamp post-impact momentum')
 console.log('Shared player tire forces, steering, roll, wet/dirt ABS, impact, retirement, tow and substeps passed')
}
