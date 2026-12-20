// Optional structural check of the WebGL submission path. This recorder checks
// sizes, stage order and resources. Pixel output is tested in surfaces.py.
const fs=require('fs'),assert=require('assert')
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const src=fs.readFileSync('tests/scenarios.js','utf8')
const test=src.slice(0,src.lastIndexOf("// Run scenarios"))
const buffers={},attributes=[],textures={},samplers={},vars={}
let stride=40,active=0,fb=null,stats={},surface={}
function record(n,instances=1){
 assert(attributes[0].length>=n*stride)
 if(instances>1)assert(attributes[4].length>=instances*20)
 // It is illegal to sample from an attached texture, even in a branch
 // that does not execute in this pass.
 if(fb?.attached)for(let unit of Object.values(samplers))
  assert.notStrictEqual(textures[unit],fb.attached,'texture feedback at '+unit)
 let stage=vars.lightPass?'shadow':vars.capturing?'reflection':'view'
 stats[stage]=(stats[stage]||0)+n*instances/3
}
const upgrade=process.argv.includes('--upgrade'),slow=upgrade||process.argv.includes('--slow-link')
let checks=0,quickUsed=false,promoted=false,depth=0,uploadedTiles=0,profiles,atlasSide
let programs=0,resolves=0
const gl=new Proxy({
 createProgram:()=>++programs,blitFramebuffer:()=>resolves++,
 useProgram:p=>{
  if(slow&&p===1)quickUsed=true
  if(upgrade&&p===2){assert(quickUsed,'full shader activated before the delayed link');promoted=true}
  else assert(p===1||p===programs)
 },
 TEXTURE0:0,NO_ERROR:0,FRAMEBUFFER_COMPLETE:100,
 getParameter:()=>16384,getExtension:k=>slow&&k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:91}:null,getError:()=>0,
 checkFramebufferStatus:()=>100,getProgramParameter:(p,k)=>{if(k===91)return p!==2||upgrade&&++checks>=24;assert(p===1||p===programs||upgrade&&p===2);return true},getShaderParameter:()=>true,
 texStorage3D:(target,levels,format,x,y,z)=>{if(active===0){depth=z;atlasSide=x}},
 texSubImage3D:(target,level,x,y,layer,w,h,d,format,type,data)=>{
  if(active!==0)return
  assert(layer<depth)
  if(layer===0){assert.equal(h,1);profiles=data}
  if(layer>=depth-16){
   assert.equal(w,atlasSide);assert.equal(h,w)
   uploadedTiles++
  }
 },
 createFramebuffer:()=>({}),createTexture:()=>({}),createBuffer:()=>({length:0}),
 bindFramebuffer:(_,v)=>fb=v,framebufferTexture2D:(a,b,c,t)=>fb.attached=t,
 activeTexture:i=>active=i,bindTexture:(_,v)=>textures[active]=v,
 getUniformLocation:(p,k)=>k,uniform1i:(k,v)=>{
  if(['maps','shadows','coast','alpine','boxes','env','street','ocean','beams','drainage','asphaltMirror','wakeMap','sunlightDepth'].includes(k))samplers[k]=v
  vars[k]=v
 },
 bindBuffer:(t,v)=>buffers[t]=v,
 bufferData:(t,a,usage)=>{
  if(usage===gl.DYNAMIC_DRAW&&t===gl.ARRAY_BUFFER&&a.byteLength)stats.upload=(stats.upload||0)+a.byteLength
  let b=buffers[t]
  b.length=typeof a==='number'?a:a.byteLength
  if(a instanceof Uint32Array){
   b.high=0
   for(let n of a)if(n>b.high)b.high=n
   assert(a.length%3===0)
  }
 },
 bufferSubData:(t,i,a)=>assert(i+a.byteLength<=buffers[t].length),
 vertexAttribPointer:(i,count,type,norm,bytes,offset)=>{
  if(i===0){assert(bytes===32||bytes===40);stride=bytes}
  if(i===2&&bytes===32)assert(type===gl.UNSIGNED_BYTE&&!norm&&offset===24)
  attributes[i]=buffers.ARRAY_BUFFER
 },
 drawElements:(t,n)=>{
  let b=buffers.ELEMENT_ARRAY_BUFFER
  assert(b.length>=n*4&&attributes[0].length>=(b.high+1)*stride)
  record(n)
 },
 drawArrays:(t,i,n)=>{assert((i+n)*stride<=attributes[0].length);record(n)},
 drawArraysInstanced:(t,i,n,q)=>record(n,q)
},{get:(o,k)=>o[k]??(k.startsWith('TEXTURE')&&/^TEXTURE\d+$/.test(k)?Number(k.slice(7)):/^[A-Z]/.test(k)?k:()=>{})})
surface.getContext=()=>gl
const code=new Function('require','process',test+'\nreturn test')(require,{argv:['','','/tmp']})
const run=code.slice(0,code.indexOf('let row=0')).replace('const $=id=>','const $=id=>id==="gpu"?gpu:')+`
const AirModels={submissions:[]}
// The browser advances an animation frame at every setup yield. A mock
// backed by the CPU clock would busy-loop through the 140 ms grace period.
const performance={now:()=>steps.length*1000/60}
w=1360;h=780;f=h;clock=1;frameDt=.017;let steps=[]
hardware=await graphics(async(label,n)=>steps.push(n),${slow})
assert(steps.filter(n=>n===94).length>=8)
assert(!steps.includes(88)&&steps.length<160)
assert(steps[0]===87&&steps.at(-1)===97)
assert(steps.every((n,i)=>!i||n>=steps[i-1]))
console.log('GPU setup yields',steps.length)
assert(hardware)
rainDetail=0
for(let scenario of [[0,0,0,31],[1,0,0,31],[2,0,0,246],[3,3,0,38],[2,1,0,3648],[1,1,940,2094],[0,0,719,3877]]){
 let [quality,sky,X,Z]=scenario
 x=X;z=Z;low=quality===0;balanced=quality===1;ultra=quality>=2;superUltra=quality===3
 climate=sky;rain=sky===3;surfaceFilm=downpour=+rain
 resetStats()
 for(let i=0;i<2;i++){clock+=.04;z+=.68;paintScene()}
 inspect(scenario,ultra&&!rain)
}
`
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
Promise.all(['landscape','relief'].map(name=>require('@napi-rs/canvas').loadImage('src/'+name+'.webp'))).then(([image,relief])=>
 new AsyncFunction('E','assert','createCanvas','ImageData','gpu','resetStats','inspect','landscapeAtlas','botanicalFile','reliefAtlas',run)(
 new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))).exports,
 assert,createCanvas,ImageData,surface,()=>stats={},(s,lit)=>{
  if(slow)assert(quickUsed)
  assert.equal(atlasSide,slow?256:512)
  assert.equal(vars.surfaceBase,depth-16)
  assert.equal(uploadedTiles,16)
  assert.equal(profiles[2*4],0,'Asphalt keeps its original material')
  assert.equal(profiles[3*4],7,'Lawn receives the grass profile')
  assert.equal(profiles[9*4],6,'Brick wall has the matching profile')
  if(upgrade&&s[0]===3)assert(promoted,'full shader never activated')
  assert(stats.view>1000&&stats.reflection>1000)
  assert.strictEqual(!!stats.shadow,lit)
  if(s[0]===2&&!slow)assert(resolves>0)
  console.log('Two frames',s.join('/'),stats)
 },image,fs.readFileSync('src/botany.bin').toString('base64'),relief))
