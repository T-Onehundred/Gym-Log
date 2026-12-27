const {test}=require("node:test"),assert=require("node:assert/strict"),{readFileSync}=require("node:fs"),{join}=require("node:path");
const html=readFileSync(join(__dirname,"../index.html"),"utf8"),from=html.indexOf("const SPIN=(()=>{"),SPIN=new Function(html.slice(from,html.indexOf("\n})();",from)+6)+"return SPIN")();
const photos=html.slice(html.indexOf("const progressPhotos=(()=>{"),html.indexOf("return {enter,leave,erase"));

/* A stand-in for a person: a few marks on a cylinder, seen from the front, that go round as it turns. */
const marks=[[0,12,1],[.5,20,-.7],[1.6,16,.8],[2.7,30,-1],[3.3,14,.9],[4.4,38,.7],[5.3,25,-.8]];
function view(angle,shift=0,noise=()=>0){
 const g=new Float32Array(SPIN.GW*SPIN.GH);let mean=0;
 for(let y=0;y<SPIN.GH;y++)for(let x=0;x<SPIN.GW;x++){
  let v=Math.abs(x-15-shift)<7?40:0;
  for(const [a,h,w] of marks){const c=Math.cos(a+angle);if(c>0){const dx=x-15-shift-7*Math.sin(a+angle),dy=y-h;v+=60*w*c*Math.exp(-(dx*dx+dy*dy)/14)}}
  g[y*SPIN.GW+x]=v+noise();mean+=g[y*SPIN.GW+x]/g.length;
 }
 return g.map(v=>v-mean);
}
function clip(lead,secs,tail,{sway=0,grain=0,turns=1}={}){
 let seed=5;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff-.5},greys=[],angles=[];
 for(let i=0;i<(lead+secs+tail)*SPIN.RATE;i++){const u=Math.max(0,Math.min(1,(i/SPIN.RATE-lead)/secs))*turns*360;angles.push(u);greys.push(view(-u*Math.PI/180,sway*rnd()*2,()=>grain*rnd()*2))}
 return {greys,angles};
}

