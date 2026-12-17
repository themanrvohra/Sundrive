// Run with node tests/tilt.js. Uses the production sensor controller, flight
// input mixer and airframe dynamics with a deterministic clock, no browser.
const fs=require('node:fs'),assert=require('node:assert/strict')
const text=name=>fs.readFileSync('src/'+name+'.js','utf8')
const dispatch=text('dispatch')
const controller=dispatch.slice(dispatch.indexOf(' function createAirTilt('),dispatch.indexOf(' const airTilt=createAirTilt()'))
const mixer=dispatch.slice(dispatch.indexOf(' function command(k)'),dispatch.indexOf(' let joystick=null'))
const {A,T}=new Function(text('transit')+text('aero')+';return {A:Aviation,T:Transit}')()
function rig(settings,id=0,from=0){
 let now=0,timer=0
 const timers=new Map(),elements={}
 const node=()=>({classList:{toggle(){}},setAttribute(k,v){this[k]=v}})
 const $=id=>elements[id]??(elements[id]=node())
 const win=new EventTarget(),rotation=new EventTarget()
 Object.assign(win,{isSecureContext:true,screen:{orientation:rotation},DeviceOrientationEvent:{}})
 const doc={hidden:false,body:node()},storage={getItem(){return settings},setItem(k,v){settings=v}}
 const plane=A.lineup(A.start(id,from))
 const control=new Function('window','document','$','performance','setTimeout','clearTimeout','localStorage','plane','A',
 `const {PI,abs,cos,sin,hypot,min,max,round}=Math,clamp=(x,l,h)=>max(l,min(x,h))
 let paused=false,inputs={},joystick=null,axes=[0,1,2],flightPointer=null,look=0,x,z,yaw,angle,callTimer=0,rain=false,climate=0,ac=null,atc=1
 // The tilt fixture flies only between the two airport reference points.
 const Aurelia={clearance(p){p.agl=p.alt}}
 function say(){}
 function complete(){}
 let commandSent
 const step=A.step
 A.step=(p,c,...rest)=>{commandSent=c;step(p,c,...rest)}
 `+controller+';const airTilt=createAirTilt();'+mixer+`
 return {tilt:airTilt,inputs,advance(){simulate(1/120);return commandSent},
         pointer(p){flightPointer=p},pad(p){joystick=p},pause(value){paused=value}}
 `)(win,doc,$,{now:()=>now},(f,d)=>{timers.set(++timer,{when:now+d,f});return timer},id=>timers.delete(id),storage,plane,{...A})
 const time=ms=>{
  now+=ms
  for(const [id,item] of timers)if(now>=item.when){timers.delete(id);item.f()}
 }
 const raw=(beta,gamma)=>win.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}))
 // Invert the screen projection analytically to generate a physical pose.
 // Fire actual orientation events into the handlers installed by the game.
 function pose(roll,pitch,gravity=0){
  const rad=Math.PI/180,r=roll*rad,p=pitch*rad,theta=(win.screen.orientation?.angle??win.orientation??0)*rad
  const x=-Math.sin(r),y=Math.cos(r)*Math.sin(p),z=Math.cos(r)*Math.cos(p)
  const i=x*Math.cos(theta)+y*Math.sin(theta),j=y*Math.cos(theta)-x*Math.sin(theta)
  if(gravity){
   const acceleration={x:1.4,y:-.9,z:.2}
   const accelerationIncludingGravity={x:i*gravity+1.4,y:j*gravity-.9,z:z*gravity+.2}
   return win.dispatchEvent(Object.assign(new Event('devicemotion'),{acceleration,accelerationIncludingGravity}))
  }
  const b=Math.atan2(j,Math.hypot(i,z)*(z<0?-1:1))
  const g=Math.atan2(-i/Math.cos(b),z/Math.cos(b))
  raw(b/rad,g/rad)
 }
 const hold=(roll,pitch,frames=60,rate=2,gravity=0)=>{
  let input
  for(let i=0;i<frames;i++){
   time(1000/120)
   if(i%rate===0)pose(roll,pitch,gravity)
   input=control.advance()
  }
  return input
 }
 return {...control,win,rotation,plane,doc,$,time,pose,raw,hold,get settings(){return settings}}
}
const inactive=t=>assert.equal(t.$('tiltToggle')['aria-pressed'],'false')
function neutral(t){assert.deepEqual(t.tilt.stick,{roll:0,pitch:0})}
async function permissions(){
 for(const reason of ['no api','insecure','denied','throw','blocked','timeout','cancel','no signal','unstable']){
  const t=rig()
  let resolve,called=0
  if(reason==='no api')delete t.win.DeviceOrientationEvent
  else if(reason==='insecure')t.win.isSecureContext=false
  else t.win.DeviceOrientationEvent.requestPermission=()=>{
   called++
   if(reason==='denied')return 'denied'
   if(reason==='throw')throw Error('not allowed')
   if(reason==='blocked')return Promise.reject(Error())
   if(reason==='timeout'||reason==='cancel')return new Promise(r=>resolve=r)
   return 'granted'
  }
  t.pose(30,50);t.advance();neutral(t)
  const result=t.tilt.toggle()
  assert.equal(called,['insecure','no api'].includes(reason)?0:1)
  if(resolve){
   if(reason==='cancel')await t.tilt.toggle()
   else t.time(21000)
   resolve('granted')
  }
  await result
  if(reason==='no signal'||reason==='unstable'){
   for(let j=0;j<40;j++){
    t.time(100)
    if(reason==='unstable')t.pose(j%2?20:-20,40)
    else{t.raw(NaN,0);t.raw(0,null);t.raw(undefined,5);t.raw(200,90)}
    t.advance()
   }
  }
  t.hold(23,20);inactive(t);neutral(t)
  assert(t.tilt.message.length,reason)
  t.inputs.right=true
  assert.equal(t.advance().roll,1)
 }
 // A late grant after a new session is deliberately ignored.
 const t=rig()
 let permit
 t.win.DeviceOrientationEvent.requestPermission=()=>new Promise(done=>permit=done)
 const pending=t.tilt.toggle()
 t.tilt.stop();permit('granted');await pending
 t.hold(0,30);inactive(t);neutral(t)
 // iOS can pause the app for its native permission sheet.
 const resumed=t.tilt.toggle()
 t.pause(true);t.tilt.suspend();permit('granted');await resumed
 t.hold(35,0);neutral(t)
 t.pause(false);t.hold(5,37);neutral(t);assert(t.tilt.active)
}
async function orientations(){
 for(const angle of [0,90,180,270,-90]){
  const t=rig()
  if(angle===-90){t.win.orientation=-90;delete t.win.screen.orientation}
  else t.rotation.angle=angle
  await t.tilt.toggle()
  t.hold(4,38);neutral(t);assert(t.tilt.active)
  t.hold(3,39);neutral(t)
  // Right edge down and top edge pulled toward the player.
  const out=t.hold(24,55)
  assert(out.roll>.68&&out.pitch>.82,JSON.stringify({angle,out}))
  const back=t.hold(-15,25)
  assert(back.roll<-.55&&back.pitch<-.47,JSON.stringify({angle,back}))
  t.tilt.center();neutral(t)
  t.hold(-15,25);neutral(t)
  t.tilt.stop()
 }
 for(const posture of [0,40,85,-175]){
  const t=rig()
  await t.tilt.toggle()
  t.hold(0,posture);neutral(t)
  const pitch=t.hold(0,posture+14)
  assert(pitch.pitch>.62&&Math.abs(pitch.roll)<.001,posture)
 }
 // A screen change blocks the previous command immediately, even when
 // switching between the two landscape orientations without resizing.
 const t=rig()
 await t.tilt.toggle()
 for(const angle of [90,270,0]){
  t.hold(0,20);t.hold(20,20)
  assert(t.tilt.stick.roll>.52)
  t.rotation.angle=angle;t.rotation.dispatchEvent(new Event('change'));neutral(t)
  t.hold(-14,30,10);neutral(t)
  t.hold(3,42,65);assert(t.tilt.active);neutral(t)
 }
}
async function smoothing(){
 const stationary=rig()
 await stationary.tilt.toggle()
 stationary.pose(0,40)
 stationary.time(190);stationary.advance()
 assert(stationary.tilt.active)
 for(let i=0;i<240;i++){
  stationary.time(1000/120)
  stationary.pose(1.4*Math.sin(i),40+1.4*Math.cos(i))
  stationary.advance()
  neutral(stationary)
 }
 const curves=[]
 for(const every of [1,2,4,6,12]){
  const t=rig();await t.tilt.toggle()
  t.hold(0,20,120,every);assert(t.tilt.active)
  let prev=0
  const curve=[]
  for(let i=0;i<60;i++){
   if(i%every===0)t.pose(30,20)
   t.time(1000/120)
   const current=t.advance().roll
   assert(current>=prev&&current-prev<.11)
   prev=current;curve.push(current)
  }
  assert(curve[0]<.12&&curve[8]>.6&&curve[8]<.7&&curve[40]>.98)
  curves.push(curve)
  for(let i=0;i<120;i++){t.time(1000/120);t.advance()}
  assert(t.tilt.stick.roll<.002)
  t.time(2500);t.advance();inactive(t);neutral(t)
 }
 for(const curve of curves)assert.deepEqual(curve,curves[0])
}
async function motion(){
 for(const angle of [0,90,180,270])for(const g of [-9.81,9.81]){
  const t=rig()
  t.rotation.angle=angle
  delete t.win.DeviceOrientationEvent
  t.win.DeviceMotionEvent={requestPermission:()=>Promise.resolve('granted')}
  await t.tilt.toggle()
  t.hold(0,30,90,2,g);neutral(t);assert(t.tilt.active)
  const command=t.hold(-21,48,90,2,g)
  assert(command.roll<-.75&&command.pitch>.92)
  t.hold(30,0,150,2,25) // strong linear shock with an invalid norm
  assert(Math.abs(t.tilt.stick.roll)<.001)
  t.hold(5,20,90,2,g);neutral(t)
 }
 const t=rig()
 t.win.DeviceMotionEvent={}
 await t.tilt.toggle()
 t.hold(0,30);t.hold(15,45)
 const {roll,pitch}=t.tilt.stick
 // A steady hand can stop orientation updates in a browser. A healthy
 // gravity stream must preserve that exact command for longer than timeout.
 const steady=t.hold(15,45,480,2,-9.81)
 assert(t.tilt.active)
 assert(Math.abs(roll-steady.roll)<.01&&Math.abs(pitch-steady.pitch)<.01)
}
async function priority(){
 const t=rig()
 await t.tilt.toggle()
 t.hold(0,25);t.hold(19,38)
 t.inputs.left=true
 let command=t.advance()
 assert(command.roll===-1&&command.pitch>.45)
 t.inputs.right=true
 assert.equal(t.advance().roll,0)
 t.inputs.left=t.inputs.right=false
 t.pad({axes:[-.72,-.44,0]})
 command=t.advance();assert.equal(command.roll,-.72);assert.equal(command.pitch,-.44)
 t.pad(null);t.pointer({a:0,b:-.8})
 command=t.advance();assert.equal(command.roll,0);assert.equal(command.pitch,-.8)
 t.pointer({power:true})
 assert(t.advance().roll>.6);t.pointer(null)
 t.plane.camera=7;t.plane.showcase=true
 assert.equal(t.advance().roll,0)
 t.plane.showcase=false;t.plane.camera=1
 t.plane.ap=true
 t.hold(24,46);neutral(t);assert.equal(t.plane.ap,true)
 t.plane.ap=false;t.hold(24,46);neutral(t)
 t.hold(0,25);assert(t.tilt.stick.roll<-.75)
 t.doc.hidden=true;t.advance();neutral(t)
 t.hold(13,32);neutral(t)
 t.doc.hidden=false;t.hold(13,32);neutral(t);assert(t.tilt.active)
 t.tilt.suspend();t.pause(true);t.pose(10,33);neutral(t)
 t.pause(false);t.hold(2,32);neutral(t)
 t.tilt.setup()
 t.$('tiltGain').value='150';t.$('tiltGain').oninput();t.$('tiltGain').onchange()
 t.$('tiltInvert').onclick()
 assert.deepEqual(JSON.parse(t.settings),{sensitivity:150,invert:true})
 const saved=rig(t.settings);await saved.tilt.toggle()
 saved.hold(0,30);const changed=saved.hold(17,44)
 assert(changed.roll>.99&&changed.pitch<-.99)
}
async function airborne(){
 // Compare real changes in aircraft attitude against level flight.
 const results=[]
 for(const sign of [-1,0,1]){
  const t=rig()
  await t.tilt.toggle()
  t.hold(0,35)
  Object.assign(t.plane,{ground:false,airborne:true,brake:false,y:T.H+500,alt:500,gear:false,flaps:0,vx:A.types[0].cruise})
  t.hold(18*sign,35+12*sign,145)
  assert(!t.plane.failed)
  results.push(t.plane)
 }
 const [left,level,right]=results
 assert(left.roll<-.25&&right.roll>.25&&Math.abs(level.roll)<.001)
 assert(left.pitch<level.pitch-.075&&right.pitch>level.pitch+.075)
 console.log('Attitude after 1.2s [bank, pitch] in degrees',results.map(t=>[t.roll,t.pitch].map(v=>Math.round(v*1800/Math.PI)/10)))
}
async function departures(){
 // Use the same runway entry as Free Flight. Raise the nose using tilt,
 // then keep leaning hard throughout an AP transfer in both directions.
 for(const m of A.types)for(const from of [0,1]){
  const t=rig(undefined,m.id,from),p=t.plane
  t.rotation.angle=from?270:90
  p.showcase=true;p.camera=7;p.onRunway=true
  await t.tilt.toggle()
  t.hold(0,30);assert(t.tilt.active)
  t.inputs.thrust=true;p.brake=false
  while(!p.airborne&&!p.failed&&p.elapsed<70)t.hold(0,p.ias>=p.vr*.9?46:30,6)
  assert(p.airborne&&!p.failed&&p.camera===1,m.name+' '+p.phase+' '+p.failed)
  t.inputs.thrust=false;p.ap=true
  while(!p.failed&&!p.secured&&p.elapsed<600)t.hold(-30,12,60,6)
  neutral(t)
  assert(p.secured&&p.landed===1-from&&!p.failed,m.name+' '+p.failed)
 }
 console.log('Manual tilt departures followed by assisted landings',2*A.types.length)
}
;(async()=>{
 for(const test of [permissions,orientations,motion,smoothing,priority,airborne,departures]){await test();console.log('Tilt '+test.name+' passed')}
})().catch(e=>{console.error(e);process.exitCode=1})
