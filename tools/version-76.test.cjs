/* Version 76: your own plan, your own exercises, and fixing a saved workout. */
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(process.env.INDEX||path.join(__dirname,"../index.html"),"utf8");
const slice=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert.ok(a>=0&&b>a,"missing "+from);return html.slice(a,b)};
const run=(code,out,ctx={})=>vm.runInNewContext(code+`;(${out})`,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x),baseId=x=>String(x).split("~")[0];

test("a changed rep range keeps the history and works the next weight out afresh",()=>{
 const code=slice("const askedFor=","function saveState(){"),row={id:"bench",n:"Bench",s:3,lo:3,hi:5},ED={d1:{bench:row}};
 const S=[{week:2,day:"d1",tg:{bench:[3,8,12]},log:[{ex:"bench",n:"Bench",w:60,r:10}]}];
 const ctx={S,D:{week:3},P:[{id:"d1"}],ED,baseId,isObj,getE:()=>row};
 const a=plain(run(code,"aim(getE(),lastFor('bench'))",{...ctx}));
 assert.equal(a.k,"range");assert.ok(a.w>60&&a.w<80,"about the same effort for fewer reps, got "+a.w);
 // the same range as last time: nothing changes
 assert.notEqual(run(code,"aim({...getE(),lo:8,hi:12},lastFor('bench'))",{...ctx}).k,"range");
 // a workout from before targets were kept
 assert.notEqual(run(code,"aim(getE(),lastFor('bench'))",{...ctx,S:[{...S[0],tg:undefined}]}).k,"range");
});

test("a renamed day keeps its history",()=>{
 const f=run(slice("function sameDay(","function nextDay("),"{sameDay,dayLike}",{P:[{id:"d1",n:"Push",was:["Upper"]}]});
 assert.equal(f.sameDay({day:"d1",dayN:"Upper"},{id:"d1",n:"Push",was:["Upper"]}),true);
 assert.equal(f.sameDay({day:"d1",dayN:"Legs"},{id:"d1",n:"Push",was:["Upper"]}),false);
 assert.equal(f.dayLike({day:"d1",dayN:"Upper"},{day:"d1",dayN:"Push"}),true);
 assert.equal(f.dayLike({day:"d1",dayN:"Legs"},{day:"d1",dayN:"Push"}),false);
});

const rec=run(slice("function reRecord(","\n}\n")+"\n}","reRecord",{bests:l=>{const o={};for(const s of l)for(const x of s.log)if(!o[x.ex]||x.w>o[x.ex].v)o[x.ex]={v:x.w};return o}});
const ses=(id,ts,w,prs)=>({id,ts,prs,log:[{ex:"bench",w},{ex:"squat",w:100}]});
test("fixing a mistyped weight gives the best back to the workout that earned it",()=>{
 const list=[ses("c",3,65,[]),ses("b",2,60,["bench"]),ses("a",1,50,[])]; // b was 600 before the fix, so c never got its best
 const out=plain(rec(list,["bench"],2));
 assert.deepEqual(out.map(s=>s.prs),[["bench"],["bench"],[]]);
 assert.deepEqual(out.map(s=>s.id),["c","b","a"]);
});
test("bests of other lifts, and of earlier workouts, are left alone",()=>{
 const list=[ses("c",3,40,["squat"]),ses("b",2,60,["bench","squat"]),ses("a",1,50,["bench"])];
 const out=plain(rec(list,["bench"],2));
 assert.deepEqual(out[2].prs,["bench"]);assert.deepEqual(out[0].prs,["squat"]);assert.deepEqual([...out[1].prs].sort(),["bench","squat"]);
});

