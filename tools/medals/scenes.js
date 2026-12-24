/* the other seventeen. x runs right, y runs down, the coin's radius is 1 */
{const {words,round,TAU,st,clamp}=Mint,PI=Math.PI;
const P=(x,a)=>{x.beginPath();a.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()},poly=(...L)=>x=>{for(const a of L){P(x,a);x.fill()}},disc=(cx,cy,r,r0=0)=>x=>{x.beginPath();x.arc(cx,cy,r,0,TAU);if(r0)x.arc(cx,cy,r0,0,TAU,true);x.fill()},at=(cx,cy,a,z,f)=>x=>{x.save();x.translate(cx,cy);x.rotate(a);x.scale(z,z);f(x);x.restore()},inside=(r,f)=>x=>{x.save();x.beginPath();x.arc(0,0,r,0,TAU);x.clip();f(x);x.restore()},all=(...F)=>x=>F.forEach(f=>f(x)),line=(w,a,open=true)=>x=>{x.lineWidth=w;x.beginPath();a.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));if(!open)x.closePath();x.stroke()},box=(x0,y0,w,h,r=.012)=>x=>{x.beginPath();x.roundRect(x0,y0,w,h,r);x.fill()};
const RI=.635,glow=(cx=0,cy=0,a=.04,b=.70)=>(X,Y)=>1-st(a,b,Math.hypot(X-cx,Y-cy));
/* a round window of enamel in the middle, with the words on a dark band round it */
function medal(N,out,title,foot,art,{sh=glow(),en=1,floor=.012}={}){
 const S=Mint.sculptor(N);S.raise(x=>{x.lineWidth=.012;x.beginPath();x.arc(0,0,.846,0,TAU);x.stroke()},{h:.006,b:.005,kind:"round"});
 S.sink(disc(0,0,RI),{h:floor,b:.010,en,sh});S.raise(x=>{x.lineWidth=.030;x.beginPath();x.arc(0,0,RI+.012,0,TAU);x.stroke()},{h:.018,b:.013,kind:"round"});
 art(S);
 let cap=.112;const wide=c=>{const x=document.createElement("canvas").getContext("2d");x.font='800 100px "Barlow Condensed"';return ([...title].reduce((a,q)=>a+x.measureText(q).width+13,0)-13)*c/70/.752};while(wide(cap)>2.45)cap-=.002;
 S.raise(x=>round(x,title,.752,cap,{sp:.13}),{h:.020,b:.0075});S.raise(x=>round(x,foot,.750,.062,{top:false,sp:.18}),{h:.013,b:.0052});
 const a=Math.max(wide(cap)/2+.17,1.42);S.raise(x=>{for(const s of [-1,1])at(Math.sin(a)*s*.750,-Math.cos(a)*.750,0,1,x=>P(x,[[0,-.030],[.020,0],[0,.030],[-.020,0]])||x.fill())(x)},{h:.016,b:.018,kind:"roof"});
 return out?S.down(out):S.finish()}
/* a plate, face on */
const plate=(S,cx,cy,r,{lv=0,h=.026,hole=.17,num=null}={})=>{S.raise(disc(cx,cy,r),{h,b:r*.045,level:lv});S.sink(disc(cx,cy,r*.84),{h:h*.55,b:r*.04,g:0});S.raise(disc(cx,cy,r*.36),{h:h*.5,b:r*.03,level:lv+h*.42});S.sink(disc(cx,cy,r*hole),{h:h*1.1,b:r*.03,g:.2})};
/* a loaded bar, seen from the front */
const bar=(S,y,L,w,P_,{lv=0,z=1,cx=0}={})=>{S.raise(box(cx-w,y-.014*z,2*w,.028*z,.012*z),{h:.022,b:.014*z,kind:"round",level:lv});for(const s of [-1,1]){const X=(a,b)=>s>0?cx+a:cx-b;S.raise(box(X(L-.024*z,L),y-.036*z,.024*z,.072*z,.005*z),{h:.028,b:.006*z,level:lv});let q=L;for(const [t,hh] of P_){S.raise(box(X(q,q+t),y-hh,t,2*hh,.012*z),{h:.031,b:.009*z,level:lv});q+=t+.008*z}}};
const rays=(n,cx,cy,r0,r1,w0,w1,off=0,from=0,to=TAU)=>inside(RI,x=>{for(let i=0;i<n;i++)at(cx,cy,from+(i+off)/n*(to-from),1,x=>{P(x,[[r0,-w0/2],[r1,-w1/2],[r1,w1/2],[r0,w0/2]]);x.fill()})(x)});
const star4=(cx,cy,r,k=.20)=>x=>{P(x,Array.from({length:8},(_,i)=>{const a=i*PI/4-PI/2,q=i%2?r*k:r;return [cx+q*Math.cos(a),cy+q*Math.sin(a)]}));x.fill()};

