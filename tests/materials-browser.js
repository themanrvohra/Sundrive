// Draw the same samples twice with the production renderer and camera.
// CHROMIUM=/path/to/chromium node tests/materials-browser.js [--compact]
// Set SCENES to save the actual render. These panels are never in the game.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const compact=process.argv.includes('--compact')
function panels(){
 const materials=[cedar,glass[4]|524288,tiles,0,walnut,rockTex,stone,bark,shingles,hedging]
 group(210,24,1238,40,140,()=>{
  for(let i=0;i<materials.length;i++){
   const id=materials[i],u=i===1?1/6:1
   front(210+(i%5-2)*3,21+3*Math.floor(i/5),1238,3,3,id?W:0xdbc6ab,id,u,u)
  }
 })
}
function setup(){
 window.checkSurfaces=()=>{
  window.freezeSamples=true
  $('dispatch').querySelector('button').click()
  x=210;z=1230;angle=yaw=orbit=0
  traffic=walkers=false;clock=55
  clearDynamics();clearSpawn();changeSky(1);selectView(0);resize()
  frameDt=0
  const gl=gpuContext
  function drawSample(){
   draw()
   const pixels=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   if(gl.getError())throw Error('WebGL sample error')
   return pixels
  }
  const before=drawSample()
  const image=gl.canvas.toDataURL('image/webp',.97).split(',')[1]
  const prog=window.surfaceProgram
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  const variable=gl.getUniformLocation(prog,'surfaceBase')
  const layers=gl.getUniform(prog,variable)
  gl.useProgram(prog);gl.uniform1i(variable,0)
  const after=drawSample()
  gl.uniform1i(variable,layers)
  const changes=[]
  for(let slot=0;slot<10;slot++){
   let flips=0,total=0
   for(let u=2;u<38;u++)for(let v=2;v<38;v++){
    const i=Math.floor(w*(slot%5+u/40)/5)
    const j=Math.floor(h*(Math.floor(slot/5)+v/40)/2)
    const pos=4*(i+w*j)
    if(Math.abs(before[pos+1]-after[pos+1])>2)flips++
    total++
   }
   changes.push(Math.round(100*flips/total))
  }
  return {changes,image,layers,w,h,compact:mobileDisplay,error:gl.getError()}
 }
}
async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width:compact?850:1250,height:compact?340:500},hasTouch:compact,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const html=fs.readFileSync('dist/index.html','utf8')
   .replace('if(info&&/swiftshader','if(false&&info&&/swiftshader')
   .replace('function tick(t){','function tick(t){if(window.freezeSamples)return;')
   .replace('world();','world();('+panels.toString()+')()')
   .replace('const full=link(fragmentShader)','const full=link(fragmentShader);window.surfaceProgram=full')
   .replace('hardware(X,up,Z,A,B,C,D,mode,isBraking)','hardware(210,24,1238-f*15/w,0,1,0,1,mode,isBraking)')
   .replace('Dispatch.init()','Dispatch.init();('+setup.toString()+')()')
  await page.route('http://localhost/**',r=>{
   const path=new URL(r.request().url()).pathname
   if(path==='/')return r.fulfill({body:html,contentType:'text/html'})
   if(fs.existsSync('dist'+path))return r.fulfill({path:'dist'+path})
   return r.fulfill({status:404})
  })
  await page.addInitScript(p=>localStorage.setItem('sundrive.graphics17',p),compact?'lo':'regular')
  await page.goto('http://localhost/')
  await page.locator('#load').waitFor({state:'hidden',timeout:180000})
  assert.deepEqual(errors,[])
  const result=await page.evaluate(()=>window.checkSurfaces())
  const {changes,layers,w,h,image}=result
  console.log('Material differences in percent',w,h,layers,changes)
  if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/materials-'+(compact?'compact':'standard')+'.webp',Buffer.from(image,'base64'))
  assert.deepEqual(errors,[])
  assert.equal(result.compact,compact)
  assert.equal(result.error,0)
  assert(layers>0)
  assert(changes.every(n=>n>3),'Every sample responds to surface shading')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
