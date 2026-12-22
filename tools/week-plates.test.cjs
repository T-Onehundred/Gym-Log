const {test}=require('node:test'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const trainingDays=require('node:vm').runInNewContext(html.slice(html.indexOf('function trainingDays('),html.indexOf('function plateStrip('))+'trainingDays');
test("Only distinct days on current plan, block and week light up",()=>{
 const plan=[{id:"a"},{id:"b"}];
 const session=(day,block=1,week=2)=>({day,block,week});
 const history=[session("a"),session("a"),session("x"),session("b",2),session("b",1,1)];
 assert.deepEqual([...trainingDays(plan,history,1,2)],["a"]);
 assert.deepEqual([...trainingDays(plan,history,2,2)],["b"]);
 assert.equal(trainingDays(plan,history,3,2).size,0);
});
