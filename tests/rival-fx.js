// Run node tests/rival-fx.js from the game directory. Exercise the real
// texture, triangle and lamp buffers offline, without a browser or GPU.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))).exports
function part(name,first,last){
 const body=read(name),a=body.indexOf(first),b=body.indexOf(last,a+1)
 assert(a>=0&&b>a,first)
 return body.slice(a,b)
}
new Function('assert','E',[
 part('world','const {sin','const images='),
 part('world','function cloudNoise','const clouds='),
 part('world','function grainFields','function streetFinish'),
 part('world','function tri(','function rect('),
 part('world','function line(','function group('),
 part('geometry','function randomStream','// Bark and foliage'),
 `let hardware=false,low=false,rain=false,endless=false,x=0,z=242,yaw=0
 const initial=seed
 function texture(p,paint){
  assert.equal(p,8)
  const n=1<<p,a=paint(null,n)
  assert.equal(a.length,4*n*n)
  for(const start of [0,n/2,n*n/2,n*n/2+n/2]){
   assert.equal(a[4*start+3],0)
   assert(a[4*(start+(n+1)*n/4)+3]>90)
  }
  new Uint8Array(E.memory.buffer,E.allocTex(1,p),a.length).set(a)
  E.mip(1)
  return 1
 }`,
 read('physics'),read('impacts'),read('rivalphysics'),read('rivalfx'),';('+exercise.toString()+')()'
].join('\n'))(assert,E)
function exercise(){
 const fx=RivalFX,dt=1/120
 const bot=(rival=1)=>({rival,modelId:'nine11',x:1,z:248,a:PI/2,v:4,lat:-2,spin:.6,spec:{len:2.22,width:.96,mass:1500},damage:0})
 const hit=(b,s,work)=>fx.impact(b,s,1.16,-1.8,work??.5*s*s*b.spec.mass)
 const run=(bots,seconds)=>{for(let i=0;i<round(seconds/dt);i++)fx.step({bots},dt)}
 const events=[]
 fx.audio=(b,type,strength)=>{
  assert(strength>0&&strength<=1)
  events.push(type)
 }
 // Ignore taps and already finished racers. A sustained contact must
 // only record its strongest impulse before the bodies separate again.
 const tap=bot(),done={...bot(),done:true}
 hit(done,60)
 for(const speed of [0,1,3,NaN,Infinity])hit(tap,speed)
 assert(!done.fx&&!tap.fx)
 const test=bot()
 hit(tap,7);run([tap],.025);hit(tap,10)
 hit(test,10)
 for(let i=0;i<15;i++){hit(tap,9);run([tap],dt)}
 assert(abs(tap.damage-test.damage)<1e-12)
 run([tap],.1);hit(tap,9)
 assert(tap.damage>test.damage&&!tap.retired)
 const knocked=bot(),smallWork=bot()
 hit(knocked,30);hit(smallWork,60,6500)
 run([knocked,smallWork],1)
 assert(knocked.retired&&!knocked.done&&knocked.fx.particles.some(q=>q.kind===0))
 assert(!knocked.fx.ignited&&!smallWork.fx.ignited)
 assert.equal(events.length,0)
 // Wet conditions shorten burning. A single severe impact can ignite
 // without producing a secondary burst. Scorched paint persists.
 const dry=bot(),wet=bot()
 hit(dry,36);run([dry],22)
 rain=true;hit(wet,36);run([wet],22);rain=false
 assert(wet.fx.end<dry.fx.end&&dry.fx.soot===1&&dry.fx.v<0)
 assert.equal(dry.fx.particles.length,0)
 assert.deepEqual(events,['ignite','ignite'])
 events.length=0
 const b=bot(),neighbor=bot(2),r={bots:[b,neighbor]},untouched={...b}
 hit(b,49)
 assert.equal(b.damage,1)
 assert(b.retired&&!b.done&&b.fx.flash>b.fx.ignition)
 run(r.bots,b.fx.flash+.07)
 assert(b.fx.ignited&&b.fx.burst)
 assert(b.fx.particles.some(q=>q.kind===2))
 for(const [key,value] of Object.entries(untouched))if(key!=='damage')assert.equal(b[key],value)
 assert.deepEqual(neighbor,bot(2))
 // Alpha stores ambient occlusion. Fire must preserve it while adding
 // only localized RGB spill, including when headlights are already on.
 const lamps=new Uint32Array(E.memory.buffer,E.beams(),384*384)
 lamps.fill(0xb0142030)
 fx.draw(r)
 assert(E.size()>0&&fx.vertices===0)
 assert(lamps.some(c=>(c&255)>48))
 assert(lamps.every(c=>c>>>24===0xb0&&(c&255)>=48))
 assert.equal(lamps[0],0xb0142030)
 E.rewind(2008999);fx.draw(r)
 assert.equal(E.size(),2008999)
 E.rewind(0)
 // The transparent pass uses a single depth-tested upload. Its alpha,
 // packed vertex format and write mask must be valid for subsequent cars.
 hardware=true
 fx.draw(r,sin(.31),cos(.31),sin(.1),cos(.1))
 const calls=[]
 fx.composite({
  uniform1i(k,v){calls.push(v)},
  depthMask(v){calls.push(v)},
  bufferData(k,data){
   assert.equal(data.length,fx.vertices*10)
   assert(data.every(Number.isFinite))
   for(let j=5;j<data.length;j+=10)assert(data[j]>0&&data[j]<=1)
  },
  drawArrays(k,start,n){assert.equal(n,fx.vertices);assert(n>0&&n%6===0)}
 },{mode:0})
 assert.deepEqual(calls,[8,false,true,0])
 low=true;x=220;fx.draw(r)
 assert.equal(fx.vertices,0)
 low=false;x=0;fx.draw(r)
 assert(fx.vertices>0)
 fx.draw({bots:[bot()]})
 assert.equal(fx.vertices,0)
 hit(b,58);run(r.bots,40)
 assert.deepEqual(events,['ignite','burst'])
 assert(!b.fx.heat&&!b.fx.particles.length)
 // Stress a far larger pile-up than any production grid.
 const grid=Array.from({length:23},(_,i)=>bot(i+1))
 let peak=0
 for(let i=0;i<360;i++){
  if(!(i%26))for(const car of grid)hit(car,52)
  fx.step({bots:grid},dt)
  for(const car of grid){
   peak=max(peak,car.fx.particles.length)
   for(const q of car.fx.particles)if(q.kind>=4)assert(q.y>=chipGround(q.x,q.z))
  }
  if(!(i%20)){fx.draw({bots:grid});assert(fx.vertices<=2160);E.rewind(0)}
 }
 assert(peak<=84)
 run(grid,28)
 assert(grid.every(car=>!car.fx.particles.length))
 // Couple the production contact and wheel solvers. Opposing cars have
 // twice their individual speed in closing velocity. Compare taps and
 // catastrophic collisions without directly injecting a damage event.
 function meet(speed){
  const pair=[1,-1].map(side=>RivalPhysics.init({
   ...bot(side+2),a:side>0?0:PI,v:speed,lat:0,spin:0,z:z-2.3*side,
   spec:{...models[8],width:.96,len:2.22}
  }))
  const race={bots:pair,c:{}}
  RaceContacts.capture(race)
  for(const car of pair)car.z+=cos(car.a)*speed*dt
  RaceContacts.step(race,dt)
  run(pair,2)
  return pair
 }
 assert(meet(12).every(car=>car.crush?.length&&!car.retired&&!car.fx.ignited))
 assert(meet(49).every(car=>car.retired&&car.fx.burst&&car.chassis.runningGear.cooling>.4))
 assert.equal(seed,initial)
 console.log('Rival impacts, ignition, cleanup, software rendering and GPU batching passed. Peak particles per car',peak)
}
