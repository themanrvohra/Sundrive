// A network-first shell. Never cache authentication redirects or outside pages.
const cacheName='sundrive-surface-v34.1'
const root=new URL('./',self.location.href)
const assets=['','index.html','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','favicon.ico','favicon.svg'].map(p=>new URL(p,root).href)
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('sundrive-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
 const cache=await caches.open(cacheName)
 // The two shell paths have identical builds. Warm one at a time and
 // stream the second entry from disk instead of downloading the game twice.
 await Promise.allSettled(assets.filter(a=>a!==assets[1]).map(async a=>{
  const r=await fetch(a,{redirect:'error'})
  if(await valid(r))await cache.put(a,r)
 }))
 const shell=await cache.match(assets[0])
 if(shell)await cache.put(assets[1],shell)
})()))
// Read only the bytes needed for format/length checks. Awaiting cancel on
// a tee can deadlock until the other branch starts consuming the response.
async function prefix(r,limit){
 const reader=r.clone().body.getReader(),bytes=new Uint8Array(limit)
 let total=0
 try{
  while(total<limit){
   const {done,value}=await reader.read()
   if(done)break
   const part=value.subarray(0,limit-total)
   bytes.set(part,total);total+=part.length
  }
 }finally{reader.cancel().catch(()=>{})}
 return bytes.subarray(0,total)
}
async function valid(r){
 if(!r.ok||r.redirected||!r.body)return false
 if(r.url.endsWith('.sfx')){
  const header=await prefix(r,4)
  return header[0]===83&&header[1]===70&&header[2]===88&&header[3]===49
 }
 if(new URL(r.url).pathname.endsWith('.sdc')){const bytes=await prefix(r,100001);return bytes.length>100000&&bytes[0]===31&&bytes[1]===139}
 if(new URL(r.url).pathname.endsWith('/coach/driver.js'))return (r.headers.get('Content-Type')||'').includes('javascript')
 if(r.url.endsWith('.uv')){
  // Stream the texture pack into Cache Storage without allocating a second
  // full-size ArrayBuffer. The aircraft decoder checks the header and lengths.
  return r.status===200&&!(r.headers.get('Content-Type')||'').includes('html')
 }
 if(new URL(r.url).pathname.endsWith('.bin'))return (await prefix(r,20001)).byteLength>20000&&!(r.headers.get('Content-Type')||'').includes('html')
 if(!assets.slice(0,2).includes(r.url))return /image|json|manifest/.test(r.headers.get('Content-Type')||'')
 return new TextDecoder().decode(await prefix(r,16384)).includes('<title>Sundrive — Coast to Coast</title>')
}
self.addEventListener('fetch',e=>{
 const model=e.request.url.startsWith(new URL('coach/',root).href)||['vehicles/','aircraft/'].some(path=>e.request.url.startsWith(new URL(path,root).href))&&/\.(bin|uv|webp)$/.test(new URL(e.request.url).pathname)||
  e.request.url.startsWith(new URL('audio/',root).href)&&e.request.url.endsWith('.sfx')
 if(e.request.method!=='GET'||(!model&&!assets.includes(e.request.url)))return
 const download=(async()=>{
  const refresh=e.request.cache==='reload'||e.request.cache==='no-store'
  let cache
  try{cache=await caches.open(cacheName)}catch{}
  if(model&&!refresh&&cache){
   const hit=await cache.match(e.request).catch(()=>null)
   if(hit)return {response:hit}
  }
  try{
   const request=model?e.request:new Request(e.request,{cache:'no-cache'})
   const response=await fetch(request)
   const save=cache&&await valid(response)&&e.request.cache!=='no-store'
   const write=save?cache.put(e.request,response.clone()).catch(()=>{}):null
   return {response,write}
  }catch{
   const fallback=!refresh&&cache&&await cache.match(e.request).catch(()=>null)
   return {response:fallback||Response.error()}
  }
 })()
 e.respondWith(download.then(result=>result.response))
 e.waitUntil(download.then(result=>result.write))
})
