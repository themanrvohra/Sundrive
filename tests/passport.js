// Exercise real Dispatch buttons, both road graphs, all stamp sites and the
// Career save format. Run after build.sh with the dependencies of mobile.js.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{
 console.error(e.stack.slice(0,1550));process.exitCode=1
})
async function check(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url.split('?')[0]))
 const cache=new Map()
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 global.confirm=()=>true
 const source=code.replace('Dispatch.init()',`globalThis.stampTest={
  P:Passport,D:Dispatch,T:Transit,A:Aurelia,landmarks,
  set(X,Z,v=0,L=0){x=X;z=Z;speed=v;lat=L},
  get loc(){return [x,z]},get pin(){return destination},get roadLength(){return routeLength},
  passable(X,Z){return !collision(X,Z,.97)&&(paved(X,Z)||Highlands.surface(X,Z)||RacePark.surface(X,Z))},
  routeTo(X,Z){destination=snap(X,Z);navigation(true)},clearNav,
  step(n=14){for(let j=0;j<n;j++){clock+=.1;Dispatch.tick(.1)}},
 };Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const sim=stampTest,{P,D,T,A}=sim
 const launch=(name,k=0)=>{
  const b=[...$('dispatch').querySelectorAll('button')].filter(el=>el.textContent.startsWith(name))[k]
  assert(b&&!b.hasAttribute('disabled'),name+' unavailable');b.click()
 }
 launch('New Career');$('fastStart').checked=false;launch('Buy & drive')
 const s=D.state,balance=s.cash
 assert.equal(T.level(s),1)
 assert.equal(P.total,24)
 assert.equal(P.count(s),0)
 P.validate(s)
 for(const passport of [-1,1<<24,1.1,{},'1',null,1<<12])assert.throws(()=>P.validate({passport}))
 function page(tab='Career'){
  D.open(tab);launch('Scenic passport')
  assert.equal(D.page,'Passport')
  const cards=[...$('dispatch').querySelectorAll('.pp-book')]
  assert.equal(cards.length,4)
  return cards
 }
 const label=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
 const cards=page()
 assert.equal($('dispatch').querySelectorAll('.pp-stop').length,12)
 cards[0].querySelector('.pp-go').click()
 assert.deepEqual(sim.pin.slice(0,2),[0,84])
 assert.equal(cards[0].querySelector('.pp-stop span:last-child').textContent,label(sim.roadLength))
 assert(P.guide(s).includes('Downtown'))
 // Changing the GPS target cancels the trip without clearing the manual pin.
 sim.routeTo(0,-1932);sim.step(1)
 assert.equal(P.guide(s),'');assert.equal(sim.pin[1],-1932)
 page('World')[0].querySelector('.pp-go').click()
 sim.set(0,84,15);sim.step()
 sim.set(0,84,0,7);sim.step()
 sim.set(0,84);sim.step(4)
 sim.set(0,113);sim.step(5)
 assert.equal(P.count(s),0)
 const seen=new Set()
 let expected=balance
 for(let island=0;island<2;island++){
  if(island){
   s.unlocked=true;s.island=1;s.fast=true
   const port=T.terminals[1]
   sim.set(port.x,port.z)
  }
  for(let k=0;k<4;k++){
   if(island||k){
    const card=page()[k],preview=card.querySelector('.pp-stop span:last-child').textContent
    card.querySelector('.pp-go').click()
    assert.equal(preview,label(sim.roadLength),'Preview and GPS differ')
   }
   for(let j=0;j<3;j++){
    const [X,Z]=sim.pin,dist=Math.hypot(X-sim.loc[0],Z-sim.loc[1])
    const site=island?A.poi.find(p=>Math.hypot(p.x-X,p.z-Z)<.1)?.name:
     sim.landmarks.find(([,x,z])=>Math.hypot(x-X,z-Z)<.1)?.[0]
    assert(site&&!seen.has(site),'missing or repeated stamp '+site)
    assert(sim.passable(X,Z),site+' is blocked')
    assert(sim.roadLength>=dist-5&&sim.roadLength<30000,site+' unreachable')
    const count=seen.size
    let circles=0
    const map=createCanvas(260,200).getContext('2d'),arc=map.arc.bind(map)
    map.arc=(...args)=>{circles++;arc(...args)}
    P.map(s,map,.5,true);assert.equal(circles,3-j)
    sim.set(X,Z)
    // Test the final parking step after normal GPS arrival clears the pin.
    if(j===1)sim.clearNav()
    sim.step(6);assert.equal(P.count(s),count)
    sim.step(7);assert.equal(P.count(s),count+1)
    sim.step(15);assert.equal(P.count(s),count+1,'double payment')
    seen.add(site)
    assert.equal(JSON.parse(cache.get('sundrive.career.1')).passport,s.passport)
    P.validate(s)
    if(j===2){
     assert(!sim.pin)
     expected+=[[180,255,315,420],[260,350,425,550]][island][k]*(island?12:1)
    }
    assert.equal(s.cash,expected)
    assert.equal(s.garages.includes(island),3*k+j>=5)
    assert.equal(s.hangars.includes(island),3*k+j>=11)
   }
  }
 }
 assert.equal(s.xp,720)
 assert.equal(s.jobs,0);assert.equal(s.completed,0)
 assert.equal(s.history.length,24)
 assert.equal(P.count(s),P.total)
 const record=JSON.stringify(s.history)
 page();launch('Replay')
 sim.set(...sim.pin);sim.step()
 assert.equal(s.cash,expected);assert.equal(JSON.stringify(s.history),record)
 page();launch('End trip');assert(!sim.pin)
 const old=T.fresh()
 old.garages.push(0);old.passport=31;old.fast=false
 const [,X,Z]=sim.landmarks.find(([name])=>name==='Boardwalk')
 sim.set(X,Z)
 const start=old.cash
 for(let j=0;j<20;j++)P.tick(old,.1)
 assert.equal(old.garages.length,1)
 assert.equal(old.cash,start+1200+255)
 const free=T.fresh(true)
 for(let j=0;j<20;j++)P.tick(free,.1)
 assert.equal(P.count(free),0)
 console.log('Scenic Passport passed · 24 reachable stops, 8 guided trips, career saves, replay, XP, cash, garages and hangars')
}