ART.ten=(N,o)=>medal(N,o,"TEN DEEP","10 WORKOUTS IN",S=>{
 /* ten steps down to the floor */
 for(let i=0;i<10;i++){const r=RI-.004-i*.0335;S.facet(disc(0,0,r),(X,Y)=>.006-.0036*(i+1),{b:.007,g:i%2?0:1})}
 S.sink(disc(0,0,RI-.004-10*.0335+.004),{h:.004,b:.006,en:1,sh:glow(0,0,.0,.34)});
 S.raise(x=>words(x,"10",0,.260,{sp:0}),{h:.026,b:.012,level:-.034})},{en:0,floor:.0});

ART.four=(N,o)=>medal(N,o,"FOUR STRAIGHT","NEVER MISSED A WEEK",S=>{
 S.raise(rays(28,0,0,.10,.62,.004,.030),{h:.010,b:.014,kind:"roof",level:-.012});
 /* four links of chain. Every other one is turned on its side */
 const A=-.55,D=[Math.cos(A),Math.sin(A)],link=(k,f)=>at(D[0]*k,D[1]*k,A,1,f),face=x=>{x.lineWidth=.066;x.beginPath();x.roundRect(-.165,-.104,.330,.208,.104);x.stroke()},edge=x=>{x.beginPath();x.roundRect(-.172,-.036,.344,.072,.036);x.fill()};
 S.raise(link(-.372,face),{h:.026,b:.033,kind:"round",level:-.004});S.raise(link(.112,face),{h:.026,b:.033,kind:"round",level:-.004});
 S.raise(link(-.130,edge),{h:.036,b:.036,kind:"round",level:.002});S.raise(link(.354,edge),{h:.036,b:.036,kind:"round",level:.002})});

ART.triple=(N,o)=>medal(N,o,"TRIPLE FIGURES","100 KG IN ONE SET",S=>{
 /* a competition plate, filling the window */
 S.raise(disc(0,0,.585),{h:.030,b:.018});S.sink(disc(0,0,.500),{h:.022,b:.014,en:1,sh:(X,Y)=>1-st(.16,.52,Math.hypot(X,Y))});
 S.raise(disc(0,0,.170),{h:.026,b:.014,level:.004});S.raise(x=>{x.lineWidth=.012;x.beginPath();x.arc(0,0,.128,0,TAU);x.stroke()},{h:.006,b:.006,kind:"round",level:.028});S.sink(disc(0,0,.062),{h:.040,b:.010,g:.2});
 S.raise(x=>{words(x,"100",-.315,.200,{sp:.04});words(x,"KG",.310,.150,{sp:.08})},{h:.024,b:.010,level:.006});
 S.raise(x=>{for(const s of [-1,1]){at(s*.335,0,0,1,x=>{x.beginPath();x.roundRect(-.090,-.026,.18,.052,.026);x.fill()})(x)}},{h:.020,b:.014,kind:"round",level:.006})});

ART.whale=(N,o)=>medal(N,o,"THE WHALE","100 TONNES LIFTED",S=>{
 const body=x=>{x.beginPath();x.moveTo(-.575,.035);x.bezierCurveTo(-.580,-.060,-.440,-.165,-.220,-.180);x.bezierCurveTo(.010,-.195,.170,-.120,.320,-.105);x.bezierCurveTo(.395,-.098,.435,-.150,.452,-.215);x.bezierCurveTo(.405,-.275,.335,-.315,.262,-.318);x.bezierCurveTo(.355,-.372,.455,-.345,.497,-.268);x.bezierCurveTo(.530,-.345,.590,-.372,.650,-.330);x.bezierCurveTo(.610,-.300,.562,-.260,.540,-.195);x.bezierCurveTo(.500,-.060,.390,.040,.220,.095);x.bezierCurveTo(.050,.150,-.180,.182,-.340,.158);x.bezierCurveTo(-.480,.136,-.565,.100,-.575,.035);x.closePath()};
 const wave=(y,a,k,p,w)=>inside(RI-.004,x=>{x.lineWidth=w;x.beginPath();for(let q=-.7;q<=.7;q+=.01){const Y=y+a*Math.sin(q*k+p);q<=-.7?x.moveTo(q,Y):x.lineTo(q,Y)}x.stroke()});
 S.raise(wave(.300,.022,13,0,.026),{h:.012,b:.013,kind:"round",level:-.012});S.raise(wave(.390,.020,14,1.6,.022),{h:.011,b:.011,kind:"round",level:-.012});S.raise(wave(.475,.018,15,3.2,.018),{h:.010,b:.009,kind:"round",level:-.012});
 S.raise(all(x=>{x.lineWidth=.020;for(const [a,b] of [[-.09,-.10],[0,-.13],[.09,-.10]]){x.beginPath();x.moveTo(-.260,-.205);x.quadraticCurveTo(-.260+a*.4,-.345,-.260+a*1.25,-.345+Math.abs(a)*.62);x.stroke()}}),{h:.016,b:.010,kind:"round",level:-.012});
 const d=S.raise(x=>{body(x);x.fill()},{h:.036,b:.105,kind:"round",level:-.008});
 /* the long grooves under the jaw */
 S.sink(x=>{x.save();body(x);x.clip();x.lineWidth=.0085;for(let i=0;i<7;i++){x.beginPath();x.moveTo(-.575,.056+i*.015);x.bezierCurveTo(-.430,.078+i*.0165,-.250,.084+i*.0155,.060-i*.022,.058+i*.0150);x.stroke()}x.restore()},{h:.010,b:.004,g:0,ink:.7});
 S.sink(line(.010,[[-.572,.036],[-.500,.030],[-.420,.024],[-.350,.030],[-.310,.046]]),{h:.012,b:.004,g:0,ink:.8});
 S.raise(disc(-.300,.004,.017),{h:.010,b:.008,kind:"round",level:.024});S.sink(disc(-.300,.004,.008),{h:.010,b:.004,g:0,ink:1});
 S.raise(x=>{x.beginPath();x.moveTo(-.170,.070);x.bezierCurveTo(-.120,.170,-.020,.250,.075,.262);x.bezierCurveTo(.060,.170,-.010,.080,-.075,.040);x.closePath();x.fill()},{h:.014,b:.030,kind:"round",level:.020})},{sh:glow(-.1,-.35,.05,1.0)});

