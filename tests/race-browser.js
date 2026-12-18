// Run CHROMIUM=/path/to/chromium node tests/race-browser.js after build.sh.
// Optional --webgl uses SwiftShader in CI. SCENES saves the live UI and grid.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {gunzipSync}=require('node:zlib')
const webgl=process.argv.includes('--webgl')
const html=fs.readFileSync(process.argv.slice(2).find(v=>!v.startsWith('--'))||'dist/index.html','utf8')
 .replace(/env\(safe-area-inset-(top|bottom|left|right)\)/g,'var(--safe-$1,0px)')
 .replace('if(info&&/swiftshader','if(false&&info&&/swiftshader')
 .replace('function tick(t){','function tick(t){if(window.holdRaceFrames)return;')
 .replace('Dispatch.init()','Dispatch.init();('+probe.toString()+')()')

// Read the original garage binaries independently of the runtime decoder.
// Each 12-byte part header gives its own vertex count and face count.
function garageFaces(id){
 const raw=gunzipSync(fs.readFileSync('dist/vehicles/'+id+'.bin'))
 let offset=0,faces=0
 while(offset<raw.length){
  const flags=raw.readUInt32LE(offset),v=raw.readUInt16LE(offset+8),n=raw.readUInt16LE(offset+10)
  offset+=12+(flags&4096?9:6)*v+6*n;faces+=n
 }
 assert.equal(offset,raw.length,id+' vertex format')
 return faces
}
function checkHUD(){
 const box=selector=>{
  const el=document.querySelector(selector),style=getComputedStyle(el)
  if(el.offsetWidth&&style.visibility!=='hidden'&&+style.opacity>0)return el.getBoundingClientRect()
 }
 const overlap=(a,b)=>a&&b&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
 const hud=box('#eventHUD')
 if(!hud||hud.left<0||hud.right>innerWidth||hud.top<0||hud.bottom>innerHeight)return 'Race status clipped'
 if(overlap(hud,box('nav'))||overlap(hud,box('#flash')))return 'Race status overlapped'
 if(overlap(box('#hint'),box('#area')))return 'Key hints obscure the district'
}

// Freeze only the browser clock. Simulate a reproducible launch by calling
// the game's real integrators and draw each view after a specific tick.
function probe(){
 window.gridTest={
  settle(){selectView(0);changeSky(1);return [!!hardware,Dispatch.state.free]},
  island(){
   Dispatch.state.unlocked=true;Dispatch.state.island=1
   const p=Transit.terminals[1];reset(p.x,p.z);Lands.invalidate()
  },
  ready:()=>race?.ready,
  state(){
   if(!race)return null
   const {time,difficulty,bots,modelLoading,modelError,waiting,match}=race
   return {time,difficulty,modelLoading,modelError,waiting,paused,traffic,match,player:edition?.id,speed,returns:race.recovery.count,
    cars:bots.map(b=>({id:b.modelId,source:collection.find(c=>c.id===b.modelId)?.source,
     faces:b.mesh?.faces,body:b.mesh?.bodyFaces,mass:b.spec?.mass,limit:b.spec?.limit,
     x:b.x,z:b.z,v:b.v,d:b.d,roll:b.rolls?.some(v=>Math.abs(v)>.001)}))}
  },
  run(n){
   for(let i=0;i<n;i++){
    clock+=tickLength;advanceRace(race,tickLength)
    if(race.time>=0){step(tickLength);Dispatch.roadStep(tickLength)}
   }
   eventDisplay()
   return this.state()
  },
  excursion(){
   // The Bay Bridge sprint starts due north. Place the car well past
   // the verge and let the game handle the return with no reset input.
   const old=race,gate=race.gate,X=x,Z=z
   x+=46
   const after=this.run(60)
   return {after,same:old===race&&race.gate===gate,distance:Math.hypot(x-X,z-Z)}
  },
  paint(){
   resize();frameDt=0;draw();eventDisplay()
   return [!!hardware,hardware?gpuContext.getError():0]
  }
 }
}

