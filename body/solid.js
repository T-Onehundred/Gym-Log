/* The body as a solid. Every picture of a turn says how wide someone is from that side, on every line. Cross them all over each other and what is left
   is their shape at one height; a tape pulled round it bridges the hollows, as a real one does. Sums only, so tools/body.test.cjs can run them.
   Lengths here are in "body metres": the crown of the head is 1.805 up and the soles are at 0, whoever it is. Their real height turns that into centimetres. */
const SOLID=(()=>{
 const FW=380,FH=900,PPM=FH/1.9,FOOT=883.4,HEAD=28.4,TALL=(FOOT-HEAD)/PPM,ROWS=225;
 const NX=150,NZ=84,ST=.006,X0=-.447,Z0=-.249,SLABS=70,Y0=.045,Y1=1.795,DY=(Y1-Y0)/SLABS;
 
 /* where the body starts and ends on each line of a mask, to a fraction of a pixel */
 /* a stripe on someone's shorts can pass for the wall behind them: gaps under a centimetre and a half are not gaps, nor are such slivers bodies */
 const tidy=e=>{const o=[];for(let i=0;i<e.length;i+=2)if(o.length&&e[i]-o[o.length-1]<7)o[o.length-1]=e[i+1];else o.push(e[i],e[i+1]);const p=[];for(let i=0;i<o.length;i+=2)if(o[i+1]-o[i]>4)p.push(o[i],o[i+1]);return p};
 const read=(A,w,h)=>{const R=[];for(let y=0;y<h;y++){const e=[];let was=0;for(let x=0;x<=w;x++){const v=x<w?A[y*w+x]:0;if((was<128)!==(v<128))e.push(x-.5+(128-was)/(v-was));was=v}R.push(e)}return R};
 /* and the same lines once the person stands on the fixed mark: crown at HEAD, lowest sole at FOOT, x in the middle */
 const place=(R,y0,y1,x)=>{const k=(FOOT-HEAD)/(y1-y0);return Array.from({length:ROWS},(_,q)=>tidy((R[Math.round((q*4+2-HEAD)/k+y0-.5)]||[]).map(e=>(e-x)*k+FW/2)))};
 /* Where the phone stood. t and b are how far the crown and the lowest sole are above and below the middle of the picture, f is the lens in the
    same pixels, tip is how far it leaned (radians, up is more) and size is the height the person has been scaled to. Toes and heels reach towards
    the phone, so the lowest sole is seen lower than the floor under the middle of the body; without this everything reads 4% small. */
 function stood(t,b,f,tip=0){const T=Math.tan(Math.atan(t/f)+tip),B=Math.tan(Math.atan(b/f)-tip),D=(TALL+.04*T+.15*B)/(T+B),k=(FOOT-HEAD)/(b+t);return {t,b,f,tip,D,cy:B*(D-.15),lean:Math.tan(tip),fk:f*k,eye:HEAD+t*k}}
 /* a leaning phone sees every height as an upright one would, only from a little nearer or further: how far, and how big a metre is there */
 const from=(v,y)=>{const D=v.D+(y-v.cy)*v.lean;return {D,ppm:v.fk/Math.cos(v.tip)/D}};
 const rowAt=(v,y,z)=>Math.round((v.eye-v.fk*(y-v.cy-(v.D-z)*v.lean)/(v.D-z+(y-v.cy)*v.lean))/4-.5);
 /* solves A x = B for a table that is its own mirror image; m answers at once, left in B */
 function chol(A,n,B,m){for(let j=0;j<n;j++){let d=A[j*n+j];for(let k=0;k<j;k++)d-=A[j*n+k]**2;d=Math.sqrt(Math.max(d,1e-12));A[j*n+j]=d;for(let i=j+1;i<n;i++){let v=A[i*n+j];for(let k=0;k<j;k++)v-=A[i*n+k]*A[j*n+k];A[i*n+j]=v/d}}
  for(let r=0;r<m;r++){for(let i=0;i<n;i++){let v=B[i*m+r];for(let k=0;k<i;k++)v-=A[i*n+k]*B[k*m+r];B[i*m+r]=v/A[i*n+i]}for(let i=n-1;i>=0;i--){let v=B[i*m+r];for(let k=i+1;k<n;k++)v-=A[k*n+i]*B[k*m+r];B[i*m+r]=v/A[i*n+i]}}}
 /* Nobody turns at one steady speed or stays on one spot. But a body keeps its shape while it turns, so the outlines themselves say how far round
    each picture is and how far they had drifted: find the turn and the drift that let one shape, at every height, fit every picture best.
    Unknowns: the turn's unevenness (KW waves), the drift (KS waves), and the outermost shape at each height (H waves, solved exactly each time).
    Hands back v with better angles and slides, and miss, how far the outlines still are from any one shape, in metres. */
 async function settle(v,rest){const KW=10,KS=8,H=14,M=2*H+1,TAU=2*Math.PI,n=v.L.length,nw=2*KW,ns=2*KS+1,P=nw+ns,t=v.ang.map((_,i)=>i/n),x=new Float64Array(P),obs=[];
  for(let y=1.45;y>.15;y-=.03){const r=rowAt(v,y,0),{D,ppm}=from(v,y),o=[];for(let i=0;i<n;i++){const e=v.L[i][r];if(!e||e.length<2)continue;for(const [q,sd] of [[e[0],-1],[e[e.length-1],1]]){const u=(q-FW/2)/ppm,b=Math.atan2(u,D);o.push({i,sd,h:sd*u*Math.cos(b),b:b+(sd<0?Math.PI:0),c:Math.cos(b)})}}if(o.length>n)obs.push(o)}
  if(obs.length<20)return {...v,slide:v.ang.map(()=>0),miss:1};const all=obs.reduce((a,o)=>a+o.length,0);
  const wb=t.map(q=>{const a=[];for(let k=1;k<=KW;k++)a.push(Math.sin(TAU*k*q),Math.cos(TAU*k*q)-1);return a}),sb=t.map(q=>{const a=[1];for(let k=1;k<=KS;k++)a.push(Math.sin(TAU*k*q),Math.cos(TAU*k*q));return a}),dot=(a,o)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*x[o+i];return s};
  let cost=0,off=0,J2,Jr;
  const pass=async lin=>{const th=t.map((_,i)=>-(v.ang[i]*Math.PI/180+dot(wb[i],0))),sw=sb.map(b=>dot(b,nw));cost=off=0;if(lin){J2=new Float64Array(P*P);Jr=new Float64Array(P)}
   for(const o of obs){const m=o.length,A=new Float64Array(M*M),c=new Float64Array(M),F=new Float64Array(m*M),r=new Float64Array(m);
    for(let q=0;q<m;q++){const e=o[q],ph=th[e.i]+e.b;F[q*M]=1;for(let k=1;k<=H;k++){F[q*M+2*k-1]=Math.sin(k*ph);F[q*M+2*k]=Math.cos(k*ph)}r[q]=e.h-e.sd*sw[e.i]*e.c;for(let a=0;a<M;a++){const f=F[q*M+a];c[a]+=f*r[q];for(let b=0;b<=a;b++)A[a*M+b]+=f*F[q*M+b]}}
    for(let k=2;k<=H;k++){const w=m*6e-6*k**4;A[(2*k-1)*M+2*k-1]+=w;A[2*k*M+2*k]+=w}for(let a=0;a<M;a++)for(let b=0;b<a;b++)A[b*M+a]=A[a*M+b];
    const A2=A.slice();chol(A,M,c,1);for(let q=0;q<m;q++){let s=0;for(let a=0;a<M;a++)s+=F[q*M+a]*c[a];r[q]-=s;off+=r[q]**2}cost+=r.reduce((a,q)=>a+Math.min(q*q,.04*Math.abs(q)-.0004),0);
    if(!lin)continue;
    // how what is left over moves with the turn and the drift, once the shape has followed
    const J=new Float64Array(m*P),G=new Float64Array(M*P);for(let q=0;q<m;q++){const e=o[q];let hp=0;for(let k=1;k<=H;k++)hp+=k*(c[2*k-1]*F[q*M+2*k]-c[2*k]*F[q*M+2*k-1]);for(let a=0;a<nw;a++)J[q*P+a]=hp*wb[e.i][a];for(let a=0;a<ns;a++)J[q*P+nw+a]=-e.sd*e.c*sb[e.i][a];for(let a=0;a<M;a++){const f=F[q*M+a];for(let b=0;b<P;b++)G[a*P+b]+=f*J[q*P+b]}}
    chol(A2,M,G,P);for(let q=0;q<m;q++){const w=Math.abs(r[q])<.02?1:.02/Math.abs(r[q]);for(let b=0;b<P;b++){let s=0;for(let a=0;a<M;a++)s+=F[q*M+a]*G[a*P+b];J[q*P+b]-=s}for(let a=0;a<P;a++){const j=J[q*P+a]*w;Jr[a]-=j*r[q];for(let b=0;b<=a;b++)J2[a*P+b]+=j*J[q*P+b]}}
    if(rest)await rest()}
   for(let k=0;k<P;k++){const h=k<nw?1+(k>>1):Math.ceil((k-nw)/2),w=all*(k<nw?8e-8*h*h:h===1?5e-5:1e-5);cost+=w*x[k]**2;if(lin){J2[k*P+k]+=w;Jr[k]-=w*x[k]}}return {th,sw}};
  let mu=1e-3;for(let it=0;it<16;it++){await pass(true);const was=cost,A0=J2,b0=Jr,x0=x.slice();let ok=false;for(let q=0;q<6&&!ok;q++){const A=A0.slice(),b=b0.slice();for(let a=0;a<P;a++){A[a*P+a]=A[a*P+a]*(1+mu)+1e-9;for(let c=0;c<a;c++)A[c*P+a]=A[a*P+c]}chol(A,P,b,1);for(let a=0;a<P;a++)x[a]=x0[a]+b[a];await pass(false);if(cost<was){ok=true;mu*=.3}else{x.set(x0);mu*=6}}if(!ok||was-cost<was*1e-4)break}
  const {th,sw}=await pass(false),a0=th[0]+v.ang[0]*Math.PI/180;return {...v,ang:th.map(a=>-(a-a0)*180/Math.PI),slide:sw,miss:Math.sqrt(off/all)}}
 /* How far inside the body each spot is at one height. Every picture says how far inside its outline the spot is; the third smallest answer
    counts, because one or two bad pictures out of seventy shouldn't be able to put a hole through somebody.
    v: {ang, L, slide, ...stood()}: the angle of each picture, its lines, how far they had drifted, and where the phone was */
 const F=new Float32Array(NX*NZ),F1=new Float32Array(NX*NZ),F2=new Float32Array(NX*NZ);
 function field(v,y){F.fill(1);F1.fill(1);F2.fill(1);const {ang,L,slide}=v,{D,ppm}=from(v,y);
  for(let i=0;i<ang.length;i++){const a=-ang[i]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),lines=L[i],m0=slide[i];
   for(let k=0,o=0;k<NZ;k++){const Z=Z0+k*ST;for(let j=0;j<NX;j++,o++){if(F[o]<-.03)continue;const X=X0+j*ST,z=c*Z-s*X,p=D/(D-z),col=FW/2+((c*X+s*Z)*p+m0)*ppm,e=lines[rowAt(v,y,z)];let w=-1;
    if(e&&e.length){let n=0,m=1e9;for(let q=0;q<e.length;q++){const d=col-e[q];if(d>0)n++;const b=d<0?-d:d;if(b<m)m=b}w=(n&1?m:-m)/(p*ppm)}
    if(w<F2[o]){F[o]=F1[o];F1[o]=F2[o];F2[o]=w}else if(w<F1[o]){F[o]=F1[o];F1[o]=w}else if(w<F[o])F[o]=w}}}
  return F}
 /* closed outlines at the level lv, with the edge found between points */
 function trace(v,w,h,lv,step=1,least=14){
  const seg=new Map,key=(x,y)=>Math.round(x*64)*65536+Math.round(y*64),add=(ax,ay,bx,by)=>{const k=key(ax,ay);let l=seg.get(k);if(!l)seg.set(k,l=[]);l.push([ax,ay,bx,by])};
  for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){const q=(a,b)=>a<0||b<0||a>=w||b>=h?-1e3+lv:v[(b*w+a)*step+(step===4?3:0)]-lv,a=q(x,y),b=q(x+1,y),c=q(x+1,y+1),d=q(x,y+1),m=(a>0?8:0)|(b>0?4:0)|(c>0?2:0)|(d>0?1:0);if(!m||m===15)continue;
   const T=[x+a/(a-b),y],R=[x+1,y+b/(b-c)],B=[x+d/(d-c),y+1],L=[x,y+a/(a-d)],A=(p,r)=>add(p[0],p[1],r[0],r[1]);
   switch(m){case 1:A(L,B);break;case 2:A(B,R);break;case 3:A(L,R);break;case 4:A(R,T);break;case 5:A(L,T);A(R,B);break;case 6:A(B,T);break;case 7:A(L,T);break;case 8:A(T,L);break;case 9:A(T,B);break;case 10:A(T,R);A(B,L);break;case 11:A(T,R);break;case 12:A(R,L);break;case 13:A(R,B);break;case 14:A(B,L)}}
  const out=[];for(const [k,l] of seg)while(l.length){let s=l.pop();const p=[[s[0],s[1]]];let e=key(s[2],s[3]),n=0;while(e!==k&&n++<9000){const q=seg.get(e);if(!q||!q.length)break;s=q.pop();p.push([s[0],s[1]]);e=key(s[2],s[3])}if(p.length>=least)out.push(p)}return out}
 const smooth=(p,n=1)=>{for(let k=0;k<n;k++){const q=p,m=q.length;p=q.map((c,i)=>{const a=q[(i+m-1)%m],b=q[(i+1)%m];return [(a[0]+2*c[0]+b[0])/4,(a[1]+2*c[1]+b[1])/4]})}return p};
 const hull=p=>{const q=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=l=>{const s=[];for(const c of l){while(s.length>1&&x(s[s.length-2],s[s.length-1],c)<=0)s.pop();s.push(c)}s.pop();return s};return [...h(q),...h(q.reverse())]};
 const round=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=Math.hypot(a[0]-b[0],a[1]-b[1])}return s};
 const middle=p=>{let A=0,x=0,z=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=a[0]*b[1]-b[0]*a[1];A+=c;x+=(a[0]+b[0])*c;z+=(a[1]+b[1])*c}return {A:Math.abs(A/2),x:x/3/A,z:z/3/A}};
 const parts=(v,y)=>trace(v,NX,NZ,0,1,10).map(p=>smooth(p,1).map(q=>[X0+q[0]*ST,Z0+q[1]*ST])).map(p=>({p,...middle(p)})).filter(c=>c.A>.0009).map(c=>({...c,k:Math.abs(c.x)>.215&&y>.72?"arm":y<.80?"leg":y>1.47?"neck":"body",tape:round(hull(c.p))}));
 const yOf=k=>Y0+(k+.5)*DY,level=y=>Math.max(0,Math.min(SLABS-1,Math.floor((y-Y0)/DY)));
 /* where the edges of each part should be in picture i, and where they really are: the ones that no other part hides, within reach.
    each(part, side, seen, expected, depth of the spot it touches) */
 function edges(ps,v,y,i,near,each){const {D,ppm}=from(v,y),a=-v.ang[i]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),ex=ps.map(q=>{let lo=1e9,hi=-1e9,lz=0,hz=0;for(const [X,Z] of q.p){const d=c*Z-s*X,u=(c*X+s*Z)*D/(D-d);if(u<lo){lo=u;lz=d}if(u>hi){hi=u;hz=d}}return {lo,hi,lz,hz}});
  ps.forEach((q,j)=>{for(const sd of [-1,1]){const u=sd<0?ex[j].lo:ex[j].hi,z=sd<0?ex[j].lz:ex[j].hz;if(ex.some((e,g)=>g!==j&&u>e.lo-.006&&u<e.hi+.006))continue;const e=v.L[i][rowAt(v,y,z)];if(!e)continue;let b=null,bd=near;for(let g=0;g<e.length;g++){if((g&1?1:-1)!==sd)continue;const w=(e[g]-FW/2)/ppm-v.slide[i],d=Math.abs(w-u);if(d<bd){bd=d;b=w}}if(b!=null)each(j,sd,b,u,z)}})}
 /* Lines every picture up with the shape they made together, limbs and all, and says how far each one still had to turn or slide. */
 function align(out,v){const n=v.ang.length,ang=[...v.ang],slide=[...v.slide];let sum=0,num=0;
  for(let i=0;i<n;i++){const o=[];for(const s of out)if(s.y>.2&&s.y<1.46){const {D}=from(v,s.y);edges(s.parts,v,s.y,i,.05,(j,sd,b,u,z)=>{const p=D/(D-z),x=u/p;o.push([b-u,p*z-p*p*x*x/D])})}if(o.length<16)continue;
   let da=0,ds=0;for(let it=0;it<5;it++){let A=1e-3*o.length,B=0,C=.02*o.length,p=0,q=0;for(const [r,g] of o){const e=r-g*da-ds,w=Math.min(1,.008/(Math.abs(e)+1e-6));A+=w*g*g;B+=w*g;C+=w;p+=w*g*r;q+=w*r}const d=A*C-B*B;da=(C*p-B*q)/d;ds=(A*q-B*p)/d}
   for(const [r,g] of o){sum+=Math.min((r-g*da-ds)**2,1.44e-4);num++}ang[i]-=da*180/Math.PI;slide[i]+=ds}
  const a0=ang[0]-v.ang[0];return {...v,ang:ang.map(a=>a-a0),slide,miss:Math.sqrt(sum/num)}}
 /* Crossing outlines keeps the smallest answer at every spot, so it always comes out a little thin. Here each part of the body is laid back over the
    pictures, every edge of it that isn't hidden is found again, and the part is grown or shrunk until it fits them on average. */
 function fit(ps,v,y){const n=v.ang.length,{D}=from(v,y);for(let pass=0;pass<2;pass++){const obs=ps.map(()=>[]);
   for(let i=0;i<n;i++)edges(ps,v,y,i,.035,(j,sd,b,u)=>{const be=Math.atan2(b,D);obs[j].push([-v.ang[i]*Math.PI/180+be+(sd<0?Math.PI:0),sd*(b*Math.cos(be)-u*Math.cos(Math.atan2(u,D)))])});
   ps.forEach((q,j)=>{const o=obs[j];if(o.length<n/6)return;const K=q.k==="body"?4:2,M=2*K+1;let x=new Float64Array(M);
    for(let it=0;it<4;it++){const A=new Float64Array(M*M),b=new Float64Array(M),f=new Float64Array(M);f[0]=1;for(const [ph,d] of o){let r=d;for(let h=1;h<=K;h++){f[2*h-1]=Math.sin(h*ph);f[2*h]=Math.cos(h*ph)}for(let z=0;z<M;z++)r-=f[z]*x[z];const w=it?Math.min(1,.006/(Math.abs(r)+1e-6)):1;for(let z=0;z<M;z++){b[z]+=w*f[z]*d;for(let g=0;g<M;g++)A[z*M+g]+=w*f[z]*f[g]}}for(let h=1;h<=K;h++){const w=o.length*.02*h*h;A[(2*h-1)*M+2*h-1]+=w;A[2*h*M+2*h]+=w}chol(A,M,b,1);x=b}
    const N=q.p.length;let A2=0;for(let i=0;i<N;i++){const a=q.p[i],b=q.p[(i+1)%N];A2+=a[0]*b[1]-b[0]*a[1]}const sg=A2>0?1:-1;
    q.p=q.p.map((w,i)=>{const a=q.p[(i+N-3)%N],b=q.p[(i+3)%N],dx=(b[0]-a[0])*sg,dz=(b[1]-a[1])*sg,l=Math.hypot(dx,dz)||1,nx=dz/l,nz=-dx/l,ph=Math.atan2(nz,nx);let d=x[0];for(let h=1;h<=K;h++)d+=x[2*h-1]*Math.sin(h*ph)+x[2*h]*Math.cos(h*ph);return [w[0]+nx*d,w[1]+nz*d]});
    Object.assign(q,middle(q.p));q.tape=round(hull(q.p))})}return ps}
 /* From outlines to a body: the turn, then how the phone was leaning, then every picture lined up with the shape. Hands back v, ready for build().
    Seen from too high or too low, nearer and further parts of a body slide past each other the wrong way as it turns, so the lean that leaves the
    least over is the real one. Nobody has to give this page the phone's sensors. */
 async function solve(v,tell,rest){const go=async(v,n,step)=>{for(let q=0;q<n;q++){const some=[];for(let k=3;k<56;k+=step){const y=yOf(k);some.push({y,parts:fit(parts(field(v,y),y),v,y)});if(rest)await rest()}v=align(some,v)}return v};
  let w=await settle(v,rest);tell?.(.2);if(w.miss===1)return w;const lean=async d=>{const q=await go({...w,...stood(v.t,v.b,v.f,d*Math.PI/180)},3,4);return [d,q.miss**2,q]};
  // five degrees apart, on towards whichever side is still getting better, then the bottom of the curve through the best three
  const L=[];for(const d of [0,-5,5]){L.push(await lean(d));tell?.(.2+.12*L.length)}const best=()=>L.reduce((a,b)=>b[1]<a[1]?b:a);
  for(let d;(d=best()[0]>0?best()[0]+5:best()[0]-5,best()[0]&&d>=-15&&d<=20&&!L.some(q=>q[0]===d));)L.push(await lean(d));tell?.(.7);
  const m=best(),A=L.find(q=>q[0]===m[0]-5),B=L.find(q=>q[0]===m[0]+5),bend=A&&B?A[1]+B[1]-2*m[1]:0,d=bend>0?m[0]+2.5*(A[1]-B[1])/bend:m[0];
  w=await go({...m[2],...stood(v.t,v.b,v.f,d*Math.PI/180)},4,2);tell?.(1);return w}
 /* Arms and legs hide each other from some sides, which leaves corners no limb has. Keep the slow waves of the outline, and the tape as it was. */
 function mellow(q){const W=[0,0,0,0,0,0,0],N=48,r=[];let k=0;const P=q.p.map(p=>[Math.atan2(p[1]-q.z,p[0]-q.x),Math.hypot(p[0]-q.x,p[1]-q.z)]).sort((a,b)=>a[0]-b[0]),L=P.length;
  for(let i=0;i<N;i++){const a=-Math.PI+(i+.5)*2*Math.PI/N;while(k<L&&P[k][0]<a)k++;const A=P[(k+L-1)%L],B=P[k%L],u=(a-A[0]+4*Math.PI)%(2*Math.PI),w=(B[0]-A[0]+4*Math.PI)%(2*Math.PI)||1;r.push([a,A[1]+(B[1]-A[1])*u/w])}
  for(const [a,v] of r){W[0]+=v/N;for(let h=1;h<4;h++){W[2*h-1]+=2*v*Math.sin(h*a)/N;W[2*h]+=2*v*Math.cos(h*a)/N}}
  const p=r.map(([a])=>{let v=W[0];for(let h=1;h<4;h++)v+=W[2*h-1]*Math.sin(h*a)+W[2*h]*Math.cos(h*a);return [v*Math.cos(a),v*Math.sin(a)]}),f=round(hull(q.p))/round(hull(p));q.p=p.map(([x,z])=>[q.x+x*f,q.z+z*f]);return q}
 /* the whole body, a slab at a time. rest() is awaited now and then so a screen can breathe */
 async function build(v,rest){
  const out=[];
  for(let k=0;k<SLABS;k++){const y=yOf(k),f=field(v,y);out.push({y,parts:fit(parts(f,y),v,y),v:Float32Array.from(f)});if(rest)await rest()}
  // arms hang at an angle, so a level cut through one is longer than a tape round it. Straighten it by how far it leans.
  for(let k=0;k<SLABS;k++)for(const c of out[k].parts)if(c.k==="arm"){const near=j=>out[j]?.parts.find(q=>q.k==="arm"&&Math.sign(q.x)===Math.sign(c.x)),a=near(k-1)||c,b=near(k+1)||c,h=out[Math.min(SLABS-1,k+(b===c?0:1))].y-out[Math.max(0,k-(a===c?0:1))].y;if(!h)continue;const dx=(b.x-a.x)/h,dz=(b.z-a.z)/h,l=Math.hypot(dx,dz),cs=1/Math.hypot(1,l);if(l<.02)continue;const ux=dx/l,uz=dz/l;c.tape=round(hull(c.p.map(([x,z])=>{const t=((x-c.x)*ux+(z-c.z)*uz)*(cs-1);return [x+t*ux,z+t*uz]})))}
  for(const s of out)for(const c of s.parts)if(c.k==="arm"||c.k==="leg")mellow(c);
  return out}
 const tape=(s,k,kind)=>{const l=s[k].parts.filter(c=>c.k===kind);return l.length?l.reduce((a,c)=>a+c.tape,0)/l.length:null};
 /* The test figure, filmed four messy ways without changing at all, still read up to 2.6 cm apart at the chest, 1.9 at the waist, 1.3 at the arm
    and 0.6 at the legs. People are less tidy than a figure, so these ask for a little more. Anything less is not called a change. */
 const LEAST={Chest:4,"Upper arm":2,Arm:2,Forearm:2,Waist:2.5,Thigh:1.5,Calf:1},least=n=>LEAST[n]||3;
 /* where to put the tape, so that every scan is measured at the same height and nothing hides behind anything else */
 function spots(all){const span=(c,f)=>f(...c.p.map(q=>q[0])),down=(a,b,ok,or)=>{for(let k=level(a);k>level(b);k--)if(all.every(s=>ok(s[k])))return k;return level(or)},full=(kind,a,b)=>{let q=level((a+b)/2),m=0;for(let k=level(a);k<=level(b);k++)if(all.every(s=>tape(s,k,kind))){const t=tape(all[all.length-1],k,kind);if(t>m){m=t;q=k}}return q};
  let waist=level(1.12),w=1e9;for(let k=level(1.06);k<=level(1.2);k++){const t=tape(all[all.length-1],k,"body");if(t&&t<w){w=t;waist=k}}
  return [["Chest","body",down(1.36,1.12,s=>{const b=s.parts.find(c=>c.k==="body");return b&&s.parts.some(c=>c.k==="arm")&&s.parts.every(q=>q.k!=="arm"||(q.x>0?span(q,Math.min)-span(b,Math.max):span(b,Math.min)-span(q,Math.max))>.032)},1.22)],["Arm","arm",full("arm",1.15,1.225)],["Waist","body",waist],
   ["Thigh","leg",down(.76,.5,s=>{const l=s.parts.filter(c=>c.k==="leg").sort((a,b)=>a.x-b.x);return l.length===2&&span(l[1],Math.min)-span(l[0],Math.max)>.05},.6)],["Calf","leg",full("leg",.32,.44)]].filter(([,p,k])=>all.every(s=>tape(s,k,p)))}
 return {FW,FH,PPM,FOOT,HEAD,TALL,ROWS,read,place,NX,NZ,ST,X0,Z0,SLABS,Y0,Y1,DY,tidy,stood,from,settle,align,solve,field,trace,smooth,hull,round,parts,yOf,level,build,tape,least,spots};
})();
if(typeof module!=="undefined")module.exports=SOLID;
