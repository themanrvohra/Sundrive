// Exercise the driver editor, save roundtrip and all 22 qualifying/race starts.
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
  D:Dispatch,C:DriverTour,E,closeRace,beginRace,courses,point:racePoint,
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

 D.open('Career');click('Edit avatar')
 $('dName').value='Apex <23>';$('dNumber').value='0';click('Save driver')
 assert($('driverError').textContent)
 $('dNumber').value='23'
 $('dispatch').querySelector('[data-driver="hair"][data-choice="4"]').click()
 click('Save driver');assert.equal(profile.driver.number,23);assert.equal(profile.driver.hair,4)
 assert(!$('dispatch').querySelector('apex'))
 click('Racing journey')
 assert.equal(C.next(profile),0);assert(!C.allowed(profile,1))
 async function run(i,qualify,slow=false){
  click(qualify?'Start qualifying':'Start race')
  const r=sim.r
  assert.equal(r.tour.i,i);assert.equal(r.tour.qualify,qualify)
  assert(await r.ready);assert.equal(r.bots.length,qualify?0:3)
  if(!qualify)assert.equal(r.place,i===0?4:1)
  r.time=.1
  if(r.c.meridian){
   sim.set(...sim.point(r,.1));sim.play();assert(r.started)
   assert.equal(r.laps,!qualify&&i===10?2:1)
  }
  for(let j=0;j<r.gates.length;j++){
   assert.equal(r.gate,j)
   const [u,v,a]=sim.point(r,r.gates[j])
   sim.set(u+Math.sin(a)*.04,v+Math.cos(a)*.04,a)
   r.time+=(slow?100:1)/r.gates.length
   sim.play()
  }
  assert(!sim.r&&sim.locked,'Expected a result for '+i)
  assert.equal(D.page,'Journey')
  return r
 }
 for(let i=0;i<11;i++){
  assert.equal(C.next(profile),i)
  await run(i,true,i===0)
  assert.equal(C.grid(profile,i),i===0?4:1)
  const race=await run(i,false)
  assert.equal(C.score(profile),5*(i+1))
  assert($('dispatch').querySelector('.prize33'))
  const money=profile.cash
  assert(!C.settle(profile,race));assert.equal(profile.cash,money)
  console.log(i+1,race.c.name,C.score(profile))
 }
 assert.equal(C.next(profile),-1);assert(C.achieved(profile,3));assert.equal(profile.tourAwards,15)
 const balance=profile.cash
 D.open('Career');click('Main menu');click('Continue Career')
 assert.equal(D.state.cash,balance);assert.equal(C.score(D.state),55)
 assert.equal(D.state.driver.name,'Apex <23>')
 const sample=structuredClone(D.state)
 sample.tour=sample.tour.slice(0,3)
 for(const r of sample.tour)r.order=[2,3,1,0]
 assert.equal(C.allowed(sample,3),false);assert.equal(C.next(sample),0)
 sample.tour[1].order=[0,2,3,1];assert.equal(C.allowed(sample,3),true)
 console.log('Driver editor, 11 rounds, licences, standings and save restoration passed')
}
