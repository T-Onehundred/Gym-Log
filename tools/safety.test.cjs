const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const zlib=require("node:zlib");
const html=require("node:fs").readFileSync(process.env.INDEX||require("node:path").join(__dirname,"../index.html"),"utf8");
const slice=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a+1);assert.ok(a>=0&&b>a,"missing "+from);return html.slice(a,b)};
const plain=x=>JSON.parse(JSON.stringify(x));
const sha=async s=>Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))).toString("hex");

/* The first script's storage helpers, with a pretend clock and storage. */
function store(saved={}){
 const m=new Map(Object.entries(saved).map(([k,v])=>[k,JSON.stringify(v)])),clock={now:1e12};
 const localStorage={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k)};
 const ctx={localStorage,crypto,TextEncoder,btoa,Date:{now:()=>clock.now}};
 vm.runInNewContext(slice("const SEEN={}","const enc=")+";Object.assign(this,{ls,peopleOf,planOK,protOf,protDays,mealsOf,draftOf,rowsOf,makePin,pinFits,tryPin})",ctx);
 return {...ctx,clock,read:k=>JSON.parse(localStorage.getItem(k))};
}

test("a new PIN is salted, and only the right one fits",async()=>{
 const {makePin,pinFits}=store(),a=await makePin("4821"),b=await makePin("4821");
 assert.match(a,/^2:[0-9a-f]{32}:[0-9a-f]{64}$/);assert.notEqual(a,b);
 assert.equal(await pinFits({id:"p",pin:a},"4821"),true);assert.equal(await pinFits({id:"p",pin:a},"4822"),false);
});

test("PINs saved by older versions still open, and are replaced with the stronger kind",async()=>{
 for(const old of [await sha("p:4821"),"x"+btoa("p:4821")]){
  const s=store({"gym.profiles":[{id:"o",name:"Other",pin:null},{id:"p",name:"Ann",pin:old}]}),q={id:"p",pin:old};
  assert.notEqual(await s.tryPin(q,"1111"),"");assert.equal(s.read("gym.profiles")[1].pin,old);
  assert.equal(await s.tryPin(q,"4821"),"");
  const now=s.read("gym.profiles");assert.match(now[1].pin,/^2:/);assert.equal(now[0].pin,null);
  assert.equal(await s.tryPin(now[1],"4821"),"");assert.notEqual(await s.tryPin(now[1],"4822"),"");
 }
});

test("every fifth wrong PIN brings a longer wait, which a burst of tries or the right PIN can't skip",async()=>{
 const pin=await sha("p:4821"),s=store({"gym.profiles":[{id:"p",name:"Ann",pin}]}),q={id:"p",pin},wait=/^Too many tries/;
 const burst=await Promise.all(Array.from({length:60},(_,i)=>s.tryPin(q,String(i).padStart(4,"0"))));
 assert.equal(burst.filter(m=>!wait.test(m)).length,5);
 assert.match(await s.tryPin(q,"4821"),wait);s.clock.now+=29e3;assert.match(await s.tryPin(q,"4821"),wait);
 s.clock.now+=2e3;for(let i=0;i<5;i++)assert.doesNotMatch(await s.tryPin(q,"0000"),wait);
 s.clock.now+=31e3;assert.match(await s.tryPin(q,"4821"),wait,"the second wait is longer");
 s.clock.now+=30e3;assert.equal(await s.tryPin(q,"4821"),"");assert.equal(s.localStorage.getItem("p.p.gl-pin-tries"),null);
 // a clock that was wrong when the wait was set can't lock anyone out for good
 s.ls.set("p.p.gl-pin-tries",{n:5,until:s.clock.now+1e12});assert.match(await s.tryPin(q,"4821"),/Wait 16 minutes/);
});

test("damaged saved data is dropped, and the rest is kept",()=>{
 const s=store(),ann={id:"a",name:"Ann"};
 assert.deepEqual(plain(s.peopleOf([null,5,{},{id:""},ann])),[ann]);assert.deepEqual(plain(s.peopleOf({a:1})),[]);
 assert.equal(s.peopleOf([{id:"b"}])[0].name,"Me","a profile that lost its name can still be opened");
 assert.deepEqual(plain(s.rowsOf([null,{a:1},"x"])),[{a:1}]);assert.deepEqual(plain(s.protDays([null,{date:"2026-01-01",g:9},{g:1}])),[{date:"2026-01-01",g:9}]);
 assert.deepEqual(plain(s.protOf({date:"d",g:"x",adds:3})),{date:"d",g:0,adds:[]});
 assert.deepEqual(plain(s.mealsOf({d1:[null,{n:"Rice"}],d2:7})),{d1:[{n:"Rice"}],d2:[]});
 const done=[{w:50,r:8,done:true}];
 assert.deepEqual(plain(s.draftOf({day:"d1",ex:{a:null,b:{n:3,s:done},c:{s:null}}})),{day:"d1",ex:{b:{n:3,s:done},c:{s:[],n:1}}});
 assert.deepEqual(plain(s.draftOf({day:"d1"})),{day:"d1",ex:{}});assert.equal(s.draftOf(null),null);
});

test("every plan the app makes counts as a good plan, and a damaged one doesn't",()=>{
 const {planOK}=store(),{JOE,buildPlan}=vm.runInNewContext(slice("const JOE=[","\n];")+"\n];"+slice("const LIB=","let A=null,stp=0;")+";({JOE,buildPlan})",{});
 assert.equal(planOK(plain(JOE)),true);
 for(const days of [2,3,4,5,6])for(const equip of ["gym","db"])for(const goal of ["muscle","glutes","fat","strength","general"])for(const avoid of [[],["back"],["knees","shoulders"]])
  assert.equal(planOK(plain(buildPlan({days,len:45,equip,goal,exp:1,avoid,focus:[],sex:"f",wt:62}))),true);
 for(const bad of [null,"builtin",[],[null],[{id:"a"}],[{id:"a",n:"A",b:[]}],[{id:"a",n:"A",b:[[null]]}]])assert.equal(planOK(bad),false);
});

