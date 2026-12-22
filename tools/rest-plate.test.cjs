const {test}=require('node:test'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const {restState,restPlate}=require('node:vm').runInNewContext(html.slice(html.indexOf("function restPlate("),html.indexOf("function updatePlate("))+"({restState,restPlate})");
test("Plate progress uses elapsed wall time even after suspension",()=>{
 assert.equal(restState(90000,90,0).f,1);
 assert.equal(restState(90000,90,45000).f,.5);
 assert.equal(restState(90000,90,130000).f,0);
 assert.equal(restState(90000,90,130000).left,0);
});
test("Pulse only during the final three seconds",()=>{
 for(const ms of [3001,3000,2000,1000,1,0]){
 const {left,beat}=restState(ms,45,0);
 assert.equal(left,Math.ceil(ms/1000));assert.equal(beat,ms>0&&ms<=3000);
 }
});
test("Both sizes have distinct SVG paint references and a progress track",()=>{
 for(const big of [false,true]){
 const svg=restPlate(big),id=big?'restFace':'miniFace';
 assert(svg.includes('id="'+id+'"')&&svg.includes('url(#'+id+')'));
 assert(svg.includes('class="rp"'));
 }
});
