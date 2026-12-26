"""The figure in the exercise pictures: a body posed from a few points, and the kit around it.
Each part is a simple solid. render.cpp melts the parts of one group together and draws the result.
Metres. The figure faces +z, up is +y, its left is +x. Angles in degrees; a positive pitch leans forwards."""
import numpy as np, math
V=lambda *a:np.array(a,float)
def unit(a): return a/(np.linalg.norm(a)+1e-12)
def pitch(d): c,s=math.cos(math.radians(d)),math.sin(math.radians(d)); return np.array([[1,0,0],[0,c,-s],[0,s,c]])     # +y tips towards +z
def yaw(d): c,s=math.cos(math.radians(d)),math.sin(math.radians(d)); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def roll(d): c,s=math.cos(math.radians(d)),math.sin(math.radians(d)); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def frame(axis,front):                                   # columns: side, along, front
    y=unit(axis); z=unit(front-y*(front@y)); return np.column_stack([np.cross(y,z),y,z])
SKIN,CLOTH,SHOE,STEEL,PAD,RUBBER,MAT=0,1,2,3,4,5,6
THIGH,SHIN,UPPER,FORE=.435,.425,.285,.325
class Scene:
    def __init__(s): s.p=[]; s.t=[]; s.d=[]; s.g=0; s.pts=[]
    def group(s): s.g+=1; return s.g-1
    def _add(s,typ,g,mat,k,a,rest,clips,r):
        s.p.append((g,'prim %d %d %d %.4f %s %s %d %s'%(typ,g,mat,k,f3(a),rest,len(clips),' '.join('%s %.5f'%(f3(n),d) for n,d in clips)))); s.pts.append((np.array(a),r))
    def cone(s,g,mat,a,b,r1,r2,k=0,clips=()): s._add(0,g,mat,k,a,'%s %.4f %.4f'%(f3(b),r1,r2),clips,r1); s.pts.append((np.array(b),r2))
    def ell(s,g,mat,c,R,h,k=0,clips=()): s._add(1,g,mat,k,c,'%s %s %s %s 0'%(f3(R[:,0]),f3(R[:,1]),f3(R[:,2]),f3(h)),clips,min(h))
    def box(s,g,mat,c,h,R=np.eye(3),r=.006,k=0): s._add(2,g,mat,k,c,'%s %s %s %s %.4f'%(f3(R[:,0]),f3(R[:,1]),f3(R[:,2]),f3(h),r),(),0); s.pts+=[(c+R@(np.array(h)*V(i,j,l)),0) for i in(-1,1) for j in(-1,1) for l in(-1,1)]
    def rod(s,g,mat,a,b,r,edge=.003):                    # a cylinder from a to b
        a,b=np.array(a,float),np.array(b,float); z=unit(b-a); x=unit(np.cross(z,V(0,1,0) if abs(z[1])<.9 else V(1,0,0))); y=np.cross(z,x); s._add(3,g,mat,0,(a+b)/2,'%s %s %s %s %.4f'%(f3(x),f3(y),f3(z),f3((r,r,np.linalg.norm(b-a)/2)),edge),(),r); s.pts+=[(a,r),(b,r)]; return x,y,z
    def tint(s,main,c,R,h,w=1,soft=.35): s.t.append('tint %d %.3f %.3f %s %s %s %s %s'%(0 if main else 1,w,soft,f3(c),f3(R[:,0]),f3(R[:,1]),f3(R[:,2]),f3(h)))
    def decal(s,kind,col,o,u,v,n,size,hh): s.d.append('decal %d %d %s %s %s %s %.4f %.4f'%(kind,col,f3(o),f3(u),f3(v),f3(n),size,hh))
    def text(s,cam): return '\n'.join([cam]+[l for _,l in sorted(s.p,key=lambda q:q[0])]+s.t+s.d)+'\n'
f3=lambda a:'%.5f %.5f %.5f'%tuple(a)
def bend(root,end,l1,l2,pole):                           # where the elbow or knee goes
    d=end-root; n=np.linalg.norm(d); m=min(n,(l1+l2)*.9995); u=d/n; x=(l1*l1-l2*l2+m*m)/(2*m); h=math.sqrt(max(l1*l1-x*x,0)); q=unit(pole-u*(pole@u)); return root+u*x+q*h,root+u*m
