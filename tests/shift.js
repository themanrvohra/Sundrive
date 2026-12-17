// Run node tests/shift.js [dist/index.html] after building.
// Exercise real offers and settlement. Compare each receipt with the base
// fare for the same drive, including a career resumed during a shift.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1})
async function check(){
 const saves=new Map()
 localStorage.setItem=(k,v)=>saves.set(k,v)
 localStorage.getItem=k=>saves.get(k)??null
 const src=code.replace('Dispatch.init()',`globalThis.sim={D:Dispatch,T:Transit,move(p){x=p.x;z=p.z;speed=0}};Dispatch.init()`)
  .replace('return {init,open,tick,roadStep','return {valid,begin,init,open,tick,roadStep')
 await eval(src)
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 const {D,T}=sim,read=()=>JSON.parse(saves.get('sundrive.career.1'))
 const click=label=>{
  const b=[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.startsWith(label))
  assert(b&&!b.hasAttribute('disabled'),label);b.click()
 }
 function card(){
  const a=$('dispatch').querySelectorAll('.shiftBonus')
  assert.equal(a.length,D.state.free?0:1)
  return a[0]?.textContent
 }
 const offer=kind=>T.createOffer(D.state,kind,{x:2,z:31},15,0,0,()=>.5)
 function deliver(quality,late,bonus=0,xp=0,kind=0){
  const s=D.state,j=s.job??=offer(kind)
  Object.assign(j,{stage:j.path.length-1,elapsed:j.eta+late,ready:0,quality})
  const expected=JSON.parse(JSON.stringify(s)),base=T.settle(expected,expected.job)
  sim.move(T.locations[j.path.at(-1)])
  D.interact()
  assert(!s.job)
  const r=s.history[0]
  assert.equal(r.amount,+(base.amount+bonus).toFixed(2))
  assert.equal(r.points,base.points+xp)
  assert.equal(s.cash,+(expected.cash+bonus).toFixed(2))
  assert.equal(s.xp,expected.xp+xp)
  assert.equal(s.earn,expected.earn+bonus)
  assert.equal(s.dashEarn,expected.dashEarn+(j.kind?0:bonus))
  assert.equal(s.history.length,expected.history.length)
  for(const k of ['completed','jobs','stars'])assert.equal(s[k],expected[k])
  if(!s.free)assert.equal(read().shiftGoals,s.shiftGoals)
  return r
 }
 D.begin(T.fresh(true))
 D.open('Work');card();click('Go online');card();click('Accept')
 deliver(5,0)
 assert.equal(D.state.shiftGoals,undefined)
 const v=T.fresh()
 v.owned.push(v.car);v.fast=false
 D.begin(D.valid(v))
 D.open('Work')
 assert.match(card(),/Earn at least 4★/)
 click('Go online');assert.match(card(),/\+\$8/)
 click('Accept')
 D.open('Work');card();D.close()
 deliver(3.8,-7)
 assert(!D.state.shiftGoals)
 deliver(4,-1,8,6)
 D.begin(D.valid(read()))
 const s=D.state
 assert.equal(s.shiftGoals,1)
 s.job=offer(0);s.job.elapsed=s.job.eta-43
 sim.move({x:0,z:0});D.guide()
 assert.match($('workBar').textContent,/0:43 left/)
 D.open('Work');assert.match(card(),/Finish on time/);click('Cancel')
 assert.equal(s.shiftGoals,1)
 assert(!s.job)
 D.close()
 deliver(5,.01)
 assert.equal(s.shiftGoals,1,'Late by a fraction of a second')
 deliver(3.5,0,12,10)
 deliver(4.4,-2)
 assert.equal(s.shiftGoals,2)
 const third=deliver(4.46,-3,20,16,1)
 assert.match(third.title,/Shift 1 complete/)
 assert.equal(s.shiftGoals,3)
 assert.match(deliver(5,-3,17,13).title,/Perfect/)
 deliver(4,-3,16,12)
 deliver(5,-3,29,23)
 s.fast=true
 deliver(5,-3,21*12,15*5)
 deliver(4,-3,20*12,14*5)
 deliver(5,-3,33*12,25*5)
 deliver(5,-3,21*12,15*5)
 assert.equal(s.shiftGoals,10)
 for(const shiftGoals of [-1,3.2,{},'3',null,s.completed+1])assert.throws(()=>D.valid({...s,shiftGoals}))
 console.log('Shift cards, deadline, cancellation, saved progress, rating thresholds, payouts, caps and Free Roam passed')
}
