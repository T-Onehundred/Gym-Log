/* BothPlates offline support. Pages load from the network when online (so updates arrive) and from the cache when offline. */
const CACHE='gym-log-v47';
// Exercise pictures have a cache of their own, so an app update doesn't download them all again.
// They are served from it first. If a picture ever changes under the same file name, raise this number.
const GUIDES='gym-log-guides-v1';
const FILES=['./','brand/iron.webp','index.html','manifest.webmanifest?v=22ddefb2ca','icon-32.png?v=22ddefb2ca','icon-maskable.png?v=22ddefb2ca','icon-180.png?v=22ddefb2ca','icon-192.png?v=22ddefb2ca','icon-512.png?v=22ddefb2ca','fonts/barlow-condensed-600.woff2','fonts/barlow-condensed-700.woff2','fonts/barlow-condensed-800.woff2','fonts/barlow-condensed-800-italic.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// Other apps on this GitHub Pages host share the same Cache Storage.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^gym-log-(guides-)?v\d+$/.test(k)&&k!==CACHE&&k!==GUIDES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Network first, so updates arrive. On weak gym signal a request can hang for a long time without failing,
// so after a few seconds the cached copy is served while the network keeps going and refreshes the cache.
const WAIT=4000;
// A full phone can refuse the cache: the picture still shows, it just isn't kept.
async function guide(r){
 const c=await caches.open(GUIDES).catch(()=>null),kept=c&&await c.match(r.url,{ignoreVary:true}).catch(()=>null);
 if(kept)return kept;
 const res=await fetch(r);
 if(c&&res.status===200)await c.put(r.url,res.clone()).catch(()=>{});
 return res;
}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.url.startsWith(new URL('guides/',self.registration.scope).href)){e.respondWith(guide(r));return}
 const cached=()=>caches.open(CACHE).then(async c=>await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?c.match('index.html'):undefined));
 const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();return caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{}).then(()=>res)}return res});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(new Promise(done=>{let sent=false,t=0;const send=x=>{if(!sent&&x){sent=true;clearTimeout(t);done(x)}};
  t=setTimeout(()=>cached().then(send,()=>{}),WAIT);
  net.then(send,()=>cached().then(m=>send(m||Response.error()),()=>send(Response.error())));
 }));
});
