/* 360 scans on a turntable and as a stack of plates; progress photos from a booth and in a steamed-up mirror.
   index.html loads this the first time either section opens, and hands over its own tools (X) and a way to the saved pictures (api).
   If it can't be loaded, or a picture can't be cut out, the older screens in index.html are still there and still work.
   Nothing here leaves the phone. The cut-outs are kept in a database of their own and can always be made again. */
window.BODY=(X,api)=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s),{nClamp:clamp}=X,IC={play:'<path d="M8 5.200v13.600L19 12z" fill="currentColor" stroke="none"/>',twin:'<circle cx="8" cy="5.600" r="2.400"/><path d="M4.500 20v-8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2"/><circle cx="16" cy="5.600" r="2.400"/><path d="M12.500 20v-8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v8"/>',cam:'<path d="M4 8h3.500l1.500-2.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.200" r="3.400"/>',back:'<path d="m14.500 5-7 7 7 7"/>',steam:'<path d="M7 20c-2-2.500 2-4.500 0-7.500S9 7.500 7 4M12 20c-2-2.500 2-4.500 0-7.500s2-5 0-8.500M17 20c-2-2.500 2-4.500 0-7.500s2-5 0-8.500"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',stack:'<path d="M6 5h12M4 9.700h16M5 14.300h14M7 19h10"/>'},
 svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const day=(d,o={day:"numeric",month:"short"})=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",o).replace("Sept","Sep"),near=(a,b)=>Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/864e5);
// dates from another year carry it, so two Decembers can't be mixed up
const name=(d,all)=>new Set(all.map(x=>x.slice(0,4))).size>1?day(d,{day:"numeric",month:"short",year:"2-digit"}):day(d);
const since=(a,b)=>{const n=near(a,b);return n<=0?"Where you started":n<14?n+(n===1?" day in":" days in"):Math.round(n/7)+" weeks in"};
const POSES=["Front","Side","Back"],SIDES=["Front","Left side","Back","Right side"];
const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c},wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---- a small store for the cut-outs ---- */
const DBN="gym-log.cuts:"+api.base;
const db=(mode,run)=>new Promise((ok,no)=>{const o=indexedDB.open(DBN,1);o.onupgradeneeded=()=>o.result.createObjectStore("cuts");o.onerror=()=>no(o.error);o.onblocked=()=>no(Error("Blocked"));o.onsuccess=()=>{const d=o.result;d.onversionchange=()=>d.close();try{const t=d.transaction("cuts",mode);let r;t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onabort=()=>{d.close();no(t.error||Error("Cancelled"))};r=run(t.objectStore("cuts"))}catch(e){d.close();no(e)}}});
const kept=k=>db("readonly",s=>s.get(k)).catch(()=>null),keep=(k,v)=>db("readwrite",s=>s.put(v,k)).catch(()=>{}),drop=k=>db("readwrite",s=>s.delete(k)).catch(()=>{});

/* ---- finding the person ---- */
let model=null;
function finder(){
 return model||(model=(async()=>{
  if(!window.SelfieSegmentation)await new Promise((ok,no)=>{const s=document.createElement("script");s.src="body/cut/selfie_segmentation.js";s.onload=ok;s.onerror=()=>{s.remove();no(Error("model"))};document.head.append(s)});
  const m=new window.SelfieSegmentation({locateFile:f=>"body/cut/"+f});m.setOptions({modelSelection:0,selfieMode:false});let out=null;m.onResults(r=>{out=r.segmentationMask});await m.initialize();
  let line=Promise.resolve();const read=canvas(8,8).getContext("2d",{willReadFrequently:true});
  // every picture goes in at one size, on one canvas. The model shrinks them all to the same square anyway, and it runs dry without a word,
  // handing back empty masks, once it has been shown about nine different sizes
  const src=canvas(512,512),sg=src.getContext("2d",{willReadFrequently:true});sg.imageSmoothingQuality="high";
  // one picture at a time. Gives a rough mask, 0 to 255, for the box asked about; everything outside it is empty
  return {look:(c,b)=>{const run=line.then(async()=>{const w=c.width,h=c.height,q=b||{x:0,y:0,w,h};sg.drawImage(c,q.x,q.y,q.w,q.h,0,0,512,512);out=null;await m.send({image:src});if(!out)throw Error("mask");
    if(read.canvas.width!==w||read.canvas.height!==h){read.canvas.width=w;read.canvas.height=h}read.clearRect(0,0,w,h);read.drawImage(out,q.x,q.y,q.w,q.h);const d=read.getImageData(0,0,w,h).data,M=new Uint8Array(w*h);for(let i=0;i<M.length;i++)M[i]=d[i*4]?d[i*4+3]:0;return M});line=run.catch(()=>{});return run}}
 })().catch(e=>{model=null;throw e}));
}
const around=(b,w,h)=>{const px=Math.round((b.y1-b.y0)*.07)+8,x=Math.max(0,b.x0-px),y=Math.max(0,b.y0-px);return {x,y,w:Math.min(w,b.x1+px)-x,h:Math.min(h,b.y1+px)-y}};
/* only the see-through part is saved, as a small picture. The photo itself is never copied. The very edge is a mix of you and the wall, so it is
   drawn in by a hair, or a pale room would leave a pale outline. Measuring uses the edge as it was */
async function maskFile(A,w,h){const c=canvas(w,h),g=c.getContext("2d",{willReadFrequently:true}),d=g.createImageData(w,h);let there=0;for(let i=0;i<A.length;i++){const a=Math.max(0,Math.min(255,(A[i]-96)*1.75));d.data[i*4+3]=a;there+=a}
 // browsers have been seen saving an empty picture here without a word, and an empty mask would stay empty for good. So look at what was saved.
 for(let go=0;go<3;go++){g.putImageData(d,0,0);const b=await new Promise(r=>c.toBlob(r,"image/png"));if(!b)continue;const im=await X.TWEEN.open(b).catch(()=>null);if(!im)continue;peek.clearRect(0,0,64,64);peek.drawImage(im,0,0,64,64);done(im);const q=peek.getImageData(0,0,64,64).data;let n=0;for(let i=3;i<q.length;i+=4)n+=q[i];if(!there||Math.abs(n/4096-there/A.length)<there/A.length*.3+1){c.width=c.height=1;return b.arrayBuffer()}await wait(30)}
 throw Error("mask file")}
const peek=canvas(64,64).getContext("2d",{willReadFrequently:true});
const png=a=>X.TWEEN.open(new Blob([a],{type:"image/png"}));
const done=im=>im.close?.();
/* stands the person on a fixed mark: head and soles always on the same two lines, whoever took the picture from wherever */
function stand(im,mask,w,h,b,mid,W,H){
 const cut=canvas(w,h),g=cut.getContext("2d");g.drawImage(im,0,0,w,h);g.globalCompositeOperation="destination-in";g.drawImage(mask,0,0,w,h);
 const k=SOLID.TALL*SOLID.PPM/SOLID.FH*H/(b.y1-b.y0),o=canvas(W,H),q=o.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(cut,W/2-mid*k,SOLID.HEAD/SOLID.FH*H-b.y0*k,w*k,h*k);cut.width=cut.height=1;return o}

/* ---- one photo, cut out: 520 by 1240, or null when nobody could be found ---- */
const PIC=new Map;let picLine=Promise.resolve();
const photoCut=row=>{const k="p"+row.id;let p=PIC.get(k);if(!p){p=picLine.then(()=>onePhoto(row,k));picLine=p.catch(()=>{});PIC.set(k,p);p.catch(()=>PIC.delete(k));if(PIC.size>26)PIC.delete(PIC.keys().next().value)}return p};
async function onePhoto(row,k){
 let s=await kept(k);if(s?.none)return null;const im=await X.TWEEN.open(await api.full(row.id)),iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
 if(!s){const q=Math.min(1,1100/Math.max(iw,ih)),w=Math.round(iw*q),h=Math.round(ih*q),c=canvas(w,h),g=c.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0,w,h);const f=await finder();let m=await f.look(c),b=MATTE.box(m,w,h);
  if(!b||b.y1-b.y0<h*.2){done(im);await keep(k,{none:1});return null}
  m=await f.look(c,around(b,w,h));const A=MATTE.refine(g.getImageData(0,0,w,h).data,m,w,h,null);b=MATTE.box(A,w,h);if(!b)throw Error("lost them");s={v:1,w,h,b,mask:await maskFile(A,w,h)};await keep(k,s)}
 const ma=await png(s.mask),o=stand(im,ma,s.w,s.h,s.b,(s.b.x0+s.b.x1)/2,520,1240);done(im);done(ma);o.at={cx:(s.b.x0+s.b.x1)/2/s.w,y0:s.b.y0/s.h,y1:s.b.y1/s.h,ar:s.w/s.h};return o}

/* A phone filming upright sees about 62 degrees from top to bottom. Being a few degrees out moves a reading by a centimetre at most. */
const FOV=62;
/* ---- one scan, cut out: masks for every picture, and what the measuring needs ---- */
const SC=new Map;let scanLine=Promise.resolve();
const scanCut=(row,tell)=>{const k="s"+row.id;let p=SC.get(k);if(!p){p={tell:new Set,made:null};p.made=scanLine.then(()=>oneScan(row,k,(a,b)=>p.tell.forEach(f=>f(a,b))));scanLine=p.made.catch(()=>{});SC.set(k,p);p.made.catch(()=>SC.delete(k))}if(tell)p.tell.add(tell);return p.made};
let busyTouch=0;addEventListener("pointermove",()=>{busyTouch=performance.now()},{passive:true});
const breathe=async()=>{do await wait(performance.now()-busyTouch<500?160:0);while(performance.now()-busyTouch<500)};
async function oneScan(row,k,tell){
 const files=await api.frames(row.id),n=files.length;let s=await kept(k);
 if(!s||s.v!==2||s.masks.length!==n){
  const f=await finder(),first=await X.TWEEN.open(files[0]),w=first.naturalWidth||first.width,h=first.naturalHeight||first.height;done(first);const c=canvas(w,h),g=c.getContext("2d",{willReadFrequently:true}),room=MATTE.room(w,h),all=n+36+18;let u=null;
  const show=async i=>{const im=await X.TWEEN.open(files[i]);g.drawImage(im,0,0,w,h);done(im)};
  // first time round: roughly where they are, and the room behind them
  const step=Math.max(1,Math.round(n/36)),looks=[];for(let i=0;i<n;i+=step){await show(i);const m=await f.look(c),b=MATTE.box(m,w,h);room.add(g.getImageData(0,0,w,h).data,m);if(b&&b.y1-b.y0>h*.2){looks.push(b);u=u?{x0:Math.min(u.x0,b.x0),x1:Math.max(u.x1,b.x1),y0:Math.min(u.y0,b.y0),y1:Math.max(u.y1,b.y1)}:{...b}}tell(looks.length,all);await breathe()}
  if(looks.length<n/step*.7)throw Error("nobody");
  // second time: close in, then settle the edges against the empty room
  const back=room.done(),near_=around(u,w,h),masks=[],boxes=[],R=[];for(let i=0;i<n;i++){await show(i);const m=await f.look(c,near_),A=MATTE.refine(g.getImageData(0,0,w,h).data,m,w,h,back);boxes.push(MATTE.box(A,w,h));R.push(SOLID.read(A,w,h));masks.push(await maskFile(A,w,h));tell(36+i+1,all);await breathe()}
  const mid=a=>{a=a.filter(v=>v!=null).sort((p,q)=>p-q);return a[a.length>>1]},y0=mid(boxes.map(b=>b?.y0)),y1=mid(boxes.map(b=>b?.y1)),x=mid(boxes.map(b=>b&&(b.x0+b.x1)/2)),L=R.map(r=>SOLID.place(r,y0,y1,x));
  // nobody turns at one steady speed: work out how far round each picture really is, so two scans can stand at the same angle
  const as={...row,n},was=Array.from({length:n},(_,i)=>as.at?as.at[i]:i/n),ang=was.map((_,i)=>X.SPIN.angle(as,i));let t=performance.now();
  const q=await SOLID.solve({ang,L,...SOLID.stood(h/2-y0,y1-h/2,h/2/Math.tan(FOV/2*Math.PI/180))},p=>tell(36+n+18*p,all),async()=>{if(performance.now()-t>12){await breathe();t=performance.now()}});
  const at=was.map((v,i)=>v+(row.dir||1)*(q.ang[i]-ang[i])/360);for(let i=1;i<n;i++)at[i]=Math.max(at[i],at[i-1]+1e-4);if(at[n-1]>.9995||q.miss>.03)at.splice(0,n,...was);
  s={v:2,w,h,y0,y1,x,masks,L,at,slide:q.slide,tip:q.tip,miss:q.miss};await keep(k,s);
 }
 const turned={...row,n,at:s.at},ang=s.at.map((_,i)=>X.SPIN.angle(turned,i));
 const b={y0:s.y0,y1:s.y1},frame=async i=>{const [im,ma]=await Promise.all([X.TWEEN.open(files[i]),png(s.masks[i])]),o=stand(im,ma,s.w,s.h,b,s.x,SOLID.FW,SOLID.FH);done(im);done(ma);return o};
 return {row,n,ang,s,b,frame,where:deg=>X.SPIN.where(turned,deg),at:deg=>X.SPIN.at(turned,deg)}}