pair=lambda v:(V(-v[0],v[1],v[2]),V(*v)) if np.ndim(v[0])==0 else (np.array(v[0],float),np.array(v[1],float))
def body(s,pelvis,lean=0,chest=None,head=None,hands=None,elbows=(.3,-.2,-1),feet=(.11,.08,0),knees=(.25,0,1),toes=12,sole=0,main=(),help=(),twist=0,shrug=0,grip=None,turn=0,flick=None,rolled=0,tilt=0,only=0):
    """pelvis: middle of the hips. lean, chest, head: pitch of the pelvis, ribs and head. hands: middle of the fists. A pair of points is
    given for the figure's left and mirrored, or as a tuple (right, left). shrug: how far the shoulders rise. turn: the whole pelvis, sideways.
    rolled: the whole body about its own length, for lying on one side. tilt: leaning sideways.
    only: -1 or 1 when just the right or left arm or leg is doing the work.
    flick: which way the fists point when the wrists bend."""
    chest=lean if chest is None else chest; head=chest*.6 if head is None else head
    Y=yaw(turn)@roll(tilt); Z=yaw(rolled); Rp=Y@pitch(lean)@Z; Rm=Y@pitch((lean+chest)/2)@Z@yaw(twist*.5); Rc=Y@pitch(chest)@Z@yaw(twist); Rh=Y@pitch(head)@Z@yaw(twist*.4); P=np.array(pelvis,float)
    waist=P+Rp@V(0,.115,0); mid=waist+Rm@V(0,.075,0); C=mid+Rm@V(0,.05,0)+Rc@V(0,.10,0)
    legs=bool({'Quads','Glutes','Hamstrings'}&set(main+help)); white=1 if legs else 0
    # torso
    g=s.group(); e=lambda c,h,k=.05,R=Rc,o=C:s.ell(g,SKIN,o+R@V(*c),R,h,k)
    e((0,.0,-.008),(.150,.185,.108),0); e((0,.115,-.02),(.165,.085,.085),.06); e((0,-.0,0),(.128,.125,.088),.07,Rm,mid); s.ell(g,SKIN,P+Rp@V(0,.045,0),Rp,(.150,.11,.10),.06)
    neck=C+Rc@V(0,.205,-.022); skull=neck+Rh@V(0,.163,.022)
    for x in(-1,1):
        e((x*.074,.074,.046),(.092,.076,.046),.055); e((x*.112,-.02,-.030),(.058,.155,.070),.04); e((x*.070,.085,-.072),(.068,.095,.042),.018); e((x*.034,-.085,-.078),(.026,.15,.028),.022)
        for j in range(3): e((x*.031,.052-j*.052,.076),(.031,.026,.017),.014,Rm,mid)
        e((x*.095,-.01,.03),(.034,.10,.055),.03,Rm,mid)
        s.cone(g,SKIN,neck+Rh@V(x*.018,.02,-.004),C+Rc@V(x*.158,.142+shrug*.8,-.018),.050,.046,.05)
    s.cone(g,SKIN,neck+Rc@V(0,-.04,0),skull+Rh@V(0,-.05,-.012),.058,.050,.03)
    s.ell(g,SKIN,skull,Rh,(.083,.114,.100),.03); s.ell(g,SKIN,skull+Rh@V(0,-.068,.022),Rh,(.057,.058,.070),.04); s.cone(g,SKIN,skull+Rh@V(0,.002,.096),skull+Rh@V(0,-.032,.110),.007,.0125,.016)
    for x in(-1,1): s.ell(g,SKIN,skull+Rh@V(x*.082,-.014,-.006),Rh@yaw(x*-14),(.009,.028,.017),.004)
    for main_,M in((True,main),(False,help)):
        t=lambda c,h,R=Rc,o=C,**k:s.tint(main_,o+R@V(*c),R,h,**k)
        if 'Chest' in M:
            for x in(-1,1): t((x*.080,.080,.075),(.125,.092,.080))
        if 'Back' in M: t((0,.0,-.10),(.21,.265,.110),soft=.3)
        if 'Lower back' in M: t((0,-.02,-.10),(.10,.13,.08),Rm,mid)
        if 'Core' in M: t((0,-.01,.09),(.088,.135,.075),Rm,mid)
        if 'Traps' in M:
            for x in(-1,1): t((x*.075,.165+shrug*.5,-.03),(.095,.065,.085))
            t((0,.10,-.10),(.10,.13,.06))
    # arms
    H=pair(hands) if hands is not None else pair((.20,.75,.02)); E=pair(elbows); K=pair(knees); F=pair(feet)
    grip=grip if grip is not None else V(1,0,0)
    s.wrists=[]; s.knees=[]
    for i,x in enumerate((-1,1)):
        g=s.group(); sh=C+Rc@V(x*.176,.112+shrug,-.012); el,hd=bend(sh,H[i],UPPER,FORE,E[i]); up=unit(el-sh); fo=unit(hd-el)
        flex=fo-up*(fo@up); flex=flex if np.linalg.norm(flex)>.12 else -(E[i]-up*(E[i]@up)); A=frame(-up,flex); B=frame(-fo,np.cross(np.cross(up,fo) if np.linalg.norm(np.cross(up,fo))>.12 else A[:,0],fo))
        s.ell(g,SKIN,sh+up*.022,A,(.062,.082,.064)); s.cone(g,SKIN,sh+up*.03,el,.046,.038,.03)
        s.ell(g,SKIN,sh+up*.155+A@V(0,0,.017),A,(.036,.085,.036),.02); s.ell(g,SKIN,sh+up*.145+A@V(0,0,-.020),A,(.040,.095,.036),.02)
        wr=el+fo*(FORE-.075); s.cone(g,SKIN,el,wr,.037,.027,.03); s.ell(g,SKIN,el+fo*.085,A,(.040,.085,.038),.04)
        if flick is not None: hd=wr+unit(np.array(flick,float))*.082
        s.cone(g,SKIN,wr,hd-fo*.01,.026,.030,.015); G=grip if not isinstance(grip,tuple) else grip[i]; s.cone(g,SKIN,hd-unit(G)*.020,hd+unit(G)*.020,.040,.040,.018); s.wrists.append(wr)
        for m,M in((True,main),(False,help)) if only in(0,x) else ():
            t=lambda o,h,R=A,**k:s.tint(m,o,R,h,**k)
            if 'Shoulders' in M: t(sh+up*.02,(.085,.095,.085),soft=.3)
            if 'Rear shoulders' in M: t(sh+up*.02+Rc@V(0,0,-.06),(.075,.085,.065),Rc,soft=.3)
            if 'Biceps' in M: t(sh+up*.165+A@V(0,0,.045),(.06,.105,.05))
            if 'Triceps' in M: t(sh+up*.165+A@V(0,0,-.045),(.06,.125,.05))
            if 'Forearms' in M: t(el+fo*.10,(.065,.125,.065),B)
    # legs, shorts and shoes
    clipw=(Rp[:,1],float(Rp[:,1]@(P+Rp@V(0,.098,0))))
    for i,x in enumerate((-1,1)):
        g=s.group(); hip=P+Rp@V(x*.088,-.01,0); kn,an=bend(hip,F[i],THIGH,SHIN,K[i]); th=unit(kn-hip); sn=unit(an-kn); T=frame(-th,K[i] if np.linalg.norm(np.cross(th,sn))<.12 else -(sn-th*(sn@th))); Q=frame(-sn,T[:,2] if abs(T[:,2]@sn)<.8 else th)
        parts=[('c',hip+th*.02,kn-th*.02,.086,.054,.03),('e',hip+th*.21+T@V(0,0,.024),T,(.066,.150,.060),.03),('e',hip+th*.23+T@V(0,0,-.026),T,(.062,.145,.052),.03)]
        for q in parts:
            if q[0]=='c': s.cone(g,SKIN,*q[1:5],q[5])
            else: s.ell(g,SKIN,*q[1:4],q[4])
        s.ell(g,SKIN,kn+T@V(0,0,.004),Q,(.050,.058,.054),.03); s.cone(g,SKIN,kn,an,.046,.030,.03); s.ell(g,SKIN,kn+sn*.13+Q@V(0,0,-.022),Q,(.044,.100,.043),.03); s.ell(g,SKIN,kn+sn*.14+Q@V(0,0,.010),Q,(.034,.12,.030),.03)
        # shorts: the same thigh, a little larger, cut at the hem, joined to the hips
        g=s.group(); hem=(th,float(th@(hip+th*.325))); I=.016; hipc=lambda c,h,k:s.ell(g,CLOTH,P+Rp@V(*c),Rp,h,k,(clipw,))
        hipc((0,.035,0),(.166,.118,.112),0); hipc((0,.085,0),(.151,.07,.106),.04)
        for y in(-1,1): hipc((y*.066,-.022,-.062),(.080,.092,.078),.018)
        s.cone(g,CLOTH,hip+th*.02,kn-th*.02,.090+I,.056+I,.045,(hem,)); s.ell(g,CLOTH,hip+th*.21+T@V(0,0,.024),T,(.072+I,.155,.062+I),.03,(hem,)); s.ell(g,CLOTH,hip+th*.23+T@V(0,0,-.026),T,(.068+I,.150,.054+I),.03,(hem,))
        out=T[:,0]*(1 if T[:,0]@Rp[:,0]*x>0 else -1)
        n=unit(out+T[:,2]*.12); s.decal(2,white,hip-th*.055,np.cross(th,n),th,n,.365,0)
        n=unit(out*.80+T[:,2]*.60); u=np.cross(-th,n); s.decal(1,white,hip+th*.215+n*.06,u,-th,n,.040,.04)
        s.knees.append(kn)
        for m,M in((True,main),(False,help)) if only in(0,x) else ():
            t=lambda o,h,R=T,**k:s.tint(m,o,R,h,**k)
            if 'Quads' in M: t(hip+th*.27+T@V(0,0,.055),(.085,.175,.065))
            if 'Hamstrings' in M: t(hip+th*.31+T@V(0,0,-.055),(.085,.185,.065))
            if 'Inner thighs' in M: t(hip+th*.20-out*.07,(.058,.20,.085))
            if 'Glutes' in M: t(P+Rp@V(x*.07,-.02,-.085),(.095,.105,.085),Rp); t(P+Rp@V(x*.165,-.012,-.022),(.060,.100,.080),Rp)
            if 'Calves' in M: t(kn+sn*.14+Q@V(0,0,-.05),(.06,.13,.055),Q)
        # shoe
        g=s.group(); to=toes if not isinstance(toes,tuple) else toes[i]; so=sole if not isinstance(sole,tuple) else sole[i]
        W=so if isinstance(so,np.ndarray) else yaw(turn)@yaw(x*to)@pitch(so); a=an+W@V(0,-.030,-.025); b=an+W@V(0,-.046,.150); cl=(-W[:,1],float(-W[:,1]@(an+W@V(0,-.080,0))))
        s.cone(g,SHOE,an-sn*.040,an+W@V(0,-.02,0),.041,.048,.02,()); s.cone(g,SHOE,a,b,.056,.041,.035,(cl,)); s.ell(g,SHOE,an+W@V(0,-.046,.115),W,(.054,.040,.090),.02,(cl,)); s.decal(3,0,an+W@V(0,-.080,.05),W[:,0],W[:,1],W[:,2],.05,.020)
    s.C=C; s.Rc=Rc; s.P=P; s.Rp=Rp
    return s
