// Run from the game directory with node tests/windows.js. Optional WASM
// points at the just-compiled engine and SCENES saves reference frames.
// Pass --webgl for the production WebGL 2 shaders, including QUICK.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,ImageData,loadImage}=require('@napi-rs/canvas')
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const world=read('world'),geo=read('geometry'),lands=read('lands'),gpu=read('gpu')
function section(text,a,b){
 const i=text.indexOf(a),j=text.indexOf(b,i+1)
 assert(i>=0&&j>i,'Missing source section '+a)
 return text.slice(i,j)
}
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.env.WASM||'vendor/engine.wasm'))).exports
const canvases=Array(5).fill(null)
function texture(p,paint){
 const n=1<<p,c=createCanvas(n,n),b=c.getContext('2d'),id=canvases.length
 paint(b,n)
 const ptr=E.allocTex(id,p)
 new Uint8Array(E.memory.buffer,ptr,4*n*n).set(b.getImageData(0,0,n,n).data)
 E.mip(id);canvases.push(c)
 return id
}
const vertices=[]
function tri(...args){
 E.tri(...args)
 const color=args[15]
 for(let j=0;j<3;j++)vertices.push(...args.slice(j*5,j*5+5),args[17+j],color>>16,(color>>8)&255,color&255,args[16])
}
const painter=[
 section(world,'const {sin,cos','function texture('),
 section(geo,'function randomStream(','// Bark and foliage'),
 section(world,'const glass=[]','const shop=texture'),
 section(geo,'function furnishHome(','const stone=texture(8'),
 section(world,'function tri(','function dark('),
 section(geo,'function highrise(','// Facade proportions'),
 section(lands,' function makeFacade(',' function streetscape('),
 'return {front,side,highrise,apartments,glass,facade:makeFacade(1),suite,across,officeSuite,sashSuite,getSeed:()=>seed}'
].join('\n')
const lib=new Function('texture','surfaceScan','E',painter)(texture,()=>false,{tri})
const {apartments,glass,facade,suite,across,officeSuite,sashSuite}=lib
E.setRooms(apartments[0])
assert.deepEqual(apartments,[14,15,16,17])
assert.equal(lib.getSeed(),9895339,'Window painting changed the city generator sequence')
// Every scene must have different artwork, including the airport scenes.
const seen=new Set()
for(const id of apartments){
 const c=canvases[id]
 assert.equal(c.width,512)
 for(let i=0;i<(id===17?8:9);i++){
  const data=c.getContext('2d').getImageData(6+Math.floor(i%3*512/3),6+Math.floor(i/3)*170,156,156).data
  let coverage=0
  for(let j=3;j<data.length;j+=4)if(data[j]<204)coverage++
  if(id===17)assert.equal(coverage,0,'The terminal must stay clear of domestic silhouettes')
  else assert(coverage>200&&coverage<3600,'Missing or excessive foreground at '+id+'/'+i)
  const h=require('node:crypto').createHash('sha256').update(data).digest('hex')
  assert(!seen.has(h),'Repeated artwork at layer '+id+', slot '+i)
  seen.add(h)
 }
}
assert.equal(seen.size,35)
const width=960,height=640,dist=14,focal=height*dist/12
const cases=[
 ['home',5|suite,1,4/6],
 ['office',6|officeSuite,1,4/6],
 ['sash',facade|sashSuite,1,1],
 ['terminal',7|suite|0x40000000,1,4/6]
]
const frames=[]
function build(name,material,u,v){
 E.rewind(0);vertices.length=0
 lib.front(0,0,dist,18,12,0xffffff,material,u,v)
 assert.equal(E.size(),2)
 assert.equal(vertices.length,60)
 assert.equal(vertices[9],(material&0xffffff),'JS-only tags must not reach the rasterizer')
 assert.equal(vertices[3]>=128,name==='terminal')
 assert.equal(vertices[4]>=256,name==='sash')
 assert.equal(vertices[4]>=128&&vertices[4]<256,name==='office')
 return vertices.slice()
}
function cpu(name,climate,{low=3,x=0,y=6,ss=0,cc=1,z=0,hour}={}){
 E.settings(0,0,low,0,0,0,0,0,1,0,1,2.7,0)
 E.atmosphere(climate,1,0)
 const phase=((hour??6)-6)*Math.PI/12
 E.conditionsNow(+(low===1),0,climate,climate,hour==null?-1:0,Math.sin(phase),Math.cos(phase),0,0)
 const ptr=E.render(width,height,focal,x,y,z,ss,cc,0,1,x,z,ss,cc,0,0,0,0,1,0,0)
 const canvas=createCanvas(width,height)
 const pixels=new Uint8ClampedArray(E.memory.buffer,ptr,width*height*4)
 canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels),width,height),0,0)
 return measure('cpu-'+name,canvas)
}
function measure(name,c){
 if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/'+name+'.png',c.toBuffer('image/png'))
 if(name.includes('upward'))return
 const b=c.getContext('2d').getImageData(0,0,width,height).data
 const sash=name.includes('sash'),cols=sash?3:6,rows=sash?3:4
 const avgs=[]
 let count=0,sum=0,hi=0
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let n=0,v=0
  for(let y=0;y<96;y+=2)for(let x=0;x<96;x+=2){
   const qx=.5+(x-48)/96*(sash?.43:.77),qy=.5+(y-48)/96*(sash?.55:.69)
   const a=(Math.floor((j+qy)*height/rows)*width+Math.floor((i+qx)*width/cols))*4
   const luma=b[a]*.21+b[a+1]*.72+b[a+2]*.07
   v+=luma;n++;hi=Math.max(hi,luma)
  }
  avgs.push(v/n);sum+=v;count+=n
 }
 let mean=sum/count
 const spread=Math.sqrt(avgs.reduce((s,n)=>s+(n-mean)**2,0)/avgs.length)
 console.log(name,'mean',mean.toFixed(1),'peak',hi.toFixed(1),'spread',spread.toFixed(1))
 if(!name.includes('terminal')){
  assert(hi<157,'Washed-out window in '+name)
  assert(mean>4&&mean<92,'Missing or overexposed interior in '+name)
  assert(spread>1,'No light variation in '+name)
 }
 return {mean,hi,spread,avgs}
}
function difference(a,b){return a.avgs.reduce((n,v,i)=>n+Math.abs(v-b.avgs[i]),0)/a.avgs.length}
for(const spec of cases){
 const name=spec[0],verts=build(...spec)
 for(let climate of [1,6]){
  const key=name+'-'+climate
  const result=cpu(key,climate)
  if(name==='terminal')assert(result.mean>70,'Airport scene covered by domestic glass')
  else if(climate===6)assert(result.spread>4,'All rooms switch on together in '+key)
  frames.push({verts,key,climate,result})
 }
 if(name==='home'){
  const result=cpu('home-lite',1,{low:1})
  frames.push({verts,key:'home-lite',climate:1,result,low:1})
  const evening=cpu('home-evening',6,{hour:20}),midnight=cpu('home-midnight',6,{hour:0})
  assert(evening.mean>midnight.mean+5,'The block should quieten overnight')
  if(process.env.SCENES){
   cpu('upward',1,{y:1.6})
   cpu('upward-night',6,{y:1.6})
  }
  // A quarter turn changes the opening's normal. The camera follows
  // the same turn and moves the same distance as each copied building.
  function clone(x){
   build(...spec)
   E.pose(0,x,0,0,1,0)
   return cpu('clone-'+x,6,{x,ss:1,cc:0})
  }
  const first=clone(37.25),other=clone(211.25)
  assert(difference(first,other)>5,'Reused building still has identical windows')
  assert.deepEqual(clone(37.25),first,'Unstable rooms after another location loads')
  frames.push({verts,key:'clone',climate:6,result:first,poseX:37.25})
 }
}
lib.side(4,0,1,4,5,0xffffff,glass[0]|suite,1/6,1/6)
assert(vertices[69]&across)
// Same material in a bungalow and in an office tower.
vertices.length=0
lib.front(2,1,5,2.4,1.6,0xffffff,glass[1]|suite,1/6,1/6)
assert(vertices[4]<128)
vertices.length=0
lib.highrise(0,0,25,25,45,glass[1],0)
for(let i=0;i<24;i++)assert(vertices[i*10+4]>=128&&vertices[i*10+4]<256)
const shopDirection=new Function('s','brand',`
 const inks=[],counterMaps=[100,101,102],W=0xffffff,H=0,solid=512,paving=4
 const rect=()=>{},box=()=>{},near=()=>false
 let outer,inner,menu
 function sign(x,y,z,w){outer=Math.sign(w)}
 function side(x,y,z,w,h,c,m){inner=Math.sign(w);menu=m&255}
 ${section(lands,' function shopfront(',' function bayWindow(')}
 shopfront(0,0,s,1,brand)
 return [outer,inner,menu]
`)
assert.deepEqual(shopDirection(-1,2),[-1,-1,100])
assert.deepEqual(shopDirection(1,6),[1,1,102])
if(process.argv.includes('--webgl'))browser().catch(e=>{console.error(e);process.exitCode=1})
async function browser(){
 const {chromium}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage()
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  const shaders=new Function(section(gpu,'const vertexShader=','async function graphics(')+';return {vertexShader,fragmentShader}')()
  await page.evaluate(setup,{width,height,focal,...shaders,painter})
  for(const f of frames){
   const url=await page.evaluate(spec=>window.paint(spec),f)
   const b=createCanvas(width,height)
   b.getContext('2d').drawImage(await loadImage(Buffer.from(url.split(',')[1],'base64')),0,0)
   const gl=measure('gl-'+f.key,b)
   const error=difference(gl,f.result)
   console.log('mean absolute difference',error.toFixed(2))
   assert(error<5,'WebGL and WASM disagree on the rooms in '+f.key)
  }
 }finally{await browser.close()}
}
async function setup({width,height,focal,vertexShader,fragmentShader,painter}){
 const pics=Array(5).fill(null)
 function texture(p,make){
  const image=document.createElement('canvas')
  image.width=image.height=1<<p
  make(image.getContext('2d'),image.width)
  pics.push(image)
  return pics.length-1
 }
 new Function('texture','surfaceScan','E',painter)(texture,()=>false,{})
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false})
 if(!gl)throw Error('WebGL 2 unavailable')
 function compile(kind,src){
  const obj=gl.createShader(kind)
  gl.shaderSource(obj,src);gl.compileShader(obj)
  if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
  return obj
 }
 function link(fragment){
  const p=gl.createProgram()
  gl.attachShader(p,compile(gl.VERTEX_SHADER,vertexShader))
  gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fragment))
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  return p
 }
 const regular=link(fragmentShader),quick=link(fragmentShader.replace('#version 300 es','#version 300 es\n#define QUICK 1'))
 const types=[gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D,gl.UNSIGNED_INT_SAMPLER_2D,gl.UNSIGNED_INT_SAMPLER_2D_ARRAY]
 for(let i=0;i<4;i++){
  const target=i===0||i===3?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D
  gl.activeTexture(gl.TEXTURE0+i)
  gl.bindTexture(target,gl.createTexture())
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,i===0?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,i===0?gl.LINEAR:gl.NEAREST)
  if(i===0){
   gl.texStorage3D(target,10,gl.RGBA8,512,512,pics.length)
   for(let layer=0;layer<pics.length;layer++)if(pics[layer]){
    gl.texSubImage3D(target,0,0,0,layer,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,pics[layer])
   }
   gl.generateMipmap(target)
  }else if(i===3)gl.texStorage3D(target,1,gl.R8UI,1,1,1)
  else gl.texStorage2D(target,1,i===1?gl.RGBA8:gl.R8UI,1,1)
 }
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12)}
 window.paint=({verts,climate,low=3,poseX=0})=>{
  const p=low===1?quick:regular
  gl.useProgram(p)
  const u=new Proxy({},{get:(_,key)=>gl.getUniformLocation(p,key)})
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const {type,name}=gl.getActiveUniform(p,i),unit=types.indexOf(type)
   if(unit!==-1)gl.uniform1i(u[name],unit)
  }
  gl.uniform3f(u.lens,width,height,focal);gl.uniform3f(u.eye,poseX,6,0)
  gl.uniform1i(u.mode,poseX?3:0);gl.uniform4f(u.view,poseX?1:0,poseX?0:1,0,1)
  gl.vertexAttrib4f(4,poseX,0,1,0)
  gl.uniform1i(u.roomFirst,14);gl.uniform1i(u.climate,climate);gl.uniform1i(u.low,low)
  // Hold sunlight constant so the check measures the windows.
  gl.uniform3f(u.baySize,1,1,1)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW)
  gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,6)
  const error=gl.getError()
  if(error!==gl.NO_ERROR)throw Error('WebGL error '+error)
  return canvas.toDataURL()
 }
}
