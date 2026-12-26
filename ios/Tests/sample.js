/* A made-up log for tests and App Store pictures. Only test builds carry it (see project.yml), and it does nothing where a profile exists. */
/* ---- runs inside the app's page, before any of the app does ---- */
(()=>{
 if(localStorage.getItem("gym.profiles"))return;

 const PLAN=[
  ["upper","Upper",[["inc-db","Incline dumbbell press",3,6,8],["cs-row","Chest-supported row",3,8,10],["db-ohp","Machine shoulder press",3,8,10],["ng-pd","Neutral-grip lat pulldown",3,8,12],["ez-curl","EZ-bar curl",3,10,12],["oh-ext","Overhead cable triceps extension",3,10,12],["c-crunch","Cable crunch",3,10,15]]],
  ["arms","Arms",[["pc-curl","Machine preacher curl",3,8,12],["dip-m","Seated dip machine",3,8,12],["bayes","Bayesian cable curl",3,10,12],["tri-m","Machine triceps extension",3,10,15],["cab-curl","Straight-bar cable curl",2,12,15],["sa-pd","Single-arm cable pushdown",2,12,15],["hammer","Hammer curl",3,10,12],["c-crunch","Cable crunch",3,10,15]]],
  ["legs","Legs",[["hack","Hack squat",3,6,10],["rdl","Romanian deadlift",3,8,10],["leg-ext","Leg extension",3,12,15],["sl-curl","Seated leg curl",3,10,12],["ht-machine","Hip thrust machine",3,8,12],["seat-calf","Seated calf raise",3,12,20]]],
  ["push","Push",[["bench","Flat barbell bench press",3,6,10],["m-chest","Machine chest press",3,8,12],["c-lat","Cable lateral raise",4,12,20],["pec-deck","Pec deck",3,12,15],["rope-pd","Rope triceps pushdown",3,10,15],["lp","Leg press",3,10,15]]],
  ["pull","Pull",[["wg-pd","Wide-grip lat pulldown",3,8,12],["cable-row","Seated cable row",3,8,12],["rev-pec","Reverse pec deck",3,12,20],["db-lat","Dumbbell lateral raise",4,12,20],["inc-curl","Incline dumbbell curl",3,10,12],["sl-curl","Seated leg curl",3,10,12]]]];
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const dstr=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 const DAY=864e5,now=new Date(),SEED=1,id="preview",key=k=>`p.${id}.${k}`,rnd=(s=>()=>((s=Math.imul(s^s>>>15,s|1))^(s+=Math.imul(s^s>>>7,s|61)),((s^s>>>14)>>>0)/4294967296))(20261225);

 let who="";try{who=decodeURIComponent(location.hash.slice(1)).replace(/[-_+]+/g," ").replace(/[^\p{L}\p{M}'’ ]/gu,"").trim().slice(0,14)}catch(e){}
 const name=who.replace(/(^|\s)\p{L}/gu,c=>c.toUpperCase()),folk=get("gym.profiles",[]);
 /* The sample comes back fresh on another day, unless they logged something of their own. */
 const made=get("preview.made",null),mine=get(key("gl-sessions"),[]);
 if(made&&made.v===SEED&&Array.isArray(folk)&&folk.length&&(made.on===dstr(now)||mine.length!==made.n||get("gym.active",null)!==id)){
  if(name&&folk.some(q=>q.id===id&&q.name!==name))put("gym.profiles",folk.map(q=>q.id===id?{...q,name}:q));
  return}
 for(const k of Object.keys(localStorage))if(k.startsWith(key(""))||k==="gym.opened")localStorage.removeItem(k);
 const noon=back=>{const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()-back);return d},at=(back,h,m)=>{const d=noon(back);d.setHours(h,m,Math.floor(rnd()*60),0);return +d};

 /* ---- lifting: every lift climbs by a rep a week, then goes up a plate ---- */
 const L={"inc-db":[28,2],"cs-row":[60,5],"db-ohp":[55,5],"ng-pd":[62.5,2.5],"ez-curl":[30,2.5],"oh-ext":[25,2.5],"c-crunch":[37.5,2.5],"pc-curl":[27.5,2.5],"dip-m":[70,5],"bayes":[10,1.25],"tri-m":[35,2.5],"cab-curl":[27.5,2.5],"sa-pd":[12.5,1.25],"hammer":[16,2],
  "hack":[90,10],"rdl":[85,5],"leg-ext":[55,5],"sl-curl":[45,2.5],"ht-machine":[100,10],"seat-calf":[45,5],"bench":[82.5,2.5],"m-chest":[65,5],"c-lat":[7.5,1.25],"pec-deck":[55,5],"rope-pd":[30,2.5],"lp":[160,10],"wg-pd":[65,2.5],"cable-row":[65,5],"rev-pec":[35,5],"db-lat":[10,2],"inc-curl":[12,2]};
 const NOTE={3:"Bar speed felt better today",9:"Slept badly, still moved well",16:"Shoulders warm early, kept it",22:"New shoes for squats. Yes to these",27:"Easy week. Hard to hold back",33:"Bench flew up",38:"Gym was packed, swapped the order",44:"Left one in the tank on RDLs"};
 const BENCH=[[85,7],[85,8],[85,10],[87.5,7],[87.5,9],[77.5,8],[87.5,10],[90,7],[90,8]];
 const st={},best={},S=[],DAYS=["upper","arms","legs","push","pull"],BACK=[4,3,1,7,6],HOUR=[17,18,17,18,10],one=(w,r)=>w*(1+r/30);
 const jobs=[];for(let wk=0;wk<10;wk++)for(let d=0;d<5;d++){if(wk===9&&d>2)break;jobs.push([wk,d])}
 jobs.forEach(([wk,d],n)=>{
  const [day,dayN,lifts]=PLAN[d],block=wk<6?1:2,week=wk%6+1,light=week===6,log=[],back=(9-wk)*7+(d>2?BACK[d]-7:BACK[d]);
  lifts.forEach(([ex,nm,sets,lo,hi])=>{
   const [w0,step]=L[ex]||[20,2.5],q=st[ex]??={w:w0,r:lo+(ex.length%2)};let w=q.w,r=q.r,k=sets;
   if(light){w=Math.round(w*.9/step)*step;r=lo+2;k=Math.ceil(sets/2)}
   if(ex==="bench"){[w,r]=BENCH[wk];q.r=r}
   for(let i=0;i<k;i++){const full=(ex==="bench"?r:q.r)>=hi&&!light;log.push({ex,n:nm,w:+w.toFixed(2),r:full?hi:Math.max(lo-1,r-(i===k-1?1:0))})}
   if(!light&&ex!=="bench"&&rnd()<.62){q.r+=hi-lo>5?2:1;if(q.r>hi){if(q.full){q.w=+(q.w+step).toFixed(2);q.r=lo+1;q.full=false}else{q.r=hi;q.full=true}}}
  });
  const top={};log.forEach(x=>{const v=one(x.w,x.r);if(x.w>0&&!(top[x.ex]>=v))top[x.ex]=v});
  const prs=Object.keys(top).filter(k=>best[k]&&top[k]>best[k]+.01);for(const k in top)best[k]=Math.max(best[k]||0,top[k]);
  const late=n%11===6&&back>8,ts=at(back,late?22:HOUR[d],late?20+Math.floor(rnd()*30):12+Math.floor(rnd()*44));
  S.push({id:"s"+ts,ts,date:dstr(new Date(ts)),day,dayN,week,block,mins:(light?31:42)+Math.floor(rnd()*7),log,prs,rpe:light?5:Math.min(9,6+Math.floor((week+n%2)/2)),...(NOTE[n]?{note:NOTE[n]}:{})});
 });
 S.sort((a,b)=>b.ts-a.ts);

 /* ---- cardio: runs that get a little quicker, a few rides and rows ---- */
 const C=[],go=(back,h,act,km,min,x={})=>{const secs=Math.round(min*60+rnd()*50),ts=at(back,h,8+Math.floor(rnd()*40)),dist=Math.round(km*1000);C.push({id:"c"+ts,act,ts,start:ts-secs*1000,secs,...(dist?{dist,distSrc:x.src||"typed"}:{}),kcal:Math.round(min*(x.k||12)),hr:{avg:x.hr||146,max:(x.hr||146)+19,src:"typed"},rpe:x.rpe||6,src:"live",...(x.elev?{elev:x.elev}:{}),...(x.laps?{laps:x.laps}:{}),...(x.split?{km:x.split}:{})});return "c"+ts};
 const splits=a=>{let t=0;return a.map(v=>+(t+=v).toFixed(1))};
 [[66,7,"walk",4.1,46,{src:"gps",k:6,hr:108,rpe:3}],[61,18,"tread-run",3.2,20.5],[55,7,"run",4.0,25,{src:"gps",elev:31}],[52,18,"bike",14.2,30,{k:9,hr:134}],[47,7,"run",5.0,30.7,{src:"gps",elev:38}],[44,18,"row",4.0,18.2,{k:11,hr:151}],[40,7,"run",5.3,32,{src:"gps",elev:44}],[33,7,"run",6.1,36.4,{src:"gps",elev:47}],[30,18,"bike",16.5,33,{k:9,hr:136}],[26,7,"run",6.4,37.5,{src:"gps",elev:52}],[19,7,"run",7.2,41.8,{src:"gps",elev:58}],[16,18,"row",5.0,21.9,{k:11,hr:154,rpe:7}],[12,7,"run",8.0,45.6,{src:"gps",elev:61,rpe:7}],[9,18,"tread-run",5.0,27.4,{hr:151}]].forEach(a=>go(...a));
 const pace=[341,336,333,331,328,322],last=go(2,7,"run",6.42,36.2,{src:"gps",elev:49,hr:149,rpe:7,split:splits(pace)}),run=C.find(c=>c.id===last);
 C.sort((a,b)=>b.ts-a.ts);

 /* ---- food, protein and water, up to the time of day it is now ---- */
 const B=[["Eggs on toast, 3 eggs",430,28],["Oats, whey and banana",520,38],["Greek yoghurt, berries and granola",410,31]],N=[["Chicken rice bowl",680,52],["Beef burrito bowl",740,49],["Tuna and avocado wrap",560,41]],G=[["Protein shake",180,30],["Cottage cheese and crackers",240,22],["Apple and peanut butter",260,8]],E1=[["Salmon, potatoes and greens",720,46],["Steak, rice and broccoli",790,55],["Turkey bolognese",760,51]];
 const ML={},PH=[],W1={days:{},goal:2500,carb:0,fat:0};let PR1=null;const T=160;
 for(let b=29;b>=0;b--){
  const k=dstr(noon(b)),h=b?24:Math.max(11,now.getHours()+now.getMinutes()/60),items=[],eat=(m,x,hh)=>{if(h>=hh)items.push({id:`m${b}-${m}-${hh}`.replace(".","_"),meal:m,name:x[0],kcal:x[1],p:x[2],ts:Math.min(+now-6e4,at(b,Math.floor(hh),Math.round(hh%1*60)))})};
  eat("breakfast",B[b%3],7.25);eat("snacks",G[0],10.5);eat("lunch",N[(b+1)%3],12.75);eat("snacks",b%4===1?G[2]:G[1],15.75);eat("dinner",E1[(b+2)%3],19.25);
  const g=items.reduce((a,x)=>a+x.p,0);if(b<14&&items.length)ML[k]=items;
  if(g)PH.unshift({date:k,g,t:T});if(!b)PR1={date:k,g,adds:items.map(x=>x.p)};
  if(b<14){const adds=[[7,500],[10,250],[13,500],[15.5,500],[18,500],[21,250]].filter(([hh])=>h>=hh&&!(b%5===3&&hh===21)).map(x=>x[1]);if(adds.length)W1.days[k]={adds,goal:2500}}
 }

 const info={name:name||"Alex",age:"29",ht:"180",wt:"82",sex:"m",goal:"muscle",exp:3,days:5,len:45,equip:"gym",focus:[],avoid:[]};
 put("gym.profiles",[{id,name:info.name,pin:null,plan:"builtin",info,created:S.at(-1).ts-36e5}]);put("gym.active",id);
 put(key("gl-sessions"),S);put(key("gl-state"),{week:4,block:2,next:3,pt:T,sw:{}});
 put(key("gl-prot"),PR1);put(key("gl-prot-hist"),PH);put(key("gl-meals"),ML);put(key("gl-water"),W1);
 put(key("gl-cardio"),C);put(key("gl-cardio-set"),{v:1,map:false,gps:true,seen:true,incl:false,fav:["run","bike","row"],wt:82});
 put(key("gl-map-"+run.id),"nu{mE}ucz[iBaAmBW{AReBbAoAvAiAhB_EtIuBrF{AnGuBxPo@|BeExJq@nDShDA`Ch@nSf@dEl@~BlAlCtCtEj@pAl@xBnA~G~@vCfBtC~CfDbEhFhBxAxAf@jIXvJbDnBT|AGhCw@fDgChDaE|AoCx@}Bv@eERcFKuEk@qGmEuZuDyPOmCE{Kg@{DaDuJaCsLmAcEaAuBuAsB{G{H");put(key("gl-backup-at"),Date.now());
 const first=S.at(-1).ts,done=["First Blood","Double Digits","Iron Discipline","Century Club","Heavy Hitter","First Mile","Five K","Long Hauler","Full House","Protein Week"];put(key("gl-medals"),{got:{},struck:Object.fromEntries(done.map(k=>[k,first]))});
 /* the meal planner, already filled in, so its questions are skipped too */
 const MPL={"foods":{"v":1,"likes":["sirloin","chicken","turkeymince","salmon","tuna","egg","rice","pasta","potato","sweet","bread","oats","broc","greenbean","spinach","pepper","tomato","carrot","mushroom","banana","apple","blue","berry","greek","milk","cheddar","almonds","peanut","avo","oil"],"cfg":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false}},"week":[{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":60,"greek":150,"almonds":25},{"salmon":150,"sweet":330,"greenbean":100,"carrot":80},{"turkeymince":175,"potato":420,"pepper":60,"carrot":80},{"peanut":20,"bread":80},{"greek":150,"banana":120}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":70,"greek":150,"banana":120},{"sirloin":200,"potato":380,"broc":100,"carrot":80},{"salmon":150,"sweet":340,"broc":100,"carrot":80},{"greek":150,"apple":150},{"peanut":20,"apple":150}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":65,"greek":150,"peanut":20},{"salmon":150,"potato":420,"tomato":80,"spinach":50},{"sirloin":200,"sweet":340,"spinach":50,"mushroom":80},{"greek":150,"blue":80},{"cheddar":30,"bread":80}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":85,"greek":150,"berry":100},{"turkeymince":175,"sweet":340,"broc":100,"pepper":60},{"salmon":150,"rice":300,"greenbean":100,"carrot":80},{"cheddar":30,"apple":150},{"greek":150}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":100,"milk":200,"apple":150},{"sirloin":200,"potato":390,"broc":100,"pepper":60},{"salmon":150,"sweet":340,"broc":100,"pepper":60},{"greek":150,"berry":100},{"peanut":20,"banana":120}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":100,"milk":200,"banana":120},{"sirloin":200,"sweet":330,"pepper":60,"carrot":80},{"salmon":150,"potato":420,"pepper":60,"carrot":80},{"greek":150,"almonds":25},{"almonds":25}],"pin":[],"done":[]},{"c":{"target":2700,"meals":3,"snacks":2,"breakfast":true,"profile":"mixed","exclude":[],"ban":[],"protein":false},"parts":[{"oats":85,"greek":150,"blue":80},{"salmon":150,"pasta":280,"broc":100,"pepper":60},{"sirloin":200,"sweet":340,"broc":100,"carrot":80},{"apple":150},{"egg":100}],"pin":[],"done":[]}]};if(MPL){const m=noon((now.getDay()+6)%7);put(key("gl-mealplan"),{v:1,foods:MPL.foods,weeks:{[dstr(m)]:MPL.week}})}
 put("preview.made",{v:SEED,on:dstr(now),n:S.length});
})();
