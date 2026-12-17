// Run node tests/race-contacts.js from the game directory. Only the DOM,
// renderer and audio are absent. Cars, track projection, impulses, damage
// and incident timelines all use the same scripts as the game.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
new Function('assert',[
 `
 const {min,max,abs,sin,cos,round,sqrt,floor,ceil,hypot,PI}=Math,tau=PI*2,clamp=(x,l,h)=>min(h,max(l,x))
 let z=242,x=0,yaw=0,angle=0,steer=0,speed=0,rain=false,keys={},drag=null,slide=0,orbit=0,tilt=0
 let localTraffic=[],traffic=false,clock=0,dirty=false,probeFlags=-1
 const parkedCars=[],obstacles=[],movers=[],endless=0,interiorZone=()=>false,onHighway=()=>false
 const ac=null,mute=true,E={clearDamage(){},dent(){},ground(){return 0}},rnd=()=>.41,pick=a=>a[0],paint=0
 const metric=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),texture=()=>0
 `,
 read('geometry').match(/function randomStream\(key\)\{[^]*?\n\}/)[0],
 read('physics'),read('specs'),read('collection').split('let finishMode=')[0],
 ...['events','recovery','rivalphysics','rivalfx','impacts'].map(read),
 ';('+exercise.toString()+')()'
].join('\n'))(assert)

