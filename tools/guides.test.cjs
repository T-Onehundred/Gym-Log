// Run with node --test tools/guides.test.cjs. Exercises the actual inline app functions and the service worker.
const assert=require("node:assert/strict");
const {test}=require("node:test");
const {readFileSync,existsSync,readdirSync}=require("node:fs");
const {join}=require("node:path");
const vm=require("node:vm");
const root=join(__dirname,"..");
const html=readFileSync(join(root,"index.html"),"utf8"),worker=readFileSync(join(root,"sw.js"),"utf8");
const line=start=>html.split("\n").find(l=>l.startsWith(start));
function slice(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert(a>=0&&b>a);return html.slice(a,b)}
const lib=vm.runInNewContext([line("const GA="),line("const GX="),line("const gdKey="),line("const gx="),slice("const MORE=","\nfunction gdHTML("),"const esc=String;","const swaps={};const getE=id=>names[id]&&{n:names[id]},eid=id=>swaps[id]||id;",slice("function gdFiles(","/* Fetch them while"),"({GA,names,swaps,gdFiles,gx,gdKey})"].join("\n"),
 {names:{a:"Hammer curl",b:"Barbell curl",c:"No such lift",z:"Seated leg curl"}});
const plan=[{b:[[["a"],["c"]]]},{b:[[["b"]],[["a"]]]}];

test("every illustration the app names is in the repo, and every file there is used",()=>{
 const used=new Set(lib.GA.flatMap(g=>g.f));
 for(const f of used)assert(existsSync(join(root,"guides",f)),f);
 for(const d of readdirSync(join(root,"guides")))for(const f of readdirSync(join(root,"guides",d)))assert(used.has(d+"/"+f),"unused: "+d+"/"+f);
});
test("every moving strip the app names is in the repo, every one there is used, and it is saved with its pictures",()=>{
 const used=new Set(lib.GA.flatMap(g=>g.v||[]));assert(used.size>=27);
 for(const f of used)assert(existsSync(join(root,"guides-ice",f)),f);
 for(const f of readdirSync(join(root,"guides-ice","s")))assert(used.has("s/"+f),"unused: s/"+f);
 for(const g of lib.GA)if(g.v)assert.equal(g.v,g.f[0].replace("b/","s/").replace("-1.webp",".webp"));
 const g=lib.GA.find(g=>g.v);lib.swaps.a="v";lib.names.v=g.n[0];
 try{const f=lib.gdFiles(plan,0);for(const x of [...g.f,g.v])assert(f.includes(x),x)}finally{delete lib.swaps.a}
});
// Every exercise in the 5-day program, the plans built from the questions, older logs and all their swaps.
test("every exercise has written cues and a start and move picture",()=>{
 const all=vm.runInNewContext([slice("const JOE=[","let P=JOE"),line("const LEGACY="),line("const ALTX="),slice("const LIB={","const TPL="),
  "[...new Set([...JOE.flatMap(d=>d.b.flat()).flatMap(e=>[e[1],e[6]]),...LEGACY.flatMap(e=>[e[1],e[6]]),...Object.values(ALTX).flat(),...Object.values(LIB).flatMap(e=>[e[0],e[1]])])]"].join("\n"));
 assert(all.length>=175);
 for(const n of all){
  const g=lib.gx(n);assert(g&&g[0].length>20,"no cue: "+n);
  const p=lib.GA[g[1]];assert(p,"no picture: "+n);
  assert.equal(p.f.length,2,n);assert(p.a.length===2&&p.a.every(a=>a.length>5),"no alt text: "+n);
  assert(p.n.map(x=>x.toLowerCase()).includes(n.toLowerCase()),"the picture is not listed for: "+n);
 }
});
// The tint has to agree with the muscle map in Progress, which goes by the lift's ID as well as its name.
test("each picture's main muscle is the one the app counts for that lift",()=>{
 const src=[slice("const pbGroups={","// One entry per lift"),slice("const JOE=[","let P=JOE"),line("const LEGACY="),line("const ALTX="),slice("const LIB={","const TPL="),
  "const out=[];for(const e of [...JOE.flatMap(d=>d.b.flat()),...LEGACY])out.push([e[1],pbMuscle(e[0],e[1])]);for(const [id,e] of Object.entries(LIB))out.push([e[0],pbMuscle(id,e[0])]);out"].join("\n");
 for(const [name,muscle] of vm.runInNewContext(src))assert.equal(lib.GA[lib.gx(name)[1]].m,muscle,name);
 for(const g of lib.GA)assert(!g.x.includes(g.m)&&lib.gdKey(g).includes("Main: "+g.m.toLowerCase()),g.n[0]);
});
test("the next workout's pictures come first, once each, and exercises without one are skipped",()=>{
 const files=lib.gdFiles(plan,1);
 assert.equal(files.length,4);assert.equal(new Set(files).size,4);
 assert.match(files[0],/barbell-curl/);
 assert.match(lib.gdFiles(plan,0)[0],/hammer-curl/);
 assert.equal(lib.gdFiles(plan,9).length,4);
});
test("a swapped exercise saves the pictures of its replacement",()=>{
 lib.swaps.b="z";
 try{assert.match(lib.gdFiles(plan,1)[0],/seated-leg-curl/)}finally{delete lib.swaps.b}
});

function boot({kept={},online=true,full=false}={}){
 const on={},stores={"gym-log-guides-v1":new Map(Object.entries(kept)),"gym-log-v1":new Map(),"other-app":new Map()},asked=[];
 const caches={keys:async()=>Object.keys(stores),delete:async k=>delete stores[k],open:async k=>{const m=stores[k]||(stores[k]=new Map());
  return {match:async r=>m.get(r.url||r),put:async(r,v)=>{if(full)throw Error("quota");m.set(r.url||r,v)},addAll:async()=>{}}}};
 const scope="https://x.test/Gym-Log/";
 vm.runInNewContext(worker,{URL,Request:class{},Response:{error:()=>"error"},setTimeout,clearTimeout,caches,location:{origin:"https://x.test"},
  fetch:async r=>{asked.push(r.url);if(!online)throw Error("offline");return {ok:true,status:200,clone:()=>"saved "+r.url}},
  self:{registration:{scope},clients:{claim:async()=>{}},skipWaiting(){},addEventListener:(k,f)=>on[k]=f}});
 const get=async path=>{let out;on.fetch({request:{url:scope+path,method:"GET",mode:"no-cors"},respondWith:p=>out=p,waitUntil(){}});return out};
 return {get,on,stores,asked,scope};
}
const pic="guides-ice/b/hammer-curl-1.webp",url="https://x.test/Gym-Log/"+pic;
test("a picture is kept once fetched, then opens without signal or another download",async()=>{
 const a=boot();await a.get(pic);
 assert.equal(a.stores["gym-log-guides-v1"].get(url),"saved "+url);
 const b=boot({kept:{[url]:"kept"},online:false});
 assert.equal(await b.get(pic),"kept");assert.equal(b.asked.length,0);
});
test("a picture still shows when the phone has no room to keep it",async()=>{
 const res=await boot({full:true}).get(pic);assert.equal(res.status,200);
});
test("an update clears the old app files but keeps the pictures and other apps' caches",async()=>{
 const a=boot({kept:{[url]:"kept"}});let done;a.on.activate({waitUntil:p=>done=p});await done;
 assert.deepEqual(Object.keys(a.stores).sort(),["gym-log-guides-v1","other-app"]);
 assert.equal(a.stores["gym-log-guides-v1"].size,1);
});