/* something that turns smoothly, made from the app's own in-between pictures */
const turning=(c,ready,keepN=9)=>{const t=X.TWEEN(c.n,i=>c.frame(i),{keep:keepN,ready});return {draw:(g,deg,x,y,w,h,a)=>t.draw(g,c.where(deg),x,y,w,h,a),stop:()=>t.stop()}};
/* the shape itself, from the outlines kept with the cut-out */
const solids=new Map;
function solid(c){const k=c.row.id+"|"+c.row.front+"|"+c.row.dir;let p=solids.get(k);if(!p){let t=performance.now();const s=c.s;solids.set(k,p=SOLID.build({ang:c.ang,L:s.L,slide:s.slide,...SOLID.stood(s.h/2-s.y0,s.y1-s.h/2,s.h/2/Math.tan(FOV/2*Math.PI/180),s.tip)},async()=>{if(performance.now()-t>9){await wait(0);t=performance.now()}}));p.catch(()=>solids.delete(k))}return p}

/* ---- shared by the screens ---- */
function surface(el,sel,onsize){const c=$(sel,el),o={c,W:0,H:0,d:1};const fit=()=>{if(!c.offsetWidth||c.offsetHeight<200)return; /* still being laid out */o.d=Math.min(2.5,Math.max(1.5,devicePixelRatio||2));o.W=c.offsetWidth;o.H=c.offsetHeight;const w=Math.round(o.W*o.d),h=Math.round(o.H*o.d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}onsize?.(o)};fit();o.ro=new ResizeObserver(fit);o.ro.observe(c);return o}
const loop=(el,fn)=>{let last=0;const f=t=>{if(!el.isConnected)return;const dt=last?Math.min(.05,(t-last)/1000):.016;last=t;if(!document.hidden)fn(dt,t/1000);requestAnimationFrame(f)};requestAnimationFrame(f)};
const drag=(el,{start,across,down,end,tap})=>{let ax="";X.nDrag(el,{down:(s,e)=>{ax="";return start?.(s,e)},move:p=>{if(!ax){if(Math.hypot(p.dx,p.dy)<6)return;ax=Math.abs(p.dx)>=Math.abs(p.dy)?"x":"y"}(ax==="x"?across:down)?.(p)},up:p=>{if(p.tap)tap?.(p);end?.(p,ax);ax=""}})};
const hit=(list,p,pad=4)=>{const x=p.x*X.k,y=p.y*X.k;return [...list].find(e=>{const r=e.getBoundingClientRect();return r.width&&x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad})};
class Spin{constructor(deg=0){this.deg=deg;this.v=0;this.held=false;this.to=null;this.c=null}
 grab(){this.g=this.deg;this.held=true;this.v=0;this.to=null}
 pull(dx){this.deg=this.g-dx*.68*X.k}
 drop(vx=0){this.held=false;this.v=clamp(-vx*.68*X.k,-900,900)}
 ease(to){this.v=0;this.to=this.deg+((to-this.deg)%360+540)%360-180}
 step(dt){if(!this.held){if(this.to!=null){const a=this.to-this.deg;this.deg+=a*(1-Math.exp(-dt*9));if(Math.abs(a)<.02){this.deg=this.to;this.to=null}}else if(this.v){this.deg+=this.v*dt;this.v*=Math.exp(-(X.nCalm()?9:1.5)*dt);if(Math.abs(this.v)<4)this.v=0}}
  const c=Math.floor(this.deg/10+.5);if(c!==this.c){if(this.c!=null&&(this.held||Math.abs(this.v)>20||this.to!=null)){(c%9+9)%9===0?(X.nS.clip(),X.nBuzz(10)):(X.nS.hiss(.008,3400,3,.10),X.nBuzz(3))}this.c=c}}
 get side(){return Math.round((this.deg%360+360)%360/90)%4}}
const panel=(kind,label)=>{const el=api.draw(kind,label);el.addEventListener("gone",()=>el.gone=true);return el};
const going=(el,what)=>{const p=document.createElement("div");p.className="work";p.innerHTML=`<b>${what}</b><i></i><span>Only the first time. It all stays on this phone.</span>`;el.append(p);return {set:(a,b)=>{$("i",p).style.setProperty("--p",clamp(a/b,0,1))},off:()=>p.remove()}};
/* a clean backdrop, the body always the same height with the feet on the same line */
function scene(g,w,h,im,{y0=-.045,y1=1.035}={}){let q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#46505b");q.addColorStop(.72,"#2a313a");q.addColorStop(1,"#1a1f26");g.fillStyle=q;g.fillRect(0,0,w,h);q=g.createRadialGradient(w*.5,h*.34,0,w*.5,h*.34,h*.52);q.addColorStop(0,"rgba(190,214,235,.42)");q.addColorStop(1,"rgba(190,214,235,0)");g.fillStyle=q;g.fillRect(0,0,w,h);
 const FOOT=SOLID.FOOT/SOLID.FH,HEAD=SOLID.HEAD/SOLID.FH,tall=(FOOT-HEAD)*1240,s=h/((y1-y0)*tall),X0=w/2-260*s,Y=-(y0*tall+HEAD*1240)*s,f=Y+FOOT*1240*s;if(f<h+20){g.fillStyle="rgba(8,10,13,.35)";g.fillRect(0,f-h*.022,w,h);g.save();g.translate(w/2,f);g.scale(1,.13);q=g.createRadialGradient(0,0,2,0,0,195*s);q.addColorStop(0,"rgba(0,0,0,.8)");q.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=q;g.fillRect(-w,-w,w*2,w*2);g.restore()}
 if(im)g.drawImage(im,X0,Y,520*s,1240*s)}

/* ============================== 360 SCANS ============================== */
let deg0=0;
async function scans(want="turn"){
 const rows=[...api.scans()].reverse();if(!rows.length)return false;
 const el=panel(want==="stack"?"s3":"s1","360 scans"),w=going(el,"Cutting you out of your room"),last=rows[rows.length-1];let c;
 try{c=await scanCut(last,w.set)}catch(e){if(!el.gone)api.plain("That scan couldn’t be cut out, so here are the plain ones.");return true}
 if(el.gone)return true;w.off();(want==="stack"?stack:turntable)(el,rows,c);return true}