ART.heights=(N,o)=>medal(N,o,"NEW HEIGHTS","10 BESTS BEATEN",S=>{
 S.raise(rays(19,.03,-.30,.12,1.3,.006,.060,0),{h:.012,b:.016,kind:"roof",level:-.012});
 /* solid peaks first, then every side cut flat and tipped its own way */
 const W=RI-.004,peak=(px,py,l,r,lv,cuts)=>{const y=.66;S.facet(inside(W,poly([[px,py],[px-l,y],[px+r,y]])),()=>lv,{b:.007,g:0});for(const [f,gx,gy,g] of cuts)S.facet(inside(W,poly(f.map(([a,b])=>[px+a,py+b]))),(X,Y)=>lv+.012+(X-px)*gx+(Y-py)*gy,{b:.0035,g})};
 const cut=(l,r,k)=>{const y=.96;return [[[[0,0],[-l*.46,.46*y],[-.02*k,.40*k],[.02*k,.18*k]],.070,.010,.0],[[[-l*.46,.46*y],[-l,y],[-.10*k,y],[-.02*k,.40*k]],.035,.012,.12],[[[0,0],[.02*k,.18*k],[-.02*k,.40*k],[.10*k,y],[r*.42,y],[r*.30,.30*y]],-.040,.004,.42],[[[0,0],[r*.30,.30*y],[r*.42,y],[r,y]],-.090,.004,.0]]};
 peak(-.345,-.070,.42,.44,-.008,cut(.42,.44,.8));peak(.385,-.010,.44,.42,-.008,cut(.44,.42,.8));peak(.030,-.300,.56,.58,.002,cut(.56,.58,1.05));
 /* snow: the brightest metal on it */
 const snow=(px,py,z,lv)=>{const n=[[0,0],[-.185,.245],[-.130,.205],[-.095,.275],[-.045,.200],[.005,.290],[.050,.205],[.095,.270],[.130,.205],[.195,.245]].map(([a,b])=>[px+a*z,py+b*z]);S.raise(poly(n),{h:.012,b:.010*z,level:lv+.010})};
 snow(-.345,-.070,.62,-.004);snow(.385,-.010,.62,-.004);snow(.030,-.300,1,.006);
 S.raise(line(.014,[[.030,-.300],[.030,-.500]]),{h:.030,b:.007,kind:"round",level:.004});S.raise(poly([[.037,-.500],[.190,-.452],[.037,-.402]]),{h:.030,b:.009,level:.004})},{sh:glow(.03,-.30,.05,.95)});

