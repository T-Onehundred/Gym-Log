const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const start=html.indexOf("const CARDIO=(()=>{"),end=html.indexOf("\n})();",start)+6;
const files=html.indexOf("const WATCH=(()=>{",end),{K,W}=new Function(html.slice(start,end)+html.slice(files,html.indexOf("\n})();",files)+6)+"return {K:CARDIO,W:WATCH}")();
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
 // typed in for the first time ten minutes into the session: nothing is claimed for the time before
 assert.equal(Math.round(K.beltDist([[600,6]],1200)),1000);assert.equal(K.meanStep([[600,10]],1200),10,"an average over the time it was known");assert.equal(K.meanStep([[0,4],[600,8]],1200),6);assert.equal(K.meanStep([],1200),0);assert.equal(K.meanStep([[600,10]],600),10);
});
const walk=(speed,secs,o={})=>{let g=K.gpsNew(),x=0;for(let t=0;t<=secs;t+=o.every||1){if(o.skip?.(t))continue;x=speed*t;const j=o.jitter?o.jitter*Math.sin(t*2.1):0;g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+(x+j)/111195,lon:-.1,acc:o.acc||8,alt:null,altAcc:99},o.cap||8)}return g};
test("GPS adds up a run and ignores a phone standing still",()=>{
 const g=walk(3,600);assert(Math.abs(g.d-1800)<15,String(g.d));const p=K.gpsPace(g);assert(Math.abs(p.m/p.secs-3)<.2);
 assert.equal(walk(0,600,{jitter:3}).d,0);assert.equal(walk(3,60,{acc:80}).d,0,"weak fixes are dropped");
});
test("GPS refuses jumps, old fixes and impossible speeds, and admits a gap",()=>{
 let g=walk(3,60);const d=g.d,fix=(t,m,x={})=>({t:1e6+t*1000,at:t,lat:51.5+m/111195,lon:-.1,acc:8,alt:null,altAcc:99,...x});
 assert.equal(K.gpsStep(g,fix(61,900)).d,d,"700 m in a second");assert.equal(K.gpsStep(g,fix(30,90)).d,d,"a fix from the past");assert.equal(K.gpsStep(g,fix(62,NaN)).d,d);
 const locked=walk(3,600,{skip:t=>t>200&&t<400});assert(K.gpsGap(locked,600)>=195,"the silence is reported");assert.equal(K.gpsGap(locked,150),0,"but not for the part before it");assert(Math.abs(locked.d-1800)<20,"joined in a straight line");
 assert.equal(K.gpsGap(walk(3,60),60),0);
 // locked at the end, with no fix after it: the gap is still there
 g=walk(3,300);assert.equal(K.gpsGap(g,320),0);assert.equal(Math.round(K.gpsGap(g,1800)),1500);const q=K.gpsQuiet(g,1800);assert.equal(K.gpsGap(q,1800),K.gpsGap(g,1800));assert.equal(K.gpsQuiet(q,1800),q,"counted once");
 assert.equal(Math.round(K.gpsGap(K.gpsStep(K.gpsNew(),fix(40,0)),40)),40,"waiting for the first fix counts too");
});
test("a session that ran on is cut back to what had been measured by then",()=>{
 const log=[[60,180,0,60,7200,130,0,60,0,0,0],[120,360,5,120,15600,150,0,60,60,0,0],[600,400,5,600,54000,150,300,60,60,0,0]],r=t=>K.logAt(log,t).map(x=>Math.round(x));
 assert.deepEqual(r(120),log[1]);assert.deepEqual(r(90).slice(0,5),[90,270,3,90,11400],"halfway between two notes");assert.deepEqual(r(30).slice(0,5),[30,90,0,30,3600],"before the first");assert.deepEqual(r(900),log[2]);
 assert.equal(r(120)[4]/r(120)[3],130,"the average heart rate it had then, not the one with the walk home in it");assert.equal(K.logAt([],50),null);
});
test("GPS climb needs a real rise, not altitude noise",()=>{
 let g=K.gpsNew();for(let t=0;t<=600;t++)g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+3*t/111195,lon:0,acc:6,alt:50+2*Math.sin(t),altAcc:6},8);assert.equal(g.up,0);
 g=K.gpsNew();for(let t=0;t<=600;t++)g=K.gpsStep(g,{t:1e6+t*1000,at:t,lat:51.5+3*t/111195,lon:0,acc:6,alt:50+t/10,altAcc:6},8);assert(g.up>50&&g.up<=60,String(g.up));
});

