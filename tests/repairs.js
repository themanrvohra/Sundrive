// Run node tests/repairs.js after build.sh. Exercise the shipped bundle.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process)
 .catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const saves=new Map()
 localStorage.getItem=k=>saves.get(k)??null
 localStorage.setItem=(k,v)=>saves.set(k,v)
 const source=code.replace('config,launch,advance,objects,display','config,service,launch,advance,objects,display')
 .replace('Dispatch.init()',`globalThis.shopTest={
  D:Dispatch,T:Transit,C:VehicleCondition,
  move(px=0,pz=244,v=0){x=px;z=pz;speed=v;lat=omega=0},
  get loss(){return damage},get faults(){return VehicleCondition.snapshot(damage,runningGear,tireState,dents)},
  hit(fraction=.1){
   const v=models[vehicle]
   onImpact(-.78,bodyGeometry(v).length,-sin(yaw),-cos(yaw),19,v.mass*960*fraction,.32,0)
   Dispatch.tick(.016)
  },
  event(active){race=active?{bots:[]}:null},
  pit(){
   x=-2850;z=1086;speed=0;race.fuel=.25;race.pit=0
   Peninsula.service(race,3.1)
   return race.pitDone&&race.fuel===1
  },
  tow(){nearest()}
 };Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 const {D,T,C}=shopTest
 const control=label=>Array.from($('dispatch').querySelectorAll('button')).find(b=>b.textContent.startsWith(label))
 function click(label){
  const b=control(label)
  assert(b&&!b.hasAttribute('disabled'),label)
  b.click()
 }
 const dollars=n=>Math.round(n*100)/100
 click('New Career')
 const rates=Array.from($('dispatch').querySelectorAll('.carRatings'),el=>Number(el.lastElementChild.querySelector('b').textContent.replace(/[$,]/g,'')))
 assert.equal(rates.length,3);assert(new Set(rates).size>1)
 click('Buy & drive')
 let s=D.state
 const i=s.car,initial=s.cash
 assert.equal($('reset').textContent,'Reset position')
 shopTest.move();shopTest.hit()
 const before=shopTest.faults,fee=D.bill()
 assert.equal(fee.gross,rates[0])
 assert(fee.maintenance>0&&fee.repair===dollars(fee.gross+fee.maintenance))
 assert.equal(s.cash,initial,'No automatic deduction')
 assert(before.gear[0]>0&&before.gear[5]&&before.wheels[0][0]&&before.panels.length)
 assert.equal(JSON.parse(saves.get('sundrive.career.1')).bodywork[i].loss,before.loss)
 shopTest.tow();D.tick(.05)
 assert.deepEqual(shopTest.faults,before)
 assert.deepEqual(D.bill(),fee)
 s.owned.push(6);assert(D.choose(6))
 assert.equal(D.bill().repair,0);assert.equal(shopTest.loss,0)
 assert(D.choose(i))
 assert.deepEqual(shopTest.faults,before)
 D.open('Career');click('Main menu');click('Continue Career')
 s=D.state
 assert.deepEqual(shopTest.faults,before)
 assert.deepEqual(D.bill(),fee)
 const station=T.stations.find(st=>st.i===0)
 shopTest.move(station.x,station.z)
 s.cash=0;s.fuel[i]=.5;D.open('Fleet')
 assert(control('Repair car').hasAttribute('disabled'))
 D.refill()
 assert.deepEqual(shopTest.faults,before)
 assert.equal(s.fuel[i],.5)
 assert.equal(s.cash,0)
 s.cash=initial;D.open('Fleet')
 click('Energy only')
 assert.equal(s.cash,initial-38);assert.equal(s.fuel[i],1)
 assert.deepEqual(shopTest.faults,before)
 assert.deepEqual(D.bill(),fee)
 D.close();shopTest.move(0,244,7);D.open('Fleet')
 assert(control('Repair car').hasAttribute('disabled'))
 D.close();shopTest.move();D.open('Fleet')
 const oldExpenses=s.costs
 click('Repair car')
 assert.equal(s.cash,dollars(initial-38-fee.repair))
 assert.equal(dollars(s.costs-oldExpenses),fee.repair)
 assert.equal(s.repairSpent,fee.repair)
 assert.equal(shopTest.loss,0)
 assert.equal(shopTest.faults.panels.length,0)
 assert(shopTest.faults.gear.every(n=>!n))
 assert(!s.bodywork[i]&&!s.repairs[i]&&!s.wear[i])
 assert(!control('Repair car'))
 D.close();shopTest.event(true);shopTest.hit(.6)
 assert.equal(D.bill().gross,6*rates[0])
 assert.equal(D.bill().maintenance,0)
 D.open('Fleet');assert(!control('Repair car'));D.close()
 const raceFaults=shopTest.faults
 assert(shopTest.pit())
 assert.deepEqual(shopTest.faults,raceFaults)
 shopTest.event(false);shopTest.tow()
 s.insurance=true
 const covered=D.bill()
 assert(covered.gross>250)
 assert.equal(covered.coverage,dollars(.9*(covered.gross-250)))
 assert.equal(covered.repair,dollars(covered.gross-covered.coverage))
 s.fuel[i]=.5;shopTest.move(station.x,station.z)
 const cash=s.cash
 D.open('Fleet');click('Fill & repair')
 assert.equal(s.cash,dollars(cash-38-covered.repair))
 assert.equal(s.repairSpent,dollars(fee.repair+covered.repair))
 assert.equal(s.fuel[i],1)
 D.open('Career');assert($('dispatch').textContent.includes('Spent on repairs'))
 click('View bill in Fleet');assert.equal(D.page,'Fleet')
 D.close();shopTest.hit()
 const due=D.bill().repair,old=s.cash
 assert(D.choose(6));D.open('Fleet');click('Sell ')
 assert.equal(s.cash,dollars(old+T.prices[i]*.67-due))
 assert(!s.owned.includes(i)&&!s.bodywork[i]&&!s.repairs[i])
 // Previous-version estimates have no associated mesh data.
 delete s.bodywork;s.shopRates=true;s.repairs[s.car]=123.45
 D.open('Career');click('Main menu');click('Continue Career')
 assert.equal(D.bill().repair,123.45)
 assert.equal(D.state.shopRates,undefined)
 D.open('Career');click('Main menu');click('Continue Career')
 assert.equal(D.bill().repair,123.45)
 delete D.state.bodywork;D.state.shopRates=false
 D.open('Career');click('Main menu');click('Continue Career')
 assert.equal(D.bill().repair,0)
 assert.throws(()=>C.validate({bodywork:{5:{...before,panels:[[1,2]]}},repairs:{5:10}},T.prices))
 D.open('Career');click('Main menu');click('Free Roam')
 shopTest.move();shopTest.hit();assert(shopTest.loss>0)
 assert.equal(D.bill().repair,0)
 shopTest.tow();assert.equal(shopTest.loss,0)
 console.log('Career repair rates',rates,'paid',fee.repair,'insured',covered.repair,'fuel, faults, race, resale, legacy save and Free Roam passed')
}
