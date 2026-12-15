// Check the actual transferable tile format against the bundled engine.
const fs=require('node:fs'),assert=require('node:assert/strict'),{Worker}=require('node:worker_threads')
const {distantBlocks,Transit:T}=new Function(fs.readFileSync('src/transit.js')+'\n'+fs.readFileSync('src/horizon.js')+'\nreturn {distantBlocks,Transit}')()
const o={U:T.U,Z:T.Z,H:T.H,glass:[1,2,3,4,5,6,7,8,9],facades:[10,11,12,13],paving:17,lawn:21}
async function terrain(){
 const result=distantBlocks(o)
 let populated=0
 for(let n=0;n<920;n++){
  const a=result.index[n],b=result.index[n+1]
  const offset=n%40-20,u=Math.floor(n/40)
  if(u>=15&&offset<=-16){assert.equal(a,b);continue}
  assert(b>a);populated++
  const x=T.U+2480+u*160,z=T.Z+80+160*offset
  for(let k=a;k<b;k++){
   for(let i=0;i<3;i++){
    const start=k*22+6*i
    assert(Math.abs(result.data[start]-x)<72&&Math.abs(result.data[start+2]-z)<72)
    assert(result.data[start+1]>T.H-.1)
   }
  }
 }
 assert.equal(populated,880)
 const packet=await new Promise((resolve,reject)=>{
  const w=new Worker("const {parentPort:p}=require('node:worker_threads');p.once('message',d=>{const r=("+distantBlocks.toString()+")(d);p.postMessage(r,[r.index.buffer,r.data.buffer])})",{eval:true})
  w.on('error',reject).once('message',resolve);w.postMessage(o)
 })
 assert.deepEqual(packet,result)
 const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync('vendor/engine.wasm'))
 const count=packet.data.length/22
 const ptr=e.appendDistrict(count)
 assert(ptr>0)
 new Float32Array(e.memory.buffer,ptr,packet.data.length).set(packet.data)
 assert.equal(e.size(),count);assert.equal(e.appendDistrict(-1),0);assert.equal(e.appendDistrict(2010000),0)
 e.indexStream(0,count,T.U,T.Z,1,1,0)
 e.streamRanges(T.U,T.Z,1,0,1,0)
 assert(e.rangeCount()>0)
 console.log(populated,'blocks,',count,'triangles. Worker matches fallback and WASM geometry.')
}
terrain().catch(e=>{console.error(e);process.exitCode=1})
