const {test}=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const line=k=>src.split('\n').find(l=>l.startsWith(k));
const gain=require('node:vm').runInNewContext([line('const numW='),line('const e1='),src.slice(src.indexOf('function setGain('),src.indexOf('function foldLift(')),'setGain'].join('\n'));
const set=(w,r)=>({w,r,done:true});
test('Improvement requires completed, comparable sets',()=>{
 const p=set(75,10);
 for(const s of [p,set(70,9),set(75,9),set(0,15),set('',12),{w:85,r:10,done:false}])assert.equal(gain(s,p),'');
 assert.equal(gain(p,null),'');
});
test('Rep, weight and combined improvements use the right units',()=>{
 const p=set(75,10);
 assert.equal(gain(set(75,11),p),'+1 rep');
 assert.equal(gain(set('77,5',10),p),'+2.5 kg');
 assert.equal(gain(set(80,12),p),'+5 kg · +2 reps');
 assert.equal(gain(set(0,12),set(0,10)),'+2 reps');
});
test('Mixed results show estimated strength only when it increases',()=>{
 assert.equal(gain(set(80,9),set(75,10)),'+4.0% est. max');
 assert.equal(gain(set(80,5),set(75,10)),'');
});
