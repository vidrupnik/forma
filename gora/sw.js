const C='vrh-v3',P='vrh-slike';
const CORE=['./','index.html','style.css','app.js','art.js','stickers.js','seed.js','config.js','manifest.json','icon.svg','icon-192.png','fonts/fredoka-latin-wght-normal.woff2','fonts/fredoka-latin-ext-wght-normal.woff2','fonts/geologica-latin-wght-normal.woff2','fonts/geologica-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('vrh-')&&x!==C&&x!==P).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  /* fotografije se ne spreminjajo: najprej iz telefona */
  if(u.hostname==='images.unsplash.com'){e.respondWith(caches.open(P).then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
