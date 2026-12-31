# The food shelf on Meals. 1 unit = 100 points on a phone 440 wide. Needs Blender's Python (pip install bpy).
#   python3 tools/fuel/scene.py empty|full|plate SCALE SAMPLES OUT.png FONT.ttf
# FONT is fonts/barlow-condensed-800.woff2 saved as a .ttf (fonttools). Live sizes: empty and full 1.75, plate 3.
# Saved as WebP: night/fuel.webp, fuel-full.webp, fuel-plate.webp, and the same files in night-ice/.
# empty and full are the same room with the bottle, shaker and tubs empty or full. The app shows full through a hole as tall as the level.
# The places of things (SPOT) are repeated in nFuel in index.html: change one and the other has to follow.
import sys,os,math,random
sys.argv,ARGS=[sys.argv[0],'none'],sys.argv[1:]
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','nav'))
import bpy
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','nav','scene.py')).read().split('def render(')[0]
exec(src)
what,scale,spp,out,font=ARGS[0],float(ARGS[1]),int(ARGS[2]),ARGS[3],ARGS[4]
random.seed(7)
FULL=what=='full'
SPOT=dict(neon=162,plate=(220,328,138),shelf1=472,shelf2=690,tubs=[64,168,272,376])
X=lambda x:(x-220)/100
Z=lambda y:-y/100
s=reset(int(440*scale),int(956*scale),spp,what=='plate')
s.cycles.max_bounces=16; s.cycles.transmission_bounces=16   # light goes through plastic, water and plastic again
D=14; zc=Z(150)
c=cam((0,-D,zc),(0,0,zc),36*D/4.4,shift=(0,(Z(478)-zc)/4.4))

def lathe(name,prof,m,loc,rot=(0,0,0),n=160):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*math.pi*i/n
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(n):
        for j in range(k-1):
            a,b=i*k+j,((i+1)%n)*k+j; f.append((a,b,b+1,a+1))
    o=mesh(name,v,f,m); o.location=loc; o.rotation_euler=rot; return o
def tone(m,**k):
    b=m.node_tree.nodes['Principled BSDF']
    for a,x in k.items(): b.inputs[a.replace('_',' ')].default_value=x
    return m

rubber=mat('rubber',(.026,.027,.030),rough=.42,bump=.12,scale=260,spec=.45)
china=mat('china',(.80,.82,.84),rough=.22,coat=.6)
steel=mat('steel',(.30,.31,.33),1,.32,var=.06,scale=30)
dark=mat('dark',(.013,.014,.016),rough=.5,bump=.1,scale=90)
blue=mat('blue',(.05,.36,.95),rough=.3,coat=.4)
paint=mat('paint',(.50,.83,1.0),rough=.5); 

# ----- the plate: a gym plate's rim round a dinner plate -----
px,py,pr=SPOT['plate']; R=pr/100
rim=[(1.0,-.02),(1.0,.14),(1.012,.15),(1.055,.15),(1.075,.105),(1.10,.10),(1.29,.10),(1.315,.12),(1.33,.155),(1.36,.16),(1.375,.145),(1.38,.12),(1.38,-.02)]
R0=(math.pi/2,0,0)                      # its face looks at the camera
P0=(X(px),.12,Z(py))
P=[lathe('rim',[(a*R/1.38,b) for a,b in rim],rubber,P0,R0,220)]
bowl=[(.0001,.052),(.5,.052),(.72,.054),(.80,.066),(.88,.098),(.925,.118),(.945,.122),(.96,.115),(.965,.08),(.965,-.02)]
P.append(lathe('bowl',bowl,china,P0,R0,220))
P.append(lathe('groove',[(.96,.05),(1.005,.05)],mat('groove',(.004,.008,.014),rough=.3),P0,R0,220))
fnt=bpy.data.fonts.load(font)
def arc(txt,rad,size,mid,step):
    n=len(txt)
    for i,ch in enumerate(txt):
        a=math.radians(mid-(i-(n-1)/2)*step)
        d=bpy.data.curves.new('t','FONT'); d.body=ch; d.font=fnt; d.size=size; d.extrude=.012; d.bevel_depth=.003; d.align_x='CENTER'; d.align_y='CENTER'; d.materials.append(paint)
        o=link(bpy.data.objects.new('t',d)); o.rotation_euler=(math.pi/2,-(a-math.pi/2),0); o.location=(P0[0]+rad*math.cos(a),P0[1]-.108,P0[2]+rad*math.sin(a)); P.append(o)
arc('BOTHPLATES',1.195,.215,90,8.6)

# ----- the room -----
room=[]
if what!='plate':
    wall=mat('wall',(.036,.036,.037),rough=.72,bump=.25,scale=9,var=.1)
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,.95,-4.5),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(12,16,1); o.data.materials.append(wall)
    tube=glow(mat('tube'),(.55,.93,1.0),(.20,.55,1.0),1.6,8)
    cyl('tube',(0,.62,Z(SPOT['neon'])),.022,3.5,tube,(0,math.pi/2,0)); box('tubeback',(0,.72,Z(SPOT['neon'])),(3.62,.14,.09),dark,.02)
    # shelves: a black slab with a steel nosing
    for y in (SPOT['shelf1'],SPOT['shelf2']):
        box('shelf',(0,.26,Z(y)-.07),(4.9,1.4,.14),dark,.012); box('nose',(0,-.45,Z(y)-.012),(4.9,.03,.022),steel,.006)
    # two pegs hold the plate up
    for dx in (-.42,.42): cyl('peg',(dx,.0,Z(py)-math.sqrt(R*R-dx*dx)-.045),.045,.5,steel,(math.pi/2,0,0),.012)
    # bottle
    # clear plastic, and water you can see through. A lit card behind the bottle, which only the water sees, is what makes it glow the way a glass of water does by a window
    plastic=mat('plastic',(.90,.96,1.0),rough=.04); tone(plastic,Transmission_Weight=1.0,IOR=1.18)
    water=mat('water',(.90,.97,1.0),rough=.015); tone(water,Transmission_Weight=1.0,IOR=1.333)
    base=Z(SPOT['shelf1'])
    prof=[(.0001,0),(.30,0),(.335,.02),(.345,.06),(.345,.62),(.338,.72),(.318,.82),(.318,.92),(.340,1.02),(.345,1.12),(.345,1.52),(.325,1.66),(.265,1.78),(.225,1.84),(.225,1.90)]
    bx=X(44)
    o=lathe('bottle',prof,plastic,(bx,0,base)); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.016; o.visible_shadow=False
    if FULL:
        o=lathe('water',[(max(.0001,a-.022),b+(.02 if b<.03 else 0)) for a,b in prof]+[(.0001,1.90)],water,(bx,0,base)); o.visible_shadow=False
        # a few bubbles
        air=mat('air',(1,1,1),rough=.02); tone(air,Transmission_Weight=1.0,IOR=.75)
        for q in range(16):
            a=random.uniform(-1.2,1.2); bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.007,.016),segments=20,ring_count=12,location=(bx+.27*math.sin(a),-.27*math.cos(a),base+random.uniform(.1,1.6))); o=bpy.context.object; o.data.materials.append(air); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.visible_shadow=False
        card=bpy.data.materials.new('card'); card.use_nodes=True; n=card.node_tree; n.nodes.clear(); e=n.nodes.new('ShaderNodeEmission'); ou=n.nodes.new('ShaderNodeOutputMaterial'); tc=n.nodes.new('ShaderNodeTexCoord'); sp=n.nodes.new('ShaderNodeSeparateXYZ'); cr=n.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].color=(.055,.20,.31,1); cr.color_ramp.elements[1].color=(.50,.72,.82,1); n.links.new(tc.outputs['Generated'],sp.inputs[0]); n.links.new(sp.outputs['Y'],cr.inputs[0]); nz=n.nodes.new('ShaderNodeTexVoronoi'); nz.feature='SMOOTH_F1'; nz.inputs['Scale'].default_value=7; nz.inputs['Smoothness'].default_value=.6; mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.1; mr.inputs[2].default_value=.75; mr.inputs[3].default_value=.72; mr.inputs[4].default_value=1.5; vm=n.nodes.new('ShaderNodeVectorMath'); vm.operation='SCALE'; n.links.new(tc.outputs['Object'],nz.inputs['Vector']); n.links.new(nz.outputs['Distance'],mr.inputs[0]); n.links.new(cr.outputs[0],vm.inputs[0]); n.links.new(mr.outputs[0],vm.inputs['Scale']); n.links.new(vm.outputs[0],e.inputs[0]); e.inputs[1].default_value=.85; n.links.new(e.outputs[0],ou.inputs[0])
        bpy.ops.mesh.primitive_plane_add(size=1,location=(bx,.5,base+.95),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(.95,2.0,1); o.data.materials.append(card); o.visible_camera=False; o.visible_diffuse=False; o.visible_glossy=False; o.visible_shadow=False
    cyl('collar',(bx,0,base+1.985),.245,.19,blue,bev=.03); 
    for i in range(36):
        a=2*math.pi*i/36; box('rib',(bx+.247*math.cos(a),.247*math.sin(a),base+1.975),(.012,.012,.13),blue,rot=(0,0,a))
    cyl('neck',(bx,0,base+2.12),.10,.10,dark,bev=.02); cyl('spout',(bx,0,base+2.21),.075,.12,dark,bev=.03)
    # shaker
    shell=mat('shell',(.030,.034,.036),rough=.2,coat=1); shake=mat('shake',(.60,.47,.31),rough=.25,coat=1)
    sx=X(392); lathe('shaker',[(.0001,0),(.29,0),(.31,.02),(.318,.06),(.375,1.22),(.375,1.24)],shake if FULL else shell,(sx,0,base))
    lathe('lid',[(.375,1.20),(.408,1.20),(.415,1.22),(.415,1.40),(.40,1.44),(.36,1.47),(.0001,1.49)],mat('lid',(.016,.017,.019),rough=.35,coat=.3),(sx,0,base))
    cyl('spout2',(sx+.14,0,base+1.56),.10,.16,dark,bev=.02); box('flip',(sx-.03,0,base+1.69),(.46,.17,.075),blue,.035,rot=(0,math.radians(-7),0))
    mark=mat('mark',(.75,.78,.8),rough=.6)
    for i in range(1,6):
        h=.18*i+.1; r=.318+(.375-.318)*(h-.06)/1.16; w=.15 if i%2 else .09; a0=math.radians(-62)
        v=[];n=8
        for j in range(n+1):
            a=a0+(j/n-.5)*w/r
            for dz in (-.006,.006): v.append(((r+.004)*math.cos(a),(r+.004)*math.sin(a),h+dz))
        o=mesh('m',v,[(2*j,2*j+2,2*j+3,2*j+1) for j in range(n)],mark); o.location=(sx,0,base)
    # four meal tubs
    clear=mat('clear',(.92,.96,1.0),rough=.06); tone(clear,Transmission_Weight=1.0,IOR=1.12); tape=mat('tape',(.80,.78,.71),rough=.8,bump=.15,scale=60)
    FOOD=[[((.62,.47,.29),.030,.45,'oat'),((.045,.06,.20),.050,.18,'berry'),((.60,.03,.05),.050,.10,'berry')],
          [((.95,.93,.88),.024,.42,'rice'),((.06,.22,.035),.052,.20,'berry'),((.85,.30,.03),.042,.12,'cube')],
          [((.72,.50,.18),.050,.40,'cube'),((.07,.25,.05),.045,.18,'berry'),((.62,.05,.03),.052,.14,'berry')],
          [((.38,.19,.07),.040,.36,'oat'),((.68,.47,.24),.040,.20,'oat'),((.45,.70,.12),.055,.16,'cube')]]
    b2=Z(SPOT['shelf2'])
    for i,tx in enumerate(SPOT['tubs']):
        cx=X(tx); w,h,d=.84,.70,.56
        def tub(sh,z0,z1):
            pts=[]
            for (z,g) in ((z0,.90),(z1,1.0)):
                rr=.10
                for (sx_,sy_,a0) in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
                    for k in range(9):
                        a=math.radians(a0+k*90/8); pts.append((cx+(w/2*g-sh-rr)*sx_+rr*math.cos(a),(d/2*g-sh-rr)*sy_+rr*math.sin(a),b2+z))
            n=36; return pts,[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]+[tuple(range(n-1,-1,-1))]
        v,f=tub(0,.0,h); o=mesh('tub',v,f,clear); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.014; o.visible_shadow=False
        v,f=tub(-.012,h-.02,h+.05); f.append(tuple(range(36,72))); o=mesh('tublid',v,f,blue); m=o.modifiers.new('b','BEVEL'); m.width=.014; m.segments=3; m.limit_method='ANGLE'
        for sx_ in (-1,1): box('clip',(cx+sx_*(w/2+.012),0,b2+h-.03),(.035,.26,.12),blue,.012)
        if FULL:
            z=.03; fit=.56/sum(x[2] for x in FOOD[i])
            for (col,r,th,kind) in FOOD[i]:
                th*=fit
                m=mat('f',col,rough=.5,bump=.25,scale=40,coat=.15)
                n=int(1.9*(w*.86)*(d*.8)*th/(4.19*r**3*(.55 if kind in('oat','rice') else 1)))
                proto=None
                for q in range(min(n,900)):
                    p=(cx+random.uniform(-1,1)*(w*.46-.03-r),random.uniform(-1,.6)*(d*.45-.03-r),b2+z+r*.6+random.random()*th)
                    if proto is None:
                        if kind=='cube': bpy.ops.mesh.primitive_cube_add(size=r*1.7); proto=bpy.context.object; k=proto.modifiers.new('b','BEVEL'); k.width=r*.3; k.segments=2
                        else: bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=20,ring_count=12); proto=bpy.context.object
                        proto.data.materials.append(m); proto.data.polygons.foreach_set('use_smooth',[True]*len(proto.data.polygons)); o=proto
                    else: o=link(proto.copy())
                    o.location=p; o.rotation_euler=[random.random()*6.3 for _ in range(3)]; o.scale=(1,.62,.5) if kind=='oat' else (1.3,.7,.7) if kind=='rice' else (1,1,1)
                z+=th
        # masking tape with the meal's name, written by the app
        box('tape',(cx,-.4715,Z(SPOT['shelf2']+12+13)),(.92,.006,.25),tape,rot=(0,math.radians((-1.1,.8,-.6,1.2)[i]),0))
    box('fascia',(0,-.43,Z(SPOT['shelf2'])-.17),(4.9,.06,.29),dark,.01)
    # below the shelf the page takes over, so it goes to black
    if True:
        for o in P: o.visible_camera=False
