const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const start=html.indexOf("const CARDIO=(()=>{"),end=html.indexOf("\n})();",start)+6;
const K=new Function(html.slice(start,end)+"return CARDIO")();
const screens=html.slice(html.indexOf("CARDIO SCREENS:"),html.indexOf("let mlMode=prefs.mealsView;"));
const DAY=864e5,at=(d,h=12,m=0)=>+new Date(2026,2,d,h,m); // March 2026: the 2nd is a Monday
let n=0;const S=(act,ts,secs,x={})=>K.cleanOne({id:"c"+(++n),act,n:"x",ts,secs,src:"live",...x});

/* ---- the clock ---- */
test("live time comes from the clock on the wall, so a lock, a pause and a restart cannot stretch it",()=>{
 const L={segs:[[1000,61000],[121000,0]]};
 assert.equal(K.elapsed(L,121000),60);assert.equal(K.elapsed(L,121000+3600e3),3660,"an hour behind a locked screen still counts");
 assert.equal(K.elapsed(JSON.parse(JSON.stringify(L)),181000),120,"the saved copy gives the same time");
 assert.equal(K.elapsed({segs:[[5000,0]]},1000),0,"a phone clock moved back never gives negative time");
 assert.equal(K.running(L),true);assert.equal(K.running({segs:[[1000,2000]]}),false);assert.equal(K.running(null),false);
 assert.equal(K.longest(L,181000),60);
});
test("a clock left running ends where the kept time ends",()=>{
 const L={segs:[[0,60e3],[120e3,8*3600e3]]};
 assert.equal(K.wallAt(L,30,9e9),30e3);assert.equal(K.wallAt(L,90,9e9),150e3);assert.equal(K.wallAt(L,1e6,9e9),8*3600e3);
 assert.equal(K.wallAt({segs:[[0,0]]},600,1800e3),600e3);
});
test("interval phases are worked out from elapsed time and end on a work round",()=>{
 const v={warm:60,work:40,rest:20,rounds:3,cool:30},P=K.phases(v);
 assert.deepEqual(P.map(p=>p.k),["warm","work","rest","work","rest","work","cool"]);
 assert.equal(K.ivTotal(v),60+3*40+2*20+30);assert.equal(P.reduce((a,p)=>a+p.len,0),K.ivTotal(v));
 const f=t=>{const p=K.phaseAt(v,t);return [p.k,p.round,p.left,p.done]};
 assert.deepEqual(f(0),["warm",0,60,0]);assert.deepEqual(f(60),["work",1,40,0]);assert.deepEqual(f(99.5),["work",1,.5,0]);
 assert.deepEqual(f(100),["rest",1,20,1]);assert.deepEqual(f(219),["work",3,1,2]);assert.deepEqual(f(220),["cool",3,30,3]);assert.equal(f(250)[0],"done");
 assert.deepEqual(K.ivSplit(v,130),{work:50,rest:20});assert.deepEqual(K.ivSplit(v,9999),{work:120,rest:40});
 assert.equal(K.phaseAt({work:20,rest:0,rounds:2},20).round,2,"no empty recovery when there is none");
});

