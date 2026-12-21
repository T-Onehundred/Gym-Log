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
