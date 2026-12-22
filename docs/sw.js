// Only assets of this project, never resources of other Pages sites on this origin.
const base=self.registration.scope
const prefix='co-nho:'+base+':'
const cacheName=prefix+'dce0f418ab8e5005'
const assets=["app.js","brand.svg","icon-192.png","icon-512.png","index.html","latin400.woff2","latin500.woff2","latin600.woff2","latin700.woff2","layout.css","licenses/BeVietnamPro.txt","licenses/ChessJS.txt","licenses/Chessground.txt","licenses/Lucide.txt","licenses/Stockfish.txt","manifest.webmanifest","pieces.css","stockfish-19-lite-single.js","stockfish-19-lite-single.wasm","style.css","touch.png","vietnamese400.woff2","vietnamese500.woff2","vietnamese600.woff2","vietnamese700.woff2"].map(file=>new URL(file,base).href)
const home=new URL('index.html',base).href
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  // An interrupted download must leave the last working release available.
  await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys()
  await Promise.all(names.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(base))return
 const url=new URL(req.url)
 url.search='';url.hash=''
 const asset=url.href===base?home:url.href
 if(!assets.includes(asset))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const stored=await cache.match(asset)
  if(stored)return stored
  const response=await fetch(asset,{cache:'reload'})
  if(response.ok)await cache.put(asset,response.clone())
  return response
 })())
})
self.addEventListener('message',event=>{
 if(event.data!=='check')return
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  const stored=new Set((await cache.keys()).map(r=>r.url))
  const missing=assets.filter(u=>!stored.has(u))
  if(missing.length)try{await cache.addAll(missing)}catch{event.ports[0].postMessage(false);return}
  event.ports[0].postMessage(true)
 })())
})