ART.hundred=(N,o)=>medal(N,o,"THE HUNDRED","100 WORKOUTS DONE",S=>{
 S.raise(rays(19,0,-.05,.16,.72,.004,.040,0,-PI,0),{h:.010,b:.012,kind:"roof",level:-.012});
 /* the noughts are plates */
 plate(S,.350,-.085,.225,{lv:-.004,h:.032});plate(S,-.020,-.085,.225,{lv:.004,h:.034});
 S.raise(poly([[-.420,-.310],[-.318,-.310],[-.318,.140],[-.420,.140],[-.420,-.203],[-.500,-.167],[-.500,-.261]]),{h:.040,b:.013,level:-.002});
 /* a laurel underneath, growing both ways from the middle */
 S.raise(x=>{x.lineWidth=.012;for(const s of [-1,1]){x.beginPath();for(let i=0;i<=20;i++){const a=PI/2-s*(.06+i/20*1.02);x[i?"lineTo":"moveTo"](.480*Math.cos(a),.480*Math.sin(a))}x.stroke()}},{h:.014,b:.006,kind:"round",level:-.010});
 S.raise(x=>{for(const s of [-1,1])for(let i=0;i<6;i++)for(const q of [-1,1]){const a=PI/2-s*(.16+i*.165),t=a-s*PI/2+q*.62*(s>0?1:-1);at(.480*Math.cos(a),.480*Math.sin(a),t,1-i*.05,x=>{x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(.050,-.042,.118,0);x.quadraticCurveTo(.050,.042,0,0);x.fill()})(x)}},{h:.024,b:.024,kind:"roof",level:-.010})});

ART.million=(N,o)=>medal(N,o,"MILLIONAIRE","1,000,000 KG LIFTED",S=>{
 S.raise(rays(24,0,-.05,.30,1.0,.004,.050,.5),{h:.012,b:.014,kind:"roof",level:-.012});
 /* a cut stone: nine flat faces, each tipped its own way */
 const T=-.300,G=-.110,B=.440,F=[[[-.260,T],[-.460,G],[-.225,G]],[[-.260,T],[-.225,G],[0,T]],[[0,T],[-.225,G],[.225,G]],[[0,T],[.225,G],[.260,T]],[[.260,T],[.225,G],[.460,G]],[[-.460,G],[-.225,G],[0,B]],[[-.225,G],[.225,G],[0,B]],[[.225,G],[.460,G],[0,B]]],K=[[-.10,.10],[-.02,-.10],[0,.09],[.06,-.10],[.12,.06],[-.10,-.02],[.0,-.055],[.11,-.03]];
 S.raise(poly([[-.262,T-.016],[.262,T-.016],[.484,G],[0,B+.026],[-.484,G]]),{h:.018,b:.008,level:-.006});
 F.forEach((f,i)=>{const cx=(f[0][0]+f[1][0]+f[2][0])/3,cy=(f[0][1]+f[1][1]+f[2][1])/3,m=f.map(([a,b])=>[a+(cx-a)*.035,b+(cy-b)*.035]);S.facet(poly(m),(X,Y)=>.022-(X-cx)*K[i][0]-(Y-cy)*K[i][1],{b:.005,g:i%3?1:.7,en:i%2?0:1,sh:(X,Y)=>[.75,0,1,0,.55,0,.90,0][i]-.40*st(-.1,.5,Y)})});
 for(const [a,b,r] of [[-.440,-.330,.075],[.455,-.300,.060],[.400,.250,.070],[-.390,.270,.050]])S.raise(star4(a,b,r),{h:.026,b:.020,kind:"roof",level:-.012})},{sh:glow(0,-.05,.05,.72)});

ART.both=(N,o)=>medal(N,o,"BOTH PLATES","100 KG BENCH",S=>{
 /* light breaks out between two plates */
 S.raise(rays(26,0,0,.05,.66,.003,.048,.5),{h:.013,b:.016,kind:"roof",level:-.012});
 plate(S,-.300,0,.300,{lv:-.004,h:.026,hole:.14});plate(S,.300,0,.300,{lv:-.004,h:.026,hole:.14});
 const z=.90/532,m=x=>{x.save();x.translate(-245*z,-.455);x.scale(z,z);x.fill(new Path2D(BPMARK),"evenodd");x.restore()};
 S.sink(x=>{x.lineWidth=.085;x.save();x.translate(-245*z,-.455);x.scale(z,z);x.lineWidth=.075/z;x.stroke(new Path2D(BPMARK));x.fill(new Path2D(BPMARK));x.restore()},{h:.012,b:.010,en:1,sh:()=>.55});
 S.raise(m,{h:.038,b:.017,level:.002})},{sh:glow(0,0,.02,.62)});

