const {test}=require("node:test"),assert=require("node:assert/strict");
const src=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const line=k=>src.split("\n").find(l=>l.startsWith(k));
const card=require("node:vm").runInNewContext([line("const e1="),src.slice(src.indexOf("function recapDuration"),src.indexOf("async function finish(")),src.slice(src.indexOf("function cardData("),src.indexOf("/* ===== Share cards =====")),"cardData"].join("\n"));
const lift=(w,r,ex="row")=>({w,r,ex,n:"Row"});
test("Only card fields leave the workout model",()=>{
 const d=card({ts:100,dayN:"Pull",mins:74,id:"private",note:"private",name:"private",photo:"private",rpe:10,log:[{...lift(75,10),note:"private"}]});
 assert(!JSON.stringify(d).includes("private"));assert(!("rpe" in d));assert.deepEqual([...d.dur],["1:14","h"]);
 assert(!/PRIVATE|"ts"|"mins"/.test(JSON.stringify(d)));
});
test("Best sets match recap scores and count actual PB lifts once",()=>{
 const d=card({prs:["row","row","missing"],log:[lift(75,10),lift(80,4),lift(80,10,"row~alt"),lift(12.25,3,"curl")]});
 assert.equal(d.rows.length,3);assert.equal(d.records.length,1);assert.equal(d.records[0].w,75);assert.equal(d.sets,4);assert.equal(d.volume,1906.75);
 assert.deepEqual([...d.gold],[0],"the gold light is the set the best came from");
});
test("Bodyweight uses best reps and no weight record",()=>{
 const d=card({prs:["row"],log:[lift(0,10),lift(0,16)]});assert.equal(d.volume,0);assert.equal(d.reps,26);assert.equal(d.rows[0].r,16);assert.equal(d.records.length,0);
});
test("Missing metadata and invalid sets are safe",()=>{
 const d=card({log:[null,lift("x",8),lift(10,0),lift(-1,1)]});assert.equal(d.sets,0);assert.equal(d.name,"Workout");assert.equal(d.dur,null);
});
const between=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test("Offline install caches the preview scenes once, and every file exists",()=>{
 const worker=require("node:fs").readFileSync(require("node:path").join(__dirname,"../sw.js"),"utf8");
 const files=require("node:vm").runInNewContext(worker.split("\n").find(l=>l.startsWith("const FILES="))+"FILES");
 assert.equal(new Set(files).size,files.length);assert(files.includes("cards/gym.webp")&&files.includes("cards/run.webp"));
 for(const file of files)assert(require("node:fs").existsSync(require("node:path").join(__dirname,"..",file.split("?")[0])));
});
test("Header follows theme and startup keeps brand colours",()=>{
 const header=line('    <h1 id="ttl"');
 assert(header.includes('var(--acc)')&&header.includes('var(--ink)'));
 assert(src.includes('#splash .gl-word{background:#000;color:#2E9BFF'));
 assert(src.includes("const ink='#2E9BFF'"));
});
test("Every card on the list can be drawn, and nothing else is left over",()=>{
 const cards=between("const CARDS=(()=>{","\nfunction shareWeek("),list=require("node:vm").runInNewContext("("+/const LIST=(\{.*\});/.exec(cards)[1]+")"),names=[...cards.matchAll(/^  (\w+)\(d(?:,logo)?\)\{$/gm)].map(m=>m[1]);
 assert.deepEqual([...list.gym,...list.cardio].map(([k])=>k).concat("medal").sort(),names.sort());assert.equal(list.gym.length,4);assert.equal(list.cardio.length,5);
});
test("The Map card gets a shape, never a position",()=>{
 const start=[-31.95432,115.85791],R=[{joined:false,p:Array.from({length:60},(_,i)=>[start[0]+.004*Math.sin(i/59*6.283),start[1]+.009*(1-Math.cos(i/59*6.283))])}];
 const {shape,at}=require("node:vm").runInNewContext("const K={routeLen:()=>3000};"+between("function routeShape(","const SHARE_TOP=")+"({shape:routeShape,at:routeShape("+JSON.stringify(R)+",3)})");
 const far=JSON.parse(JSON.stringify(R).replace(/-31\./g,"-31.").replace(/115\./g,"12."));
 assert(at.lines.flat().every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1));assert(!/115\.|31\.9/.test(JSON.stringify(at)));assert.deepEqual(Object.keys(at).sort(),["h","lines","units","w"]);
 assert.equal(JSON.stringify(shape(far,3).lines[0].map(p=>p.map(v=>v.toFixed(6)))),JSON.stringify(at.lines[0].map(p=>p.map(v=>v.toFixed(6)))),"the same run anywhere on that line gives the same card");
});
test("The town in the corner is found on the phone, and nothing is made up",()=>{
 const list=require("node:fs").readFileSync(require("node:path").join(__dirname,"../cards/places.txt"),"utf8"),at=require("node:vm").runInNewContext("("+between("function townAt(","let towns=null;")+")");
 for(const [name,...p] of [["Perth",-31.96,115.84],["Perth",-31.745,115.766],["Mandurah",-32.53,115.72],["London",51.507,-.165],["Watford",51.656,-.39],["Suva",-18.14,178.44],["",-25,125],["",0,-140]])assert.equal(at(list,p),name,p.join());
 assert.equal(at("",[-31.96,115.84]),"");const find=between("async function placeOf(","const SHARE_TOP=");assert.deepEqual([...find.matchAll(/fetch\(([^)]*)\)/g)].map(m=>m[1]),['"cards/places.txt"'],"the only thing asked for is the list");
});
test("A cardio card keeps heart rate, weight, notes and positions out",()=>{
 const card=between("function card(s){","\n}\n");for(const k of ["s.hr","s.kcal","s.note","s.wt","s.ts","lat","lon"])assert(!card.includes(k),k);
 assert.equal((card.match(/mapOf\(s\)/g)||[]).length,1);assert(card.includes("routeShape(mapOf(s)"));
});
