const BPMARK="M69 0H330L365 40 335 103 303 123 328 150 98 312 130 257H0L98 41Z M176 58L161 93H246L261 58Z M139 149L122 189H205L222 149Z M130 312L352 160H455L491 202 446 308 390 349H262L106 532 180 312Z M307 229L286 279H371L392 229Z";
const ART={
 /* Day One: the sun coming up over a loaded bar, and the sun is a plate */
 dayone(N,out){const S=Mint.sculptor(N),{words,round,TAU,st}=Mint,hy=.115,up=x=>{x.beginPath();x.rect(-1,-1,2,1+hy);x.clip()};
  const ring=(r0,r1)=>x=>{x.save();up(x);x.beginPath();x.arc(0,hy,r1,0,TAU);if(r0)x.arc(0,hy,r0,0,TAU,true);x.fill();x.restore()};
  S.sink(x=>{x.save();x.beginPath();x.arc(0,0,.838,0,TAU);x.clip();up(x);x.fillRect(-1,-1,2,2);x.restore()},{h:.012,b:.010,en:1,sh:(X,Y)=>{const r=Math.hypot(X,Y-hy);return 1-st(.40,.98,r)}});
  /* a bright line round the enamel, as if the metal had been filed back to it */
  S.raise(x=>{x.save();x.lineWidth=.012;x.beginPath();x.arc(0,0,.846,0,TAU);x.stroke();x.restore()},{h:.006,b:.005,kind:"round"});
  /* long and short rays, cut like gem facets */
  const rays=(n,off,r0,r1,w0,w1)=>x=>{x.save();x.beginPath();x.arc(0,0,.842,0,TAU);x.clip();up(x);for(let i=0;i<n;i++){const a=Math.PI*(1+(i+off)/(n-1+2*off));x.save();x.translate(0,hy);x.rotate(a);x.beginPath();x.moveTo(r0,-w0/2);x.lineTo(r1,-w1/2);x.lineTo(r1+w1*.9,0);x.lineTo(r1,w1/2);x.lineTo(r0,w0/2);x.fill();x.restore()}x.restore()};
  S.raise(rays(11,0,.40,1.2,.028,.078),{h:.024,b:.034,kind:"roof",level:-.012});
  S.raise(rays(10,.5,.40,.62,.024,.030),{h:.020,b:.016,kind:"roof",level:-.012});
  /* the plate */
  S.raise(ring(0,.420),{h:.026,b:.011});S.sink(ring(0,.356),{h:.016,b:.010,g:0});S.raise(ring(.258,.276),{h:.007,b:.006,kind:"round",level:.010});S.raise(ring(0,.150),{h:.016,b:.009,level:.010});S.sink(ring(0,.070),{h:.030,b:.010,g:.2});
  /* the ground, the bar and the plates on it */
  const box=(x0,x1,h,r=.014)=>x=>{for(const s of [-1,1]){x.beginPath();x.roundRect(s>0?x0:-x1,hy-h,x1-x0,2*h,r);x.fill()}};
  S.raise(x=>{x.beginPath();x.roundRect(-.52,hy-.019,1.04,.038,.018);x.fill()},{h:.031,b:.019,kind:"round"});
  S.raise(box(.50,.800,.029,.012),{h:.035,b:.029,kind:"round"});
  S.raise(box(.474,.498,.058,.008),{h:.036,b:.008});
  for(const [a,b,h] of [[.506,.572,.262],[.580,.638,.262],[.646,.690,.176]])S.raise(box(a,b,h,.018),{h:.039,b:.012});
  S.raise(box(.698,.720,.052,.006),{h:.037,b:.008});
  /* words */
  S.raise(x=>words(x,"DAY ONE",.492,.215,{sp:.03,max:1.10}),{h:.024,b:.0105});
  S.raise(x=>round(x,"YOU SHOWED UP",.762,.064,{top:false,sp:.20}),{h:.014,b:.0054});
  return out?S.down(out):S.finish()},
 /* the back is brushed on a lathe and engraved with whose it is */
 back(N,f,out){const S=Mint.sculptor(N),{words,round,TAU}=Mint;S.gloss.fill(0);
  const line=r=>x=>{x.lineWidth=.007;x.beginPath();x.arc(0,0,r,0,TAU);x.stroke()};S.sink(line(.835),{h:.007,b:.0035,g:.2,ink:.8});S.sink(line(.665),{h:.007,b:.0035,g:.2,ink:.8});
  S.sink(x=>{round(x,"BOTHPLATES",.75,.082,{top:true,sp:.30});round(x,f.edge,.75,.062,{top:false,sp:.20});for(const s of [-1,1]){x.beginPath();x.arc(s*.75,0,.016,0,TAU);x.fill()}},{h:.011,b:.007,g:.15,ink:1});
  S.raise(x=>{x.save();const z=.30/532;x.translate(-245*z,-.545);x.scale(z,z);x.fill(new Path2D(BPMARK),"evenodd");x.restore()},{h:.016,b:.008});
  S.sink(x=>{words(x,f.name,-.075,.165,{max:1.05,sp:.02});words(x,f.when,.115,.092,{f:"800",sp:.06,max:1.1});words(x,f.a,.262,.066,{f:"700",sp:.08,max:1.02});words(x,f.b,.372,.066,{f:"700",sp:.08,max:.94})},{h:.012,b:.0075,g:.15,ink:1});
  return out?S.down(out):S.finish()}
};
