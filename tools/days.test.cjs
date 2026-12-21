const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
function part(a,b){
 const start=html.indexOf(a),end=html.indexOf(b,start);
 assert(start>=0&&end>start);
 return html.slice(start,end);
}
const src=[
 part("const JOE=","const secs="),
 ...["nSets","daySets","dnum","dbadge"].map(n=>part("const "+n+"=","\n")),
 part("function workoutSlides(","let SL="),
 part("function dayCard(", 'wireDays($("#days"))'),
 part("function planDay(","function renderPlan("),
 'buildE(); ({P,planDay,workoutSlides,wireDays})'
].join("\n");
const ST={week:1};
const {P,planDay,workoutSlides,wireDays}=vm.runInNewContext(src,{ST,ic:()=>"",reduced:true,requestAnimationFrame:()=>{}});
test("days start closed with all lifts, rest times and pairs intact",()=>{
 for(const [k,d] of P.entries()){
  const card=planDay(d,k);
  assert.match(card,/aria-expanded="false"/);
  assert(card.includes('id="plan-day-'+k+'" inert'));
  assert.doesNotMatch(card,/\b[A-Z][12]\b/);
  assert.equal((card.match(/class="plan-pair"/g)||[]).length,d.b.filter(b=>b.length===2).length);
  const slides=workoutSlides(d);
  for(const block of d.b)for(const [i,[id,name,sets,lo,hi,rest]] of block.entries()){
   const slide=slides.shift();
   assert.equal(slide.id,id);
   assert.equal(slide.partner,block[1-i]?.[0]??null);
   assert(!("tag" in slide||"ptag" in slide));
   assert(card.includes(name)&&card.includes(sets+" × "+lo+"–"+hi)&&card.includes("Rest "+rest));
  }
  assert.equal(slides.length,0);
 }
});
test("pull, release, tap and cancel keep just one day visible",()=>{
 const events={},buttons=[];
 const style={removeProperty(){},setProperty(){}};
 function day(){
  const button={style,expanded:"false",nextElementSibling:{inert:true},getAttribute(){return this.expanded},setAttribute(k,v){this.expanded=v},
   closest(q){return q===".dcard"?{classList:{toggle(){}}}:this}};
  buttons.push(button);
  const grip={style,closest:q=>q===".cable"?grip:button,setPointerCapture(){},classList:{add(){},remove(){}}};
  return grip;
 }
 const a=day(),b=day();
 wireDays({addEventListener:(k,fn)=>events[k]=fn,querySelector:()=>buttons.find(x=>x.expanded==="true")});
 const send=(ev,target,clientY=0)=>events[ev]({target,clientY,button:0,isPrimary:true,pointerId:1,detail:1});
 const open=()=>buttons.map(x=>!x.nextElementSibling.inert);
 send("pointerdown",a);send("pointermove",a,40);send("pointerup",a,40);send("click",a);
 assert.deepEqual(open(),[true,false]);
 send("pointerdown",b);send("pointermove",b,30);send("pointercancel",b);
 assert.deepEqual(open(),[true,false]);
 send("pointerdown",b);send("pointerup",b);send("click",b);
 assert.deepEqual(open(),[false,true]);
 send("click",b);assert.deepEqual(open(),[false,false]);
});
