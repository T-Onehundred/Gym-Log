"""The first set of exercises, redrawn so they can move. Same idea as poses.py: one short function per exercise,
where j(a,b) is a at the start and b in the move, and j.arc swings a hand or foot round a joint."""
from poses import *
mir=lambda v:(-v[0],v[1],v[2])
two=lambda r,l:(tuple(r),tuple(l))                         # (right, left)
down=lambda c,x,d=.285,z=.02:V(x,c[1]-d,c[2]+z)            # an elbow held by the side
mid=lambda p,l,c:ribs(p,l,c)[0]
def db(s,h,axis=(1,0,0)):                                  # a dumbbell in each hand
    for x in(-1,1): dumbbell(s,(x*h[0],h[1],h[2]),(x*axis[0],axis[1],axis[2]) if x>0 else (-axis[0],axis[1],axis[2]))
def rod2(s,h,n,r=.014): bar(s,(-n,h[1],h[2]),(n,h[1],h[2]),r)
def ez(s,h): barbell(s,(0,h[1],h[2]),half=.38,r=.115,gap=.32)
STAND=dict(feet=(.11,.08,0)); SPLIT=dict(feet=((-.10,.08,-.20),(.11,.08,.20)))
HIP=(.215,.93,.03); SIT=(0,.56,0); SFEET=dict(feet=(.17,.08,.42),knees=(.35,1,.8),toes=14)
KNEEL=dict(feet=(.09,.085,-.42),knees=(0,-1,.6),toes=2,sole=165); BACK=(0,-.1,-1)
CURLS=(0,0,-1)
def right(m): return dict(m,only=-1)                       # just the right arm or leg working
def hold(p,l,c,e): s=ribs(p,l,c); q=s[0]+s[1]@V(math.copysign(.176,e[0]),0,0); return V(*e)-q      # keeps an elbow at e

# ---------------- curls
def curl(s,j,m,x,a=8,b=140,**k):
    c=mid(UP,0,0); e=down(c,x); h=j.arc(e,.325,a,b); body(s,UP,0,0,0,hands=tuple(h),elbows=tuple(hold(UP,0,0,e)),**k,**m); return h
@pose('barbell-curl',(-28,10))
def _(s,j,m): barbell(s,at(curl(s,j,m,.21),0))
@pose('ez-bar-curl',(-28,10))
def _(s,j,m): ez(s,curl(s,j,m,.14))
@pose('reverse-ez-curl',(-28,10))
def _(s,j,m): ez(s,curl(s,j,m,.18,b=128))
@pose('dumbbell-curl',(-28,10))
def _(s,j,m): db(s,curl(s,j,m,.225))
@pose('hammer-curl',(-28,10))
def _(s,j,m): w=math.radians(j(8,138)); g=V(0,math.sin(w),math.cos(w)); db(s,curl(s,j,m,.225,b=138,grip=g),g)
@pose('cross-body-curl',(-22,10))
def _(s,j,m):
    c=mid(UP,0,0); H=[]; G=[]
    for x,t in((-1,max(0,1-2*j.t)),(1,max(0,2*j.t-1))):
        w=math.radians(6+122*t); dx=.23*t; r=math.sqrt(.325**2-dx*dx); H.append(V(x*(.225-dx),c[1]-.285-math.cos(w)*r,c[2]+.02+math.sin(w)*r)); G.append(V(-x*.25*t,math.sin(w),math.cos(w)))
    body(s,UP,0,0,0,hands=two(*H),elbows=tuple(V(.049,-.285,.02)),grip=tuple(G),**m)
    for h,g in zip(H,G): dumbbell(s,h,g)
def low(s,h,n=.24): q=mast(s,0,.82,.14,top=1.45); rod2(s,h,n); cable(s,at(h,0),q)
@pose('cable-curl',(-42,10))
def _(s,j,m): low(s,curl(s,j,m,.19,a=22,b=138))
@pose('reverse-cable-curl',(-42,10))
def _(s,j,m): low(s,curl(s,j,m,.19,a=22,b=126))
@pose('rope-cable-curl',(-42,10))
def _(s,j,m): h=curl(s,j,m,.10,a=22,b=136); q=mast(s,0,.82,.14,top=1.45); cable(s,rope(s,h,q),q)
@pose('single-arm-cable-curl',(-42,10))
def _(s,j,m):
    c=mid(UP,0,0); h=j.arc(down(c,-.20),.325,22,140); body(s,UP,0,0,0,hands=two(h,(.24,.80,.02)),elbows=two((-.024,-.285,.02),CURLS),**right(m)); q=mast(s,-.12,.82,.14,top=1.45); grip(s,h); cable(s,h,q)
@pose('bayesian-curl',(-62,10))
def _(s,j,m):
    c=mid((0,.92,.10),6,6); e=down(c,-.20,.27,j(-.10,-.02)); h=j.arc(e,.325,j(-32,-32),118); body(s,(0,.92,.10),6,6,4,hands=two(h,(.24,.82,.12)),elbows=two(hold((0,.92,.10),6,6,e),CURLS),feet=((-.10,.08,-.12),(.11,.08,.34)),**right(m)); q=mast(s,-.2,-.95,.14,(0,1),1.6); grip(s,h); cable(s,h,q)
@pose('incline-db-curl',(-48,12))
def _(s,j,m):
    p=(0,.56,.08); l=-34; c=mid(p,l,l); e=V(.215,c[1]-.285,c[2]-.01); h=j.arc(e,.325,4,136); body(s,p,l,l,-22,hands=tuple(h),elbows=tuple(hold(p,l,l,e)),feet=(.18,.08,.50),knees=(.35,1,.8),toes=14,**m); couch(s,p,l); db(s,h)
def preach(s,j,m,x,a=54,b=160,one=0,**k):                  # upper arms resting on a sloping pad
    p=(0,.58,-.04); c=mid(p,12,16); e=c+V(x,-.205,.20); h=j.arc(e,.325,a,b); o=V(.20,.70,.30)
    body(s,p,12,16,14,hands=two(mir(h),o) if one else tuple(h),elbows=two((0,-1,.3),(.6,-.3,-1)) if one else (0,-1,.3),feet=(.20,.08,.40),knees=(.5,1,.8),toes=14,**k,**(right(m) if one else m))
    stool(s,-.02,.44); z=c[2]+.245; pad(s,V(0,c[1]-.235,c[2]+.085),(.19,.17,.030),pitch(-45)); post(s,(0,.05,.26),(0,c[1]-.25,c[2]+.06),.026); foot(s,0,.28,.20); s.box(s.group(),STEEL,V(0,.02,.12),(.026,.02,.18)); return e,h
@pose('ez-preacher-curl',(-40,12))
def _(s,j,m): ez(s,preach(s,j,m,.14)[1])
@pose('cable-preacher-curl',(-52,12))
def _(s,j,m): e,h=preach(s,j,m,.16); rod2(s,h,.22); cable(s,at(h,0),mast(s,0,1.10,.14,top=1.45))
def arms(s,e,h):                                           # a machine arm turning at the elbow
    for x in(-.30,.30): bar(s,(x,e[1],e[2]),(x,h[1],h[2]),.016); s.rod(s.group(),RUBBER,(x-.03,e[1],e[2]),(x+.03,e[1],e[2]),.036); post(s,(x,.04,e[2]-.02),(x,e[1]-.03,e[2]),.020)
    rod2(s,h,.30,.016); foot(s,0,e[2]-.02,.33)
@pose('machine-curl',(-40,12))
def _(s,j,m): e,h=preach(s,j,m,.17,60,150); arms(s,e,h)
@pose('machine-preacher-curl',(-48,14))
def _(s,j,m): e,h=preach(s,j,m,.13,52,158); arms(s,e,h)
@pose('single-arm-preacher',(-36,12))
def _(s,j,m): e,h=preach(s,j,m,.13,52,158,1); dumbbell(s,mir(h))
@pose('machine-triceps-extension',(-112,12))
def _(s,j,m): e,h=preach(s,j,m,.15,150,48); arms(s,e,h)
def prone(s,m,hands,elbows,l=46,**k):                      # chest down on a sloping bench
    p=(0,.72,-.14); body(s,p,l,l,l-14,hands=hands,elbows=elbows,feet=(.13,.16,-.70),knees=(.1,-.4,1),toes=6,sole=48,**k,**m); A=pitch(l); q=V(*p)+A@V(0,.31,.168); pad(s,q,(.125,.30,.034),A); e=q+A@V(0,.12,.05); post(s,(0,.05,.36),e,.024); post(s,(0,.05,-.34),q+A@V(0,-.22,.05),.024); foot(s,0,.36,.22); foot(s,0,-.34,.22); s.box(s.group(),STEEL,V(0,.02,.0),(.024,.018,.36)); return p
PR=lambda l=46:mid((0,.72,-.14),l,l)
@pose('spider-curl',(-62,12))
def _(s,j,m): c=PR(); h=j.arc(V(.16,c[1]-.285,c[2]+.03),.325,6,128); prone(s,m,tuple(h),CURLS); ez(s,h)

# ---------------- triceps
def push(s,j,m,x,one=0,a=122,b=10,lean=7,g=None):
    c=mid((0,.92,-.03),lean,lean); e=down(c,.19,.275,.03); h=j.arc(e,.325,a,b,x if isinstance(x,tuple) else (x,x)); q=mast(s,0 if not one else -.12,.86,1.88,arm=.34); body(s,(0,.92,-.03),lean,lean,5,hands=two(mir(h),(.24,.86,.0)) if one else tuple(h),elbows=two(mir(hold((0,.92,-.03),lean,lean,e)),CURLS if one else hold((0,.92,-.03),lean,lean,e)),grip=g,**STAND,**(right(m) if one else m)); return h,q
@pose('bar-pushdown',(-112,8))
def _(s,j,m): h,q=push(s,j,m,.17); rod2(s,h,.23); cable(s,at(h,0),q)
@pose('reverse-pushdown',(-112,8))
def _(s,j,m): h,q=push(s,j,m,.16,a=114); rod2(s,h,.23); cable(s,at(h,0),q)
@pose('v-bar-pushdown',(-112,8))
def _(s,j,m):
    h,q=push(s,j,m,.11); k=V(0,h[1],h[2])+unit(q-at(h,0))*.07
    for x in(-1,1): g=s.group(); s.cone(g,STEEL,k,(x*h[0],h[1],h[2]),.013,.013); s.cone(g,STEEL,(x*h[0],h[1],h[2]),(x*(h[0]+.06),h[1]-.03,h[2]),.013,.013)
    cable(s,k,q)
@pose('rope-pushdown',(-112,8))
def _(s,j,m): h,q=push(s,j,m,(.06,.17)); cable(s,rope(s,h,q),q)
@pose('single-arm-pushdown',(-112,8))
def _(s,j,m): h,q=push(s,j,m,.19,1); grip(s,mir(h)); cable(s,mir(h),q)
def behind(j,c,x,a,b,r=.325,ex=.15): e=c+V(ex,.255,.09); return e,j.arc(e,r,a,b,x if isinstance(x,tuple) else (x,x))
FWD=(.1,.2,1)
@pose('ez-overhead-extension',(-44,8))
def _(s,j,m): e,h=behind(j,mid(UP,0,-2),.14,-72,-176); body(s,UP,0,-2,4,hands=tuple(h),elbows=FWD,shrug=.03,**STAND,**m); ez(s,h)
@pose('db-overhead-extension',(-100,8))
def _(s,j,m):
    e,h=behind(j,mid(UP,0,-2),(.055,.055),-174,-70); w=math.radians(j(-174,-70)); d=V(0,-math.cos(w),math.sin(w)); body(s,UP,0,-2,4,hands=tuple(h),elbows=FWD,shrug=.03,grip=d,**STAND,**m); dumbbell(s,at(h,0)+d*.05,d,n=.09)
@pose('single-arm-overhead-cable',(-58,8))
def _(s,j,m):
    e,h=behind(j,mid((0,.92,.05),2,0),.17,-60,-176); h=mir(h); q=mast(s,-.30,-.85,.14,(0,1),1.7); body(s,(0,.92,.05),2,0,2,hands=two(h,(.215,.95,.08)),elbows=two(FWD,(1,0,-.6)),shrug=.0,feet=((-.10,.08,-.10),(.11,.08,.22)),**right(m)); grip(s,h); cable(s,h,q)
