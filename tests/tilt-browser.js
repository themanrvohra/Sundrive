// Optional Chromium touch regression. Run after build.sh, with Playwright.
// Set CHROMIUM to a custom binary and SCENES to save the rendered views.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {chromium}=require('playwright')
async function run(){
 const source=fs.readFileSync(process.argv[2]||'dist/index.html','utf8')
   .replace(/env\(safe-area-inset-(top|bottom|left|right)\)/g,'var(--safe-$1,0px)')
   .replace('function tick(t){','function tick(t){if(window.freezeFlight)return;')
   .replace('Dispatch.init()',`Dispatch.init()
    window.flightTest={
     state:()=>Dispatch.plane,
     draw(camera=7){
      const p=Dispatch.plane
      p.camera=camera;p.showcase=camera===7
      resize();Dispatch.tick(0);Dispatch.flightDraw()
     },
     step(){for(let i=0;i<30;i++)Dispatch.simulate(1/120)}
    }`)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:402,height:813},hasTouch:true,isMobile:true,serviceWorkers:'block'})
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname
   if(name==='/')return route.fulfill({contentType:'text/html',body:source})
   const file='dist'+name
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file})
   return route.fulfill({status:404})
  })
  await p.goto('http://localhost/?safe=1')
  const shot=async name=>{
   if(process.env.SCENES)await p.screenshot({path:path.join(process.env.SCENES,name+'.png')})
  }
  await p.locator('.flightQuick').tap({timeout:120000})
  await p.evaluate(()=>{
   window.freezeFlight=true
   window.prompts=0
   const attached=new Set()
   window.sensorCount=()=>attached.size
   for(const method of ['addEventListener','removeEventListener']){
    const original=window[method]
    window[method]=function(name,handler,...args){
     if(name==='deviceorientation'||name==='devicemotion')attached[method==='addEventListener'?'add':'delete'](handler)
     return original.call(this,name,handler,...args)
    }
   }
   Object.defineProperty(DeviceOrientationEvent,'requestPermission',{value:()=>{
    window.activated=navigator.userActivation.isActive
    window.prompts++
    return Promise.resolve(window.grant?'granted':'denied')
   }})
   window.grant=true
  })
  assert.match(await p.locator('#dispatch .islands').textContent(),/8.0 MI/)
  await p.locator('#dispatch .menu button').first().tap()
  await p.keyboard.press('g')
  assert.equal(await p.evaluate(()=>flightTest.state().gear),true,'Never retract on the runway')
  await p.evaluate(()=>{flightTest.state().ground=false})
  await p.keyboard.down('g')
  await p.keyboard.down('g')
  await p.keyboard.up('g')
  assert.equal(await p.evaluate(()=>flightTest.state().gear),false,'G retracts without repeating')
  await p.keyboard.press('g')
  assert.equal(await p.evaluate(()=>flightTest.state().gear),true)
  await p.evaluate(()=>{flightTest.state().ground=true})
  await p.evaluate(()=>flightTest.draw())
  const toggle=p.locator('#tiltToggle'),center=p.locator('#tiltCenter')
  const level=async()=>{
   await p.evaluate(async()=>{
    for(let j=0;j<15;j++){
     dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:32,gamma:0}))
     await new Promise(resolve=>setTimeout(resolve,25))
    }
    flightTest.step();flightTest.draw()
   })
   assert.equal(await toggle.evaluate(b=>b.classList.contains('pending')),false)
   assert.equal(await toggle.getAttribute('aria-pressed'),'true')
  }
  const check=async(w,h,t,b,lr=0)=>{
   await p.setViewportSize({width:w,height:h})
   await p.evaluate(async([t,b,s])=>{
    for(const [side,v] of Object.entries({top:t,bottom:b,left:s,right:s}))document.documentElement.style.setProperty('--safe-'+side,v+'px')
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    flightTest.draw()
   },[t,b,lr])
   const bad=await p.evaluate(([t,b,s])=>{
    const bad=[],rects=[]
    for(const el of document.querySelectorAll('#tiltHud button,#flightDock button,nav button,#flightData,#flightAdvisory')){
     if(!el.offsetWidth)continue
     const r=el.getBoundingClientRect(),name=el.id||el.textContent
     if(r.top<t-.5||r.left<s-.5||r.right>innerWidth-s+.5||r.bottom>innerHeight-b+.5)bad.push([name,'unsafe'])
     if(el.tagName==='BUTTON'&&!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))bad.push([name,'covered'])
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([name,'overflow'])
     for(const item of rects){
      const other=item[1]
      if(r.left<other.right&&r.right>other.left&&r.top<other.bottom&&r.bottom>other.top)bad.push([name,'overlaps',item[0]])
     }
     rects.push([name,r])
    }
    return bad
   },[t,b,lr])
   const name=w+'-'+h+((await center.isVisible())?'-on':'-off')
   await shot('tilt-'+name)
   assert.deepEqual(bad,[],name+' '+JSON.stringify(bad))
  }
  await check(402,813,59,34)
  assert.equal(await p.evaluate(()=>window.prompts),0)
  assert.equal(await p.evaluate(()=>sensorCount()),0)
  await toggle.tap()
  assert.deepEqual(await p.evaluate(()=>[window.prompts,window.activated]),[1,true])
  await level()
  await check(402,813,59,34)
  await center.tap()
  assert(await toggle.evaluate(b=>b.classList.contains('pending')))
  await level()
  await p.locator('[data-air=menu]').tap()
  assert.equal(await p.evaluate(()=>sensorCount()),0)
  await p.locator('#tiltGain').scrollIntoViewIfNeeded()
  await p.locator('#tiltGain').fill('145')
  await p.locator('#tiltInvert').tap()
  assert.equal(await p.locator('#tiltValue').textContent(),'145%')
  assert.equal(await p.locator('#tiltInvert').getAttribute('aria-pressed'),'true')
  await shot('tilt-settings')
  await p.locator('#dispatch .sheetHead button').first().tap()
  await p.evaluate(()=>flightTest.step())
  await level()
  const listeners=await p.evaluate(()=>sensorCount())
  assert(listeners>0)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  assert.equal(await p.evaluate(()=>sensorCount()),0)
  assert(await p.locator('#dispatch').isVisible())
  await p.keyboard.press('p')
  await p.evaluate(()=>flightTest.step())
  await level()
  assert.equal(await p.evaluate(()=>sensorCount()),listeners)
  assert.equal(await p.evaluate(()=>window.prompts),1)
  for(const size of [[320,480,0,0],[320,568,20,0],[360,640,0,16],[375,535,20,20],[393,852,59,34],[768,1024,20,20],[480,320,0,0],[568,320,0,0],[667,375,0,0],[740,320,0,16,30],[844,390,0,21,47],[915,411,0,18,35]]){
   await check(...size)
  }
  await p.evaluate(()=>flightTest.draw(0))
  await shot('tilt-cockpit')
  await toggle.tap()
  assert.equal(await center.isVisible(),false)
  assert.equal(await p.evaluate(()=>sensorCount()),0)
  await p.evaluate(()=>{window.grant=false})
  await toggle.tap()
  await p.evaluate(()=>flightTest.draw())
  assert.match(await p.locator('#flightAdvisory').textContent(),/denied/i)
  assert.equal(await toggle.getAttribute('aria-pressed'),'false')
  await shot('tilt-denied')
  await p.locator('[data-air=autopilot]').tap()
  assert.equal(await p.evaluate(()=>flightTest.state().ap),true)
  await p.locator('[data-air=brake]').tap()
  assert.equal(await p.evaluate(()=>flightTest.state().brake),false)
  await p.keyboard.press('b')
  assert.equal(await p.evaluate(()=>flightTest.state().ap),false)
  await check(402,813,59,34)
  await p.evaluate(()=>{window.grant=true})
  await toggle.tap()
  await level()
  const steer=()=>p.evaluate(()=>{
   dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:32,gamma:29}))
   flightTest.step()
   return flightTest.state().aileron
  })
  assert(await steer()>.85)
  await p.keyboard.down('ArrowLeft')
  assert.equal(await steer(),-1)
  await p.keyboard.up('ArrowLeft')
  await p.locator('[data-air=autopilot]').tap()
  assert.equal(await steer(),0)
  await p.locator('[data-air=menu]').tap()
  p.once('dialog',d=>d.accept())
  await p.getByText('Abort to origin',{exact:true}).tap()
  assert.equal(await p.evaluate(()=>flightTest.state()),null)
  assert.equal(await p.evaluate(()=>sensorCount()),0)
  assert(!await toggle.isVisible())
  assert.equal(await toggle.getAttribute('aria-pressed'),'false')
  assert.deepEqual(errors,[])
  console.log('Tilt HUD, safe areas, 13 sizes, opt-in, calibration, menu settings, denied permission and touch/keyboard fallback passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,1600));process.exitCode=1})