/* ---- distance ---- */
test("belt distance and climb follow every change of speed and slope",()=>{
 assert.equal(Math.round(K.beltDist([[0,10]],1800)),5000);
 assert.equal(Math.round(K.beltDist([[0,6],[600,12]],1200)),3000);assert.equal(Math.round(K.beltDist([[0,6],[600,12]],300)),500);
 assert.equal(Math.round(K.beltClimb([[0,6]],[[0,10]],3600)),600);assert.equal(Math.round(K.beltClimb([[0,6]],[[0,0],[1800,10]],3600)),300);
 assert.equal(K.beltClimb([[0,6]],[[0,-3]],3600),0,"downhill is not a climb");
});
const walk=(speed,secs,o={})=>{let g=K.gpsNew(),x=0;for(let t=0;t<=secs;t+=o.every||1){if(o.skip?.(t))continue;x=speed*t;const j=o.jitter?o.jitter*Math.sin(t*2.1):0;g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+(x+j)/111195,lon:-.1,acc:o.acc||8,alt:null,altAcc:99},o.cap||8)}return g};
test("GPS adds up a run and ignores a phone standing still",()=>{
 const g=walk(3,600);assert(Math.abs(g.d-1800)<15,String(g.d));const p=K.gpsPace(g);assert(Math.abs(p.m/p.secs-3)<.2);
 assert.equal(walk(0,600,{jitter:3}).d,0);assert.equal(walk(3,60,{acc:80}).d,0,"weak fixes are dropped");
});
test("GPS refuses jumps, old fixes and impossible speeds, and admits a gap",()=>{
 let g=walk(3,60);const d=g.d,fix=(t,m,x={})=>({t:1e6+t*1000,at:t,lat:51.5+m/111195,lon:-.1,acc:8,alt:null,altAcc:99,...x});
 assert.equal(K.gpsStep(g,fix(61,900)).d,d,"700 m in a second");assert.equal(K.gpsStep(g,fix(30,90)).d,d,"a fix from the past");assert.equal(K.gpsStep(g,fix(62,NaN)).d,d);
 const locked=walk(3,600,{skip:t=>t>200&&t<400});assert(locked.gap>=195,"the silence is reported");assert(Math.abs(locked.d-1800)<20,"joined in a straight line");
 assert.equal(walk(3,60).gap,0);
});
test("GPS climb needs a real rise, not altitude noise",()=>{
 let g=K.gpsNew();for(let t=0;t<=600;t++)g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+3*t/111195,lon:0,acc:6,alt:50+2*Math.sin(t),altAcc:6},8);assert.equal(g.up,0);
 g=K.gpsNew();for(let t=0;t<=600;t++)g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+3*t/111195,lon:0,acc:6,alt:50+t/10,altAcc:6},8);assert(g.up>50&&g.up<=60,String(g.up));
});

/* ---- units ---- */
test("distance, pace and speed in both unit systems and in each sport's own style",()=>{
 assert.equal(K.txt(K.dist(5000)),"5.00 km");assert.equal(K.txt(K.dist(5000,"mi")),"3.11 mi");assert.equal(K.txt(K.dist(2000,"mi","500")),"2,000 m");
 assert.equal(K.txt(K.pace(1500,5000)),"5:00 /km");assert.equal(K.txt(K.pace(1500,5000,"km","mi")),"8:03 /mi");
 assert.equal(K.txt(K.pace(480,2000,"500")),"2:00 /500 m");assert.equal(K.txt(K.pace(1200,1000,"100","mi")),"2:00 /100 m");
 assert.equal(K.txt(K.pace(3600,30000,"speed")),"30 km/h");assert.equal(K.txt(K.pace(3600,30000,"speed","mi")),"18.6 mph");
 assert.equal(K.pace(0,100),null);assert.equal(K.pace(100,0),null);assert.equal(K.pace(100,100,""),null);
 assert.equal(K.clock(59.99),"0:59");assert.equal(K.clock(3661),"1:01:01");assert.equal(K.mins(3600),"1 h");assert.equal(K.mins(3900),"1 h 05 min");
});