@pose('overhead-cable-triceps',(-62,8))
def _(s,j,m):
    p=(0,.88,.10); c=mid(p,24,24); e=c+V(.15,.19,.21); h=j.arc(e,.325,-98,-228,(.07,.15)); q=mast(s,0,-.80,1.55,(0,1),1.75); body(s,p,24,24,16,hands=tuple(h),elbows=(.1,-.3,1),feet=((-.10,.08,-.28),(.11,.08,.40)),toes=8,**m); k=rope(s,h,q); cable(s,k,q)
def lie(s,m,hands,elbows,l=-90,p=None,grip=None,head=None,**k):   # on a bench
    p=p or (0,.60 if l<-80 else .56,.10); body(s,p,l,l,l+(4 if l<-80 else 10) if head is None else head,hands=hands,elbows=elbows,grip=grip,feet=(.21,.08,.56),knees=(.4,1,.8),toes=16,**k,**m); couch(s,p,l)
def lc(l=-90,p=None): p=p or (0,.60 if l<-80 else .56,.10); return ribs(p,l,l)
def skull(s,j,m,x,b=262): c,_=lc(); e=c+V(.165,.285,0); h=j.arc(e,.325,184,b,(x,x)); lie(s,m,tuple(h),(.1,.6,1)); return h
@pose('ez-skull-crusher',(-62,14))
def _(s,j,m): ez(s,skull(s,j,m,.13,252))
@pose('db-skull-crusher',(-62,14))
def _(s,j,m):
    w=math.radians(j(184,256)); g=V(0,math.sin(w),math.cos(w)); c,_=lc(); h=j.arc(c+V(.19,.285,0),.325,184,256); lie(s,m,tuple(h),(.1,.6,1),grip=g); db(s,h,g)
@pose('lying-cable-triceps',(-62,14))
def _(s,j,m): h=skull(s,j,m,.13,256); rod2(s,h,.20); cable(s,at(h,0),mast(s,0,-1.15,.30,(0,1),1.45))
@pose('machine-overhead-triceps',(-68,10))
def _(s,j,m):
    c=mid(SIT,-4,-4); e=c+V(.15,.17,.23); h=j.arc(e,.325,-100,-250); body(s,SIT,-4,-4,4,hands=tuple(h),elbows=(.1,0,1),**SFEET,**m); seat(s,l=-4); arms2(s,e,h); pad(s,at(e,0)+V(0,-.075,-.03),(.20,.028,.09),pitch(-30))
def arms2(s,e,h):
    for x in(-.27,.27): bar(s,(x,e[1],e[2]),(x,h[1],h[2]),.016); s.rod(s.group(),RUBBER,(x-.03,e[1],e[2]),(x+.03,e[1],e[2]),.036); post(s,(x,.04,-.30),(x,e[1],e[2]),.018)
    rod2(s,h,.27,.016); foot(s,0,-.30,.30)
def onbench(s,j,m,h,el,g=None):                            # left hand and knee on the bench
    body(s,(0,.93,-.22),80,80,58,hands=two(h,(.15,.51,.27)),elbows=two(el,(.4,0,-1)),grip=(V(0,0,1),V(0,0,1)) if g is None else (g,V(0,0,1)),feet=((-.17,.08,-.24),(.11,.535,-.66)),knees=((-.1,0,1),(0,-1,.4)),toes=(6,2),sole=(0,165),**m); bench(s,-.80,.42,.45,.15)
@pose('one-arm-db-row',(-118,14))
def _(s,j,m): h=j(V(-.18,.44,.20),V(-.21,.86,-.08)); onbench(s,j,m,h,(-.15,1,-.5)); dumbbell(s,h,(0,0,1))
@pose('db-kickback',(-108,12))
def _(s,j,m):
    c=mid((0,.93,-.22),80,80); e=c+V(-.185,.02,-.283); w=j(4,-84); h=j.arc(e,.325,4,-84); g=V(0,math.sin(math.radians(w)),math.cos(math.radians(w))); onbench(s,j,right(m),h,(0,1,-.6),g); dumbbell(s,h,g)

# ---------------- raises
SHO=V(.176,1.37,-.01)
@pose('db-lateral-raise',(-22,8))
def _(s,j,m): h=j.round(SHO,V(.06,-.585,.05),V(.585,.02,.08)); body(s,UP,0,0,0,hands=tuple(h),elbows=BACK,**m); db(s,h)
@pose('seated-db-lateral',(-26,10))
def _(s,j,m): c=mid(SIT,0,0); h=j.round(c+V(.176,0,0),V(.10,-.58,.03),V(.585,.02,.08)); body(s,SIT,0,0,0,hands=tuple(h),elbows=BACK,**SFEET,**m); stool(s); db(s,h)
def leaning(s,j,m,x):
    t=14; body(s,(.03,.90,0),0,0,0,tilt=t,hands=two(x,(.46,1.34,.02)),elbows=BACK,feet=((.04,.08,.02),(.23,.08,.02)),toes=8,**right(m))
LSH=V(-.25,1.296,-.012)
@pose('lean-db-lateral',(-18,8))
def _(s,j,m): h=j.round(LSH,V(-.04,-.60,.06),V(-.585,.02,.07)); leaning(s,j,m,h); dumbbell(s,h); post(s,(.50,.03,0),(.50,1.85,0),.024); foot(s,.50,0,.14,.14)
@pose('lean-cable-lateral',(-18,8))
def _(s,j,m): h=j.round(LSH,V(.08,-.57,.14),V(-.585,.02,.07)); leaning(s,j,m,h); q=mast(s,.55,0,.14,(-1,0),1.85); grip(s,h); cable(s,h,q)
@pose('cable-lateral-raise',(-18,8))
def _(s,j,m): h=j.round(mir(SHO),V(.20,-.52,.20),V(-.585,.02,.08)); body(s,UP,0,0,0,hands=two(h,(.215,.95,.05)),elbows=two(BACK,(1,0,-.6)),**right(m)); q=mast(s,.80,.10,.14,(-1,0),1.75); grip(s,h); cable(s,h,q)
@pose('cable-y-raise',(-18,8))
def _(s,j,m):
    h=j.round(SHO,V(-.10,-.55,.20),V(.33,.47,.14)); body(s,UP,0,0,0,hands=tuple(h),elbows=BACK,shrug=j(0,.03),**m)
    for x in(-1,1): q=mast(s,x*.85,.12,.14,(-x,0),1.6); g=V(-x*h[0],h[1],h[2]+x*.012); grip(s,(-x*h[0],h[1],h[2]),n=.05); cable(s,g,q)
@pose('rear-delt-cable-fly',(-162,8))
def _(s,j,m):
    h=j.round(SHO,V(-.10,.0,.575),V(.585,-.03,.03)); body(s,UP,0,0,0,hands=tuple(h),elbows=(.6,-.3,-.6),**m)
    for x in(-1,1): q=mast(s,x*.88,.42,1.50,(-x,0),1.75); g=V(-x*h[0],h[1],h[2]); grip(s,g,(0,1,0),.05); cable(s,g+V(0,0,x*.012),q)
@pose('band-pull-apart',(-152,10))
def _(s,j,m): h=j.round(SHO,V(-.02,-.01,.595),V(.565,-.05,.16)); body(s,UP,0,0,0,hands=tuple(h),elbows=(.6,-.4,-.4),**m); band(s,(-h[0]-.05,h[1],h[2]),(h[0]+.05,h[1],h[2]))
@pose('face-pull',(-118,8))
def _(s,j,m):
    h=j(V(.06,1.42,.55),V(.21,1.58,.10)); body(s,(0,.925,-.02),-2,-2,0,hands=tuple(h),elbows=j((.6,.2,-.4),(1,.05,-.5)),feet=((-.10,.08,-.14),(.11,.08,.14)),**m); q=mast(s,0,1.20,1.62,top=1.85); cable(s,rope(s,h,q),q)
@pose('cable-rear-delt-row',(-118,8))
def _(s,j,m):
    h=j(V(.12,1.37,.565),V(.36,1.40,.16)); body(s,(0,.925,-.02),-2,-2,0,hands=tuple(h),elbows=(1,.1,-.4),feet=((-.10,.08,-.14),(.11,.08,.14)),**m); q=mast(s,0,1.20,1.38,top=1.75)
    for x in(-1,1): g=V(x*h[0],h[1],h[2]); grip(s,g,(0,1,0),.05); cable(s,g,q)
@pose('db-rear-delt-fly',(-40,14))
def _(s,j,m): p=(0,.88,-.20); c=mid(p,68,68); h=j.round(c+V(.176,0,0),V(-.04,-.59,.04),V(.585,.04,.05)); body(s,p,68,68,48,hands=tuple(h),elbows=(.5,1,-.2),**m); db(s,h,(1,0,0))
@pose('chest-supported-rear-raise',(-52,14))
def _(s,j,m): c=PR(56); h=j.round(c+V(.176,0,0),V(-.02,-.58,.04),V(.585,.03,.08)); prone(s,m,tuple(h),(.5,1,-.2),56); db(s,h)
@pose('machine-lateral-raise',(-22,10))
def _(s,j,m):
    c=mid(SIT,-4,-4); w=math.radians(j(14,84)); d=V(math.sin(w),-math.cos(w),.05); e=c+V(.176,0,0)+d*.285; h=e+unit(V(.16,j(-.25,.02),1))*.325; body(s,SIT,-4,-4,0,hands=tuple(h),elbows=tuple(d),grip=V(0,1,0),**SFEET,**m); seat(s,l=-4)
    for x in(-1,1):
        o=V(x*math.cos(w),math.sin(w),0); q=V(x*e[0],e[1],e[2]+.05)+o*.075; pad(s,q,(.028,.06,.075),roll(x*(90-math.degrees(w))) @ roll(-x*90)); a=V(x*.20,c[1]+.06,-.30); k=V(q[0],q[1],-.30); bar(s,a,k,.017); bar(s,k,q,.015); bar(s,(0,a[1],-.30),a,.017)
    post(s,(0,.05,-.33),(0,c[1]+.06,-.31),.028)

# ---------------- overhead and chest presses
OUT=(.6,-1,.2)
@pose('seated-db-press',(-28,10))
def _(s,j,m): c=mid(SIT,-6,-6); h=j(V(.30,c[1]+.07,c[2]+.06),V(.17,c[1]+.60,c[2]+.03))+V(.09*j.bow,0,0); body(s,SIT,-6,-6,-2,hands=tuple(h),elbows=OUT,shrug=j(0,.03),**SFEET,**m); seat(s); db(s,h)
@pose('standing-db-press',(-24,10))
def _(s,j,m): h=j(V(.30,1.44,.05),V(.17,1.975,.01))+V(.09*j.bow,0,0); body(s,UP,0,-2,0,hands=tuple(h),elbows=OUT,shrug=j(0,.03),**m); db(s,h)
@pose('arnold-press',(-28,10))
def _(s,j,m): c=mid(SIT,-6,-6); h=j(V(.11,c[1]+.10,c[2]+.22),V(.17,c[1]+.60,c[2]+.03))+V(.15*j.bow,0,0); body(s,SIT,-6,-6,-3,hands=tuple(h),elbows=j((.1,-1,.5),OUT),shrug=j(0,.03),**SFEET,**m); seat(s); db(s,h)
@pose('machine-shoulder-press',(-28,10))
def _(s,j,m): c=mid(SIT,-6,-6); h=j(V(.34,c[1]+.06,c[2]+.10),V(.30,c[1]+.555,c[2]+.08)); body(s,SIT,-6,-6,-2,hands=tuple(h),elbows=OUT,shrug=j(0,.03),**SFEET,**m); seat(s); lever(s,.42,(1.12,-.42),h); post(s,(0,.05,-.44),(0,1.12,-.44),.028); bar(s,(-.42,1.12,-.42),(.42,1.12,-.42),.018)
@pose('smith-shoulder-press',(-32,10))
def _(s,j,m): c=mid(SIT,-6,-6); b=V(0,j(c[1]+.08,c[1]+.55),.115); body(s,SIT,-6,-8,-10,hands=at(b,.31),elbows=OUT,shrug=j(0,.03),**SFEET,**m); seat(s); barbell(s,b); smith(s,b[1],b[2],1.95)
@pose('landmine-press',(-68,8))
def _(s,j,m):
    h=j(V(-.17,1.30,.20),V(-.12,1.73,.49)); f=V(-.05,.06,1.55); body(s,(0,.90,.02),j(4,10),j(4,10),2,hands=two(h,(.215,.95,.08)),elbows=two((-.2,-1,-.2),(1,0,-.6)),grip=(unit(f-h),V(1,0,0)),feet=((-.10,.08,-.24),(.11,.08,.22)),**m); d=unit(f-h); s.rod(s.group(),STEEL,h-d*.06,f,.014); disc(s,h+d*.16,d,.13); s.box(s.group(),STEEL,f-V(0,.035,0),(.09,.025,.09))