ART.mark=(N,o)=>medal(N,o,"OFF THE MARK","FIRST CARDIO DONE",S=>{
 const hy=-.030,W=RI-.004,sky=inside(W,x=>x.fillRect(-1,-1,2,1+hy)),land=inside(W,x=>x.fillRect(-1,hy,2,2));
 S.raise(rays(23,.120,hy,.16,1.2,.005,.046,0,-PI,0),{h:.012,b:.015,kind:"roof",level:-.012});
 S.raise(x=>{x.save();x.beginPath();x.rect(-1,-1,2,1+hy);x.clip();disc(.120,hy,.165)(x);x.restore()},{h:.024,b:.030,kind:"round",level:-.010});
 S.facet(land,(X,Y)=>-.004,{b:.008,g:0});
 S.raise(inside(W,x=>{x.beginPath();x.moveTo(-.7,.02);x.quadraticCurveTo(-.45,-.170,-.170,hy);x.lineTo(-.7,hy);x.fill();x.beginPath();x.moveTo(.7,-.02);x.quadraticCurveTo(.52,-.130,.330,hy);x.lineTo(.7,hy);x.fill()}),{h:.016,b:.040,kind:"round",level:-.008});
 /* the road */
 const L=[],R=[],mid=[];for(let i=0;i<=40;i++){const t=i/40,y=hy+t*t*.72,w=.010+t*t*.250,c=.120-.20*Math.sin(t*PI*.95)*(1-t*.2)+(-.02-.12)*t;L.push([c-w,y]);R.push([c+w,y]);mid.push([c,y,w])}
 S.raise(inside(W,poly([...L,...R.reverse()])),{h:.018,b:.014,level:-.002});
 S.sink(inside(W,x=>{for(let i=8;i<40;i+=5){const a=mid[i],b=mid[Math.min(40,i+2)];P(x,[[a[0]-a[2]*.07,a[1]],[a[0]+a[2]*.07,a[1]],[b[0]+b[2]*.07,b[1]],[b[0]-b[2]*.07,b[1]]]);x.fill()}}),{h:.010,b:.005,en:1,sh:()=>.9});
 S.sink(inside(W,x=>{x.lineWidth=.007;for(const s of [-1,1])for(let i=1;i<6;i++){x.beginPath();x.moveTo(.120+s*i*.05,hy);x.lineTo(.120+s*i*.42,hy+.75);x.stroke()}x.globalCompositeOperation="destination-out";P(x,[...L,...R]);x.fill()}),{h:.005,b:.003,g:0,ink:.5})},{sh:glow(.12,-.03,.05,.80)});