/* ---- route maps ---- */
const loop=(n=1500,r=.009)=>Array.from({length:n+1},(_,i)=>({lat:-33.89+r*Math.sin(i/n*2*Math.PI),lon:151.23+1.3*r*Math.cos(i/n*2*Math.PI)})),record=(P,cuts={})=>P.reduce((t,p,i)=>K.trackAdd(t,p,cuts[i]||""),null);
test("a route comes back where it was, in a fraction of the space",()=>{
 const P=loop(),t=record(P),R=K.routeRead(t.s),s=K.routePack(R),S=K.routeRead(s);let real=0;for(let i=1;i<P.length;i++)real+=K.metresBetween(P[i-1],P[i]);
 assert(Math.abs(K.routeLen(R)-real)<real*.01);assert(Math.abs(K.routeLen(S)-real)<real*.01,K.routeLen(S)+" "+real);assert(s.length<700,String(s.length));
 for(const q of S[0].p)assert(P.some(p=>K.metresBetween(p,{lat:q[0],lon:q[1]})<3),"no point the person was never at");
 assert.equal(K.routeRead("_p~iF~ps|U_ulLnnqC_mqNvxq`@").flatMap(r=>r.p).join(" "),"38.5,-120.2 40.7,-120.95 43.252,-126.453","Google's own example");
 const far=loop(9000,.3).map((p,i)=>({lat:p.lat+(i%2)*.0004,lon:p.lon}));assert(K.routeRead(K.routePack(K.routeRead(record(far).s))).reduce((n,r)=>n+r.p.length,0)<=800,"even a wild route has a limit");
});
test("a pause breaks the line, a silence is joined, and only the joined part counts",()=>{
 const P=[0,100,200,600,700,1200,1300].map(m=>({lat:51.5+m/111195,lon:-.1})),R=K.routeRead(record(P,{3:" ",5:","}).s);
 assert.deepEqual(R.map(r=>[r.joined,r.p.length]),[[false,3],[false,2],[true,2]]);assert.equal(Math.round(K.routeLen(R)/10)*10,200+100+500+100);
 assert.deepEqual(K.routeRead(K.routePack(R)).map(r=>r.joined),[false,false,true]);
});
test("cutting a session short takes the walk home off its map",()=>{
 const R=K.routeRead(record(loop()).s),all=K.routeLen(R);for(const m of [100,1234,all/2])assert(Math.abs(K.routeLen(K.routeCut(R,m))-m)<1,String(m));assert(Math.abs(K.routeLen(K.routeCut(R,1e9))-all)<1);assert.equal(K.routeLen(K.routeCut(R,Infinity)),all);
});
test("damaged routes are refused, and too little to draw is not saved",()=>{
 for(const b of ["","<svg onload=x>","abc","~~~~~~~~~~~~","a\"b",7,null,{},"_p~iF~ps|U _","_p~iF"])assert.deepEqual(K.routeRead(b),[],JSON.stringify(b));
 assert.equal(K.routePack([]),"");assert.equal(K.routePack(K.routeRead(record(loop(20,.00001)).s)),"");
 for(let i=0;i<300;i++){const s=[...record(loop(60)).s];s[(i*37)%s.length]=String.fromCharCode(32+(i*13)%95);const R=K.routeRead(s.join(""));for(const r of R)for(const [a,o] of r.p)assert(Math.abs(a)<=85&&Math.abs(o)<=180)}
});
test("the whole route fits on the map, whatever its shape, with markers where each kilometre ends",()=>{
 const line=(a,b)=>K.routeRead(record(Array.from({length:200},(_,i)=>({lat:a[0]+(b[0]-a[0])*i/199,lon:a[1]+(b[1]-a[1])*i/199}))).s);
 for(const R of [K.routeRead(record(loop()).s),line([51.5,-.1],[51.6,-.1]),line([51.5,-.1],[51.5,.1]),line([64,20],[64.0008,20.0008]),line([-45,179.9],[-45.1,179.95])]){
  const f=K.mapFit(R,360,280,38);for(const r of R)for(const p of r.p){const [x,y]=f.at(p);assert(x>=37.9&&x<=322.1&&y>=37.9&&y<=242.1,x+" "+y)}
  assert(f.tiles.length>=1&&f.tiles.length<=12,"a handful of pictures: "+f.tiles.length);for(const t of f.tiles)assert(t.z>=1&&t.z<=18&&t.x>=0&&t.x<2**t.z&&t.y>=0&&t.y<2**t.z&&t.size>140&&t.size<310,JSON.stringify(t));
  const X=f.tiles.map(t=>t.left),Y=f.tiles.map(t=>t.top),z=f.tiles[0].size;assert(Math.min(...X)<=0&&Math.max(...X)+z>=360&&Math.min(...Y)<=0&&Math.max(...Y)+z>=280,"no bare edge");
 }
 const R=line([51.5,-.1],[51.5+5300/111195,-.1]),m=K.routeMarks(R,1000,5300);assert.equal(m.length,5);m.forEach((p,i)=>assert(Math.abs((p[0]-51.5)*111195-1000*(i+1))<15));assert.equal(K.routeMarks(R,K.MI,5300).length,3);
 // a known point: Greenwich is in map square 1/1/0 at zoom 1, on its left edge
 assert.equal(K.mapFit(K.routeRead(record([{lat:51.4779,lon:-.0005},{lat:51.4779,lon:.0005}]).s),300,300,38).tiles.every(t=>[2**(t.z-1)-1,2**(t.z-1)].includes(t.x)),true);
});
test("route maps are off until someone turns them on, and never travel in a backup or a share card",()=>{
 assert.equal(K.cleanSet(null).map,null);assert.equal(K.cleanSet({map:"yes"}).map,null);assert.equal(K.cleanSet({gps:true}).map,null,"having GPS on is not enough");assert.equal(K.mergeSet({map:false},{map:true}).map,false);
 assert(screens.includes("mapping=()=>CS.map===true"));assert(screens.includes("pack:()=>({CX:C,CS})"),"the backup holds sessions and settings only");assert(!/routeRead|mapOf|MK/.test(screens.slice(screens.indexOf("function card(s,key)"),screens.indexOf("/* ---- Today ---- */"))),"nothing about the route in a card");
 assert(!/lat|lon|route/.test(K.csv([S("run",at(2),1800,{dist:5000})]).split("\n")[0]));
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
 // quicker than anyone has ever been, over that distance
 for(const [act,m,secs,k] of [["run",5000,640,"5k"],["run",10000,1260,"10k"],["run",1000,125,"1k"],["row",2000,272,"2k"],["row",500,62,"500"]])assert.equal(top([S(act,at(2),secs,{dist:m})],k),undefined,m+" m in "+secs);
 // the records themselves are possible
 for(const [act,m,secs] of [["run",200,19.19],["run",400,43.03],["run",800,100.91],["run",1000,131.96],["run",1500,206],["run",3000,437.55],["run",5000,755.36],["run",10000,1571],["run",21097.5,3402],["run",42195,7235],["row",500,70.5],["row",2000,335.8]])assert.equal(K.tooFast(act,m,secs),false,m+" m");
});
test("splits in miles do not cost anyone a 1, 5 or 10 km best",()=>{
 const secs=m=>m*.3,mi=[1,2,3,4,5,6].map(k=>[Math.round(k*K.MI),secs(k*K.MI)]),km=Array.from({length:10},(_,i)=>secs(1000*(i+1))),run=S("run",at(2),3300,{dist:11000,laps:mi,km});
 assert.equal(run.km.length,10);assert.equal(top([run],"1k"),300);assert.equal(top([run],"5k"),1500);assert.equal(top([run],"10k"),3000);assert.equal(top([S("run",at(2),3300,{dist:11000,laps:mi})],"5k"),undefined,"never worked out from miles");
 for(const bad of [[300,200],["x"],[],5,[0]])assert.equal(S("run",at(2),3300,{dist:11000,km:bad}).km,undefined);
});
test("a climb worked out from a treadmill is kept, but it is not the highest climb",()=>{
 const a=S("incline-walk",at(2),3600,{dist:5000,elev:600,elevSrc:"belt"}),b=S("hike",at(3),3600,{elev:150});assert.equal(a.elevSrc,"belt");assert.equal(top([b,a],"climb"),150);assert.equal(top([S("incline-walk",at(2),3600,{elev:600})],"climb"),600,"a figure read off the machine counts");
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
test("words JavaScript already uses are not activities, goals or plans",()=>{
 for(const w of ["constructor","toString","__proto__","hasOwnProperty","valueOf"]){
  assert.equal(K.act(w).n,"Cardio");assert.equal(K.cleanOne({id:"a",act:w,ts:1e12,secs:60}),null,w);assert.equal(K.cleanOne({id:w,act:"run",ts:1e12,secs:60}),null,w);assert.equal(K.cleanGoal({id:"g",t:w,v:100}),null,w);assert.equal(K.checkPlan({id:"p",focus:w,days:[1],start:"2026-03-02"}),null,w);
  const s=K.cleanSet({goals:[{id:"g",t:w,v:9}],own:[{id:"o",n:"x",m:[w,"dist"],pace:w}],fav:[w],sched:[{id:"s",act:w,wd:1,secs:600}],days:{[w]:{n:"x",warm:[{id:"i",act:"run",secs:300}]}},last:{[w]:{secs:60}}});assert.deepEqual([s.goals,s.own[0].m,s.fav,s.sched,Object.keys(s.days),Object.keys(s.last)],[[],["dist"],[],[],[],[]],w);
 }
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
 // begun at 23:40 and finished the next day: it belongs to the day it was planned for, and to no other
 const late=S("run",at(4,0,10),1800,{plan:due[0].key,start:at(3,23,40)}),next=K.cleanSet({sched:[{id:"w9",act:"run",secs:1800,wd:2}],plan:p});
 assert.deepEqual(done([late]),[true,false]);assert.deepEqual(done([S("run",at(4,0,10),1800,{start:at(3,23,40)})]),[true,false],"also when it was not started from the plan");assert.deepEqual(K.matchDue(K.dueOn(next,at(4)),[late],at(4),next).map(x=>!!x.done),[false]);
 // the plan was changed after today's session: it is not asked for twice, while a session from another day of the same plan stays there
 const p2=K.cleanSet({plan:{...p,id:"p2"}}),old=S("run",at(3),1800,{plan:due[0].key}),again=c=>K.matchDue(K.dueOn(c,at(3)),[old],at(3),c).map(x=>!!x.done);assert.deepEqual(again(p2),[true]);
 assert.deepEqual(K.matchDue(K.dueOn(cfg,at(10)),[S("run",at(10),1800,{plan:due[0].key})],at(10),cfg).map(x=>!!x.done),[false,false]);
});
test("a plan started mid-week has not missed anything yet",()=>{
 const p=K.checkPlan({id:"p",focus:"base",level:1,mix:0,days:[0,3,5],mins:30,act:"run",start:"2026-03-02",from:"2026-03-05"}),days=[2,3,4,5,6,7,8,9].map(d=>K.dueOn({plan:p,sched:[]},at(d)).length);
 assert.deepEqual(days,[0,0,0,1,0,1,0,1]);assert.equal(K.checkPlan({...p,from:"soon"}).from,undefined);assert.equal(K.checkPlan({...p,from:"2026-03-02"}).from,undefined);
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
 assert(!html.includes("cmins"),"no cardio figure is written into a workout");
 assert(html.includes("...CV.pack(),prefs"),"backups carry it");assert(html.includes("CV.unpack(o)"),"and bring it back");
});
test("cardio styles only reach cardio screens",()=>{
 const from=html.indexOf("/* ===== Cardio ===== */"),css=html.slice(from,html.indexOf("/* The update and backup screen must work",from)).replace(/\/\*.*?\*\//gs,"").replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,"");
 const ours=/\.cv-|#cv|#lv|#(cardio|live|cdone)Body|#v-(cardio|clive|cdone)\b|data-view=(clive|cdone)|data-tab=cardio|\.wd\.ca\b/;const list=s=>{const out=[""];let d=0;for(const c of s){if(c==="(")d++;if(c===")")d--;if(c===","&&!d)out.push("");else out[out.length-1]+=c}return out};let rules=0;assert(from>0&&css.length>9000);
 for(const [,sel,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))for(const s of list(sel.trim())){rules++;if(!ours.test(s))assert.match(body,/^(--[\w-]+:[^;]+;?)+$/,s+" may only name a colour, not restyle what other screens use")}
 assert(rules>200);
});
test("every activity has an icon, a short name and only metrics the app can show",()=>{
 for(const [id,a] of Object.entries(K.ACTS)){assert(html.includes(`"c-${id}":`)||html.includes(`'c-${id}':`)||new RegExp(`["']?c-${id}["']?:`).test(html),id);assert(a[1].length<=10,id);for(const m of a[6].split(" "))assert(K.METRICS[m],id+" "+m);assert.equal(a[5].length,3)}
 assert.equal(K.ACTS.skip[6].includes("dist"),false,"no distance for skipping");assert.equal(K.ACTS.stair[6].includes("pace"),false);
});
test("saved Today layouts keep their order and gain the cardio card after the next workout",()=>{
 const from=html.indexOf("/* Appearance: BothPlates has one look"),js=html.slice(from,html.indexOf("</script>",from)),none=()=>null,window={};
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

/* ---- activity files from Garmin Connect and other watch apps ---- */
const FE=631065600,T0=Date.UTC(2026,2,3,6,30,0); // files count seconds from the end of 1989
/* Builds a small FIT file: messages are [number, [[field, base type, value], ...]]. */
function fitFile(msgs){
 const size={0:1,2:1,12:4,132:2,134:4},out=[];
 for(const [g,f] of msgs){out.push(Buffer.from([64,0,0,g&255,g>>8,f.length,...f.flatMap(([n,t])=>[n,size[t],t])]));const d=Buffer.alloc(1+f.reduce((n,x)=>n+size[x[1]],0));let p=1;for(const [,t,v] of f){size[t]===1?d.writeUInt8(v,p):size[t]===2?d.writeUInt16LE(v,p):d.writeUInt32LE(v>>>0,p);p+=size[t]}out.push(d)}
 const body=Buffer.concat(out),head=Buffer.alloc(14);head[0]=14;head[1]=32;head.writeUInt32LE(body.length,4);head.write(".FIT",8,"latin1");return Buffer.concat([head,body,Buffer.alloc(2)]);
}
const ft=s=>Math.round(T0/1000)-FE+s,fileID=[0,[[0,0,4]]],session=(sport,sub,secs,el,dist,x=[])=>[18,[[253,134,ft(el)],[2,134,ft(0)],[5,0,sport],[6,0,sub],[7,134,el*1000],[8,134,secs*1000],...(dist?[[9,134,dist*100]]:[]),...x]];
/* 5 km at 3 m/s with a two minute stop at 1,500 m. */
const watchRun=()=>{const m=[fileID,[21,[[253,134,ft(0)],[0,0,0],[1,0,0]]]];let t=0;for(let d=0;d<=5000;d+=30,t+=10){m.push([20,[[253,134,ft(t)],[5,134,d*100],[3,2,d<2500?140:165]]]);if(d===1500){m.push([21,[[253,134,ft(t)],[0,0,0],[1,0,4]]]);t+=120;m.push([21,[[253,134,ft(t)],[0,0,0],[1,0,0]]])}}
 m.push(session(1,0,1660,1780,4980,[[11,132,420],[16,2,150],[17,2,171],[22,132,33]]));return fitFile(m)};
test("a Garmin run comes in with its totals, splits without the pause, and time in zones",async()=>{
 const [x]=await W.read(watchRun()),h=K.heart({max:190},0),s=W.session(x,{kg:80,zone:b=>K.zoneOf(b,h)});
 assert.deepEqual([s.act,s.secs,s.dist,s.elev,s.hr.avg,s.hr.max,s.start,s.src,s.distSrc],["run",1660,4980,33,150,171,T0,"file","device"]);
 assert.deepEqual(s.laps.map(l=>l[0]),[1000,2000,3000,4000]);for(const [i,l] of s.laps.entries())assert(Math.abs(l[1]-1000*(i+1)/3)<4,"split "+(i+1)+" "+l[1]);
 assert.equal(s.cont,1160,"the longest stretch, not the whole run");assert.equal(s.kcal,420-Math.round(3.5*80/200*1660/60),"resting calories are taken off");assert.equal(s.kcalSrc,"device");
 assert(Math.abs(s.zones.reduce((a,b)=>a+b)-1660)<=12);assert.deepEqual(s.zones.map(z=>z>0),[false,false,true,true,false]);assert.deepEqual(K.cleanOne(s),s);
 const sp=(await W.read(watchRun(),K.MI))[0].laps;assert.deepEqual(sp.map(l=>l[0]),[1609,3219,4828],"miles for people who use miles");
 const m=W.session((await W.read(watchRun(),K.MI))[0],{est:true,zone:b=>K.zoneOf(b,h)});assert.deepEqual(m.km,s.laps.map(l=>l[1]),"with the whole kilometres kept for the bests");assert.equal(m.zest,true);assert.equal(s.zest,undefined);assert.equal(s.km,undefined);
});
test("sports map to activities, strength work is left out and the rest is asked",()=>{
 for(const [a,b,want] of [[1,0,"run"],[1,1,"tread-run"],[1,3,"trail"],[2,0,"cycle"],[2,6,"bike"],[2,5,"spin"],[5,17,"swim"],[11,0,"walk"],[17,0,"hike"],[4,14,"row"],[4,16,"stair"],[4,15,"ellip"],[10,26,"steady"],[62,70,"hiit"],[84,0,"skip"],[10,20,null],[10,43,null],[25,0,null],[8,0,null],[2,28,""],[15,0,""],[10,0,""]])assert.equal(W.sportOf(a,b),want,a+"/"+b);
 for(let a=0;a<90;a++)for(let b=0;b<130;b++){const x=W.sportOf(a,b);assert(x===null||x===""||K.ACTS[x],a+"/"+b)}
});
const isoAt=s=>new Date(T0+s*1000).toISOString().replace(".000",""),tcxRun=(sport="Running")=>`<?xml version="1.0"?><TrainingCenterDatabase xmlns:ns3="x"><Activities><Activity Sport="${sport}"><Id>${isoAt(0)}</Id>${[0,1,2].map(k=>`<Lap StartTime="${isoAt(k*300)}"><TotalTimeSeconds>300.0</TotalTimeSeconds><DistanceMeters>1000.0</DistanceMeters><Calories>70</Calories><AverageHeartRateBpm><Value>${140+k*10}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${145+k*10}</Value></MaximumHeartRateBpm><Track>${[0,100,200,300].map(s=>`<Trackpoint><Time>${isoAt(k*300+s)}</Time><AltitudeMeters>${10+k*6}</AltitudeMeters><DistanceMeters>${k*1000+s*10/3}</DistanceMeters><HeartRateBpm><Value>${140+k*10}</Value></HeartRateBpm></Trackpoint>`).join("")}</Track></Lap>`).join("")}</Activity></Activities></TrainingCenterDatabase>`;
const gpxRun=()=>`<?xml version="1.0"?><gpx version="1.1"><metadata><time>${isoAt(0)}</time></metadata><trk><name>Run</name><type>running</type><trkseg>${Array.from({length:301},(_,i)=>`<trkpt lat="${51.5+i*10/111195}" lon="-0.1"><ele>12</ele><time>${isoAt(i*3)}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>150</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`).join("")}</trkseg></trk></gpx>`;
test("TCX and GPX say the same as FIT, and the same activity is never added twice",async()=>{
 const [t]=await W.read(Buffer.from(tcxRun())),a=W.session(t);assert.deepEqual([a.act,a.secs,a.dist,a.hr.avg,a.hr.max,a.elev,a.cont],["run",900,3000,150,165,12,900]);assert.deepEqual(a.laps.map(l=>l[1]),[300,600,900]);
 const [g]=await W.read(Buffer.from(gpxRun())),b=W.session(g);assert.equal(b.secs,900);assert(Math.abs(b.dist-3000)<6);assert.equal(b.hr.avg,150);
 const f=W.session((await W.read(watchRun()))[0]);assert.equal(new Set([a.id,b.id,f.id]).size,1);assert.equal(K.merge([],[a,b,f]).added.length,1);
 const hand=S("run",T0+960e3,900,{start:T0+60e3,src:"log"}),health=K.fromHealth({uuid:"G1",type:"running",start:T0,end:T0+900e3,duration:900,distance:3000});
 const deg=x=>x.route.flatMap(r=>r.p)[10].map(v=>Math.round(v*1e4)/1e4);assert.deepEqual(deg(g),[51.5009,-.1],"the route comes along for people who keep maps");assert.equal(t.route,undefined,"this file has none");assert.equal(JSON.stringify([a,b,f]).includes("51.5"),false,"and it is never part of the session");
 assert.equal(K.merge([hand],[a]).added.length,0,"already logged by hand");assert.equal(K.merge([health],[a]).added.length,0,"already here through Apple Health");
 assert.equal((await W.read(Buffer.from(tcxRun("Other"))))[0].act,"","an unnamed sport is asked, not guessed");
});
test("zipped files open, and anything that is not a finished activity is refused",async()=>{
 const z=require("node:zlib"),fit=watchRun(),c=z.deflateRawSync(fit),n=Buffer.from("1_ACTIVITY.fit"),l=Buffer.alloc(30),d=Buffer.alloc(46),e=Buffer.alloc(22);
 l.writeUInt32LE(0x04034b50,0);l.writeUInt16LE(8,8);l.writeUInt16LE(n.length,26);d.writeUInt32LE(0x02014b50,0);d.writeUInt16LE(8,10);d.writeUInt32LE(c.length,20);d.writeUInt32LE(fit.length,24);d.writeUInt16LE(n.length,28);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,10);e.writeUInt32LE(30+n.length+c.length,16);
 assert.equal((await W.read(Buffer.concat([l,n,c,d,n,e])))[0].dist,4980);assert.equal((await W.read(z.gzipSync(fit)))[0].dist,4980);
 const no=async(b,why)=>assert.rejects(()=>W.read(Buffer.from(b)),{message:why});
 await no("hello","type");await no("","type");await no("<gpx></gpx>","cut");await no(fitFile([[0,[[0,0,2]]]]),"other");await no(fitFile([fileID]),"cut");await no(fit.subarray(0,400),"cut");
 for(let i=0;i<200;i++){const b=Buffer.from(fit);for(let k=0;k<8;k++)b[14+(i*7919+k*104729)%(b.length-14)]=(i*31+k*17)&255;const r=await W.read(b).catch(x=>x);if(r instanceof Error)assert(["type","other","cut"].includes(r.message),r.message);else for(const x of r){const s=W.session(x);assert(s===null||s.secs>0)}}
});
