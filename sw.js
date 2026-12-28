/* BothPlates offline support. The app opens from the copy on the phone, so it is there at once, with or without signal. GitHub is asked for a newer one on the side. */
const CACHE='gym-log-v91';
// Exercise pictures have a cache of their own, so an app update doesn't download them all again.
// They are served from it first. If a picture ever changes under the same file name, raise this number.
const GUIDES='gym-log-guides-v2';
// The pictures of the gym. Same idea: kept apart, served from the cache first. Raise the number when one changes under the same name.
// The app has one look, icy blue. Colours could once be picked, so a phone may still hold pictures of other sets: keep() clears those out.
const NIGHT='gym-log-night-v1',SET='night-ice/';
// The medals. The two small sheets are kept straight away, so the cabinet works offline. A full size medal is kept the first time it is taken out.
const MEDALS='gym-log-medals-v1',SHEETS=['medals/small-n.webp','medals/small-m.webp'];
// What draws the route maps. The version is in the folder's name, so it never changes there.
const MAP='gym-log-map-v1';
// What finds the person in a photo, 6 MB. Kept the first time a photo or a scan is cut out. Raise the number if a file in body/cut/ ever changes.
const CUT='gym-log-cut-v1';
// The film of a first workout. Kept the first time it is watched. Its address carries a number that goes up when it is filmed again.
const TOUR='gym-log-tour-v1';
const ROOM=['bench-depth.png','bench-off.webp','bench.webp','bike-00.webp','bike-01.webp','bike-02.webp','bike-03.webp','bike-04.webp','bike-05.webp','bike-06.webp','bike-07.webp','bike-08.webp','bike-09.webp','bike-10.webp','bike-11.webp','bike-12.webp','bike-13.webp','bike-14.webp','bike-15.webp','bike-16.webp','bike-17.webp','bike-18.webp','bike-19.webp','bikeF-00.webp','bikeF-01.webp','bikeF-02.webp','bikeF-03.webp','bikeF-04.webp','bikeF-05.webp','bikeF-06.webp','bikeF-07.webp','bikeF-08.webp','bikeF-09.webp','bikeF-10.webp','bikeF-11.webp','bikeF-12.webp','bikeF-13.webp','bikeF-14.webp','bikeF-15.webp','bikeF-16.webp','bikeF-17.webp','bikeF-18.webp','bikeF-19.webp','board.webp','cabinet.webp','clamp.webp','curl-depth.png','curl-off.webp','curl.webp','dbside.webp','dummy-00.webp','dummy-01.webp','dummy-02.webp','dummy-03.webp','dummy-04.webp','dummy-05.webp','dummy-06.webp','dummy-07.webp','dummy-08.webp','dummy-09.webp','dummy-10.webp','dummy-11.webp','dummy-12.webp','dummy-13.webp','dummy-14.webp','dummy-15.webp','dummy-16.webp','dummy-17.webp','dummy-18.webp','dummy-19.webp','dummy-20.webp','dummy-21.webp','dummy-22.webp','dummy-23.webp','dummy-24.webp','dummy-25.webp','dummy-26.webp','dummy-27.webp','dummy-28.webp','dummy-29.webp','dummy-30.webp','dummy-31.webp','dummy-32.webp','dummy-33.webp','dummy-34.webp','dummy-35.webp','dummyF-00.webp','dummyF-01.webp','dummyF-02.webp','dummyF-03.webp','dummyF-04.webp','dummyF-05.webp','dummyF-06.webp','dummyF-07.webp','dummyF-08.webp','dummyF-09.webp','dummyF-10.webp','dummyF-11.webp','dummyF-12.webp','dummyF-13.webp','dummyF-14.webp','dummyF-15.webp','dummyF-16.webp','dummyF-17.webp','dummyF-18.webp','dummyF-19.webp','dummyF-20.webp','dummyF-21.webp','dummyF-22.webp','dummyF-23.webp','dummyF-24.webp','dummyF-25.webp','dummyF-26.webp','dummyF-27.webp','dummyF-28.webp','dummyF-29.webp','dummyF-30.webp','dummyF-31.webp','dummyF-32.webp','dummyF-33.webp','dummyF-34.webp','dummyF-35.webp','hack2-depth.png','hack2-off.webp','hack2.webp','hall-off.webp','hall.webp','hook-back2.webp','hook-cast.webp','hook-front2.webp','incline-depth.png','incline-off.webp','incline.webp','item-meals.webp','item-plates.webp','lamp-off.webp','lamp-on.webp','lane-off.webp','lane-on.webp','locker.webp','mirror-off.webp','mirror.webp','nav-base.webp','nav-hub-on.webp','nav-hub.webp','nav-key-lit.webp','nav-key.webp','pin.webp','plan-arms.webp','plan-blank.webp','plan-legs.webp','plan-off.webp','plan-pull.webp','plan-push.webp','plan-upper.webp','plate-ink20.webp','plate.webp','press-frame.webp','press-head.webp','rail-bar1.webp','rail-led.webp','rail-plain.webp','rail-row.webp','rail-row1.webp','rail-top.webp','rail-up.webp','row-00.webp','row-01.webp','row-02.webp','row-03.webp','row-04.webp','row-05.webp','row-06.webp','row-07.webp','row-08.webp','row-09.webp','row-10.webp','row-11.webp','row-12.webp','row-13.webp','row-14.webp','row-15.webp','row-16.webp','row-17.webp','row-18.webp','row-19.webp','row-20.webp','row-21.webp','row-22.webp','row-23.webp','rowF-00.webp','rowF-01.webp','rowF-02.webp','rowF-03.webp','rowF-04.webp','rowF-05.webp','rowF-06.webp','rowF-07.webp','rowF-08.webp','rowF-09.webp','rowF-10.webp','rowF-11.webp','rowF-12.webp','rowF-13.webp','rowF-14.webp','rowF-15.webp','rowF-16.webp','rowF-17.webp','rowF-18.webp','rowF-19.webp','rowF-20.webp','rowF-21.webp','rowF-22.webp','rowF-23.webp','run-00.webp','run-01.webp','run-02.webp','run-03.webp','run-04.webp','run-05.webp','run-06.webp','run-07.webp','run-08.webp','run-09.webp','run-10.webp','run-11.webp','run-12.webp','run-13.webp','run-14.webp','run-15.webp','run-16.webp','run-17.webp','run-18.webp','run-19.webp','runF-00.webp','runF-01.webp','runF-02.webp','runF-03.webp','runF-04.webp','runF-05.webp','runF-06.webp','runF-07.webp','runF-08.webp','runF-09.webp','runF-10.webp','runF-11.webp','runF-12.webp','runF-13.webp','runF-14.webp','runF-15.webp','runF-16.webp','runF-17.webp','runF-18.webp','runF-19.webp','selrail.webp','shelf-full.webp','shelf.webp','side1.25.webp','side10.webp','side15.webp','side2.5.webp','side20.webp','side25.webp','side5.webp','sidebar.webp','slab-deep1.webp','slab-deep2.webp','slab-deep3.webp','slab-thin1.webp','slab-thin2.webp','slab-thin3.webp','studio.webp','tool-awards.webp','tool-bests.webp','tool-cardio.webp','tool-coach.webp','tool-hist.webp','tool-home.webp','tool-meals.webp','tool-photos.webp','tool-plan.webp','tool-plates.webp','tool-prog.webp','tool-scans.webp','tool-set.webp','tool-shades2.webp','tool-timer.webp','tower-depth.png','tower-off.webp','tower.webp','tread.webp','walk-00.webp','walk-01.webp','walk-02.webp','walk-03.webp','walk-04.webp','walk-05.webp','walk-06.webp','walk-07.webp','walk-08.webp','walk-09.webp','walk-10.webp','walk-11.webp','walk-12.webp','walk-13.webp','walk-14.webp','walk-15.webp','walk-16.webp','walk-17.webp','walk-18.webp','walk-19.webp','walkF-00.webp','walkF-01.webp','walkF-02.webp','walkF-03.webp','walkF-04.webp','walkF-05.webp','walkF-06.webp','walkF-07.webp','walkF-08.webp','walkF-09.webp','walkF-10.webp','walkF-11.webp','walkF-12.webp','walkF-13.webp','walkF-14.webp','walkF-15.webp','walkF-16.webp','walkF-17.webp','walkF-18.webp','walkF-19.webp','wall-bench.webp','wall-curl.webp','wall-hack2.webp','wall-incline.webp','wall-tower.webp'];
const FILES=['./','tutorial/steps.json','fonts/barlow-500.woff2','fonts/barlow-600.woff2','fonts/barlow-700.woff2','cards/gym.webp','cards/run.webp','index.html','food/uk.json','food/scan.js','body/body.js','body/matte.js','body/solid.js','body/body.css','body/cut/LICENSE.txt','credits.html','food/zxing-LICENSE.txt','fonts/OFL.txt','manifest.webmanifest?v=3395323961','icon-32.png?v=3395323961','icon-maskable.png?v=3395323961','icon-180.png?v=3395323961','icon-192.png?v=3395323961','icon-512.png?v=3395323961','fonts/barlow-condensed-600.woff2','fonts/barlow-condensed-700.woff2','fonts/barlow-condensed-800.woff2','fonts/barlow-condensed-800-italic.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// Weak signal must not hold anything up, so the pictures are fetched on the side, one by one. The start lights are the green ones, from night/.
const at=f=>(f.startsWith('lamp-')?'night/':SET)+f;
async function keep(){
 const c=await caches.open(NIGHT),want=new Set(ROOM.map(f=>new URL(at(f),self.registration.scope).href));
 for(const u of want)if(!await c.match(u))await c.add(u).catch(()=>{});
 for(const r of await c.keys())if(!want.has(r.url.split('?')[0]))await c.delete(r);
 const md=await caches.open(MEDALS);for(const f of SHEETS){const u=new URL(f,self.registration.scope).href;if(!await md.match(u))await md.add(u).catch(()=>{})}
 // the exercise pictures of the other sets can go too
 const g=await caches.open(GUIDES),mine=new URL('guides-ice/',self.registration.scope).href;
 for(const r of await g.keys())if(!r.url.startsWith(mine))await g.delete(r);
}
self.addEventListener('message',e=>{if(e.data&&e.data.pics)e.waitUntil(keep().catch(()=>{}))});
// Other apps on this GitHub Pages host share the same Cache Storage.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^gym-log-(guides-|night-|medals-|tour-|map-|cut-)?v\d+$/.test(k)&&k!==CACHE&&k!==GUIDES&&k!==NIGHT&&k!==MEDALS&&k!==MAP&&k!==TOUR&&k!==CUT).map(k=>caches.delete(k)))).then(()=>caches.keys()).then(async ks=>{if(!ks.includes(NIGHT))return;const c=await caches.open(NIGHT);for(const r of await c.keys())if(!ROOM.includes(decodeURIComponent(r.url.split('/').pop().split('?')[0])))await c.delete(r)}).catch(()=>{}).then(()=>self.clients.claim()))});
// Everything else: network first, so updates arrive. On weak gym signal a request can hang for a long time without failing,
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
// Safari asks for a video in pieces, and won't play one that comes back whole. A kept one is cut up here.
async function film(r){
 const m=/^bytes=(\d+)-(\d*)$/.exec(r.headers.get('range')||'');if(!m)return guide(r,TOUR);
 const kept=await caches.open(TOUR).then(c=>c.match(r.url,{ignoreVary:true})).catch(()=>null);if(!kept)return fetch(r);
 const b=await kept.blob(),from=+m[1],to=Math.min(m[2]?+m[2]:b.size-1,b.size-1);if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.size}});
 return new Response(b.slice(from,to+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(to-from+1),'Content-Range':`bytes ${from}-${to}/${b.size}`}});
}
async function here(e,r){
 const page=r.mode==='navigate',c=await caches.open(CACHE).catch(()=>null),kept=c&&await c.match(r,{ignoreSearch:true}).catch(()=>null);
 if(kept&&!page)return kept;
 // GitHub lets a phone keep the page for ten minutes. Always ask whether it changed, or an update only shows one start later. Kept under its plain address, whatever was behind the question mark.
 const net=(r.mode==='navigate'?fetch(r.url,{cache:'no-cache',credentials:'same-origin',redirect:'manual'}):fetch(r)).then(res=>{if(res.ok&&c){const cp=res.clone();return c.put(r.url.split(/[?#]/)[0],cp).catch(()=>{}).then(()=>res)}return res});
 if(kept){e.waitUntil(net.catch(()=>{}));return kept}
 return net.catch(async()=>page&&c&&await c.match('index.html').catch(()=>null)||Response.error());
}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.cache==='no-store'||new URL(r.url).origin!==location.origin)return;
 if(r.url.startsWith(new URL('guides-ice/',self.registration.scope).href)){e.respondWith(guide(r));return}
 if([SET,'night/'].some(d=>r.url.startsWith(new URL(d,self.registration.scope).href))){e.respondWith(guide(r,NIGHT));return}
 if(r.url.startsWith(new URL('medals/',self.registration.scope).href)){e.respondWith(guide(r,MEDALS));return}
 if(r.url.startsWith(new URL('map/',self.registration.scope).href)){e.respondWith(guide(r,MAP));return}
 if(r.url.startsWith(new URL('body/cut/',self.registration.scope).href)){e.respondWith(guide(r,CUT));return}
 if(/\/tutorial\/[\w-]+\.(mp4|webp)$/.test(new URL(r.url).pathname)){e.respondWith(film(r));return}
 // The page and its lettering come straight from the phone. Waiting for GitHub first meant a white screen each time the app was opened: a second on good signal, more than four on bad.
 // A newer page is fetched behind it and is there the next time, and the app itself offers it straight away (fresh, in index.html).
 if(r.mode==='navigate'||/\/fonts\/[\w-]+\.woff2$/.test(new URL(r.url).pathname)){e.respondWith(here(e,r));return}
 const cached=()=>caches.open(CACHE).then(async c=>c.match(r,{ignoreSearch:true}));
 const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();return caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{}).then(()=>res)}return res});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(new Promise(done=>{let sent=false,t=0;const send=x=>{if(!sent&&x){sent=true;clearTimeout(t);done(x)}};
  t=setTimeout(()=>cached().then(send,()=>{}),WAIT);
  net.then(send,()=>cached().then(m=>send(m||Response.error()),()=>send(Response.error())));
 }));
});
