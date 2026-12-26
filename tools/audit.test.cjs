const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const html=require("node:fs").readFileSync(process.env.INDEX||require("node:path").join(__dirname,"../index.html"),"utf8");
const slice=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert.ok(a>=0&&b>a,"missing "+from);return html.slice(a,b)};
const run=(code,out,ctx={})=>vm.runInNewContext(code+`;(${out})`,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
const set=(ex,w,r=8,n)=>({ex,w,r,...(n?{n}:{})});

test("a normal week takes its weights from the last normal week, not the deload",()=>{
 const S=[{week:6,log:[set("bench",20)]},{week:5,log:[set("bench",40)]}],code=slice("const askedFor=","// Weight typed by a person"),none={P:[],ED:{},baseId:x=>x,getE:()=>undefined,isObj:x=>!!x&&typeof x==="object"};
 const last=(week,sessions=S)=>run(code,"lastFor('bench')",{...none,S:sessions,D:{week}})?.[0].w;
 assert.equal(last(1),40);
 assert.equal(last(6),20);
 assert.equal(last(1,[S[0]]),20);
 assert.equal(last(1,[]),undefined);
});

test("volume comparison skips deloads and days from another plan",()=>{
 const change=run(slice("function sameDay(","function nextDay(")+slice("function recapVolume(","async function finish("),"recapChange",{P:[]});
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
 const pbFor=run(swaps+slice("const PB={","const PLATES="),"pbFor",{E:{},ownOf:()=>undefined});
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

const plans=slice("const LIB=","let A=null,stp=0;"),checks=slice("function cleanPlan(","// fresh: set up a new profile");
test("backups accept every plan the questionnaire can build",()=>{
 const {buildPlan,cleanPlan}=run(plans+checks,"{buildPlan,cleanPlan}");
 let n=0;
 for(const days of [2,3,4,5,6])for(const len of [30,45,60])for(const equip of ["gym","db"])for(const goal of ["muscle","glutes","fat","strength","general"])for(const exp of [0,1,2,3])
  for(const avoid of [[],["back"],["knees","shoulders"]])for(const focus of [[],["core"],["glutes","arms"]]){
   const plan=plain(buildPlan({days,len,equip,goal,exp,avoid,focus,sex:"f",wt:62}));
   assert.deepEqual(plain(cleanPlan(plan)),plan);n++;
  }
 assert.equal(n,5400);
 assert.equal(cleanPlan("builtin"),"builtin");
});
test("backups refuse a plan that could break or script the app",()=>{
 const {buildPlan,cleanPlan,cleanProfile}=run(plans+checks,"{buildPlan,cleanPlan,cleanProfile}");
 const plan=()=>plain(buildPlan({days:3,len:45,equip:"gym",goal:"muscle",exp:1,avoid:[],focus:[],sex:"m",wt:80}));
 const edits=[p=>{p[0].n="<img src=x>"},p=>{p[0].b[0][0][0]='a"b'},p=>{p[0].b[0][0][2]=1e6},p=>{p[0].b[0]=[]},p=>{p[1].id=p[0].id},p=>{p.length=0},p=>{p[0]=null},p=>{p[0].b[0][0][7]="60"}];
 for(const edit of edits){const p=plan();edit(p);assert.equal(cleanPlan(p),null,String(edit))}
 for(const bad of [null,undefined,{},"other",7])assert.equal(cleanProfile({plan:bad}),null);
 const who=plain(cleanProfile({name:"  Joe  ",plan:"builtin",pin:"secret",info:{wt:"80",len:45,goal:"nope",focus:["arms","x"]}}));
 assert.deepEqual([who.name,who.info.wt,who.info.goal,who.info.focus,"pin" in who],["Joe",80,"muscle",["arms"],false]);
});
test("a flat barbell bench press counts for the badge on any plan",()=>{
 const milestones=run(slice("function milestones(","function earnedNow("),"milestones");
 const badge=(ex,n)=>milestones([{ts:1,log:[{ex,n,w:100,r:1}]}]).find(b=>b.name==="BothPlates").earned;
 assert(badge("bench"));
 assert(badge("m-chest~alt4","Flat barbell bench press"));
 assert(!badge("m-chest","Machine chest press"));
});
test("barbell bench is offered as the last swap, except where the plan already has it",()=>{
 const bench="Flat barbell bench press",chest={id:"m-chest",n:"Machine chest press",sw:"Dumbbell bench press"};
 const names=E=>plain(run(slice("const ALTX=","const curAlt="),"altsOf('m-chest')",{E}));
 assert.equal(names({"m-chest":chest}).at(-1),bench);
 assert(!names({"m-chest":chest,bench:{id:"bench",n:bench}}).includes(bench));
});