/* TURNTABLE. Across turns you. Up and down moves through the months. */
function turntable(el,rows,newest){
 const last=rows.length-1,dates=rows.map(r=>r.date),cuts=rows.map((_,i)=>i===last?newest:null),lone=!last;
 el.innerHTML=`<canvas class="cv" role="slider" tabindex="0" aria-label="Your scan. Left and right turn it${lone?"":", up and down change the date"}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"></canvas>
 <button type="button" class="lk" data-a="plain">${svg("back")}All scans</button><div class="td" aria-live="polite"><b></b><span></span></div><div class="names" aria-hidden="true"><b></b><b></b></div>
 <div class="rail" role="group" aria-label="Dates">${lone?"":dates.map((d,i)=>`<button type="button" data-d="${i}">${name(d,dates)}</button>`).join("")}</div>
 <div class="ubar"><button type="button" class="ub main" data-a="film">${svg("cam")}Film a turn</button>${lone?"":`<button type="button" class="ub" data-a="play" aria-label="Play your progress">${svg("play")}</button><button type="button" class="ub" data-a="twin" aria-pressed="false" aria-label="Stand the two of you together">${svg("twin")}</button>`}<button type="button" class="ub" data-a="stack" aria-label="Measure">${svg("stack")}</button></div>`;
 const T=new X.NSpring(last,190,25),W=new X.NSpring(0,120,18),S=new Spin(deg0),bg=new Image,led=[26.500,34,484],FLOOR=564,TALL=484,u=TALL/(SOLID.FOOT-SOLID.HEAD),fw=SOLID.FW*u,fh=SOLID.FH*u;let key="",dirty=true,show=null,morph=null,morphAt="",ends=[0,0];
 const poke=()=>{dirty=true};bg.onload=poke;bg.src=X.NI+"studio.webp";
 const tw=rows.map(()=>null),get=i=>cuts[i]?tw[i]||(tw[i]=turning(cuts[i],poke)):null;get(last);
 // the others are cut out behind the scenes, oldest first, because that is the one people look for
 (async()=>{for(const i of rows.map((_,i)=>i).slice(0,-1)){try{const c=await scanCut(rows[i]);if(el.gone)return;cuts[i]=c}catch(e){cuts[i]=false}if(el.gone)return;const b=el.querySelector(`[data-d="${i}"]`);b?.classList.toggle("off",!cuts[i]);b?.classList.remove("wt");dirty=true}})();
 let k=1,ox=0,oy=0;const spot=d=>lone?.9:.10+.80*d/last;
 const cvs=surface(el,".cv",cvs=>{k=Math.min(Math.max(cvs.W/440,(cvs.H-82)/622),(cvs.H-118)/542);ox=(cvs.W-440*k)/2;oy=cvs.H-82-622*k;const r=$(".rail",el);r.style.left=ox+(440-led[0])*k+"px";r.style.top=oy+led[1]*k+"px";r.style.height=(led[2]-led[1])*k+"px";
  const gap=(led[2]-led[1])*k*.8/Math.max(1,last);el.querySelectorAll(".rail button").forEach(b=>{const d=+b.dataset.d;b.style.bottom=spot(d)*100+"%";b.classList.toggle("tk",gap<27&&d!==0&&d!==last);if(!cuts[d])b.classList.add("wt")});
  const t=$(".td",el);t.style.left=ox+50*k+"px";t.style.top=Math.max(50,oy+(led[1]+34)*k)+"px";const n=$(".names",el);n.style.top=oy+(FLOOR-TALL*.76-36)*k+"px";[...n.children].forEach((b,i)=>b.style.left=ox+(i?282:114)*k+"px");dirty=true});
 const g=cvs.c.getContext("2d",{alpha:false}),fig=canvas(570,1350),fg=fig.getContext("2d");
 // hold the angle, and let every part of the body move from one date to the next
 const between=()=>{const a=Math.round(S.deg/5)*5;if(cuts.some(c=>!c))return null;const id=a+"";if(morphAt!==id){morph?.stop();morphAt=id;morph=X.TWEEN(last+1,i=>cuts[i].frame(cuts[i].at(a)),{keep:last+1,ready:poke})}return morph};
 function person(d){d=clamp(d,0,last);fg.clearRect(0,0,570,1350);const i=Math.floor(d+1e-4),f=d-i,A=get(i),B=get(Math.min(last,i+1));
  if(f<.004||i>=last){const q=get(clamp(Math.round(d),0,last))||get(last);return q.draw(fg,S.deg,0,0,570,1350)}
  if(last<13&&Math.abs(S.deg/5-Math.round(S.deg/5))<.03&&!S.held&&between())return morph.draw(fg,d,0,0,570,1350);
  A?.draw(fg,S.deg,0,0,570,1350);B?.draw(fg,S.deg,0,0,570,1350,A?clamp((f-.5)*2.4+.5,0,1):1)}
 function put(x,s,al=1){g.save();g.globalAlpha=.6*al;g.translate(x,FLOOR+2);g.scale(1,.2);const q=g.createRadialGradient(0,0,4,0,0,88*s);q.addColorStop(0,"rgba(0,0,0,.95)");q.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=q;g.fillRect(-120,-120,240,240);g.restore();const ft=SOLID.FOOT/SOLID.FH*fh;
  g.save();g.beginPath();g.ellipse(220,565,143,31,0,0,7);g.clip();g.globalAlpha=.16*al;g.translate(x,FLOOR*2+1);g.scale(s,-s);g.drawImage(fig,-fw/2,FLOOR/s-ft,fw,fh);g.restore();g.globalAlpha=al;g.drawImage(fig,x-fw*s/2,FLOOR-ft*s,fw*s,fh*s);g.globalAlpha=1}
 // the strip of light on the right is the calendar, lit up to the scan on the table
 function light(){const x=440-led[0],y0=led[1],y1=led[2],y=y1-(y1-y0)*spot(T.x),f=44;g.save();g.globalCompositeOperation="multiply";let q=g.createLinearGradient(x-62,0,x+30,0);q.addColorStop(0,"#fff");q.addColorStop(.52,"#4c545c");q.addColorStop(.68,"#262b30");q.addColorStop(1,"#4c545c");g.fillStyle=q;g.fillRect(x-70,-60,100,y-f+60);for(let i=0;i<22;i++){const e=1-(i+.5)/22;g.globalAlpha=e*e*(3-2*e);g.fillRect(x-70,y-f+i*3,100,3)}g.restore();
  q=g.createLinearGradient(x-4,0,x+4,0);q.addColorStop(0,"#10161c");q.addColorStop(.4,"#39444e");q.addColorStop(1,"#0c1116");g.fillStyle=q;g.fillRect(x-3.500,y0,7,y-y0);q=g.createRadialGradient(x,y,1,x,y,30);q.addColorStop(0,"rgba(200,250,255,.95)");q.addColorStop(.25,"rgba(119,239,253,.55)");q.addColorStop(1,"rgba(70,145,255,0)");g.globalCompositeOperation="lighter";g.fillStyle=q;g.fillRect(x-30,y-30,60,60);g.globalCompositeOperation="source-over"}
 function draw(){const d=cvs.d;g.setTransform(d*k,0,0,d*k,ox*d,oy*d);g.fillStyle="#06080b";g.fillRect(-60,-200,560,1000);
  if(bg.complete&&bg.naturalWidth){if(oy>0)g.drawImage(bg,0,0,770,4,0,-oy/k-2,440,oy/k+4);if(ox>1){const w=ox/k+2;g.drawImage(bg,0,0,3,1085,-w,0,w+1,620);g.drawImage(bg,767,0,3,1085,439,0,w+1,620)}g.drawImage(bg,0,0,440,620)}
  if(!lone)light();X.nDialDraw(g,S.deg);const w=W.x;if(w<.004){person(T.x);put(220,1)}else{const s=1-.24*w;person(0);put(220-106*w,s,Math.min(1,w*1.6));person(T.x);put(220+62*w,s)}
  g.setTransform(d,0,0,d,0,0);const q=g.createLinearGradient(0,cvs.H-120,0,cvs.H);q.addColorStop(0,"rgba(6,8,11,0)");q.addColorStop(.6,"rgba(6,8,11,.86)");q.addColorStop(1,"#06080b");g.fillStyle=q;g.fillRect(0,cvs.H-120,cvs.W,120)}
 let held=false,t0=0,run=null;
 const label=()=>{const n=Math.round(clamp(T.x,0,last));if(n===show)return;if(show!==null&&(held||T.x!==T.to)){X.nS.slab();X.nBuzz(8)}show=n;$(".td b",el).textContent=name(dates[n],dates);$(".td span",el).textContent=lone?"Film another in about a month":n===last?"Latest scan":since(dates[0],dates[n]);const m=$(".names",el).children;m[0].textContent=name(dates[0],dates);m[1].textContent=name(dates[n],dates);el.querySelectorAll(".rail button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.d===n))};
 const goTo=d=>{if(Math.abs(d-T.x)>.01)S.ease(Math.round(S.deg/5)*5);T.to=d};
 drag(cvs.c,{start:()=>{run=null;held=true;S.grab();t0=T.x},across:p=>{S.pull(p.dx);dirty=true},down:p=>{if(lone)return;if(S.held){S.held=false;S.ease(Math.round(S.deg/5)*5)}let v=t0-p.dy*X.k/k/((led[2]-led[1])*.8/last);if(v<0)v*=.3;if(v>last)v=last+(v-last)*.3;T.x=T.to=v},
  end:(p,ax)=>{held=false;if(ax==="y"){S.held=false;T.to=clamp(Math.round(T.x-p.vy*X.k/k*.0016),0,last)}else S.drop(ax==="x"?p.vx:0)},tap:p=>{const b=hit(el.querySelectorAll(".rail button"),p,0);if(b)goTo(+b.dataset.d);else S.v=460}});
 cvs.c.addEventListener("keydown",e=>{const q={ArrowRight:[10,0],ArrowLeft:[-10,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!q)return;e.preventDefault();if(q[0])S.ease(Math.round(S.deg/10)*10+q[0]);else goTo(clamp(Math.round(T.to)+q[1],0,last))});
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();if(b.dataset.d!=null){run=null;goTo(+b.dataset.d);return}const a=b.dataset.a;
  if(a==="play"){if(X.nCalm())goTo(last);else{S.ease(0);T.x=T.to=0;T.v=0;run={t:0}}}
  if(a==="twin"){run=null;const on=!el.classList.contains("twin");el.classList.toggle("twin",on);b.setAttribute("aria-pressed",on);W.to=on?1:0;if(on&&Math.round(T.to)===0)goTo(last);X.nS.thud(.5);X.nBuzz(14)}
  if(a==="film")api.go("spinFilm");if(a==="plain")api.plain();if(a==="stack"){deg0=S.deg;scans("stack")}});
 el.addEventListener("gone",()=>{tw.forEach(q=>q?.stop());morph?.stop();cvs.ro.disconnect()});
 loop(el,dt=>{if(run){run.t+=dt;const a=(run.t-.7)/3.400;if(a>0&&a<1)T.x=T.to=last*a;else if(a>=1&&!run.done){run.done=1;T.x=T.to=last;S.v=560}if(run.t>9)run=null}
  S.step(dt);if(!held&&!run)T.step(dt);W.step(dt);label();const q=S.deg.toFixed(2)+"|"+T.x.toFixed(3)+"|"+W.x.toFixed(3);if(q===key&&!dirty)return;key=q;dirty=false;draw();cvs.c.setAttribute("aria-valuenow",Math.round((S.deg%360+360)%360)%360);cvs.c.setAttribute("aria-valuetext",SIDES[S.side]+", "+name(dates[show],dates))});
}
/* THE STACK. The turn becomes a solid you, cast in weight plates. Pull one out to see the shape at that height and how far a tape goes round it. */
async function stack(el,rows,newest){
 const C=SOLID,N=C.SLABS,last=rows.length-1,lone=!last,dates=rows.map(r=>r.date),tall=api.height(),CM=tall?tall/(C.TALL*100):null;
 el.innerHTML=`<canvas class="cv bk"></canvas><canvas class="cv gl" role="slider" tabindex="0" aria-label="Height of the plate you pull. Up and down choose it, left and right turn the body" aria-valuemin="1" aria-valuemax="${N}" aria-valuenow="1"></canvas>
 <button type="button" class="lk" data-a="turn">${svg("back")}Turntable</button><div class="pinr" aria-hidden="true"><i></i><img alt="" src="${X.NI}pin.webp"></div>
 <div class="read"><b class="nm"></b><strong><span></span><small>${CM?"cm":""}</small></strong><p class="df"></p><svg viewBox="0 0 176 62" aria-hidden="true"></svg><p class="fine"></p></div>
 <div class="jump" role="group" aria-label="Go to"></div><div class="ubar"><button type="button" class="ub main" data-a="film">${svg("cam")}Film a turn</button></div>`;
 const busy=going(el,"Building you from the turn"),S=new Spin(-28),K=new X.NSpring(42,260,26),E=new X.NSpring(0,95,15),bk=$(".bk",el),cv=$(".gl",el);let st=null,sel=-1,part="",ready=0,dirty=true,key="";el.classList.add("busy");
 let g=null;try{g=cv.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true})}catch(e){}
 if(!g){busy.off();$(".fine",el).textContent="This phone can’t draw the 3D view.";el.classList.remove("busy");return}
 const sh=(t,s)=>{const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(q));return q},prog=(v,f)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.linkProgram(p);const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return {p,u,a:n=>g.getAttribLocation(p,n)}};
 const body=prog(`attribute vec3 p,n;attribute vec3 m;uniform mat4 M,V;uniform float out_,part_,build;varying vec3 vn,vp,vm;varying float hide;
 void main(){float mine=step(abs(m.x-out_),.5);hide=mine;vec4 w=M*vec4(p,1.);w.y+=(1.-smoothstep(0.,1.,clamp(build*1.6-m.x/${N}.*.6,0.,1.)))*1.3;vp=w.xyz;vn=mat3(M)*n;vm=m;gl_Position=V*w;}`,
 `precision highp float;varying vec3 vn,vp,vm;varying float hide;uniform vec3 eye;uniform float solo,glow;
 float strip(float x,float a,float w){return smoothstep(w,w*.35,abs(x-a));}
 void main(){if(solo<.5&&hide>.5)discard;vec3 n=normalize(vn),v=normalize(eye-vp),r=reflect(-v,n);float cap=step(1.5,vm.z),h=vm.z;
  // dark satin steel under two tall lights, the way the rest of the gym is lit
  float key=max(dot(n,normalize(vec3(-.62,.55,.66))),0.),wrap_=.5+.5*n.z;
  vec3 c=vec3(.020,.025,.032)*(.6+1.5*key+.5*wrap_);
  float lit=strip(r.x,-.62,.30)*smoothstep(-.55,.35,r.y+r.z*.5),cool=strip(r.x,.80,.20);
  c+=vec3(.62,.72,.82)*lit*.34*(1.-.5*cap)+vec3(.12,.42,1.)*cool*.55*(1.-.6*cap);
  c+=vec3(.05,.20,.55)*pow(1.-max(dot(n,v),0.),4.)*.8;
  c=mix(c,vec3(.030,.037,.047)*(.7+.9*key)+vec3(.10,.13,.17)*smoothstep(.2,1.,r.y)*.35,cap*.8);
  float lip=smoothstep(.78,.95,h)*(1.-cap);c+=vec3(.40,.52,.64)*lip*(.07+.30*key+.25*lit);c*=mix(.30,1.,smoothstep(0.,.34,h));
  float up=smoothstep(.0020,.020,vm.y);vec3 ice=mix(vec3(.010,.14,.62),vec3(.10,.62,1.),smoothstep(.25,1.,up));
  float shade=.34+.62*key+.30*wrap_+.55*lit;c=mix(c,ice*shade+vec3(.6,.85,1.)*lit*.16,up*glow*(1.-.35*cap)*mix(.62,1.,smoothstep(0.,.34,h)));
  c=c/(1.+.35*c);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`);
 const face=prog(`attribute vec3 p;uniform mat4 M,V;uniform vec4 box;varying vec2 t;void main(){t=(p.xz-box.xy)/box.zw;gl_Position=V*(M*vec4(p,1.));}`,
 `precision highp float;varying vec2 t;uniform sampler2D F;uniform vec2 px;uniform float a;uniform vec4 only;uniform vec4 box;
 float at(vec2 q,float w){vec4 s=texture2D(F,q);return ((w<.5?s.r:s.g)-.5)*.12;}
 void main(){vec2 w=box.xy+t*box.zw;if(w.x<only.x||w.x>only.y)discard;float n=at(t,0.),o=at(t,1.);float f=.0011;
  float in_=smoothstep(-f,f,n),was=smoothstep(-f,f,o);
  vec3 c=mix(vec3(.13,.155,.185),vec3(.21,.245,.285),smoothstep(-.10,.10,w.y-w.x*.5));c+=.010*sin(w.x*2400.)+.05*exp(-abs(w.x*.8+w.y-.02)*28.);
  float gain=in_*(1.-was);c=mix(c,mix(vec3(.10,.50,1.),vec3(.50,.95,1.),smoothstep(0.,.016,-o)),gain);
  float edge=1.-smoothstep(.0006,.0022,abs(n));c=mix(c,vec3(.86,.99,1.),edge*in_);
  float line=1.-smoothstep(.0004,.0016,abs(o));float lost=was*(1.-in_);
  float al=max(in_,max(lost*.26,line*.95));vec3 k=mix(vec3(.62,.72,.80),c,in_);k=mix(k,vec3(1.),line*.85);
  gl_FragColor=vec4(k*al,al)*a;}`);
 const vb=g.createBuffer(),ib=g.createBuffer(),qb=g.createBuffer(),ft=g.createTexture();let count=0,range=[],big=!!g.getExtension("OES_element_index_uint");
 g.bindBuffer(g.ARRAY_BUFFER,qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([C.X0,0,C.Z0,C.X0+C.NX*C.ST,0,C.Z0,C.X0,0,C.Z0+C.NZ*C.ST,C.X0+C.NX*C.ST,0,C.Z0+C.NZ*C.ST]),g.STATIC_DRAW);
 /* ---- the solid ---- */
 const even=(p,n)=>{const L=[0];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];L.push(L[i]+Math.hypot(a[0]-b[0],a[1]-b[1]))}const T=L.at(-1),o=[];let j=0;for(let i=0;i<n;i++){const t=T*i/n;while(L[j+1]<t)j++;const f=(t-L[j])/(L[j+1]-L[j]||1),a=p[j%p.length],b=p[(j+1)%p.length];o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return o};
 const samp=(v,x,z)=>{x=clamp((x-C.X0)/C.ST,0,C.NX-1.01);z=clamp((z-C.Z0)/C.ST,0,C.NZ-1.01);const i=x|0,j=z|0,a=x-i,b=z-j,o=j*C.NX+i;return (v[o]*(1-a)+v[o+1]*a)*(1-b)+(v[o+C.NX]*(1-a)+v[o+C.NX+1]*a)*b};
 function cast(A,B){const V=[],I=[];range=[];const gap=.0034,bev=.0032;B.forEach((s,k)=>{const from=I.length,y0=C.Y0+k*C.DY+gap/2,y1=C.Y0+(k+1)*C.DY-gap/2,subs=[];
  for(const c of s.parts){const i0=I.length,n=c.k==="body"?84:44;let r=even(c.p,n);let A2=0;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];A2+=a[0]*b[1]-b[0]*a[1]}if(A2<0)r.reverse();
   const N2=r.map((q,i)=>{const a=r[(i+n-2)%n],b=r[(i+2)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [dz/l,-dx/l]}),gn=r.map(q=>-samp(A[k].v,q[0],q[1])),v0=V.length/9;
   const put=(q,y,nx,ny,nz,h,gg)=>V.push(q[0],y,q[1],nx,ny,nz,k,gg,h);
   r.forEach((q,i)=>put(q,y0,N2[i][0],0,N2[i][1],0,gn[i]));r.forEach((q,i)=>put(q,y1-bev,N2[i][0],.12,N2[i][1],.86,gn[i]));const inn=r.map((q,i)=>[q[0]-N2[i][0]*bev,q[1]-N2[i][1]*bev]);inn.forEach((q,i)=>put(q,y1,N2[i][0]*.7,.75,N2[i][1]*.7,1,gn[i]));inn.forEach((q,i)=>put(q,y1,0,1,0,2,gn[i]));put([c.x,c.z],y1,0,1,0,2,0);
   for(let i=0;i<n;i++){const j=(i+1)%n;for(const [a,b] of [[0,n],[n,2*n]])I.push(v0+a+i,v0+a+j,v0+b+i,v0+a+j,v0+b+j,v0+b+i);I.push(v0+3*n+i,v0+3*n+j,v0+4*n)}subs.push([c,i0,I.length-i0])}
  range.push({from,n:I.length-from,subs})});
  g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(V),g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(I):new Uint16Array(I),g.STATIC_DRAW);count=I.length}
 /* ---- where things are on the glass ---- */
 const EYE=[0,1.62,5.2],AT=[0,.915,0],TILT=Math.atan2(EYE[1]-AT[1],EYE[2]);let P=null,W=0,H=0,sc=300,bx=0,by=0;
 const proj=(x,y,z)=>{const c=Math.cos(TILT),s=Math.sin(TILT),dy=y-AT[1],D=Math.hypot(EYE[1]-AT[1],EYE[2]),Y=dy*c-z*s,Z=D-(dy*s+z*c),k=D/Z*sc;return [bx+x*k,by-Y*k,Z]};
 const cvs=surface(el,".gl",c=>{W=c.W;H=c.H;const d=c.d;bk.width=Math.round(W*d);bk.height=Math.round(H*d);const room=H-166;sc=Math.min(room/1.90,W*.475/.70);bx=W*.285;by=24+room*.5;
  const el_=$(".read",el);el_.style.left=W*.53+"px";el_.style.width=W*.47-12+"px";wall(d);dirty=true});
 // one matrix: metres in the room to the glass, with the body standing left of centre
 const view=()=>{const c=Math.cos(TILT),s=Math.sin(TILT),D=Math.hypot(EYE[1]-AT[1],EYE[2]),k=D*sc,n=.5,f=20,a=AT[1];const ox=bx/W*2-1,oy=1-by/H*2,kx=k/W*2,ky=k/H*2,q=(f+n)/(f-n),r=-2*f*n/(f-n);
  // Zc=D-((y-a)s+z c)
  const zc=[0,-s,-c,D+a*s];return new Float32Array([kx+ox*zc[0],0+oy*zc[0],q*zc[0],zc[0], ox*zc[1],ky*c+oy*zc[1],q*zc[1],zc[1], ox*zc[2],-ky*s+oy*zc[2],q*zc[2],zc[2], ox*zc[3],-ky*a*c+oy*zc[3],q*zc[3]+r,zc[3]])};
 function wall(d){const q=bk.getContext("2d");q.setTransform(d,0,0,d,0,0);let f=q.createLinearGradient(0,0,0,H);f.addColorStop(0,"#0c1016");f.addColorStop(.7,"#0a0d12");f.addColorStop(1,"#05070a");q.fillStyle=f;q.fillRect(0,0,W,H);f=q.createRadialGradient(bx,by-sc*.3,10,bx,by-sc*.3,sc*1.1);f.addColorStop(0,"rgba(46,110,180,.38)");f.addColorStop(1,"rgba(46,110,180,0)");q.fillStyle=f;q.fillRect(0,0,W,H);
  const p=proj(0,.10,0);f=q.createRadialGradient(0,0,3,0,0,sc*.44);f.addColorStop(0,"rgba(0,0,0,.95)");f.addColorStop(.6,"rgba(0,0,0,.5)");f.addColorStop(1,"rgba(0,0,0,0)");q.save();q.translate(p[0],p[1]+4);q.scale(1,.24);q.fillStyle=f;q.fillRect(-sc,-sc,sc*2,sc*2);q.restore();}
 const nameOf=(y,k)=>k==="arm"?y>1.17?"Upper arm":y>.95?"Forearm":"Wrist":k==="neck"?y>1.56?"Head":"Neck":y>split?"Shoulders":y>1.215?"Chest":y>1.07?"Waist":y>.92?"Hips":y>.80?"Seat":y>.56?"Thigh":y>.47?"Knee":y>.24?"Calf":"Ankle";
 let split=1.33,rough=false;const kindsAt=k=>new Set(st[last][k].parts.map(c=>c.k));
 const tapeOf=(d,k,kind)=>{const t=st[d]&&C.tape(st[d],k,kind);return t?t*100*(CM||1):null};
 /* ---- pulling a plate ---- */
 let pulled=-1,pulledPart="";
 function choose(k,kind,quiet){k=clamp(k,0,N-1);const has=kindsAt(k);if(!kind||!has.has(kind))kind=has.has("body")?"body":has.has("leg")?"leg":"neck";if(k===sel&&kind===part)return;sel=k;part=kind;if(!quiet){X.nS.tick(k%8);X.nBuzz(5)}pull();E.x=Math.min(E.x,.55);E.to=1;say()}
 function pull(){pulled=sel;pulledPart=part;const a=st[0][sel].v,b=st[last][sel].v,t=new Uint8Array(C.NX*C.NZ*4),q=v=>Math.max(0,Math.min(255,Math.round((v/.12+.5)*255)));for(let i=0;i<a.length;i++){t[i*4]=q(b[i]);t[i*4+1]=q(a[i]);t[i*4+3]=255}g.bindTexture(g.TEXTURE_2D,ft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,C.NX,C.NZ,0,g.RGBA,g.UNSIGNED_BYTE,t);for(const [x,y] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,x,y);dirty=true}
 let shown=0,aimN=0;const count_=v=>{aimN=v;if(X.nCalm()||!shown)shown=v};
 const change=(k,p)=>{const a=tapeOf(0,k,p),b=tapeOf(last,k,p);return a&&b&&!lone?CM?b-a:(b/a-1)*100:null},unit=CM?" cm":"%",sure=(d,n)=>Math.abs(d)>=C.least(n)*(CM?1:1.2),signed=d=>(d>0?"+":"−")+Math.abs(d).toFixed(1);
 function say(){const y=C.yOf(sel),v=rows.map((_,d)=>tapeOf(d,sel,part)),now=v[last],d=change(sel,part),w=$(".df",el);$(".nm",el).textContent=nameOf(y,part);if(CM)count_(now);
  w.textContent=lone?"Film another in about a month to see the change":d==null?"":sure(d,nameOf(y,part))?signed(d)+unit+" since "+name(dates[0],dates):"About the same as "+name(dates[0],dates);w.classList.toggle("up_",d>0&&sure(d,nameOf(y,part)));
  $(".fine",el).textContent=rough?"You moved about while you turned, so this is a rough guide":CM?"Estimate from the scan, scaled to your height":"Add your height in Settings to see centimetres";
  const have=v.map((q,i)=>[q,i]).filter(q=>q[0]),lo=Math.min(...have.map(q=>q[0])),hi=Math.max(...have.map(q=>q[0])),r=Math.max(hi-lo,3),px=i=>9+i*158/Math.max(1,last),py=q=>48-(q-(lo+hi)/2+r/2)/r*34;
  $(".read svg",el).innerHTML=lone?"":`<path d="M${have.map(([q,i])=>px(i).toFixed(1)+" "+py(q).toFixed(1)).join("L")}" fill="none" stroke="#2e9bff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${have.map(([q,i])=>`<circle cx="${px(i).toFixed(1)}" cy="${py(q).toFixed(1)}" r="${i===last?6:have.length>9?2.500:4}" fill="${i===last?"#dffcff":"#7eedff"}"/>`).join("")}`;
  cv.setAttribute("aria-valuenow",sel+1);cv.setAttribute("aria-valuetext",nameOf(y,part)+(CM?", "+now.toFixed(1)+" centimetres":""));el.querySelectorAll(".jump button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.k===sel&&b.dataset.p===part))}
 function jumps(){const J=C.spots([st[0],st[last]]);$(".jump",el).innerHTML=J.map(([n,p,k])=>{const d=change(k,p),t=tapeOf(last,k,p);return `<button type="button" data-k="${k}" data-p="${p}" aria-pressed="false"><span>${n}</span><b class="${d>0&&sure(d,n)?"up_":""}">${d==null?t.toFixed(0):sure(d,n)?signed(d):"Same"}</b></button>`}).join("");return J}
 /* ---- drawing ---- */
 const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},tr=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),ry=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},rx=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},sz=s=>new Float32Array([s,0,0,0,0,s,0,0,0,0,s,0,0,0,0,1]);
 const bind=()=>{g.bindBuffer(g.ARRAY_BUFFER,vb);["p","n","m"].forEach((n,i)=>{const a=body.a(n);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,36,i*12)});g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib)};
 function draw(){
  const w=cv.width,h=cv.height,V=view();g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(!count)return;g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.disable(g.BLEND);
  const a=-S.deg*Math.PI/180,R=ry(a),T=big?g.UNSIGNED_INT:g.UNSIGNED_SHORT,by_=big?4:2;g.useProgram(body.p);bind();g.uniformMatrix4fv(body.u.V,false,V);g.uniformMatrix4fv(body.u.M,false,R);g.uniform3fv(body.u.eye,EYE);g.uniform1f(body.u.glow,clamp(ready*1.6-1,0,1));g.uniform1f(body.u.build,ready);g.uniform1f(body.u.solo,1);g.uniform1f(body.u.out_,-9);
  // everything but the plate that is out
  const e=E.x,outs=pulled>=0?range[pulled].subs.filter(s=>s[0].k===pulledPart):[];let at=0;const cuts=outs.map(s=>[s[1],s[2]]).sort((x,y)=>x[0]-y[0]);for(const [f,n] of cuts){if(f>at)g.drawElements(g.TRIANGLES,f-at,T,at*by_);at=f+n}if(count>at)g.drawElements(g.TRIANGLES,count-at,T,at*by_);
  if(!outs.length||e<.002)return;
  // the plate slides out of the stack towards you, comes across and tips up to face you
  const one=pulledPart==="body"||pulledPart==="neck",c=one?outs[0][0]:outs.length>1&&pulledPart==="arm"?outs.map(s=>s[0]).sort((x,y)=>y.x-x.x)[0]:null,cx=c?c.x:0,cz=c?c.z:outs[0][0].z,y=C.Y0+(pulled+1)*C.DY;
  const wide=c?Math.max(...c.p.map(q=>q[0]))-Math.min(...c.p.map(q=>q[0])):.34,k1=Math.min(W*.40/(wide*1.16)/sc,3.2)*.80,u=e*e*(3-2*e),tip=clamp((e-.25)/.75,0,1);
  const depth=1.1*u,D=Math.hypot(EYE[1]-AT[1],EYE[2]),tx=W*.755,ty=Math.min(118,H*.165)+4,Zt=D-1.1,kx=sc*D/Zt,vx=(tx-bx)/kx,vy=-(ty-by)/kx,c_=Math.cos(TILT),s_=Math.sin(TILT),to=[vx,AT[1]+vy*c_+1.1*s_,-vy*s_+1.1*c_];
  const p0=[cx*Math.cos(a)+cz*Math.sin(a),y,-cx*Math.sin(a)+cz*Math.cos(a)],mx=X.nMix,arc=Math.sin(Math.PI*u)*.18,s1=mx(1,k1*Zt/D,u);
  const M=mul(tr(mx(p0[0],to[0],u),mx(p0[1],to[1],u)+arc,mx(p0[2],to[2],u)),mul(rx((62*Math.PI/180)*tip),mul(ry(mx(a,0,tip)),mul(sz(s1),tr(-cx,-y,-cz)))));
  g.uniformMatrix4fv(body.u.M,false,M);for(const s of outs)if(!c||s[0]===c)g.drawElements(g.TRIANGLES,s[2],T,s[1]*by_);
  g.useProgram(face.p);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindBuffer(g.ARRAY_BUFFER,qb);const pa=face.a("p");for(let i=0;i<6;i++)if(i!==pa)g.disableVertexAttribArray(i);g.enableVertexAttribArray(pa);g.vertexAttribPointer(pa,3,g.FLOAT,false,0,0);g.uniformMatrix4fv(face.u.V,false,V);g.uniformMatrix4fv(face.u.M,false,mul(M,tr(0,y+.0016,0)));g.uniform4f(face.u.box,C.X0-C.ST/2,C.Z0-C.ST/2,C.NX*C.ST,C.NZ*C.ST);
  const lo=c?Math.min(...c.p.map(q=>q[0])):0,hi=c?Math.max(...c.p.map(q=>q[0])):0;let sp=.03;if(c)for(const s of [st[0],st[last]])for(const q of s[pulled].parts)if(q.k!==c.k||Math.sign(q.x)!==Math.sign(c.x)&&c.k!=="body"&&c.k!=="neck"){const a=Math.min(...q.p.map(e=>e[0])),b=Math.max(...q.p.map(e=>e[0]));if(a>hi)sp=Math.min(sp,(a-hi)*.5);if(b<lo)sp=Math.min(sp,(lo-b)*.5)}const lim=c?[lo-sp,hi+sp]:[-.21,.21];g.uniform4f(face.u.only,lim[0],lim[1],0,0);g.uniform1f(face.u.a,clamp((e-.15)*3,0,1));g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,ft);g.uniform1i(face.u.F,0);g.drawArrays(g.TRIANGLE_STRIP,0,4)}
 const pin=$(".pinr",el);function pinAt(){const y=C.yOf(clamp(K.x,0,N-1)),p=proj(0,y,.10);pin.style.transform=`translate(0,${p[1].toFixed(1)}px)`}
 /* up and down moves the pin, across turns the body */
 let k0=0,held=false;drag(cvs.c,{start:s=>{if(!st)return false;S.grab();k0=K.x},across:p=>S.pull(p.dx),down:p=>{held=true;S.held=false;const kk=-p.dy*X.k/(sc*C.DY);K.x=K.to=clamp(k0+kk,0,N-1);choose(Math.round(K.x),part)},end:(p,ax)=>{held=false;if(ax==="x")S.drop(p.vx);else{S.held=false;if(ax==="y"){K.to=sel;X.nS.clank(8,.5);X.nBuzz(12)}}},
  tap:p=>{const r=cv.getBoundingClientRect(),x=p.x*X.k-r.left,y=p.y*X.k-r.top;if(x>W*.5)return;let b=0,m=1e9;for(let k=0;k<N;k++){const q=Math.abs(proj(0,C.yOf(k),0)[1]-y);if(q<m){m=q;b=k}}const side=Math.abs(x-bx)>sc*.215;K.to=b;choose(b,side?"arm":"");X.nS.clank(8,.5)}});
 cv.addEventListener("keydown",e=>{const q={ArrowUp:1,ArrowDown:-1}[e.key],t={ArrowRight:10,ArrowLeft:-10}[e.key];if(q){e.preventDefault();choose(sel+q,part);K.to=sel}if(t){e.preventDefault();S.ease(Math.round(S.deg/10)*10+t)}});
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();if(b.dataset.k!=null){K.to=+b.dataset.k;choose(+b.dataset.k,b.dataset.p);X.nS.clank(8,.6);X.nBuzz(12)}if(b.dataset.a==="film")api.go("spinFilm");if(b.dataset.a==="turn")scans("turn")});
 el.addEventListener("gone",()=>{cvs.ro.disconnect();g.getExtension("WEBGL_lose_context")?.loseContext()});
 /* oldest and newest first, so there is something to see; the ones between fill in the line afterwards */
 (async()=>{try{const nw=await solid(newest);if(el.gone)return;let a=nw,oc=null;if(!lone){oc=await scanCut(rows[0],(p,q)=>busy.set(p,q*1.1));if(el.gone)return;busy.set(.9,1);a=await solid(oc)}if(el.gone)return;
   st=rows.map(()=>null);st[0]=a;st[last]=nw;rough=[newest,oc].some(c=>c&&c.s.miss>.011);for(let k=0;k<N;k++)if([a,nw].every(s=>s[k].parts.some(c=>c.k==="arm")))split=C.yOf(k)+C.DY/2;cast(a,nw);busy.off();el.classList.remove("busy");go=1;const J=jumps(),w=J.find(q=>q[0]==="Waist")||J[0];
   setTimeout(()=>{if(el.gone)return;const k=w?w[2]:level(1.1);K.to=k;choose(k,w?w[1]:"body")},X.nCalm()?0:1500);if(X.nCalm())ready=1.3;
   for(let i=1;i<last;i++){try{const s=await solid(await scanCut(rows[i]));if(el.gone)return;st[i]=s;if(sel>=0)say()}catch(e){}}
  }catch(e){if(!el.gone)api.plain("That scan couldn’t be measured, so here are the plain ones.")}})();
 const level=C.level;
 let go=0;
 const big_=$(".read strong span",el);loop(el,dt=>{if(CM&&(shown!==aimN||!big_.textContent)){shown+=(aimN-shown)*(1-Math.exp(-dt*13));if(Math.abs(aimN-shown)<.05)shown=aimN;if(aimN)big_.textContent=shown.toFixed(1)}if(go&&ready<1.3){const w=ready;ready=Math.min(1.3,ready+dt*.85);dirty=true;if(w<.7&&ready>=.7)X.nS.thud(.8)}
  S.step(dt);if(!held)K.step(dt);E.step(dt);const q=S.deg.toFixed(2)+"|"+E.x.toFixed(3)+"|"+K.x.toFixed(2)+pulled+pulledPart;if(q===key&&!dirty)return;key=q;dirty=false;draw();pinAt()});
}
/* ============================== PROGRESS PHOTOS ============================== */
const tagged=()=>api.photos().filter(r=>r.pose>=0&&r.pose<3).reverse(); // oldest first
const loose=()=>api.photos().filter(r=>!(r.pose>=0&&r.pose<3));
/* one strip for each day: the last of each pose taken that day */
const strips=()=>{const m=new Map;for(const r of tagged()){let s=m.get(r.date);if(!s)m.set(r.date,s={date:r.date,p:[null,null,null]});s.p[r.pose]=r}return [...m.values()]};
let pose0=0;
async function photos(want){if(!api.photos().length)return false;const el=panel(want==="mirror"?"p3":"p1","Progress photos");want==="mirror"?mirror(el):wall(el);return true}

