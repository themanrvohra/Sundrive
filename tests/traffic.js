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
  fleet,closeTraffic,streetMix,movers,parkedCars,rollTraffic,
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
}
