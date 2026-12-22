// Run with node --test tools/hub.test.cjs. Exercises the actual inline app functions.
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");
const html = readFileSync(join(__dirname,"../index.html"),"utf8");
function slice(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a);
 assert(a>=0&&b>a);
 return html.slice(a,b);
}
const source=slice("const startOptions=", "const showFoodEnergy=");
// Extract the static option lists without starting the rest of the app.
const options=source.split("\n").filter(line=>/^const (startOptions|mealsOptions|goalOptions)=/.test(line)).join("\n");
const prefCode=options+"\n"+slice("const restOptions=", 'const prefKey=')+"\n";
const {readPrefs,shortcutLayout,ids}=vm.runInNewContext(prefCode+'({readPrefs,shortcutLayout,ids:shortcutIDs})');
const defaultTabs="home,prog,plan,meals";
const pinned=n=>n.order.filter(k=>!n.hidden.includes(k)).slice(0,4).join();
test("all inline scripts and the service worker parse",()=>{
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 new vm.Script(readFileSync(join(__dirname,"../sw.js"),"utf8"));
});
test("existing preferences keep their values and gain the default bar",()=>{
 const p=readPrefs({start:"hist",rest:90,hidePhotos:true,sound:false});
 assert.equal(pinned(p.navigation),defaultTabs);
 assert.equal(p.start,"hist");assert.equal(p.rest,90);assert(p.hidePhotos&&!p.sound);
});
test("navigation survives a backup round trip and new entries appear once",()=>{
 const nav={order:["hist","plates","coach","timer","home","photos"],hidden:["meals"]};
 const p=readPrefs(JSON.parse(JSON.stringify(readPrefs({navigation:nav}))));
 assert.equal(pinned(p.navigation),"hist,plates,coach,timer");
 assert.equal(p.navigation.hidden.join(),"meals");
 assert.equal(new Set(p.navigation.order).size,ids.length);
 assert.equal(nav.order.length,6);
});
test("malformed settings cannot hide core access or leave an empty dock",()=>{
 for(const raw of [null,false,{order:"home",hidden:42},{order:["__proto__","prog","prog",{},null],hidden:ids.concat(ids)}]){
  const n=shortcutLayout(raw);
  assert.equal(n.order.length,ids.length);
  assert(n.order.every(id=>ids.includes(id)));
  assert(!n.hidden.includes("settings")&&!n.hidden.includes("home"));
  assert.equal(new Set(pinned(n).split(",")).size,4);
 }
});
test("Personal bests joins existing Hub layouts without moving pinned items",()=>{
 const old=ids.filter(id=>id!=="bests").reverse();
 const nav=shortcutLayout({order:old,hidden:["timer"]});
 assert.equal(pinned(nav),old.filter(id=>id!=="timer").slice(0,4).join());
 assert.equal(nav.order.at(-1),"bests");
 const prog=slice('<section id="v-prog"',"</section>");
 assert(prog.includes('id="openBests"')&&!prog.includes('id="prList"'));
 assert(slice('<section id="v-bests"',"</section>").includes('id="prList"'));
});
const pbCode=slice("const pbGroups=","function renderBests(");
test("all built-in and legacy lift IDs map to a muscle, including swapped lifts",()=>{
 const {pbMuscle,ids,alts}=vm.runInNewContext(pbCode+slice("const JOE=","let P=JOE;")+slice("const LIB=","const TPL=")+slice("const LEGACY=","function buildE")+slice("const ALTX=","const AR=")+
  '({pbMuscle,ids:[...Object.keys(LIB),...LEGACY.map(e=>e[0]),...JOE.flatMap(d=>d.b.flat().map(e=>e[0]))],alts:ALTX})');
 for(const id of [...ids,...Object.keys(alts)])assert.notEqual(pbMuscle(id,""),"Other lifts",id);
 assert.equal(pbMuscle("inc-db~alt","Incline barbell press"),"Chest");
 assert.equal(pbMuscle("rdl~alt3","45° back extension"),"Back");
 assert.equal(pbMuscle("sl-rdl~alt","Glute bridge"),"Glutes");
 assert.equal(pbMuscle("hammer~alt2","Reverse-grip EZ curl"),"Forearms");
 assert.equal(pbMuscle("unknown","Unknown lift"),"Other lifts");
});
test("PB panels keep the best weighted set per lift, newest first within each group",()=>{
 const fields={},S=[];
 const code=["const e1=","const fw=","const esc=","const fdate=","function bests("].map(k=>slice(k,"\n")).join("\n");
 const render=vm.runInNewContext(code+"\n"+slice("function dayCard(","function wireDays(")+slice("const pbGroups=","function chartFor(")+"renderBests",{S,$:id=>fields[id]??={},ic:n=>"icon-"+n,IntersectionObserver:class{observe(){}unobserve(){}}});
 render();
 const empty=fields["#prList"].innerHTML;
 assert.equal((empty.match(/No records yet/g)||[]).length,11);
 assert.equal((empty.match(/icon-trophy/g)||[]).length,11);
 assert(!empty.includes("cable-sr"));
 S.push({ts:2000,prs:["bench"],log:[{ex:"bench",n:"Bench press",w:50,r:6},{ex:"curl",n:"Curl",w:10,r:3}]},
  {ts:1000,log:[{ex:"m-chest",n:"Machine chest press",w:40,r:3},{ex:"bench",n:"Bench press",w:45,r:6},{ex:"curl",n:"Curl",w:30,r:5},{ex:"bw",n:"Bodyweight",w:0,r:10}]});
 render();
 const list=fields["#prList"].innerHTML;
 assert.equal(fields["#pbSummary"].textContent,"All time · 3 lifts");
 assert.match(list,/Chest.*2 best lifts.*Silver.*New.*Bench press.*45 kg × 6.*50 kg × 6.*\+6 kg estimated max.*Bronze.*Machine chest press.*First record.*Biceps.*Bronze.*Curl.*30 kg × 5/s);
 assert.equal((list.match(/class="liftRecord"/g)||[]).length,3);
 assert.equal((list.match(/class="new"/g)||[]).length,1);
 assert(!list.includes("Bodyweight"));
});
test("PB confetti plays once on entry, respects motion preferences and clears on exit or finish",()=>{
 let layer=null,osReduced=false;
 const document={
  querySelector:()=>layer,body:{appendChild(el){layer=el}},
  createElement:()=>({style:{},children:[],appendChild(el){this.children.push(el)},
   setAttribute(k,v){this[k]=v},animate(frames,timing){return this.animation={timing}},remove(){if(layer===this)layer=null}})
 };
 const ctx={document,innerWidth:440,reduced:false,matchMedia:()=>({matches:osReduced})};
 const play=vm.runInNewContext(slice("function pbConfetti(","let bestsFromProgress=")+"\npbConfetti",ctx);
 play("home","bests");
 assert.equal(layer["aria-hidden"],"true");assert.equal(layer.children.length,176);
 const first=layer;
 assert.equal(layer.animation.timing,2750);
 assert(layer.children.every(el=>el.animation.timing.delay+el.animation.timing.duration<=2750));
 play("bests","bests");assert.equal(layer,first);
 play("bests","home");assert.equal(layer,null);
 play("prog","bests");first.animation.onfinish();assert(layer);
 layer.animation.onfinish();assert.equal(layer,null);
 osReduced=true;play("home","bests");assert.equal(layer,null);
 osReduced=false;ctx.reduced=true;play("prog","bests");assert.equal(layer,null);
 assert(html.includes("pbConfetti(view,v);"));
});
