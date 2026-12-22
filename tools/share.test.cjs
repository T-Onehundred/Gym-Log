const {test}=require("node:test"),assert=require("node:assert/strict");
const src=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const line=k=>src.split("\n").find(l=>l.startsWith(k));
const card=require("node:vm").runInNewContext([line("const e1="),src.slice(src.indexOf("function recapDuration"),src.indexOf("async function finish(")),src.slice(src.indexOf("function cardData("),src.indexOf("function drawShare(")),"cardData"].join("\n"));
const lift=(w,r,ex="row")=>({w,r,ex,n:"Row"});
test("Only card fields leave the workout model",()=>{
 const d=card({ts:100,dayN:"Pull",mins:74,id:"private",note:"private",name:"private",photo:"private",rpe:10,log:[{...lift(75,10),note:"private"}]});
 assert(!JSON.stringify(d).includes("private"));assert(!("rpe" in d));assert.equal(d.time,"1H 14M");
});
test("Best sets match recap scores and count actual PB lifts once",()=>{
 const d=card({prs:["row","row","missing"],log:[lift(75,10),lift(80,4),lift(80,10,"row~alt"),lift(12.25,3,"curl")]});
 assert.equal(d.rows.length,3);assert.equal(d.records.length,1);assert.equal(d.records[0].w,75);assert.equal(d.sets,4);assert.equal(d.volume,1906.75);
});
test("Bodyweight uses best reps and no weight record",()=>{
 const d=card({prs:["row"],log:[lift(0,10),lift(0,16)]});assert.equal(d.volume,0);assert.equal(d.reps,26);assert.equal(d.rows[0].r,16);assert.equal(d.records.length,0);
});
test("Missing metadata and invalid sets are safe",()=>{
 const d=card({log:[null,lift("x",8),lift(10,0),lift(-1,1)]});assert.equal(d.sets,0);assert.equal(d.name,"Workout");assert.equal(d.date,"");assert.equal(d.time,"");
});
test("Offline install caches the new artwork exactly once and all files exist",()=>{
 const worker=require("node:fs").readFileSync(require("node:path").join(__dirname,"../sw.js"),"utf8");
 const files=require("node:vm").runInNewContext(worker.split("\n").find(l=>l.startsWith("const FILES="))+"FILES");
 assert.equal(new Set(files).size,files.length);assert(files.includes("brand/iron.webp"));
 for(const file of files)assert(require("node:fs").existsSync(require("node:path").join(__dirname,"..",file.split("?")[0])));
});
test("Header follows theme and startup keeps brand colours while seven cards use individual palettes",()=>{
 const header=line('    <h1 id="ttl"');
 assert(header.includes('var(--acc)')&&header.includes('var(--ink)'));
 assert(src.includes('#splash .gl-word{background:#000;color:#C1F832'));
 assert(src.includes("const ink='#C1F832'"));
 assert.equal((src.match(/<button data-look="/g)||[]).length,7);
 assert(src.includes('logos[style]??=load(src)'));
});