def flatbar(s,j,m,x,l=-90,el=(1,-.8,.2)):
    c,R=lc(l); lo=c+R@V(0,-.10 if x>.15 else -.13,.135); hi=c+V(0,.60 if x>.15 else .585,.0); b=j(hi,lo); lie(s,m,at(b,x),el,l); return b
@pose('barbell-bench-press',(-48,16))
def _(s,j,m): b=flatbar(s,j,m,.27); barbell(s,b,half=.62,r=.150,gap=.54); uprights(s,-.62)
@pose('close-grip-bench-press',(-48,16))
def _(s,j,m): b=flatbar(s,j,m,.13,el=(.35,-.6,.8)); barbell(s,b,half=.62,r=.150,gap=.54); uprights(s,-.62)
def smithbench(s,j,m,x,l=-90,el=(1,-.8,.2)):
    c,R=lc(l); lo=c+R@V(0,-.08,.135); z=lo[2]; hi=V(0,c[1]+.585,z); b=j(hi,lo); lie(s,m,at(b,x),el,l); barbell(s,b,half=.62,r=.150,gap=.54); smith(s,b[1],b[2],1.75)
@pose('smith-bench-press',(-48,14))
def _(s,j,m): smithbench(s,j,m,.27)
@pose('close-grip-smith-press',(-48,14))
def _(s,j,m): smithbench(s,j,m,.13,el=(.35,-.6,.8))
@pose('incline-barbell-press',(-48,14))
def _(s,j,m): b=flatbar(s,j,m,.27,-55); barbell(s,b,half=.62,r=.150,gap=.54); uprights(s,-.52,1.35)
@pose('incline-smith-press',(-48,14))
def _(s,j,m): smithbench(s,j,m,.27,-55)
def dbs(s,j,m,l,first):
    c,R=lc(l); lo=c+R@V(0,-.03,.165)+V(.37,0,0); hi=c+V(.16,.595,.02); h=j(lo,hi) if first else j(hi,lo); lie(s,m,tuple(h),(1,-.7,.2),l); db(s,h)
@pose('db-bench-press',(-48,16))
def _(s,j,m): dbs(s,j,m,-90,0)
@pose('incline-db-press',(-48,14))
def _(s,j,m): dbs(s,j,m,-55,1)
@pose('low-incline-db-press',(-48,14))
def _(s,j,m): dbs(s,j,m,-70,1)
@pose('db-fly',(-42,18))
def _(s,j,m): c,R=lc(); h=j.round(c+V(.176,0,0),V(-.05,.59,0),V(.575,.05,.0)); g=(V(0,0,1)); lie(s,m,tuple(h),(.4,-1,0),grip=g); db(s,h,(0,0,1))
@pose('db-pullover',(-66,5))
def _(s,j,m):
    c,R=lc(); h=j.arc(c+V(.055,0,0),.565,178,262); w=math.radians(j(178,262)); d=V(0,-math.cos(w),math.sin(w)); lie(s,m,tuple(h),(1,.2,.4),grip=d); dumbbell(s,at(h,0)+d*.05,d,n=.09)
@pose('db-floor-press',(-56,18))
def _(s,j,m):
    p=(0,.150,0); c,_=ribs(p,-90,-90); h=j(V(.36,c[1]+.295,c[2]+.10),V(.17,c[1]+.60,c[2]+.03)); body(s,p,-90,-90,-86,hands=tuple(h),elbows=(1,-.6,.4),feet=(.14,.105,.50),knees=(.1,1,.2),toes=8,**m); mat(s,(0,-.12),(.42,.95)); db(s,h)
def chestpress(s,j,m,x0,x1,l=-6,up=0,piv=(1.50,-.28),px=.40,plates=0,el=(1,-.25,-.2)):
    c=mid(SIT,l,l); h=j(V(x0,c[1]-.10,c[2]+.17),V(x1,c[1]-.08+up,c[2]+.57-up*.35)); body(s,SIT,l,l,l*.4,hands=tuple(h),elbows=el,**SFEET,**m); seat(s,l=l); lever(s,px,piv,h); post(s,(0,.05,-.44),(0,piv[0],-.36),.028); bar(s,(-px,*piv),(px,*piv),.018); bar(s,(0,*piv),(0,piv[0],-.36),.018)
    if plates:
        for x in(-1,1): disc(s,V(x*(px+.05),(piv[0]*.55+h[1]*.45),(piv[1]*.55+h[2]*.45)))
@pose('machine-chest-press',(-32,12))
def _(s,j,m): chestpress(s,j,m,.29,.21)
@pose('close-grip-machine-press',(-36,12))
def _(s,j,m): chestpress(s,j,m,.12,.10,el=(.3,-1,-.4))
@pose('incline-machine-press',(-36,12))
def _(s,j,m): chestpress(s,j,m,.29,.20,-18,.30,(.62,-.40),.42)
@pose('plate-loaded-press',(-34,12))
def _(s,j,m): chestpress(s,j,m,.30,.21,px=.38,plates=1)
@pose('dip-machine',(-34,12))
def _(s,j,m):
    c=mid(SIT,2,2); h=j(V(.27,c[1]-.21,c[2]+.05),V(.27,c[1]-.585,c[2]+.10)); body(s,SIT,2,2,4,hands=tuple(h),elbows=(.5,.2,-1),grip=V(0,0,1),shrug=j(.02,-.02),**SFEET,**m); seat(s,l=-2)
    for x in(-1,1): a=V(x*.34,.72,-.46); e=V(x*.34,h[1],h[2]); bar(s,a,V(x*.34,h[1],h[2]-.06),.016); bar(s,(x*.34,h[1],h[2]-.06),(x*.27,h[1],h[2]-.06)); bar(s,(x*.27,h[1],h[2]-.06),(x*.27,h[1],h[2]+.07)); post(s,(x*.34,.03,-.46),(x*.34,.74,-.46),.022); disc(s,a*.6+e*.4+V(x*.05,0,0),r=.12)
    foot(s,0,-.46,.36)
def pec(j,a,b): w=math.radians(j(a,b)); return V(math.cos(w),0,math.sin(w))
@pose('pec-deck',(-26,10))
def _(s,j,m):
    c=mid(SIT,-4,-4); d=pec(j,-4,76); e=c+V(.176,-.03,0)+d*.285; h=e+V(0,.322,.03); body(s,SIT,-4,-4,0,hands=tuple(h),elbows=tuple(d+V(0,-.05,0)),grip=V(0,1,0),**SFEET,**m); seat(s,l=-4); n=V(d[2]*-1,0,d[0]); top=c[1]+.52
    for x in(-1,1):
        q=V(x*e[0],e[1]+.15,e[2]+.01)+V(x*n[0],0,n[2])*.062; pad(s,q,(.05,.13,.022),yaw(x*-math.degrees(math.atan2(d[2],d[0])))); a=V(x*.12,top,-.10); k=V(q[0],top,q[2]); bar(s,a,k,.017); bar(s,k,q+V(0,.10,0),.015)
    post(s,(0,.05,-.44),(0,top,-.36),.028); bar(s,(0,top,-.36),(0,top,-.10),.017); bar(s,(-.12,top,-.10),(.12,top,-.10),.017)
@pose('reverse-pec-deck',(-146,12))
def _(s,j,m):
    c=mid(SIT,2,2); d=pec(j,84,4); h=c+V(.176,-.02,0)+d*.585; body(s,SIT,2,2,2,hands=tuple(h),elbows=(.6,-.3,-.6),grip=V(0,1,0),**SFEET,**m); stool(s); pad(s,V(0,.90,.215),(.13,.22,.034)); post(s,(0,.05,.42),(0,1.62,.42),.028); post(s,(0,.88,.42),(0,.88,.24),.022); top=1.50
    for x in(-1,1): a=V(x*.10,top,.30); g=V(x*h[0],h[1],h[2]); k=V(g[0]+x*d[0]*.03,top,g[2]+d[2]*.03); bar(s,a,k,.017); bar(s,k,g-V(0,.07,0),.015)
    bar(s,(-.10,top,.30),(.10,top,.30),.017); bar(s,(0,top,.30),(0,top,.42),.017); s.box(s.group(),STEEL,V(0,.02,.22),(.026,.02,.24)); foot(s,0,.42)

# ---------------- cables for the chest, and the core on a cable
def fly(s,j,m,a,b,ph,mz,lean=6,el=(.5,-.6,-.6),r=1):
    p=(0,.915,.02); c=mid(p,lean,lean); q=c+V(.176,0,0); h=j.round(q,V(*a),V(*b)) if r else j(q+V(*a),q+V(*b)); body(s,p,lean,lean,3,hands=tuple(h),elbows=el,feet=((-.10,.08,-.20),(.10,.08,.22)),grip=V(0,1,0) if ph<1.6 else V(0,.5,1),**m)
    for x in(-1,1): k=mast(s,x*.95,mz,ph,(-x,0),1.90); g=V(x*h[0],h[1],h[2]); grip(s,g,(0,1,0),.05); cable(s,g,k)
@pose('cable-fly',(-20,10))
def _(s,j,m): fly(s,j,m,(.57,.12,.10),(-.13,-.30,.47),1.80,-.05)
@pose('low-high-cable-fly',(-20,10))
def _(s,j,m): fly(s,j,m,(.42,-.40,.08),(-.13,.02,.565),.16,-.05,2)
@pose('cable-chest-press',(-24,10))
def _(s,j,m): fly(s,j,m,(.12,-.09,.16),(-.03,-.05,.59),1.32,-.25,6,(1,-.1,-.3),0)
@pose('cable-woodchop',(-24,10))
def _(s,j,m):
    h=j(V(.38,1.68,.25),V(-.26,.86,.30))+V(0,0,.24*j.bow); body(s,(0,.90,0),4,j(0,10),0,twist=j(38,-34),hands=two(h+V(-.035,0,0),h+V(.035,0,0)),elbows=(.4,-1,0),feet=(.20,.08,0),toes=16,**m); q=mast(s,1.0,.12,1.85,(-1,0),1.95); grip(s,h,n=.08); cable(s,h,q)
@pose('pallof-press',(-34,10))
def _(s,j,m): h=j(V(0,1.22,.19),V(0,1.27,.58)); body(s,(0,.91,0),2,2,0,hands=two(h+V(-.03,0,0),h+V(.03,0,0)),elbows=(1,-.6,-.1),feet=(.17,.08,0),toes=14,**m); q=mast(s,1.0,.25,1.24,(-1,0),1.75); grip(s,h,(0,1,0),.06); cable(s,h,q)
@pose('cable-crunch',(-62,12))
def _(s,j,m):
    p=(0,.51,-.06); l,c=j((6,4),(28,92)); q,R=ribs(p,l,c); h=q+R@V(.13,.17,.13); body(s,p,l,c,j(8,100),hands=tuple(h),elbows=tuple(R@V(.3,-1,.5)),**dict(KNEEL,feet=(.09,.085,-.46)),**m); k=mast(s,0,.80,1.72,top=1.85); g=V(0,*(q+R@V(0,.26,.17))[1:])
    for x in(-1,1): s.cone(s.group(),RUBBER,g,V(x*h[0],h[1],h[2]),.011,.013)
    cable(s,g,k); mat(s,(0,-.18),(.28,.42))

# ---------------- pulling
def pulldown(s,j,m,x0,x1,wide,el=(.5,-1,-.1),g=None,cam=0):
    l=j(-4,-14); c=mid(SIT,l,l); h=j(V(x0,c[1]+math.sqrt(.60**2-(x0-.176)**2),.10),V(x1,c[1]+.03,c[2]+.21)); body(s,SIT,l,l,j(-6,-8),hands=tuple(h),elbows=el,shrug=j(.04,-.01),grip=g,**SFEET,**m); stool(s); q=mast(s,0,.82,2.02,arm=.62,top=2.05); roller(s,(0,.69,.27),.19,.055); post(s,(0,.05,.31),(0,.68,.30),.022); s.box(s.group(),STEEL,V(0,.02,.45),(.026,.02,.35)); return h,q
