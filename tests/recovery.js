// Run node tests/recovery.js [dist/index.html] after building.
// Uses the actual race entry points, gate timing, car and contact state.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const dir=require('node:path').dirname(process.argv.slice(2).find(a=>!a.startsWith('--'))||'dist/index.html')
 global.fetch=async url=>new Response(fs.readFileSync(dir+'/'+url.split('?')[0]))
 const source=code.replace('Dispatch.init()',`globalThis.sim={
  D:Dispatch,P:Peninsula,R:RacePark,C:courses,K:RaceRecovery,point:racePoint,
  summit:routes.find(p=>p.name==='Summit Road'),roadSample,
  street(c,mode=1){challenge=mode;beginRace(c);return race},
  get r(){return race},get car(){return [x,z,yaw,speed,lat,omega]},
  set(X,Z,A,v=0){x=X;z=Z;angle=yaw=A;speed=v},
  run(n=1){while(n--){clock+=1/120;advanceRace(race,1/120)}},
  wear(){damage=.55;runningGear.engine=.43;tireState[1].flat=1;tireState[0].wear=.28;pressure=.33},
  tumble(){runningGear.flip=PI;runningGear.rest=2;runningGear.rate=0},
  get condition(){return [damage,runningGear.engine,tireState[1].flat,tireState[0].wear,pressure]},
  get upright(){return !runningGear.flip&&!runningGear.rate&&!runningGear.rest},
  accelerate(n){pad.acc=1;while(n--){clock+=1/120;advanceRace(race,1/120);step(1/120)}pad.acc=0},
  end(){closeRace()}
 };Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 ;[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.startsWith('Free Roam')).click()
 const {C,P,R,D,K,point}=sim
 const {abs,hypot,PI}=Math
 const dist=([u,v],[a,b])=>hypot(u-a,v-b)
 const stage=r=>{
  assert(r&&r.recovery,'Missing race recovery on start')
  assert(!K.restore(r),'Must not move during countdown')
  for(let j=0;r.time<0&&j<1500;j++)sim.run()
  assert(r.time>=0)
 }
 const at=(r,d,lane=0,v=0)=>{sim.set(...point(r,d,lane),v);sim.run()}
 function returned(r,start,expected){
  assert.equal(r.recovery.count,start+1,'Expected one return on '+r.c.name)
  assert.equal(sim.r,r)
  assert(dist(sim.car,expected)<.01,'Return position mismatch '+[sim.car,expected])
  assert(abs(sim.car[2]-expected[2])<.01)
  assert.deepEqual(sim.car.slice(3),[0,0,0])
  assert(K.protected(r)&&K.message(r))
  sim.run(186)
  assert(!K.protected(r)&&!K.message(r))
  assert.equal(r.recovery.count,start+1,'Repeated recovery')
 }
 let visited=0
 const summit=C.find(c=>c.name==='Summit Ascent')
 assert(summit&&sim.summit)
 for(const c of C){
  const r=sim.street(c)
  stage(r)
  if(c===summit){
   assert.equal(r.total,sim.summit.dist)
   for(const d of r.gates)assert(dist(point(r,d),sim.roadSample(sim.summit,d))<.001,'Summit gate off the road')
  }
  // Check the entire course, including the rounded street corners and
  // gates which award credit on entering their 12 m approach circles.
  for(let d=0;d<r.total&&!r.finished;d+=.75){
   at(r,d,2.55,29);visited++
   if(d===96){
    const n=r.gate,elapsed=r.time
    sim.set(1800,-500,0,22);sim.run(14)
    returned(r,0,point(r,d,2.55))
    assert.equal(r.gate,n)
    assert(r.time>elapsed)
   }
  }
  at(r,r.total+.25,2.55,29)
  assert(r.finished&&r.recovery.count===1,c.name+' unexpected recovery or missed finish')
  assert(!K.restore(r),'Completed event cannot be revived')
  sim.end()
 }
 console.log(C.length+' courses and '+visited+' road samples passed')
 // A moment outside the verge must be recoverable by steering. After a
 // true exit, restore facing the road and keep every earned consequence.
 const drift=sim.street(C[0],2)
 stage(drift)
 at(drift,29,1.5)
 at(drift,36,13);sim.run(21)
 assert(!drift.recovery.count)
 at(drift,42,1.5)
 sim.wear()
 drift.points=364;drift.chain=3
 const condition=sim.condition
 at(drift,49,18);sim.run(46)
 returned(drift,0,point(drift,42,1.5))
 assert.equal(drift.points,364)
 assert.equal(drift.chain,0)
 assert.deepEqual(sim.condition,condition,'A reset must not repair the player')
 sim.end()
 const trap=sim.street(C[0],3)
 stage(trap)
 at(trap,34)
 trap.peak=63
 sim.tumble();sim.run(121)
 returned(trap,0,point(trap,34))
 assert(sim.upright&&trap.peak===63)
 // A wrong-way spin, and a stopped car occupying the default return.
 const [X,Z,a]=point(trap,34)
 sim.set(X,Z,a+PI,4);sim.run(178)
 returned(trap,1,point(trap,34))
 const obstacle={x:X,z:Z,a,done:false}
 trap.bots=[obstacle]
 assert(K.restore(trap))
 assert(dist(sim.car,[X,Z])>2,'Do not spawn in an opponent')
 // Never arm a normal contact while another car crosses the player.
 ;[obstacle.x,obstacle.z]=sim.car
 for(let j=0;j<192;j++)K.update(trap,1/120)
 assert(K.protected(trap))
 trap.bots=[]
 sim.run(11);assert(!K.protected(trap))
 sim.end()
 console.log('Boundary grace, retained damage and scores, rollover, wrong direction, occupied lane and immunity passed')
 async function grid(r){
  assert(r.waiting&&!K.restore(r))
  assert(await r.ready,r.modelError)
  stage(r)
  const field=r.bots.slice()
  assert(field.length>=3&&field.every(b=>b.mesh))
  if(r.c.meridian||r.c.park){at(r,0);assert(r.started)}
  at(r,15,0,15)
  const elapsed=r.time
  at(r,21,-42,15);sim.run(12)
  assert.equal(r.recovery.count,1)
  assert.equal(r.gate,0)
  assert(r.time>elapsed&&dist(sim.car,point(r,15))<.01)
  assert(K.protected(r))
  sim.accelerate(48)
  assert(sim.car[3]>0&&r.bots.every((b,i)=>b===field[i]&&b.mesh))
  sim.end()
 }
 await grid(sim.street(C[0],0))
 for(let i=0;i<P.layouts.length;i++){
  P.config.layout=i;P.config.laps=i===2?3:1
  P.launch(i===0?'practice':i===1?'qualify':'trial')
  const r=sim.r
  stage(r)
  const grid=sim.car
  at(r,7,i%2?14:-14);sim.run(37)
  returned(r,0,grid)
  at(r,0)
  assert(r.started)
  if(i===0){
   // The pit lane follows the main straight beside a concrete wall.
   sim.set(-2850,1086,PI/2);sim.run(382)
   assert(r.pitDone&&r.recovery.count===1)
   at(r,0)
  }
  for(let j=0;j<r.gates.length;j++){
   const d=r.gates[j]
   if(j===5||j===r.perLap+1){
    at(r,d-10)
    const elapsed=r.time,fuel=r.fuel,lap=r.lapTimes.length
    at(r,d+12,-17);sim.run(40)
    returned(r,lap+1,point(r,d-10))
    assert(r.time>elapsed&&r.fuel<=fuel&&r.gate===j&&r.lapTimes.length===lap,JSON.stringify({name:r.c.name,time:r.time,elapsed,fuel,current:r.fuel,gate:r.gate,j,lap,n:r.lapTimes.length}))
   }
   at(r,d)
  }
  assert.equal(r.lapTimes.length,r.laps)
  assert.equal(r.recovery.count,i===2?3:2)
  sim.end()
 }
 for(const rolling of [false,true]){
  Object.assign(P.config,{count:24,rolling})
  await grid(P.launch('race'))
 }
 console.log('Three speedway layouts, legal pits, pre-start, qualifying, practice, three laps and both 24-car starts passed')
 D.state.island=1;D.state.unlocked=true
 for(const c of R.courses){
  await grid(R.start(c.id,true))
  const r=R.start(c.id)
  stage(r)
  // Avoid stale line crossing from a teleport. Drive over the line
  // again, even when an off-road excursion missed it by just a few metres.
  at(r,-12)
  // Even a car stopped a centimetre beyond the line, just outside
  // the posts, must come back to a position where it can start.
  at(r,.01,r.width+1.5)
  assert(r.missed)
  sim.run(39)
  returned(r,0,point(r,-12))
  assert(!r.started&&!r.missed)
  assert.deepEqual([r.prevX,r.prevZ],sim.car.slice(0,2))
  sim.accelerate(360)
  assert(r.started&&r.gate===0&&sim.car[3]>0)
  const d=r.gates[0]
  at(r,d-9);at(r,d+2,r.width+5);sim.run(39)
  returned(r,1,point(r,d-9))
  assert(!r.missed&&r.gate===0)
  at(r,d+1);assert.equal(r.gate,1)
  at(r,d+4);at(r,d+9,r.width+6);sim.run(119)
  returned(r,2,point(r,d+4))
  assert.equal(r.penalty,2)
  const loops=r.gates.length/3
  for(let j=1;j<=loops;j++)at(r,r.gates[j]+.35)
  const splits=r.sectors.slice()
  assert.equal(splits.length,1)
  assert(K.restore(r))
  assert.deepEqual(r.sectors,splits)
  assert.equal(r.gate,loops+1)
  assert.equal(r.penalty,2)
  sim.end()
 }
 console.log('Aurelia paved and dirt starts, missed lines, physical restarts, split times and penalties passed')
}