/* ---- personal bests ---- */
const top=(l,k)=>K.records(l).get(k)?.at(-1)?.v;
test("a distance best needs a session of about that length, or recorded splits",()=>{
 assert.equal(top([S("run",at(2),1500,{dist:5000})],"5k"),1500);assert.equal(top([S("run",at(2),1500,{dist:5400})],"5k"),1500,"up to 10% over counts at its full time");
 assert.equal(top([S("run",at(2),2400,{dist:8000})],"5k"),undefined,"an average pace is not a 5 km time");
 assert.equal(top([S("run",at(2),1500,{dist:4900})],"5k"),undefined);assert.equal(top([S("run",at(2),1500,{dist:4989})],"5k"),1500,"3.1 miles counts");
 const laps=[1,2,3,4,5,6,7,8].map(k=>[k*1000,k<=3?k*330:990+(k-3)*280]);
 const l=[S("run",at(2),2400,{dist:8000,laps})];assert.equal(top(l,"5k"),1400,"the fastest five splits in a row");assert.equal(top(l,"1k"),280);
 assert.equal(top([S("cycle",at(2),600,{dist:5000})],"5k"),undefined,"a ride is not a run");assert.equal(top([S("row",at(2),470,{dist:2000})],"2k"),470);
});
test("impossible speeds never become bests",()=>{
 assert.equal(top([S("run",at(2),300,{dist:5000})],"5k"),undefined);assert.equal(top([S("run",at(2),300,{dist:50000})],"far"),undefined);
 assert.equal(K.tooFast("run",5000,300),true);assert.equal(K.tooFast("run",5000,1200),false);
});
test("a first record is a starting point, ties are not bests, and deleting one brings the old one back",()=>{
 const a=S("run",at(2),1600,{dist:5000}),b=S("run",at(4),1550,{dist:5000}),c=S("run",at(6),1550,{dist:5000}),l=[c,b,a];
 assert.equal(K.newBests([a],a.id).every(x=>x.first),true);const w=K.newBests(l.slice(1),b.id).find(x=>x.pb.k==="5k");assert.equal(w.first,false);assert.equal(w.old.v,1600);assert.equal(K.pbGain(w.pb,w.v,w.old.v),"0:50 faster");
 assert.equal(K.newBests(l,c.id).some(x=>x.pb.k==="5k"),false);assert.equal(top([c,a].filter(x=>x!==c),"5k"),1600);
 assert.equal(K.newBests([a],"missing").length,0);
});
test("non-stop time ignores pauses and intervals, and a sudden leap is marked so it is not cheered on",()=>{
 assert.equal(top([S("row",at(2),1800,{cont:900})],"long"),900);assert.equal(top([S("row",at(2),1800,{src:"live"})],"long"),undefined,"no record of pauses, no claim");
 assert.equal(top([S("row",at(2),1800,{src:"log"})],"long"),1800);assert.equal(top([S("hiit",at(2),1800,{cont:1800,iv:{work:40,rest:20,rounds:20}})],"long"),undefined);
 const a=S("run",at(2),1800,{dist:5000}),b=S("run",at(4),5400,{dist:15000}),c=S("run",at(4),2000,{dist:5600});
 assert.equal(K.newBests([b,a],b.id).find(x=>x.pb.k==="far").jump,true);assert.equal(K.newBests([c,a],c.id).find(x=>x.pb.k==="far").jump,false);
});