# ---------------- kit
def barbell(s,c,half=.55,r=.205,axis=(1,0,0),gap=.48):
    c=np.array(c,float); ax=unit(np.array(axis,float)); g=s.group(); s.rod(g,STEEL,c-ax*half,c+ax*half,.0125)
    for x in(-1,1):
        o=c+ax*x*gap; g=s.group(); s.rod(g,RUBBER,o-ax*.024,o+ax*.024,r,.010); g=s.group(); s.rod(g,STEEL,o-ax*.045,o+ax*.045,.026); up=V(0,1,0); u=unit(np.cross(up,ax)); s.decal(0,0,o,u,np.cross(ax,u),ax,r,.04)
def dumbbell(s,c,axis=(1,0,0),r=.052,n=.068):
    c=np.array(c,float); ax=unit(np.array(axis,float)); g=s.group(); s.rod(g,STEEL,c-ax*(n+.05),c+ax*(n+.05),.013)
    for x in(-1,1):
        o=c+ax*x*(n+.030); g=s.group(); s.rod(g,RUBBER,o-ax*.030,o+ax*.030,r,.008); up=V(0,1,0) if abs(ax[1])<.9 else V(0,0,1); u=unit(np.cross(up,ax)); s.decal(4,0,o,u,np.cross(ax,u),ax,r,.05)
