/* BothPlates offline support. Pages load from the network when online (so updates arrive) and from the cache when offline. */
const CACHE='gym-log-v48';
// Exercise pictures have a cache of their own, so an app update doesn't download them all again.
// They are served from it first. If a picture ever changes under the same file name, raise this number.
const GUIDES='gym-log-guides-v1';
// The pictures of the gym. Same idea: kept apart, served from the cache first. Raise the number when one changes under the same name.
const NIGHT='gym-log-night-v1';
const ROOM=['bench-depth.png','bench-off.webp','bench.webp','board.webp','cabinet.webp','clamp.webp','curl-depth.png','curl-off.webp','curl.webp','dbside.webp','hack2-depth.png','hack2-off.webp','hack2.webp','hall-off.webp','hall.webp','incline-depth.png','incline-off.webp','incline.webp','item-camera.webp','item-chat.webp','item-clock.webp','item-gear.webp','item-heart.webp','item-meals.webp','item-medal.webp','item-plan.webp','item-plates.webp','item-progress.webp','item-scan.webp','item-timer.webp','item-today.webp','item-trophy.webp','locker.webp','mirror-off.webp','mirror.webp','pin.webp','plan-arms.webp','plan-blank.webp','plan-legs.webp','plan-off.webp','plan-pull.webp','plan-push.webp','plan-upper.webp','plate-ink20.webp','plate.webp','rail-led.webp','rail-row.webp','rail-row1.webp','rail-top.webp','selrail.webp','shelf-full.webp','shelf.webp','side1.25.webp','side10.webp','side15.webp','side2.5.webp','side20.webp','side25.webp','side5.webp','sidebar.webp','slab-deep1.webp','slab-deep2.webp','slab-deep3.webp','slab-thin1.webp','slab-thin2.webp','slab-thin3.webp','tower-depth.png','tower-off.webp','tower.webp'];
const FILES=['./','fonts/barlow-500.woff2','fonts/barlow-600.woff2','fonts/barlow-700.woff2','brand/iron.webp','index.html','manifest.webmanifest?v=22ddefb2ca','icon-32.png?v=22ddefb2ca','icon-maskable.png?v=22ddefb2ca','icon-180.png?v=22ddefb2ca','icon-192.png?v=22ddefb2ca','icon-512.png?v=22ddefb2ca','fonts/barlow-condensed-600.woff2','fonts/barlow-condensed-700.woff2','fonts/barlow-condensed-800.woff2','fonts/barlow-condensed-800-italic.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));
 // Weak signal must not hold up the update, so the gym's pictures are fetched on the side, one by one.
 e.waitUntil(caches.open(NIGHT).then(async c=>{for(const f of ROOM)if(!await c.match('night/'+f))await c.add('night/'+f).catch(()=>{})}).catch(()=>{}))});
// Other apps on this GitHub Pages host share the same Cache Storage.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^gym-log-(guides-|night-)?v\d+$/.test(k)&&k!==CACHE&&k!==GUIDES&&k!==NIGHT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Network first, so updates arrive. On weak gym signal a request can hang for a long time without failing,
// so after a few seconds the cached copy is served while the network keeps going and refreshes the cache.
const WAIT=4000;
// A full phone can refuse the cache: the picture still shows, it just isn't kept.
async function guide(r,box=GUIDES){
 const c=await caches.open(box).catch(()=>null),kept=c&&await c.match(r.url,{ignoreVary:true}).catch(()=>null);
 if(kept)return kept;
 const res=await fetch(r);
 if(c&&res.status===200)await c.put(r.url,res.clone()).catch(()=>{});
 return res;
}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.url.startsWith(new URL('guides/',self.registration.scope).href)){e.respondWith(guide(r));return}
 if(r.url.startsWith(new URL('night/',self.registration.scope).href)){e.respondWith(guide(r,NIGHT));return}
 const cached=()=>caches.open(CACHE).then(async c=>await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?c.match('index.html'):undefined));
 const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();return caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{}).then(()=>res)}return res});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(new Promise(done=>{let sent=false,t=0;const send=x=>{if(!sent&&x){sent=true;clearTimeout(t);done(x)}};
  t=setTimeout(()=>cached().then(send,()=>{}),WAIT);
  net.then(send,()=>cached().then(m=>send(m||Response.error()),()=>send(Response.error())));
 }));
});