@pose('lat-pulldown',(-138,10))
def _(s,j,m): h,q=pulldown(s,j,m,.27,.27,0); rod2(s,h,.34); cable(s,at(h,0),q)
@pose('wide-lat-pulldown',(-148,10))
def _(s,j,m): h,q=pulldown(s,j,m,.42,.42,1,(1,-1,0)); rod2(s,h,.50); cable(s,at(h,0),q)
@pose('underhand-pulldown',(-138,10))
def _(s,j,m): h,q=pulldown(s,j,m,.17,.17,0,(.05,-1,.1)); rod2(s,h,.26); cable(s,at(h,0),q)
@pose('neutral-pulldown',(-130,10))
def _(s,j,m):
    h,q=pulldown(s,j,m,.075,.075,0,(.15,-1,.1),V(0,0,1)); k=at(h,0)+V(0,.10,0)
    for x in(-1,1): g=s.group(); s.cone(g,STEEL,k,(x*h[0],h[1],h[2]-.06),.012,.012); s.cone(g,STEEL,k,(x*h[0],h[1],h[2]+.06),.012,.012); s.cone(g,RUBBER,(x*h[0],h[1],h[2]-.07),(x*h[0],h[1],h[2]+.07),.016,.016)
    cable(s,k,q)
@pose('machine-lat-pulldown',(-126,10))
def _(s,j,m):
    c=mid(SIT,-4,-4); h=j(V(.36,c[1]+.56,.10),V(.32,c[1]+.02,.16)); body(s,SIT,-4,-4,-2,hands=tuple(h),elbows=(.8,-1,0),shrug=j(.04,-.01),grip=V(0,0,1),**SFEET,**m); stool(s); roller(s,(0,.69,.27),.19,.055); post(s,(0,.05,.31),(0,.68,.30),.022); y=1.72
    post(s,(0,.05,-.45),(0,y,-.45),.030); bar(s,(-.44,y,-.45),(.44,y,-.45),.018); foot(s,0,-.45,.30); s.box(s.group(),STEEL,V(0,.02,-.05),(.026,.02,.42))
    for x in(-1,1): a=V(x*.44,y,-.45); g=V(x*.44,h[1]+.10,h[2]); bar(s,a,g,.017); bar(s,g,(x*h[0],h[1],h[2]),.015); disc(s,a*.6+g*.4+V(x*.05,0,0),r=.13)
@pose('machine-pullover',(-86,8))
def _(s,j,m):
    c=mid(SIT,-6,-6); q=c+V(.176,0,0); a=j(150,18); w=math.radians(a); d=V(.10,-math.cos(w),math.sin(w)); e=q+unit(d)*.285; f=math.radians(j(205,98)); h=e+unit(V(-.25,-math.cos(f),math.sin(f)))*.325; body(s,SIT,-6,-6,-2,hands=tuple(h),elbows=tuple(d),shrug=j(.04,0),**SFEET,**m); seat(s)
    for x in(-1,1):
        o=V(x*.33,c[1],c[2]); n=V(0,math.sin(w),math.cos(w)); t=V(x*e[0],e[1],e[2]); s.rod(s.group(),RUBBER,o-V(.03,0,0),o+V(.03,0,0),.04); k=V(x*.33,e[1],e[2]); bar(s,o,k+unit(k-o)*.04,.017); post(s,(x*.33,.03,-.40),(x*.33,c[1],c[2]-.02),.020); bar(s,k+unit(k-o)*.03,V(x*.33,h[1],h[2]),.015); pad(s,t-n*.062,(.055,.075,.022),np.column_stack([V(1,0,0),V(0,-math.cos(w),math.sin(w)),np.cross(V(1,0,0),V(0,-math.cos(w),math.sin(w)))]))
    rod2(s,h,.33,.015); foot(s,0,-.40,.36)
def kneelpull(s,h,el,m,l=4): body(s,(0,.515,0),l,l,-4,hands=h,elbows=el,**KNEEL,**m)
@pose('single-arm-pulldown',(-142,10))
def _(s,j,m): h=j(V(-.17,1.50,.24),V(-.23,.96,.14)); kneelpull(s,two(h,(.20,.60,.14)),two((-.3,-1,-.2),(.4,0,-1)),m); q=mast(s,-.12,.72,1.85); grip(s,h); cable(s,h,q); mat(s,(0,-.15),(.28,.42))
@pose('band-pulldown',(-118,10))
def _(s,j,m):
    h=j(V(.12,1.50,.25),V(.24,.98,.14)); kneelpull(s,tuple(h),(.4,-1,-.2),m); post(s,(0,.03,.75),(0,1.95,.75),.028); s.box(s.group(),STEEL,V(0,.015,.75),(.15,.015,.15)); q=V(0,1.90,.70); mat(s,(0,-.15),(.28,.42)); bar(s,(0,1.90,.75),(0,1.90,.66),.02)
    for x in(-1,1): band(s,(x*h[0],h[1],h[2]),q)
@pose('straight-arm-pulldown',(-112,8))
def _(s,j,m): p=(0,.91,-.05); l=j(22,14); c=mid(p,l,l); h=j.arc(c+V(.17,0,0),.60,100,8); body(s,p,l,l,8,hands=tuple(h),elbows=(.6,.2,-.3),**STAND,**m); q=mast(s,0,1.12,1.88,arm=.12); rod2(s,h,.25); cable(s,at(h,0),q)
def hang(s,j,m,kneel=0,x=.33):
    p=j((0,1.115,0),(0,1.44,-.08)); f=dict(feet=(.09,p[1]-.435,p[2]-.42),knees=(0,-1,.6),toes=2,sole=165) if kneel else dict(feet=(.07,p[1]-.80,p[2]-.17),knees=(0,0,1),toes=4,sole=50)
    body(s,p,j(0,-8),j(0,-12),j(0,-6),hands=(x,2.15,0),elbows=(1,-.5,.1),shrug=j(.05,0),**f,**m); frame_bar(s,2.15)
    if kneel:
        y=p[1]-.525; pad(s,(0,y,p[2]-.15),(.20,.035,.28)); z=.55; post(s,(0,.03,z),(0,1.25,z),.03); bar(s,(0,y-.04,p[2]-.10),(0,.95,z),.02); s.box(s.group(),STEEL,V(0,.015,.30),(.50,.015,.03)); s.box(s.group(),STEEL,V(0,.015,.42),(.03,.015,.15))
@pose('pull-up',(-150,8))
def _(s,j,m): hang(s,j,m)
@pose('assisted-pullup',(-140,8))
def _(s,j,m): hang(s,j,m,1)
@pose('assisted-dip',(-122,10))
def _(s,j,m):
    p=j((0,1.295,.02),(0,1.05,.06)); body(s,p,2,4,2,hands=(.27,1.175,.05),elbows=(.05,.2,-1),grip=V(0,0,1),shrug=j(-.02,.01),feet=(.09,p[1]-.435,p[2]-.42),knees=(0,-1,.6),toes=2,sole=165,**m); dips(s); y=p[1]-.525; pad(s,(0,y,p[2]-.15),(.17,.035,.27)); post(s,(0,.03,.62),(0,1.05,.62),.03); bar(s,(0,y-.04,p[2]-.02),(0,.85,.62),.02); s.box(s.group(),STEEL,V(0,.015,.45),(.27,.015,.03)); s.box(s.group(),STEEL,V(0,.015,.53),(.03,.015,.12))
@pose('inverted-row',(-66,2))
def _(s,j,m):
    y=j(.44,.80); a=math.asin((y-.12)/1.30); D=V(0,math.sin(a),-math.cos(a)); A=V(0,.12,1.02); p=A+D*.862; l=-90+math.degrees(a); body(s,tuple(p),l,l,l+6,hands=(.26,1.03,-.20),elbows=(1,-.4,.4),feet=(.08,A[1],A[2]),knees=(0,1,0),toes=6,sole=-52,**m); frame_bar(s,1.03,-.20,.46)
def lowrow(s,j,m,x0,x1,el,g=None):
    p=(0,.42,0); l=j(16,-6); c=mid(p,l,l); h=j(V(x0,c[1]-.04,c[2]+(.56 if x0<.2 else .54)),V(x1,c[1]-.17,c[2]+.20)); body(s,p,l,l,0,hands=tuple(h),elbows=el,grip=g,feet=(.13,.30,.74),knees=(.15,1,0),toes=5,sole=-62,**m); pad(s,(0,.275,-.02),(.16,.035,.22)); s.box(s.group(),STEEL,V(0,.13,.42),(.03,.02,.62)); foot(s,0,-.14)
    for z in(-.12,.60): post(s,(0,.03,z),(0,.24 if z<0 else .13,z))
    R=pitch(-62); s.box(s.group(),RUBBER,V(0,.27,.815),(.24,.012,.12),R@np.eye(3)); q=mast(s,0,1.18,.80,top=1.5); return h,q
@pose('seated-cable-row',(-118,12))
def _(s,j,m):
    h,q=lowrow(s,j,m,.06,.07,(.25,-.6,-1),V(0,1,0)); k=at(h,0)+V(0,0,.10)
    for x in(-1,1): g=s.group(); s.cone(g,STEEL,k,(x*h[0],h[1]+.05,h[2]),.011,.011); s.cone(g,STEEL,k,(x*h[0],h[1]-.05,h[2]),.011,.011); s.cone(g,RUBBER,(x*h[0],h[1]-.06,h[2]),(x*h[0],h[1]+.06,h[2]),.016,.016)
    cable(s,k,q)
@pose('wide-cable-row',(-126,14))
def _(s,j,m): h,q=lowrow(s,j,m,.34,.34,(1,.1,-1)); rod2(s,h,.42); cable(s,at(h,0),q)
@pose('machine-row',(-128,12))
def _(s,j,m):
    c=mid(SIT,6,6); h=j(V(.20,c[1]-.03,c[2]+.58),V(.23,c[1]-.20,c[2]+.16)); body(s,SIT,6,6,4,hands=tuple(h),elbows=(.4,-.3,-1),grip=V(0,1,0),**SFEET,**m); stool(s); pad(s,V(0,.88,.235),(.12,.16,.034)); post(s,(0,.05,.62),(0,1.55,.62),.030); post(s,(0,.86,.62),(0,.86,.26),.020); s.box(s.group(),STEEL,V(0,.02,.32),(.026,.02,.32)); foot(s,0,.62); lever(s,.29,(1.52,.62),h); bar(s,(-.29,1.52,.62),(.29,1.52,.62),.018)
@pose('t-bar-row',(-118,14))
def _(s,j,m):
    p=(0,.87,-.20); f=V(0,.06,-1.15); h=j(V(.12,.53,.18),V(.12,.80,.12)); body(s,p,54,54,30,hands=tuple(h),elbows=(.3,.8,-1),feet=(.20,.08,0),toes=16,**m); k=at(h,0)-V(0,.03,0); d=unit(k-f); s.rod(s.group(),STEEL,f,k+d*.30,.016); rod2(s,h,.17); disc(s,k+d*.19,d,.16,.03); s.box(s.group(),STEEL,f-V(0,.035,0),(.10,.025,.09))
@pose('chest-supported-db-row',(-116,14))
def _(s,j,m): c=PR(); h=j(V(.19,c[1]-.59,c[2]+.04),V(.25,c[1]-.26,c[2]-.16)); prone(s,m,tuple(h),(.4,.6,-1),grip=V(0,0,1)); db(s,h,(0,0,1))
@pose('chest-supported-row',(-116,14))
def _(s,j,m):
    c=PR(); h=j(V(.17,c[1]-.58,c[2]+.06),V(.20,c[1]-.25,c[2]-.10)); prone(s,m,tuple(h),(.4,.6,-1)); f=V(0,.07,.95)
    for x in(-1,1): g=V(x*(h[0]+.09),h[1],h[2]); k=V(x*.26,f[1],f[2]); bar(s,k,g,.015); disc(s,k*.45+g*.55+V(x*.04,0,0),r=.13); bar(s,(x*h[0]-x*.05,h[1],h[2]),g,.015)
    bar(s,(-.26,f[1],f[2]),(.26,f[1],f[2]),.018); s.box(s.group(),STEEL,V(0,.02,.65),(.026,.02,.30)); foot(s,0,.95,.28)
