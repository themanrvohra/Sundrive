// Isolated fixed-step tests for tire and contact dynamics. Run from the project root.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=name=>fs.readFileSync('src/'+name+'.js','utf8')
new Function('assert',`
const {min,max,abs,sin,cos,round,sqrt,floor,ceil,hypot,PI}=Math,tau=PI*2,clamp=(x,l,h)=>min(h,max(l,x))
let z=242,x=0,yaw=0,angle=0,steer=0,speed=0,rain=false,keys={},drag=null,slide=0,orbit=0,tilt=0
const localTraffic=[],parkedCars=[],obstacles=[],movers=[],race=null,endless=0
const ac=null,mute=true,E={clearDamage(){},dent(){},ground(){return 0}},rnd=()=>.41,pick=a=>a[0],paint=0
let traffic=false,clock=0
const interiorZone=()=>false,onHighway=()=>false
`+source('physics')+source('impacts')+';('+exercise.toString()+')()')(assert)
function exercise(){
 const stepSize=1/120
 function start(n,mph=0){
  vehicle=n;clearDynamics();x=yaw=angle=0;z=242;speed=mph/2.237;rain=false
  localTraffic.length=0;cells.clear();traffic=false;clock=0
 }
 function run(t,buttons={}){
  keys=buttons
  for(let i=0;i<round(t*120);i++){clock+=stepSize;step(stepSize)}
 }
 function obstacle(b){cells.set(cellID(floor(x/24),floor(z/24)),[b])}
 function ram(mass,offset=0,v=0){
  start(0)
  speed=24;traffic=true
  const b={x:offset,z:246.6,a:0,ox:0,oz:0,oa:0,v,vx:0,vz:0,spin:0,mass}
  const cfg=models[vehicle],p=cfg.mass*speed+b.mass*v,k=.5*(cfg.mass*speed**2+b.mass*v**2)
  localTraffic.push(b)
  contacts(stepSize)
  const total=cfg.mass*speed+b.mass*b.vz
  const after=.5*(cfg.mass*(speed**2+lat**2)+b.mass*(b.vz**2+b.vx**2))
  assert(abs(total-p)<1e-6&&abs(cfg.mass*lat+b.mass*b.vx)<1e-6,'linear momentum')
  assert(after<k&&runningGear.absorbed>0,'impact dissipates energy')
  if(!offset){
   assert(abs(omega)<1e-8&&abs(b.spin)<1e-8,'central impacts should not rotate')
   assert(abs((k-after)*b.mass/(cfg.mass+b.mass)-runningGear.absorbed)<.05,'crush work')
  }else{
   assert(abs(omega)>.3&&abs(b.spin)>.3,'offset impacts should rotate')
  }
  return {energy:runningGear.absorbed,spin:omega,speed,damage}
 }
 // Dynamic bodies. Momentum should survive an impact including moving targets.
 physicsMode=3;handling=0;boostMode=0
 const light=ram(1100),heavy=ram(2850),ahead=ram(1670,0,16),headOn=ram(1670,0,-16)
 assert(light.speed>heavy.speed&&light.damage<heavy.damage&&headOn.energy>ahead.energy)
 assert(ram(1830,.95).spin*ram(1830,-.95).spin<0)
 console.log('24 m/s into light versus heavy traffic, player retains',light.speed.toFixed(2),heavy.speed.toFixed(2),'m/s')
 // A deliberately long translation entirely through a narrow wall.
 start(0);speed=110;z=245
 obstacle({x:0,z:240,w:18,d:.03})
 contacts(stepSize,0,235,0)
 assert(z<238&&speed<0&&speed>-12&&abs(omega)<.00001,'swept wall')
 assert(damage>.68&&runningGear.lamps===3&&runningGear.cooling>.5&&runningGear.glass>.4)
 assert(tireState[0].bent>.27&&tireState[1].flat>.15)
 repair()
 assert(!damage&&!dents.length&&!runningGear.lamps&&!tireState.some(t=>t.bent||t.flat))
 // Door strike with one front corner, steering link and suspension.
 start(0)
 onImpact(1.01,1.46,-1,0,24,425000,.24,0)
 assert(tireState[1].flat>.6&&!tireState[3].flat&&runningGear.toe>.019)
 assert(runningGear.engine>.1&&runningGear.brakes>.05&&runningGear.gearbox>.05)
 for(let i=0;i<20;i++){hitTimer=0;onImpact(1.01,1.46,-1,0,11,85000,.23,0)}
 assert.equal(dents.length,1)
 // A broadside trip that tips an SUV but leaves a low track car upright.
 function trip(id,delta){
  start(id);lat=delta
  const {width}=bodyGeometry(models[vehicle])
  obstacle({x:width+.066,z,w:.08,d:18})
  contacts(stepSize)
  cells.clear()
  return !!runningGear.flip
 }
 assert(trip(1,9.5),'SUV trips')
 run(9)
 assert(!runningGear.rate&&abs(runningGear.flip)<=1.5*PI)
 assert(!trip(8,9.5),'low car resists')
 assert(trip(1,23));run(9)
 assert(!runningGear.rate&&runningGear.rest)
 repair();assert(!runningGear.flip&&!runningGear.rest)
 physicsMode=0;assert(!trip(1,23),'Arcade assists')
 // Wheel integration, tire temperature, differential, assisted braking and turn-in.
 for(physicsMode of [2,3]){
  let sportRoll,utilityRoll
  for(let k=0;k<models.length;k++){
   let distances=[]
   for(let storm of [false,true]){
    start(k,60);rain=storm;climate=storm?4:0;run(6,{s:true})
    assert(stopTrace?.done&&speed===0,'stop '+k)
    distances.push(stopTrace.dist)
    assert(tireState.every(t=>Number.isFinite(t.load)&&t.temp>=19&&t.wear>0))
   }
   assert(distances[0]>19&&distances[0]<48&&distances[1]>distances[0],'dry/wet '+k)
   if(k===0)console.log('Mode',physicsMode,'60 mph braking (dry, rain)',distances.map(d=>d.toFixed(2)),'m')
   start(k,100);run(.47,{d:true})
   assert(yaw>.043&&steering>.02,'100 mph steering '+k)
   assert(tireState[0].load>tireState[1].load,'weight transfer '+k)
   if(k===1)utilityRoll=roll
   if(k===8)sportRoll=roll
   run(1.1);assert(abs(omega)<.15&&abs(lat)<1.5,'straighten '+k)
   start(k);run(2.4,{w:true});assert(speed>3&&tireState.every(t=>Number.isFinite(t.ratio)))
   start(k);run(1.6,{s:true});assert(speed<-.4&&speed>=-13,'reverse '+k)
  }
  assert(utilityRoll>sportRoll,'SUV rolls more')
  start(0,70);antiLock=true;run(.62,{s:true})
  const assisted=max(...brakeSlip)
  start(0,70);antiLock=false;run(.62,{s:true})
  assert(max(...brakeSlip)>assisted+.25,'ABS')
  antiLock=true
  start(7,60);run(.65);assert(runningGear.regen>0&&speed<60/2.237)
  start(11,52);run(.36,{' ':true,d:true})
  assert(abs(tireState[2].ratio)>.78&&tireState[2].temp>tireState[0].temp&&omega>.12)
  run(.29,{a:true})
  assert(steering<0)
 }
 console.log('Fixed-step contacts, rollover, damage, suspension, wet braking, ABS, regen, handbrake and countersteering passed')
}
