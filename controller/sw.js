// Offline shell, restricted to this directory and to the assets listed here.
const key='gameyard-controller-v1.1.1';
const assets=['./','index.html','app.js','core.js','pad.js','ui.js','temporary.js','style.css','edge.js','edge-codec.js','edge.css','alexandria.woff','barlow.woff','gameyard.jpg'];
const allowed=new Set(assets.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key);
 await c.addAll([...allowed].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('gameyard-controller-v')&&k!==key)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!allowed.has(e.request.url))return;
 e.respondWith((async()=>{
  const c=await caches.open(key);
  try{
   const r=await fetch(e.request);
   if(r.ok&&!r.redirected)await c.put(e.request,r.clone());
   return r;
  }catch{ return (await c.match(e.request))||Response.error() }
 })());
});