@pose('back-extension',(-62,12))
def _(s,j,m):
    A=V(0,.27,-.52); u=V(0,math.sin(.785),math.cos(.785)); p=A+u*.862; l=j(116,45); c,R=ribs(p,j(100,45),l); h=c+R@V(.07,-.12,.17); body(s,tuple(p),j(100,45),l,l-6,hands=tuple(h),elbows=tuple(R@V(1,-.9,.2)),feet=(.10,A[1],A[2]),knees=(0,-1,1),toes=6,sole=42,**m)
    n=V(0,-math.cos(.785),math.sin(.785)); q=A+u*.70+n*.135; pad(s,q,(.19,.13,.034),pitch(45)); post(s,V(0,.05,.42),q+n*.04,.026); s.box(s.group(),STEEL,V(0,.03,-.08),(.028,.02,.62)); foot(s,0,.42,.22); foot(s,0,-.62,.22); roller(s,A-n*.075+u*.10,.18,.038); s.box(s.group(),RUBBER,A+V(0,-.075,-.05),(.18,.012,.14),pitch(42)); post(s,(0,.04,-.56),A+V(0,-.09,-.04))

# ---------------- hinges
def hinge(j,a=76,b=78,p1=(0,.86,-.25)): return j((UP,2,2),(p1,a,b))
@pose('romanian-deadlift',(-122,12))
def _(s,j,m): p,l,c=hinge(j); q=mid(p,l,c); b=V(0,j(.79,q[1]-.585),.125); body(s,p,l,c,j(0,40),hands=at(b,.22),elbows=(.3,0,-1),**m); barbell(s,b)
@pose('smith-rdl',(-122,12))
def _(s,j,m): p,l,c=hinge(j); q=mid(p,l,c); b=V(0,j(.79,q[1]-.585),.125); body(s,p,l,c,j(0,40),hands=at(b,.22),elbows=(.3,0,-1),**m); barbell(s,b); smith(s,b[1],b[2])
@pose('db-rdl',(-122,12))
def _(s,j,m): p,l,c=hinge(j); q=mid(p,l,c); h=V(j(.20,.17),j(.785,q[1]-.59),j(.12,.13)); body(s,p,l,c,j(0,40),hands=tuple(h),elbows=(.3,0,-1),**m); db(s,h)
@pose('trap-bar-rdl',(-122,14))
def _(s,j,m):
    p,l,c=hinge(j,70,72); q=mid(p,l,c); h=V(.27,j(.785,q[1]-.58),j(.02,.10)); body(s,p,l,c,j(0,38),hands=tuple(h),elbows=(.3,0,-1),grip=V(0,0,1),**m); y,z=h[1],h[2]
    P=[(.27,-.12),(.27,.12),(.16,.34),(-.16,.34),(-.27,.12),(-.27,-.12),(-.16,-.34),(.16,-.34)]; g=s.group()
    P=[(x*1.0 if abs(x)>.2 else x,w) for x,w in P]
    for a,b in zip(P,P[1:]+P[:1]): s.cone(g,STEEL,(a[0],y,z+a[1]),(b[0],y,z+b[1]),.015,.015)
    for x in(-1,1): bar(s,(x*.27,y,z),(x*.55,y,z)); disc(s,(x*.47,y,z),r=.20)
def oneleg(s,j,m,d):
    p,l,c=j(((0,.93,0),2,2),((0,.88,-.10),82,82)); q=mid(p,l,c); hp=V(.088,p[1],p[2]); f=j.arc(hp,.84,-6,-96); h=V(-.18,j(.785,q[1]-.59),j(.06,.20)); o=V(.20,j(.785,q[1]-.50),j(.02,.10))
    body(s,p,l,c,j(0,60),hands=two(h,o),elbows=(.3,0,-1),feet=two((-.085,.08,0),f),knees=(0,0,1),toes=(8,4),sole=(0,j(12,104)),**right(m))
    if d: dumbbell(s,h)
@pose('sl-rdl',(-104,10))
def _(s,j,m): oneleg(s,j,m,0)
@pose('sl-db-rdl',(-104,10))
def _(s,j,m): oneleg(s,j,m,1)
@pose('cable-pull-through',(-62,10))
def _(s,j,m):
    p,l,c=j(((0,.82,-.20),58,58),((0,.93,.04),-2,-2)); q=mid(p,l,c); h=j(V(.05,.55,-.10),V(.05,.80,.17)); body(s,p,l,c,j(28,0),hands=tuple(h),elbows=(.4,-.3,-.4),feet=(.21,.08,0),knees=(.4,0,1),toes=18,**m); k=mast(s,0,-1.10,.30,(0,1),1.6); g=j(V(0,.52,-.20),V(0,.70,.05))
    for x in(-1,1): s.cone(s.group(),RUBBER,g,(x*h[0],h[1],h[2]),.011,.013)
    cable(s,g,k)

# ---------------- squats and lunges
def squat(j,p1=(0,.47,-.22),l=30,c=26): return j((UP,2,2),(p1,l,c))
SQ=dict(feet=(.15,.08,0),knees=(.42,0,1),toes=22)
@pose('bodyweight-squat',(-34,12))
def _(s,j,m): p,l,c=squat(j); q=mid(p,l,c); h=j.arc(q+V(.176,0,0),.585,4,86); body(s,p,l,c,j(0,6),hands=tuple(h),elbows=(.5,-.6,-.4),**SQ,**m)
@pose('smith-squat',(-36,12))
def _(s,j,m): p,l,c=j(((0,.925,.03),3,4),((0,.47,-.12),14,14)); b=rack(p,l,c,(0,.052,-.078)); body(s,p,l,c,j(2,4),hands=at(b,.29),elbows=(.25,-1,-.55),feet=(.15,.08,.10),knees=(.42,0,1),toes=20,**m); barbell(s,b); smith(s,b[1],b[2])
def goblet(s,j,m,p,l,c,**k): q,R=ribs(p,l,c); o=q+R@V(0,-.13,.215); body(s,p,l,c,j(2,4),hands=(.050,o[1],o[2]),elbows=(.35,-1,.1),grip=V(0,1,0),**k,**m); dumbbell(s,o,R[:,1],r=.062,n=.075)
@pose('goblet-squat',(-34,12))
def _(s,j,m): goblet(s,j,m,*squat(j,(0,.45,-.19),22,18),**SQ)
@pose('heels-elevated-goblet',(-60,12))
def _(s,j,m): p,l,c=j(((0,.985,.02),1,1),((0,.47,-.10),10,10)); goblet(s,j,m,p,l,c,feet=(.13,.135,0),knees=(.3,0,1),toes=14,sole=22); s.box(s.group(),RUBBER,V(0,.035,-.03),(.24,.016,.10),pitch(22))
@pose('hack-squat',(-58,12))
def _(s,j,m):
    a=math.radians(34); u=V(0,math.cos(a),-math.sin(a)); A=V(0,.31,.60); p=A+u*j(.845,.50)-V(0,math.sin(a),math.cos(a))*j(0,.10); p0=p; body(s,tuple(p),-34,-34,-24,hands=(.20,*(ribs(p,-34,-34)[0]+pitch(-34)@V(0,.05,.16))[1:]),elbows=(.4,-1,.3),feet=(.15,A[1],A[2]),knees=(.35,.6,1),toes=14,sole=-28,**m); R=pitch(-34)
    c=ribs(p,-34,-34)[0]; pad(s,V(*p)+R@V(0,.24,-.172),(.15,.36,.034),R)
    for x in(-1,1): k=c+V(x*.15,0,0)+R@V(0,.085,.02); pad(s,k,(.05,.030,.10),R); w=V(x*.30,*(V(*p)+R@V(0,.10,-.24))[1:]); disc(s,w+V(x*.05,0,0),r=.14); o=V(x*.24,.13,.42); post(s,o,o+u*1.75-V(0,0,.0),.022); post(s,(x*.24,.03,o[2]+u[2]*1.75),o+u*1.75,.022); s.box(s.group(),STEEL,V(x*.24,.02,(o[2]*2+u[2]*1.75)/2+.12),(.022,.018,abs(u[2])*.875+.18))
    bar(s,(-.34,*w[1:]),(.34,*w[1:]),.018); s.box(s.group(),RUBBER,A+pitch(-28)@V(0,-.095,.05),(.28,.012,.19),pitch(-28)); foot(s,0,.70,.26)
@pose('pendulum-squat',(-60,12))
def _(s,j,m):
    A=V(0,.24,.55); l=j(-14,-32); p=j(V(0,1.055,.29),V(0,.56,.10)); R=pitch(l); c=ribs(p,l,l)[0]; body(s,tuple(p),l,l,l+10,hands=(.18,*(c+R@V(0,.04,.17))[1:]),elbows=(.4,-1,.3),feet=(.15,A[1],A[2]),knees=(.35,.6,1),toes=14,sole=-22,**m); pad(s,V(*p)+R@V(0,.24,-.172),(.15,.36,.034),R); t=V(0,1.72,-.62); k=V(*p)+R@V(0,.52,-.22)
    for x in(-1,1): pad(s,c+V(x*.15,0,0)+R@V(0,.085,.02),(.05,.030,.10),R); post(s,(x*.26,.03,-.70),(x*.26,t[1],t[2]),.024); s.box(s.group(),STEEL,V(x*.26,.02,-.05),(.024,.018,.66)); disc(s,V(x*.12,*(t+unit(t-k)*.20)[1:]),r=.13)
    bar(s,(-.28,*t[1:]),(.28,*t[1:]),.022); d=unit(t-k); post(s,k,t+d*.24,.026); bar(s,(-.16,*(t+d*.20)[1:]),(.16,*(t+d*.20)[1:]),.018); s.box(s.group(),RUBBER,A+pitch(-22)@V(0,-.095,.05),(.28,.012,.19),pitch(-22)); post(s,(0,.03,.62),(0,.16,.62),.03)
@pose('belt-squat',(-66,12))
def _(s,j,m):
    y=.30; p,l,c=j(((0,.93+y,-.02),6,4),((0,.50+y,-.20),30,26)); h=V(.20,1.27,.42); body(s,p,l,c,j(4,6),hands=tuple(h),elbows=(.4,-1,-.2),feet=(.21,.08+y,0),knees=(.45,0,1),toes=20,**m); rod2(s,h,.36,.017)
    for x in(-1,1): post(s,(x*.36,.03,h[2]),(x*.36,h[1]+.02,h[2]),.022); block(s,(x*.25,y/2,.03),(.13,y/2,.21))
    w=V(0,p[1]-.60,p[2]+.16); disc(s,w,(0,1,0),.12,.03); disc(s,w+V(0,.065,0),(0,1,0),.12,.03); R=pitch(l)
    for x in(-1,1): e=V(*p)+R@V(x*.10,.045,.135); s.cone(s.group(),9,w+V(0,.09,0),e,.007,.007)
def split(s,j,m,p0,p1,front,rear,sf=0,sr=50,lean=4,hands=None,el=(.3,0,-1),load=0,**k):
    p=j(p0,p1); q=mid(p,lean,lean); h=V(.225,q[1]-.585,q[2]+.03) if hands is None else q+V(*hands); body(s,p,lean,lean,0,hands=tuple(h),elbows=el,grip=V(0,0,1),feet=two(front,rear),knees=((-.05,.4,1),(0,-1,.7)),toes=(4,4),sole=(sf,sr),**k,**m)
    if load: db(s,h,(0,0,1))
