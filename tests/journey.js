// Run real UI and simulation against the built HTML via the mobile test environment.
// By default, position the car at stops. Aircraft always fly the entire distance.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+journey.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1250));process.exitCode=1})
async function journey(){
 const physical=process.argv.includes('--drive')
 // Optional memory sampling during a complete physical career. Samples
 // force collection only when --expose-gc was supplied. GPU allocations
 // are outside of the Node process.
 const monitor=process.argv.includes('--memory')
 let point=0,seconds=0
 function sample(leg,delta){
  if(!monitor)return
  seconds+=delta;global.gc?.()
  const m=process.memoryUsage(),MiB=v=>Math.round(v/1048576)
  console.log('Memory',++point,leg,Math.round(seconds),'s',MiB(m.rss),'MiB RSS',MiB(m.heapUsed),'MiB JS',MiB(m.arrayBuffers),'MiB buffers')
 }
 const cache=new Map()
 const useGL=process.argv.includes('--record')
 if(useGL){
  const recorder=fs.readFileSync('tests/batches.js','utf8')
  const gl=new Function('assert','process',recorder.slice(recorder.indexOf('const buffers='),recorder.indexOf('surface.getContext='))+';return gl')(assert,process)
  $('gpu').getContext=()=>gl
 }
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 global.confirm=()=>true
 const src=code.replace('Dispatch.init()',`globalThis.sim={D:Dispatch,T:Transit,L:Lands,E,step,get keys(){return keys},get pad(){return pad},snap,paintScene(){frame=null;draw()},reset,
  audio(){setSound(true);return ac},setCam(v){cam=v;dirty=true},get loc(){return {x,z,yaw,speed}},get gpu(){return !!hardware},get epoch(){return Lands.cache?.epoch},quality,get route(){return route},routeTo(p){destination=snap(p.x,p.z);navigation(true)},get nav(){return destination},
  goto(p,a=0){clearDynamics();x=p.x;z=p.z;speed=0;angle=yaw=a;dirty=true},
  advance(dt){clock+=dt;step(dt);Dispatch.roadStep(dt);if(!(++this.counter%6))Dispatch.tick(dt*6)},counter:0,
  settings(){traffic=process.argv.includes('--traffic')}
 };Dispatch.init()`).replace('return {init,open,tick,roadStep,choose','return {get offer(){return offer},valid,command,hitch,init,open,tick,roadStep,choose')
 const {Image}=require('@napi-rs/canvas')
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 await eval(src)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const {D,T}=sim
 assert(Math.abs(T.U-T.P-12874.752)<1e-8)
 const legacy=T.fresh(true)
 Object.assign(legacy,{car:15,edition:'ferzor',island:1,unlocked:true,position:[T.P+39*T.mile+2600,T.Z,1]})
 delete legacy.gapMiles
 const previous=structuredClone(legacy)
 previous.position[0]=T.P+T.mile*5+8200
 D.valid(previous)
 assert(Math.abs(previous.position[0]-T.U-8200)<1e-7)
 assert.deepEqual(D.valid(structuredClone(previous)).position,previous.position)
 D.valid(legacy)
 assert.equal(legacy.edition,'taycan')
 assert(Math.abs(legacy.position[0]-T.U-2600)<1e-7)
 assert.deepEqual(D.valid(JSON.parse(JSON.stringify(legacy))).position,legacy.position)
 console.log('Old Aurelia coordinates and retired EV migrated. Airport spacing',T.gap/T.mile,'mi')
 if(useGL){assert(sim.gpu);sim.quality(false,true)}
 const click=(text,n=0)=>{
  let all=[...$('dispatch').querySelectorAll('button')],b=all.filter(k=>k.textContent.startsWith(text))[n]
  assert(b&&!b.hasAttribute('disabled'),'Unavailable '+text+' in '+all.map(k=>k.textContent).join('|'));b.click()
 }
 function capture(tag){
  if(!process.env.SCENES&&!useGL)return
  const start=performance.now()
  sim.paintScene()
  const after=performance.now()
  const epoch=sim.epoch
  let timing=[]
  for(let i=0;i<4;i++){
   const t=performance.now()
   sim.paintScene()
   timing.push(performance.now()-t)
   assert.equal(sim.epoch,epoch)
  }
  if(useGL)assert(sim.gpu)
  console.log(tag,sim.E.size(),(after-start).toFixed(1),'ms →',((timing.sort((a,b)=>a-b)[1]+timing[2])/2).toFixed(1),useGL?'ms GL recorder':'ms software')
  if(!process.env.SCENES)return
  const tile=$('screen').tile
  if(D.plane)tile.getContext('2d').drawImage($('flightHUD').tile,0,0,tile.width,tile.height)
  fs.writeFileSync(process.env.SCENES+'/'+tag+'.png',tile.toBuffer('image/png'))
 }
 function drive(n=120){
  const before=sim.loc;sim.keys.w=true
  for(let i=0;i<n;i++)sim.advance(1/120)
  sim.keys.w=false
  assert(T.dist(before,sim.loc)>.4,'could not drive at '+JSON.stringify([before,sim.loc]))
 }
// Pure pursuit test driver. Uses the same steering, power and brake pedals as mobile.
 function follow(p){
  const path=sim.route.map(q=>({x:q[0],z:q[1]}))
  let index=0,stationary=0,dt=1/120,driveTime=0
  const diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
  while(driveTime<1150){
   const h=sim.loc,speed=Math.abs(h.speed),left=T.dist(p,h)
   if(left<7.7&&speed<.49)break
   if(speed<.12&&driveTime>2)stationary++;else stationary=0
   if(left>14000)break
   if(stationary>28){
    if(driveTime>900)break
    sim.pad.axis=0;sim.pad.acc=0;sim.pad.dec=.57
    for(let k=0;k<170;k++)sim.advance(dt)
    sim.pad.dec=0;sim.pad.acc=.5
    for(let k=0;k<150&&sim.loc.speed<0;k++)sim.advance(dt)
    stationary=0;driveTime+=2.5
   }
   const sight=4.7+.25*speed
   while(index<path.length-1&&T.dist(path[index],h)<sight)index++
   let q=path[index],r=path[index+1]
   if(left<14||index===path.length-1)q=p
   let next=T.dist(q,h)
   let dir=Math.atan2(q.x-h.x,q.z-h.z),turn=Math.abs(diff(dir-h.yaw))
   let steer=diff(dir-h.yaw)
   let limit=turn>.95?3.7:turn>.28?5:turn>.1?8:17
   if(r&&Math.abs(diff(Math.atan2(r.x-q.x,r.z-q.z)-dir))>.33)limit=Math.min(limit,Math.sqrt(16+6*Math.max(0,next-6)))
   limit=Math.min(limit,Math.sqrt(5*Math.max(0,left-4)))
   sim.pad.axis=Math.min(1,Math.max(-1,steer*(1.6+speed*.074)))
   sim.pad.acc=Math.min(.56,Math.max(0,(limit-speed)*.37))
   sim.pad.dec=Math.min(.69,Math.max(0,(speed-limit)*.34))
   for(let a=0;a<6;a++)sim.advance(dt)
   driveTime+=dt*6
  }
  sim.pad.acc=sim.pad.dec=sim.pad.axis=0
  sample('drive',driveTime)
  console.log('Drove',driveTime.toFixed(1),'s to',p.name,'remaining',T.dist(p,sim.loc).toFixed(1))
  if(T.dist(p,sim.loc)>7.8||Math.abs(sim.loc.speed)>.55)throw Error('Blocked '+JSON.stringify([sim.loc,index,path.slice(index-1,index+2),p]))
 }

 function checkRoute(p){
  assert(sim.nav&&sim.route.length>=2,'No route to '+p.name)
  const dist=T.dist({x:sim.nav[0],z:sim.nav[1]},p)
  if(dist>10)console.log('Check curb',p.name,dist)
 }
 function go(p,a){sim.goto(p,a);D.tick(.05)}
 const saveKey='sundrive.career.1'
 click('New Career');$('fastStart').checked=true;click('Buy & drive')
 let s=D.state;assert.equal(s.car,5);assert.equal(s.cash,6500);assert(s.fast)
 sim.settings()
 {
  let seed=12345
  Math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 }
 if(process.argv.includes('--approach')){
  assert(process.env.SCENES,'Set SCENES to an existing image directory')
  // Staged driver-eye regression views, independent from the driving tests.
  const road=[
   [1248,4056,.21,'cape'],[1290,4078,1.571,'causeway'],[1630,4078,1.571,'bridge'],
   [1930,4078,1.571,'academy-turn'],[2092,4153,0,'school'],[2090,4216,0,'academy'],
   [2170,4078,1.52,'curve'],[2226,4101,.85,'bend'],[2252,4242,0,'split'],
   [2287,4386,1.06,'merge'],[2380,4398,1.57,'climb'],[2690,4397,1.57,'parking'],
   [3060,4398,1.57,'upper'],[3100,4426,1.57,'lower'],[3122,4510,3.04,'station'],
   [4000,4426,1.57,'international'],[4052,4398,1.57,'check-in'],[2020,4082,-1.57,'return']
  ]
  for(let [x,z,a,id] of road){go({x,z},a);capture(id)}
  s.island=1;s.unlocked=true
  for(let [x,z,a,id] of [[2558,3163,0,'washington'],[2460,3203,1.27,'promenade'],[2389,2640,-1.06,'harbor'],
   [6078,-2013,1.13,'east-shore'],[2562,3102,0,'high-street'],[3690,-3130,3.14,'park'],
   [1964,118,-1.47,'aurelia-curve'],[2010,201,0,'aurelia-school']]){
   go({x:T.U+x,z:T.Z+z},a);capture(id)
  }
  return
 }
 function resume(){
  D.persist()
  const saved=JSON.parse(cache.get(saveKey))
  D.open('Career');click('Main menu');click('Continue Career')
  s=D.state
  assert.deepEqual([sim.loc.x,sim.loc.z],saved.position.slice(0,2))
  for(const k of ['xp','cash','owned','island','unlocked','job','history','planes'])assert.deepEqual(s[k],saved[k],k)
 }
 let extra=false
 function order(k,opt=0){
  D.open('Work')
  $('serviceApp').onchange({target:{value:String(k)}})
  if(opt)$('typeApp').onchange({target:{value:String(opt)}})
  click('Go online')
  if(s.completed===0){
   let o=D.offer;D.tick(31);assert.notEqual(D.offer,o);click('Decline')
  }
  for(let i=0;D.offer.cancel&&i<50;i++)click('Decline')
  click('Accept')
  assert(s.job)
  const pay=s.cash,j=s.job,points=s.xp
  if(s.completed===0){drive();resume()}
  for(const id of j.path){
   if(process.argv.includes('--campus'))sim.paintScene()
   let p=T.locations[id]
   checkRoute(p)
   if(physical&&!extra)follow(p);else go(p);D.tick(Math.max(0,s.job.wait-s.job.elapsed)+.1)
   if(k===3&&s.job.stage){
    D.interact();assert(s.job&&!s.job.reversed)
    sim.pad.dec=.6
    for(let n=0;n<117;n++)sim.advance(1/120)
    sim.pad.dec=0
    assert(s.job.reversed,'reverse bay sensor')
    go(p)
   }
   if(!s.completed&&!s.job.stage)capture('pickup')
   let stage=s.job.stage
   D.interact()
   if(s.job&&s.job.stage===stage){D.tick(j.prep+3);D.interact()}
   if(k===4&&s.job&&s.job.stage===stage&&D.doors){D.tick(3);D.interact()}
   if(k===3&&stage===0){
    D.hitch();assert(D.trailer);D.hitch();assert(!D.trailer);D.hitch();resume()
    assert.equal(D.trailer.mass,j.cargo+2500)
   }
   assert(!s.job||s.job.stage===stage+1,'blocked at '+p.name)
   D.tick(2)
  }
  assert(s.cash>=pay+j.base-1e-4&&s.xp>points&&s.stars>=1&&s.stars<=5)
  console.log(s.history[0].title,'+',s.history[0].amount,'level',T.level(s))
 }
 order(0);order(0,1);order(1)
 if(physical){sim.routeTo(T.stations[0]);follow(T.stations[0])}else go(T.stations[0]);assert(s.fuel[5]<1);D.open('Fleet');click('Fill & repair');assert.equal(s.fuel[5],1);D.close()
 while(T.level(s)<18)order(0)
 if(process.argv.includes('--campus')){
  for(let v=-8;v<=8;v+=2){
   let y=sim.E.ground(4080+v)
   for(let u=1250;u<=1750;u++){
    const h=sim.L.height(u,4080+v)
    assert(sim.L.surface(u,4080+v))
    if(u<=1500)assert(Math.abs(y-h)<.0002,'sunken road')
    assert(Math.abs(h-y)<.066,'grade discontinuity')
    y=h
   }
   assert(Math.abs(y-T.H)<.001)
  }
  for(let side=0;side<2;side++){
   s.island=side;s.unlocked=true
   for(const bay of T.parking.filter(p=>p.i===side)){
    go({x:bay.x,z:bay.z-84},0);sim.routeTo(bay);checkRoute(bay)
    sim.paintScene()
    follow(bay)
    D.interact();assert.equal(D.page,'Fleet')
    click('Fill & repair');D.close()
    assert.equal(s.fuel[5],1)
   }
   for(let mode of [1,2]){
    go(T.terminals[side],side?-Math.PI/2:Math.PI/2)
    D.open('Fleet');click('Rent 1 trip · $90')
    sim.paintScene();order(4,mode)
    assert(!s.rental&&!D.doors)
   }
  }
  console.log('Parkway grades, ten garage bays and four shuttle routes passed')
  return
 }
 function fly(){
  const from=s.island
  D.open('Flight');click('Drive to airport');checkRoute(T.terminals[from]);if(physical)follow(T.terminals[from]);else go(T.terminals[from])
  capture('airport'+from)
  D.interact()
  if(!from){click('Enroll free');click('Cold & dark')}
  else $('fContract').onchange({target:{value:'1'}})
  if(process.argv.includes('--airways'))$('airway').onchange({target:{value:from?'2':'1'}})
  click('Board')
  const p=D.plane;assert(p&&!p.engine)
  if(process.argv.includes('--airways'))assert.equal(p.via,from?2:1)
  if(!from&&process.argv.includes('--pilot-audio')){
   window.AudioContext=require('web-audio-engine').RenderingAudioContext
   const ctx=sim.audio();assert(ctx)
   D.open('Flight')
   const engine=$('air_motor');assert(engine)
   engine.value='75';engine.oninput()
   assert.equal(cache.get('sundrive.mix.aircraft.0'),'75')
   D.close();D.command('electric');D.command('start')
   const level=()=>{
    for(let i=0;i<20;i++){
     for(let j=0;j<6;j++)D.simulate(1/120)
     D.tick(.05);ctx.processTo(ctx.currentTime+.05)
    }
    const part=ctx.exportAsAudioData().channelData[0].slice(-Math.round(ctx.sampleRate*.32))
    return Math.sqrt(part.reduce((s,v)=>s+v*v,0)/part.length)
   }
   const running=level()
   const key=()=>D.keyDown({key:'m',preventDefault(){}})
   key();const silence=level()
   key();const again=level()
   console.log('Packaged engine RMS',running,silence,again)
   assert(running>.0001&&silence<.00002&&again>.0001)
   assert(!cache.has('sundrive.mix.car.5'))
   console.log('Flight mixer and throttle audio OK')
   process.exit(0)
  }
  for(const key of ['electric','start','radio','autopilot','brake'])D.command(key)
  assert(p.engine&&p.ap&&!p.brake)
  let phases=new Set()
  for(let k=0;k<230000&&!p.failed&&!p.secured;k++){
   D.simulate(1/120)
   if(k%12===0)D.tick(.1)
   if(k===10&&!from){capture('ramp');p.camera=1;capture('taxi')}
   if(!from&&k===11&&process.argv.includes('--fleet')){
    const initial={...p}
    for(const id of [0,5,10]){
     p.id=id
     for(const n of [2,3,5,6]){p.flyby=null;p.camera=n;capture('plane'+id+'cam'+n)}
    }
    Object.assign(p,initial)
   }
   if(!from&&p.taxiStep===1&&!p.sampleTurn){capture('bravo');p.sampleTurn=true}
   if(!from&&p.alt>45&&!p.sampleClimb){capture('departure');p.sampleClimb=true}
   if(p.airborne&&p.remaining<T.gap*.5&&!p.captured&&!from&&(p.captured=true)){capture('ocean');p.camera=0;capture('cockpit');p.camera=1}
   if(p.phase==='Final'&&!phases.has('Final')&&!from)capture('final')
   if(p.phase==='Final'&&p.alt<110&&!p.sampleILS&&!from){p.camera=0;capture('localizer');p.sampleILS=true;p.camera=1}
   phases.add(p.phase)
  }
  sample('flight',p.elapsed)
  console.log([...phases].join(' → '),p.distance.toFixed(1),'m',p.elapsed.toFixed(1),'s',p.impact.toFixed(2),'m/s')
  assert(!p.failed,p.failed);assert(p.taxiStep===2);assert(p.secured&&p.distance>=T.gap&&s.unlocked&&s.trained&&s.island!==from)
  assert.equal(D.page,'Flight')
  if(!from){
   click('Explore Aurelia')
   assert(!$('aureliaExplore').hidden)
   $('resume').click()
  }else click('Collect vehicle')
  assert(!D.plane)
  assert(T.dist(sim.loc,T.terminals[s.island])<1)
 }
 fly()
 const east=(u,v)=>({x:T.U+u,z:T.Z+v,name:({2563:'Hudson Heights',4323:'Willow Hills',5443:'Billionaire Row',5923:'Resort',5120:'Links'})[u]})
 D.open('Fleet');click('Drive');drive()
 if(physical){sim.routeTo(east(2563,-24));follow(east(2563,-24))}else go(east(2563,-24));capture('hudson');drive();order(0)
 if(physical){sim.routeTo(east(4323,55));follow(east(4323,55))}else go(east(4323,55));capture('willow');drive()
 if(physical){sim.routeTo(east(5443,55));follow(east(5443,55))}else go(east(5443,55));capture('estate');drive()
 D.open('Fleet');click('Rent 1 trip · $240');assert.equal(s.car,9);order(5);assert.equal(s.car,5)
 if(physical){sim.routeTo(east(5923,-2830));if(T.dist(sim.loc,east(5923,-2830))>8)follow(east(5923,-2830))}else go(east(5923,-2830));capture('resort')
 D.open('Fleet');click('Buy $6,200');assert.equal(s.car,19)
 if(physical){sim.routeTo(east(5120,-2830));follow(east(5120,-2830))}else go(east(5120,-2830));capture('links');drive(240);order(7)
 D.open('Career');click('Garage ·');assert(s.garages.includes(1));click('Save');D.close();resume()
 fly();resume();assert.equal(s.island,0);assert.equal(s.flights,2)
 console.log('Career round trip OK',s.completed,'job receipts,',s.owned.length,'cars')
 extra=true
 D.open('World');assert($('listing').textContent.includes('PCA'))
 assert.equal($('islands').width,1100)
 if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/islands.png',$('islands').tile.toBuffer('image/png'))
 D.close()
 for(const [price,k,n] of [[45,2,3],[250,3,0],[90,4,0]]){
  const original=s.car
  D.open('Fleet');click('Rent 1 trip · $'+price)
  if(process.env.SCENES){capture('truck'+k);sim.setCam(2);capture('truckcab'+k);sim.setCam(0)}
  order(k,n)
  assert.equal(s.car,original)
  assert(!s.rental&&!s.job&&!D.trailer&&!D.doors)
  resume()
 }
 order(6)
 assert.throws(()=>D.valid({...s,position:[T.U,0,1]}))
 assert.throws(()=>D.valid({...s,job:{}}))
 D.open('Fleet');click('Dispatch · ');assert(s.leases[5])
 resume();D.tick(900);assert.equal(s.leases[5].left,300)
 drive(90);assert(s.leases[5].left<300)
 s.leases[5].left=.1;drive(90)
 D.open('Fleet');click('Collect ');assert(!s.leases[5]);D.close()
 console.log('Staged services, trailer backup and resume, invalid saves, fleet dispatch OK')
 // Exercise export/import using the browser's Blob API with a simulated file picker.
 const make=document.createElement,url=URL.createObjectURL
 let pending,stored
 URL.createObjectURL=v=>{stored=v;return url(v)}
 document.createElement=n=>{
  const a=make(n)
  if(n==='input')a.click=()=>{a.files=[stored];pending=a.onchange()}
  if(n==='a')a.click=()=>assert.equal(a.download,'Sundrive-career.json')
  return a
 }
 D.open('Career');click('Export');assert(stored instanceof Blob)
 const before=JSON.parse(await stored.text());assert.equal(before.cash,s.cash)
 s.cash=0
 click('Import');await pending
 assert.equal(D.state.cash,before.cash);assert(D.state.cash>0)
 assert.equal(D.state.history.length,before.history.length)
 document.createElement=make;URL.createObjectURL=url
 console.log('Save export and import via mock file picker OK')
}