test("a drag always shows the same side, whichever way someone turned and wherever their film starts",()=>{
 const right={n:36,front:0,dir:1},left={n:36,front:0,dir:-1},late={n:24,front:20,dir:1};
 assert.deepEqual([0,90,180,270,360,-90].map(d=>SPIN.at(right,d)),[0,9,18,27,0,27]);
 assert.deepEqual([0,90,180,270].map(d=>SPIN.at(left,d)),[0,27,18,9],"turning left shows the right side first");
 assert.deepEqual([0,90,180,270].map(d=>SPIN.at(late,d)),[20,2,8,14]);
 for(const s of [right,left,late])for(let i=0;i<s.n;i++)assert.equal(SPIN.at(s,SPIN.angle(s,i)),i);
 assert.deepEqual([0,44,46,135.1,200,270,316,-10,720].map(SPIN.side),["Front","Front","Left side","Back","Back","Right side","Front","Front","Front"]);
});
test("a spin lands between pictures, and trusts when each one was taken",()=>{
 const even={n:72,front:0,dir:1},back={n:72,front:10,dir:-1};
 assert.equal(SPIN.where(even,2.5),.5);assert.equal(SPIN.where(even,357.5),71.5);assert.equal(SPIN.where(back,5),9);
 // the second picture was taken late, so a third of the way to it is not a third of the way round
 const late={n:4,front:0,dir:1,at:[0,.3,.5,.75]};
 assert.ok(Math.abs(SPIN.where(late,.15*360)-.5)<1e-9);assert.ok(Math.abs(SPIN.where(late,.4*360)-1.5)<1e-9);assert.ok(Math.abs(SPIN.where(late,.875*360)-3.5)<1e-9);
 for(const s of [late,{...late,front:2},{...late,front:1,dir:-1}])for(let i=0;i<4;i++)assert.equal(SPIN.at(s,SPIN.angle(s,i)),i);
 let last=-1;for(let d=0;d<360;d++){const x=SPIN.where(late,d);assert.ok(x>last&&x<4);last=x}
});
test("the camera is checked for lying down, for scans and for matching a pose",()=>{
 assert.equal((photos.match(/getUserMedia\(/g)||[]).length,1,"every camera goes through uprightCamera");
 assert.equal((photos.match(/await uprightCamera\(/g)||[]).length,2);
 // An iPhone that swaps the numbers, one that ignores them for a while, and a laptop, which is left alone.
 const run=async(give,{phone=true}={})=>{
  const asked=[],from=photos.indexOf(" let askedFor=0;"),src=photos.slice(from,photos.indexOf(" async function ghostCamera(",from));
  const media=wh=>({wh,off:0,getTracks(){return [{stop:()=>{this.off++}}]}});
  const nav={mediaDevices:{getUserMedia:async({video:v})=>{const m=media(give(v.width?.ideal,v.height?.ideal,asked.length));asked.push(m);return m}}};
  const doc={createElement:()=>({style:{},setAttribute(){},remove(){},play:async()=>{},set srcObject(m){if(m){this.videoWidth=m.wh[0];this.videoHeight=m.wh[1]}}})};
  const get=new Function("navigator","document","root","matchMedia","innerHeight","innerWidth","setTimeout",src+";return uprightCamera")(nav,doc,{append(){}},()=>({matches:phone}),900,420,f=>f());
  const got=await get("environment",1920,1080,()=>true);return {got,asked};
 };
 return Promise.all([
  run((w,h)=>w?[h,w]:[480,640]).then(({got,asked})=>{assert.deepEqual(got.wh,[1080,1920]);assert.equal(asked.length,1,"right the first time on an iPhone")}),
  run((w,h)=>w?[w,h]:[640,480]).then(({got,asked})=>{assert.deepEqual(got.wh,[1080,1920],"a phone that takes the numbers as they are");assert.equal(asked[0].off,1,"the sideways one is switched off")}),
  run((w,h,n)=>n<2?[1920,1080]:[1080,1920]).then(({got,asked})=>{assert.deepEqual(got.wh,[1080,1920]);assert.equal(asked.length,3)}),
  run(()=>[1920,1080]).then(({got,asked})=>{assert.equal(asked.length,4);assert.equal(got.off,0,"better sideways than nothing")}),
  run((w,h)=>[w,h],{phone:false}).then(({got,asked})=>{assert.deepEqual(got.wh,[1920,1080]);assert.equal(asked.length,1)}),
 ]);
});
test("a scan keeps evenly timed pictures and leaves out the repeated last view",()=>{
 const t=Array.from({length:200},(_,i)=>i*.1),ids=SPIN.pick(t,5,165);
 assert.equal(ids.length,SPIN.KEEP);assert.equal(ids[0],5);assert(ids.at(-1)<165);assert(ids.every((x,i)=>!i||x>ids[i-1]));
 const steps=ids.slice(1).map((x,i)=>x-ids[i]);assert(Math.max(...steps)-Math.min(...steps)<=1);
 assert.deepEqual(SPIN.pick(t,3,3+SPIN.LEAST),Array.from({length:SPIN.LEAST},(_,i)=>i+3),"a short turn uses every picture");
 // A phone that fell behind for a while: the gap is spread by time, not by count.
 const slow=[...Array.from({length:80},(_,i)=>i*.1),...Array.from({length:40},(_,i)=>8+i*.2)],kept=SPIN.pick(slow,0,119);assert(kept.every((x,i)=>!i||x>kept[i-1]));assert(Math.abs(slow[kept[Math.floor(kept.length/2)]]-slow[119]/2)<.6);
});
test("the start and end of a turn are found, even with sway and a grainy picture",()=>{
 for(const [name,o] of [["steady",{}],["swaying",{sway:.6,grain:4}],["a little too far",{turns:1.06}]])for(const [lead,secs,tail] of [[3,16,3],[0,16,4],[2,8,1]]){
  const {greys,angles}=clip(lead,secs,tail,o),r=SPIN.turn(greys),label=`${name} ${lead}/${secs}/${tail}`;
  assert.equal(r.sure,true,label);assert(angles[r.from]<=20,label+" starts at "+angles[r.from]);assert(Math.abs(angles[r.to]-angles[r.from]-360)<=25,label+" covers "+(angles[r.to]-angles[r.from]));
 }
});
test("a film without a full turn asks for help instead of guessing",()=>{
 assert.equal(SPIN.turn(clip(2,10,0,{turns:.5}).greys).sure,false,"half a turn");
 assert.equal(SPIN.turn(clip(8,.001,4,{grain:.5}).greys).sure,false,"nobody moved");
 assert.deepEqual(SPIN.turn(clip(0,2,0).greys),{from:0,to:19,sure:false},"too short");assert.deepEqual(SPIN.turn([]),{from:0,to:0,sure:false});
});
test("pictures are cropped to the person and never enlarged",()=>{
 assert.deepEqual(SPIN.fit(1080,1920),{sx:0,sw:1080,w:540,h:960});assert.deepEqual(SPIN.fit(1920,1080),{sx:555,sw:810,w:720,h:960});assert.deepEqual(SPIN.fit(360,640),{sx:0,sw:360,w:360,h:640});
});
test("scans stay on the phone, apart from the photos, and go when the profile goes",()=>{
 assert.match(photos,/spinName=name\.replace\("photos","spins"\)/);assert.match(photos,/erase=\(\)=>drop\(cutsName\)\.then\(\(\)=>drop\(spinName\)\)\.then\(\(\)=>drop\(name\)\)/);
 assert.match(photos,/indexedDB\.open\(base,1\)/,"the photo store keeps its version, so an older copy of the app can still open it");
 assert.doesNotMatch(photos.slice(photos.indexOf("360 scans ----")),/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/,"nothing about a scan is sent or logged");
 assert.match(photos,/audio:false/);
});
test("360 scans have their own Hub button and leave the photo screens alone",()=>{
 const a=html.indexOf("const destinations={"),D=new Function("plateSheet","CO","openRestTimer",html.slice(a,html.indexOf("\n};",a)+3)+"return destinations")();
 assert.equal(D.scans.label,"360 scans");assert(D.scans.short.length<=8);assert(html.includes(`"${D.scans.icon}":`));assert.equal(D.photos.label,"Photos");
 assert.match(html,/if\(v==="scans"\)\{setTtl\("360 scans"\);progressPhotos\.enter\("scans"\)\}/);
 const g=photos.indexOf(" function gallery(){");assert.doesNotMatch(photos.slice(g,photos.indexOf(" function enter(",g)).replace('if(place==="scans")return spinHome();',""),/spin|360/);
});
test("360 styles only reach the photo screens",()=>{
 const at=html.indexOf("/* 360 scans */"),css=html.slice(at,html.indexOf("@media(max-height:650px){.photo-intro",at)).replace(/@media[^{]+\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g,"$1").replace(/\/\*.*?\*\//gs,"");let rules=0;
 for(const [,sel] of css.matchAll(/([^{}]+)\{[^{}]*\}/g))for(const s of sel.trim().split(/,(?![^(]*\))/)){rules++;assert.match(s.trim(),/^#photoBody /)}
 assert(rules>40);
});
test("the coach knows where 360 scans are",()=>{
 const a=html.indexOf("const APPQ=["),APPQ=new Function(html.slice(a,html.indexOf("]];",a)+3)+"return APPQ")(),ask=q=>APPQ.find(x=>x[1].test(q.toLowerCase()))?.[0];
 for(const q of ["How do I make a 360 scan?","where is the body scanner","can I spin my photo"])assert.equal(ask(q),"How do I make a 360 scan?",q);
 assert.equal(ask("How do I lock my photos?"),"How do I lock my photos?");assert.notEqual(ask("is a spin bike good for legs"),"How do I make a 360 scan?");
});

test("a thin arm crossing nothing slides across instead of vanishing",()=>{
 const start=html.indexOf(" function flow(a,b,w,h,R){"),body=html.slice(start,html.indexOf("\n }\n",start)+3);
 const w=60,h=40,arm=left=>Float32Array.from({length:w*h},(_,i)=>i%w>=left&&i%w<left+5?120:300),mid=(50*61+30)*3;
 const moved=code=>new Function("GX","GY",code+"return flow")(60,100)(arm(24),arm(31),w,h,9)[mid]*w;
 assert.ok(Math.abs(moved(body)-7)<1.5,"moved "+moved(body).toFixed(1));

});