/* ---- data safety ---- */
test("importing the same workout twice, or from two places, keeps one",()=>{
 const mine=S("run",at(2,8),1800,{start:at(2,7,30),dist:5000}),raw={uuid:"A1B2",type:"running",start:at(2,7,31),end:at(2,8,1),duration:1790,distance:5010,energy:350,avgHeartRate:150};
 const h=K.fromHealth(raw);assert.equal(h.act,"run");assert.equal(h.kcalSrc,"device");assert.equal(K.merge([mine],[h]).added.length,0,"the watch recorded the run already logged here");
 const later=K.fromHealth({...raw,uuid:"C3",start:at(3,7),end:at(3,7,30)}),one=K.merge([mine],[later]);assert.equal(one.added.length,1);assert.equal(K.merge(one.list,[later]).added.length,0);
 assert.equal(K.merge([mine],[mine]).added.length,0);assert.equal(K.fromHealth({...raw,type:"traditionalStrengthTraining"}),null);assert.equal(K.fromHealth({...raw,type:"constructor"}),null);assert.equal(K.fromHealth(null),null);
 const x=S("run",at(2,8),1800,{src:"log"}),y=S("run",at(2,8),1800,{src:"log"});assert.equal(K.merge([x],[y]).added.length,1,"two typed sessions are never merged silently");assert.equal(K.overlaps([x],y),x,"but the person is asked");
});
test("damaged and hostile records are repaired or dropped, unknown activities are kept",()=>{
 assert.deepEqual(K.clean(null),[]);assert.deepEqual(K.clean([null,5,"x",{},{id:"a",act:"run",ts:NaN,secs:10},{id:'"><img src=x>',act:"run",ts:1e12,secs:60},{id:"a",act:"a b",ts:1e12,secs:60}]),[]);
 const c=K.cleanOne({id:"a",act:"run",n:"  ",ts:1e12,secs:"600",dist:"abc",hr:{avg:900,max:150},kcal:-5,rpe:99,zones:[1,2],laps:[[1000,300],[900,200]],iv:{work:0},note:"x".repeat(900),sid:"<b>"});
 assert.equal(c.secs,600);assert.equal(c.n,"Running");assert.deepEqual(c.hr,{max:150,src:"typed"});for(const k of ["dist","kcal","rpe","zones","laps","iv","sid"])assert.equal(c[k],undefined,k);assert.equal(c.note.length,500);
 assert.equal(K.cleanOne({id:"b",act:"padel-2030",n:"Padel",ts:1e12,secs:60}).n,"Padel");assert.equal(K.act("padel-2030").n,"Cardio");
 assert.equal(K.clean([S("run",at(2),60),S("run",at(3),60)].flatMap(s=>[s,s])).length,2,"one ID, one record");
 const s=S("hiit",at(2),600,{iv:{warm:60,work:40,rest:20,rounds:8,done:9,did:300}});assert.equal(s.iv.done,8);assert.deepEqual(K.cleanOne(s),s,"cleaning twice changes nothing");
});
test("settings survive damage, and a backup adds without replacing",()=>{
 const d=K.cleanSet(null);assert.equal(d.gps,false);assert.equal(d.incl,null,"never assumed");assert.deepEqual(d.adj,{});assert.deepEqual(K.cleanSet("x"),d);assert.deepEqual(K.cleanSet({goals:5,days:[],plan:{id:"p"},hr:{b:[90,1]},own:[{id:"run",n:"fake"}]}),d);
 const mine=K.cleanSet({goals:[{id:"g1",t:"wmin",v:150}],plan:{id:"p1",focus:"base",days:[1],start:"2026-03-02"},rhr:[{d:"2026-03-01",b:55}],hr:{max:190}});
 const m=K.mergeSet(mine,{goals:[{id:"g9",t:"wses",v:4},{id:"g2",t:"run",v:5000}],plan:{id:"p2",focus:"ride",days:[2],start:"2026-03-02"},rhr:[{d:"2026-03-01",b:70},{d:"2026-02-01",b:60}],hr:{max:170},fav:["row"]});
 assert.deepEqual(m.goals.map(g=>g.id),["g1","g2"],"still one weekly goal");assert.equal(m.plan.id,"p1");assert.equal(m.hr.max,190);assert.deepEqual(m.rhr.map(x=>x.b),[55,60]);assert.deepEqual(m.fav,["row"]);
});
test("a spreadsheet export quotes text and cannot smuggle in a formula",()=>{
 const l=[S("run",at(2,8),1800,{dist:5000,note:'=HYPERLINK("x"), wow'}),S("tread-walk",at(3,8),600,{inc:-2})],rows=K.csv(l).split("\n");
 assert.equal(rows.length,3);assert.equal(rows[0].split(",").length,18);assert(K.csv(l).includes(`"'=HYPERLINK(""x""), wow"`));assert(rows[1].includes(",-2,"));
});