WAIST=(.215,-.34,.10)
@pose('split-squat',(-52,10))
def _(s,j,m): split(s,j,m,(0,.82,-.02),(0,.52,-.02),(-.10,.08,.38),(.10,.17,-.42),hands=WAIST,el=(1,0,-.6))
@pose('db-split-squat',(-52,10))
def _(s,j,m): split(s,j,m,(0,.82,-.02),(0,.52,-.02),(-.10,.08,.38),(.10,.17,-.42),load=1)
@pose('bulgarian-split-squat',(-56,10))
def _(s,j,m): split(s,j,m,(0,.86,.02),(0,.55,-.06),(-.10,.08,.24),(.10,.535,-.62),sr=150,lean=j(8,16),hands=WAIST,el=(1,0,-.6)); pad(s,(0,.415,-.72),(.42,.035,.15)); [(post(s,(x,.03,-.72),(x,.38,-.72)),s.box(s.group(),STEEL,V(x,.015,-.72),(.025,.015,.19))) for x in(-.30,.30)]
@pose('walking-lunge',(-58,10))
def _(s,j,m): split(s,j,m,(0,.93,0),(0,.52,.40),j(V(-.10,.08,0),V(-.10,.08,.80))+V(0,.10*j.bow,0),j(V(.10,.08,0),V(.10,.17,-.02)),sr=j(0,50),load=1)
@pose('reverse-lunge',(-58,10))
def _(s,j,m): split(s,j,m,(0,.93,0),(0,.52,-.38),(-.10,.08,0),j(V(.10,.08,0),V(.10,.17,-.80))+V(0,.08*j.bow,0),sr=j(0,50),load=1)
@pose('step-up',(-52,12))
def _(s,j,m):
    y=.36; t=j.t; p=V(0,.90+(y+.03)*t,-.02+.34*min(1,t*1.5)); q=mid(p,j(12,2),j(12,2)); h=V(.225,q[1]-.585,q[2]+.03); f=j(V(.10,.10,-.12),V(.10,.08+y,.32))+V(0,.10*j.bow,-.16*j.bow); body(s,tuple(p),j(12,2),j(12,2),0,hands=tuple(h),elbows=(.3,0,-1),grip=V(0,0,1),feet=two((-.10,.08+y,.32),f),knees=(.05,.3,1),toes=6,sole=(0,j(18,0)+30*j.bow),**m); db(s,h,(0,0,1)); block(s,(0,y/2,.36),(.26,y/2,.22))
@pose('sissy-squat',(-64,10))
def _(s,j,m):
    a=math.radians(j(2,46)); K=V(0,j(.55,.40),j(.10,.33)); p=K+V(0,math.cos(a),-math.sin(a))*.435; l=-math.degrees(a)*.9; B=V(0,.10,.04); q=mid(p,l,l); hr=V(.24,j(1.12,1.0),.32); body(s,tuple(p),l,l,l*.4,hands=two((-.21,*(V(*p)+pitch(l)@V(0,.05,.10))[1:]),hr),elbows=two((-1,0,-.6),(.3,-1,0)),grip=(V(1,0,0),V(0,1,0)),feet=(.09,j(.14,.17),j(-.07,-.07)),knees=(0,0,1),toes=5,sole=j(35,52),**m); post(s,(.24,.03,.35),(.24,1.75,.35),.022); foot(s,.24,.35,.14,.14)
@pose('reverse-nordic',(-62,10))
def _(s,j,m): a=math.radians(j(0,38)); p=V(0,.085,0)+V(0,math.cos(a),-math.sin(a))*.435; l=-math.degrees(a); c,R=ribs(p,l,l); h=c+R@V(.09,-.15,.26); body(s,tuple(p),l,l,l*.5,hands=tuple(h),elbows=(.5,-1,-.1),**KNEEL,**m); mat(s,(0,-.12),(.30,.45))
@pose('assisted-nordic',(-100,10))
def _(s,j,m):
    a=math.radians(j(2,58)); p=V(0,.085,0)+V(0,math.cos(a),math.sin(a))*.435; l=math.degrees(a); c=mid(p,l,l); t=V(0,1.55,1.22); u=unit(t-c); h=c+u*j(.42,.56)+V(.11,-.04,0); body(s,tuple(p),l,l,l*.7,hands=tuple(h),elbows=(.4,-1,0),**KNEEL,**m); mat(s,(0,-.12),(.30,.45)); post(s,(0,.03,1.26),(0,1.62,1.26),.026); foot(s,0,1.26,.14,.12); roller(s,(0,.165,-.36),.20,.04)
    for x in(-1,1): post(s,(x*.24,.02,-.36),(x*.24,.17,-.36),.016); band(s,(x*h[0],h[1],h[2]),t)

# ---------------- leg machines
def press45(s,j,m,ext,x=.15,so=(0,0),one=0,push=(0,0)):
    a=math.radians(44); d=V(0,math.sin(a),math.cos(a)); p=V(0,.42,-.10); l=-52; A=p+d*ext; o=j(*so); F=-134+o; W=pitch(F); B=A-W@V(0,0,0); foot1=V(x,*A[1:]); ff=two(mir(foot1),(.12,.085,.44)) if one else tuple(foot1); c=mid(p,l,l)
    body(s,tuple(p),l,l,-34,hands=(.26,.40,.0),elbows=(.6,.2,-1),grip=V(0,0,1),feet=ff,knees=((-.2,1,-.3),(.25,1,.3)) if one else (.22,1,-.3),toes=4,sole=(F,0) if one else F,**(right(m) if one else m)); R=pitch(l); pad(s,p+R@V(0,.30,-.165),(.16,.34,.034),R); pad(s,p+V(0,-.155,.02),(.17,.034,.16),pitch(8)); post(s,(0,.05,-.48),p+R@V(0,.42,-.20)); post(s,(0,.04,0),(0,.23,0))
    q=A+pitch(-134)@V(0,-.095,0)+d*j(*push)+pitch(-134)@V(0,0,.03); T=pitch(-44); s.box(s.group(),RUBBER,q,(.26,.20,.014),T); w=q+d*.10
    for z in(-1,1): disc(s,V(z*.24,*w[1:]),r=.14); o2=V(z*.31,.10,.02); e=o2+d*1.35; post(s,o2,e,.022); post(s,(z*.31,.03,e[2]),e,.022); s.box(s.group(),STEEL,V(z*.31,.02,.25),(.022,.018,.80)); s.box(s.group(),STEEL,V(z*.15,.02,-.48),(.17,.018,.022)); s.box(s.group(),STEEL,V(z*.15,.02,0),(.17,.018,.022))
    bar(s,(-.31,*w[1:]),(.31,*w[1:]),.02)
@pose('leg-press',(-62,14))
def _(s,j,m): press45(s,j,m,j(.80,.47),.16)
@pose('narrow-leg-press',(-62,14))
def _(s,j,m): press45(s,j,m,j(.80,.47),.075)
@pose('sl-leg-press',(-62,14))
def _(s,j,m): press45(s,j,m,j(.47,.80),.10,one=1)
@pose('leg-press-calf-raise',(-82,4))
def _(s,j,m): press45(s,j,m,j(.79,.81),.12,(-16,24),push=(-.035,.075))
def shin(s,j,m,a,b,front,one=0,**k):                        # sitting, the shins swing at the knee
    p=(0,.58,0); K=V(.10,.575,.43); f=j.arc(K,.425,a,b); w=j(a,b); g=V(.10,*K[1:])+V(0,-math.cos(math.radians(-6)),math.sin(math.radians(-6)))*.425; F=two(mir(f),g) if one else tuple(f); body(s,p,-10,-10,-4,hands=(.27,.52,.04),elbows=(.6,0,-1),grip=V(0,0,1),feet=F,knees=(0,1,.6),toes=3,sole=(-w,6) if one else -w,**(right(m) if one else m)); seat(s,p,-10,depth=.21,w=.17)
    n=V(0,math.sin(math.radians(w)),math.cos(math.radians(w)))*(.085 if front else -.085); t=V(0,*f[1:])+unit(V(0,*(K-f)[1:]))*.05+n; roller(s,V(-.10 if one else 0,*t[1:]),.10 if one else .19)
    x=.27; bar(s,(x,*K[1:]),(x,*t[1:]),.017); bar(s,(x,*t[1:]),(-.1 if one else .1,*t[1:]),.013); s.rod(s.group(),RUBBER,(x-.03,*K[1:]),(x+.03,*K[1:]),.04); post(s,(x,.03,.18),(x,.55,.40),.020); s.box(s.group(),STEEL,V(.14,.02,.18),(.15,.018,.022)); return K
@pose('leg-extension',(-58,12))
def _(s,j,m): shin(s,j,m,-10,84,1)
@pose('sl-leg-extension',(-58,12))
def _(s,j,m): shin(s,j,m,-10,84,1,1)
@pose('seated-leg-curl',(-72,10))
def _(s,j,m): K=shin(s,j,m,80,-18,0); roller(s,(0,.70,.30),.20,.05); bar(s,(.27,.70,.30),(.27,*K[1:]),.016)
@pose('lying-leg-curl',(-58,14))
def _(s,j,m):
    p=(0,.62,.02); K=V(.09,.60,-.42); f=j.arc(K,.425,-88,-190); w=j(-88,-190); body(s,p,88,86,74,hands=(.22,.42,.52),elbows=(1,-.4,.2),feet=tuple(f),knees=(0,-1,0),toes=2,sole=-w,**m); pad(s,(0,.445,.10),(.17,.035,.50)); d=V(0,-math.cos(math.radians(w)),math.sin(math.radians(w))); n=V(0,math.sin(math.radians(w)),math.cos(math.radians(w)))*-.085; t=V(0,*f[1:])-d*.05+n; roller(s,t); x=.25; bar(s,(x,*K[1:]),(x,*t[1:]),.017); bar(s,(x,*t[1:]),(.1,*t[1:]),.013); s.rod(s.group(),RUBBER,(x-.03,*K[1:]),(x+.03,*K[1:]),.04)
    for z in(-.30,.48): post(s,(0,.04,z),(0,.41,z)); foot(s,0,z,.26)
    post(s,(x,.03,-.30),(x,.58,-.42),.018); s.box(s.group(),STEEL,V(0,.02,.09),(.024,.018,.40)); bar(s,(-.26,.42,.52),(.26,.42,.52)); bar(s,(0,.42,.52),(0,.42,.45))
def standcurl(j,a=-6,b=-100): K=V(-.09,.505,.02); f=j.arc((-.09,*K[1:]),.425,a,b); return K,f,-j(a,b)
@pose('standing-leg-curl',(-100,10))
def _(s,j,m):
    K,f,w=standcurl(j); body(s,(0,.93,-.02),12,10,4,hands=(.18,1.10,.42),elbows=(.4,-1,-.2),grip=V(0,0,1),feet=two(f,(.10,.08,.02)),knees=(0,0,1),toes=(3,8),sole=(w,0),**right(m)); a=math.radians(-w); d=V(0,-math.cos(a),math.sin(a)); n=-V(0,math.sin(a),math.cos(a))*.085; t=f-d*.05+n; roller(s,t,.09,.042); x=-.25; bar(s,(x,*K[1:]),(x,*t[1:]),.017); bar(s,(x,*t[1:]),(-.16,*t[1:]),.013); s.rod(s.group(),RUBBER,(x-.03,*K[1:]),(x+.03,*K[1:]),.04); pad(s,(0,.66,.155),(.17,.10,.03)); post(s,(0,.05,.50),(0,1.30,.50),.03); bar(s,(0,.66,.18),(0,.66,.5),.02); bar(s,(x,*K[1:]),(x,.50,.50),.017); bar(s,(x,.50,.50),(0,.50,.50),.017); foot(s,0,.50); bar(s,(0,1.08,.50),(0,1.08,.36),.016)
    for q in(-1,1): bar(s,(0,1.08,.38),(q*.18,1.08,.38)); bar(s,(q*.18,1.08,.35),(q*.18,1.08,.49))
def holdon(s,m,f,so,p=(0,.93,-.02),l=10,z=.52,stand=.02,knees=(0,0,1)):  # facing a cable post, one leg working
    body(s,p,l,l,3,hands=(.12,1.12,z-.0),elbows=(.4,-1,-.2),grip=V(1,0,0),feet=two(f,(.10,.08,stand)),knees=knees,toes=(3,8),sole=(so,0),**right(m)); q=mast(s,0,z+.18,.14,top=1.75); bar(s,(-.2,1.12,z),(.2,1.12,z)); bar(s,(0,1.12,z),(0,1.12,z+.18)); return q
