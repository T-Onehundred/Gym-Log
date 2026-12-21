/* BothPlates offline support. Pages load from the network when online (so updates arrive) and from the cache when offline. */
const CACHE='gym-log-v19';
const FILES=['./','index.html','manifest.webmanifest?v=8','icon-180.png?v=4','icon-192.png?v=4','icon-512.png?v=4','fonts/barlow-condensed-600.woff2','fonts/barlow-condensed-700.woff2','fonts/barlow-condensed-800.woff2','fonts/barlow-condensed-800-italic.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// Other apps on this GitHub Pages host share the same Cache Storage.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^gym-log-v\d+$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.open(CACHE).then(async c=>await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?c.match('index.html'):Response.error()))))});