function exercise(){
 const dt=1/120,near=(a,b,tag)=>assert(abs(a-b)<1e-6,tag+' '+a+' vs '+b)
 function setup(){
  physicsMode=3;vehicle=0;clearDynamics()
  x=speed=yaw=angle=clock=0;z=242;rain=false;cells.clear()
  race=raceGrid({points:[[0,z],[0,z+450]]},1)
  race.time=1;RaceRecovery.init(race)
 }
 function car(v,id='gtr'){
  const b=entrant(race,0,0,1)
  b.modelId=id;b.spec=collection.find(c=>c.id===id).spec;b.v=v
  return RivalPhysics.init(b)
 }
 const player=()=>({x,z,a:yaw,v:speed,lat,spin:omega,spec:models[vehicle]})
 // Use the initial contact geometry for angular momentum. The millimetre
 // of separation applied after the impulse is a position correction.
 function totals(bodies,positions=bodies){
  let px=0,pz=0,L=0,K=0
  bodies.forEach(({a,v,lat,spin,spec},i)=>{
   const m=spec.mass,I=yawInertia(spec),vx=v*sin(a)+lat*cos(a),vz=v*cos(a)-lat*sin(a)
   px+=m*vx;pz+=m*vz
   L+=I*spin+m*((positions[i].z-242)*vx-positions[i].x*vz)
   K+=.5*(m*(vx*vx+vz*vz)+I*spin*spin)
  })
  return {px,pz,L,K}
 }
 function conserve(bodies,apply){
  const pos=bodies().map(({x,z})=>({x,z}))
  const pre=totals(bodies())
  apply()
  const post=totals(bodies(),pos)
  near(pre.px,post.px,'lateral momentum')
  near(pre.pz,post.pz,'longitudinal momentum')
  near(pre.L,post.L,'angular momentum')
  assert(pre.K>post.K&&post.K>=0,'impact must dissipate energy')
  return pre.K-post.K
 }
 function hit(){
  RaceContacts.capture(race)
  return conserve(()=>race.bots,()=>RaceContacts.step(race,dt))
 }
 function incident(seconds){
  for(let i=0;i<round(seconds/dt);i++)RivalFX.step(race,dt)
 }
 function pair(v,w,id){
  setup()
  const a=car(v),b=car(w,id)
  b.z+=a.spec.len+b.spec.len-.002
  return [a,b]
 }
 // A gentle bumper tap changes both velocities without a failure.
 const [slow,lead]=pair(10.7,10)
 hit()
 near(slow.v+lead.v,20.7,'one equal and opposite impulse')
 assert(slow.v<lead.v&&lead.v<10.6)
 assert(!slow.damage&&!lead.damage&&!slow.fx&&!lead.fx)
 const after=totals(race.bots)
 RaceContacts.step(race,dt)
 near(after.K,totals(race.bots).K,'no second impulse on separation')
 // A straight crash absorbs the missing kinetic energy in the two
 // crumple zones, proportional to the inverse masses.
 const [heavy,light]=pair(26,4,'f430')
 const loss=hit()
 near(loss,.5*(heavy.spec.mass*heavy.fx.level**2+light.spec.mass*light.fx.level**2),'crush work')
 assert(light.damage>heavy.damage&&heavy.damage>0&&!light.retired)
 assert(heavy.crush[0][1]>2&&light.crush[0][1]<-2)
 assert(!heavy.spin&&!light.spin)
 // Asymmetric contacts transfer angular momentum. Mirroring the entire
 // initial configuration must reverse the yaw impulse on both cars.
 function offset(side){
  const [a,b]=pair(18,4,'nine11')
  b.x=side*1.12;a.lat=side*-2.1;b.lat=side*1.1
  a.spin=side*.4;b.spin=side*-.7
  const loss=hit()
  assert(abs(a.spin)>.5&&abs(b.spin)>.5)
  assert(a.crush[0][0]*side>.3&&b.crush[0][0]*side<-.3)
  return {loss,a,b}
 }
 const left=offset(-1),right=offset(1)
 near(left.loss,right.loss,'mirror loss')
 for(const key of ['a','b']){
  near(left[key].spin,-right[key].spin,'mirror yaw')
  near(left[key].lat,-right[key].lat,'mirror lateral')
  near(left[key].v,right[key].v,'mirror speed')
 }
 // Front-to-front with relative motion. Advance both cars through first
 // contact in one step, then verify that neither remains interpenetrating.
 for(const v of [36,49]){
  const [a,b]=pair(v,v)
  b.a=PI;b.z+=.21
  RaceContacts.capture(race)
  a.z+=a.v*dt;b.z-=b.v*dt
  conserve(()=>race.bots,()=>RaceContacts.step(race,dt))
  assert(b.z-a.z>a.spec.len+b.spec.len&&a.v<0&&b.v<0)
  const previous=totals(race.bots)
  for(const bot of [a,b])assert(bot.retired&&bot.damage===1&&bot.fx&&!bot.fx.ignited)
  incident(.55)
  for(const bot of [a,b])assert(bot.fx.ignited&&!bot.fx.burst)
  incident(1.5)
  for(const bot of [a,b])assert.equal(bot.fx.burst,v===49)
  assert.deepEqual(totals(race.bots),previous,'flames cannot move cars')
 }
 // A retired vehicle still has mass and can be pushed by another driver.
 // Once released it should coast to rest even under a stuck throttle.
 const [pusher,wreck]=pair(18,0)
 wreck.retired=true;wreck.damage=1
 hit()
 assert(wreck.v>5&&pusher.v<12)
 const z0=wreck.z
 for(let i=0;i<1200;i++)RivalPhysics.step(wreck,{throttle:1},dt,race)
 assert(wreck.z>z0+2&&wreck.retired)
 near(hypot(wreck.v,wreck.lat,wreck.spin),0,'wreck at rest')
 // The actual bridge guardrail is on the right at x=9.8. Approach it
 // at speed and sweep from the previous to current position every tick.
 setup();prepareWalls()
 const wall=car(37,'huracan')
 wall.a=PI/2
 for(let i=0;i<70&&!wall.retired;i++){
  RaceContacts.capture(race);RivalPhysics.step(wall,{},dt,race);RaceContacts.step(race,dt)
 }
 assert(wall.retired&&wall.v<0&&wall.crush[0][1]>2)
 assert(wall.x+wall.spec.len<=9.8-.27&&wall.x>6)
 incident(.6);assert(wall.fx.ignited)
 // Leave the road and trigger a real recovery. Protection must persist
 // past the nominal period if a passing car is still over the spawn.
 setup()
 z+=14;RaceRecovery.update(race,dt)
 x=39
 for(let i=0;i<12;i++)RaceRecovery.update(race,dt)
 assert.equal(race.recovery.count,1)
 assert(RaceRecovery.protected(race)&&x===0&&z===256)
 const ghost=car(3)
 ghost.z=z+1;speed=29
 for(let i=0;i<170;i++){
  RaceRecovery.update(race,dt);contacts(dt)
 }
 assert(RaceRecovery.protected(race)&&ghost.v===3&&speed===29)
 assert(!ghost.damage&&!dents.length)
 ghost.z+=12
 for(let i=0;i<9;i++)RaceRecovery.update(race,dt)
 assert(!RaceRecovery.protected(race))
 ghost.z=z+bodyGeometry(models[vehicle]).length+ghost.spec.len-.003
 const impact=conserve(()=>[player(),ghost],()=>contacts(dt))
 near(impact,runningGear.absorbed+runningGear.scrape+.5*ghost.spec.mass*ghost.fx.level**2,'player and rival work')
 assert(damage>0&&ghost.damage>0&&dents.length===1&&ghost.crush.length===1)
 assert(ghost.v>speed&&ghost.vx===0&&ghost.vz===0)
 // Exercise rotated bodies and glancing hits across the garage roster.
 // At extreme yaw rates the solver limits spin, dissipating angular
 // momentum. Linear momentum and the energy bound still apply.
 const random=randomStream(20261216),sample=(a,b)=>a+(b-a)*random()
 let impacts=0
 for(let i=0;i<1000;i++){
  const [a,b]=pair(sample(0,77),sample(0,77),['gtr','huracan','f430','nine11'][i%4])
  a.lat=sample(-4,4);b.lat=sample(-4,4);a.spin=sample(-2,2);b.spin=sample(-2,2)
  a.a=sample(-PI,PI);b.a=sample(-PI,PI);b.x=sample(-4,4);b.z=a.z+sample(-4,4)
  const pos=race.bots.map(({x,z})=>({x,z}))
  const pre=totals(race.bots)
  RaceContacts.capture(race);RaceContacts.step(race,dt)
  const post=totals(race.bots,pos)
  near(pre.px,post.px,'rotated lateral')
  near(pre.pz,post.pz,'rotated longitudinal')
  if(max(abs(a.spin),abs(b.spin))<7.3)near(pre.L,post.L,'rotated angular')
  assert(post.K<=pre.K+1e-6,'no kinetic energy gained')
  if(post.K<pre.K-1e-6)impacts++
 }
 assert(impacts>250)
 console.log('Race contacts passed: impulses, energy, mirrored yaw, swept impacts, fires, wrecks, bridge rail, recovery shield and player damage')
}
