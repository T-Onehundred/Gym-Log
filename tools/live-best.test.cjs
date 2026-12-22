const {test}=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const line=k=>src.split('\n').find(l=>l.startsWith(k));
const {liveRecord,bests}=require('node:vm').runInNewContext([line("const numW="),line("const e1="),line("function bests("),src.slice(src.indexOf('function liveRecord('),src.indexOf('let awardTimer')),'({liveRecord,bests})'].join('\n'));
const set=(w,r=10,done=true)=>({w,r,done});
const prior=bests([{log:[{ex:'row',w:75,r:10}]}]);
const record=(...s)=>liveRecord({n:s.length,s},prior.row);
test('No trophy for baseline, different lift, bodyweight, tie or unlogged set',()=>{
 assert.equal(liveRecord({n:1,s:[set(100)]},prior.press),null);
 assert.equal(record(set(0),set(75),set(80,10,false),set(80,5)),null);
});
test('Rep PB, load PB and decimal weights use the same score as the saved best',()=>{
 for(const s of [set(75,11),set(80),set('77,5')]){
 const best=record(s);
 assert.equal(best.v,bests([{log:[{ex:'row',r:s.r,w:best.w}]}]).row.v);
 }
});
test('Only strongest set keeps trophy, undo restores previous winner',()=>{
 const a=set(80),b=set(85);
 assert.equal(record(a,b,set(85)).i,1);
 b.done=false;assert.equal(record(a,b).i,0);
 a.w=70;assert.equal(record(a,b),null);
});
