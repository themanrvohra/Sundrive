// Run node tests/condition.js [dist/index.html] after building.
const fs=require('node:fs'),assert=require('node:assert/strict')
const C=new Function(fs.readFileSync('src/condition.js','utf8')+';return VehicleCondition')()
const spec={mass:1550,power:278000,wb:2.64,height:.48,mu:1.11}
const base=C.stats(spec),sport=C.stats({...spec,power:600000}),electric=C.stats({...spec,ev:true})
assert(electric.interval>base.interval&&base.interval>sport.interval)
assert(C.stats(spec,['Cooling']).interval>base.interval)
assert(C.stats({...spec,mu:1.22,height:.4},['Suspension','Brakes']).handling>base.handling)
assert.equal(C.advance(base,0,base.interval,0,0,0,.4),1)
assert.equal(C.advance(base,0,base.interval/2,0,0,0,.2),.5)
assert(C.advance(base,0,10,0,7,8,.94)>C.advance(base,0,10,0,1,1,.45))
assert(C.advance(base,0,0,.45,0,0,0)>C.advance(C.stats(spec,['Brakes','Suspension']),0,0,.45,0,0,0))
assert.equal(C.power(0,70,false),1)
assert(C.power(.94,15,false)<1&&C.power(1,0,false)>0)
assert.equal(C.power(1,18,false),0)
assert.equal(C.roadside({cash:0}),0)
assert.equal(C.roadside({cash:500,insurance:true}),12)

const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process)
 .catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const values=new Map()
 localStorage.getItem=k=>values.get(k)??null
 localStorage.setItem=(k,v)=>values.set(k,v)
 const source=code.replace('Dispatch.init()',`globalThis.carTest={
  D:Dispatch,C:VehicleCondition,T:Transit,collection,
  move(px,pz,v=0){x=px;z=pz;speed=v;lat=0;omega=0},
  get v(){return speed},
  collide(){damage=.36},
  event(active){race=active?{bots:[]}:null},
  roll(){keys.w=true;step(1/120);Dispatch.roadStep(1/120);keys.w=false}
 };Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 const {D,C,T,collection}=carTest
 function click(label){
  const button=Array.from($('dispatch').querySelectorAll('button')).find(b=>b.textContent.startsWith(label))
  assert(button&&!button.hasAttribute('disabled'),label)
  button.click()
 }
 for(const c of collection){
  const r=C.stats(c.spec)
  for(const n of [r.handling,r.reliability,r.durability])assert(n>=1&&n<=100,c.name)
  assert(r.interval>30&&r.interval<250,c.name)
 }
 click('New Career')
 assert.equal($('dispatch').querySelectorAll('.carRatings').length,3)
 click('Buy & drive')
 let s=D.state
 const i=s.car
 assert($('garageRatings').textContent.includes('Reliability'))
 const read=()=>Array.from($('garageRatings').querySelectorAll('b'),b=>parseInt(b.textContent.replace(/[$,]/g,'')))
 const stock=read()
 D.open('Fleet')
 assert($('dispatch').querySelectorAll('.carRatings').length>=20)
 click('Suspension');click('Cooling')
 const changed=read()
 assert(changed.slice(0,3).every((value,k)=>value>stock[k]))
 assert.equal(changed.length,4);assert(changed[3]>0&&changed[3]<=stock[3])
 D.close()
 carTest.move(0,244,12);D.tick(.1)
 assert(s.wear[i]>0&&s.wear[i]<.001)
 const mileage=s.wear[i]
 carTest.collide();D.tick(.1)
 assert(s.wear[i]>mileage+.1&&s.repairs[i]>0)
 s.wear[i]=.51;D.open('Fleet')
 assert($('dispatch').textContent.includes('Workshop recommended'))
 D.close()
 // A breakdown reduces torque. Do not zero speed or teleport.
 s.wear[i]=.999999;carTest.move(0,244,42);D.tick(.1)
 assert.equal(s.wear[i],1)
 assert($('workBar').textContent.includes('Roadside'))
 assert.equal(D.driveFactor(42),0)
 carTest.roll();assert(carTest.v>41)
 // Active races neither add wear nor force a driver into limp mode.
 carTest.event(true)
 const last=s.fuel[i]
 assert.equal(D.driveFactor(42),1)
 D.tick(1)
 assert.equal(s.fuel[i],last)
 carTest.event(false)
 carTest.move(0,244)
 D.open('Career');click('Main menu');click('Continue Career')
 s=D.state
 assert.deepEqual(read(),changed)
 assert.equal(s.wear[i],1)
 D.tick(.1);$('workBar').click()
 assert.equal(D.page,'Fleet')
 const funds=s.cash,quote=s.repairs[i],bill=D.bill()
 click('Roadside fix')
 assert.equal(funds-s.cash,39)
 assert.equal(s.repairSpent,39);assert.deepEqual(D.bill(),bill)
 assert(s.wear[i]>.5&&s.wear[i]<.8&&s.repairs[i]===quote)
 assert.equal(D.driveFactor(42),1)
 D.close()
 const station=T.stations.find(p=>p.i===0)
 carTest.move(station.x,station.z)
 D.open('Fleet');click('Fill & repair')
 assert(!s.wear[i]&&!s.repairs[i]&&s.fuel[i]===1)
 // Emergency energy always remains available without a positive balance.
 s.cash=0;s.fuel[i]=0
 D.open('Fleet');click('Roadside fix')
 assert(s.cash===0&&s.fuel[i]>0)
 D.open('Career');click('Main menu');click('Free Roam')
 carTest.move(0,244,26);D.tick(1)
 assert(!D.state.wear[D.state.car]&&read().every(n=>n>0))
 console.log('Vehicle ratings, upgrade kits, breakdowns, race protection, persistence, service and Free Roam passed')
}
