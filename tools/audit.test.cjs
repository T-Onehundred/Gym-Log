const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const html=require("node:fs").readFileSync(process.env.INDEX||require("node:path").join(__dirname,"../index.html"),"utf8");
const slice=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert.ok(a>=0&&b>a,"missing "+from);return html.slice(a,b)};
const run=(code,out,ctx={})=>vm.runInNewContext(code+`;(${out})`,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
const set=(ex,w,r=8,n)=>({ex,w,r,...(n?{n}:{})});

test("a normal week takes its weights from the last normal week, not the deload",()=>{
 const S=[{week:6,log:[set("bench",20)]},{week:5,log:[set("bench",40)]}],code=slice("function lastFor(","// Weight typed by a person");
 const last=(week,sessions=S)=>run(code,"lastFor('bench')",{S:sessions,D:{week}})?.[0].w;
 assert.equal(last(1),40);
 assert.equal(last(6),20);
 assert.equal(last(1,[S[0]]),20);
 assert.equal(last(1,[]),undefined);
});

test("volume comparison skips deloads and days from another plan",()=>{
 const change=run(slice("function recapVolume(","async function finish("),"recapChange");
 const s=(ts,week,w,dayN="Upper")=>({ts,week,day:"d1",dayN,log:[set("bench",w,10)]});
 assert.equal(change(s(3,1,110),[s(2,6,50),s(1,5,100)]),10);
 assert.equal(change(s(3,6,55),[s(2,6,50),s(1,5,100)]),10);
 assert.equal(change(s(3,1,110),[s(2,5,50,"Full body"),s(1,5,100)]),10);
});

test("a day only counts as trained when the plan's ID and name both match",()=>{
 const P=[{id:"d1",n:"Upper"},{id:"d2",n:"Lower"}],S=[{block:1,week:2,day:"d1",dayN:"Full body"}];
 const code=slice("function trainingDays(","function plateStrip(");
 const next=S=>run(code,"nextDay()",{P,S,ST:{block:1,week:2}});
 assert.equal(next(S),0);
 assert.equal(next([{...S[0],dayN:"Upper"}]),1);
 assert.equal(next([{block:1,week:2,day:"d1"}]),1);
});

const swaps=slice("const AR=","const curAlt=");
test("logged swaps follow the exercise name when the plan changes",()=>{
 const E={bench:{id:"bench",n:"Barbell bench press",sw:"Machine chest press"}},ctx={E,ALTX:{}};
 const align=run(swaps+slice("function cleanSessions(","let S=alignSwaps("),"list=>alignSwaps(cleanSessions(list))",ctx);
 const one=(ex,n)=>plain(align([{ts:1,log:[set(ex,80,8,n)],prs:[ex]}]))[0];
 assert.equal(one("bench~alt","Machine chest press").log[0].ex,"bench~alt");
 assert.deepEqual([one("bench~alt","Barbell bench press").log[0].ex,one("bench~alt","Barbell bench press").prs[0]],["bench","bench"]);
 assert.equal(one("bench~alt","Old press").log[0].ex,"bench~was-old-press");
 assert.equal(one("gone~alt","Old press").log[0].ex,"gone~alt");
});

test("damaged history entries are dropped instead of breaking the app",()=>{
 const clean=run(slice("function cleanSessions(","// A swap is saved as"),"cleanSessions");
 assert.deepEqual(plain(clean([null,"x",{ts:"5",log:[null,set("a",1)]},{ts:4}])),[{ts:5,log:[set("a",1)]},{ts:4,log:[]}]);
 assert.deepEqual(plain(clean({})),[]);
});

test("swapped exercises get the right bar weight",()=>{
 const pbFor=run(swaps+slice("const PB={","const PLATES="),"pbFor",{E:{}});
 for(const [id,n,bar] of [["bench","Barbell bench press",20],["bench~alt","Machine chest press",undefined],["ht-machine~alt","Barbell hip thrust",20],
  ["hack~alt","Smith machine squat",0],["ez-curl~alt","Dumbbell curl",undefined],["x~alt2","EZ-bar curl",10]])assert.equal(pbFor({id,n}),bar,n);
});

test("plate calculator refuses weights that would draw thousands of plates",()=>{
 const fields={"#pcW":{value:""},"#pcB":{value:"20"},"#pcOut":{}};
 const calc=run(slice("const PLATES=","\n")+slice("function calcPlates(","\n}")+"}","calcPlates",{$:id=>fields[id],fw:String,esc:String});
 const plates=w=>{fields["#pcW"].value=w;calc();return (fields["#pcOut"].innerHTML.match(/class="pl"/g)||[]).length};
 assert.equal(plates("100"),2);
 assert.equal(plates("99999"),0);
 assert.match(fields["#pcOut"].innerHTML,/999 kg or less/);
});