def post(s,a,b,w=.022): a,b=np.array(a,float),np.array(b,float); R=frame(b-a,V(0,0,1) if abs(unit(b-a)[2])<.9 else V(0,1,0)); s.box(s.group(),STEEL,(a+b)/2,(w,np.linalg.norm(b-a)/2,w),R,.004)
def mat(s,c=(0,0),h=(.33,.95)): s.box(s.group(),MAT,V(c[0],.012,c[1]),(h[0],.012,h[1]),r=.010)
def pad(s,c,h,R=np.eye(3)): s.box(s.group(),PAD,np.array(c,float),h,R,.022)
def bench(s,z0,z1,y=.44,w=.135):                           # a flat bench along z
    pad(s,(0,y-.035,(z0+z1)/2),(w,.035,(z1-z0)/2))
    for z in(z0+.14,z1-.14): post(s,(0,y-.07,z),(0,.03,z)); s.box(s.group(),STEEL,V(0,.02,z),(.20,.02,.028),r=.005)
def bar(s,a,b,r=.014): s.rod(s.group(),STEEL,a,b,r)
def cable(s,a,b): s.rod(s.group(),9,a,b,.0042,.001)
def kettlebell(s,h,way):                                 # h: the middle of the handle; way: from the hands to the bell
    h=np.array(h,float); d=unit(np.array(way,float)); g=s.group(); s.cone(g,RUBBER,h-V(.052,0,0),h+V(.052,0,0),.013,.013); o=h+d*.175
    for x in(-1,1): s.cone(g,RUBBER,h+V(x*.052,0,0),o+V(x*.066,0,0)-d*.03,.013,.018,.02)
    s.ell(g,RUBBER,o,np.eye(3),(.094,.094,.094),.02)
