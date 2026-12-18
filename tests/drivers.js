// node tests/drivers.js [--stress] from the game directory.
// Run the fixed-step field, including the tire and race contact solvers,
// independently of the renderer. Only the track geometry is loaded.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const game=[read('world').split('\n')[0],`
 let x=-10000,z=-10000,yaw=0,speed=0,rain=false,clock=0
 const E={ground:()=>0},texture=()=>1,randomStream=()=>()=>.5,bodyPalette=[0,1,2,3,4]
 const metric=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
 const poiPaved=(X,Z)=>abs(Z-3964)<25,inAlley=()=>false,pierStops=[]
`,read('region').split('const fieldTex=')[0],'layout()',
 ...['transit','events','racepark','peninsula','physics','specs'].map(read),
 read('collection').split('let finishMode=')[0],
 ...['rivalmodels','rivalphysics','impacts','rivalfx','drivers'].map(read)].join('\n')
new Function('assert','stress',game+'\n;('+exercise.toString()+')()')(assert,process.argv.includes('--stress'))
function exercise(){
 const dt=1/120
 for(const c of Peninsula.layouts)highway(c.name,8,c.points)
 function field(i,level,n=3,laps=1,player='nine11',gridSlot=n){
  let r
  if(i<courses.length){
   r=raceGrid(courses[i]);r.bots.length=n
  }else if(i<11){
   const c=Peninsula.layouts[i-8],lap=c.lap,perLap=ceil(lap.total/84)*3
   r={...lap,c,bots:[],lengthM:lap.total,total:laps*lap.total,
    gates:Array.from({length:laps*perLap},(_,j)=>lap.total*(j+1)/perLap)}
   for(let j=0;j<=n;j++)if(j!==gridSlot)entrant(r,-12-6*j,j%2?-2.9:2.9,1)
  }else{
   const c=RacePark.courses[i-11]
   r={...c,c,bots:[]}
   for(let j=0;j<n;j++)entrant(r,-11-7*j,j%2?-2.35:2.35,1)
  }
  r.difficulty=level
  const car=collection.find(c=>c.id===player)
  const {ids}=r.match=RivalModels.match(car?{...models[car.base],...car.spec,name:car.name}:player,0)
  for(const b of r.bots){
   const id=ids[(b.rival-1)%ids.length]
   const c=collection.find(c=>c.id===id)
   b.spec={style:models[c.base].style,lock:models[c.base].lock,...c.spec}
   RivalPhysics.init(b)
  }
  Drivers.init(r)
  return r
 }
 function run(r){
  const tag=r.c.name+' / '+r.difficulty
  const limit=r.total/8+70
  let peakSlip=0
  for(let j=0;j<limit*120;j++){
   advanceField(r,dt)
   let running=false
   for(const b of r.bots){
    if(b.done||b.retired)continue
    running=true
    peakSlip=max(peakSlip,abs(b.lat))
   }
   if(!running)break
  }
  for(const b of r.bots){
   assert(b.done&&!b.retired,tag+' stalled at '+b.d)
   assert.equal(b.driver.next,r.gates.length,tag+' incomplete timing')
   assert.equal(b.driver.recoveries,0,tag+' required a tow')
   assert.equal(b.d,r.total)
   const [X,Z,a]=racePoint(r,r.total)
   const along=(b.x-X)*sin(a)+(b.z-Z)*cos(a)
   assert(along>-.02&&along<1,tag+' finish plane '+along)
   assert(b.finishTime>0&&b.finishTime<=r.drivers.elapsed)
   assert(b.tires.every(t=>t.wear>0)&&b.rolls.every(t=>t>0))
  }
  assert(peakSlip<7,tag+' spin or loss of control '+peakSlip)
  return min(...r.bots.map(b=>b.finishTime))
 }
 // Full laps from negative grid positions, the true Summit Road curve,
 // street corners, drag starts, GP tarmac and Red Bluff gravel.
 const times=[]
 for(let i=0;i<13;i++){
  const r=field(i,6)
  if(i===6)assert(r.path.length===routes.find(q=>q.name==='Summit Road').pieces.length)
  times.push(+run(r).toFixed(2))
 }
 // Identical vehicle, independent throttle, braking and cornering choices.
 for(const i of [1,5]){
  const order=[0,1,2,3,4,5,6].map(level=>run(field(i,level,1)))
  for(let j=1;j<order.length;j++)assert(order[j]<order[j-1]-(j<5?.5:.015),order.join(' '))
 }
 // Slots are matched once on the grid. An outlying low-speed vehicle
 // should still have a reachable field without changing any engine specs.
 {
  const cart={mass:500,power:10000,limit:13,drive:2300,mu:.89,awd:0,drag:.37}
  const r=field(4,4,3,1,cart),specs=r.bots.map(b=>({...b.spec}))
  assert(r.match.ceiling<14)
  assert(run(r)>28)
  assert.deepEqual(r.bots.map(b=>b.spec),specs)
 }
 // A player stopped squarely in the lane or straddling the line must be
 // passed safely, even when approached at maximum speed.
 for(const lane of [0,2.6]){
  const r=field(0,4,1),b=r.bots[0]
  ;[x,z,yaw]=racePoint(r,960,lane)
  let gap=Infinity
  for(let j=0;j<120*45&&!b.done;j++){
   advanceField(r,dt)
   if(abs(b.z-z)<5)gap=min(gap,abs(b.x-x))
  }
  assert(b.done&&!b.driver.recoveries&&gap>2.25&&gap<12,'failed pass '+gap)
  x=z=-10000;yaw=0
 }
 // A disabled entrant still coasts and can block the line, but cannot
 // claim the finish. The following driver must change lanes to get by.
 {
  const r=field(0,4,2),[wreck,b]=r.bots
  Object.assign(wreck,{x:2.5,z:250,d:502,lane:2.5,v:15,retired:true})
  Object.assign(b,{x:2.5,lane:2.5})
  RivalPhysics.init(wreck);Drivers.init(r)
  for(let k=0;k<120*45&&!b.done;k++)advanceField(r,dt)
  assert(!wreck.done&&!wreck.driver.recoveries&&wreck.z>255&&wreck.v===0)
  assert(b.done&&!b.driver.recoveries&&!b.crush,'could not pass disabled car')
 }
 // A stopped player on pole blocks a lane of a full grid. Rivals should
 // make room without bumping each other or waiting for a recovery.
 {
  const r=field(8,4,23,1,'nine11',0)
  ;[x,z,yaw]=racePoint(r,-12,2.9)
  r.recovery={tangent:r.path[0],at:-12,laneNow:2.9}
  for(let k=0;k<120*18;k++){
   advanceField(r,dt)
   for(const b of r.bots)if(abs(b.x-x)<5)assert(abs(b.z-z)>2.25)
  }
  assert(r.bots.every(b=>b.d>50&&!b.crush&&!b.driver.recoveries))
  x=z=-10000;yaw=0
 }
 // An external impulse changes motion immediately. Going far off course
 // returns the driver to the last safe spot, keeping wear and damage.
 {
  const r=field(0,2,1),b=r.bots[0]
  for(let i=0;i<600;i++)advanceField(r,dt)
  const from=b.x
  b.lat=6;b.spin=.4
  advanceField(r,dt)
  assert(b.x>from+.03&&abs(b.spin)>.1)
  b.x+=65;b.damage=.3
  const d=b.driver.safe.d,gate=b.driver.next,wear=b.tires[0].wear
  for(let k=0;k<480&&!b.driver.recoveries;k++)advanceField(r,dt)
  assert.equal(b.driver.recoveries,1)
  assert.equal(b.d,d)
  assert.equal(b.driver.next,gate)
  assert(b.damage===.3&&b.tires[0].wear>=wear)
  assert(b.v===0&&b.lat===0&&b.spin===0&&b.tires.every(t=>!t.rim))
 }
 if(stress){
  for(const id of ['roadster','m4','mazda6','ae86','beetle']){
   const r=field(9,4,11,1,id)
   console.log(id,r.match.ids.join('/'),run(r).toFixed(2))
  }
  for(const wet of [false,true]){
   rain=wet;surfaceFilm=+wet
   for(let i=8;i<13;i++){
    const r=field(i,4,i<11?23:3,i<11?2:1)
    if(i<11){
     r.rolling=true
     for(const b of r.bots){b.v=10;b.x+=10;b.d+=10}
    }
    console.log(r.c.name,wet?'wet':'dry',r.bots.length,run(r).toFixed(2))
   }
  }
 }
 console.log('Race drivers passed, best dry times in seconds',times.join(' '))
}
