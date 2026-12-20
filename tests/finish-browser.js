// Render each packaged Designer vehicle with its real material shaders.
// CHROMIUM=/path/to/chromium node tests/finish-browser.js
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1300))})
  await page.route('http://localhost/**',r=>{
   const path=new URL(r.request().url()).pathname
   if(/^\/[a-z0-9]+\.sdc$/.test(path))return r.fulfill({path:'dist/coach'+path})
   return r.fulfill({body:'<canvas width="484" height="256"></canvas>',contentType:'text/html'})
  })
  await page.goto('http://localhost/')
  await page.addScriptTag({path:'dist/coach/driver.js'})
  await page.evaluate(compact=>{
   const engine=OriginalDriver.create(),ctx=document.querySelector('canvas').getContext('2d')
   window.sample=async(file,save)=>{
    const bytes=new Uint8Array(await (await fetch('/'+file)).arrayBuffer())
    if(compact&&file==='lucid.sdc'){
     const stopped=new AbortController()
     const early=OriginalDriver.load(bytes,stopped.signal)
     stopped.abort()
     if(!await early.then(()=>false,e=>e.message==='Vehicle changed'))throw Error('Stale Designer load')
    }
    const rig=await OriginalDriver.load(bytes,compact?new AbortController().signal:undefined)
    engine.set(rig)
    const maps=new Set()
    let count=0
    rig.root.traverse(m=>{
     if(m.userData.finishGrain){maps.add(m.userData.finishGrain);count++}
    })
    const v={w:484,h:256,f:408,dx:1.2*rig.length,dy:rig.height*.81,dz:0,a:-Math.PI/2,pitch:.09,yaw:0,
     cam:1,steering:.06,wheelRoll:[.26,.26,.26,.26],wheelRise:[0,0,0,0],wb:2.7,dive:0,roll:0,curb:0,
     curbRoll:0,curbPitch:0,grade:0,gradeX:0,flip:0,flipHeight:0,sunHeight:.72,sunZ:-.56}
    ctx.clearRect(0,0,v.w,v.h)
    engine.render(ctx,v)
    const rgba=ctx.getImageData(0,0,v.w,v.h).data
    let visible=0
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]>90)visible++
    return {maps:maps.size,count,visible,shot:save?ctx.canvas.toDataURL().split(',')[1]:null}
   }
   window.finish=()=>engine.dispose()
  },process.argv.includes('--compact'))
  const files=fs.readdirSync('dist/coach').filter(s=>s.endsWith('.sdc'))
  assert(files.length>=16)
  for(const f of files){
   const {maps,count,visible,shot}=await page.evaluate(([file,save])=>sample(file,save),[f,!!process.env.SCENES])
   console.log(f,count,'detailed parts,',visible,'visible pixels')
   if(shot)fs.writeFileSync(process.env.SCENES+'/'+f+'.png',Buffer.from(shot,'base64'))
   assert.deepEqual(errors,[])
   assert.equal(maps,1,'All finishes use one shared map for '+f)
   assert(visible>1800,f)
  }
  await page.evaluate(()=>window.finish())
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
