// A network-first shell. Never cache authentication redirects or outside pages.
const cacheName='sundrive-islands-v23'
const root=new URL('./',self.location.href)
const assets=['','index.html','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','favicon.ico','favicon.svg'].map(p=>new URL(p,root).href)
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('sundrive-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
 const cache=await caches.open(cacheName)
 await Promise.allSettled(assets.map(async a=>{const r=await fetch(a,{redirect:'error'});if(await valid(r))await cache.put(a,r)}))
})()))
async function valid(r){
 if(!r.ok||r.redirected)return false
 if(!assets.slice(0,2).includes(r.url))return /image|json|manifest/.test(r.headers.get('Content-Type')||'')
 return (await r.clone().text()).includes('<title>Sundrive — Coast to Coast</title>')
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!assets.includes(e.request.url))return
 e.respondWith((async()=>{
  try{
   const r=await fetch(e.request)
   if(await valid(r))try{await (await caches.open(cacheName)).put(e.request,r.clone())}catch{}
   return r
  }catch{return await caches.match(e.request)||Response.error()}
 })())
})