async function scenario(browser,touch,storageState){
 const viewport=touch?{width:393,height:852}:{width:1100,height:680}
 const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,storageState,serviceWorkers:'block'})
 const phone=touch&&await page.context().newCDPSession(page)
 const label=(touch?'phone':'desktop')+(webgl?'-gl':'-cpu')
 const errors=[],seen=new Set(),root='http://127.0.0.1:11532/'
 let release,delaying=false
 const slow=new Promise(resolve=>release=resolve)
 try{
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(root+'**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1)
   if(!name)return route.fulfill({contentType:'text/html',body:html})
   const file='dist/'+name
   if(!fs.existsSync(file))return route.fulfill({status:404})
   if(name.startsWith('vehicles/')&&name.endsWith('.bin')){
    seen.add(name)
    if(delaying)await slow
   }
   return route.fulfill({path:file})
  })
  await page.addInitScript(()=>localStorage.setItem('sundrive.graphics17','lo'))
  await page.goto(root+(webgl?'':'?safe=1'))
  await page.locator('#load').waitFor({state:'hidden',timeout:180000})
  await page.evaluate(async()=>{window.holdRaceFrames=true;await document.fonts.ready})
  async function click(selector,i=0){
   const button=page.locator(selector).nth(i)
   if(touch)await button.tap()
   else await button.press('Enter')
  }
  async function accelerate(hold){
   if(!touch)return hold?page.keyboard.down('w'):page.keyboard.up('w')
   const pedal=await page.locator('#gas').boundingBox()
   assert(pedal,'Accelerator hidden')
   const point={x:pedal.x+pedal.width/2,y:pedal.y+pedal.height/2}
   await phone.send('Input.dispatchTouchEvent',{type:hold?'touchStart':'touchEnd',touchPoints:hold?[point]:[]})
  }
  const shot=async tag=>{
   if(process.env.SCENES)await page.screenshot({path:path.join(process.env.SCENES,'race-'+label+'-'+tag+'.jpg'),quality:91,timeout:60000})
  }
  const menu=async()=>{
   if(touch){await click('#pause');await click('#tabs button',2)}
   else await page.keyboard.press('j')
   assert(await page.locator('#raceSkill').isVisible())
  }
  const skill='#raceSkill button',selected=()=>page.locator(skill+'[aria-pressed=true]').allTextContents()
  const labels=['Easy','Novice','Average','Hard','Very Hard','Ultra Hard','Impossible']
  await click('#dispatch .sunButton')
  assert.deepEqual(await page.evaluate(()=>gridTest.settle()),[webgl,true])
  await menu()
  assert.deepEqual(await page.locator(skill).allTextContents(),labels)
  assert.deepEqual(await selected(),[labels[touch?2:6]],'Default or restored difficulty')
  // Scroll each item into view inside the actual Explore pane. Landscape
  // layouts can require vertical scrolling. Labels must not clip or overlap.
  async function inspect(selector){
   const bad=await page.evaluate(selector=>{
    const pane=document.getElementById('pages'),failures=[]
    if(pane.scrollWidth>pane.clientWidth+1)failures.push('horizontal scrolling')
    const items=document.querySelectorAll(selector)
    for(const el of items){
     el.scrollIntoView({block:'center'})
     const r=el.getBoundingClientRect(),a=pane.getBoundingClientRect()
     if(!el.offsetWidth||r.left<a.left-1||r.right>a.right+1||r.top<a.top-1||r.bottom>a.bottom+1)failures.push([el.textContent,'clipped'])
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)failures.push([el.textContent,'label overflow'])
     if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))failures.push([el.textContent,'covered'])
    }
    return failures
   },selector)
   assert.deepEqual(bad,[],label+' '+page.viewportSize().width+'px '+JSON.stringify(bad))
  }
  async function size(w,h,t=0,b=0,side=0){
   await page.setViewportSize({width:w,height:h})
   await page.evaluate(async([top,bottom,lr])=>{
    for(const [key,v] of Object.entries({top,bottom,left:lr,right:lr}))document.documentElement.style.setProperty('--safe-'+key,v+'px')
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
   },[t,b,side])
  }
  if(touch)for(const s of [[320,568,20],[568,320],[740,320,0,16,30],[844,390,0,21,47],[393,852,59,34]]){
   await size(...s)
   await inspect(skill+',#carClass,#pirGrid button,#pirLaunch')
  }
  for(let i=0;i<labels.length;i++){
   await click(skill,i)
   assert.deepEqual(await selected(),[labels[i]])
   assert.equal(await page.evaluate(()=>localStorage.getItem('sundrive.raceSkill')),String(i))
  }
  const saved=await page.context().storageState()
  await click('#pirGrid button',touch?0:2)
  await page.locator('#pages').evaluate(el=>el.scrollTop=0)
  await shot('setup')
  const launch=async(selector,tag,number,index=0,first=false)=>{
   const displayed=await page.locator('#carClass').textContent()
   if(first){
    // Delay the first grid, whatever the selected car's matching roster.
    delaying=true
    await Promise.all([page.waitForRequest('**/vehicles/*.bin*'),click(selector,index)])
    const held=await page.evaluate(()=>gridTest.state())
    assert(held?.modelLoading,'Grid must wait for the delayed garage asset')
    const later=await page.evaluate(()=>gridTest.run(90))
    assert.equal(await page.locator('#eventTitle').textContent(),'Loading race cars')
    assert.equal(later.time,held.time,'Loading consumed the countdown')
    assert.deepEqual(later.cars,held.cars,'Opponents moved while loading')
    delaying=false;release()
   }else await click(selector,index)
   assert(await page.evaluate(()=>gridTest.ready()),'Race could not load '+tag)
   const grid=await page.evaluate(()=>gridTest.state())
   assert(grid&&!grid.waiting&&grid.modelLoading===false&&!grid.modelError,JSON.stringify(grid?.modelError||errors))
   assert(!grid.paused&&!grid.traffic&&grid.time<0)
   assert.equal(grid.difficulty,6)
   assert.equal(grid.cars.length,number-1)
   assert(grid.match?.mph>0&&grid.match.seconds>0,'Missing performance match')
   assert(displayed.includes(grid.match.label),'Wrong performance class in Explore')
   const ids=new Map()
   for(const car of grid.cars){
    assert(car.id&&car.mass>0,'Missing rival spec')
    assert(grid.match.ids.includes(car.id),'Unmatched rival '+car.id)
    if(grid.player==='nine11'){
     const ratio=car.limit/(grid.match.mph*.44704)
     assert(Math.abs(ratio-1)<.23,car.id+' outside the 911 speed range')
    }
    const key=car.source||car.id
    if(!ids.has(car.id))ids.set(car.id,garageFaces(key))
    assert(seen.has('vehicles/'+key+'.bin'),'No garage model request for '+car.id)
    assert.equal(car.body,ids.get(car.id),'Incomplete garage shell for '+car.id)
    assert(car.faces>car.body,'Missing race parts for '+car.id)
   }
   assert.deepEqual(await page.evaluate(()=>gridTest.paint()),[webgl,0])
   const info=await page.locator('#eventInfo').textContent()
   assert(info.includes('Impossible')&&info.includes(grid.match.label)&&info.includes(number+' cars'),info)
   assert.equal(await page.evaluate(checkHUD),undefined)
   await shot(tag)
   await accelerate(true)
   const running=await page.evaluate(n=>gridTest.run(n),Math.ceil((1.7-grid.time)*120))
   await accelerate(false)
   // On Aurelia the timer starts as the player crosses the timing line.
   assert(running.time>=0&&running.speed>0&&running.player===grid.player,'Race did not release at green')
   for(const [i,b] of running.cars.entries()){
    assert([b.x,b.z,b.d,b.v].every(Number.isFinite))
    assert(b.roll&&b.d>grid.cars[i].d&&b.v>0,tag+' opponent '+i+' failed to launch')
   }
   assert.equal(running.returns,0,'Unexpected recovery on the grid')
   if(tag==='sprint'){
    const {after,same,distance}=await page.evaluate(()=>gridTest.excursion())
    assert(same&&distance<10&&after.returns===1&&after.time>running.time,'Missed automatic return')
    assert.equal(await page.locator('#eventTitle').textContent(),'Back on track')
    assert.deepEqual(await page.evaluate(()=>gridTest.paint()),[webgl,0])
    await shot('return')
    assert.equal(await page.evaluate(checkHUD),undefined)
    if(process.env.SCENES)await page.waitForFunction(()=>getComputedStyle(document.querySelector('#flash')).opacity==='0')
   }
   if(!touch){
    await page.keyboard.press('r')
    const after=await page.evaluate(()=>gridTest.state())
    assert(after&&after.returns===1&&after.time>=running.time&&after.cars.length===running.cars.length)
   }
   await menu();await click('#quitRace')
   assert.equal(await page.evaluate(()=>gridTest.state()),null)
   console.log(label,tag,grid.player,grid.match.mph+' mph',number+' cars',Array.from(ids).map(a=>a.join(' ')).join(', '))
   return grid
  }
  const baseline=await launch('#pirLaunch','circuit',touch?4:24,0,true)
  if(touch){
   await menu()
   await launch('#races button','sprint',4)
   await page.evaluate(()=>gridTest.island())
   await menu()
   const starts='#aureliaExplore [data-grid]'
   assert.equal(await page.locator(starts).count(),2)
   await inspect(starts+',#aureliaExplore [data-trial]')
   await page.locator('#pages').evaluate(el=>el.scrollTop=0)
   await shot('aurelia')
   await launch(starts,'gp',4)
   await size(844,390,0,21,47)
   await menu();await inspect(starts+',#aureliaExplore [data-trial]')
   await launch(starts,'rally',4,1)
  }else{
   // Reuse the session to catch stale rivals when switching classes.
   await page.keyboard.press('Escape')
   const compact='#editions button:has-text("Micra")'
   await click(compact)
   await page.locator(compact+'[aria-pressed=true]').waitFor()
   await menu();await click('#pirGrid button',0)
   const changed=await launch('#pirLaunch','compact',4)
   assert.equal(changed.player,'micra')
   assert(changed.match.seconds>baseline.match.seconds&&changed.match.mph<baseline.match.mph)
   assert(changed.cars.every(c=>!baseline.match.ids.includes(c.id)),'Stale rivals from the previous car')
   const meanLimit=g=>g.cars.reduce((sum,c)=>sum+c.limit,0)/g.cars.length
   assert(meanLimit(changed)<meanLimit(baseline),'Rivals did not match the slower car')
  }
  assert.deepEqual(errors,[])
  return saved
 }finally{release();await page.context().close()}
}

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--disable-dev-shm-usage',...(webgl?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-gpu'])]})
 try{
  const state=await scenario(browser,true)
  await scenario(browser,false,state)
  console.log('Race setup, restored difficulty, model loading, race launch, recovery and exit passed.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,1500));process.exitCode=1})
