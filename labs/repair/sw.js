// The scope is /labs/repair/ only. Cache the published tools, never job content.
const release='gameyard-repair-web-1.1.0-r1';
const base=self.registration.scope;
const files=['./','base.css','workshop.css','workshop.js','measure.js','diodes.js','microscope.js','landmarks.js','references.js','REPAIR-NOTICES.txt','edm010-top.webp','edm010-bottom.webp','hdmi-edm010.webp','../gameyard.jpg','../alexandria.woff','../barlow.woff'];
const allowed=new Set(files.map(name=>new URL(name,base).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(release);
 await cache.addAll(Array.from(allowed,url=>new Request(url,{cache:'reload',credentials:'omit'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('gameyard-repair-web-')&&key!==release)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);
 if(u.origin!==self.location.origin)return;
 if(event.request.mode==='navigate'&&(u.pathname===new URL(base).pathname||u.href.split('?')[0]===base+'index.html'))u.href=base;
 if(!allowed.has(u.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(release);
  const hit=await cache.match(u.href);
  if(hit)return hit;
  const live=await fetch(event.request);
  if(live.ok&&!live.redirected)event.waitUntil(cache.put(u.href,live.clone()).catch(()=>{}));
  return live;
 })());
});
