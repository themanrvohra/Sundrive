// After build.sh, run with Playwright and CHROMIUM pointing at Chrome.
// SCENES can point at an existing directory for the eight in-game views.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')

function probe(){
 window.cityViews={
  start(){
   window.holdFrames=true
   $('dispatch').querySelector('button').click()
   Dispatch.state.island=1
   Dispatch.state.unlocked=true
   clock=55
   traffic=walkers=false
   changeSky(1)
   selectView(0)
   return [!!hardware,Dispatch.state.free,AureliaSights.lots.length]
  },
  arrive(id,save){
   resize()
   const lot=AureliaSights.lots[id]
   const index=Aurelia.poi.findIndex(p=>p.name===lot.name)
   pause(true)
   selectTab(2)
   $('aureliaExplore').querySelector('[data-go="'+index+'"]').click()
   window.chaseView=null
   draw()
   const [X,Y,Z,A,B,C,D,focal]=window.chaseView
   // Project both endpoints of a vertical line through the tallest feature.
   // This catches a camera buried under the road or tilted past the roof.
   const [offset,top]=[[-38.6,38.7],[5,87.6],[12,30],[6,174]][id]
   const U=lot.x+80+offset-X,V=lot.z-Z,forward=U*A+V*B
   const project=y=>{
    const dy=Transit.H+y-Y,depth=forward*D-dy*C
    return [.5+focal*(U*B-V*A)/(w*depth),.5-focal*(dy*D+forward*C)/(h*depth),depth]
   }
   const image=save?gpuContext.canvas.toDataURL('image/png').split(',')[1]:null
   return {name:lot.name,height:Y-Transit.H,roof:project(top),foot:project(0),
    error:gpuContext.getError(),image}
  }
 }
}

async function orientation(width,height){
 // In CI, allow Chrome's software WebGL implementation through the GPU
 // selection check. Keep the shipped shaders, camera and menu callbacks.
 const draw='hardware(X,up,Z,A,B,C,D,mode,isBraking)'
 const html=fs.readFileSync('dist/index.html','utf8')
  .replace('if(info&&/swiftshader','if(false&&info&&/swiftshader')
  .replace('function tick(t){','function tick(t){if(window.holdFrames)return;')
  .replace(draw,'window.chaseView=[X,up,Z,A,B,C,D,f];'+draw)
  .replace('Dispatch.init()','Dispatch.init();('+probe.toString()+')()')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const root='http://127.0.0.1:11531/'
  await page.route(root+'**',r=>{
   const asset=new URL(r.request().url()).pathname.slice(1)
   if(!asset)return r.fulfill({contentType:'text/html',body:html})
   if(!fs.existsSync('dist/'+asset))return r.fulfill({status:404})
   return r.fulfill({path:'dist/'+asset})
  })
  await page.addInitScript(()=>localStorage.setItem('sundrive.graphics17','lo'))
  await page.goto(root)
  await page.locator('#load').waitFor({state:'hidden',timeout:180000})
  assert.deepEqual(await page.evaluate(()=>window.cityViews.start()),[true,true,4])
  for(let id=0;id<4;id++){
   const shot=await page.evaluate(([i,save])=>window.cityViews.arrive(i,save),[id,!!process.env.SCENES])
   const {name,roof,foot}=shot
   const tag=name+' '+width+'×'+height
   if(shot.image)fs.writeFileSync(process.env.SCENES+'/landmark-'+width+'-'+id+'.png',Buffer.from(shot.image,'base64'))
   assert.equal(shot.error,0,tag+' GL error')
   assert(shot.height>.3,tag+' camera below pavement')
   for(const [u,v,depth] of [roof,foot])assert(depth>1&&u>0&&u<1&&v>0&&v<1,tag+' cropped '+[u,v])
   assert(foot[1]-roof[1]>.1,tag+' too far from landmark')
   console.log(tag,'roof and base at',roof[1].toFixed(3),foot[1].toFixed(3))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
orientation(402,868).then(()=>orientation(868,402)).catch(e=>{
 console.error(e.stack.slice(0,1200));process.exitCode=1
})
