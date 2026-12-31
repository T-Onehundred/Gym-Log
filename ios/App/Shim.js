/* Runs in the page before any of BothPlates does. It gives the page the things an iPhone web view leaves out or does badly: location that keeps going
   behind a locked screen, real taps, sharing, saving files, printing, and a second copy of the log. Everything goes through one door,
   webkit.messageHandlers.bothplates, which answers with a promise. index.html stays the same file the website uses. */
(()=>{
 const info=__BP_INFO__,door=window.webkit?.messageHandlers?.bothplates;if(!door||window.BPApp)return;
 const call=(type,data)=>door.postMessage({type,data:data??null}),tell=(type,data)=>{call(type,data).catch(()=>{})},put=(o,k,v)=>{try{Object.defineProperty(o,k,{configurable:true,get:()=>v})}catch(e){}};
 const dataURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
 const quit=()=>new DOMException("Cancelled","AbortError");

 /* ---- location. The app measures and keeps every position. While the page is in view each one is passed on at once. Behind a lock they wait,
    and the page collects them before it draws anything, each with the time it was really taken. ---- */
 let watchN=0,late=false;const eyes=new Map();
 const place=(p,was)=>({late:was,timestamp:p[0],coords:{latitude:p[1],longitude:p[2],accuracy:p[3],altitude:p[4],altitudeAccuracy:p[5],heading:null,speed:null}});
 const hand=(list,was)=>{for(const p of list||[])for(const [ok] of [...eyes.values()])try{ok(place(p,was))}catch(e){setTimeout(()=>{throw e})}};
 const geo={
  watchPosition(ok,no,o={}){const id=++watchN;eyes.set(id,[ok,no]);call("gps.on",{since:o.since||0,cap:o.cap||8}).then(r=>{if(r?.error&&eyes.has(id))no?.({code:r.error,message:"",PERMISSION_DENIED:1});else if(eyes.has(id))hand(r?.points,true)},()=>{});return id},
  clearWatch(id){if(eyes.delete(id)&&!eyes.size)tell("gps.off")},
  getCurrentPosition(ok,no){call("gps.once").then(r=>r?.point?ok(place(r.point,false)):no?.({code:r?.error||2,message:""}),()=>no?.({code:2,message:""}))}};
 put(navigator,"geolocation",geo);
 const collect=()=>{if(!eyes.size&&!heart)return;late=true;const done=()=>{late=false};setTimeout(done,4000);Promise.all([eyes.size?call("gps.take").then(r=>hand(r?.points,true)):null,heart?call("heart.take").then(hear):null]).then(done,done)};
 /* ---- live heart rate, from Bluetooth. The page sets onHear when it starts listening. Readings that waited behind a lock come together when it wakes. ---- */
 let heart=null;const hear=news=>{if(news)try{heart?.(news)}catch(e){setTimeout(()=>{throw e})}};
 /* first in line for this event, ahead of the page's own listeners */
 document.addEventListener("visibilitychange",()=>{if(document.hidden)keep(true);else collect()},true);

 /* ---- taps, the screen, sharing, copying a picture, saving a file, printing ---- */
 put(navigator,"vibrate",p=>{tell("haptic",{p:Array.isArray(p)?p:[p]});return true});
 put(navigator,"standalone",true);
 put(navigator,"wakeLock",{request:async()=>{await call("awake",{on:true});return {released:false,addEventListener(){},removeEventListener(){},async release(){if(this.released)return;this.released=true;await call("awake",{on:false})}}}});
 /* A backup with photos can be hundreds of megabytes, too much for one message. Anything over PART goes over in pieces, and the app puts them in a file. */
 const PART=3e6,pieces=async(name,b)=>{for(let at=0;at<b.size;at+=PART)if(!(await call("part",{name,first:!at,data:await dataURL(b.slice(at,at+PART))}))?.ok)throw Error("part");return {name,parts:true}};
 const pack=async fs=>{const out=[];for(const f of fs||[]){const name=f.name||"BothPlates";out.push(f.size>PART?await pieces(name,f):{name,type:f.type,data:await dataURL(f)})}return out};
 put(navigator,"canShare",d=>!!d&&(!!d.text||!!d.url||!!d.files?.length));
 put(navigator,"share",async d=>{const r=await call("share",{title:d.title||"",text:d.text||"",url:d.url||"",files:await pack(d.files)});if(!r?.done)throw quit()});
 put(navigator,"clipboard",{writeText:async t=>{await call("copy",{text:String(t)})},readText:async()=>(await call("paste"))?.text||"",
  write:async items=>{for(const i of items){const t=i.types.find(x=>/^image\//.test(x));if(t){await call("copy",{image:await dataURL(await i.getType(t))});return}const b=await i.getType("text/plain");await call("copy",{text:await b.text()})}}});
 /* a link with a download name: the bytes go to the share sheet, where Save to Files is */
 const saveLink=a=>{if(!a?.download||!/^(blob|data):/.test(a.href))return false;const name=a.download;fetch(a.href).then(r=>r.blob()).then(async b=>call("save",b.size>PART?await pieces(name,b):{name,data:await dataURL(b)})).catch(()=>{});return true};
 const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!saveLink(this))click.call(this)};
 document.addEventListener("click",e=>{const a=e.isTrusted&&e.target.closest?.("a[download]");if(a&&saveLink(a)){e.preventDefault();e.stopPropagation()}},true);
 window.print=()=>tell("print");

 /* ---- a second copy of the log. The page keeps it in web storage. The app keeps a copy beside it, and puts it back if that is ever found empty. ---- */
 let due=0,last="";
 const keep=now=>{clearTimeout(due);const go=()=>{try{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}if(o["gym.profiles"]==null)return;const s=JSON.stringify(o);if(s===last)return;last=s;tell("vault.put",{log:s})}catch(e){}};if(now)go();else due=setTimeout(go,3000)};
 for(const f of ["setItem","removeItem","clear"]){const real=Storage.prototype[f];Storage.prototype[f]=function(...a){const r=real.apply(this,a);if(this===window.localStorage)keep();return r}}
 addEventListener("pagehide",()=>keep(true));
 try{if(localStorage.getItem("gym.profiles")==null&&!sessionStorage.getItem("bp.vault")){sessionStorage.setItem("bp.vault","1");call("vault.get").then(r=>{if(!r?.log||localStorage.getItem("gym.profiles")!=null)return;const o=JSON.parse(r.log);for(const k in o)localStorage.setItem(k,o[k]);location.reload()},()=>{})}}catch(e){}

 window.BPApp={...info,call,tell,get late(){return late},hand,hear,set onHear(f){heart=f},
  mail:async m=>{const r=await call("mail",m);return !!r?.done},
  story:async file=>(await call("story",{image:await dataURL(file)}))?.result||"none"};
})();
