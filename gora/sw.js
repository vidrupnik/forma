const C='vrh-v1';
const CORE=['./','index.html','style.css','app.js','art.js','seed.js','config.js','manifest.json','icon.svg','icon-192.png','fonts/fraunces-latin-wght-normal.woff2','fonts/fraunces-latin-ext-wght-normal.woff2','fonts/manrope-latin-wght-normal.woff2','fonts/manrope-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('vrh-')&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request)))});
