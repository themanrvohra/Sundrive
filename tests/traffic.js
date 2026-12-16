// Exercise the same traffic geometry and streaming code as a real Free Roam drive.
const fs=require('node:fs')
const setup=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',setup+';return ('+check.toString()+')()')(require,process).catch(error=>{
 console.error(String(error.stack).slice(0,1100))
 process.exitCode=1
})
async function check(){
 let loads=0
 global.fetch=async url=>{
  if(url==='vehicles/streets.bin')loads++
  return new Response(fs.readFileSync('dist/'+url))
 }
 const probe=code.replace('Dispatch.init()',`globalThis.npc={
  fleet,closeTraffic,streetMix,movers,parkedCars,rollTraffic,streetVehicle,bodyPalette,markTraffic,recoverTraffic,
  sample(b){
   E.rewind(dynamicStart)
   showTraffic(b,false,false)
   const underTest=E.carStorage(dynamicStart,E.size())
   return new Float32Array(E.memory.buffer,underTest,(E.size()-dynamicStart)*22).slice()
  },
  stream(u,v,time,refresh=false){
   x=Transit.U+u;z=Transit.Z+v;clock=time;traffic=true;walkers=false
   if(refresh)Lands.invalidate()
   E.rewind(dynamicStart)
   Lands.scene({car:0},null)
   return Lands.trafficAhead()
  },
  strike(b){
   clearDynamics();yaw=b.a
   const gap=bodyGeometry(models[vehicle]).length+b.spec.len-.23
   x=b.x-gap*sin(yaw);z=b.z-gap*cos(yaw)
   speed=44;contacts(1/120)
   return {speed,damage,patches:b.crush,stun:b.stun}
  },
  coast(){for(let i=0;i<600;i++)Lands.barriers(()=>{},1/120)},
  draw(i,range){
   E.rewind(dynamicStart)
   showTraffic({x:x+range,z:z+1,a:.2,modelSeed:0,color:1,donor:fleet[i],braking:true,rolls:[1,2,3,4]},false,false)
   return E.size()-dynamicStart
  }
 };Dispatch.init()`)
 await eval(probe)
 assert(lastTick,$('load').textContent)
 const {fleet,streetMix,draw,closeTraffic}=global.npc
 assert.equal(new Set(fleet.map(c=>c.id)).size,36)
 for(const i of streetMix.flat())assert(fleet[i])
 for(const b of [...global.npc.movers,...global.npc.parkedCars]){
  assert(b.donor.spec===b.spec&&b.spec.width>0&&b.spec.mass>0)
 }
 const {streetVehicle,bodyPalette,markTraffic,sample,stream,strike,coast}=global.npc
 const supercars=new Set(['huracan','f488','p1','chiron'])
 const used=new Set()
 const pool=[...global.npc.movers,...global.npc.parkedCars]
 for(let i=0;i+50<=pool.length;i+=50){
  assert.equal(pool.slice(i,i+50).filter(b=>supercars.has(b.donor.id)).length,1)
 }
 for(const [x,z] of [[0,0],[400,650],[600,650],[0,1350],[1777,3000],[16700,4500]]){
  for(let first=-500;first<500;first+=50){
   let count=0
   for(let serial=first;serial<first+50;serial++){
    const b={x,z,serial},donor=streetVehicle(b,false)
    if(supercars.has(donor.id)){count++;used.add(donor.id)}
    assert(bodyPalette.includes(b.bodyColor));assert.equal(typeof b.matte,'boolean')
    b.x+=1500
    assert.equal(streetVehicle(b,false),donor)
   }
   assert.equal(count,1,'one supercar in every fifty')
  }
 }
 assert.deepEqual(used,supercars)
 // Moving east, a driver nudged six metres ahead should restart at
 // the new location. Only the sideways error should be corrected.
 const commuter={...global.npc.movers.find(m=>m.axis===1&&m.straight&&m.dir===1&&Math.abs(m.x)<120&&Math.abs(m.z)<150),
  ox:6,oz:.4,oa:0,vx:2,vz:0,v:0,spin:0,stun:.01}
 const resumeX=commuter.x+commuter.ox
 global.npc.recoverTraffic(commuter,1/30)
 assert(Math.abs(commuter.x-resumeX)<.001&&Math.abs(commuter.ox)<.001)
 assert(0<commuter.oz&&commuter.oz<.4&&Math.abs(2-commuter.v)<.001)
 // Wrapping at a full turn must preserve the same physical contact patch
 // even for tall truck tires and very small city car wheels.
 for(const donor of fleet){
  const b={x:0,z:2*Math.PI*donor.radius,a:0,donor}
  global.npc.rollTraffic(b,0,0,0,1/30)
  assert(b.rolls.every(a=>Math.abs(Math.sin(a))<1e-6&&Math.cos(a)>.999))
 }
 const ranges=fleet.map((model,i)=>{
  assert(Number.isFinite(model.hub+model.wb+model.radius+model.len),model.id)
  const low=draw(i,90),mid=draw(i,3)
  assert(low>0&&mid>low,model.id+' '+low+' '+mid)
  return mid
 })
 await Promise.all([closeTraffic(),closeTraffic()])
 assert.equal(loads,1)
 const near=fleet.map((model,i)=>{
  assert(model.fine,model.id)
  const n=draw(i,3)
  assert(n>ranges[i]&&n<14000,model.id+' '+n+' '+ranges[i])
  return n
 })
 console.log(fleet.length+' garage models rendered at all three levels, peak '+Math.max(...near)+' triangles including wheels')
 // Inspect actual triangle buffers. A second hit must leave the first
 // visible and must not leak either patch into the next vehicle drawn.
 const m2=fleet.find(v=>v.id==='m2')
 const b={x:2.57,z:32,a:0,color:1,donor:m2}
 const original=sample(b)
 markTraffic(b,0,m2.len,0,-1,.98,1)
 const front=sample(b)
 markTraffic(b,0,-m2.len,0,1,.8,1)
 markTraffic(b,.05,-m2.len,0,1,.2,.2)
 assert.equal(b.crush.length,2)
 const both=sample(b)
 let hood=0,trunk=0
 for(let i=0;i<original.length;i+=22)for(let j=i+2;j<i+20;j+=6){
  assert(Number.isFinite(both[j]))
  if(original[j]>32){
   assert.equal(front[j],both[j])
   hood=Math.max(hood,original[j]-front[j])
  }else{
   assert.equal(front[j],original[j])
   trunk=Math.max(trunk,both[j]-front[j])
  }
 }
 assert(hood>.2&&trunk>.2)
 assert.deepEqual(sample({...b,crush:null}),original)
 console.log('Supercar mix, five paints, two simultaneous NPC dent zones and undamaged donor passed')
 // At five seconds into the cycle a northbound car is moving on the
 // fully streamed island. Strike the actual drawn car. Both the vehicle
 // and its displaced, dented shell must survive a scenery cache rebuild.
 const cars=stream(2563.22,37,5,true)
 const target=cars.find(c=>!c.park&&c.a===0&&c.v>10)
 assert(target,'missing moving Aurelia contact')
 const result=strike(target)
 assert(result.speed>0&&result.speed<44&&result.damage>0&&result.stun>0&&result.patches?.length===1)
 assert(target.vz>0&&target.crush[0][1]<0&&target.crush[0][3]>0)
 coast()
 assert(target.oz>1&&Math.abs(target.vz)<.01)
 const after=stream(2563.22,37,10,true).filter(c=>c.key===target.key)
 assert.equal(after.length,1)
 assert.equal(after[0],target)
 assert.equal(after[0].crush,result.patches)
 console.log('Streamed moving-vehicle impact, slide, stop and scenery reload passed')
}