def feet(s,x,z,w=.16): s.box(s.group(),STEEL,V(x,.015,z),(.03,.015,w),r=.006)
def smith(s,y,z,top=2.02):
    for x in(-.38,.38): post(s,(x,.03,z),(x,top,z),.017); feet(s,x,z,.20); s.box(s.group(),STEEL,V(x,y,z),(.030,.034,.030),r=.006)
    bar(s,(-.38,top,z),(.38,top,z),.017)
def frame_bar(s,y,z=0,x=.50):                             # a pull-up bar on two posts
    for q in(-x,x): post(s,(q,.03,z),(q,y+.03,z),.024); feet(s,q,z,.24)
    bar(s,(-x,y,z),(x,y,z),.015)
def tower(s,x,y,z=0,top=1.95):                            # a cable post with its pulley at height y
    post(s,(x,.03,z),(x,top,z),.026); s.box(s.group(),STEEL,V(x,.015,z),(.13,.015,.17),r=.006); s.box(s.group(),RUBBER,V(x,.55,z-.06),(.045,.24,.030),r=.006); s.box(s.group(),STEEL,V(x-np.sign(x)*.03,y,z),(.022,.040,.022),r=.006)
def ribs(p,lean,chest):                                   # the middle of the shoulders, and the tilt of the ribs
    p=np.array(p,float); R=pitch(chest); return p+pitch(lean)@V(0,.115,0)+pitch((lean+chest)/2)@V(0,.125,0)+R@V(0,.212,-.012),R
def mast(s,x,z,ph,d=(0,-1),top=1.95,arm=0):                # a cable post with its weights behind it; d: the way its pulley faces. Gives the pulley back
    d=np.array(d,float); post(s,(x,.03,z),(x,top,z),.028); s.box(s.group(),STEEL,V(x,.015,z),(.14,.015,.14),r=.006); s.box(s.group(),RUBBER,V(x-d[0]*.09,.50,z-d[1]*.09),(.045 if d[0] else .07,.46,.045 if d[1] else .07),r=.01)
    q=V(x+d[0]*(.045+arm),ph,z+d[1]*(.045+arm))
    if arm: post(s,(x,top-.03,z),(q[0],top-.03,q[2]),.024)
    s.rod(s.group(),RUBBER,q-V(d[1],0,d[0])*.018,q+V(d[1],0,d[0])*.018,.030); return q
