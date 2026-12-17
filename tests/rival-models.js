// Run after build.sh with the same Node dependencies as tests/mobile.js.
// Uses the shipped garage decoder, indexed buffers, software and GL submissions.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{
 console.error(e.stack.slice(0,1350));process.exitCode=1
})
async function check(){
 const {gunzipSync}=require('node:zlib')
 const read=url=>fs.readFileSync('dist/'+url.split('?')[0])
 global.fetch=async url=>new Response(read(url))
 const src=code.replace('return {assign,draw,release,submit,match}',
  'return {assign,draw,release,submit,match,poolIDs,bake}').replace('Dispatch.init()',`globalThis.gridTest={E,R:RivalModels,collection,decodeEdition,
  choose(id,level=0,upgrade=false){
   const c=collection.find(d=>d.id===id)
   vehicle=c.base
   const v=models[vehicle]={...models[vehicle],...c.spec,name:c.name}
   if(upgrade){v.power*=1.18;v.mu*=1.08}
   engineTune=level
  },
  state:()=>[edition,editionCabin,buildID,vehicle,alloy,upholstery,paint,ceramicPaint,
   carRanges[vehicle],collection.map(c=>c.parts),E.size()],
  playerCabin:()=>{editionCabin=true;alloy=2;ceramicPaint=0xbe22ac}
 };Dispatch.init()`)
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 await eval(src)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const {E,R,state,choose,playerCabin,collection,decodeEdition}=gridTest
 const grid=n=>({bots:Array.from({length:n},(_,i)=>({
  x:19000,z:1000+40*i,a:0,color:i%8,rivalPaint:0xffb21a,rolls:[.1,.2,.3,.4]
 }))})
 const normal=fetch
 // Never alias traffic, the selected vehicle, or the trimmed cabin mesh
 // when a request fails or a previous session resolves after cancellation.
 choose('nine11');playerCabin()
 const before=state(),first=R.match().ids[0]
 const donor=id=>collection.find(c=>c.id===id)
 let resume
 global.fetch=url=>String(url).startsWith('vehicles/'+first+'.')?
  new Promise(resolve=>resume=()=>resolve(new Response(read(url)))):normal(url)
 const stale=grid(1),waiting=R.assign(stale)
 assert(stale.modelLoading&&stale.bots[0].spec.mass===donor(first).spec.mass)
 R.release(stale);resume()
 assert.equal(await waiting,false);assert.equal(stale.bots[0].mesh,null)
 global.fetch=async url=>String(url).startsWith('vehicles/'+first+'.')?new Response('',{status:404}):normal(url)
 const failed=grid(1)
 assert.equal(await R.assign(failed),false)
 assert(failed.modelError&&!failed.modelLoading&&!failed.bots[0].mesh)
 global.fetch=normal
 const r=grid(23),ready=R.assign(r)
 assert(r.bots.every(b=>b.modelId&&b.spec.width&&b.spec.len&&b.spec.mass))
 assert(await ready,r.modelError)
 assert.deepEqual(state(),before)
 const meshes=[...new Set(r.bots.map(b=>b.mesh))]
 assert.equal(meshes.length,4)
 function verify(m,exposedBrakes=false){
  // Count the original faces independently of decodeEdition and compare
  // them with the baked shell, split glazing and additional wheel rig.
  const raw=gunzipSync(read('vehicles/'+m.id+'.bin'))
  let faces=0,glass=0
  for(let i=0;i<raw.length;){
   const mat=raw.readUInt32LE(i),n=raw.readUInt16LE(i+8),t=raw.readUInt16LE(i+10)
   faces+=t;if(mat&8192)glass+=t
   i+=12+6*(n+t)+(mat&4096?3*n:0)
  }
  assert.equal(m.bodyFaces,faces);assert.equal(m.glassFaces,glass)
  assert(m.faces>faces+8500&&m.vertices>12000&&m.faces<=64000&&m.vertices<65536,m.id)
  const index=new Uint16Array(E.memory.buffer,m.ibo,m.faces*3)
  const vertices=new Float32Array(E.memory.buffer,m.vbo,m.vertices*8)
  const wheels=new Set()
  let caliper=false
  for(let i=0;i<index.length;i+=3){
   const p=index[i]*8,mat=vertices[p+7]
   assert(index[i]<m.vertices&&index[i+1]<m.vertices&&index[i+2]<m.vertices)
   assert.equal(!!(mat&8192),i>=3*(m.faces-m.glassFaces))
   if(mat&4194304){
    wheels.add((vertices[p]>0?1:0)+(vertices[p+2]>0?2:0))
    caliper||=!!(mat&1048576)
   }
  }
  assert.equal(wheels.size,4)
  if(exposedBrakes)assert(caliper,m.id)
  assert(glass>0,m.id)
 }
 for(const m of meshes){
  verify(m,true)
  console.log(m.id,m.bodyFaces,'garage faces,',m.faces,'total,',m.vertices,'indexed vertices')
 }
 // A 900 m entrant and a 6 m entrant submit the same triangles. No new
 // vertex upload on the second frame even after physical damage.
 const uploads=[],calls=[],deleted=[]
 let pose
 const gl={createVertexArray:()=>({}),createBuffer:()=>({}),bindBuffer(){},bindVertexArray(){},
  enableVertexAttribArray(){},vertexAttribPointer(){},uniform1i(_,m){assert.equal(m,7)},
  bufferData(_,bytes){uploads.push(bytes.byteLength)},uniform4fv(_,u){pose=u.slice()},
  drawElements(_,n,type,offset){calls.push({pose,n,offset})},
  deleteVertexArray(v){deleted.push(v)},deleteBuffer(v){deleted.push(v)}
 }
 function submit(){
  R.draw(r)
  for(const glass of [false,true])assert(R.submit(gl,{},glass,19000,1.2,994,0,1,0,1))
 }
 submit()
 assert.equal(uploads.length,8);assert.equal(calls.length,46)
 for(let i=0;i<23;i++){
  const {mesh}=r.bots[i]
  assert.equal(calls[i].n+calls[i+23].n,mesh.faces*3)
  assert.equal(calls[i+23].offset,2*calls[i].n)
 }
 const b=r.bots[0]
 calls.length=0
 b.turn=.4;b.roll=-.035;b.dive=.05;b.heave=.02
 b.crush=[[.65,-2.05,0,1,.94,.22]];b.fx={soot:.67};b.retired=true
 submit()
 const u=calls[0].pose
 assert(Math.abs(u[7]-Math.sin(.4))<1e-6&&Math.abs(u[16]-Math.sin(.1))<1e-6)
 assert(Math.abs(u[12]+.035)<1e-6&&Math.abs(u[13]-.05)<1e-6&&Math.abs(u[14]-.02)<1e-6)
 assert(u[29]<0&&u[31]>.66&&u[36]>.93)
 assert.equal(calls[4].pose[36],0,'another instance was dented')
 assert.equal(uploads.length,8)
 // Render away from scenery at the airborne camera origin. Compare actual
 // CPU shaded pixels before and after an impact on the same physical rig.
 for(const bot of r.bots)bot.done=bot!==b
 const frame=()=>{
  R.draw(r)
  const ptr=E.render(300,180,250,19000,u[1]+1.3,994,0,1,.08,.9968,
   19000,1000,0,1,0,0,0,E.size(),1,0,E.size())
  return new Uint32Array(E.memory.buffer,ptr,300*180).slice()
 }
 const damaged=frame()
 b.retired=false;b.fx=null;b.crush=null
 const clean=frame()
 assert(damaged.filter((v,i)=>v!==clean[i]).length>750,'damage was invisible')
 R.release(r)
 assert.equal(deleted.length,12)
 assert(!R.submit(gl,{},false))
 assert.deepEqual(state(),before)
 const next=grid(1)
 assert(await R.assign(next))
 assert.equal(next.bots[0].mesh,meshes[0])
 R.release(next)
 // A different class must replace cached slots, including after returning to
 // the first model. Stock and upgraded cars should not be matched by name alone.
 const samples=['beetle','mazda6','mustang','a45','nine11','roadster']
 const labels=new Set()
 let previous=0
 for(const id of samples){
  choose(id)
  const p=donor(id).performance,q=grid(5)
  assert(await R.assign(q),q.modelError)
  const result=q.match
  assert(Math.abs(result.seconds-p.seconds)<1e-6&&Math.abs(result.mph-p.mph)<1e-6)
  labels.add(result.label)
  const mean=q.bots.reduce((sum,b)=>sum+b.spec.limit,0)/q.bots.length
  assert(mean>previous,id+' matched a slower class')
  previous=mean
  for(const b of q.bots){
   assert.equal(b.mesh.id,b.modelId);assert(result.ids.includes(b.modelId))
   assert.equal(b.spec.mass,donor(b.modelId).spec.mass)
   assert.equal(b.spec.power,donor(b.modelId).spec.power)
   assert(Math.abs(b.spec.limit/(p.mph*.44704)-1)<.26)
  }
  console.log(id,result.label,result.ids.join(','))
  R.release(q)
 }
 assert.equal(labels.size,6)
 choose('micra')
 assert.equal(R.match().label,'Road')
 // The last streamed neighborhood can still be resident while a new
 // grid is loading. Its data must remain intact, even near the scene cap.
 const savedSize=E.size(),end=2010000-500,begin=end-1000
 E.rewind(end)
 const live=new Uint8Array(E.memory.buffer,E.carStorage(begin,end),88*(end-begin))
 live.fill(0xc5)
 const dense=grid(1)
 assert(await R.assign(dense),dense.modelError)
 assert.equal(E.size(),end)
 assert(live.every(byte=>byte===0xc5))
 E.rewind(savedSize);R.release(dense)
 choose('a45')
 const standard=R.match()
 choose('a45',2,true)
 const tuned=R.match()
 assert(tuned.seconds<standard.seconds)
 assert.notDeepEqual(tuned.ids,standard.ids)
 const cart=R.match({mu:.86,mass:502,drive:2400,power:10500,limit:13,drag:.25,awd:0},0)
 assert(cart.seconds===null&&cart.ceiling<=13.6&&cart.ids.length>0)
 for(const c of collection.filter(c=>c.performance)){
  for(let level=0;level<=2;level++){
   const result=R.match({...c.spec,name:c.name},level)
   assert(result.ids.length>=1&&result.ids.length<=4,c.id)
   assert.equal(new Set(result.ids).size,result.ids.length)
   assert(Number.isFinite(result.mph)&&(!c.performance.seconds||Number.isFinite(result.seconds)),c.id)
  }
 }
 if(process.argv.includes('--all')){
  let maxV=0,maxF=0
  for(const id of R.poolIDs){
   const car={...donor(id),parts:null}
   for(const k of ['mass','drive','power','limit','len','width','radius','hub','mu','height','front','drag','wb']){
    assert(car.spec[k]>0,id+' missing '+k)
   }
   await decodeEdition(car,new AbortController().signal)
   const m=R.bake(car,0)
   verify(m)
   maxV=Math.max(maxV,m.vertices);maxF=Math.max(maxF,m.faces)
  }
  console.log(R.poolIDs.length,'donors checked, maximum',maxV,'vertices and',maxF,'faces')
 }
 console.log('Full racing meshes, geometry, glass, lamps, pose independence, cancellation and cleanup passed')
}