test("a set filed under a built-in JavaScript name can't break the history",()=>{
 const clean=vm.runInNewContext(slice("function cleanSessions(","\nfunction alignSwaps")+"\n;cleanSessions",{});
 const kept=clean([{id:"s",ts:1,log:["constructor","__proto__","toString~2","bench","bench~2"].map(ex=>({ex,w:5,r:5}))}]);
 assert.deepEqual(plain(kept[0].log.map(x=>x.ex)),["bench","bench~2"]);
});

test("the workout CSV can't run as a spreadsheet formula",()=>{
 const S=[{date:"2026-01-01",block:1,week:1,day:"d",dayN:"Push",mins:40,note:"=HYPERLINK(\"http://x\")",log:[{ex:"a",n:"+cmd",w:-2.5,r:8}]}];
 const out=vm.runInNewContext(slice("function csv(){","\nfunction ")+";csv()",{S});
 assert.ok(out.includes("'+cmd"));assert.ok(out.includes("\"'=HYPERLINK"));assert.ok(out.includes(",-2.5,8,"),"numbers stay numbers");
});

const WATCH=(()=>{const cut=n=>{const a=html.indexOf(`const ${n}=(()=>{`);return html.slice(a,html.indexOf("\n})();",a)+6)};return new Function(cut("CARDIO")+cut("WATCH")+"return WATCH")()})();
test("a small file that unpacks to something huge is refused, whatever size it claims",async()=>{
 const zeros=Buffer.alloc(9e7),name=Buffer.from("a.gpx"),z=zlib.deflateRawSync(zeros),l=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22);
 l.writeUInt32LE(0x04034b50,0);l.writeUInt16LE(8,8);l.writeUInt32LE(z.length,18);l.writeUInt16LE(name.length,26);
 c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(8,10);c.writeUInt32LE(z.length,20);c.writeUInt32LE(1000,24);c.writeUInt16LE(name.length,28);
 e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,10);e.writeUInt32LE(30+name.length+z.length,16);
 await assert.rejects(WATCH.read(new Uint8Array(zlib.gzipSync(zeros))),/big/);
 await assert.rejects(WATCH.read(new Uint8Array(Buffer.concat([l,name,z,c,name,e]))),/big/);
});
test("a watch file with thousands of unclosed tags is read in moments",async()=>{
 const t=Date.now();
 for(const s of ["<gpx >"+"<trk>".repeat(8e4),"<gpx ><trk><trkseg>"+'<trkpt lat="1" lon="1">'.repeat(8e4)+"</trkseg></trk></gpx>","<TrainingCenterDatabase>"+'<Activity Sport="Running">'.repeat(8e4)])await assert.rejects(WATCH.read(new Uint8Array(Buffer.from(s))));
 assert.ok(Date.now()-t<3000);
});

test("the page may only load its own files, the map pictures, a barcode's product and the coach's AI test",()=>{
 const code=slice('const COACH_AI="',"</script>"),ai=/^const COACH_AI="([^"]*)"/.exec(code)[1],policy=(protocol,hostname,claude)=>{const added=[];vm.runInNewContext(code,{window:{claude},location:{protocol,hostname},document:{createElement:()=>({}),head:{append:m=>added.push(m)}}});return added[0]?.content};
 const p=policy("https:","example.github.io");
 assert.match(p,/default-src 'none'/);assert.match(p,/connect-src 'self' https:\/\/tiles\.openfreemap\.org https:\/\/world\.openfoodfacts\.org[; ]/);assert.doesNotMatch(p.replace("'wasm-unsafe-eval'",""),/unsafe-eval|\*/,"only WebAssembly, for body/cut/, and never eval");
 assert.deepEqual(p.match(/https?:\/\/[^\s;]+/g),["https://tiles.openfreemap.org","https://world.openfoodfacts.org",...(ai?[ai]:[])]);
 assert.ok(html.indexOf("Content-Security-Policy")<html.indexOf("<script>",html.indexOf("<script>")+1),"set before any other script");
 assert.equal(policy("https:","x.claudeusercontent.com"),undefined);assert.equal(policy("https:","example.com",{}),undefined);assert.equal(policy("file:",""),undefined);
});
test("the map server is only asked while route maps are on",()=>{
 assert.equal(html.split("new maplibregl.Map(").length,2,"one place draws maps");const f=html.slice(html.indexOf("async function streets("),html.indexOf("new maplibregl.Map("));assert.match(f,/^async function streets\([^)]*\)\{\n if\(!mapping\(\)\|\|/);
 assert.equal(html.split("tiles.openfreemap.org").length,3,"the address is only in the policy and in MAPS");assert.ok(!html.includes("tile.openstreetmap.org"));
});
test("a backup made on an old iPhone has everything a normal one has",()=>{
 const keys=s=>[...s.matchAll(/(?:^|[,{])\s*(\w+)(?=[:,}])/g)].map(m=>m[1]);
 const old=slice('code.value=enc({app:"gym-log"',"status.textContent=");for(const k of ["S","RV","ST","PH","PR","AP","ML","water","MPL","CX","CS","prefs","prof"])assert.ok(keys(old).includes(k),k);
});