@pose('cable-leg-curl',(-100,10))
def _(s,j,m): K,f,w=standcurl(j,-14,-98); q=holdon(s,m,f,w); s.rod(s.group(),RUBBER,f+unit(K-f)*.03,f+unit(K-f)*.075,.046); cable(s,f+unit(K-f)*.05,q)
@pose('cable-glute-kickback',(-98,10))
def _(s,j,m): l=j(16,30); p=(0,.92,-.04); f=j.arc((-.088,.92,-.04),.84,4,-42); w=j(4,-42); q=holdon(s,m,f,-w+8,p,l); u=unit(V(-.088,.92,-.04)-f); s.rod(s.group(),RUBBER,f+u*.03,f+u*.075,.046); cable(s,f+u*.05,q)
@pose('cable-hip-abduction',(-156,10))
def _(s,j,m):
    a=math.radians(j(0,34)); f=V(-.088-math.sin(a)*.845,.925-math.cos(a)*.845,j(.05,.03)); body(s,(0,.93,0),0,0,0,tilt=j(0,-3),hands=two((-.215,.95,.05),(.50,1.12,.18)),elbows=two((-1,0,-.6),(.3,-1,-.3)),feet=two(f,(.09,.08,0)),knees=(0,0,1),toes=6,**right(m)); q=mast(s,.80,.10,.14,(-1,0),1.75); bar(s,(.50,1.12,.18),(.78,1.12,.12)); u=unit(V(-.088,.93,0)-f); s.rod(s.group(),RUBBER,f+u*.03,f+u*.075,.046); cable(s,f+u*.05+V(.04,0,.03),q)
@pose('hip-abduction-machine',(-58,16),('Glutes',),())
def _(s,j,m):
    p=(0,.56,-.12); k=j(.105,.36); body(s,p,-14,-14,-4,hands=(.27,.55,.06),elbows=(.6,0,-1),grip=V(0,0,1),feet=(k+.01,.20,.40),knees=(j(0,1.4),1.2,.6),toes=j(2,14),**m)
    pad(s,(0,.42,-.03),(.19,.035,.20)); R=pitch(-14); pad(s,V(0,.88,-.31),(.17,.32,.035),R); post(s,(0,.05,-.10),(0,.39,-.10),.035); post(s,(0,.05,-.36),(0,.62,-.36),.025); s.box(s.group(),STEEL,V(0,.02,-.15),(.30,.02,.04)); s.box(s.group(),STEEL,V(0,.02,.0),(.04,.02,.40))
    for x in(-1,1):
        q=V(x*(k+j(.085,.075)),.52,.28); pad(s,q,(.028,.075,.085),yaw(x*j(0,28))); bar(s,(x*(k+.10),.20,.33),q+V(x*.02,0,.02),.014); bar(s,(x*.27,.44,-.02),(x*.27,.55,-.02)); bar(s,(x*.27,.55,-.05),(x*.27,.55,.14)); bar(s,(x*.17,.42,-.02),(x*.27,.44,-.02)); post(s,(x*(k+.01),.10,.30),(x*(k+.01),.10,.56),.03); post(s,(x*.03,.33,.05),(x*(k+.01),.10,.33),.014); bar(s,(x*(k+.01),.10,.33),(x*(k+.10),.20,.33),.014)
def loop(s,L,w=.035):                                       # a band round both legs
    a,b=V(*mir(L)),V(*L); g=s.group()
    for z in(-.058,.058): s.cone(g,9,a+V(-w,0,z),b+V(w,0,z),.008,.008)
    for q,x in((a,-1),(b,1)): s.cone(g,9,q+V(x*(w+.022),0,0),q+V(x*w,0,.058),.008,.008); s.cone(g,9,q+V(x*(w+.022),0,0),q+V(x*w,0,-.058),.008,.008)
@pose('seated-band-abduction',(-44,14))
def _(s,j,m): k=j(.10,.34); body(s,SIT,-8,-8,0,hands=(.30,.485,-.20),elbows=(.6,.2,-1),feet=(j(.12,.24),.08,.42),knees=(j(0,1.5),1.2,.6),toes=j(4,22),**m); stool(s,-.06,w=.36,d=.20); loop(s,(k-.012,.565,.33),.05)
@pose('band-side-walk',(-26,8))
def _(s,j,m): x=j(.13,.22); p=(j(0,-.10),.74,-.14); f=V(j(-.14,-.40),.08+.06*j.bow,0); body(s,p,22,18,2,hands=(.05,1.12,.26),elbows=(.5,-1,0),feet=two(f,(.16,.08,0)),knees=(.18,0,1),toes=8,**m); a,b=[k+V(0,.055,.035) for k in s.knees]; g=s.group(); [s.cone(g,9,a+V(-.055,0,z),b+V(.055,0,z),.008,.008) for z in(-.062,.062)]; [s.cone(g,9,q+V(x*.082,0,0),q+V(x*.055,0,z),.008,.008) for q,x in((a,-1),(b,1)) for z in(-.062,.062)]
@pose('glute-kickback-machine',(-62,12))
def _(s,j,m):
    p=(0,.86,-.12); l=58; f=j(V(-.10,.42,-.10),V(-.10,.56,-.90)); body(s,p,l,l,38,hands=(.20,.86,.42),elbows=(.5,-1,-.2),grip=V(1,0,0),feet=two(f,(.10,.08,-.08)),knees=((0,-.5,1),(0,0,1)),toes=(3,8),sole=(j(48,72),0),**right(m)); A=pitch(l); q=V(*p)+A@V(0,.30,.168); pad(s,q,(.14,.20,.034),A); post(s,(0,.05,.50),q+A@V(0,.05,.05),.026); foot(s,0,.50); s.box(s.group(),STEEL,V(0,.02,.0),(.026,.02,.52)); foot(s,0,-.50); bar(s,(-.24,.86,.42),(.24,.86,.42)); bar(s,(0,.86,.42),(0,.70,.42)); W=pitch(j(48,72)); k=f+W@V(0,-.095,.04); s.box(s.group(),RUBBER,k,(.09,.012,.15),W); t=V(-.25,.62,.30); e=V(-.25,*k[1:]); bar(s,t,e,.018); bar(s,e,k,.016); s.rod(s.group(),RUBBER,t-V(.03,0,0),t+V(.03,0,0),.036); bar(s,t,(0,.62,.42),.017)

# ---------------- calves
def tip(B,so): return V(0,*(np.array(B,float)-pitch(so)@V(0,-.078,.10))[1:])     # the ankle, when the ball of the foot stays at B
def calf(s,j,m,y=.16,x=.10,hands=(.22,None,.03),el=(.3,0,-1),one=0,lean=1,**k):
    so=j(-20,38); a=tip((0,y,.10),so); p=V(0,a[1]+.85,a[2]*.5-.0); q=mid(p,lean,lean); h=hands if hands[1] is not None else (hands[0],q[1]-.585,q[2]+hands[2]); body(s,tuple(p),lean,lean,0,hands=h if not isinstance(h[0],tuple) else h,elbows=el,feet=two((-.09,*a[1:]),(.09,a[1]+.17,a[2]-.24)) if one else (x,*a[1:]),knees=(0,0,1),toes=4,sole=(so,60) if one else so,**k,**(right(m) if one else m)); return p,q,h
@pose('bw-calf-raise',(-118,10))
def _(s,j,m): calf(s,j,m,hands=(.17,1.12,.42),el=(.4,-1,-.2)); block(s,(0,.08,.21),(.24,.08,.15)); rod2(s,(0,1.12,.42),.26,.017); [post(s,(x,.03,.42),(x,1.14,.42),.022) for x in(-.26,.26)]
@pose('db-calf-raise',(-118,10))
def _(s,j,m): p,q,h=calf(s,j,m,grip=V(0,0,1)); block(s,(0,.08,.21),(.24,.08,.15)); db(s,h,(0,0,1))
def slcalf(s,j,m,d):
    so=j(-20,38); a=tip((0,.16,.10),so); y=a[1]+.85; q=mid((0,y,a[2]*.5),1,1); h=V(-.225,q[1]-.585,q[2]+.03); calf(s,j,m,hands=two(h,(.20,1.12,.42)),el=two((-.3,0,-1),(.3,-1,-.2)),one=1,grip=(V(0,0,1),V(0,1,0))); block(s,(0,.08,.21),(.24,.08,.15)); post(s,(.20,.03,.45),(.20,1.70,.45),.022); foot(s,.20,.45,.12,.12)
    if d: dumbbell(s,h,(0,0,1))
@pose('sl-calf-raise',(-112,10))
def _(s,j,m): slcalf(s,j,m,0)
@pose('sl-db-calf-raise',(-112,10))
def _(s,j,m): slcalf(s,j,m,1)
@pose('smith-calf-raise',(-122,10))
def _(s,j,m):
    a=tip((0,.16,.10),j(-20,38)); p=(0,a[1]+.85,a[2]*.5); b=rack(p,1,1,(0,.052,-.078)); calf(s,j,m,hands=at(b,.29),el=(.25,-1,-.3)); block(s,(0,.08,.21),(.24,.08,.15)); barbell(s,b); smith(s,b[1],b[2],2.12)
@pose('standing-calf-machine',(-118,10))
def _(s,j,m):
    a=tip((0,.16,.10),j(-20,38)); p=(0,a[1]+.85,a[2]*.5); q=mid(p,1,1); calf(s,j,m,hands=(.17,q[1]-.02,q[2]+.27),el=(.3,-1,0),grip=V(0,0,1)); block(s,(0,.08,.21),(.24,.08,.15)); mast(s,0,.72,1.0,top=1.85); t=V(0,1.42,.66)
    for x in(-1,1): k=V(x*.15,q[1]+.105,q[2]+.05); pad(s,k,(.05,.030,.13)); bar(s,k+V(0,.02,.05),(x*.15,q[1]+.10,.40),.017); bar(s,(x*.15,q[1]+.10,.40),t,.017)
def seatcalf(s,j,m,y,hands,el,**k):
    so=j(-18,34); a=tip((0,y,.52),so); p=(0,.60,0); body(s,p,0,0,2,hands=hands(a),elbows=el,feet=(.10,*a[1:]),knees=(0,1,.8),toes=4,sole=so,**k,**m); return a
@pose('seated-calf-machine',(-100,10))
def _(s,j,m):
    a=seatcalf(s,j,m,.18,lambda a:(.11,a[1]+.62,.50),(.5,-1,-.2),grip=V(0,1,0)); stool(s,0,.46); y=a[1]+.425+.115; pad(s,(0,y,.36),(.21,.034,.075)); f=V(0,.42,.95); block(s,(0,.09,.60),(.22,.09,.11))
    for x in(-1,1): bar(s,(x*.17,y+.03,.38),(x*.17,f[1],f[2]),.017); post(s,(x*.17,.03,f[2]),(x*.17,f[1]+.02,f[2]),.022); k=V(x*.17,y+.03,.38)*.45+V(x*.17,f[1],f[2])*.55; disc(s,k+V(x*.06,0,0),r=.12); bar(s,(x*.11,y,.42),(x*.11,a[1]+.68,.50),.013)
    s.box(s.group(),STEEL,V(0,.02,.45),(.026,.018,.52)); foot(s,0,f[2])
@pose('seated-db-calf-raise',(-104,10))
def _(s,j,m): a=seatcalf(s,j,m,.12,lambda a:(.12,a[1]+.425+.125,.34),(.6,-.3,-1)); stool(s,0,.46); block(s,(0,.06,.62),(.22,.06,.13)); [dumbbell(s,(x*.115,a[1]+.55,.34),(0,0,1)) for x in(-1,1)]

# ---------------- bridges and thrusts
def bridge(s,j,m,up=.20,feet=(.11,.08,.44),hands=(.27,.06,-.02),knees=(.05,1,.2),el=(.6,-.2,.2),p0=(0,.15,.03),toes=6,sole=0,follow=0,help=0):
    S=V(0,.135,-.41); y=j(.15,.15+up); a=math.asin(min(1,(y-.135)/.44)); p=S+V(0,math.sin(a),math.cos(a))*.44; l=-90-math.degrees(a); body(s,tuple(p),l,l+j(0,4),-84,hands=hands(p,pitch(l)) if callable(hands) else hands,elbows=el,feet=feet(p) if callable(feet) else feet,knees=knees,toes=toes,sole=sole,**m); return p,pitch(l)