def grip(s,h,axis=(1,0,0),n=.065): a=unit(np.array(axis,float))*n; h=np.array(h,float); s.rod(s.group(),RUBBER,h-a,h+a,.017)
def rope(s,h,end,n=.0):                                   # from both fists to a knot on the way to the pulley; gives the knot back
    h=np.array(h,float); mid=V(0,h[1],h[2]); k=mid+unit(np.array(end,float)-mid)*.17
    for x in(-1,1): g=s.group(); w=V(x*h[0],h[1],h[2]); s.cone(g,RUBBER,k,w,.011,.011); s.cone(g,RUBBER,w,w+unit(w-k)*.075,.013,.021)
    return k
def band(s,a,b): s.cone(s.group(),9,a,b,.0085,.0085)
def disc(s,c,axis=(1,0,0),r=.15,w=.024):                  # one plate
    c=np.array(c,float); ax=unit(np.array(axis,float)); s.rod(s.group(),RUBBER,c-ax*w,c+ax*w,r,.010); u=unit(np.cross(V(0,1,0) if abs(ax[1])<.9 else V(0,0,1),ax)); s.decal(0,0,c,u,np.cross(ax,u),ax,r,.04); s.rod(s.group(),STEEL,c-ax*(w+.02),c+ax*(w+.02),.022)
def block(s,c,h): s.box(s.group(),RUBBER,np.array(c,float),h,r=.012)
def foot(s,x,z,w=.20,d=.028): s.box(s.group(),STEEL,V(x,.02,z),(w,.02,d),r=.005)
def seat(s,p=(0,.56,0),l=-6,back=1,w=.14,depth=.17):      # a chair to fit someone sitting at p with their back at l degrees
    p=np.array(p,float); y=p[1]-.14; pad(s,(0,y,p[2]+.05),(w,.035,depth)); z=p[2]
    post(s,(0,.04,z+.08),(0,y-.03,z+.08),.028); foot(s,0,z+.10); foot(s,0,z-.30,.24); s.box(s.group(),STEEL,V(0,.02,z-.10),(.026,.02,.22),r=.005)
    if back: R=pitch(l); q=p+R@V(0,.33,-.172); pad(s,q,(w,.32,.034),R); post(s,(0,.05,z-.30),q+R@V(0,-.05,-.04),.024)
def stool(s,z=0,y=.42,w=.17,d=.16):
    pad(s,(0,y,z),(w,.035,d)); post(s,(0,.04,z),(0,y-.03,z),.032); foot(s,0,z+.10); foot(s,0,z-.10); s.box(s.group(),STEEL,V(0,.02,z),(.026,.02,.12),r=.005)
def couch(s,p,l):                                          # a flat, inclined or declined bench for someone lying at p
    p=np.array(p,float); A=pitch(l); q=p+A@V(0,.30,-.150); pad(s,q,(.135,.36,.035),A); y=p[1]-.150
    if l>-88: pad(s,(0,y+.0,p[2]+.08),(.135,.035,.15)); post(s,(0,.05,p[2]+.08),(0,y-.03,p[2]+.08))
    else: post(s,(0,.05,p[2]-.02),p+A@V(0,.02,-.18))
    e=p+A@V(0,.50,-.18); zb=min(e[2],p[2]-.25); post(s,(0,.05,zb),e); foot(s,0,p[2]+(.08 if l>-88 else -.02)); foot(s,0,zb); s.box(s.group(),STEEL,V(0,.03,(zb+p[2])/2),(.02,.015,abs(p[2]-zb)/2),r=.004)
def uprights(s,z,top=1.05,x=.38):
    for q in(-x,x): post(s,(q,.03,z),(q,top,z),.026); feet(s,q,z,.16); s.box(s.group(),STEEL,V(q,top-.02,z+.035),(.020,.030,.035),r=.005)
def lever(s,x,piv,h,r=.016):                               # a machine arm on each side, from its pivot (height, depth) to the hand
    for q in(-1,1): e=V(q*h[0],h[1],h[2]); a=V(q*x,*piv); s.rod(s.group(),STEEL,a,V(q*x,h[1],h[2]),r); s.rod(s.group(),STEEL,V(q*x,h[1],h[2]),e,r); s.rod(s.group(),RUBBER,a-V(.03,0,0),a+V(.03,0,0),.034)
def roller(s,c,n=.17,r=.045): c=np.array(c,float); s.rod(s.group(),PAD,c-V(n,0,0),c+V(n,0,0),r,.012)
