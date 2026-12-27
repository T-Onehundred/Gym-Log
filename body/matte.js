/* Cuts a person out of a photo cleanly. The model in cut/ says roughly where the body is; its edges are several pixels out. Here the photo's
   own colours settle every pixel near an edge: is it closer to the body colours beside it, or to the room beside it? A film of someone turning
   in front of a propped phone also shows the room behind them bit by bit, and then each edge pixel can be checked against the empty room.
   Sums only, no screen, so tools/body.test.cjs can run them. */
const MATTE=(()=>{
 const S=4; // colours are averaged on a picture a quarter of the size
 function blur(s,w,h,r){const T=new Float32Array(s.length),q=2*r+1;
  for(let y=0;y<h;y++){const o=y*w;let m=s[o]*r;for(let x=0;x<=r;x++)m+=s[o+Math.min(w-1,x)];for(let x=0;x<w;x++){T[o+x]=m/q;m+=s[o+Math.min(w-1,x+r+1)]-s[o+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let m=T[x]*r;for(let y=0;y<=r;y++)m+=T[Math.min(h-1,y)*w+x];for(let y=0;y<h;y++){s[y*w+x]=m/q;m+=T[Math.min(h-1,y+r+1)*w+x]-T[Math.max(0,y-r)*w+x]}}return s}
 function reach(s,w,h,r,most){const T=new Uint8Array(s.length),o=new Uint8Array(s.length),f=most?Math.max:Math.min;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=s[y*w+x];for(let i=Math.max(0,x-r);i<=Math.min(w-1,x+r);i++)v=f(v,s[y*w+i]);T[y*w+x]=v}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=T[y*w+x];for(let i=Math.max(0,y-r);i<=Math.min(h-1,y+r);i++)v=f(v,T[i*w+x]);o[y*w+x]=v}return o}
 /* px: the picture, RGBA. m: the rough mask, 0 to 255, same size. room: {rgb,seen} for the empty room, or null. Gives back alpha, 0 to 255. */
 function refine(px,m,w,h,room){
  const qw=Math.ceil(w/S),qh=Math.ceil(h/S),n=qw*qh,Q=new Uint8Array(n),C=[0,1,2].map(()=>new Float32Array(n)),k=new Float32Array(n);
  const mq=new Float32Array(n),D=room?new Float32Array(n):null;let gain=[1,1,1];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,q=(y>>2)*qw+(x>>2);k[q]++;mq[q]+=m[i];for(let c=0;c<3;c++)C[c][q]+=px[i*4+c]}
  for(let q=0;q<n;q++){Q[q]=mq[q]/k[q];for(let c=0;c<3;c++)C[c][q]/=k[q]}
  if(room){ // the camera brightens and dims by itself, so match this picture's room to the empty one first
   const far=reach(Q,qw,qh,4,true);const a=[0,0,0],b=[0,0,0];for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4){const i=y*w+x,q=(y>>2)*qw+(x>>2);if(far[q]<10&&room.seen[i])for(let c=0;c<3;c++){a[c]+=px[i*4+c];b[c]+=room.rgb[i*3+c]}}gain=a.map((v,c)=>b[c]>1e4?Math.max(.6,Math.min(1.6,v/b[c])):1);
   const near=reach(Q,qw,qh,12,true),cnt=new Float32Array(n);for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=y*w+x,q=(y>>2)*qw+(x>>2);if(!room.seen[i])continue;cnt[q]++;D[q]+=Math.abs(px[i*4]-room.rgb[i*3]*gain[0])+Math.abs(px[i*4+1]-room.rgb[i*3+1]*gain[1])+Math.abs(px[i*4+2]-room.rgb[i*3+2]*gain[2])}
   // a forearm the model missed still doesn't look like the empty room
   for(let q=0;q<n;q++)if(cnt[q]&&D[q]/cnt[q]>66&&near[q]>150&&Q[q]<110)Q[q]=110}
  const inn=reach(Q,qw,qh,1,false),out=reach(Q,qw,qh,2,true);
  const part=(test)=>{const a=new Float32Array(n),R=[0,1,2].map(()=>new Float32Array(n));for(let q=0;q<n;q++)if(test(q)){a[q]=1;for(let c=0;c<3;c++)R[c][q]=C[c][q]}
   const tot=new Float32Array(n),O=[0,1,2].map(()=>new Float32Array(n));for(const [r,wt] of [[2,900],[5,30],[14,1]]){const b=blur(a.slice(),qw,qh,r);for(let q=0;q<n;q++)tot[q]+=b[q]*wt;for(let c=0;c<3;c++){const v=blur(R[c].slice(),qw,qh,r);for(let q=0;q<n;q++)O[c][q]+=v[q]*wt}}
   for(let q=0;q<n;q++)if(tot[q]>1e-4)for(let c=0;c<3;c++)O[c][q]/=tot[q];return {O,tot}};
  const F=part(q=>inn[q]>225),B=part(q=>out[q]<14),A=new Uint8Array(w*h);
  const at=(P,x,y)=>{const u=Math.max(0,Math.min(qw-1.001,(x+.5)/S-.5)),v=Math.max(0,Math.min(qh-1.001,(y+.5)/S-.5)),i=u|0,j=v|0,a=u-i,b=v-j,o=j*qw+i;return (P[o]*(1-a)+P[o+1]*a)*(1-b)+(P[o+qw]*(1-a)+P[o+qw+1]*a)*b};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,q=(y>>2)*qw+(x>>2);if(inn[q]>225){A[i]=255;continue}if(out[q]<14)continue;
   const p=m[i]/255,clean=room&&room.seen[i];let d=0,s=0;
   for(let c=0;c<3;c++){const f=at(F.O[c],x,y),b=clean?room.rgb[i*3+c]*gain[c]:at(B.O[c],x,y),e=f-b;d+=e*e;s+=(px[i*4+c]-b)*e}
   let a=d>1?s/d:p;if(clean){let g=0;for(let c=0;c<3;c++)g+=Math.abs(px[i*4+c]-room.rgb[i*3+c]*gain[c]);a=Math.max(a,Math.min(1,(g-26)/60))} // anything unlike the empty room is you
   a=a<0?0:a>1?1:a;const sure=d/(d+(clean?500:1600)),lean=(2*p-1)*(2*p-1)*(clean?.30:.55);a=sure*a+(1-sure)*p;a+=(p-a)*lean;a=(a-.18)/.64;A[i]=a<=0?0:a>=1?255:a*255}
  return feet(px,m,A,w,h)}
 /* The model is weakest at feet: toes seen from the side go missing, and the shadow under a shoe comes along. So below the shins the colours decide.
    What the feet are made of is learnt from the shins and the parts it is sure of; the floor and the wall are learnt from further to either side than a
    foot can reach. Then every spot goes to the nearer of the two, along with its neighbours. A darker floor is still floor. */
 function feet(px,m,A,w,h){const b=box(A,w,h);if(!b||b.y1-b.y0<h*.25)return A;const H=b.y1-b.y0,st=Math.max(1,Math.round(H/560)),Y0=Math.round(b.y1-H*.135),Y1=Math.min(h,Math.round(b.y1+H*.035)),reach_=H*.17;
  let l=w,r=0;for(let y=Y0;y<b.y1;y++)for(let x=0;x<w;x++)if(m[y*w+x]>200){if(x<l)l=x;if(x>r)r=x}if(r<=l)return A;const X0=Math.max(0,Math.round(l-reach_)),X1=Math.min(w,Math.round(r+reach_)),W=X1-X0,N=W*(Y1-Y0);if(Y1-Y0<12||W<12)return A;
  const fg=[],bg=[],take=(L,x,y)=>{const i=(y*w+x)*4;L.push([px[i],px[i+1],px[i+2]])},sure=(x,y,v)=>{for(const [a,c] of [[0,0],[-3,0],[3,0],[0,-3],[0,3]]){const X=x+a*st,Y=y+c*st;if(X<0||Y<0||X>=w||Y>=h)return false;const q=m[Y*w+X];if(v?q<242:q>6)return false}return true};
  for(let y=Y0;y<Y1;y+=2)for(let x=X0;x<X1;x+=2)if(sure(x,y,1))take(fg,x,y);
  // the sides, and if they were cut off by the picture, anything the model is sure isn't you
  const far=Math.round(H*.155),wide=Math.round(H*.32);for(let y=Y0;y<Y1;y+=2)for(let x=Math.max(0,l-wide);x<Math.min(w,r+wide);x+=2)if(x<l-far||x>r+far)take(bg,x,y);if(bg.length<250)for(let y=Y0;y<Y1;y+=2)for(let x=X0;x<X1;x+=2)if(sure(x,y,0))take(bg,x,y);
  if(fg.length<60||bg.length<120)return A;
  const groups=(L,k)=>{const C=[],s=Math.max(1,L.length/1500|0),S2=L.filter((_,i)=>i%s===0);C.push([...S2[S2.length>>1]]);while(C.length<k){let far_=0,at_=null;for(let t=0;t<S2.length;t+=3){const p=S2[t];let d=1e9;for(const c of C)d=Math.min(d,(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2);if(d>far_){far_=d;at_=p}}if(far_<90)break;C.push([...at_])}
   let G=[];for(let it=0;it<7;it++){G=C.map(()=>[0,0,0,0,0]);for(const p of S2){let b_=0,d=1e9;C.forEach((c,q)=>{const e=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(e<d){d=e;b_=q}});const g=G[b_];g[0]+=p[0];g[1]+=p[1];g[2]+=p[2];g[3]++;g[4]+=d}G.forEach((g,q)=>{if(g[3])C[q]=[g[0]/g[3],g[1]/g[3],g[2]/g[3]]})}
   return C.map((c,q)=>({c,n:G[q][3]/S2.length,v:Math.max(60,G[q][4]/Math.max(1,G[q][3])/3+30)})).filter(q=>q.n>.012)};
  const f=groups(fg,6),g=groups(bg,8),shade=[.8,.62,.46].flatMap(k=>g.map(q=>({c:q.c.map(v=>v*k),n:q.n*.25,v:q.v+20}))),near=(L,i)=>{let d=1e9;for(const q of L){const e=((px[i]-q.c[0])**2+(px[i+1]-q.c[1])**2+(px[i+2]-q.c[2])**2)/(2*q.v)+1.5*Math.log(q.v)-Math.log(q.n);if(e<d)d=e}return d};
  const D=new Float32Array(N),q=new Float32Array(N),low=b.y1-H*.075;for(let y=Y0,k=0;y<Y1;y++)for(let x=X0;x<X1;x++,k++){const i=(y*w+x)*4,p=m[y*w+x]/255;let u=near(g,i);if(y>low)u=Math.min(u,near(shade,i)+1.6);D[k]=Math.max(-7,Math.min(7,u-near(f,i)))+(p-.5)*3.2;q[k]=1/(1+Math.exp(-D[k]))}
  const link=(i,j)=>Math.exp(-((px[i]-px[j])**2+(px[i+1]-px[j+1])**2+(px[i+2]-px[j+2])**2)/900);
  for(let it=0;it<8;it++)for(let y=Y0,k=0;y<Y1;y++)for(let x=X0;x<X1;x++,k++){if((x+y+it)&1)continue;const i=(y*w+x)*4;let e=D[k];if(x>X0)e+=2.2*link(i,i-4)*(2*q[k-1]-1);if(x<X1-1)e+=2.2*link(i,i+4)*(2*q[k+1]-1);if(y>Y0)e+=2.2*link(i,i-w*4)*(2*q[k-W]-1);if(y<Y1-1)e+=2.2*link(i,i+w*4)*(2*q[k+W]-1);q[k]=1/(1+Math.exp(-e))}
  // only what hangs on to the legs is a foot
  const on=new Uint8Array(N),go=[];for(let x=0;x<W;x++)for(let y=0;y<4;y++)if(q[y*W+x]>.5&&A[(Y0+y)*w+X0+x]>127){const k=y*W+x;if(!on[k]){on[k]=1;go.push(k)}}while(go.length){const k=go.pop(),x=k%W;for(const j of [k-W,k+W,x?k-1:-1,x<W-1?k+1:-1])if(j>=0&&j<N&&!on[j]&&q[j]>.5){on[j]=1;go.push(j)}}
  // a shine on a shoe is not a hole in it
  const seen=new Uint8Array(N);for(let s0=0;s0<N;s0++){if(on[s0]||seen[s0])continue;const L=[s0];let open=false;seen[s0]=1;for(let z=0;z<L.length;z++){const k=L[z],x=k%W;if(!x||x===W-1||k<W||k>=N-W)open=true;for(const j of [k-W,k+W,x?k-1:-1,x<W-1?k+1:-1])if(j>=0&&j<N&&!on[j]&&!seen[j]){seen[j]=1;L.push(j)}}if(!open&&L.length<H*H*.0011)for(const k of L){on[k]=1;q[k]=1}}
  const at=(x,y)=>{const k=(y-Y0)*W+x-X0;return on[k]?q[k]:Math.min(q[k],.5)*(k%W&&on[k-1]||k%W<W-1&&on[k+1]||on[k-W]||on[k+W]?1:0)},hem=Math.max(4,H*.025);
  for(let y=Y0;y<Y1;y++){const t=Math.min(1,(y-Y0)/hem);for(let x=0;x<w;x++){const i=y*w+x,v=x<X0||x>=X1?0:255*(.6*at(x,y)+.1*((x>X0?at(x-1,y):0)+(x<X1-1?at(x+1,y):0)+(y>Y0?at(x,y-1):0)+(y<Y1-1?at(x,y+1):0)));A[i]=A[i]*(1-t)+v*t}}return A}
 /* the empty room, pieced together from every moment when a spot was in plain sight */
 function room(w,h){const sum=new Float32Array(w*h*3),cnt=new Uint16Array(w*h);return {
  add(px,m){const qw=Math.ceil(w/S),qh=Math.ceil(h/S),Q=new Uint8Array(qw*qh);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y>>2)*qw+(x>>2);if(m[y*w+x]>Q[q])Q[q]=m[y*w+x]}const far=reach(Q,qw,qh,5,true);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(far[(y>>2)*qw+(x>>2)]<12){const i=y*w+x;cnt[i]++;for(let c=0;c<3;c++)sum[i*3+c]+=px[i*4+c]}},
  done(least=3){const rgb=new Uint8ClampedArray(w*h*3),seen=new Uint8Array(w*h);for(let i=0;i<w*h;i++)if(cnt[i]>=least){seen[i]=1;for(let c=0;c<3;c++)rgb[i*3+c]=sum[i*3+c]/cnt[i]}return {rgb,seen}}}}
 /* top of the head, soles of the feet and the sides, ignoring stray specks */
 function box(A,w,h){const row=new Int32Array(h),col=new Int32Array(w);let all=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(A[y*w+x]>127){row[y]++;col[x]++;all++}if(all<w*h*.01)return null;
  const run=(v,n,least)=>{let a=0,b=-1,s=0,t=0,best=0;for(let i=0;i<=n;i++){if(i<n&&v[i]>=least){if(!t)s=i;t+=v[i]}else if(t){if(t>best){best=t;a=s;b=i}t=0}}return [a,b]};const [y0,y1]=run(row,h,Math.max(2,w*.006)),[x0,x1]=run(col,w,Math.max(2,h*.004));return {x0,x1,y0,y1,share:all/(w*h)}}
 return {refine,feet,room,box,reach,blur};
})();
if(typeof module!=="undefined")module.exports=MATTE;
