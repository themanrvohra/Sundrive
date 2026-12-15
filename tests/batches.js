// Optional structural check of the WebGL submission path. This recorder checks
// sizes, stage order and resources. Pixel output is tested in surfaces.py.
const fs=require('fs'),assert=require('assert')
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const src=fs.readFileSync('tests/scenarios.js','utf8')
const test=src.slice(0,src.lastIndexOf("// Run scenarios"))
const buffers={},attributes=[],textures={},samplers={},vars={}
let active=0,fb=null,stats={},surface={}
function record(n,instances=1){
 assert(attributes[0].length>=n*40)
 if(instances>1)assert(attributes[4].length>=instances*20)
 // It is illegal to sample from an attached texture, even in a branch
 // that does not execute in this pass.
 if(fb?.attached)for(let unit of Object.values(samplers))
  assert.notStrictEqual(textures[unit],fb.attached,'texture feedback at '+unit)
 let stage=vars.lightPass?'shadow':vars.capturing?'reflection':'view'
 stats[stage]=(stats[stage]||0)+n*instances/3
}
const upgrade=process.argv.includes('--upgrade'),slow=upgrade||process.argv.includes('--slow-link')
let checks=0,promoted=false
let programs=0,resolves=0
const gl=new Proxy({
 createProgram:()=>++programs,blitFramebuffer:()=>resolves++,
 useProgram:p=>{if(upgrade&&p===2)promoted=true;else assert(p===1||p===programs)},
 TEXTURE0:0,NO_ERROR:0,FRAMEBUFFER_COMPLETE:100,
 getParameter:()=>16384,getExtension:k=>slow&&k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:91}:null,getError:()=>0,
 checkFramebufferStatus:()=>100,getProgramParameter:(p,k)=>{if(k===91)return p!==2||upgrade&&++checks>=16;assert(p===1||p===programs||upgrade&&p===2);return true},getShaderParameter:()=>true,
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
 vertexAttribPointer:i=>attributes[i]=buffers.ARRAY_BUFFER,
 drawElements:(t,n)=>{
  let b=buffers.ELEMENT_ARRAY_BUFFER
  assert(b.length>=n*4&&attributes[0].length>=(b.high+1)*40)
  record(n)
 },
 drawArrays:(t,i,n)=>{assert((i+n)*40<=attributes[0].length);record(n)},
 drawArraysInstanced:(t,i,n,q)=>record(n,q)
},{get:(o,k)=>o[k]??(k.startsWith('TEXTURE')&&/^TEXTURE\d+$/.test(k)?Number(k.slice(7)):/^[A-Z]/.test(k)?k:()=>{})})
surface.getContext=()=>gl
const code=new Function('require','process',test+'\nreturn test')(require,{argv:['','','/tmp']})
const run=code.slice(0,code.indexOf('let row=0')).replace('const $=id=>','const $=id=>id==="gpu"?gpu:')+`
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
require('@napi-rs/canvas').loadImage('src/landscape.webp').then(image=>
 new AsyncFunction('E','assert','createCanvas','ImageData','gpu','resetStats','inspect','landscapeAtlas','botanicalFile',run)(
 new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))).exports,
 assert,createCanvas,ImageData,surface,()=>stats={},(s,lit)=>{
  if(upgrade&&s[0]===3)assert(promoted,'full shader never activated')
  assert(stats.view>1000&&stats.reflection>1000)
  assert.strictEqual(!!stats.shadow,lit)
  if(s[0]===2&&!slow)assert(resolves>0)
  console.log('Two frames',s.join('/'),stats)
 },image,fs.readFileSync('src/botany.bin').toString('base64')))