/* ---- goals, plans and the week ---- */
test("weekly goals start again on Monday; one-off goals only count what comes after them",()=>{
 const l=[S("run",at(1),3600),S("run",at(2),1800,{dist:5000}),S("bike",at(4),1800,{dist:12000})],now=at(5);
 const g=K.goalState({id:"g",t:"wmin",v:120,at:0},l,now);assert.equal(g.v,60);assert.equal(g.f,.5);assert.equal(g.done,false);
 assert.equal(K.goalState({id:"g",t:"wses",v:2,at:0},l,now).done,true);assert.equal(K.goalState({id:"g",t:"wdist",v:17000,at:0},l,now).done,true);
 assert.equal(K.goalState({id:"g",t:"run",v:5000,at:at(3)},l,now).done,false);assert.equal(K.goalState({id:"g",t:"run",v:5000,at:at(2,1)},l,now).done,true);
 const p=K.goalState({id:"g",t:"pace",v:1500,from:1900,at:at(2,1)},l,now);assert.equal(p.v,1800);assert.equal(p.f,.25);
});
test("every plan rests between hard days, respects the level and has a lighter fourth week",()=>{
 const sets=[[2],[1,3],[0,2,4],[1,3,5],[0,1,2,3],[0,1,3,4,5],[0,1,2,3,4,5]];
 for(const focus of Object.keys(K.FOCUS))for(const level of [0,1,2])for(const mix of [0,1,2])for(const days of sets)for(const rec of [false,true]){
  const p=K.checkPlan({id:"p",focus,level,mix,days,mins:40,act:K.FOCUS[focus][2][0],weeks:K.FOCUS[focus][3],rec,start:"2026-03-02"});
  if(days.length>K.maxDays(level)){assert.equal(p,null);continue}
  let load=[];for(let w=0;w<p.weeks;w++){
   const x=K.planWeek(p,w),name=JSON.stringify({focus,level,mix,days,w}),hard=x.filter(s=>s.kind==="iv"&&s.title!=="Run and walk"&&s.title!=="Steady run").map(s=>s.wd);
   assert.deepEqual(x.filter(s=>s.kind!=="rec").map(s=>s.wd),days,name);assert.equal(new Set(x.map(s=>s.wd)).size,x.length,name);assert(x.length<=6,"one full rest day "+name);
   assert(hard.length<=(level&&mix===2&&days.length>=4?2:1),name);for(const a of hard)for(const b of hard)if(a!==b)assert(Math.min(Math.abs(a-b),7-Math.abs(a-b))>=2,name);
   for(const s of x)if(s.secs)assert(s.secs<=[60,90,120][level]*60&&s.secs>=600,name);load.push(x.reduce((t,s)=>t+K.itemSecs(s),0));
  }
  if(focus!=="150"&&p.weeks>4&&!(focus==="5k"&&level===0))assert(load[3]<load[2],"lighter fourth week "+focus+level+mix+days);
 }
});
test("a planned session is ticked by itself or a real equivalent, once, and not by a token effort",()=>{
 const p=K.checkPlan({id:"p",focus:"base",level:1,mix:0,days:[1],mins:30,act:"run",start:"2026-03-02"}),cfg=K.cleanSet({plan:p,sched:[{id:"w1",act:"walk",secs:1200,wd:1,kind:"rec"}]}),due=K.dueOn(cfg,at(3));
 assert.equal(due.length,2);assert.equal(K.dueOn(cfg,at(4)).length,0);assert.equal(K.dueOn(cfg,+new Date(2026,1,24)).length,1,"not before the plan starts");
 const done=l=>K.matchDue(due,l,at(3)).map(x=>!!x.done);
 assert.deepEqual(done([S("tread-run",at(3),1800)]),[true,false]);assert.deepEqual(done([S("run",at(3),300)]),[false,false]);assert.deepEqual(done([S("run",at(4),1800)]),[false,false]);
 assert.deepEqual(done([S("row",at(3),300,{plan:due[0].key})]),[true,false]);assert.deepEqual(done([S("walk",at(3),1300)]),[false,true]);
});
test("streaks count weeks, so a rest day costs nothing, and survive New Year",()=>{
 const l=[S("run",+new Date(2025,11,24,9),600),S("run",+new Date(2025,11,31,9),600),S("run",+new Date(2026,0,8,9),600)];
 assert.equal(K.weekRun(l,+new Date(2026,0,9)),3);assert.equal(K.weekRun(l,+new Date(2026,0,16)),3,"this week can still be done");assert.equal(K.weekRun(l,+new Date(2026,0,20)),0);assert.equal(K.bestRun(l),3);assert.equal(K.bestRun([]),0);
});
test("chart buckets cover the range, lose nothing and add nothing",()=>{
 const l=[1,5,20,29].map(d=>S("run",at(d),600)),now=at(30);
 assert.equal(K.buckets(l,7,now).length,7);assert.equal(K.buckets(l,30,now).length,30);assert.equal(K.buckets(l.filter(s=>s.ts>=K.since(30,now)),30,now).reduce((a,b)=>a+b.n,0),4);
 for(const d of [90,182,365,0]){const b=K.buckets(l,d,now);assert(b.length>=5&&b.length<=60,d+": "+b.length);assert.equal(b.reduce((a,x)=>a+x.n,0),4);assert(b.every((x,i)=>!i||x.from===b[i-1].to))}
 assert.equal(K.buckets([],0,now).length>0,true);
});

