# a running track at golden hour, shot like a phone photo
from common import *; import sys, random
SC=float(sys.argv[2]); s=reset(int(1080*SC),int(1920*SC),int(sys.argv[3])); random.seed(4); s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
n=s.world.node_tree; sk=n.nodes.new('ShaderNodeTexSky')
for t in ('MULTIPLE_SCATTERING','NISHITA'):
    try: sk.sky_type=t; break
    except Exception: pass
sk.sun_elevation=math.radians(9); sk.sun_rotation=math.radians(-28); sk.sun_size=math.radians(1.2)
try: sk.sun_intensity=.35
except Exception: pass
n.links.new(sk.outputs[0],n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value=.12
red=mat('red',(.33,.055,.032),0,.9,bump=.9,scale=260,var=.08,detail=8); wht=mat('w',(.80,.80,.76),0,.8,bump=.4,scale=200)
R0,W,N=36.5,1.22,8
def strip(r0,r1,z,m,L=60,seg=160):
    # straight coming towards the camera, then the bend to the left
    P=[(-L+0,0)]; V=[];F=[]
    pts=[(y,None) for y in np.linspace(-20,L,120)]
    for y,_ in pts: V+=[(r0,y,z),(r1,y,z)]
    for i in range(1,seg+1):
        a=math.pi*i/seg; V+=[(r0*math.cos(a),L+r0*math.sin(a),z),(r1*math.cos(a),L+r1*math.sin(a),z)]
    for i in range(len(V)//2-1): F.append((2*i,2*i+1,2*i+3,2*i+2))
    return mesh('s',V,F,m)
strip(R0,R0+W*N,0,red)
for i in range(N+1): strip(R0+i*W-.025,R0+i*W+.025,.004,wht)
grass=mat('g',(.055,.13,.022),0,.95,bump=1,scale=60,var=.05,detail=10); mesh('gr',[(-200,-60,-.03),(200,-60,-.03),(200,300,-.03),(-200,300,-.03)],[(0,1,2,3)],grass,False)
# blades of grass beside the lane
blade=mat('b',(.075,.17,.03),0,.7); V=[];F=[]
for _ in range(60000):
    y=random.uniform(-3,34)**1; x=R0-.06-random.random()**1.6*9; h=random.uniform(.03,.075); a=random.uniform(0,6.28); dx,dy=.004*math.cos(a),.004*math.sin(a); k=len(V); lx,ly=random.gauss(0,.02),random.gauss(0,.02); V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+lx,y+ly,h)]; F.append((k,k+1,k+2))
mesh('bl',V,F,blade,False)
# trees and a floodlight, far enough off to go soft
leaf=[mat('l%d'%i,c,0,.9,bump=1,scale=3) for i,c in enumerate([(.045,.085,.02),(.07,.10,.02),(.10,.10,.025),(.035,.07,.022)])]
def tree(x,y,h):
    cyl('t',(x,y,h*.2),h*.025,h*.4,mat('tk',(.05,.035,.025),0,.9),v=12)
    for _ in range(26):
        r=h*random.uniform(.10,.19); a=random.uniform(0,6.28); q=random.random()**.5*h*.26; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=(x+q*math.cos(a),y+q*math.sin(a),h*random.uniform(.36,.92))); o=bpy.context.object; o.data.materials.append(random.choice(leaf))
        t=bpy.data.textures.new('n','CLOUDS'); t.noise_scale=r*.35; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=r*.9
for i in range(30): tree(-70+i*6+random.uniform(-2,2),122+random.uniform(-6,14)+abs(i-12)*-.6,random.uniform(8,15))
for x in (-14,48): 
    cyl('p',(x,112,11),.16,22,mat('pl',(.3,.3,.32),.6,.5),v=16); box('h',(x,111.6,22.3),(3.4,.4,1.5),mat('hd',(.35,.35,.37),.5,.5),.05)
fence=mat('f',(.10,.11,.12),.4,.6)
for i in range(60): cyl('fp',(-60+i*3,109,.6),.03,1.2,fence,v=8)
box('fr',(28,109,1.2),(180,.05,.05),fence)
c=cam((R0+W*1.45,-3.2,1.18),(R0+W*.35,30,1.75),30); c.data.dof.use_dof=True; c.data.dof.focus_distance=7.5; c.data.dof.aperture_fstop=1.1
s.view_settings.exposure=.55
render(sys.argv[1])
