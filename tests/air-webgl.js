// Run with node tests/air-webgl.js and Playwright. SCENES can point at an
// existing folder for inspection of the actual in-game textured draw pass.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const compact=process.argv.includes('--compact')
const src=file=>fs.readFileSync('src/'+file+'.js','utf8')
const retrieved=[]
const server=http.createServer((request,response)=>{
 if(request.url==='/')return response.end('<!doctype html><body></body>')
 if(!/^\/aircraft\/flight-(?:[0-6]\.bin|[1-6]\.uv|0-[0-2]\.uv)$/.test(request.url)){response.writeHead(404);return response.end()}
 retrieved.push(request.url)
 fs.createReadStream('dist'+request.url).pipe(response)
})
async function run(){
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage({hasTouch:compact})
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  const gpu=src('gpu')
  const air=src('aircraft').replace('@src/air-lod.pack',fs.readFileSync('src/air-lod.pack').toString('base64'))
  const code=[src('transit'),src('aero'),air,gpu].join('\n')
  const draw=gpu.slice(gpu.indexOf(' const hangarBuffers='),gpu.indexOf(' function drawCar(){'))
  await page.addScriptTag({content:code+'\n'+setup.toString().replace('/*draw*/',draw)+';setup()'})
  for(let i=0;i<7;i++){
   const {image,triangles,dimensions,pixels,error}=await page.evaluate(id=>window.drawPlane(id),i)
   assert.equal(error,0,'WebGL error for aircraft '+i)
   if(i===0)assert.deepEqual(retrieved.filter(name=>name.endsWith('.uv')),[0,1,2].map(n=>'/aircraft/flight-0-'+n+'.uv'))
   assert(pixels>5000,'Aircraft '+i+' missing')
   assert.equal(triangles,[311433,8946,22732,41808,2942,20547,6778][i])
   assert.equal(dimensions.length,[10,3,7,1,1,2,2][i])
   // Touch devices must receive the same original livery resolutions.
   const sides=[
    [1024,1024,1024,1024,2048,2048,512,2048,2048,2048],
    [2048,2048,2048],[512,1024,256,512,1024,1024,1024],[4096],
    [1024],[4096,2048],[1024,1024]
   ]
   assert.deepEqual(dimensions,sides[i].map(n=>n+'x'+n))
   console.log(i,triangles,'triangles',dimensions.join(' '),pixels,'visible pixels')
   if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/plane'+i+'.png',Buffer.from(image.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close())
function setup(){
 Object.assign(window,{max:Math.max,min:Math.min,hypot:Math.hypot,clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),abs:Math.abs,cos:Math.cos,sin:Math.sin,clock:1,x:0,z:0,hardware:true,dirty:false,rod:()=>{},oval:()=>{}})
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=540
 const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
 if(!gl)throw Error('WebGL 2 unavailable')
 function compile(type,code){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  return shader
 }
 function link(source){
  const program=gl.createProgram()
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader))
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,source))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  return program
 }
 gl.deleteProgram(link(fragmentShader.replace('#version 300 es','#version 300 es\n#define QUICK 1')))
 const program=link(fragmentShader)
 gl.useProgram(program)
 const u=new Proxy({},{get:(_,key)=>gl.getUniformLocation(program,key)})
 let next=0
 function textureUnit(index,type,loc){
  gl.uniform1i(loc,index);gl.activeTexture(gl.TEXTURE0+index)
  const texture=gl.createTexture();gl.bindTexture(type,texture)
  gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(type,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  return texture
 }
 for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
  const {name,type}=gl.getActiveUniform(program,i)
  if(name==='livery')continue
  const array=type===gl.SAMPLER_2D_ARRAY||type===gl.UNSIGNED_INT_SAMPLER_2D_ARRAY
  const integer=type===gl.UNSIGNED_INT_SAMPLER_2D||type===gl.UNSIGNED_INT_SAMPLER_2D_ARRAY
  if(!array&&!integer&&type!==gl.SAMPLER_2D)continue
  const target=array?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D
  textureUnit(next++,target,u[name])
  if(array)gl.texStorage3D(target,1,integer?gl.R8UI:gl.RGBA8,1,1,1)
  else gl.texStorage2D(target,1,integer?gl.R8UI:gl.RGBA8,1,1)
 }
 const ext=gl.getExtension('EXT_texture_filter_anisotropic')
 const maxFiltering=ext?gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1
 const dyn=null,bind=()=>{}
 /*draw*/
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.uniform3f(u.lens,960,540,920)
 gl.uniform1f(u.exposure,1.05)
 gl.uniform4f(u.cycle,0,0,0,1)
 gl.uniform3f(u.solar,-.55,.76,.35)
 gl.clearColor(.25,.372,.485,0)
 window.drawPlane=async id=>{
  AirModels.begin()
  await AirModels.load(id)
  const m=Aviation.types[id]
  if(!AirModels.ready(id)||!AirModels.textured(id))throw Error('Missing aircraft asset '+id)
  const s={id,x:0,y:0,z:0,gear:true,ground:true,fan:0,pitch:0,yaw:0,roll:0}
  AirModels.draw(s,false)
  const {coat}=AirModels.submissions[0]
  const dimensions=coat.images.map(i=>i.width+'x'+i.height)
  const az=.97,tilt=.162,d=1.22*Math.max(m.span,m.length)
  const X=Math.sin(az)*d,Z=Math.cos(az)*d,Y=.127*m.length+Math.tan(tilt)*d
  gl.uniform3f(u.eye,X,Y,Z);gl.uniform2f(u.localEye,X,Z)
  gl.uniform4f(u.view,-Math.sin(az),-Math.cos(az),Math.sin(tilt),Math.cos(tilt))
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform1i(u.glassPass,0);drawAirframes()
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  gl.uniform1i(u.glassPass,1);drawAirframes(true)
  gl.disable(gl.BLEND)
  const rgba=new Uint8Array(960*540*4)
  gl.readPixels(0,0,960,540,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
  let pixels=0
  for(let i=3;i<rgba.length;i+=4)if(rgba[i])pixels++
  return {image:canvas.toDataURL(),triangles:coat.nf,dimensions,pixels,error:gl.getError()}
 }
}