/* THE WALL. Strips side by side, front above side above back, so every pose lines up across the months. */
function wall(el){
 const L=strips(),dates=L.map(s=>s.date),spare=loose(),due=!L.length||near(dates[dates.length-1],api.today())>=24;
 el.innerHTML=`<div class="top2"><button type="button" class="lk" data-a="plain">${svg("back")}All photos</button><button type="button" class="lk r" data-a="mirror"${L.length>1?"":" hidden"}>${svg("steam")}Compare</button></div><div class="rod"></div>
 <div class="wall" tabindex="0" aria-label="Your strips, oldest first"></div>${spare.length?`<button type="button" class="sortb" data-a="sort"><b>${spare.length===1?"1 photo needs":spare.length+" photos need"} sorting</b><span>Front, side or back? It takes a second each.</span></button>`:""}
 <div class="ubar"><button type="button" class="ub main" data-a="in">${svg("cam")}Step in</button><button type="button" class="ub" data-a="one" aria-label="Add a photo you already have">Add one</button></div><div class="big" hidden></div>`;
 el.classList.toggle("sorting",!!spare.length);const w=$(".wall",el),hung=[];
 for(const s of L){const e=document.createElement("div");e.className="strip";e.innerHTML=`<i class="clip"></i><div class="pp">${POSES.map((p,j)=>s.p[j]?`<button type="button" data-id="${s.p[j].id}" data-j="${j}" aria-label="${p}, ${name(s.date,dates)}"><canvas width="236" height="340"></canvas></button>`:`<i class="gap">${p}</i>`).join("")}<time>${name(s.date,dates)}</time></div>`;w.append(e);hung.push({e,s,a:new X.NSpring(0,46,2.600)})}
 if(due){const n=document.createElement("button");n.type="button";n.className="strip next";n.dataset.a="in";n.innerHTML=`<i class="clip"></i><span class="pp">${POSES.map(p=>`<i>${p}</i>`).join("")}<time>${L.length?"This month":"Your first"}</time></span>`;w.append(n)}
 w.scrollLeft=1e6;
 // the plain picture straight away, then the cut-out, standing at the same height as all the others
 const size=c=>{const h=Math.round((c.clientHeight||140)*2.500);if(c.height!==h){c.height=h;c.width=245}return c.getContext("2d")};
 const plain=async(c,row)=>{const g=size(c),im=await X.TWEEN.open(row.thumb).catch(()=>null);if(!im)return;if(!c.dataset.done){const a=im.naturalWidth||im.width,b=im.naturalHeight||im.height,k=Math.max(c.width/a,c.height/b);g.drawImage(im,(c.width-a*k)/2,(c.height-b*k)/2,a*k,b*k)}done(im)};
 const clean=async(c,row)=>{const cut=await photoCut(row).catch(()=>null);if(el.gone||!cut)return;c.dataset.done=1;scene(size(c),c.width,c.height,cut)};
 (async()=>{const all=[...hung].reverse().flatMap(q=>[...q.e.querySelectorAll("button")].map(b=>[$("canvas",b),q.s.p[+b.dataset.j]]));await Promise.all(all.map(a=>plain(...a)));for(const a of all){await clean(...a);if(el.gone)return}})();
 let sl=w.scrollLeft,sv=0;loop(el,dt=>{const x=w.scrollLeft,v=(x-sl)/dt;sl=x;const acc=clamp((v-sv)*.0022,-5,5);sv=v;if(X.nCalm())return;for(const s of hung){s.a.v+=acc*2.500;const a=s.a.step(dt);if(Math.abs(a)>.02||s.on){s.e.style.rotate=a.toFixed(2)+"deg";s.on=Math.abs(a)>.02}}});
 const big=$(".big",el);let shut=null;
 /* one pose, big: slide a finger across it to move through the months */
 async function open(id,j){const pick=k=>strips().map(s=>s.p[k]).filter(Boolean);let R=pick(j);big.hidden=false;let tw=null,live=true,dirty=true,key="",held=false,t0=0,show=-1,T=new X.NSpring(Math.max(0,R.findIndex(r=>r.id===id)),190,25),ims=[];
  big.innerHTML=`<canvas class="cv" role="slider" tabindex="0"></canvas><div class="bt"><button type="button" class="ub" data-a="shut" aria-label="Back to the strips">${svg("back")}</button><b></b><div class="seg3" role="group" aria-label="Pose">${POSES.map((p,k)=>`<button type="button" data-p="${k}">${p}</button>`).join("")}</div></div><div class="ticks" aria-hidden="true"></div>`;
  const c=$("canvas",big),tick=$(".ticks",big),set=async k=>{pose0=j=k;R=pick(k);const n=R.length,D=R.map(r=>r.date);T.x=T.to=clamp(T.to,0,Math.max(0,n-1));show=-1;tick.innerHTML=R.map((r,i)=>`<i class="${n>5&&i&&i<n-1?"tk":""}">${name(r.date,dates)}</i>`).join("");c.setAttribute("aria-label",POSES[k]+". Slide across to change month");c.setAttribute("aria-valuemin",1);c.setAttribute("aria-valuemax",Math.max(1,n));big.querySelectorAll("[data-p]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.p===k));
   tw?.stop();tw=null;ims=[];dirty=true;const l=[];for(const r of R){l.push(await photoCut(r).catch(()=>null));if(!live||j!==k)return}ims=l;const all=l.every(Boolean);tw=n>1&&all?X.TWEEN(n,i=>createImageBitmap(l[i]),{keep:Math.min(n+1,9),ready:()=>{dirty=true}}):null;dirty=true;void D};
  const cs=surface(big,"canvas",()=>{dirty=true}),g=cs.c.getContext("2d",{alpha:false}),off=canvas(520,1240),og=off.getContext("2d");
  drag(c,{start:()=>{held=true;t0=T.x},across:p=>{const n=R.length;let v=t0+p.dx*X.k/(cs.W*.8/Math.max(1,n-1));if(v<0)v*=.3;if(v>n-1)v=n-1+(v-n+1)*.3;T.x=T.to=v},end:()=>{held=false;T.to=clamp(Math.round(T.x),0,Math.max(0,R.length-1))}});
  c.addEventListener("keydown",e=>{const q={ArrowRight:1,ArrowLeft:-1}[e.key];if(q){e.preventDefault();T.to=clamp(Math.round(T.to)+q,0,Math.max(0,R.length-1))}});
  shut=()=>{live=false;tw?.stop();cs.ro.disconnect();big.hidden=true;big.innerHTML="";shut=null};big.pose=set;set(j);X.nS.slab();
  loop(c,dt=>{if(!held)T.step(dt);const n=R.length,x=clamp(T.x,0,Math.max(0,n-1)),r=Math.round(x);if(r!==show){show=r;$("b",big).textContent=n?name(R[r].date,dates):"None yet";[...tick.children].forEach((q,i)=>q.classList.toggle("on",i===r));if(held){X.nS.tick(r);X.nBuzz(5)}c.setAttribute("aria-valuenow",r+1);c.setAttribute("aria-valuetext",n?name(R[r].date,dates):"")}
   const k=T.x.toFixed(3)+j;if(k===key&&!dirty)return;key=k;dirty=false;g.setTransform(cs.d,0,0,cs.d,0,0);og.clearRect(0,0,520,1240);if(tw)tw.draw(og,x,0,0,520,1240);else if(ims[r])og.drawImage(ims[r],0,0);scene(g,cs.W,cs.H,off,{y0:-.12,y1:1.13});const q=g.createLinearGradient(0,cs.H-90,0,cs.H);q.addColorStop(0,"rgba(6,8,11,0)");q.addColorStop(1,"rgba(6,8,11,.9)");g.fillStyle=q;g.fillRect(0,cs.H-90,cs.W,90)})}
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();const a=b.dataset.a;if(a==="in")booth();else if(a==="plain")api.plain();else if(a==="mirror")photos("mirror");else if(a==="sort")sort();else if(a==="one")api.go("library");else if(a==="shut")shut?.();else if(b.dataset.p!=null)big.pose(+b.dataset.p);else if(b.dataset.id)open(+b.dataset.id,+b.dataset.j)});
 el.addEventListener("gone",()=>shut?.());
}
/* photos from before poses were kept: show each one, ask which way it faces */
function sort(){const el=panel("p4","Progress photos");let q=loose(),url="";const next=()=>{if(url)URL.revokeObjectURL(url);url="";if(!q.length){photos();return}const r=q[0];url=URL.createObjectURL(r.thumb);
  el.innerHTML=`<div class="top2"><button type="button" class="lk" data-a="stop">${svg("back")}Your strips</button><span>${q.length===1?"Last one":q.length+" to go"}</span></div><figure class="one"><img alt="Photo from ${day(r.date)}" src="${url}"><figcaption>${day(r.date,{day:"numeric",month:"short",year:"numeric"})}</figcaption></figure><div class="ubar three">${POSES.map((p,k)=>`<button type="button" class="ub main" data-p="${k}">${p}</button>`).join("")}</div>`};
 el.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();if(b.dataset.a==="stop"){if(url)URL.revokeObjectURL(url);photos();return}const r=q[0];if(!r||b.dataset.p==null)return;q=q.slice(1);X.nS.slab();X.nBuzz(8);try{await api.tag(r.id,+b.dataset.p)}catch(x){X.toast("That didn’t save. Please try again.");q=[r,...q]}if(!el.gone)next()});
 el.addEventListener("gone",()=>{if(url)URL.revokeObjectURL(url)});next()}

