// Integrated geometry, route, scoring, pit, service and UI tests on the
// production bundle. Optional SCENES=/path/to/dir writes the rendered frames.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1350));process.exitCode=1})
async function check(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url.split('?')[0]))
 const cache=new Map()
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 const src=code.replace('Dispatch.init()',`globalThis.sim={D:Dispatch,T:Transit,P:Peninsula,E,garageBase,sizeTex:((E.surface(ti)-E.surface(1))/4+349525)/(1024*1024),step,reset,collision,paved,roadSample,routes,nodes,closeRace,get race(){return race},
  trigger:()=>eventDisplay(),setCam(i,a){cam=i;orbit=a},
  goto(u,v,a=0,w=0){x=u;z=v;angle=yaw=a;speed=w},
  get loc(){return [x,z,yaw,speed]},get rolls(){return wheelRoll},get dynamic(){return dynamicStart},
  paint(){frame=null;draw()},wet(i){changeSky(i)},run(n){keys.w=true;for(let j=0;j<n;j++){clock+=1/120;step(1/120)}keys.w=false},
  route(u,v){destination=snap(u,v);navigation(true);return routeLength},
  advance(dt){clock+=dt;advanceRace(race,dt)},gps(){mapX=-2550;mapZ=795;mapZoom=4.1;drawAtlas()}
 };Dispatch.init()`)
 const {Image}=require('@napi-rs/canvas')
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 await eval(src)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const {P,D,E,T}=sim
 ;[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.startsWith('Free Roam')).click()
 console.log('Garage static',sim.garageBase,'texture usage',sim.sizeTex)
 function capture(tag,cam=0,a=0){
  if(!process.env.SCENES)return
  sim.setCam(cam,a);sim.paint()
  console.log('Scene',tag,E.size()-sim.dynamic,'dynamic')
  fs.writeFileSync(process.env.SCENES+'/'+tag+'.png',$('screen').tile.toBuffer('image/png'))
 }
 if(process.env.SCENES){
  global.gc?.();const atlas=$("atlas")
  atlas.getBoundingClientRect=()=>({width:610,height:365,left:0,top:0})
  sim.gps();fs.writeFileSync(process.env.SCENES+'/map.png',atlas.tile.toBuffer('image/png'))
 }
 console.log("Start route checks",process.memoryUsage().rss);const seen=new Set([sim.nodes[0]])
 for(const node of seen)for(const next of node.next)seen.add(next)
 assert(sim.nodes.filter(n=>n[0]<-1500).every(n=>seen.has(n)))
 for(let p of sim.routes.filter(p=>p.pieces[0].x< -1400)){
  for(let d=1;d<p.dist-1;d+=2){
   const [u,v]=sim.roadSample(p,d)
   assert(sim.paved(u,v)&&!sim.collision(u,v,1.25),'Blocked '+p.name+' at '+[u,v])
  }
 }
 assert(P.yards>=6800&&P.yards<=7500)
 assert.equal(P.fairways.length,18)
 assert.equal(P.fairways.reduce((a,v)=>a+v.par,0),72)
 assert.equal(P.layouts.length,3)
 const course=P.layouts[0].lap
 assert(course.total>4*1609.344&&course.total<5*1609.344)
 const lift=course.path.map(p=>E.ground(p.z)*3.28084)
 const feet=Math.max(...lift)-Math.min(...lift)
 assert(feet>150&&feet<250)
 console.log('Layouts m',P.layouts.map(a=>a.lap.total.toFixed(1)),'height ft',feet.toFixed(2),'holes',P.fairways.length,'yards',P.yards)
 for(let p of T.meridianTour){
  const n=sim.route(p.x,p.z);assert(n>2400&&n<17000)
 }
 let trip=T.createOffer(D.state,7,{x:-1810,z:722},14,0)
 assert.deepEqual(trip.path,T.meridianTour.map(p=>p.id))
 sim.wet(1)
 $('pirCart').click()
 assert.equal(D.state.car,19)
 sim.run(200)
 assert(sim.rolls.every(p=>Math.abs(p)>0))
 capture('cart',0,.76)
 sim.goto(-1810,722,Math.PI/2);capture('house')
 sim.goto(-1820,722,Math.PI/2);capture('club')
 sim.goto(-1743,854,Math.PI);capture('depot')
 sim.goto(-1629,852,Math.PI);capture('range')
 for(let k of [1,4,9,16]){
  let h=P.fairways[k-1]
  sim.goto(...h.tee,Math.PI*.5*h.sign);capture('tee'+k)
  sim.goto(h.green[0]-14*h.sign,h.green[1],Math.PI*.5*h.sign);capture('green'+k)
 }
 D.choose(5)
 function checkRace(kind){
  const r=sim.race
  assert.equal(r.kind,kind)
  const wet=kind==='trial'
  for(let j=0;j<490;j++)sim.advance(1/120)
  if(r.rolling)assert(sim.loc[3]>0)
  sim.goto(...P.sample(r,0),11)
  sim.advance(.02)
  assert(r.started)
  const before=r.gate
  sim.goto(...P.sample(r,312),40)
  sim.advance(.02);assert.equal(r.gate,before,'Shortcut was accepted')
  for(let j=0;j<r.gates.length;j++){
   const target=r.gates[j],prev=r.gates[j-1]||0
   for(let i=1;i<=12;i++){
    const d=prev+i/12*(target-prev),h=P.sample(r,d)
    sim.goto(...h,wet?31:42);sim.advance((target-prev)/12/(wet?31:42))
   }
   assert(r.gate===j+1||kind==='practice'&&j===r.gates.length-1,'Gate '+[r.gate,j])
  }
  assert.equal(r.lapTimes.length,r.laps);assert.equal(r.sectorTimes.length,3)
  assert(r.best>0&&r.wear>0&&r.fuel<1&&r.temp>0)
  assert(r.bots.every(b=>b.d>0&&b.rolls.some(a=>a!==0)))
  if(kind==='practice'){
   assert(!r.finished)
   sim.goto(-2850,1086,Math.PI/2)
   for(let j=0;j<380;j++)sim.advance(1/120)
   assert(r.pitDone&&r.fuel===1&&r.wear===0)
  }else assert(r.finished)
  sim.closeRace(kind!=='practice')
 }
 $('pirPractice').click();checkRace('practice')
 $('pirGrid').children[2].click()
 $('pirLaps').children[1].click()
 $('pirLaunch').click();assert(await sim.race.ready);sim.trigger()
 assert.equal(sim.race.bots.length,23)
 assert.equal(sim.race.laps,3)
 capture('race')
 sim.wet(6);capture('lights')
 sim.wet(1)
 checkRace('race')
 for(const [tag,u,v,a] of [['pit',-2860,1086,1.39],['portal',-3460,1490,Math.PI],['grid',-2755,1115,Math.PI/2],['stand',-2910,1115,.34],['turn',-1939,1115,1.41],['track',-1779,1312,-.22]]){
  sim.goto(u,v,a);capture(tag)
 }
 $('pirCourse').children[1].click()
 $('pirQualify').click();checkRace('qualify')
 assert.equal(sim.race,null)
 $('pirStart').children[1].click()
 $('pirLaunch').click();assert(await sim.race.ready);assert(sim.race.rolling);checkRace('race')
 sim.wet(3)
 $('pirCourse').children[2].click()
 $('pirTime').click();assert(!sim.race.bots.length);checkRace('trial')
 assert([...cache.keys()].some(k=>k.includes('.lap')))
 console.log('Pit stop, practice, qualifying, rolling and standing grids, multilap and wet trial OK.')
}

