// Draws one exercise picture. Reads a scene written by figure.py and writes raw RGBA.
// g++ -O3 -march=native -ffast-math -fopenmp -o render render.cpp   then   ./render scene.txt out.rgba
#include <cstdio>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <cstring>
#include <fstream>
#include <sstream>
#include <iostream>
using namespace std;
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline V mul(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V norm(V a){return a*(1/(len(a)+1e-9f));}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline float cl(float x,float a=0,float b=1){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
struct Clip{V n;float d;};
// type 0 round cone, 1 ellipsoid, 2 box, 3 cylinder
struct Prim{int type,group,mat;float k;V a,b;float r1,r2;V X,Y,Z,h;vector<Clip> clips;V c;float R;};
struct Tint{int mode;V c,X,Y,Z,h;float w,soft;};
struct Decal{int kind;V o,u,v,n;float s,hh;int col;};
struct Scene{vector<Prim>P;vector<Tint>T;vector<Decal>D;int groups=0;V eye,at;float fov;int W,H,ss;}S;
static inline V loc(const Prim&p,V q){V d=q-p.a;return{dot(d,p.X),dot(d,p.Y),dot(d,p.Z)};}
static inline float sdp(const Prim&p,V q){
 float d;
 if(p.type==0){V ba=p.b-p.a;float l2=dot(ba,ba),rr=p.r1-p.r2,a2=l2-rr*rr,il2=1/l2;V pa=q-p.a;float y=dot(pa,ba),z=y-l2;V t=pa*l2-ba*y;float x2=dot(t,t),y2=y*y*l2,z2=z*z*l2,k=(rr>0?1:rr<0?-1:0)*rr*rr*x2;
  if((z>0?1:-1)*a2*z2>k)d=sqrtf(x2+z2)*il2-p.r2;else if((y>0?1:-1)*a2*y2<k)d=sqrtf(x2+y2)*il2-p.r1;else d=(sqrtf(x2*a2*il2)+y*rr)*il2-p.r1;}
 else{V l=loc(p,q);
  if(p.type==1){V u={l.x/p.h.x,l.y/p.h.y,l.z/p.h.z},w={u.x/p.h.x,u.y/p.h.y,u.z/p.h.z};float k0=len(u),k1=len(w);d=k1<1e-6f?-min(p.h.x,min(p.h.y,p.h.z)):k0*(k0-1)/k1;}
  else if(p.type==2){V u={fabsf(l.x)-p.h.x+p.r1,fabsf(l.y)-p.h.y+p.r1,fabsf(l.z)-p.h.z+p.r1};V m={max(u.x,0.f),max(u.y,0.f),max(u.z,0.f)};d=len(m)+min(max(u.x,max(u.y,u.z)),0.f)-p.r1;}
  else{float x=sqrtf(l.x*l.x+l.y*l.y)-p.h.x+p.r1,z=fabsf(l.z)-p.h.z+p.r1;d=min(max(x,z),0.f)+sqrtf(max(x,0.f)*max(x,0.f)+max(z,0.f)*max(z,0.f))-p.r1;}}
 for(auto&c:p.clips)d=max(d,dot(c.n,q)-c.d);
 return d;}
// parts of one group melt together, groups only touch
struct Hit{float d,d2;int g;int mat;};
static Hit field(V q,const int*idx,int n){
 Hit h{1e9f,1e9f,-1,0};int cur=-1;float D=1e9f,bm=1e9f;int mat=0;
 auto close=[&](){if(cur<0)return;if(D<h.d){h.d2=h.d;h.d=D;h.g=cur;h.mat=mat;}else h.d2=min(h.d2,D);};
 for(int i=0;i<n;i++){const Prim&p=S.P[idx[i]];if(p.group!=cur){close();cur=p.group;D=1e9f;bm=1e9f;}
  if(len(q-p.c)-p.R>min(h.d,D)+.09f)continue;                 // too far away to matter
  float d=sdp(p,q);if(d<bm){bm=d;mat=p.mat;}
  if(D>1e8f)D=d;else if(p.k>0){float a=max(p.k-fabsf(D-d),0.f)/p.k;D=min(D,d)-a*a*a*p.k*(1/6.f);}else D=min(D,d);}
 close();return h;}
struct Tex{int w,h;vector<unsigned char>d;float at(float u,float v,int c=0)const{u=cl(u)*(w-1);v=cl(v)*(h-1);int x=min((int)u,w-2),y=min((int)v,h-2);float a=u-x,b=v-y;auto g=[&](int X,int Y){return d[(Y*w+X)]/255.f;};return (g(x,y)*(1-a)+g(x+1,y)*a)*(1-b)+(g(x,y+1)*(1-a)+g(x+1,y+1)*a)*b;}};
static Tex plate,logo,dumb;
static Tex load(const char*f){ifstream i(f,ios::binary);string m;int w,h,x;i>>m>>w>>h>>x;i.get();Tex t{w,h,vector<unsigned char>(w*h)};i.read((char*)t.d.data(),w*h);return t;}
static inline float lin(float c){return c<=.04045f?c/12.92f:powf((c+.055f)/1.055f,2.4f);}
static inline float gam(float c){return c<=.0031308f?c*12.92f:1.055f*powf(c,1/2.4f)-.055f;}
static V col(int r,int g,int b){return{lin(r/255.f),lin(g/255.f),lin(b/255.f)};}
int main(int c,char**v){
 string dir=v[1];dir=dir.substr(0,dir.find_last_of('/')+1);plate=load((dir+"plate.pgm").c_str());logo=load((dir+"logo.pgm").c_str());dumb=load((dir+"dumb.pgm").c_str());
 ifstream in(v[1]);string L;auto rv=[](istream&i){V a;i>>a.x>>a.y>>a.z;return a;};
 while(getline(in,L)){istringstream i(L);string t;i>>t;
  if(t=="cam"){S.eye=rv(i);S.at=rv(i);i>>S.fov>>S.W>>S.H>>S.ss;}
  else if(t=="prim"){Prim p{};i>>p.type>>p.group>>p.mat>>p.k;p.a=rv(i);
   if(p.type==0){p.b=rv(i);i>>p.r1>>p.r2;p.c=(p.a+p.b)*.5f;p.R=len(p.b-p.a)*.5f+max(p.r1,p.r2);}
   else{p.X=rv(i);p.Y=rv(i);p.Z=rv(i);p.h=rv(i);i>>p.r1;p.c=p.a;p.R=p.type==1?max(p.h.x,max(p.h.y,p.h.z)):p.type==2?len(p.h):sqrtf(p.h.x*p.h.x+p.h.z*p.h.z);}
   int n;i>>n;while(n--){Clip k;k.n=rv(i);i>>k.d;p.clips.push_back(k);}S.P.push_back(p);S.groups=max(S.groups,p.group+1);}
  else if(t=="tint"){Tint q;i>>q.mode>>q.w>>q.soft;q.c=rv(i);q.X=rv(i);q.Y=rv(i);q.Z=rv(i);q.h=rv(i);S.T.push_back(q);}
  else if(t=="decal"){Decal d;i>>d.kind>>d.col;d.o=rv(i);d.u=rv(i);d.v=rv(i);d.n=rv(i);i>>d.s>>d.hh;S.D.push_back(d);}}
 int W=S.W*S.ss,H=S.H*S.ss;V f=norm(S.at-S.eye),r=norm(cross(f,{0,1,0})),u=cross(r,f);float th=tanf(S.fov*.5f*M_PI/180);
 vector<V>C(W*H);vector<float>A(W*H);
 vector<int>all(S.P.size());for(size_t i=0;i<all.size();i++)all[i]=i;
 V key=norm(r*-.55f+u*.85f-f*.62f),rimd=norm(r*.8f+u*.15f+f*.75f),fill=norm(r*.7f+u*.1f-f*.6f);
 const V lime=col(193,248,50),skin=col(203,205,211),cloth=col(52,54,59),shoe=col(74,79,86),steel=col(116,125,134),pad=col(50,51,57),rubber=col(41,46,51),matt=col(92,92,100),white=col(240,242,244),limeS=col(206,228,140);
 const int B=16;
 #pragma omp parallel for schedule(dynamic,1) collapse(2)
 for(int by=0;by<H;by+=B)for(int bx=0;bx<W;bx+=B){
  auto ray=[&](float x,float y){float sx=(2*x/W-1)*th*W/H,sy=(1-2*y/H)*th;return norm(f+r*sx+u*sy);};
  V cd=ray(bx+B*.5f,by+B*.5f);float spread=len(ray(bx,by)-cd)*1.05f;
  int near_[512],nn=0;for(size_t i=0;i<S.P.size();i++){const Prim&p=S.P[i];V o=p.c-S.eye;float t=dot(o,cd);if(len(o-cd*t)<p.R+.05f+t*spread)near_[nn++]=i;}
  for(int y=by;y<min(by+B,H);y++)for(int x=bx;x<min(bx+B,W);x++){
   V d=ray(x+.5f,y+.5f),o=S.eye;float t=len(S.eye-S.at)-2.6f;Hit h;bool ok=false;t=max(t,.1f);
   if(nn)for(int s=0;s<190&&t<30;s++){h=field(o+d*t,near_,nn);if(h.d<.00025f*1.2f){ok=true;break;}t+=h.d*.86f;}
   if(!ok)continue;
   V p=o+d*t;const float e=.0009f;auto F=[&](V q){return field(q,near_,nn).d;};
   V n=norm(V{F(p+V{e,0,0})-F(p-V{e,0,0}),F(p+V{0,e,0})-F(p-V{0,e,0}),F(p+V{0,0,e})-F(p-V{0,0,e})});
   V base=skin;int m=h.mat;float spec=.10f,gloss=22;
   if(m==1)base=cloth,spec=.05f;else if(m==2)base=shoe,spec=.05f;else if(m==3)base=steel,spec=.35f,gloss=40;else if(m==4)base=pad,spec=.12f;else if(m==5)base=rubber,spec=.12f;else if(m==6)base=matt,spec=.04f;else if(m==8)base=lime;else if(m==9)base=white;
   if(m<=1){float w=0,w2=0;for(auto&q:S.T){V l=p-q.c;V k={dot(l,q.X)/q.h.x,dot(l,q.Y)/q.h.y,dot(l,q.Z)/q.h.z};float a=1-ss(1-q.soft,1+q.soft*.35f,len(k));if(q.mode==0)w=max(w,a*q.w);else w2=max(w2,a*q.w);}
    V main=m==1?col(142,182,44):lime*.93f,help=m==1?col(76,94,44):limeS;base=base*(1-w2)+help*w2;base=base*(1-w)+main*w;}
   for(auto&q:S.D){V l=p-q.o;float a=dot(l,q.u),b=dot(l,q.v),z=dot(l,q.n);
    if((q.kind==0||q.kind==4)&&m==5){float R=sqrtf(a*a+b*b);if(R<q.s&&fabsf(z)<q.hh&&fabsf(dot(n,q.n))>.8f){float sg=dot(n,q.n)>0?1:-1;float k=(q.kind==4?dumb:plate).at(.5f+sg*a/q.s*.5f,.5f-b/q.s*.5f);base=base*(1-k)+lime*k;}}
    else if(q.kind==1&&m==1&&dot(n,q.n)>.25f&&fabsf(a)<q.s&&fabsf(b)<q.s&&z>-q.hh){float k=logo.at(.5f+a/q.s*.5f,.5f-b/q.s*.5f);V cc=q.col?white:lime;base=base*(1-k)+cc*k;}
    else if(q.kind==2&&m==1&&dot(n,q.n)>.3f){float k=(1-ss(.0045f,.0062f,fabsf(a)))*ss(0,.004f,b)*(1-ss(q.s-.004f,q.s,b));V cc=q.col?white:lime;base=base*(1-k)+cc*k;}
    else if(q.kind==3&&m==2&&b<q.hh&&b>-.03f&&fabsf(a)<.085f&&fabsf(z)<.21f){base=dot(n,q.v)<-.75f?lime*.30f:lime*.8f;}}
   float ao=0,sc=1;for(int i=1;i<=5;i++){float hh=.006f+.020f*i*i*.28f;V q=p+n*hh;ao+=max(hh-field(q,all.data(),all.size()).d,0.f)*sc;sc*=.72f;}ao=cl(1-ao*4.6f);
   // a fine dark line where one part passes in front of or presses on another
   float seam=0;{Hit q=field(p+n*.0035f,near_,nn);if(q.d<.0024f)seam=cl((.0024f-q.d)/.0024f);}
   float sh=1;{float tt=.02f;V q0=p+n*.004f;for(int i=0;i<34&&tt<1.6f;i++){float q=field(q0+key*tt,all.data(),all.size()).d;sh=min(sh,10*q/tt);if(sh<.01f)break;tt+=cl(q,.012f,.12f);}sh=cl(sh);sh=sh*sh*(3-2*sh);}
   float kd=max(dot(n,key),0.f)*(.35f+.65f*sh),hemi=.5f+.5f*n.y,fd=max(dot(n,fill),0.f),fr=powf(1-max(-dot(n,d),0.f),3);
   V hv=norm(key-d);float sp=powf(max(dot(n,hv),0.f),gloss)*spec*sh;
   V lit=V{1.0f,1.0f,1.0f}*(kd*.98f)+V{.40f,.41f,.43f}*(hemi*ao*.92f+.08f)+V{.27f,.28f,.30f}*(fd*ao);
   V cc=mul(base,lit)+V{sp,sp,sp};
   float under=max(-n.y,0.f)*.5f+max(dot(n,rimd),0.f);cc=cc+lime*(fr*under*.42f*ao);
   cc=cc*(1-.55f*seam)*(.42f+.58f*ao);
   C[y*W+x]=cc;A[y*W+x]=1;}}
 FILE*o=fopen(v[2],"wb");vector<unsigned char>out(S.W*S.H*4);
 for(int y=0;y<S.H;y++)for(int x=0;x<S.W;x++){V s{0,0,0};float a=0;for(int j=0;j<S.ss;j++)for(int i=0;i<S.ss;i++){int q=(y*S.ss+j)*W+x*S.ss+i;V k=C[q];k={min(k.x,1.f),min(k.y,1.f),min(k.z,1.f)};s=s+k;a+=A[q];}
  unsigned char*q=&out[(y*S.W+x)*4];if(a>0){s=s*(1/a);q[0]=gam(s.x)*255+.5f;q[1]=gam(s.y)*255+.5f;q[2]=gam(s.z)*255+.5f;}q[3]=a/(S.ss*S.ss)*255+.5f;}
 fwrite(out.data(),1,out.size(),o);fclose(o);}
