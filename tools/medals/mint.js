/* the mint, second try: a solid coin. Its face is a real mesh pushed up by the relief, its rim and edge are turned like a real one, and the
   perspective is done by the graphics chip, so nothing can bend however it is turned. */
const Mint=(()=>{
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),st=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
 /* ---------- sculpting: shapes become distances, distances become bevels ---------- */
 const INF=1e20;
 function edt1(f,o,s,n,v,z,q){for(let i=0;i<n;i++)q[i]=f[o+i*s];v[0]=0;z[0]=-INF;z[1]=INF;for(let i=1,k=0,x=0;i<n;i++){do{const r=v[k];x=(q[i]-q[r]+i*i-r*r)/(i-r)/2}while(x<=z[k]&&--k>-1);k++;v[k]=i;z[k]=x;z[k+1]=INF}for(let i=0,k=0;i<n;i++){while(z[k+1]<i)k++;const r=v[k];f[o+i*s]=q[r]+(i-r)*(i-r)}}
 function edt(f,n){const v=new Uint16Array(n),z=new Float64Array(n+1),q=new Float64Array(n);for(let x=0;x<n;x++)edt1(f,x,n,n,v,z,q);for(let y=0;y<n;y++)edt1(f,y*n,1,n,v,z,q)}
 function sculptor(N){
  const c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d",{willReadFrequently:true}),M=N*N,H=new Float32Array(M),gloss=new Float32Array(M),enam=new Float32Array(M),shade=new Float32Array(M);
  /* signed distance in coin radii, positive inside */
  const field=draw=>{x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,N,N);x.setTransform(N/2,0,0,N/2,N/2,N/2);x.fillStyle=x.strokeStyle="#fff";x.lineCap=x.lineJoin="round";draw(x);const d=x.getImageData(0,0,N,N).data,o=new Float64Array(M),n=new Float64Array(M);for(let i=0;i<M;i++){const a=d[i*4+3]/255;if(a===0){o[i]=INF;n[i]=0}else if(a===1){o[i]=0;n[i]=INF}else{const k=.5-a;o[i]=k>0?k*k:0;n[i]=k<0?k*k:0}}edt(o,N);edt(n,N);const r=new Float32Array(M);for(let i=0;i<M;i++)r[i]=(Math.sqrt(n[i])-Math.sqrt(o[i]))*2/N;return r};
  const blur=(a,r)=>{r=Math.max(1,Math.round(r));const t=new Float32Array(M),w=2*r+1;for(let k=0;k<2;k++){for(let y=0;y<N;y++){let s=0,o=y*N;for(let q=-r;q<=r;q++)s+=a[o+clamp(q,0,N-1)];for(let q=0;q<N;q++){t[o+q]=s/w;s+=a[o+Math.min(N-1,q+r+1)]-a[o+Math.max(0,q-r)]}}for(let q=0;q<N;q++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,N-1)*N+q];for(let y=0;y<N;y++){a[y*N+q]=s/w;s+=t[Math.min(N-1,y+r+1)*N+q]-t[Math.max(0,y-r)*N+q]}}}return a};
  return {N,H,gloss,enam,shade,field,
   /* raise a shape: h is how high, b how wide its bevel is. on: what it stands on (its own flat level, or whatever is there) */
   raise(draw,{h,b,kind="flat",level=0,g=1,cut=null,en=0,sh=null}={}){const d=field(draw);if(kind==="roof")blur(d,N/1024*1.6);for(let i=0;i<M;i++){let t=d[i]/b;if(cut&&cut[i]<0)continue;if(t<=0)continue;t=Math.min(1,t);const v=level+(kind==="round"?h*Math.sqrt(1-(1-t)*(1-t)):kind==="roof"?Math.min(h,d[i]*h/b):h*t*(1.30-.30*t));if(v>H[i]){H[i]=v;gloss[i]=g*st(0,.35,t);enam[i]=en&&t>=.95?1:0;shade[i]=enam[i]&&sh?sh(((i%N)+.5)/N*2-1,(Math.floor(i/N)+.5)/N*2-1):0}}return d},
   /* a facet: a flat face tipped any way you like, z(x,y) is its height */
   facet(draw,z,{b=.006,g=1,en=0,sh=null}={}){const d=field(draw);for(let i=0;i<M;i++){const t=clamp(d[i]/b,0,1);if(t<=0)continue;const X=((i%N)+.5)/N*2-1,Y=(Math.floor(i/N)+.5)/N*2-1;H[i]+=(z(X,Y)-H[i])*t;if(t>.5){gloss[i]=g;enam[i]=en;shade[i]=en&&sh?sh(X,Y):0}}return d},
   sink(draw,{h,b,g=0,en=0,sh=null,ink=0}={}){const d=field(draw);for(let i=0;i<M;i++){const t=clamp(d[i]/b,0,1);if(t<=0)continue;H[i]-=h*t;if(en&&t>=.92){enam[i]=1;if(sh)shade[i]=sh(((i%N)+.5)/N*2-1,(Math.floor(i/N)+.5)/N*2-1)}if(ink)shade[i]=Math.max(shade[i],ink*st(.35,.95,t));gloss[i]=gloss[i]*(1-t)+g*t}return d},
   /* average the big sculpture down to size n, then work out the slopes */
   down(n){const k=N/n,o={N:n};for(const [q,a] of Object.entries({H,gloss,enam,shade})){const r=new Float32Array(n*n);for(let y=0;y<N;y++){const Y=Math.floor(y/k)*n;for(let q=0;q<N;q++)r[Y+Math.floor(q/k)]+=a[y*N+q]}for(let i=0;i<r.length;i++)r[i]/=k*k;o[q]=r}return Mint.solve(o)},
   finish(){
    const z=N/1024;blur(H,1.1*z);const lo=blur(Float32Array.from(H),13*z),mid=blur(Float32Array.from(H),4.5*z),A=new Uint8Array(M*4),B=new Uint8Array(M*4);let top=0;for(const v of H)top=Math.max(top,Math.abs(v));const k=N/4;
    for(let y=0;y<N;y++)for(let q=0;q<N;q++){const i=y*N+q,dx=(H[y*N+Math.min(N-1,q+1)]-H[y*N+Math.max(0,q-1)])*k,dy=(H[Math.min(N-1,y+1)*N+q]-H[Math.max(0,y-1)*N+q])*k,l=Math.hypot(dx,dy,1);A[i*4]=127.5-dx/l*127.5;A[i*4+1]=127.5+dy/l*127.5;A[i*4+2]=127.5+127.5/l;A[i*4+3]=clamp(255*(1-clamp((lo[i]-H[i])*24,0,.60)-clamp((mid[i]-H[i])*30,0,.42)),30,255);
     B[i*4]=clamp(127.5+H[i]*127.5/.06,0,255);B[i*4+1]=enam[i]*255;B[i*4+2]=gloss[i]*255;B[i*4+3]=clamp(shade[i],0,1)*255}
    return {A,B,N}}}}
 /* ---------- lettering ---------- */
 const face=(x,s,f)=>{x.font=`${f} 100px "Barlow Condensed"`;x.textBaseline="alphabetic"};
 /* straight words, by cap height, centred */
 function words(x,s,cy,cap,{f="italic 800",sp=0,max=9}={}){face(x,s,f);x.save();const k=cap/70;let w=0;const W=[...s].map(c=>x.measureText(c).width+sp*100);w=W.reduce((a,b)=>a+b,0)-sp*100;const z=Math.min(k,max/w);x.translate(0,cy+cap/2*z/k);x.scale(z,z);x.textAlign="left";let q=-w/2;[...s].forEach((c,i)=>{x.fillText(c,q,0);q+=W[i]});x.restore()}
 /* words round the rim. top reads clockwise, bottom reads the right way up */
 function round(x,s,R,cap,{top=true,f="800",sp=.16}={}){face(x,s,f);const k=cap/70,W=[...s].map(c=>(x.measureText(c).width+sp*100)*k),tot=W.reduce((a,b)=>a+b,0)-sp*100*k;let a=-tot/2/R;x.textAlign="center";[...s].forEach((c,i)=>{const w=W[i]-sp*100*k,m=a+w/2/R;x.save();if(top){x.rotate(m);x.translate(0,-R+cap/2)}else{x.rotate(-m);x.translate(0,R+cap/2)}x.scale(k,k);x.fillText(c,0,0);x.restore();a+=W[i]/R});return tot/R}
 const blurN=(a,N,r)=>{r=Math.max(1,Math.round(r));const M=N*N,t=new Float32Array(M),w=2*r+1;for(let k=0;k<2;k++){for(let y=0;y<N;y++){let s=0,o=y*N;for(let q=-r;q<=r;q++)s+=a[o+clamp(q,0,N-1)];for(let q=0;q<N;q++){t[o+q]=s/w;s+=a[o+Math.min(N-1,q+r+1)]-a[o+Math.max(0,q-r)]}}for(let q=0;q<N;q++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,N-1)*N+q];for(let y=0;y<N;y++){a[y*N+q]=s/w;s+=t[Math.min(N-1,y+r+1)*N+q]-t[Math.max(0,y-r)*N+q]}}}return a};
 function solve({N,H,gloss,enam,shade}){const M=N*N,z=N/1024,lo=blurN(Float32Array.from(H),N,13*z),mid=blurN(Float32Array.from(H),N,4.5*z),A=new Uint8Array(M*4),B=new Uint8Array(M*4),k=N/4;for(let y=0;y<N;y++)for(let q=0;q<N;q++){const i=y*N+q,dx=(H[y*N+Math.min(N-1,q+1)]-H[y*N+Math.max(0,q-1)])*k,dy=(H[Math.min(N-1,y+1)*N+q]-H[Math.max(0,y-1)*N+q])*k,l=Math.hypot(dx,dy,1);A[i*4]=127.5-dx/l*127.5;A[i*4+1]=127.5+dy/l*127.5;A[i*4+2]=127.5+127.5/l;A[i*4+3]=clamp(255*(1-clamp((lo[i]-H[i])*24,0,.60)-clamp((mid[i]-H[i])*30,0,.42)),30,255);B[i*4]=clamp(127.5+H[i]*127.5/.06,0,255);B[i*4+1]=enam[i]*255;B[i*4+2]=gloss[i]*255;B[i*4+3]=clamp(shade[i],0,1)*255}return {A,B,N}}
 return {TAU,clamp,st,sculptor,words,round,solve};
})();
