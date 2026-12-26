"""Each exercise: where the camera stands (degrees round from the front, degrees up), the muscles, and the body and kit at the start and in the move."""
from figure import *
POSES={}
class Step:                                                # how far through the lift: j(a,b) is a at the start, b in the move, and in between it blends them
    def __init__(j,t): j.t=t
    def __call__(j,a,b): return type(a)(j(x,y) for x,y in zip(a,b)) if isinstance(a,(tuple,list)) else a+(b-a)*j.t
    def swing(j,pivot,a,b):                                # the same for a hand or foot that swings round a joint; a and b are measured from it
        ang,bng=[math.atan2(v[2],-v[1]) for v in(a,b)]; w=j(ang,bng); r=j(math.hypot(a[1],a[2]),math.hypot(b[1],b[2])); return V(*pivot)+V(j(a[0],b[0]),-math.cos(w)*r,math.sin(w)*r)
    def round(j,pivot,a,b): d=j(tuple(unit(a)),tuple(unit(b))); return V(*pivot)+unit(V(*d))*j(np.linalg.norm(a),np.linalg.norm(b))   # and for a wide sweep
    def arc(j,e,r,a,b,x=None): w=math.radians(j(a,b)); x=x or (e[0],e[0]); return V(j(*x),e[1]-math.cos(w)*r,e[2]+math.sin(w)*r)   # round e, in degrees: 0 hangs down, 90 points forwards, 180 up
    bow=property(lambda j:4*j.t*(1-j.t))                   # 0 at both ends, 1 half way
