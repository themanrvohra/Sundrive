// Replay the complete Cup via the built game. Position the vehicle at actual
// race gates for scoring tests and drive the standing start under power.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1500));process.exitCode=1})
async function check(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url.split('?')[0]))
 const cache=new Map()
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 global.confirm=()=>true
 const source=code.replace('Dispatch.init()',`globalThis.cupTest={
  D:Dispatch,C:CoastCup,E,closeRace,beginRace,courses,point:racePoint,
  get r(){return race},get pos(){return [x,z]},get locked(){return paused},
  set(X,Z,A){x=X;z=Z;angle=yaw=A},
  draw(){frame=null;draw()},
  play(n=1,power=false){
   pad.acc=+power
   for(let k=0;k<n&&race;k++){
    clock+=1/120;advanceRace(race,1/120)
    if(race.finished){closeRace(true);break}
    if(power&&race.time>=0)step(1/120)
   }
   pad.acc=0
   if(race)eventDisplay()
  }
 };Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const sim=cupTest,{D,C}=sim
 const buttons=()=>Array.from($('dispatch').querySelectorAll('button'))
 function click(label){
  const b=buttons().find(el=>el.textContent.startsWith(label))
  assert(b&&!b.hasAttribute('disabled'),label+' unavailable');b.click()
 }
 click('New Career');$('fastStart').checked=false;click('Buy & drive')
 const profile=D.state
 assert(!profile.free&&profile.xp===0)
 sim.beginRace(sim.courses[0]);assert(!sim.r,'championship lock')
 D.open();click('Cup')
 assert.equal($('dispatch').querySelectorAll('.cupRound').length,8)
 assert.equal($('dispatch').querySelectorAll('.cupRound.locked').length,5)
 async function start(i){
  const button=$('dispatch').querySelectorAll('.cupRound')[i].querySelector('button')
  assert(button&& !button.hasAttribute('disabled'));button.click()
  const r=sim.r
  assert.equal(r.cup.i,i);assert(await r.ready)
  assert.equal(r.bots.length,r.cup.type==='race'?3:0)
  sim.play(361)
  return r
 }
 const a=await start(0)
 sim.play(1500,true)
 assert(a.gate>0||a.finished,'standing start')
 if(sim.r)sim.closeRace(false)
 D.open('Cup')
 const b=await start(2)
 const startCash=profile.cash
 sim.play(Math.ceil(b.cup.limit*120)+1)
 assert(!sim.r&&sim.locked&&b.cup.expired)
 assert.equal(D.page,'Cup');assert.equal(startCash,profile.cash)
 assert.equal(C.total(profile),a.finished?profile.cup[0]:0)
 for(let i=0;i<C.events.length;i++){
  const r=await start(i)
  const t=C.total(profile)
  if(r.cup.type==='drift')r.points=2320
  if(r.cup.type==='line')sim.draw()
  for(let j=0;j<r.gates.length;j++){
   assert.equal(r.gate,j)
   const direction=$('eventTitle').textContent.includes('Left')?-1:1
   const target=sim.point(r,r.gates[j]+.014,2.7*direction)
   sim.set(...target)
   sim.play()
  }
  assert(!sim.r&&sim.locked,'round should open results')
  assert.equal(profile.cup[i],3,C.events[i].name)
  assert(C.total(profile)>=t)
  const balance=profile.cash
  D.raceFinish(r);assert.equal(profile.cash,balance,'no second payout')
  console.log(C.events[i].name,C.total(profile),'stars')
 }
 assert.equal(C.total(profile),24)
 for(const [n,k] of C.prizes)assert(profile.owned.includes(k)&&profile.owned.filter(a=>a===k).length===1)
 assert.equal(profile.series.length,0)
 assert.equal(profile.jobs,0)
 assert.equal(profile.stars,5)
 const earned=profile.cash
 D.open('Career');click('Main menu');click('Continue Career')
 assert.equal(D.state.cash,earned)
 assert.equal(C.total(D.state),24)
 D.open('Fleet')
 const prize=Array.from($('dispatch').querySelectorAll('section')).find(el=>el.textContent.includes('Aventador')&&el.textContent.includes('Owned'))
 const drive=Array.from(prize.querySelectorAll('button')).find(b=>b.textContent==='Drive')
 assert(!drive.hasAttribute('disabled'));drive.click()
 assert.equal(D.state.car,13)
 D.open('Cup')
 const repeat=await start(1)
 for(const d of repeat.gates){sim.set(...sim.point(repeat,d+.01,0));sim.play()}
 assert.equal(D.state.cash,earned)
 assert.equal(C.total(D.state),24,'keep personal best')
 assert.throws(()=>C.validate({cup:[7,9]}))
 assert.throws(()=>C.validate({cup:Array(8).fill(-1)}))
 console.log('Locked rounds, time expiry, real acceleration, all goals, save reload, prize drive and repeat passed')
}