/* THE BOOTH. Three poses, hands free: it watches where you are, tells you which way to move, counts you in and goes on to the next. */
async function booth(){
 const el=panel("p5","Photo booth"),live=()=>!el.gone&&el.isConnected&&!document.hidden;api.hold(true);
 el.innerHTML=`<div class="booth"><div class="scr"><canvas></canvas><p class="msg" role="status">Starting the camera</p><b class="cnt" aria-hidden="true"></b><i class="fl"></i></div><div class="cells">${POSES.map(p=>`<div><canvas width="236" height="340"></canvas><span>${p}</span></div>`).join("")}</div>
  <button type="button" class="ub turnc" data-a="flip" aria-label="Use the other camera">${svg("back")}</button><button type="button" class="ub out" data-a="out" aria-label="Leave the booth">${svg("x")}</button><div class="slot"></div></div>`;
 const box=$(".booth",el),msg=$(".msg",el),cnt=$(".cnt",el),cells=[...el.querySelectorAll(".cells>div")],v=document.createElement("video");v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");v.setAttribute("muted","");v.className="feed";el.append(v);
 let media=null,front=false,facing=api.facing(),lines=[],goal=null,ring=0,rx=0,match=0,said="",seen=null,phase="",shots=[],over=false;$(".turnc",el).innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h12l-3-3M20 16H8l3 3"/></svg>';
 const stop=()=>{api.quit(media);media=null};el.addEventListener("gone",()=>{over=true;stop();cs.ro.disconnect();api.hold(false)});
 const say=t=>{if(t!==said){said=t;msg.textContent=t}},cs=surface(el,".scr canvas",()=>{}),g=cs.c.getContext("2d",{alpha:false}),sm=canvas(2,2),sg=sm.getContext("2d",{willReadFrequently:true});
 /* the picture is mirrored for a front camera, as the saved photo is, so the outline and the photo always agree */
 const grab=(q,w,h)=>{q.save();if(front){q.translate(w,0);q.scale(-1,1)}q.drawImage(v,0,0,w,h);q.restore()};
 const fit=()=>{const a=v.videoWidth,b=v.videoHeight;if(!a)return null;const k=Math.min(cs.W/a,cs.H/b)>0?Math.max(cs.W/a,cs.H/b):1,w=a*k,h=b*k;return {k,w,h,x:(cs.W-w)/2,y:(cs.H-h)/2}};
 async function camera(){stop();say("Starting the camera");const m=await api.camera(facing,1920,1440,()=>!over&&live());if(over||!live()){api.quit(m);return false}media=m;front=(m.getVideoTracks()[0].getSettings().facingMode||facing)==="user";v.srcObject=m;await v.play();for(let i=0;i<60&&!v.videoWidth;i++)await wait(50);return !!v.videoWidth}
 loop(el,dt=>{const f=fit();if(!f||over)return;const d=cs.d,W=cs.W,H=cs.H;g.setTransform(d,0,0,d,0,0);g.fillStyle="#000";g.fillRect(0,0,W,H);g.save();g.translate(f.x,f.y);grab(g,f.w,f.h);g.restore();match+=((phase==="ok"?1:0)-match)*(1-Math.exp(-dt*9));
  if(lines.length&&goal){const bh=(goal.y1-goal.y0)*f.h,s=bh/(SOLID.FOOT-SOLID.HEAD),x0=f.x+goal.cx*f.w-190*s,y0=f.y+goal.y0*f.h-SOLID.HEAD*s;g.beginPath();for(const p of lines){p.forEach((q,i)=>i?g.lineTo(x0+q[0]*380*s,y0+q[1]*900*s):g.moveTo(x0+q[0]*380*s,y0+q[1]*900*s));g.closePath()}g.lineJoin="round";g.strokeStyle=`rgba(255,255,255,${.85*(1-match)})`;g.lineWidth=2;g.setLineDash([7,6]);g.stroke();g.setLineDash([]);if(match>.02){g.globalAlpha=match*.45;g.strokeStyle="#2e9bff";g.lineWidth=8;g.stroke();g.globalAlpha=match;g.strokeStyle="#7eedff";g.lineWidth=2.600;g.stroke();g.globalAlpha=1}}
  let q=g.createLinearGradient(0,0,0,110);q.addColorStop(0,"rgba(5,7,10,.75)");q.addColorStop(1,"rgba(5,7,10,0)");g.fillStyle=q;g.fillRect(0,0,W,110);
  rx+=(ring-rx)*(1-Math.exp(-dt*6));if(rx>.004){const r=16,o=4,w=W-2*o,h=H-2*o,L=2*(w+h)-8*r+2*Math.PI*r;g.beginPath();g.moveTo(o+w/2,o);g.arcTo(o+w,o,o+w,o+h,r);g.arcTo(o+w,o+h,o,o+h,r);g.arcTo(o,o+h,o,o,r);g.arcTo(o,o,o+w,o,r);g.closePath();g.lineCap="round";g.setLineDash([L*rx,L]);g.strokeStyle="rgba(46,155,255,.55)";g.lineWidth=16;g.stroke();g.strokeStyle="#c9f7ff";g.lineWidth=6;g.stroke();g.setLineDash([]);g.lineCap="butt"}});
 /* where to stand: where you stood last time, or anywhere the whole of you fits */
 async function aim(j){lines=[];pose_=j;const old=tagged().filter(r=>r.pose===j).pop(),ar=v.videoWidth/v.videoHeight;goal=null;if(old){const c=await photoCut(old).catch(()=>null);if(c?.at&&c.at.y1-c.at.y0>.4&&Math.abs(c.at.ar-ar)<.12){goal={cx:c.at.cx,y0:c.at.y0,y1:c.at.y1}}
   if(c){const q=canvas(190,450),w=q.getContext("2d",{willReadFrequently:true}),s=900/1240;w.drawImage(c,(380-520*s)/4,0,520*s/2,450);lines=SOLID.trace(w.getImageData(0,0,190,450).data,190,450,128,4,24).map(p=>SOLID.smooth(p,1).map(z=>[(z[0]+.5)/190,(z[1]+.5)/450]))}}
  goal=goal||{cx:.5,y0:.10,y1:.93};loose_=!old}
 let loose_=true,pose_=0;const DIRS=[["Right a touch","Left a touch"],["Forward a touch","Back a touch"],["Left a touch","Right a touch"]];
 async function look(f){const h=384,w=Math.round(h*v.videoWidth/v.videoHeight);if(sm.width!==w||sm.height!==h){sm.width=w;sm.height=h}grab(sg,w,h);const m=await f.look(sm),b=MATTE.box(m,w,h);return b?{cx:(b.x0+b.x1)/2/w,y0:b.y0/h,y1:b.y1/h,wide:(b.x1-b.x0)/(b.y1-b.y0)}:null}
 // fussy at first, then easier the longer it takes: everyone is brought to the same size afterwards, so a rough match will do
 const advise=(b,ease)=>{if(!b)return "Step into the picture";const t=b.y1-b.y0,want=goal.y1-goal.y0;if(b.y0<.012||b.y1>.99)return "Step back a little";if(loose_?t<.45:t<want*(.90-.30*ease))return "Come a little closer";if(!loose_&&t>want*(1.10+.40*ease))return "Step back a little";const dx=b.cx-goal.cx;
  // which way that is depends on which way they face: at the phone, side on after turning to their right, or away from it. A front camera shows it all mirrored
  if(Math.abs(dx)>(loose_?.14:.055+.12*ease))return DIRS[pose_][dx>0!==front?0:1];return ""};
 try{
  if(!await camera())throw Error("camera");let f=null;finder().then(q=>{f=q}).catch(()=>{f=false});api.cue(740);
  for(let j=0;j<3&&!over;){await aim(j);cells.forEach((c,i)=>c.classList.toggle("now",i===j));phase="";if(j)say(j===1?"Turn to your right":"Turn to your right again");else say("Prop the phone up and step back");
   const t0=performance.now();let good=0,was="",least=j?2600:3500;
   for(;;){if(over)return;if(document.hidden)throw Error("away");await wait(90);const t=performance.now()-t0;if(f===null&&t<20000)continue;
    if(f){let b=null;try{b=await look(f)}catch(e){f=false;continue}seen=b;if(t<least)continue;
     // side on, someone is much narrower than from the front
     const turned=j===1?b&&b.wide<.34||t>15000:true,a=advise(b,clamp((t-least-7000)/9000,0,1))||(turned?"":"Turn to your right");if(a){good=0;phase="";if(a!==was||t%1500<120)say(a);was=a;if(t>45000&&b&&b.y0>.012&&b.y1<.99)break;continue}phase="ok";if(++good>=5)break}
    else if(t>(j?6500:11000))break}
   if(over)return;phase="ok";say("Hold it there");api.cue(880);await wait(450);
   for(let n=3;n&&!over;n--){cnt.textContent=n;cnt.style.animation="none";void cnt.offsetWidth;cnt.style.animation="";ring=(4-n)/3;api.cue(740);X.nBuzz(14);await wait(700)}if(over)return;if(document.hidden)throw Error("away");
   const s=Math.min(1,1600/Math.max(v.videoWidth,v.videoHeight)),full=canvas(Math.round(v.videoWidth*s),Math.round(v.videoHeight*s));grab(full.getContext("2d"),full.width,full.height);cnt.textContent="";ring=rx=0;const fl=$(".fl",el);fl.style.animation="none";void fl.offsetWidth;fl.style.animation="upfl .5s ease-out";api.cue(1175,2);X.nS.clip();X.nBuzz([20,40,20]);
   shots[j]={...await api.shrink(full),pose:j};const c=$("canvas",cells[j]),k=Math.max(c.width/full.width,c.height/full.height);c.getContext("2d").drawImage(full,(c.width-full.width*k)/2,(c.height-full.height*k)/2,full.width*k,full.height*k);cells[j].classList.add("got");full.width=1;j++;await wait(500)}
  if(over)return;say("All three done");api.cue(988,3);phase="";lines=[];stop();cells.forEach(c=>c.classList.remove("now"));
  const st=document.createElement("div");st.className="strip";st.innerHTML=`<i class="clip"></i><div class="pp">${POSES.map(()=>'<span><canvas width="236" height="340"></canvas></span>').join("")}<time>${day(api.today())}</time></div>`;st.querySelectorAll("canvas").forEach((c,i)=>c.getContext("2d").drawImage($("canvas",cells[i]),0,0));$(".slot",el).append(st);box.classList.add("print");for(let i=0;i<7;i++){X.nS.hiss(.16,500+i*30,2,.25,700,i*.2);X.nS.tone(92,.16,.12,"sawtooth",96,i*.2)}
  await wait(X.nCalm()?100:1750);if(over)return;const bar=document.createElement("div");bar.className="ubar";bar.innerHTML=`<button type="button" class="ub main" data-a="keep">Keep these</button><button type="button" class="ub" data-a="again">Do it again</button>`;el.append(bar);api.pending(shots);
 }catch(e){if(over)return;stop();api.hold(false);el.innerHTML=`<div class="top2"><button type="button" class="lk" data-a="leave">${svg("back")}Your photos</button></div><div class="sorry"><b>${e.message==="away"?"The booth stopped":"No camera"}</b><p>${e.message==="away"?"It only runs while BothPlates is on the screen.":"Allow the camera in your phone’s settings, or add photos you already have."}</p></div><div class="ubar"><button type="button" class="ub main" data-a="again">Try again</button><button type="button" class="ub" data-a="one">Add one</button></div>`}
 el.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;e.stopPropagation();const a=b.dataset.a;if(a==="out"||a==="leave"){over=true;api.pending(null);api.home()}if(a==="one")api.go("library");if(a==="again"){api.pending(null);booth()}
  if(a==="flip"&&!shots.length){facing=front?"environment":"user";api.facing(facing);booth()}
  if(a==="keep"){b.disabled=true;try{await api.save(shots);api.pending(null);X.nS.clank(12,.6);X.toast("Kept. That’s this month done")}catch(x){b.disabled=false;X.toast("Not saved. Check the free space on this phone and try again.")}}},{once:false});
}

