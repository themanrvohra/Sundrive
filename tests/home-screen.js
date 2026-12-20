// Run with CHROMIUM=/path/to/chromium node tests/home-screen.js.
// A disposable browser profile, loopback HTTP and synthetic saves only.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http')
const os=require('node:os'),path=require('node:path'),{chromium}=require('playwright')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
const manifest=read('manifest.webmanifest')
assert.equal(JSON.parse(manifest).orientation,'any','Installed game allows both phone orientations')
assert.equal(read('dist/manifest.webmanifest'),manifest)
const worker=read('sw.js'),oldName='sundrive-flight-v30.1',newName='sundrive-surface-v34.2'
assert.equal(read('dist/sw.js'),worker,'Both production roots install the same worker')
assert(read('dist/index.html').includes('class="version">V34.2<'))
const streets='/vehicles/streets.bin',current=streets+'?v=31'
assert(read('src/actors.js').includes(current.slice(1)),'Traffic must request the versioned model on HTTP(S)')
// The V30 worker had the same network-first shell, but checked suffixes
// against the entire URL. Query-bearing models bypassed that worker.
const legacy=worker.replace(newName,oldName)
 .replace('new URL(r.url).pathname.endsWith', 'r.url.endsWith')
 .replace('.test(new URL(e.request.url).pathname)', '.test(e.request.url)')
assert.notEqual(legacy,worker)
const saves={'sundrive.career.1':JSON.stringify({cash:24987,xp:327,format:1}),
 'sundrive.free.1':JSON.stringify({free:true,car:12}),'sundrive.flight.tilt.1':JSON.stringify({sensitivity:115,invert:false})}
const unrelated=['example-assets-v1','sundrive','example-sundrive-v30']
const title='Sundrive — Coast to Coast'
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
const hits=new Map()
let shellVersion=30,workerVersion=30
const server=http.createServer((req,res)=>{
 const url=req.url
 hits.set(url,(hits.get(url)||0)+1)
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body)}
 if(url==='/sw.js')return send('text/javascript',workerVersion===30?legacy:worker)
 if(url==='/'||url==='/index.html')return send('text/html; charset=utf-8',
  '<!doctype html><meta charset="utf-8"><title>'+title+'</title><link rel="manifest" href="./manifest.webmanifest"><output>V'+shellVersion+'</output>')
 if(url===streets||url===current)return send('application/octet-stream',Buffer.alloc(24576,shellVersion))
 if(url==='/manifest.webmanifest')return send('application/manifest+json',manifest)
 if(url==='/favicon.svg')return send('image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg"/>')
 if(/\.(png|ico)$/.test(url))return send('image/png',png)
 res.writeHead(404);res.end()
})
async function test(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'sundrive-home-'))
 let context,origin
 async function launch(){
  context=await chromium.launchPersistentContext(folder,{executablePath:process.env.CHROMIUM,
   args:['--no-sandbox','--disable-dev-shm-usage'],headless:true,serviceWorkers:'allow',
   isMobile:true,hasTouch:true,viewport:{width:402,height:813}})
 }
 async function pageAt(route,version,controlled=true){
  const p=await context.newPage()
  const response=await p.goto(origin+route,{waitUntil:'domcontentloaded'})
  assert(response.ok())
  assert.equal(response.fromServiceWorker(),controlled)
  assert.equal(await p.title(),title)
  assert.equal(await p.locator('output').textContent(),'V'+version)
  if(controlled)assert.deepEqual(await p.evaluate(()=>({...localStorage})),saves)
  return p
 }
 async function until(p,condition,arg){
  const end=Date.now()+15000
  while(!await p.evaluate(condition,arg)){
   assert(Date.now()<end,'Timed out waiting for '+JSON.stringify(arg))
   await new Promise(resolve=>setTimeout(resolve,40))
  }
 }
 async function ready(p,name){
  await until(p,async name=>{
   const r=await navigator.serviceWorker.getRegistration()
   return navigator.serviceWorker.controller&&r?.active?.state==='activated'&&
    await caches.match('./',{cacheName:name})&&!!await caches.match('./index.html',{cacheName:name})
  },name)
 }
 async function model(p,url,version){
  const result=await p.evaluate(async url=>{
   const r=await fetch(url),bytes=new Uint8Array(await r.arrayBuffer())
   return [r.status,bytes.length,bytes[0],bytes.every(v=>v===bytes[0])]
  },url)
  assert.deepEqual(result,[200,24576,version,true],url)
 }
 async function cached(p,name,url){
  await until(p,async([name,url])=>!!await caches.match(url,{cacheName:name}),[name,url])
 }
 async function verifyCaches(p){
  const names=await p.evaluate(()=>caches.keys())
  assert.deepEqual(names.sort(),[newName,...unrelated].sort())
  for(const name of unrelated)assert.equal(await p.evaluate(async name=>(await caches.match('/marker',{cacheName:name})).text(),name),name)
  assert.equal(await p.evaluate(async url=>!!await caches.match(url),streets),false)
 }
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
  origin='http://127.0.0.1:'+server.address().port
  await launch()
  let p=await pageAt('/',30,false)
  await p.evaluate(async()=>{
   await navigator.serviceWorker.register('./sw.js')
   await navigator.serviceWorker.ready
  })
  await ready(p,oldName)
  await p.evaluate(async({saves,unrelated})=>{
   Object.assign(localStorage,saves)
   for(const name of [...unrelated,'sundrive-legacy-v12','sundrive-aurelia-v31']){
    const cache=await caches.open(name)
    await cache.put('/marker',new Response(name))
   }
  },{saves,unrelated})
  await model(p,streets,30);await cached(p,oldName,streets)
  await p.close()
  // A network-first navigation can already receive V34.2 while V30 is
  // controlling the tab. Keep the old script live until this case is tested.
  shellVersion=32
  p=await pageAt('/',32)
  await model(p,streets,30)
  assert.equal(hits.get(streets),1)
  await model(p,current,32)
  assert.equal(hits.get(current),1)
  assert.equal(await p.evaluate(async url=>!!await caches.match(url),current),false)
  console.log('The V30 controller served cached bare streets and fetched fresh V34.2 bytes for the versioned request.')
  workerVersion=32
  await p.evaluate(async()=>{
   window.oldController=navigator.serviceWorker.controller
   const registration=await navigator.serviceWorker.getRegistration()
   await registration.update()
  })
  await until(p,()=>navigator.serviceWorker.controller&&navigator.serviceWorker.controller!==window.oldController,'controller change')
  await ready(p,newName)
  await verifyCaches(p)
  await model(p,current,32);await cached(p,newName,current)
  assert.equal(hits.get(current),2)
  await model(p,current,32)
  assert.equal(hits.get(current),2)
  await p.close()
  p=await pageAt('/index.html',32)
  await verifyCaches(p)
  console.log('V34.2 took control, retired only old sundrive- caches and retained local saves.')
  // A real browser restart excludes in-memory responses. Shut down the
  // origin too, so even the worker cannot accidentally use a live network.
  await context.close();context=null
  await new Promise(resolve=>server.close(resolve))
  await launch()
  await context.setOffline(true)
  for(const route of ['/','/index.html']){
   p=await pageAt(route,32)
   await verifyCaches(p)
   await model(p,current,32)
   await p.close()
  }
  console.log('Both V34.2 shell URLs, current street data and simulated saves survived a cold offline reopen.')
 }finally{
  await context?.close()
  if(server.listening)server.close()
  fs.rmSync(folder,{recursive:true,force:true})
 }
}
test().catch(error=>{console.error(error);process.exitCode=1})