def muscles():                                              # what the app says each picture shows: file name to (main, helpers)
    import json,os; t=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../index.html'),encoding='utf-8').read(); i=t.index('const GA=[')+9
    return {g['f'][0][2:-7]:((g['m'],),tuple(g['x'])) for g in json.loads(t[i:t.index(';\n',i)])}
APP=muscles()
def pose(name,cam,main=None,help=None):                    # leave the muscles out to use the app's
    M=dict(main=APP[name][0] if main is None else main,help=(APP[name][1] if main is None else ()) if help is None else help)
    def add(fn): POSES[name]=dict(cam=cam,draw=lambda s,t:fn(s,Step(t),M)); return fn
    return add
at=lambda v,x:(x,v[1],v[2])
UP=(0,.93,0)
def rack(p,lean,chest,off): c,R=ribs(p,lean,chest); return c+R@V(*off)            # a bar carried on the shoulders
@pose('barbell-back-squat',(-32,12),('Quads',),('Glutes','Hamstrings'))
def _(s,j,m):
    p,l,c=j((UP,4,6),((0,.47,-.25),36,34)); b=rack(p,l,c,(0,.052,-.078)); body(s,p,l,c,j(4,10),hands=at(b,.29),elbows=(.25,-1,-.55),feet=(.15,.08,0),knees=(.42,0,1),toes=22,**m); barbell(s,b)
@pose('front-squat',(-42,12),('Quads',),('Glutes','Core'))
def _(s,j,m):
    p,l,c=j((UP,2,2),((0,.46,-.19),20,15)); b=rack(p,l,c,(0,.078,.070)); body(s,p,l,c,j(0,2),hands=at(b,.225),elbows=(.5,-.05,1),feet=(.15,.08,0),knees=(.42,0,1),toes=22,**m); barbell(s,b)
@pose('barbell-deadlift',(-118,12),('Hamstrings',),('Glutes','Back','Quads'))
def _(s,j,m):
    p,l,c,b=j(((0,.565,-.24),60,57,(0,.205,.09)),(UP,0,-2,(0,.79,.125))); body(s,p,l,c,j(30,0),hands=at(b,.22),elbows=(.2,0,-1),feet=(.11,.08,0),knees=(.2,0,1),**m); barbell(s,b)
@pose('sumo-deadlift',(-138,16),('Glutes',),('Hamstrings','Quads','Back'))
def _(s,j,m):
    p,l,c,b=j(((0,.475,-.17),48,45,(0,.205,.06)),((0,.86,.0),0,-2,(0,.72,.125))); body(s,p,l,c,j(18,0),hands=at(b,.11),elbows=(.3,0,-1),feet=(.34,.08,0),knees=(1,0,.75),toes=34,**m); barbell(s,b,half=.66,gap=.59)
@pose('smith-deadlift',(-118,12),('Hamstrings',),('Glutes','Back','Quads'))
def _(s,j,m):
    p,l,c,b=j(((0,.63,-.25),59,57,(0,.29,.09)),(UP,0,-2,(0,.79,.125))); body(s,p,l,c,j(30,0),hands=at(b,.22),elbows=(.2,0,-1),feet=(.11,.08,b[2]-.09),knees=(.2,0,1),**m); barbell(s,b); smith(s,b[1],b[2])
@pose('barbell-good-morning',(-118,12),('Hamstrings',),('Glutes','Back'))
def _(s,j,m):
    p,l,c=j((UP,3,5),((0,.87,-.22),66,68)); b=rack(p,l,c,(0,.052,-.078)); body(s,p,l,c,j(3,45),hands=at(b,.29),elbows=j((.25,-1,-.55),(.25,-.75,-1)),feet=(.12,.08,0),**m); barbell(s,b)
@pose('hip-adduction-machine',(-28,16),('Glutes','Inner thighs'))
def _(s,j,m):
    p=(0,.56,-.12); k=j(.36,.105); body(s,p,-14,-14,-4,hands=(.27,.55,.06),elbows=(.6,0,-1),grip=V(0,0,1),feet=(k+.01,.20,.40),knees=(j(1.4,.0),1.2,.6),toes=j(14,2),**m)
    pad(s,(0,.42,-.03),(.19,.035,.20)); R=pitch(-14); pad(s,V(0,.88,-.31),(.17,.32,.035),R); post(s,(0,.05,-.10),(0,.39,-.10),.035); post(s,(0,.05,-.36),(0,.62,-.36),.025); s.box(s.group(),STEEL,V(0,.02,-.15),(.30,.02,.04)); s.box(s.group(),STEEL,V(0,.02,.0),(.04,.02,.40))
    for x in(-1,1):
        pad(s,V(x*j(.275,.036),.50,.27),(.028,.075,.085),yaw(x*j(28,0))); post(s,(x*.03,.33,.05),(x*j(.27,.036),.42,.27),.014); bar(s,(x*.27,.44,-.02),(x*.27,.55,-.02)); bar(s,(x*.27,.55,-.05),(x*.27,.55,.14)); bar(s,(x*.17,.42,-.02),(x*.27,.44,-.02))
        post(s,(x*(k+.01),.10,.30),(x*(k+.01),.10,.56),.03); post(s,(x*.03,.33,.05),(x*(k+.01),.10,.33),.014)
@pose('barbell-overhead-press',(-28,10),('Shoulders',),('Triceps',))
def _(s,j,m):
    b=j((0,1.40,.125),(0,1.955,-.01)); b=(0,b[1],b[2]+.08*j.bow); body(s,UP,j(-2,0),j(-5,0),j(-8,0),hands=at(b,.25),elbows=(.25,-1,.35),shrug=j(0,.03),**m); barbell(s,b)
@pose('seated-barbell-press',(-32,12),('Shoulders',),('Triceps',))
def _(s,j,m):
    b=j((0,1.05,.10),(0,1.59,-.05)); b=(0,b[1],b[2]+.08*j.bow); body(s,(0,.56,0),-6,-6,j(-10,-2),hands=at(b,.25),elbows=(.25,-1,.35),shrug=j(0,.03),feet=(.19,.08,.42),knees=(.4,1,.8),toes=16,**m); barbell(s,b)
    pad(s,(0,.42,.03),(.14,.035,.20)); pad(s,V(0,.86,-.18),(.14,.34,.035),pitch(-6)); post(s,(0,.05,.10),(0,.39,.10)); post(s,(0,.05,-.24),(0,.62,-.19)); s.box(s.group(),STEEL,V(0,.02,.12),(.20,.02,.028)); s.box(s.group(),STEEL,V(0,.02,-.24),(.24,.02,.028))
@pose('db-front-raise',(-42,10),('Shoulders',),('Chest',))
def _(s,j,m):
    h=tuple(j.swing((0,1.37,-.01),(.19,-.585,.11),(.17,.03,.57))); body(s,UP,0,j(0,-3),0,hands=h,elbows=(.6,.2,-1),**m)
    for x in(-1,1): dumbbell(s,(x*h[0],h[1],h[2]))
@pose('barbell-shrug',(-146,12),('Traps',),('Forearms',))
def _(s,j,m): u=j(-.012,.075); b=(0,.79+u,.125); body(s,UP,0,2,2,hands=at(b,.23),elbows=(.2,0,-1),shrug=u,**m); barbell(s,b)
@pose('dumbbell-shrug',(-146,12),('Traps',),('Forearms',))
def _(s,j,m):
    u=j(-.012,.075); body(s,UP,0,2,2,hands=(.262,.785+u,.0),elbows=(.2,0,-1),shrug=u,grip=V(0,0,1),**m)
    for x in(-1,1): dumbbell(s,(x*.262,.785+u,0),(0,0,1))
@pose('bent-over-row',(-122,14),('Back',),('Biceps','Rear shoulders'))
def _(s,j,m): b=j((0,.545,.16),(0,.855,.075)); body(s,(0,.87,-.20),54,54,30,hands=at(b,.27),elbows=(.45,.7,-1),**m); barbell(s,b)
@pose('underhand-row',(-122,14),('Back',),('Biceps','Rear shoulders'))
def _(s,j,m): b=j((0,.62,.15),(0,.90,.06)); body(s,(0,.88,-.16),40,42,24,hands=at(b,.18),elbows=(.03,.4,-1),**m); barbell(s,b)
@pose('rack-pull',(-122,12),('Back',),('Glutes','Hamstrings','Forearms'))
def _(s,j,m):
    p,l,c,b=j(((0,.81,-.22),46,46,(0,.52,.11)),(UP,0,-2,(0,.79,.125))); body(s,p,l,c,j(24,0),hands=at(b,.22),elbows=(.2,0,-1),**m); barbell(s,b)
    for x in(-.37,.37):
        for z in(-.34,.46): post(s,(x,.03,z),(x,1.25,z),.018)
        s.box(s.group(),STEEL,V(x,.015,.06),(.022,.015,.44)); bar(s,(x,.492,-.34),(x,.492,.46),.013)
@pose('chin-up',(-150,8),('Back',),('Biceps',))
def _(s,j,m):
    p=j((0,1.115,0),(0,1.50,-.10)); body(s,p,j(0,-10),j(0,-14),j(0,-6),hands=(.13,2.15,0),elbows=(.12,-.5,1),shrug=j(.05,0),feet=(.07,p[1]-.80,p[2]-.17),knees=(0,0,1),toes=4,sole=50,**m); frame_bar(s,2.15)
@pose('decline-barbell-press',(-52,14),('Chest',),('Triceps','Shoulders'))
def _(s,j,m):
    p=(0,.70,.12); l=-116; c,R=ribs(p,l,l); b=j(c+V(0,.60,.10),c+R@V(0,-.085,.135)); body(s,p,l,l,-106,hands=at(b,.27),elbows=(1,-.6,.25),feet=(.13,.40,.64),knees=(.1,1,.8),toes=6,sole=10,**m); barbell(s,b)
    A=pitch(l); q=V(*p)+A@V(0,.24,-.150); pad(s,q,(.135,.42,.035),A); post(s,(0,.05,.18),(0,.55,.18)); post(s,(0,.05,-.42),(0,.30,-.42)); s.box(s.group(),STEEL,V(0,.02,.18),(.22,.02,.028)); s.box(s.group(),STEEL,V(0,.02,-.42),(.22,.02,.028)); post(s,(0,.50,.18),(0,.55,.52),.016); post(s,(0,.55,.52),(0,.36,.56),.014)
    for y,z in((.60,.53),(.42,.735)): s.rod(s.group(),PAD,(-.21,y,z),(.21,y,z),.042,.012)
    post(s,(0,.36,.56),(0,.42,.735),.014)
@pose('incline-cable-fly',(-28,14),('Chest',),('Shoulders',))
def _(s,j,m):
    l=-52; p=(0,.54,.12); q=ribs(p,l,l)[0]+V(.176,0,0); h=tuple(j.round(q,V(.56,.86,-.10)-q,V(.05,1.33,.02)-q)); body(s,p,l,l,-40,hands=h,elbows=(.5,-1,-.3),feet=(.20,.08,.52),knees=(.4,1,.8),toes=16,**m); A=pitch(l)
    pad(s,V(0,.42,.16),(.135,.035,.16)); q=V(*p)+A@V(0,.34,-.150); pad(s,q,(.135,.34,.035),A); post(s,(0,.05,.16),(0,.40,.16)); post(s,(0,.05,-.34),(0,.70,-.34)); s.box(s.group(),STEEL,V(0,.02,.16),(.20,.02,.028)); s.box(s.group(),STEEL,V(0,.02,-.34),(.20,.02,.028)); s.box(s.group(),STEEL,V(0,.035,-.09),(.02,.015,.25))
    for x in(-1,1): tower(s,x*.80,.16,-.15,1.6); cable(s,(x*.77,.17,-.15),(x*h[0],h[1],h[2]))
def dips(s,y=1.15):
    for x in(-.27,.27):
        s.rod(s.group(),STEEL,(x,y,-.20),(x,y,.30),.018)
        post(s,(x,.03,-.18),(x,y-.01,-.18),.020)
        s.box(s.group(),STEEL,V(x,.015,-.05),(.022,.015,.32))
    post(s,(-.27,.45,-.18),(.27,.45,-.18),.016)
@pose('chest-dip',(-36,10),('Chest',),('Triceps','Shoulders'))
def _(s,j,m):
    p,l,c=j(((0,1.29,-.04),12,20),((0,1.065,-.12),28,36)); body(s,p,l,c,j(16,26),hands=(.27,1.175,.08),elbows=(.55,.2,-1),grip=V(0,0,1),shrug=j(-.02,.01),feet=(.07,p[1]-.60,p[2]-.36),knees=(0,-.3,1),toes=3,sole=60,**m); dips(s)
@pose('triceps-dip',(-122,10),('Triceps',),('Chest','Shoulders'))
def _(s,j,m):
    p,l,c=j(((0,1.295,.04),0,2),((0,1.06,.07),4,6)); body(s,p,l,c,j(0,4),hands=(.27,1.175,.05),elbows=(.05,.2,-1),grip=V(0,0,1),shrug=j(-.02,.01),feet=(.07,p[1]-.76,p[2]-.24),knees=(0,-.2,1),toes=3,sole=50,**m); dips(s)
@pose('bench-dip',(-104,14),('Triceps',),('Shoulders','Chest'))
def _(s,j,m):
    p=j((0,.60,.05),(0,.36,.09)); body(s,p,j(-2,4),j(0,2),0,hands=(.23,.49,-.10),elbows=(.1,.2,-1),shrug=j(-.02,.03),feet=(.10,.09,.76),knees=(0,1,.2),toes=6,sole=-48,**m); pad(s,(0,.415,-.24),(.50,.035,.15))
    for x in(-.36,.36): post(s,(x,.03,-.24),(x,.38,-.24)); s.box(s.group(),STEEL,V(x,.015,-.24),(.025,.015,.19))
@pose('wrist-curl',(-46,16),('Forearms',))
def _(s,j,m):
    f=j((0,-.72,.72),(0,.85,.45)); w=V(0,.655,.485); k=w+unit(V(*f))*.082; body(s,(0,.56,0),24,34,34,hands=(.135,.665,.56),elbows=(.10,-1,-.4),feet=(.15,.08,.42),knees=(.1,1,.9),toes=8,flick=f,**m); barbell(s,(0,k[1],k[2]),r=.15); bench(s,-.55,.18)
@pose('hanging-leg-raise',(-58,8),('Core',),('Forearms',))
def _(s,j,m):
    p=j((0,1.115,0),(0,1.13,.05)); f=tuple(j.swing(p,(.07,-.845,-.03),(.07,.03,.84))); body(s,p,j(0,-24),j(0,-6),j(0,8),hands=(.23,2.15,0),elbows=(.4,-.2,1),shrug=.05,feet=f,knees=j((0,0,1),(0,1,.2)),toes=3,sole=j(45,-50),**m); frame_bar(s,2.15)
@pose('lying-leg-raise',(-56,20),('Core',))
def _(s,j,m): body(s,(0,.150,0),-90,-88,-78,hands=(.25,.070,.09),elbows=(.6,-.6,-.2),grip=V(0,0,1),feet=tuple(j.swing((0,.15,0),(.06,.09,.85),(.06,.85,.10))),knees=j((0,1,0),(0,0,-1)),toes=3,sole=j(-40,-125),**m); mat(s,(0,-.02),(.32,.92))
@pose('ab-wheel',(-60,16),('Core',),('Back','Shoulders'))
def _(s,j,m):
    p,l,c,z=j(((0,.52,-.02),52,74,.44),((0,.335,.345),76,84,1.32)); body(s,p,l,c,j(60,70),hands=(.10,.115,z),elbows=(.3,.8,-.4),feet=(.09,.085,-.42),knees=(.0,-1,.6),toes=2,sole=165,**m); mat(s,(0,-.12),(.30,.42)); bar(s,(-.17,.115,z),(.17,.115,z),.014)
    for x in(-.022,.022): s.rod(s.group(),RUBBER,(x-.014,.115,z),(x+.014,.115,z),.108,.008)
@pose('russian-twist',(-30,18),('Core',))
def _(s,j,m):
    x=j(-1,1); o=V(x*.26,.36,.13+.09*(1-x*x)); body(s,(0,.155,-.10),-34,-26,-14,hands=(tuple(o+V(-.045,0,0)),tuple(o+V(.045,0,0))),elbows=(.8,-.5,-.2),twist=x*38,feet=(.10,.105,.55),knees=(.12,1,.2),toes=8,**m); dumbbell(s,o,n=.09); mat(s,(0,.05),(.32,.80))
@pose('kettlebell-swing',(-116,12),('Glutes',),('Hamstrings','Back'))
def _(s,j,m):
    p,l,c=j(((0,.80,-.26),58,58),((0,.93,.02),-4,-4)); q=ribs(p,l,c)[0]; h=j.swing(q,V(0,.60,-.13)-ribs((0,.80,-.26),58,58)[0],V(0,1.32,.56)-ribs((0,.93,.02),-4,-4)[0]); body(s,p,l,c,j(30,0),hands=(.035,h[1],h[2]),elbows=(.4,-.5,-.3),feet=(.22,.08,0),knees=(.4,0,1),toes=20,**m); kettlebell(s,h,j.swing((0,0,0),(0,-.45,-.9),(0,.05,1)))
