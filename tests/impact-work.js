// Run from the project root with node tests/impact-work.js.
// Exercise the production solver without DOM, audio or renderer dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict')
const get=name=>fs.readFileSync('src/'+name+'.js','utf8')
new Function('assert',`
const {min,max,abs,sin,cos,round,sqrt,floor,ceil,hypot,PI}=Math,tau=PI*2,clamp=(x,l,h)=>min(h,max(l,x))
let z=242,x=0,yaw=0,angle=0,steer=0,speed=0,rain=false,keys={},drag=null,slide=0,orbit=0,tilt=0
const localTraffic=[],parkedCars=[],obstacles=[],movers=[],race=null,endless=0
const ac=null,mute=true,E={clearDamage(){},dent(){},ground(){return 0}},rnd=()=>.41,pick=a=>a[0],paint=0
let traffic=false,clock=0
const interiorZone=()=>false,onHighway=()=>false
const Lands={height:(x,z)=>34.8+(x-2000)*.02,extension:x=>x>1540,barriers(){}}
const painted=[],quad=(...p)=>painted.push(p),tri=quad,line=quad,asphalt=1,solid=2,shadeColor=()=>0

`+get('physics')+get('impacts')+';('+exercise.toString()+')()')(assert)
function exercise(){
 physicsMode=3;handling=0;boostMode=0
 const dt=1/120
 function setup(i=0){
  vehicle=i;clearDynamics();x=yaw=angle=speed=0;z=242;rain=false;clock=0
  localTraffic.length=0;cells.clear();traffic=false;keys={}
 }
 const ke=(m,I,a,b,s)=>.5*(m*(a*a+b*b)+I*s*s)
 const near=(a,b,label)=>assert(abs(a-b)<1e-6,label+' '+a+' '+b)
 const h=runningGear
 function graze(side,lateral,long){
  setup()
  const v=models[vehicle],I=yawInertia(v)
  speed=long;lat=side*lateral
  const k=ke(v.mass,I,speed,lat,omega)
  const b={x:side*(bodyGeometry(v).width+.099),z:z+.93,w:.1,d:.073}
  cells.set(cellID(0,10),[b])
  contacts(dt)
  const loss=k-ke(v.mass,I,speed,lat,omega)
  near(loss,h.absorbed+h.scrape,'friction + normal loss')
  assert(dents.length===1&&side*dents[0][0]>.82&&dents[0][1]>.76)
  assert(!h.lamps&&!h.detached)
  return {loss,normal:h.absorbed,rub:h.scrape,turn:omega}
 }
 const left=graze(-1,.38,30),right=graze(1,.38,30)
 near(left.loss,right.loss,'mirrored scrapes')
 near(left.turn,-right.turn,'mirrored yaw')
 assert(right.rub>10*right.normal&&h.engine===0&&h.brakes===0&&h.glass===0)
 assert(dents[0][4]>.035&&dents[0][4]<.14,'shallow scrape')
 console.log('Low closing speed side swipe',right)
 // A moving collision with different inertias. Check the entire energy
 // balance, including yaw and friction. The velocity cap is inactive.
 setup()
 const v=models[0],other={...models[1],width:.96,len:2.42}
 const I=yawInertia(v),J=yawInertia(other)
 const b={x:.83,z:z+bodyGeometry(v).length+other.len-.01,ox:0,oz:0,oa:0,a:0,spec:other,v:3,vx:-1.1,vz:0,spin:-.8}
 traffic=true;localTraffic.push(b)
 speed=16;lat=-3;omega=.73
 const px=v.mass*lat+other.mass*b.vx,pz=v.mass*speed+other.mass*b.v
 const energy=ke(v.mass,I,speed,lat,omega)+ke(other.mass,J,b.v,b.vx,b.spin)
 const angular=I*omega+J*b.spin+other.mass*((b.z-z)*b.vx-b.x*b.v)
 contacts(dt)
 near(px,v.mass*lat+other.mass*b.vx,'lateral momentum')
 near(pz,v.mass*speed+other.mass*b.vz,'longitudinal momentum')
 near(angular,I*omega+J*b.spin+other.mass*((b.z-242)*b.vx-b.x*b.vz),'angular impulse')
 const loss=energy-ke(v.mass,I,speed,lat,omega)-ke(other.mass,J,b.vz,b.vx,b.spin)
 near(loss*other.mass/(v.mass+other.mass),h.absorbed+h.scrape,'two-body energy')
 assert(h.scrape>1)
 // Two independent strikes in one tick. A repeated contact at the
 // second corner should not produce another fold.
 setup()
 const {length,width}=bodyGeometry(v)
 onImpact(-.85,length,0,-1,22,358160,.15,0)
 assert(h.lamps===1)
 onImpact(.85,-length,0,1,10,74000,.15,0)
 assert.equal(h.lamps,9)
 assert.equal(dents.length,2)
 const stamp=dents[1][4]
 onImpact(.85,-length,0,1,4,11840,.15,0)
 assert.equal(dents[1][4],stamp)
 assert(tireState[0].bent>0&&!tireState[1].bent&&!tireState[2].bent&&tireState[3].bent>0)
 // A door panel contact with overlap along the sill must not propagate
 // to unrelated lamps, even when the contact spans more than a metre.
 setup()
 onImpact(width,1.53,-1,0,16,189440,.73,0)
 assert.equal(h.lamps,2)
 assert(tireState[1].bent>.4&&!tireState[0].bent)
 repair()
 assert(!h.lastPanel&&!h.scrape&&!dents.length)
 // Repeated threshold stops with hot brakes, then comparison against a
 // cold brake run at the same tire temperature and wear.
 function stop(rotor){
  setup()
  for(const t of tireState)t.rotor=rotor
  keys={s:true};speed=120/2.237
  for(let i=0;i<1600&&speed>0;i++)step(dt)
  assert(speed===0)
  return {dist:z-242,rotor:tireState[0].rotor,fade:tireState[0].fade}
 }
 const cold=stop(26),hot=stop(580)
 console.log('120 mph braking, cold vs hot',cold,hot)
 assert(cold.rotor>100&&cold.fade===0&&hot.dist>cold.dist*1.08)
 for(let i=0;i<2400;i++)heatBrake(tireState[0],v,true,0,1/60,30,true)
 assert(tireState[0].rotor<hot.rotor*.56&&tireState[0].fade<hot.fade)
 repair()
 assert(tireState.every(t=>t.rotor===26&&t.fade===0),'reset')
 // The airport road surface can be tens of metres above the origin.
 // Repeated drawing must not advance the debris simulation.
 setup()
 tireMarks.length=0;x=2000;speed=14;slip=.68;markTimer=0
 rubber(dt,false);z+=.65;rubber(.06,false)
 assert(tireMarks.length===1)
 onImpact(0,length,0,-1,18,239760,width,0)
 const initial=wreckage.length
 assert(initial>5)
 for(let i=0;i<12;i++)advanceWreckage(dt)
 const snapshot=JSON.stringify(wreckage)
 particles(1/20,true);particles(1/20,true)
 assert.equal(snapshot,JSON.stringify(wreckage))
 assert(painted.length>initial*2)
 assert(painted.every(face=>face[0][1]>34.75),'runway marks and fragments use airport grade')
 for(let i=0;i<660;i++)advanceWreckage(dt)
 assert(!wreckage.length)
 console.log('Glancing strikes, independent panels, yaw inertia, brake heat and airport debris passed')
}