test("steppers keep a row the plan checker accepts",()=>{
 const step=run(slice("const secs=","\n")+slice("const RESTS=","const stepsHTML="),"stepRow");
 const r=["a","A",3,8,12,"2 min","B",null,null,null],go=(k,by,n)=>{for(let i=0;i<n;i++)step(r,k,by);return r};
 assert.equal(go("s",-1,20)[2],1);assert.equal(go("s",1,20)[2],10);
 go("lo",1,10);assert.deepEqual([r[3],r[4]],[18,18]);go("hi",-1,30);assert.deepEqual([r[3],r[4]],[1,1]);
 assert.equal(go("rest",1,20)[5],"5 min");assert.equal(go("rest",-1,20)[5],"30 s");
 r[5]="100 s";assert.equal(go("rest",1,1)[5],"2 min");
 const clean=run(slice("const LIB=","let A=null,stp=0;")+slice("function cleanPlan(","function cleanProfile("),"cleanPlan");
 assert.ok(Array.isArray(clean([{id:"d1",n:"Mine",f:"Your own mix",was:["Old"],b:[[r]]}])));
 assert.deepEqual(plain(clean([{id:"d1",n:"Mine",f:"Your own mix",was:["Old",5,"<b>"],b:[[r]]}]))[0].was,["Old"]);
});

test("own exercises from storage or a backup are checked",()=>{
 const clean=run(slice("const cleanOwn=","\nlet OWN="),"cleanOwn",{rowsOf:v=>Array.isArray(v)?v.filter(isObj):[]});
 assert.deepEqual(plain(clean([{id:"own-a",n:'<img src="x">Sled',m:"Quads",k:"nope"},{id:"own-a",n:"Twice"},{id:"bench",n:"Not own"},{id:"own-b",n:" "},{id:"own-c",n:"Old",m:"Back",k:"bar",off:true}])),
  [{id:"own-a",n:"img src=xSled",m:"Quads",k:"stack"},{id:"own-c",n:"Old",m:"Back",k:"bar",off:true}]);
 assert.deepEqual(plain(clean("x")),[]);
});

test("every added exercise has a muscle, a cue and a name of its own",()=>{
 const more=run(slice("const MORE=","\nfor(const [n,,cue]"),"MORE"),groups=new Set(["Chest","Back","Shoulders","Biceps","Triceps","Forearms","Core","Quads","Hamstrings","Glutes","Calves"]);
 assert.equal(new Set(more.map(m=>m[0].toLowerCase())).size,more.length);
 for(const [n,m,cue] of more){assert.ok(groups.has(m),n);assert.ok(cue.length>40,n);assert.doesNotMatch(n,/[<>"]/)}
});

test("every added exercise has a picture of its own main muscle, listed under its name",()=>{
 const line=start=>html.split("\n").find(l=>l.startsWith(start));
 const {GA,gx,MORE}=run([line("const GA="),line("const GX="),line("const gx="),slice("const MORE=","\nfunction gdHTML(")].join("\n"),"({GA,gx,MORE})");
 assert.equal(MORE.length,29);
 for(const [n,m,cue] of MORE){const g=gx(n);assert.equal(g[0],cue,n);const p=GA[g[1]];assert.ok(p,"no picture: "+n);assert.ok(p.n.includes(n),n);assert.equal(p.m,m,n)}
});

test("backups carry own exercises, and the narrow-phone rule for Report an issue comes last",()=>{
 assert.match(slice("const backupCode=","\n"),/OWN,S/);assert.match(html,/OWN:read\("lifts",\[\]\)/); // Settings, and the page shown when the app can’t start
 assert.match(slice("async function restoreCode(","takeST&&"),/cleanOwn\(o\.OWN\)/);
 assert.ok(html.lastIndexOf(".rkind{grid-template-columns:1fr 1fr}")>html.indexOf(".rkind{display:grid;grid-template-columns:repeat(4,1fr)"));
});

test("a watch file finds an exercise of your own by its name, and an edited date moves the start with it",()=>{
 const f=run(slice("function liftFor(","\n/* A workout already in the log"),"liftFor",{P:[],S:[],E:{},altsOf:()=>[],altId:(a,b)=>a+b,OWN:[{id:"own-a",n:"Zercher squat"}]});
 assert.deepEqual(plain(f("zercher squat")),{ex:"own-a",n:"Zercher squat"});
 assert.equal(f("Dips").ex,"g-dips");
 assert.match(html,/const next=\{\.\.\.s,ts,date:w\.date,mins:m,log\};if\(\+s\.start\)next\.start=\+s\.start\+ts-s\.ts;/);
});