# ----- light -----
area((0,-3.4,.9),(0,0,Z(320)),2.4,190,(.95,.98,1)); area((-1.2,-1.2,.2),(0,0,Z(330)),.9,40,(.9,.96,1))
area((-3.4,-1.6,Z(260)),(0,0,Z(360)),1.2,34,(.16,.48,1.0)); area((3.4,-1.6,Z(260)),(0,0,Z(360)),1.2,34,(.16,.48,1.0))
if what!='plate':
    area((0,-2.8,Z(500)),(0,0,Z(660)),3.6,125,(.95,.98,1),sy=.6); area((0,-.1,Z(494)),(0,0,Z(690)),4.2,26,(.55,.80,1),sy=.12)
if what=='plate':
    c.data.shift_x=0; W=2.9; c.location=(P0[0],-D,P0[2]); c.data.lens=36*D/W; c.data.shift_y=0; s.render.resolution_x=s.render.resolution_y=int(290*scale)
if len(ARGS)>5:  # only a part: x0,y0,x1,y1 in points, for trying things out
    a=[float(v) for v in ARGS[5].split(',')]; s.render.use_border=s.render.use_crop_to_border=True; s.render.border_min_x=a[0]/440; s.render.border_max_x=a[2]/440; s.render.border_min_y=1-a[3]/956; s.render.border_max_y=1-a[1]/956
s.render.filepath=out; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if what=='plate' else 'RGB'
bpy.ops.render.render(write_still=True)