ART.five=(N,o)=>medal(N,o,"FIVE K","5 KM IN ONE GO",S=>{
 S.raise(rays(36,0,.02,.10,.72,.004,.030),{h:.010,b:.013,kind:"roof",level:-.012});
 /* a running track from the stand: near lanes wide, far lanes narrow */
 const oval=k=>x=>{const L=.255,r=.300*k;x.beginPath();for(let i=0;i<=200;i++){const s=i/200*(4*L+TAU*r);let q=s,a,b;if(q<2*L)[a,b]=[-L+q,r];else if((q-=2*L)<PI*r)[a,b]=[L+r*Math.sin(q/r),r*Math.cos(q/r)];else if((q-=PI*r)<2*L)[a,b]=[L-q,-r];else{q-=2*L;[a,b]=[-L-r*Math.sin(q/r),-r*Math.cos(q/r)]}const z=1/(1-.42*b);const X=a*z*.94,Y=b*z*1.06-.012;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.closePath()};
 S.raise(x=>{oval(1.13)(x);x.fill()},{h:.022,b:.012,level:-.010});S.sink(x=>{oval(1.06)(x);x.fill()},{h:.010,b:.006,en:1,sh:(X,Y)=>.35+.55*st(-.4,.45,Y)});
 for(const k of [.975,.89,.805])S.raise(x=>{x.lineWidth=.011;oval(k)(x);x.stroke()},{h:.010,b:.0055,kind:"round",level:.002});
 S.facet(x=>{oval(.715)(x);x.fill()},()=>.004,{b:.008,g:0});S.raise(x=>{x.lineWidth=.014;oval(.715)(x);x.stroke()},{h:.010,b:.007,kind:"round",level:.004});
 S.raise(x=>words(x,"5K",.012,.285,{sp:.01}),{h:.032,b:.0135,level:.006})},{sh:glow(0,0,.2,.9)});

ART.haul=(N,o)=>medal(N,o,"THE LONG HAUL","100 KM COVERED",S=>{
 S.raise(x=>{for(let i=0;i<72;i++)at(0,0,i/72*TAU,1,box(.560,-.004,i%6?.035:.060,.008,.003))(x)},{h:.012,b:.004,level:-.010});S.raise(x=>{x.lineWidth=.012;x.beginPath();x.arc(0,0,.545,0,TAU);x.stroke()},{h:.012,b:.006,kind:"round",level:-.012});
 /* a compass rose. Every point has a light side and a dark side */
 const point=(a,r,w,lv,h)=>{for(const s of [-1,1]){const u=[Math.cos(a),Math.sin(a)],v=[-u[1]*s,u[0]*s],b=r*.27;S.facet(poly([[0,0],[u[0]*r,u[1]*r],[u[0]*b+v[0]*w,u[1]*b+v[1]*w]]),(X,Y)=>lv+h-Math.max(0,X*v[0]+Y*v[1])*.22,{b:.004,g:s>0?1:.0})}};
 for(let i=0;i<8;i++)point(i*PI/4+PI/8,.300,.050,-.010,.016);for(let i=0;i<4;i++)point(i*PI/2+PI/4,.400,.085,-.004,.022);for(let i=0;i<4;i++)point(i*PI/2,.535,.100,.002,.032);
 S.raise(disc(0,0,.066),{h:.012,b:.012,level:.026});S.sink(disc(0,0,.038),{h:.010,b:.008,en:1,sh:()=>1})},{sh:glow(0,0,.05,.66)});

ART.house=(N,o)=>medal(N,o,"FULL HOUSE","EVERY DAY, DONE",S=>{
 S.raise(rays(30,0,.36,.2,1.3,.004,.052,.5),{h:.010,b:.013,kind:"roof",level:-.012});
 /* five cards, fanned. The pips are plates */
 const w=.330,h=.500;for(let i=0;i<5;i++){const a=(i-2)*.285,c=f=>x=>at(0,.640,a,1,x=>{x.translate(0,-.690);f(x)})(x),lv=-.008+i*.0062,pip={h:.007,b:.006,en:1,sh:()=>.42};
  S.sink(c(x=>{x.beginPath();x.roundRect(-w/2-.014,-h/2-.014,w+.028,h+.028,.040);x.fill()}),{h:.003,b:.010,g:0,ink:.8});S.raise(c(x=>{x.beginPath();x.roundRect(-w/2,-h/2,w,h,.030);x.fill()}),{h:.014,b:.008,level:lv,g:1});
  S.sink(c(x=>{x.lineWidth=.007;x.beginPath();x.roundRect(-w/2+.020,-h/2+.020,w-.040,h-.040,.016);x.stroke()}),{h:.004,b:.003,g:0,ink:.5});
  S.sink(c(x=>{x.lineWidth=.019;for(const s of [-1,1]){x.beginPath();x.arc(s*-(w/2-.062),s*-(h/2-.066),.021,0,TAU);x.stroke()}}),pip);
  if(i===4)S.sink(c(x=>{const z=.250/532;x.translate(-245*z,-.125);x.scale(z,z);x.fill(new Path2D(BPMARK),"evenodd")}),pip);else S.sink(c(x=>{x.lineWidth=.048;x.beginPath();x.arc(0,0,.068,0,TAU);x.stroke()}),pip)}},{sh:glow(0,.2,.1,1.0)});

ART.fuel=(N,o)=>medal(N,o,"FULLY FUELLED","7 DAYS ON TARGET",S=>{
 S.raise(rays(26,0,.02,.2,1.0,.004,.044),{h:.010,b:.013,kind:"roof",level:-.012});
 /* a shaker, full to the line */
 const T=-.175,B=.470,t=.205,b=.160,side=(k)=>[[-t*k,T],[t*k,T],[b*k,B-.02],[b*k-.03,B],[-b*k+.03,B],[-b*k,B-.02]];
 S.raise(poly(side(1)),{h:.030,b:.018,level:-.006});S.sink(poly([[-t+.034,T+.060],[t-.034,T+.060],[b-.026,B-.050],[-b+.026,B-.050]]),{h:.014,b:.009,en:1,sh:(X,Y)=>.35+.65*(1-st(-.05,.45,Y))});
 S.raise(x=>{x.lineWidth=.011;for(let i=0;i<4;i++){const y=.030+i*.100;x.beginPath();x.moveTo(.055,y);x.lineTo(.128-i*.008,y);x.stroke()}},{h:.008,b:.0055,kind:"round",level:.010});
 S.raise(x=>{const pts=[];for(let i=0;i<=30;i++)pts.push([-t+.040+i/30*(2*t-.080),-.040+.010*Math.sin(i*.75)]);line(.012,pts)(x)},{h:.008,b:.006,kind:"round",level:.010});
 S.raise(box(-.232,-.262,.464,.098,.020),{h:.036,b:.014,level:-.004});S.sink(x=>{x.lineWidth=.008;for(let i=-9;i<=9;i++){x.beginPath();x.moveTo(i*.023,-.246);x.lineTo(i*.023,-.180);x.stroke()}},{h:.006,b:.004,g:.2});
 S.raise(poly([[-.150,-.262],[-.110,-.345],[.110,-.345],[.150,-.262]]),{h:.030,b:.014,level:-.004});S.raise(box(.020,-.420,.120,.086,.018),{h:.030,b:.014,level:-.002});
 /* one light for each day */
 S.raise(x=>{for(let i=0;i<7;i++){const a=-PI/2+(i-3)*.40;star4(.530*Math.cos(a),.530*Math.sin(a)+.02,.058,.30)(x)}},{h:.022,b:.018,kind:"roof",level:-.012})},{sh:glow(0,.0,.1,.72)});

ART.night=(N,o)=>medal(N,o,"NIGHT SHIFT","5 LATE ONES",S=>{
 const W=RI-.004;
 S.raise(x=>{x.save();x.beginPath();x.rect(-1,-1,2,2);x.arc(-.045,-.245,.205,0,TAU,true);x.clip("evenodd");disc(-.135,-.205,.245)(x);x.restore()},{h:.034,b:.060,kind:"round",level:-.010});
 S.sink(x=>{disc(-.330,-.165,.020)(x);disc(-.300,-.060,.013)(x);disc(-.345,-.260,.012)(x)},{h:.006,b:.006,g:0});
 for(const [a,b,r] of [[.250,-.400,.085],[.420,-.160,.055],[.090,-.190,.040],[-.440,-.340,.036],[.080,-.500,.034],[.500,-.020,.030],[-.500,-.020,.034],[.270,-.080,.026]])S.raise(star4(a,b,r),{h:.024,b:.022,kind:"roof",level:-.012});
 /* a rack under the moon, loaded */
 S.facet(inside(W,x=>x.fillRect(-1,.425,2,1)),()=>-.002,{b:.008,g:0});S.raise(inside(W,line(.012,[[-1,.425],[1,.425]])),{h:.012,b:.006,kind:"round",level:-.004});
 S.raise(all(box(-.215,.050,.036,.385,.006),box(.179,.050,.036,.385,.006),box(-.245,.412,.096,.026,.006),box(.149,.412,.096,.026,.006)),{h:.026,b:.010,level:-.006});
 bar(S,.165,.262,.500,[[.046,.150],[.046,.150],[.034,.105]],{lv:.000});
 S.raise(all(box(-.236,.176,.078,.022,.006),box(.158,.176,.078,.022,.006)),{h:.034,b:.007,level:-.002})},{sh:(X,Y)=>.44-.44*st(.16,.66,Math.hypot(X+.12,Y+.21))});

ART.circle=(N,o)=>medal(N,o,"FULL CIRCLE","FIRST 360 SCAN",S=>{
 /* a camera's iris: nine blades, each lying on the next */
 const n=9,R=.560,q=.200;S.raise(disc(0,0,.605,.560),{h:.020,b:.010,level:-.006});S.raise(x=>{for(let i=0;i<36;i++)at(0,0,i/36*TAU,1,box(.572,-.004,i%3?.012:.022,.008,.002))(x)},{h:.004,b:.003,g:0,level:.014});
 for(let i=0;i<n;i++){const a=i/n*TAU,b=a+TAU/n,p0=[q*Math.cos(a),q*Math.sin(a)],p1=[q*Math.cos(b),q*Math.sin(b)],dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],nx=[-u[1],u[0]],reach=(p)=>{const k=p[0]*u[0]+p[1]*u[1],c=p[0]*p[0]+p[1]*p[1]-R*R;return -k+Math.sqrt(k*k-c)},e0=reach(p0),c=b+TAU/n,p2=[q*Math.cos(c),q*Math.sin(c)],d2x=p2[0]-p1[0],d2y=p2[1]-p1[1],l2=Math.hypot(d2x,d2y),u2=[d2x/l2,d2y/l2],k2=p1[0]*u2[0]+p1[1]*u2[1],e1=-k2+Math.sqrt(k2*k2-(q*q-R*R));
  const E0=[p0[0]+u[0]*e0,p0[1]+u[1]*e0],E1=[p1[0]+u2[0]*e1,p1[1]+u2[1]*e1],A0=Math.atan2(E0[1],E0[0]);let A1=Math.atan2(E1[1],E1[0]);while(A1<A0)A1+=TAU;
  S.facet(x=>{x.beginPath();x.moveTo(...p1);x.lineTo(...E0);x.arc(0,0,R,A0,A1);x.closePath();x.fill()},(X,Y)=>{const s=(X-p1[0])*-nx[0]+(Y-p1[1])*-nx[1];return .020-s*.050},{b:.0045,g:i%2?1:.55})}
 S.raise(x=>{const a=Array.from({length:n},(_,i)=>[q*.985*Math.cos(i/n*TAU),q*.985*Math.sin(i/n*TAU)]);line(.012,a,false)(x)},{h:.006,b:.006,kind:"round",level:.018});
 S.facet(poly(Array.from({length:n},(_,i)=>[q*.95*Math.cos(i/n*TAU),q*.95*Math.sin(i/n*TAU)])),()=>-.020,{b:.008,en:1,sh:glow(0,0,0,.26)});
 S.raise(x=>words(x,"360",0,.125,{sp:.02}),{h:.022,b:.0075,level:-.020})},{sh:glow(0,0,.05,.6)});