/* ---- body figures are honest about being estimates ---- */
test("zones use the person's maximum, or an estimate that says so",()=>{
 const e=K.heart({},30);assert.equal(e.max,187);assert.equal(e.est,true);const o=K.heart({max:195},30);assert.equal(o.max,195);assert.equal(o.est,false);assert.equal(K.heart({},0).max,0);
 assert.equal(K.zoneOf(97,o),0);assert.equal(K.zoneOf(98,o),1);assert.equal(K.zoneOf(176,o),5);assert.equal(K.zoneOf(150,K.heart({},0)),0);
 assert.deepEqual(K.heart({max:200,b:[50,65,75,85,95]},30).lo,[100,130,150,170,190]);assert.deepEqual(K.heart({b:[50,40,70,80,90]},30).b,K.ZB,"boundaries out of order are refused");
});
test("energy is active calories only, needs a body weight, and rises with work",()=>{
 const e=(act,secs,x={},kg=80)=>K.energy({act,secs,...x},kg);
 assert.equal(e("run",1800,{dist:5000},0),0);assert.equal(e("run",0,{},80),0);const run=e("run",1800,{dist:5000});assert(run>300&&run<420,String(run));
 assert(e("incline-walk",1800,{dist:2400,inc:12})>e("incline-walk",1800,{dist:2400,inc:4}));assert(e("bike",1800,{rpe:8})>e("bike",1800,{rpe:3}));assert(e("walk",1800,{dist:2500})<run/2);
 for(const id of Object.keys(K.ACTS))assert(e(id,1800)>40&&e(id,1800)<600,id);
});

/* ---- how it sits in the app ---- */
test("cardio has its own storage and never touches the lifting log",()=>{
 for(const k of ["gl-cardio\"","gl-cardio-set\"","gl-cardio-live\""])assert(screens.includes(`pk("${k}`),k);
 assert(!/gl-sessions|gl-state|gl-prot|gl-meals/.test(screens),"no lifting or food key in the cardio code");assert(!/[^.\w]S\s*=[^=]|S\.(push|unshift|splice)/.test(screens),"the lifting list is only read");
 assert(html.includes("...CV.pack(),prefs"),"backups carry it");assert(html.includes("CV.unpack(o)"),"and bring it back");
});
test("every activity has an icon, a short name and only metrics the app can show",()=>{
 for(const [id,a] of Object.entries(K.ACTS)){assert(html.includes(`"c-${id}":`)||html.includes(`'c-${id}':`)||new RegExp(`["']?c-${id}["']?:`).test(html),id);assert(a[1].length<=10,id);for(const m of a[6].split(" "))assert(K.METRICS[m],id+" "+m);assert.equal(a[5].length,3)}
 assert.equal(K.ACTS.skip[6].includes("dist"),false,"no distance for skipping");assert.equal(K.ACTS.stair[6].includes("pace"),false);
});
test("saved Today layouts keep their order and gain the cardio card after the next workout",()=>{
 const from=html.indexOf("/* Appearance: each person's look"),js=html.slice(from,html.indexOf("</script>",from)),none=()=>null,window={};
 vm.runInNewContext(js,{window,document:{documentElement:{style:{setProperty(){}},setAttribute(){}},querySelector:none},localStorage:{getItem:none},matchMedia:undefined});
 const o=x=>Array.from(window.GLA.norm(x).order);
 assert.deepEqual(o(null),["welcome","next","cardio","week","prot"]);assert.deepEqual(o({v:2,order:["prot","next","week","welcome"]}),["prot","next","cardio","week","welcome"]);assert.deepEqual(o({v:2,order:["cardio","prot","week","next","welcome"]}),["cardio","prot","week","next","welcome"]);
 assert.deepEqual(Array.from(window.GLA.norm({v:2,hide:["week"]}).hide),["week"],"what was hidden stays hidden");
});
test("coach knows where cardio lives and leaves training questions alone",()=>{
 const from=html.indexOf("const APPQ=["),APPQ=vm.runInNewContext(html.slice(from,html.indexOf("const STARTER=",from))+";APPQ"),hit=q=>APPQ.find(([,re])=>re.test(q))?.[0];
 for(const q of ["how do i log cardio?","where can i add cardio to my workout?","log a run","track my swim","start cardio"])assert.equal(hit(q),"How do I log cardio?",q);assert.equal(hit("how do i change my heart rate zones?"),"How do I set my heart rate zones?");
 for(const q of ["add a seated cable row to my plan","should i do cardio before weights?","is cardio bad for muscle?","what should i eat after a run?","how do i do a bent-over row?","give me a rest day walk"])assert.equal(hit(q),undefined,q);
});
