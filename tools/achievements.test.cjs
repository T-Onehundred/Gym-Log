const {test}=require("node:test"),assert=require("node:assert/strict");
const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const {milestones,earnedNow}=require("node:vm").runInNewContext(html.slice(html.indexOf("function milestones("),html.indexOf("function medal("))+"({milestones,earnedNow})");
const workout=(w=0,ex="bench",day=1)=>({ts:+new Date(2026,0,day,12),log:[{ex,w,r:10}]});
test("nine locked badges on empty profile, first bodyweight workout counts once",()=>{
 const empty=milestones([]),first=milestones([workout()]);
 assert.equal(empty.length,9);assert.equal(empty.some(x=>x.earned),false);
 assert.equal(earnedNow(empty,first).length,1);assert.equal(earnedNow(first,milestones([workout(),workout()])).length,0);
 assert.equal(milestones([{log:[]}])[0].earned,false);
});
test("10 and 100 workouts, cumulative volume and PBs counted per lift per workout",()=>{
 const list=Array.from({length:100},()=>({...workout(100,"lp"),log:Array(10).fill(workout(100,"lp").log[0]),prs:["lp","lp"]}));
 for(const [i,n] of [[1,10],[4,10],[5,10],[6,100],[7,100]]){
 assert(!milestones(list.slice(0,n-1))[i].earned);assert(milestones(list.slice(0,n))[i].earned);
 }
});
test("Century Club counts any 100 kg lift, BothPlates requires flat barbell bench",()=>{
 for(const ex of ["lp","bench~alt","inc-db"]){
 const b=milestones([workout(100,ex)]);assert(b[3].earned&&!b[8].earned);
 }
 assert(!milestones([workout(99.5)])[8].earned);assert(milestones([workout(100)])[8].earned);
});
test("four distinct consecutive Monday weeks across years, with duplicates and gaps",()=>{
 const weeks=days=>milestones(days.map(day=>workout(10,"lp",day)))[2].value;
 assert.equal(weeks([12,5,-2,-9,-2,26]),4);
 assert.equal(weeks([4,5,6,7,8,19]),2);
});
