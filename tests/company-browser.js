// Run CHROMIUM=/path/to/chromium node tests/company-browser.js after build.sh.
// Set SCENES to a directory to capture the career screens. This uses a fresh,
// isolated browser profile and serves only the local game bundle.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const dist=path.resolve(__dirname,'../dist')
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8')
 .replace(/env\(safe-area-inset-(top|bottom|left|right)\)/g,'var(--safe-$1,0px)')
 .replace('function tick(t){','function tick(t){if(window.holdFrames)return;')
 .replace('Dispatch.init()','Dispatch.init();('+probe.toString()+')()')

function probe(){
 window.career={
  unlock(){
   const s=Dispatch.state
   Object.assign(s,{cash:80000,xp:1900,trained:true,planes:[0]})
   s.owned.push(1)
   Dispatch.persist()
  },
  run(seconds){
   // Drive the same shift clock as the game. Passing time on a paused
   // management screen must leave every worker's remaining time intact.
   for(let i=0;i<seconds*10;i++){
    if(!paused)clock+=.1
    Dispatch.tick(.1)
   }
   return Dispatch.state
  },
  screen:()=>Dispatch.page
 }
}

// A vertically scrolling sheet is expected. Test the entire tab row, then
// bring each control into view to catch labels clipped by the pinned header.
function measure([top,bottom,side]){
 const sheet=document.querySelector('#dispatch .sheet'),pane=sheet.querySelector('.body')
 const rect=sheet.getBoundingClientRect(),inner=pane.getBoundingClientRect(),issues=[]
 if(rect.top<top-1||rect.bottom>innerHeight-bottom+1||rect.left<side-1||rect.right>innerWidth-side+1)issues.push('unsafe edges')
 if(pane.scrollWidth>pane.clientWidth+1)issues.push('horizontal scroll')
 const tabs=[...sheet.querySelectorAll('.tabs button')]
 if(tabs.length!==6||tabs.some(t=>t.offsetTop!==tabs[0].offsetTop))issues.push('tab row')
 const initial=pane.scrollTop
 for(const el of sheet.querySelectorAll('button,select,input,summary')){
  if(!el.offsetWidth)continue
  const content=pane.contains(el),bounds=content?inner:rect
  if(content)el.scrollIntoView({block:'center'})
  const r=el.getBoundingClientRect(),label=el.id||el.textContent.trim().slice(0,28)
  if(r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>bounds.bottom+1)issues.push(label+' clipped')
  if(el.tagName==='BUTTON'){
   // Measure text only. Passport buttons deliberately draw a dashed
   // connector below the button, which contributes to scrollHeight.
   const texts=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange()
   for(let text=texts.nextNode();text;text=texts.nextNode()){
    if(!text.data.trim())continue
    range.selectNodeContents(text)
    for(const b of range.getClientRects()){
     if(b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1)issues.push(label+' label')
    }
   }
  }
  if(!el.disabled&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(label+' covered')
 }
 pane.scrollTop=initial
 return issues
}

async function verify(browser){
 const origin='http://127.0.0.1:11533/'
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const errors=[],layouts=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route(origin+'**',route=>{
  const name=new URL(route.request().url()).pathname.slice(1)
  if(!name)return route.fulfill({contentType:'text/html',body:html})
  const file=path.join(dist,name)
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404})
 })
 const tap=selector=>page.locator(selector).first().tap()
 const button=label=>tap('#dispatch button:has-text("'+label+'")')
 const tab=label=>tap('#dispatch .tabs button:has-text("'+label+'")')
 const close=()=>tap('#dispatch .sheetHead .split button')
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sundrive.career.1')))
 const run=s=>page.evaluate(n=>career.run(n),s)
 const portrait=[393,852,59,34,0],landscape=[844,390,0,21,47]
 async function size([width,height,top,bottom,side]){
  await page.setViewportSize({width,height})
  await page.evaluate(async([top,bottom,lr])=>{
   for(const [edge,n] of Object.entries({top,bottom,left:lr,right:lr}))document.documentElement.style.setProperty('--safe-'+edge,n+'px')
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  },[top,bottom,side])
 }
 async function boot(){
  await page.goto(origin+'?safe=1')
  await page.locator('#load').waitFor({state:'hidden',timeout:180000})
  await page.evaluate(async()=>{window.holdFrames=true;await document.fonts.ready})
  await size(portrait)
 }
 async function inspect(name,target){
  for(const spec of [[320,568,20,0,0],[568,320,0,0,0],landscape,portrait]){
   await size(spec)
   const failures=await page.evaluate(measure,spec.slice(2))
   if(failures.length)layouts.push([name,spec[0],failures])
   if(process.env.SCENES){
    await page.locator('#dispatch .body').evaluate(el=>el.scrollTop=0)
    if(target)await page.locator(target).first().evaluate(el=>el.scrollIntoView({block:'center'}))
    await page.screenshot({path:path.join(process.env.SCENES,'company-'+name+'-'+spec[0]+'.jpg'),quality:92})
   }
  }
 }
 await boot()
 assert.equal(await saved(),null)
 await button('New Career');await button('Buy & drive');await tap('#phoneOpen')
 await tab('Cup');await inspect('cup')
 await tab('Career');await inspect('career')
 await tap('.passportLink')
 assert.equal(await page.evaluate(()=>career.screen()),'Passport')
 await inspect('passport')
 const teams=[['taxi','Taxi service','Harbor & Hill',1],['air','Airline','Blue Coast Air',-1]]
 const desk=async label=>{await tab('Career');await tap('.bizLinks button:has-text("'+label+'")')}
 for(const [,label] of teams){
  await desk(label)
  assert.equal(await page.locator('#bizName').count(),0,'Locked company allowed management')
 }
 await page.evaluate(()=>career.unlock())
 let income=0
 for(const [key,label,name,asset] of teams){
  await desk(label)
  await page.locator('#bizName').fill(name);await tap('.bizName button')
  assert.equal((await saved()).company[key].name,name)
  await button('Hire ·')
  const worker=(await saved()).company[key].staff[0]
  assert.equal(worker.asset,null)
  assert.equal(worker.id,0)
  await page.selectOption('#line0','2')
  assert(await page.locator('.bizStart0').isDisabled(),'Premium route opened before reputation was earned')
  await page.selectOption('#asset0',String(asset))
  await page.selectOption('#line0','1')
  const quote=await page.locator('#quote0 strong').textContent()
  const net=Number(quote.split(' ')[0].replace(/[$,]/g,''))
  assert(net>0,quote);income+=net
  await tap('.bizStaff summary')
  assert(await page.locator('.bizStaff details[open] button').isVisible())
  await inspect(key,'.bizInputs')
  await tap('.bizStaff summary')
  await tap('.bizStart0')
  const active=(await saved()).company[key].staff[0]
  assert.equal(active.route,1);assert.equal(active.asset,asset)
  await inspect(key+'-active')
 }
 const initial=await saved()
 assert.deepEqual((await run(100)).company,initial.company,'A paused company earned income')
 await close()
 // Airport express takes 70 s, coastal charter 95 s. Both should be on
 // their second departure with one net payment and no duplicated fare.
 const paid=await run(96)
 assert.equal(paid.cash,initial.cash+income)
 for(const [key] of teams)assert.equal(paid.company[key].trips,1)
 await tap('#phoneOpen');await tab('Career');await button('Save')
 assert.deepEqual((await saved()).company,paid.company)
 await boot();await button('Continue Career')
 assert.deepEqual((await run(0)).company,paid.company,'Company changed after continuing')
 await tap('#phoneOpen')
 for(const [key,label,name] of teams){
  await desk(label)
  assert.equal(await page.inputValue('#bizName'),name)
  assert.equal(await page.locator('.bizMeter b').first().textContent(),'$'+paid.company[key].net.toFixed(2))
  await button('Stop shift')
  assert.equal((await saved()).company[key].staff[0].asset,null)
 }
 await close()
 assert.equal((await run(100)).cash,paid.cash,'Stopped shifts still paid fares')
 assert.deepEqual(errors,[])
 assert.deepEqual(layouts,[],JSON.stringify(layouts))
 console.log('Cup, Passport, career menus, two businesses, $'+income+' net, save, continue and stop passed.')
}

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']})
 try{await verify(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack.slice(0,2200));process.exitCode=1})
