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
  fleet,closeTraffic,streetMix,movers,parkedCars,rollTraffic,streetVehicle,bodyPalette,markTraffic,recoverTraffic,plate,
  transition(streamed){
   const car=fleet[0],settings=[low,ultra,superUltra]
   low=ultra=superUltra=false
   let b={a:0,donor:car,z}
   const levels=[65,54,57,63,54,26,28,31,65].map(distance=>{
    if(streamed)b={a:0,donor:car,z,key:'traffic-test'}
    b.x=x+distance*car.size
    E.rewind(dynamicStart)
    showTraffic(b,false,false)
    return streamed?islandDetail.get(b.key):b.streetLevel
   })
   ;[low,ultra,superUltra]=settings
   return levels
  },
  limited(room){
   const b={a:0,donor:fleet[0],x:x+3,z}
   E.rewind(1765000-room)
   showTraffic(b,false,false)
   const used=E.size()-(1765000-room)
   E.rewind(dynamicStart)
   return used
  },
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
 // Validate the actual bytes consumed by motorBody, including the streamed
 // package. Preserve a pair of brake lamps, headlights and turn signals
 // even on a distant silhouette.
 function inspect(model,packet){
  const view=new DataView(packet.buffer,packet.byteOffset,packet.length)
  const vertices=view.getUint16(0,true),faces=view.getUint16(2,true)
  const first=4+vertices*9,materials=first+faces*6
  assert(vertices>0&&vertices<=10000&&packet.length<=160000)
  assert.equal(materials+faces,packet.length)
  const lo=[8,8,8],hi=[-8,-8,-8],lights=new Set(),counts=Array(21).fill(0)
  const position=(index,k)=>view.getInt16(4+6*index+2*k,true)/4000
  for(let j=0;j<vertices;j++)for(let k=0;k<3;k++){
   const v=position(j,k)
   lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)
  }
  for(let i=0;i<faces;i++){
   const m=packet[materials+i]
   counts[m]++
   let u=0,v=0
   for(let k=0;k<3;k++){
    const j=view.getUint16(first+6*i+2*k,true)
    assert(j<vertices)
    const offset=4+6*vertices+3*j
    if(m<6){
     const length=Math.hypot(view.getInt8(offset),view.getInt8(offset+1),view.getInt8(offset+2))
     assert(length>124&&length<128,model.id+' invalid normal')
    }
    if(m===6)assert(packet[offset]<=126&&packet[offset+1]<=126&&packet[offset+2]===0)
    if(m>10){u+=position(j,0);v+=position(j,2)}
   }
   if([11,12,13,15,16].includes(m))lights.add([m,Math.sign(u),Math.sign(v)].join(','))
  }
  assert(counts[0]>100&&counts[1]>10&&counts[2]>40,model.id+' paint, glass, trim')
  for(const side of [-1,1])for(const [m,end] of [[11,-1],[12,-1],[13,-1],[13,1],[15,1],[16,1]]){
   assert(lights.has([m,side,end].join(',')),model.id+' missing lamp '+m)
  }
  return {size:hi.map((n,i)=>n-lo[i]),plates:counts[6]}
 }
 for(const model of fleet){
  const fine=inspect(model,model.fine)
  for(const packet of model.ranges){
   const shell=inspect(model,packet)
   assert.equal(!!shell.plates,!!fine.plates)
   for(let k=0;k<3;k++)assert(Math.abs(shell.size[k]-fine.size[k])<.12,model.id+' unstable body extent '+k)
  }
 }
 for(const streamed of [false,true]){
  assert.deepEqual(global.npc.transition(streamed),[2,1,1,2,1,0,0,1,2])
 }
 assert.equal(global.npc.limited(300),0)
 const fallback=global.npc.limited(1900)
 assert(fallback>1000&&fallback<=1900)
 console.log('108 traffic shells, lights on both sides, LOD transitions and triangle budget passed')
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
 const flags=new Uint32Array(original.buffer)
 let hood=0,trunk=0,plateBend=0
 for(let i=0;i<original.length;i+=22)for(let j=i+2;j<i+20;j+=6){
  assert(Number.isFinite(both[j]))
  if(original[j]>32){
   assert.equal(front[j],both[j])
   hood=Math.max(hood,original[j]-front[j])
  }else{
   assert.equal(front[j],original[j])
   trunk=Math.max(trunk,both[j]-front[j])
  }
  if(flags[i+21]===(65536|global.npc.plate)){
   assert.equal(both[j+1],original[j+1])
   assert.equal(both[j+2],original[j+2])
   plateBend=Math.max(plateBend,both[j]-front[j])
  }
 }
 assert(hood>.2&&trunk>.2&&plateBend>.15)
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