@pose('glute-bridge',(-82,8))
def _(s,j,m): bridge(s,j,m); mat(s,(0,-.08),(.34,.88))
@pose('db-glute-bridge',(-82,8))
def _(s,j,m): p,R=bridge(s,j,m,hands=lambda p,R:(.075,*(p+R@V(0,.03,.175))[1:]),el=(1,.2,-.4)); o=p+R@V(0,.03,.175); mat(s,(0,-.08),(.34,.88)); dumbbell(s,o,n=.12)
@pose('sl-glute-bridge',(-82,8))
def _(s,j,m): bridge(s,j,right(m),feet=lambda p:two((-.09,.08,.40),p+V(.09,j(.45,.42),j(.60,.62))),knees=((0,1,.2),(0,1,-.5)),sole=(0,-60)); mat(s,(0,-.08),(.34,.88))
@pose('frog-pump',(-84,7))
def _(s,j,m): bridge(s,j,m,up=.19,feet=(.055,.115,.36),knees=(1,.35,0),toes=-20,sole=0); mat(s,(0,-.10),(.44,.86))
@pose('swiss-ball-leg-curl',(-72,12))
def _(s,j,m):
    z=j(.80,.36); so=j(-60,-10); S=V(0,.135,-.45); a=math.radians(j(24,44)); p=S+V(0,math.sin(a),math.cos(a))*.44; l=-90-math.degrees(a); body(s,tuple(p),l,l+4,-84,hands=(.32,.06,-.05),elbows=(.6,-.2,.2),feet=(.09,.575,z),knees=(.05,1,-.1),toes=5,sole=so,**m); s.ell(s.group(),RUBBER,V(0,.27,z+.02),np.eye(3),(.27,.27,.27)); mat(s,(0,-.02),(.34,.98))
def thrust(s,j,m,hands=None,feet=(.13,.08,.42),knees=(.1,1,.3),rackless=1,low=-50,el=(.7,.2,-.4),sole=0,off=.20):
    S=V(0,.56,-.44); l=j(low,-93); p=S-pitch(l)@V(0,.44,0); R=pitch(l); o=p+R@V(0,.0,off); body(s,tuple(p),l,l+j(0,3),j(-30,-70),hands=(hands[0],*(o+R@V(*hands))[1:]) if hands else (.24,*(p+R@V(0,.03,.13))[1:]),elbows=el,feet=feet(p) if callable(feet) else feet,knees=knees,toes=6,sole=sole,**m); pad(s,(0,.375,-.50),(.42,.035,.15))
    for x in(-.30,.30): post(s,(x,.03,-.50),(x,.35,-.50)); s.box(s.group(),STEEL,V(x,.015,-.50),(.025,.015,.19))
    return p,R,o
@pose('barbell-hip-thrust',(-80,8))
def _(s,j,m): p,R,o=thrust(s,j,m,(.27,0,0),off=.155); barbell(s,(0,*o[1:]),r=.135)
@pose('smith-hip-thrust',(-80,8))
def _(s,j,m): p,R,o=thrust(s,j,m,(.27,0,0),off=.155); barbell(s,(0,*o[1:]),r=.135); [(post(s,(x,.03,.0),(x,1.35,.0),.017),feet_(s,x)) for x in(-.38,.38)]; bar(s,(-.38,1.35,0),(.38,1.35,0),.017); [s.box(s.group(),STEEL,V(x,o[1],o[2]*.5),(.028,.032,abs(o[2])*.5+.03)) for x in(-.38,.38)]
feet_=lambda s,x:s.box(s.group(),STEEL,V(x,.015,0),(.03,.015,.18),r=.006)
@pose('db-hip-thrust',(-82,8))
def _(s,j,m): p,R,o=thrust(s,j,m,(.075,0,0),off=.175); dumbbell(s,(0,*o[1:]),n=.12)
@pose('sl-hip-thrust',(-82,8))
def _(s,j,m): thrust(s,j,right(m),feet=lambda p:two((-.09,.08,.42),p+V(.09,j(.32,.42),j(.66,.40))),knees=((0,1,.3),(0,1,-.2)),sole=(0,j(-55,-20)))
@pose('hip-thrust-machine',(-74,10))
def _(s,j,m):
    p,R,o=thrust(s,j,m,(.30,0,0),off=.165); roller(s,(0,*o[1:]),.22,.05); f=V(0,.30,.95)
    for x in(-1,1): e=V(x*.36,*o[1:]); a=V(x*.36,*f[1:]); bar(s,a,e,.018); bar(s,e,(x*.2,*o[1:]),.016); post(s,(x*.36,.03,f[2]),(x*.36,f[1]+.02,f[2]),.022); disc(s,e*.65+a*.35+V(x*.05,0,0),r=.13); s.box(s.group(),STEEL,V(x*.36,.02,.22),(.022,.018,.74))
    s.box(s.group(),STEEL,V(0,.02,.95),(.36,.018,.022))

# ---------------- on the floor, and the core
QUAD=(0,.52,-.12)
def allfours(s,m,hands,feet,knees,sole,l=78,p=QUAD): body(s,p,l,l,60,hands=hands,elbows=(.3,.2,-1),feet=feet,knees=knees,toes=2,sole=sole,**m); mat(s,(0,-.05),(.32,.85))
HANDS=(.18,.06,.33)
@pose('bird-dog',(-66,12))
def _(s,j,m): c=mid(QUAD,78,78); h=j.swing((0,c[1],c[2]),(.18,.06-c[1],.33-c[2]),(.176,.05,.590)); f=j(V(-.09,.085,-.54),V(-.09,.56,-.97)); allfours(s,m,two((-.18,.06,.33),h),two(f,(.09,.085,-.54)),((0,-1,.2),(0,-1,.6)),(j(165,100),165))
@pose('banded-kickback',(-66,12))
def _(s,j,m): f=j(V(-.09,.085,-.54),V(-.09,.80,-.90)); allfours(s,m,HANDS,two(f,(.09,.085,-.54)),((0,-1,.2),(0,-1,.6)),(j(165,122),165)); [band(s,(x*.18,.05,.35),f+V(x*.035,-.05,.02)) for x in(-1,1)]
@pose('push-up',(-52,7))
def _(s,j,m): y=j(.62,.27); a=math.asin((y-.14)/1.30); p=V(0,.14,-1.0)+V(0,math.sin(a),math.cos(a))*.862; l=90-math.degrees(a); z=.29; body(s,tuple(p),l,l,l-14,hands=(.25,.055,z),elbows=(1,.35,-.6),feet=(.08,.14,-1.0),knees=(0,-1,0),toes=2,sole=62,**m); mat(s,(0,-.32),(.36,.98))
@pose('side-lying-leg-raise',(76,14))
def _(s,j,m):
    a=math.radians(j(2,38)); W=np.column_stack([V(0,-1,0),V(0,0,-1),V(1,0,0)]); f=V(0,.263+math.sin(a)*.845,math.cos(a)*.845)
    body(s,(0,.175,0),-90,-90,-90,rolled=-90,hands=((.10,.055,-.70),(.20,.060,-.20)),elbows=((1,.1,-.2),(.4,1,.3)),feet=two((0,.095,.845),f),knees=(1,0,.0),toes=0,sole=(W,pitch(-math.degrees(a))@W),**dict(m,only=1)); mat(s,(.06,0),(.30,1.0))
@pose('dead-bug',(-74,12))
def _(s,j,m):
    p=(0,.150,0); c=mid(p,-90,-90); h=j.arc((-.176,c[1],c[2]),.59,180,262); body(s,p,-90,-90,-88,hands=two(h,(.176,c[1]+.59,c[2])),elbows=(.2,0,1),feet=two((-.09,.58,.50),j(V(.09,.58,.50),V(.09,.20,.85))),knees=(0,1,-.2),toes=3,sole=(-60,j(-60,-60)),**m); mat(s,(0,-.05),(.34,1.0))
@pose('bicycle-crunch',(-58,16))
def _(s,j,m):
    x=j(-1,1); p=(0,.145,0); l,c=-88,-52; q,R=ribs(p,l,c); T=R@yaw(x*30); h=q+T@V(.15,.22,-.02); hr=q+T@V(-.15,.22,-.02); near=V(0,.47,.40); far=V(0,.26,.84); t=(1+x)/2; r=near*t+far*(1-t); f=near*(1-t)+far*t; body(s,p,l,c,-46,twist=x*30,hands=two(hr,h),elbows=two(T@V(-1,-.1,.35),T@V(1,-.1,.35)),feet=two(r+V(-.09,0,0),f+V(.09,0,0)),knees=(.1,1,-.2),toes=4,sole=(-40+0*t,-40),**m); mat(s,(0,.02),(.34,.98))
@pose('decline-crunch',(-56,14))
def _(s,j,m):
    p=(0,.70,.12); l=-112; c=j(-112,-50); q,R=ribs(p,l+j(0,14),c); h=q+R@V(.09,-.06,.17); body(s,p,l+j(0,14),c,c+8,hands=tuple(h),elbows=tuple(R@V(1,-1,.2)),feet=(.13,.40,.64),knees=(.1,1,.8),toes=6,sole=10,**m); A=pitch(l); k=V(*p)+A@V(0,.24,-.150); pad(s,k,(.135,.42,.035),A); post(s,(0,.05,.18),(0,.55,.18)); post(s,(0,.05,-.42),(0,.33,-.42)); foot(s,0,.18); foot(s,0,-.42); s.box(s.group(),STEEL,V(0,.03,-.12),(.02,.015,.30)); post(s,(0,.50,.18),(0,.55,.52),.016); post(s,(0,.55,.52),(0,.36,.56),.014)
    for y,z in((.60,.53),(.42,.735)): s.rod(s.group(),PAD,(-.21,y,z),(.21,y,z),.042,.012)
    post(s,(0,.36,.56),(0,.42,.735),.014)
@pose('machine-crunch',(-62,12))
def _(s,j,m):
    l,c=j((-2,-4),(16,58)); q,R=ribs(SIT,l,c); h=q+R@V(.17,.05,.20); body(s,SIT,l,c,c*.9+4,hands=tuple(h),elbows=tuple(R@V(.4,-1,.2)),feet=(.13,.12,.46),knees=(.1,1,.8),toes=6,**m); seat(s,l=0,back=0); t=V(0,.86,-.34); post(s,(0,.05,-.36),(0,.88,-.35),.028)
    for x in(-1,1): g=V(x*.24,h[1],h[2]); u=V(x*.24,*(q+R@V(0,.10,-.10))[1:]); bar(s,(x*.24,*t[1:]),u,.017); bar(s,u,g,.015); bar(s,g,(x*h[0],h[1],h[2]),.015)
    bar(s,(-.24,*t[1:]),(.24,*t[1:]),.018); pad(s,q+R@V(0,-.0,-.165),(.15,.09,.03),R); roller(s,(0,.215,.44),.18,.036); post(s,(0,.04,.55),(0,.20,.47),.018); s.box(s.group(),STEEL,V(0,.02,.33),(.024,.018,.24))
@pose('reverse-crunch-bench',(-64,14))
def _(s,j,m):
    a=j(0,38); l,c=-90-a*1.5,-90-a*.35; p=V(0,.565,-.40)-ribs((0,0,0),l,c)[0]; f=j(V(.08,.985,.46),V(.08,1.30,.02)); body(s,tuple(p),l,c,-88,hands=(.17,.58,-.86),elbows=(.8,.6,0),grip=V(0,0,1),feet=tuple(f),knees=j((0,1,.2),(0,.4,-1)),toes=4,sole=j(-60,-130),**m); bench(s,-.92,.30,.45,.15)
@pose('captains-chair',(-56,10))
def _(s,j,m):
    p=j((0,1.03,0),(0,1.05,.05)); l=j(0,-16); c=mid(p,l,-2); e=V(.255,1.185,.01); h=e+V(.0,.03,.322); f=j(V(.08,p[1]-.845,-.02),V(.08,.80,.42)); body(s,p,l,-2,2,hands=tuple(h),elbows=(.35,-1,-.2),grip=V(0,1,0),shrug=.03,feet=tuple(f),knees=(0,.5,1),toes=4,sole=j(30,10),**m); pad(s,(0,1.32,-.17),(.15,.26,.034))
    for x in(-1,1): pad(s,(x*.265,1.115,.13),(.055,.03,.19)); bar(s,(x*.265,1.10,.32),(x*.265,1.10,-.28),.018); bar(s,(x*.265,1.09,.30),(x*.255,1.29,.335),.014); post(s,(x*.30,.03,-.28),(x*.30,1.62,-.28),.026); s.box(s.group(),STEEL,V(x*.30,.02,.02),(.026,.018,.34))
    for y in(.03,1.32): bar(s,(-.30,y,-.28),(.30,y,-.28),.02)
