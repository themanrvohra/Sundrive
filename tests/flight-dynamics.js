// Deterministic manual-control checks for the production flight model.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {A,T}=new Function(['transit','aero'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+';return {A:Aviation,T:Transit}')()
const dt=1/120,rad=Math.PI/180
function airborne(id,speed,extra={}){
 const p=A.start(id,0)
 Object.assign(p,{ground:false,airborne:true,y:T.H+550,alt:550,vx:speed,
  brake:false,gear:false,gearDown:0,flaps:0,flapTravel:0,throttle:.5,spool:.5,mode:2},extra)
 return p
}
function fly(p,input,t,weather=0){
 for(let i=0;i<Math.round(t/dt);i++){
  A.step(p,input,dt,weather)
  assert(!p.failed,p.failed)
  assert([p.vx,p.vy,p.vz,p.aoa,p.loadFactor,p.slipAngle,p.pitch,p.roll,p.yaw].every(Number.isFinite))
 }
 return p
}
const rates=A.types.map(m=>{
 const p=fly(airborne(m.id,m.cruise*.86),{roll:1},.55)
 assert(p.roll>0&&p.vz<0&&p.yaw>Math.PI/2,m.name+' must turn right with bank')
 return p.p/rad
})
assert(rates[3]>rates[0]*1.8&&rates[0]>rates[5]*2&&rates[5]>rates[6])
console.log('Roll rates after 0.55 s in degrees/s',rates.map(Math.round))
// An unpowered airframe cannot gain energy from its own lift, even with
// simultaneous bank, sideslip and a climb. Drag dissipates energy.
const glide=airborne(4,128,{engine:false,spool:0,roll:.42,vy:4,vz:12,pitch:.1})
const energy=p=>(p.vx**2+p.vy**2+p.vz**2)/2+9.80665*p.y
for(let i=0;i<400;i++){
 const initial=energy(glide)
 fly(glide,{},dt)
 assert(energy(glide)<initial)
}
const slip=airborne(0,49,{roll:.42,pitch:.14})
fly(slip,{},dt)
assert(slip.slipAngle>0&&slip.aoa>0)
const wing=airborne(0,42,{pitch:.39})
fly(wing,{pitch:1},.16)
assert(wing.stall&&wing.separation>.15)
const detached=wing.separation
fly(wing,{pitch:-1},.1)
assert(wing.separation>0,'Reattachment is progressive')
fly(wing,{pitch:-.45},1.4)
assert(!wing.stall&&wing.separation<detached*.10)
const slow=fly(airborne(0,16),{},dt)
assert(slow.slow&&!slow.stall)
const loaded=fly(airborne(2,110,{payload:1200}),{},dt)
assert(loaded.stallSpeed>fly(airborne(2,110),{},dt).stallSpeed)
const dry=fly(airborne(1,85),{},1)
const cross=fly(airborne(1,85),{},1,.8)
assert(cross.vz>dry.vz&&cross.z>dry.z)
console.log('Glide energy, sideslip, stall recovery, payload and crosswind passed')
const rollout=(weather,spoilers)=>{
 const p=A.lineup(A.start(4,0))
 Object.assign(p,{airborne:true,landed:0,brake:true,engine:false,spool:0,spoilers,
  vx:70,flaps:2,flapTravel:2,gearDown:1})
 for(let i=0;i<6000&&!p.secured;i++)fly(p,{},dt,weather)
 assert(p.secured)
 return p.distance
}
const stop=rollout(0,true),wet=rollout(1,true),clean=rollout(0,false)
assert(wet>stop*1.12&&clean>stop)
const touchdown=vy=>fly(airborne(0,28,{x:T.U,y:T.H+.002,gear:true,gearDown:1,vy}),{},dt)
const soft=touchdown(-1),firm=touchdown(-5)
assert(soft.ground&&!soft.bounces&&firm.bounces===1&&firm.vy>0)
fly(firm,{},.095)
assert(firm.gearLoad>soft.gearLoad)
fly(firm,{},1)
assert(firm.ground&&firm.impact>4.9&&firm.gearLoad<.25)
console.log('A318 stops in metres', {dry:Math.round(stop),wet:Math.round(wet),noSpoilers:Math.round(clean)},'and shock strut response passed')