ART.proof=(N,o)=>medal(N,o,"THE PROOF","28 DAYS APART",S=>{
 S.raise(rays(30,0,0,.1,.7,.004,.036),{h:.010,b:.013,kind:"roof",level:-.012});
 /* an hourglass. The sand has run */
 const g=(s,k=0)=>x=>{x.beginPath();x.moveTo(-.235+k,-.375*s);x.bezierCurveTo(-.235+k,-.160*s,-.030+k*.4,-.110*s,-.022+k*.3,0);x.lineTo(.022-k*.3,0);x.bezierCurveTo(.030-k*.4,-.110*s,.235-k,-.160*s,.235-k,-.375*s);x.closePath()},both=(k,f)=>x=>{for(const s of [-1,1]){g(s,k)(x);f(x)}};
 S.raise(both(0,x=>x.fill()),{h:.020,b:.016,level:-.004});S.sink(both(.034,x=>x.fill()),{h:.016,b:.009,g:0});
 S.facet(x=>{x.save();g(-1,.046)(x);x.clip();x.beginPath();x.moveTo(-.3,.375);x.lineTo(-.3,.270);x.quadraticCurveTo(-.08,.245,0,.120);x.quadraticCurveTo(.08,.245,.3,.270);x.lineTo(.3,.375);x.fill();x.restore()},(X,Y)=>.006,{b:.012,en:1,sh:(X,Y)=>1-.4*st(.15,.37,Y)});
 S.facet(x=>{x.save();g(1,.046)(x);x.clip();x.beginPath();x.moveTo(-.3,-.205);x.quadraticCurveTo(0,-.165,.3,-.205);x.lineTo(.3,0);x.lineTo(-.3,0);x.fill();x.restore()},()=>.006,{b:.010,en:1,sh:()=>.85});S.raise(box(-.006,-.03,.012,.20,.005),{h:.012,b:.006,kind:"round",level:.002,en:0});
 for(const s of [-1,1]){S.raise(box(-.305,s>0?.372:-.438,.610,.066,.016),{h:.040,b:.014,level:-.004});S.raise(box(-.340,s>0?.434:-.470,.680,.036,.012),{h:.032,b:.011,level:-.004});S.raise(box(s*.268-.017,-.375,.034,.750,.012),{h:.030,b:.017,kind:"round",level:-.004});for(const y of [-.18,.18])S.raise(disc(s*.268,y,.028),{h:.012,b:.028,kind:"round",level:.018})}},{sh:glow(0,0,.05,.72)});