/* THE MIRROR. You now, in a steamed-up gym mirror. Wipe it, and where you wiped is you months ago, in the same place at the same size. */
function mirror(el){
 let j=pose0;const of=k=>strips().map(s=>s.p[k]).filter(Boolean);if(of(j).length<2)j=[0,1,2].find(k=>of(k).length>1)??j;let R=of(j),then=0;
 // four to choose from: the first, and the most recent
 const few=()=>{const a=R.slice(0,-1).map((_,i)=>i);return a.length<=4?a:[0,...a.slice(-3)]};
 el.innerHTML=`<canvas class="cv gm" aria-label="Mirror. Wipe with a finger to see the older photo"></canvas><button type="button" class="lk" data-a="wall">${svg("back")}Your strips</button><div class="cap2"><b></b><span></span></div>
 <div class="seg3" role="group" aria-label="Pose">${POSES.map((p,k)=>`<button type="button" data-p="${k}" aria-pressed="${k===j}"${of(k).length<2?" disabled":""}>${p}</button>`).join("")}</div><div class="tag" aria-hidden="true"></div><div class="pick4" role="group" aria-label="Which date is under the steam"></div>
 <div class="ubar"><button type="button" class="ub main" data-a="in">${svg("cam")}Step in</button><button type="button" class="ub" data-a="all" aria-pressed="false">Wipe it all</button><button type="button" class="ub" data-a="steam" aria-label="Steam it up again">${svg("steam")}</button></div>`;
 const cv=$(".gm",el);let g=null;try{g=cv.getContext("webgl",{alpha:false,antialias:false})}catch(e){}if(!g){$(".cap2 span",el).textContent="This phone can’t draw the mirror.";return}
 const sh=(t,s)=>{const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(q));return q},p=g.createProgram();
 g.attachShader(p,sh(g.VERTEX_SHADER,"attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"));
 g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision highp float;varying vec2 v;uniform sampler2D N,O,M;uniform vec2 px;uniform float fog,time;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 vec3 beads(vec2 q){vec2 i=floor(q),f=fract(q)-.5;float r=h(i);vec2 o=(vec2(h(i+7.1),h(i+3.7))-.5)*.5;float s=.10+.26*r*r,d=length(f-o);return vec3((f-o)/s*smoothstep(s,s*.6,d),smoothstep(s,s*.7,d)*step(.35,r));}
 void main(){vec2 e=px*3.;float m=texture2D(M,v).r,l=texture2D(M,v-vec2(e.x,0.)).r,r=texture2D(M,v+vec2(e.x,0.)).r,t=texture2D(M,v-vec2(0.,e.y)).r,b=texture2D(M,v+vec2(0.,e.y)).r;vec2 n=vec2(r-l,b-t);
  float w=smoothstep(.34,.54,m),rim=smoothstep(.10,.34,m)*(1.-smoothstep(.50,.80,m));
  vec2 bend=-n*rim*.030;vec3 old=texture2D(O,v+bend).rgb;
  // steam: softened, pale, and covered in fine beads of water
  vec3 s=vec3(0.),clear=texture2D(N,v).rgb;float rr=2.+5.*fog;for(int i=0;i<14;i++){float f=float(i)+.5,q=f*2.39996,d=sqrt(f/14.)*rr;s+=texture2D(N,v+px*d*vec2(cos(q),sin(q))).rgb;}s/=14.;s=mix(clear,s,smoothstep(.05,.6,fog));
  vec2 q=v/px;vec3 d1=beads(q/9.),d2=beads(q/17.+3.3);float dots=max(d1.z*.8,d2.z);vec2 dn=mix(d1.xy,d2.xy,step(.5,d2.z));vec3 bead=texture2D(N,v-dn*px*7.).rgb;
  float edge=smoothstep(0.,.5,length(v-vec2(.5,.42))*1.25);float hz=fog*(.20+.62*edge*edge);vec3 mist=mix(s,vec3(.60,.70,.78),hz);mist=mix(mist,bead*1.05+.10*smoothstep(.2,-.9,dn.y+dn.x*.4),dots*min(1.,fog*1.1)*(.30+.55*edge));
  vec3 c=mix(mist,old,w);
  // the wet edge of a wipe: a bead of water that catches the light
  float li=dot(normalize(n+1e-5),normalize(vec2(.5,.85)));c+=vec3(.75,.92,1.)*rim*(.10+.55*max(li,0.)*smoothstep(.02,.16,length(n)));c*=1.-rim*.30*max(-li,0.);
  gl_FragColor=vec4(c,1.);}`));g.linkProgram(p);g.useProgram(p);
 const qb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(p,0,"a");g.vertexAttribPointer(g.getAttribLocation(p,"a"),2,g.FLOAT,false,0,0);
 const tex=[0,1,2].map(i=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);for(const [a,b] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);return t}),u=n=>g.getUniformLocation(p,n);["N","O","M"].forEach((n,i)=>g.uniform1i(u(n),i));
 const put=(i,c)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex[i]);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c)};
 const FT=SOLID.FOOT/SOLID.FH,HD=SOLID.HEAD/SOLID.FH,mk=()=>canvas(2,2),NC=mk(),OC=mk(),MC=mk(),mg=MC.getContext("2d");let W=0,H=0,dirty=true,ready=false,fog=X.nCalm()?.5:0,fogTo=.80,drips=[],idle=0,wiped=0;const wall=new Image;wall.src=X.NI+"hall.webp";
 /* both of you stand on the same spot, at the same height */
 async function room(c,row){const im=await photoCut(row);if(!im)return false;await wall.decode().catch(()=>{});const w=c.width=Math.round(W*2),h=c.height=Math.round(H*2),q=c.getContext("2d");const s=Math.max(w/770,h/1673*1.05);q.drawImage(wall,(w-770*s)/2,h-1673*s*.985,770*s,1673*s);let f=q.createRadialGradient(w/2,h*.38,0,w/2,h*.38,h*.5);f.addColorStop(0,"rgba(120,160,195,.40)");f.addColorStop(1,"rgba(120,160,195,0)");q.fillStyle=f;q.fillRect(0,0,w,h);
  const tall=(FT-HD)*1240,room=h-2*(92+158),k=room/tall,Y=2*92-HD*1240*k,x=w/2-260*k,ft=Y+FT*1240*k;q.save();q.translate(w/2,ft);q.scale(1,.15);f=q.createRadialGradient(0,0,3,0,0,200*k);f.addColorStop(0,"rgba(0,0,0,.9)");f.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=f;q.fillRect(-w,-w,2*w,2*w);q.restore();q.save();q.globalAlpha=.16;q.translate(0,2*ft);q.scale(1,-1);q.drawImage(im,x,Y,520*k,1240*k);q.restore();q.drawImage(im,x,Y,520*k,1240*k);f=q.createLinearGradient(0,h-2*170,0,h);f.addColorStop(0,"rgba(5,7,10,0)");f.addColorStop(.42,"rgba(5,7,10,.86)");f.addColorStop(1,"#05070a");q.fillStyle=f;q.fillRect(0,h-340,w,340);return true}
 const D=()=>strips().map(s=>s.date),dt=i=>name(R[i].date,D());
 async function set(both){const t=[R[then].id,j]+"",now=R[R.length-1];ready=!both&&ready;let ok=true;if(both)ok=await room(NC,now);if(ok)ok=await room(OC,R[then]);if(t!==[R[then].id,j]+""||el.gone)return;busy?.off();busy=null;if(!ok){$(".cap2 b",el).textContent="Not this one";$(".cap2 span",el).textContent="Couldn’t find you in that photo";return}if(both)put(0,NC);put(1,OC);ready=true;dirty=true;say()}
 const picks=()=>{$(".pick4",el).innerHTML=few().map(i=>`<button type="button" data-d="${i}" aria-pressed="${i===then}">${dt(i)}</button>`).join("")};picks();let busy=null;setTimeout(()=>{if(!ready&&!el.gone)busy=going(el,"Lining the two of you up")},500);
 const cs=surface(el,".gm",c=>{if(c.W===W&&c.H===H)return;W=c.W;H=c.H;MC.width=Math.round(W/1.5);MC.height=Math.round(H/1.5);mg.fillStyle="#000";mg.fillRect(0,0,MC.width,MC.height);g.viewport(0,0,cv.width,cv.height);set(true)});
 /* a finger's worth of glass, soft at the edges */
 const dab=(x0,y0,x1,y1,r)=>{const k=1/1.5,d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/(r*.22)));for(let i=1;i<=n;i++){const x=(x0+(x1-x0)*i/n)*k,y=(y0+(y1-y0)*i/n)*k,q=mg.createRadialGradient(x,y,0,x,y,r*k);q.addColorStop(0,"rgba(255,255,255,.85)");q.addColorStop(.62,"rgba(255,255,255,.55)");q.addColorStop(1,"rgba(255,255,255,0)");mg.fillStyle=q;mg.fillRect(x-r*k,y-r*k,2*r*k,2*r*k)}dirty=true};
 const drip=(x,y)=>{if(!X.nCalm())drips.push({x,y,v:14+Math.random()*30,l:60+Math.random()*170,w:Math.random()*6,wait:.25+Math.random()*1.1})};
 const tag=$(".tag",el);let last_=null,hush=0;const BR=34;
 const at=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 cv.addEventListener("pointerdown",e=>{if(e.button)return;auto=null;cv.setPointerCapture(e.pointerId);last_=at(e);dab(...last_,...last_,BR);idle=0;tag.textContent=dt(then);tag.style.opacity=1;move(last_)});
 const move=q=>{tag.style.transform=`translate(${clamp(q[0]-30,8,W-80)}px,${Math.max(60,q[1]-78)}px)`};
 cv.addEventListener("pointermove",e=>{if(!last_)return;for(const o of e.getCoalescedEvents?.()||[e]){const q=at(o);const d=Math.hypot(q[0]-last_[0],q[1]-last_[1]);if(d<1)continue;dab(...last_,...q,BR);wiped+=d;hush+=d;if(hush>26){hush=0;X.nS.tone(620+Math.random()*260,.05,.035,"sine",900);X.nS.hiss(.05,1900,1.5,.12);X.nBuzz(3)}if(Math.random()<d/210)drip(q[0]+(Math.random()-.5)*BR,q[1]+BR*.72);last_=q}move(last_);idle=0});
 for(const v of ["pointerup","pointercancel"])cv.addEventListener(v,()=>{if(!last_)return;drip(last_[0],last_[1]+BR*.7);last_=null;tag.style.opacity=0;if(wiped>120)fogTo=.34});
 const clear=()=>{mg.globalCompositeOperation="source-over";mg.fillStyle="#000";mg.fillRect(0,0,MC.width,MC.height);drips=[];dirty=true};
 const steam=()=>{all(false);fogTo=.80;wiped=0;fade=.55;X.nS.hiss(.7,700,.8,.30,2600)};let fade=0,full=0,fullTo=0;
 const all=on=>{fullTo=on?1:0;$("[data-a=all]",el).setAttribute("aria-pressed",on);$("[data-a=all]",el).textContent=on?"Back to now":"Wipe it all";say();X.nS.hiss(.3,1600,1,.2,700);if(!on)fade=Math.max(fade,.4)};
 const say=()=>{$(".cap2 b",el).textContent=fullTo?dt(then):"You now";$(".cap2 span",el).textContent=fullTo?since(R[0].date,R[then].date):"Wipe to see "+dt(then)};say();
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.a;e.stopPropagation();if(b.dataset.p!=null){pose0=j=+b.dataset.p;R=of(j);then=Math.min(then,R.length-2);el.querySelectorAll("[data-p]").forEach(q=>q.setAttribute("aria-pressed",q===b));picks();set(true);X.nS.slab()}if(b.dataset.d!=null){then=+b.dataset.d;el.querySelectorAll("[data-d]").forEach(q=>q.setAttribute("aria-pressed",q===b));say();set(false);X.nS.tick(then)}
  if(a==="steam"){auto=null;steam()}if(a==="all"){auto=null;all(!fullTo)}if(a==="in")booth();if(a==="wall")photos()});
 el.addEventListener("gone",()=>{cs.ro.disconnect();g.getExtension("WEBGL_lose_context")?.loseContext()});
 /* one wipe on its own, so nobody has to be told */
 let auto=X.nCalm()?null:{t:-1.1};const path=t=>{const q=t*4,s=Math.floor(q),f=q-s,e=f*f*(3-2*f),x=s%2?1-e:e;return [W*(.12+.335*x),92+(H-256)*(.225+.40*t)]};
 let mt=0;
 loop(el,(dt,t)=>{if(!ready)return;const f=fog;fog+=(fogTo-fog)*(1-Math.exp(-dt*1.500));if(Math.abs(f-fog)>.001)dirty=true;
  if(auto){const a=auto.t;auto.t+=dt/2.300;if(auto.t>0){const p0=path(Math.max(0,a)),p1=path(Math.min(1,auto.t));dab(...p0,...p1,BR*1.15);if(Math.random()<.05)drip(p1[0],p1[1]+BR*.7);if(auto.t>=1){auto=null;fogTo=.32}}}
  for(const d of drips){if(d.wait>0){d.wait-=dt;continue}const v=d.v*(1+.8*Math.sin(t*5+d.w)),y=d.y+v*dt*2;dab(d.x,d.y,d.x+Math.sin(y*.09+d.w)*.35,y,6.500);d.x+=Math.sin(y*.09+d.w)*.35;d.l-=y-d.y;d.y=y}drips=drips.filter(d=>d.l>0&&d.y<H-150);
  if(full!==fullTo){full=clamp(full+Math.sign(fullTo-full)*dt*2.200,0,1);if(fullTo){const y=full*H/1.5;const q=mg.createLinearGradient(0,y-50,0,y);q.addColorStop(0,"#fff");q.addColorStop(1,"rgba(255,255,255,0)");mg.fillStyle="#fff";mg.fillRect(0,0,MC.width,Math.max(0,y-50));mg.fillStyle=q;mg.fillRect(0,y-50,MC.width,50);if(full===1){mg.fillStyle="#fff";mg.fillRect(0,0,MC.width,MC.height)}}dirty=true}
  // steam creeps back over a wipe after a while
  idle+=dt;if(fade>0||idle>40&&!fullTo&&!auto){const s=fade>0?.10:.008;fade-=dt;mt+=dt;if(mt>.03){mt=0;mg.fillStyle=`rgba(0,0,0,${s})`;mg.fillRect(0,0,MC.width,MC.height);dirty=true;if(fade<=0&&fade>-dt*1.5&&s===.10)clear()}}
  if(!dirty)return;dirty=false;put(2,MC);g.uniform2f(u("px"),1/W,1/H);g.uniform1f(u("fog"),fog);g.uniform1f(u("time"),t);g.drawArrays(g.TRIANGLE_STRIP,0,4)});
}
const forget=(kind,id)=>{const k=(kind==="scan"?"s":"p")+id;PIC.delete(k);SC.delete(k);solids.delete(id);return drop(k)};
return {scans,photos:typeof photos==="function"?photos:null,booth:typeof booth==="function"?booth:null,forget,_:{scanCut,photoCut,solid,finder}};
};
