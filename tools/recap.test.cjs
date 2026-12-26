const {test}=require("node:test");
const assert=require("node:assert/strict");
const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const {recapVolume,recapChange,recapDuration}=require("node:vm").runInNewContext(
 html.slice(html.indexOf("function sameDay("),html.indexOf("function nextDay("))+html.slice(html.indexOf("function recapVolume("),html.indexOf("async function finish("))+"({recapVolume,recapChange,recapDuration})",{P:[]});
const session=(w,ts=4,day="upper")=>({ts,day,log:[{w,r:10},{w:0,r:8}]});
test("weighted volume keeps fractional loads and excludes bodyweight",()=>{
 assert.equal(recapVolume(session(12.25)),122.5);
 assert.equal(recapVolume(session(0)),0);
});
test("compare only with most recent earlier matching workout in descending history",()=>{
 const history=[session(110),session(50,3,"pull"),session(100,2),session(50,1)];
 assert.equal(recapChange(session(110),history),10);
 assert.equal(recapChange(session(80),history),-20);
 assert.equal(recapChange(session(100),history),0);
 assert.equal(recapChange(session(110),[]),null);
 assert.equal(recapChange(session(110),[session(0,1)]),null);
});
test("duration rolls over at 60 minutes",()=>{
 assert.equal(recapDuration(59),"59m");assert.equal(recapDuration(60),"1h 00m");assert.equal(recapDuration(74),"1h 14m");
});