ART.notes=(N,o)=>medal(N,o,"FIELD NOTES","10 NOTES WRITTEN",S=>{
 /* ruled paper, and a nib big enough to mean it */
 S.raise(inside(RI-.004,x=>{x.lineWidth=.010;for(let i=-6;i<=6;i++){x.beginPath();x.moveTo(-.7,i*.098+.02);x.lineTo(.7,i*.098+.02);x.stroke()}}),{h:.007,b:.005,kind:"round",level:-.012});
 const A=.62,nib=f=>at(.045,-.045,A,1,f),shape=x=>{x.beginPath();x.moveTo(0,.500);x.bezierCurveTo(-.030,.400,-.165,.200,-.190,.040);x.bezierCurveTo(-.205,-.060,-.150,-.150,-.135,-.235);x.lineTo(-.135,-.420);x.lineTo(.135,-.420);x.lineTo(.135,-.235);x.bezierCurveTo(.150,-.150,.205,-.060,.190,.040);x.bezierCurveTo(.165,.200,.030,.400,0,.500);x.closePath()};
 S.raise(nib(x=>{shape(x);x.fill()}),{h:.034,b:.120,kind:"round",level:-.006});
 S.sink(nib(x=>{x.lineWidth=.011;x.save();x.scale(.74,.74);x.translate(0,.000);shape(x);x.restore();x.stroke()}),{h:.006,b:.004,g:0,ink:.6});
 S.sink(nib(x=>{x.lineWidth=.011;x.beginPath();x.moveTo(0,.480);x.lineTo(0,.030);x.stroke()}),{h:.014,b:.005,g:0,ink:1});S.sink(nib(disc(0,0,.036)),{h:.020,b:.008,g:0,ink:1});
 S.raise(nib(box(-.150,-.480,.300,.120,.018)),{h:.040,b:.020,level:-.004});S.sink(nib(x=>{x.lineWidth=.010;for(const y of [-.440,-.400]){x.beginPath();x.moveTo(-.15,y);x.lineTo(.15,y);x.stroke()}}),{h:.006,b:.004,g:.2});
 /* the line it has just written */
 const tip=[.045-Math.sin(A)*.500,-.045+Math.cos(A)*.500];S.raise(inside(RI-.004,x=>{x.lineWidth=.026;x.beginPath();x.moveTo(-.600,.395);x.bezierCurveTo(-.520,.330,-.470,.450,-.400,.385);x.bezierCurveTo(-.350,.335,-.330,.420,tip[0],tip[1]);x.stroke()}),{h:.016,b:.013,kind:"round",level:-.010})},{sh:glow(.05,-.05,.1,.85)});
}
