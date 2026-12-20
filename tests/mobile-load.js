// CHROMIUM=/path/to/chromium node tests/mobile-load.js
// Exercise the built game with a fresh touch profile, real WebGL buffers,
// synthetic local saves, and a deliberately slow first vehicle response.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright')
function probe(){
 const career=Transit.fresh(),free=Transit.fresh(true)
 career.owned=[career.car];career.xp=323;career.cash=18032
 Object.assign(free,{island:1,unlocked:true,position:[Transit.terminals[1].x,Transit.terminals[1].z,0]})
 localStorage.setItem('sundrive.career.1',JSON.stringify(career))
 localStorage.setItem('sundrive.free.1',JSON.stringify(free))
 Dispatch.init()
 window.lab={
  state(){
   return {mobileDisplay,gpu:!!hardware,started:Dispatch.started,staging:!!openingCar,
    guard:sessionStorage.getItem(bootKey),edition:edition?.id,air:Dispatch.plane?.id,
    textured:AirModels.textured(0),parked:dynamicStart===garageBase,
    island:Dispatch.state.island,free:Dispatch.state.free,position:[x,z,yaw],speed,
    vehicleBuilds:window.vehicleBuilds||0,memory:(E.surface(ti)-E.surface(1))/1048576,
    error:gpuContext?.getError(),save:JSON.parse(localStorage.getItem('sundrive.career.1'))}
  },
  enter(which){
   window.holdFrames=true
   const choices=$('dispatch').querySelectorAll('.menu button')
   choices[which].click()
   if(which===1)$('dispatch').querySelectorAll('.menu button')[5].click()
  },
  async switchCars(){
   pause(true)
   const picks=collection.slice(0,6)
   for(let i=0;i<3;i++){
    await Promise.all(picks.map(c=>selectEdition(c)))
    if(edition!==picks.at(-1))throw Error('Stale vehicle after rapid switching')
    picks.reverse()
   }
   pause(false)
   return collection.filter(c=>c.parts).length
  },
  menu(){Dispatch.open('start')},
  world(){Dispatch.open('World')},
  gps(){gps(true)},
  explore(){pause(true);selectTab(2)},
  flyMenu(){Dispatch.open('Flight')},
  frame(){driveFrame(performance.now());return this.state()},
  settle(){
   // Run the mobile guard past its six-frame window without redrawing
   // the entire world for each idle menu frame on software GL.
   const prev=paused;paused=true;dirty=false
   for(let i=0;i<7;i++)driveFrame(performance.now())
   paused=prev
   return this.state()
  }
 }
}
async function run(){
 const html=fs.readFileSync('dist/index.html','utf8')
  .replace('if(info&&/swiftshader','if(false&&info&&/swiftshader')
  .replace('function tick(t){','function tick(t){if(window.holdFrames)return;')
  .replace('function loadVehicle(i,cabin=false){','$&window.vehicleBuilds=(window.vehicleBuilds||0)+1;')
  .replace('Dispatch.init()',';('+probe.toString()+')()')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:3,serviceWorkers:'block'})
  const errors=[],requests=[]
  let release
  const ready=new Promise(resolve=>release=resolve)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('crash',()=>errors.push('Renderer closed'))
  page.on('dialog',d=>d.accept())
  await page.route('http://localhost/**',async r=>{
   const asset=new URL(r.request().url()).pathname.slice(1)
   if(!asset)return r.fulfill({body:html,contentType:'text/html'})
   requests.push(asset)
   if(asset==='vehicles/m2.bin')await ready
   if(fs.existsSync('dist/'+asset))return r.fulfill({path:'dist/'+asset})
   return r.fulfill({status:404})
  })
  await page.addInitScript(()=>{
   window.allocations=[]
   const gl=WebGL2RenderingContext.prototype
   for(const name of ['texStorage2D','texStorage3D','bufferData']){
    const call=gl[name]
    gl[name]=function(...args){
     if(name!=='bufferData')window.allocations.push(args.slice(3))
     else if(typeof args[1]==='number')window.allocations.push([args[1]])
     return call.apply(this,args)
    }
   }
  })
  await page.goto('http://localhost/')
  await page.locator('#load').waitFor({state:'hidden',timeout:120000})
  const get=()=>page.evaluate(()=>lab.state())
  const start=await get(),sizes=await page.evaluate(()=>window.allocations)
  assert(start.mobileDisplay&&start.gpu&&!start.started&&start.memory<55)
  assert(sizes.some(([w,h])=>w===3072&&h===3072))
  assert(sizes.some(([w,h])=>w===1664&&h===3072))
  assert(sizes.some(([w,h,d])=>w===512&&h===284&&d===20))
  assert(Math.max(...sizes.map(a=>a[0]))<116*1048576)
  console.log('Phone material storage',start.memory.toFixed(1),'MiB before the final layer')
  await page.evaluate(()=>lab.enter(3))
  const loading=await page.evaluate(()=>lab.frame())
  assert(loading.staging&&loading.parked&&!loading.vehicleBuilds&&loading.guard==='pending')
  release()
  await page.waitForFunction(()=>lab.state().edition==='m2')
  const driving=await page.evaluate(()=>lab.frame())
  assert(driving.gpu&&!driving.error&&!driving.free&&driving.vehicleBuilds===1)
  assert.equal(driving.save.cash,18032)
  assert.equal((await page.evaluate(()=>lab.settle())).guard,null)
  console.log('Continue Career loaded one M2, retained cash and cleared the startup marker')
  await page.evaluate(()=>lab.menu())
  requests.length=0
  await page.evaluate(()=>lab.enter(1))
  const boarding=await page.evaluate(()=>lab.frame())
  assert(boarding.air===0&&boarding.parked&&boarding.guard==='pending')
  await page.waitForFunction(()=>lab.state().textured,undefined,{timeout:60000})
  const flight=await page.evaluate(()=>lab.frame())
  assert(flight.gpu&&!flight.error&&flight.parked&&flight.vehicleBuilds===1)
  assert(!requests.some(p=>p.startsWith('vehicles/')),requests.join(' '))
  assert.equal((await page.evaluate(()=>lab.settle())).guard,null)
  console.log('Cessna on Aurelia loaded without another garage build or vehicle fetch')
  await page.evaluate(()=>lab.flyMenu())
  await page.getByRole('button',{name:'Abort to origin'}).click()
  assert(!(await get()).textured,'Release player map and GPU resources at the gate')
  await page.waitForFunction(()=>!!lab.state().edition)
  const gate=await page.evaluate(()=>lab.frame())
  assert(gate.gpu&&!gate.error&&gate.free&&gate.island===1&&gate.edition)
  for(const [width,height] of [[393,852],[852,393]]){
   await page.setViewportSize({width,height})
   const jump=page.getByRole('button',{name:/Teleport to Pacifica/})
   for(const panel of ['explore','gps']){
    await page.evaluate(p=>lab[p](),panel)
    await jump.waitFor({state:'visible'})
    const b=await jump.boundingBox()
    assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({panel,width,b}))
    if(panel==='explore')await page.locator('#resume').click()
    else await page.evaluate(()=>document.getElementById('drive').click())
   }
  }
  await page.evaluate(()=>lab.world())
  await page.getByRole('button',{name:'Teleport to Pacifica'}).click()
  const home=await page.evaluate(()=>lab.frame())
  assert(home.gpu&&!home.error&&home.island===0&&home.free&&home.speed===0)
  assert.deepEqual(home.position,[2.57,31,0])
  assert.equal(home.edition,gate.edition)
  assert.equal(home.save.xp,323)
  assert.equal(home.save.island,0)
  console.log('Cleared aircraft, restored car, located both phone shortcuts, teleported via World')
  const decoded=await page.evaluate(()=>lab.switchCars())
  assert(decoded<=2,'Unbounded decoded garage cache '+decoded)
  const last=await page.evaluate(()=>lab.frame())
  assert(last.gpu&&!last.error&&last.edition!==home.edition)
  assert.deepEqual(errors,[])
  console.log('18 rapid garage choices completed with',decoded,'decoded vehicles')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
