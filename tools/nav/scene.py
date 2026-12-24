# The metal of the bottom bar. 1 unit = 100 points on a phone 440 wide. Needs Blender's Python (pip install bpy).
#   python3 tools/nav/scene.py base|key|key-lit 3 72 OUT      python3 tools/nav/scene.py hub|hub-on 6 64 OUT
# Save the hub pictures at 240 px and all five as WebP: night/nav-*.webp, and the same files in night-ice/.
# arch() is the line of the light. The path in nNav (index.html) is the same line: change one and the other has to follow.
import sys
import bpy, math, os, time, numpy as np
ICY=(.21,.85,1.0); DEEP=(.055,.28,1.0)
def reset(w=1080,h=1920,spp=48,alpha=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True
    c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=4; c.transmission_bounces=4; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=alpha; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.05,1); w_.node_tree.nodes['Background'].inputs[1].default_value=.25
    return s
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(name,col=(.02,.02,.022),metal=0,rough=.5,bump=0,scale=40,spec=.5,var=0,detail=6,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.15
    if bump or var:
        t=n.nodes.new('ShaderNodeTexCoord'); x=n.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=.62; n.links.new(t.outputs['Object'],x.inputs['Vector'])
        if bump: u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.02; n.links.new(x.outputs['Fac'],u.inputs['Height']); n.links.new(u.outputs['Normal'],b.inputs['Normal'])
        if var:
            r=n.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.65; r.inputs[3].default_value=max(.03,rough-var); r.inputs[4].default_value=min(1,rough+var); n.links.new(x.outputs['Fac'],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Roughness'])
    return m
def glow(m,cam=ICY,cast=DEEP,seen=1.0,power=6.0):
    """adds light to a material: one colour to look at, a deeper one thrown on everything else"""
    n=m.node_tree; b=n.nodes['Principled BSDF']; lp=n.nodes.new('ShaderNodeLightPath'); mc=n.nodes.new('ShaderNodeMix'); mc.data_type='RGBA'; mc.inputs['A'].default_value=(*[c*power for c in cast],1); mc.inputs['B'].default_value=(*[c*seen for c in cam],1); n.links.new(lp.outputs['Is Camera Ray'],mc.inputs['Factor']); n.links.new(mc.outputs['Result'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1; return m
def mesh(name,v,f,m=None,smooth=True):
    d=bpy.data.meshes.new(name); d.from_pydata(v,[],f); d.update(); o=link(bpy.data.objects.new(name,d))
    if m: d.materials.append(m)
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    return o
def box(name,loc,size,m,bev=0,seg=3,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.name=name; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bev: k=o.modifiers.new('b','BEVEL'); k.width=bev; k.segments=seg; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def cyl(name,loc,r,h,m,rot=(0,0,0),bev=0,v=128,seg=4):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=loc,rotation=rot,vertices=v); o=bpy.context.object; o.name=name; o.data.materials.append(m)
    if bev: k=o.modifiers.new('b','BEVEL'); k.width=bev; k.segments=seg; k.limit_method='ANGLE'
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def area(loc,at,size,power,col=(1,1,1),sy=None,spread=180,group=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.color=col; d.size=size; d.spread=math.radians(spread)
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=link(bpy.data.objects.new('a',d)); o.location=loc; from mathutils import Vector; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if group: o.lightgroup=group
    return o
def cam(loc,at,lens=50,ortho=None,shift=(0,0)):
    d=bpy.data.cameras.new('c'); o=link(bpy.data.objects.new('c',d)); o.location=loc; from mathutils import Vector; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); d.lens=lens; d.sensor_width=36; d.sensor_fit='HORIZONTAL'; d.shift_x,d.shift_y=shift
    if ortho: d.type='ORTHO'; d.ortho_scale=ortho
    bpy.context.scene.camera=o; return o
def render(path,quiet=True):
    s=bpy.context.scene; s.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('%s %.0fs'%(os.path.basename(path),time.time()-t),flush=True)

W=sys.argv[1]; SC=float(sys.argv[2]); SPP=int(sys.argv[3]); O=sys.argv[4].rstrip('/')+'/'
BLUE=(.045,.36,1.0); PALE=(.35,.78,1.0)
BP="M69 0H330L365 40 335 103 303 123 328 150 98 312 130 257H0L98 41Z M176 58L161 93H246L261 58Z M139 149L122 189H205L222 149Z M130 312L352 160H455L491 202 446 308 390 349H262L106 532 180 312Z M307 229L286 279H371L392 229Z"
def paths():
    import re; out=[]
    for sub in [s for s in BP.split('Z') if s.strip()]:
        t=re.findall(r'[MLHV]|-?\d+',sub); pts=[]; i=0; cmd=''; x=y=0
        while i<len(t):
            if t[i] in 'MLHV': cmd=t[i]; i+=1; continue
            if cmd in 'ML': x,y=int(t[i]),int(t[i+1]); i+=2
            elif cmd=='H': x=int(t[i]); i+=1
            else: y=int(t[i]); i+=1
            pts.append((x,y))
        out.append(pts)
    return out
def curve(name,polys,m,depth,bev=0,fill='BOTH',loc=(0,0,0),k=1,cx=0,cy=0,flip=True):
    d=bpy.data.curves.new(name,'CURVE'); d.dimensions='2D'; d.fill_mode=fill; d.extrude=depth; d.bevel_depth=bev; d.bevel_resolution=3
    for p in polys:
        s=d.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for q,(x,y) in zip(s.points,p): q.co=((x-cx)*k,(-(y-cy) if flip else y-cy)*k,0,1)
    d.materials.append(m); o=link(bpy.data.objects.new(name,d)); o.rotation_euler=(math.pi/2,0,0); o.location=loc; return o
def wire(name,pts,m,r):
    d=bpy.data.curves.new(name,'CURVE'); d.dimensions='3D'; d.bevel_depth=r; d.bevel_resolution=4; s=d.splines.new('POLY'); s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*p,1)
    d.materials.append(m); return link(bpy.data.objects.new(name,d))
def spin(name,prof,m,loc=(0,0,0),v=256,kn=0,kr=(0,0),kd=.004):
    # turned round the axis that points at you. kn: teeth cut into the part of the outline between radii kr
    V=[];F=[];n=len(prof)
    for i in range(v):
        a=2*math.pi*i/v
        for r,h in prof:
            if kn and kr[0]<=r<=kr[1]: r=r-kd*(.5+.5*math.cos(a*kn))
            V.append((loc[0]+r*math.cos(a),loc[1]-h,loc[2]+r*math.sin(a)))
    for i in range(v):
        for j in range(n-1): p=i*n+j;q=((i+1)%v)*n+j; F.append((p,p+1,q+1,q))
    return mesh(name,V,F,m)
def rnd(pts,r=.012,k=5):
    out=[]
    for i,p in enumerate(pts):
        if i in (0,len(pts)-1): out.append(p);continue
        a,b,c=Vector(pts[i-1]),Vector(p),Vector(pts[i+1]); q=min(r,(a-b).length*.45,(c-b).length*.45); s=b+(a-b).normalized()*q; e=b+(c-b).normalized()*q
        for t in range(k+1): u=t/k; w=(1-u)**2*s+2*u*(1-u)*b+u*u*e; out.append((w.x,w.y))
    return out
def world(v=.35): bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=v
CZ=-.215; CR=.392; FR=.19
def arch(off,x1=3.2):
    # the top edge: level, then a clean arc round the Hub button, joined by two soft corners. off moves it inwards
    R=CR-off; f=FR+off; fz=-off+f; d=R+f; fx=math.sqrt(d*d-(fz-CZ)**2); a=math.atan2(fz-CZ,fx); r=[]
    for k in range(33): t=a+(math.pi/2-a)*k/32; r.append((R*math.cos(t),CZ+R*math.sin(t)))   # from the right corner to the top
    b0=-math.pi/2; b1=math.atan2(CZ-fz,-fx); b1=b1 if b1<0 else b1-2*math.pi; q=[(fx+f*math.cos(b0+(b1-b0)*k/24),fz+f*math.sin(b0+(b1-b0)*k/24)) for k in range(25)]
    right=[(x1,-off)]+q+r[1:]; left=[(-x,z) for x,z in reversed(right[:-1])]; return [p for p in reversed(right+left)]
def brushed(name,col,metal=.92,r0=.24,r1=.44,k=1.0,axis='y'):
    # fine lines along the panel, the way steel is finished
    m=mat(name,col,metal,.34); n=m.node_tree; b=n.nodes['Principled BSDF']; tc=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.9,130,130); nz=n.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.2; nz.inputs['Detail'].default_value=9; nz.inputs['Roughness'].default_value=.72
    mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.30; mr.inputs[2].default_value=.70; mr.inputs[3].default_value=r0; mr.inputs[4].default_value=r1; geo=n.nodes.new('ShaderNodeNewGeometry')
    n.links.new(geo.outputs['Position'],mp.inputs['Vector']); n.links.new(mp.outputs['Vector'],nz.inputs['Vector']); n.links.new(nz.outputs['Fac'],mr.inputs[0]); n.links.new(mr.outputs[0],b.inputs['Roughness'])
    cr=n.nodes.new('ShaderNodeMapRange'); cr.inputs[1].default_value=.25; cr.inputs[2].default_value=.75; cr.inputs[3].default_value=.72; cr.inputs[4].default_value=1.25; n.links.new(nz.outputs['Fac'],cr.inputs[0]); mx=n.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; mx.inputs[0].default_value=col; n.links.new(cr.outputs[0],mx.inputs['Scale']); n.links.new(mx.outputs[0],b.inputs['Base Color'])
    bu=n.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.10*k; bu.inputs['Distance'].default_value=.004; n.links.new(nz.outputs['Fac'],bu.inputs['Height']); n.links.new(bu.outputs['Normal'],b.inputs['Normal']); return m
def rrect(x0,x1,z0,z1,r,k=8):
    P=[]
    for cx,cz,a in ((x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180),(x1-r,z0+r,270)):
        for i in range(k+1): t=math.radians(a+90*i/k); P.append((cx+r*math.cos(t),cz+r*math.sin(t)))
    return P
PIT=.88; KW=.854
def studio(k=1,b=230):
    area((-1.8,-3.4,2.6),(0,0,-.3),2.4,80*k,(1,.98,.95)); area((2.8,-2.6,1.4),(0,0,-.3),1.2,26*k,(.80,.90,1)); area((0,-1.0,3.0),(0,0,0),5.5,125*k,(.92,.96,1),.30)
    # what a flat front reflects: brighter at the top of the room than at the floor
    area((0,-13,4.4),(0,0,-.2),9,b*k,(.88,.94,1),2.4); area((-3.2,-12,1.2),(0,0,-.3),1.6,b*.34*k,(1,1,1),5)
LEDC=(.045,.36,1.)
def ledmat(on): m=mat('led',(.02,.05,.10),0,.3); glow(m,(.62,.93,1.) if on else (.030,.150,.36),LEDC,1.,(26 if on else .55)); return m
if W in('base','base-lit'):
    lit=W.endswith('lit'); s=reset(int(440*SC),int(132*SC),SPP,True); world(.30)
    lip=mat('lip',(.46,.49,.54),1,.19); body=brushed('body',(.085,.095,.112)); well=mat('well',(.003,.004,.005),0,.6)
    far=[(3.4,-1.8),(-3.4,-1.8)]
    curve('rim',[arch(0,3.4)+far],lip,.06,.011,flip=False); curve('step',[arch(.032,3.4)+far],body,.05,.007,loc=(0,-.030,0),flip=False)
    curve('chan',[arch(.050,3.4)+far],well,.02,0,loc=(0,-.0805+.02,0),flip=False)
    # the light sits in the channel, behind the front edge of the keys
    a=arch(.070,3.4); wire('led',[(x,-.086,z) for x,z in a],ledmat(lit),.0085)
    # the middle piece carries the Hub button
    hw=KW/2; top=[p for p in arch(.096,3.4) if abs(p[0])<hw]; z0=-.096
    curve('mid',[[(-hw,z0)]+top+[(hw,z0),(hw,-1.8),(-hw,-1.8)]],body,.012,.008,loc=(0,-.092,0),flip=False)
    seat=mat('seat',(.004,.005,.006),.3,.5); spin('seat',rnd([(0,-.02),(.293,-.02),(.297,.010),(.305,.014),(.313,.004),(.313,-.03)],.004),lip,(0,-.112,CZ),v=360); spin('hole',[(0,.004),(.293,.004)],seat,(0,-.112,CZ))
    studio(); cam((0,-10,-.46),(0,0,-.46),ortho=4.4); render(O+W+'.png')
if W in('key','key-lit'):
    lit=W.endswith('lit'); s=reset(int(88*SC),int(120*SC),SPP,True); world(.30); body=brushed('body',(.085,.095,.112))
    hw=KW/2; curve('key',[rrect(-hw,hw,-1.6,-.096,.030)],body,.012,.0095,loc=(0,-.092,0),flip=False)
    if lit:
        # unseen by the camera here: the strip above, throwing its light down the key
        w=wire('led',[(-.36,-.150,-.060),(.36,-.150,-.060)],ledmat(True),.010); w.visible_camera=False; area((0,-.55,.10),(0,-.10,-.42),.66,5.2,(.10,.45,1.),.12); area((0,-1.5,-.05),(0,-.10,-.46),.5,1.5,(.10,.42,1.),.3)
    studio(); cam((0,-10,-.60-.0),(0,0,-.60),ortho=1.2); bpy.context.scene.camera.data.sensor_fit='VERTICAL'; render(O+W+'.png')
if W in('hub','hub-on'):
    on=W.endswith('on'); s=reset(int(80*SC),int(80*SC),SPP,True); world(.30)
    steel=mat('steel',(.60,.64,.70),1,.24); q=steel.node_tree; qb=q.nodes['Principled BSDF']; qb.inputs['Anisotropic'].default_value=.8; qt=q.nodes.new('ShaderNodeTangent'); qt.direction_type='RADIAL'; qt.axis='Y'; q.links.new(qt.outputs[0],qb.inputs['Tangent']); area((-1.2,-12,2.4),(0,0,0),2.2,95,(.95,.98,1)); dish=mat('dish',(.080,.092,.115),1,.30); n=dish.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Anisotropic'].default_value=.92
    tg=n.nodes.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Y'; n.links.new(tg.outputs[0],b.inputs['Tangent'])
    led=mat('led',(.02,.05,.10),0,.3); glow(led,(.70,.96,1.) if on else (.10,.44,.92),(.045,.36,1.),1.,16 if on else 2.6)
    # knurled grip, a ring of light, then a dish turned on a lathe
    spin('grip',rnd([(.268,.00),(.268,.092),(.281,.116),(.309,.116),(.327,.094),(.327,.00)],.004),steel,v=720)
    spin('cut',rnd([(.3265,.02),(.3265,.050),(.334,.046),(.334,.02)],.003),mat('cut',(.03,.035,.042),1,.3),v=720)
    spin('ring',rnd([(.247,.050),(.247,.070),(.264,.070),(.264,.050)],.004),led,v=360)
    ds=spin('dish',rnd([(.0005,.040),(.10,.044),(.200,.058),(.234,.080),(.247,.080),(.247,.04)],.010),dish,v=360)
    m=mat('bp',(.03,.10,.2),0,.22); glow(m,(.86,.99,1.) if on else (.36,.84,1.),(.045,.40,1.),1.12 if on else 1.05,15 if on else 5); side=mat('bs',(.55,.60,.68),1,.18); k=.345/532
    curve('bpb',paths(),side,.018,.004,loc=(0,-.066,0),k=k,cx=245.5,cy=270); curve('bpf',paths(),m,.003,.0,loc=(0,-.0885,0),k=k*.985,cx=245.5,cy=270)
    studio(1.05); cam((0,-10,0),(0,0,0),ortho=.80); render(O+W+'.png')
