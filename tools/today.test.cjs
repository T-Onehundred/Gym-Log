const {test}=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const streak=require('node:vm').runInNewContext(src.slice(src.indexOf('function trainingStreak('),src.indexOf('function todayDetails('))+'trainingStreak');
const session=day=>({ts:+new Date(2026,11,day,12),log:[{r:5}]});
const now=new Date(2027,0,5,14);
test('Consecutive local Monday weeks survive year boundaries and duplicates',()=>{
 assert.equal(streak([35,34,31,28,22].map(session),now),3);
});
test('The current week can still be completed, gaps reset the streak',()=>{
 assert.equal(streak([31,22].map(session),now),2);
 assert.equal(streak([22,21].map(session),now),0);
 assert.equal(streak([35,22].map(session),now),1);
});
test('Future, empty and invalid sessions never start a streak',()=>{
 assert.equal(streak([session(37),{...session(35),log:[]},{ts:NaN,log:[{r:10}]}],now),0);
});
