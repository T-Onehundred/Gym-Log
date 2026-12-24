# a warm gym with a loaded bar on the platform, shot like a phone photo
from common import *; import sys, random
from mathutils import Vector
SC=float(sys.argv[2]); s=reset(int(1080*SC),int(1920*SC),int(sys.argv[3])); random.seed(2); s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
rub=mat('rub',(.028,.029,.031),0,.86,bump=.6,scale=150,var=.06); mesh('fl',[(-8,-6,0),(8,-6,0),(8,9,0),(-8,9,0)],[(0,1,2,3)],rub,False)
def wood():
    m=mat('wood',(.42,.24,.11),0,.38,var=.08,scale=8,coat=.3); n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(14,.9,1); x=n.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=3; x.inputs['Detail'].default_value=9; r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=(.24,.115,.045,1); r.color_ramp.elements[1].position=.75; r.color_ramp.elements[1].color=(.55,.33,.155,1); n.links.new(t.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],x.inputs['Vector']); n.links.new(x.outputs['Fac'],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color']); return m
wd=wood()
for i in range(9): box('pl',(-1.12+i*.28,.6,.012),(.277,3.4,.05),wd,.003,2)
# brick wall
bk=mat('brick',(.30,.12,.075),0,.9,bump=.6,scale=30); n=bk.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); br=n.nodes.new('ShaderNodeTexBrick'); br.inputs['Color1'].default_value=(.32,.13,.08,1); br.inputs['Color2'].default_value=(.20,.075,.05,1); br.inputs['Mortar'].default_value=(.22,.20,.18,1); br.inputs['Scale'].default_value=3.4; br.inputs['Mortar Size'].default_value=.018; n.links.new(t.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],br.inputs['Vector']); n.links.new(br.outputs[0],b.inputs['Base Color'])
mesh('wall',[(-8,4.6,0),(8,4.6,0),(8,4.6,9),(-8,4.6,9)],[(0,1,2,3)],bk,False)
st=mat('st',(.55,.56,.58),1,.28,var=.08,scale=20); blk=mat('blk',(.02,.02,.022),.2,.5,var=.1,scale=12); pr=mat('pr',(.018,.018,.02),0,.55,bump=.25,scale=90,var=.1)
# rack
for x in (-.62,.62):
    for y in (2.2,3.3): box('u',(x,y,1.2),(.075,.075,2.4),blk,.006)
    box('b',(x,2.75,2.36),(.075,1.1,.075),blk,.006); box('b',(x,2.75,.1),(.075,1.1,.075),blk,.006); box('sp',(x,1.95,.95),(.06,.5,.05),st,.006)
box('t',(0,2.2,2.36),(1.24,.075,.075),blk,.006); cyl('pu',(0,3.3,2.36),.018,1.24,st,rot=(0,math.pi/2,0))
def plate(x,y,z,r,w,m=pr):
    cyl('pp',(x,y,z),r,w*.55,m,rot=(0,math.pi/2,0),bev=.004); 
    bpy.ops.mesh.primitive_torus_add(major_radius=r-.018,minor_radius=.018,major_segments=96,location=(x,y,z),rotation=(0,math.pi/2,0)); o=bpy.context.object; o.scale=(1,1,w/.036); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); cyl('hb',(x,y,z),.055,w,st,rot=(0,math.pi/2,0),bev=.004)
def bar(y,z,ps):
    cyl('br',(0,y,z),.0142,2.0,st,rot=(0,math.pi/2,0))
    for q in (-1,1):
        cyl('sl',(q*.86,y,z),.025,.42,st,rot=(0,math.pi/2,0),bev=.003); x=.69
        for r,w in ps: plate(q*(x+w/2),y,z,r,w); x+=w+.004
bar(.35,.225,[(.225,.06),(.225,.06),(.16,.04)]); bar(2.05,1.42,[(.225,.055)])
# dumbbells on a rack to the side
for sx in (-1,1):
    for k,z in enumerate((.42,.86,1.30)):
        box('sh',(sx*2.3,3.6,z-.09),(1.9,.42,.03),blk,.004)
        for i in range(6):
            x=sx*2.3-.78+i*.31; r=.085-.012*k
            for y in (3.46,3.72): cyl('d',(x,y,z),r,.12,pr,rot=(math.pi/2,0,0),bev=.012,v=6)
            cyl('dh',(x,3.59,z),.016,.2,st,rot=(math.pi/2,0,0),v=24)
# lights: warm strips and a window's worth of daylight
def lamp_(x,y): 
    m=mat('L',(1,1,1)); m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.80,.58,1); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=14; cyl('bl',(x,y,2.95),.06,.1,m,bev=.03); cyl('cd',(x,y,3.6),.004,1.3,blk,v=8)
for x in (-1.9,-.65,.65,1.9): lamp_(x,3.9)
area((-3.4,-1.5,2.6),(0,1,.6),2.2,170,(.78,.88,1)); area((0,1.2,3.4),(0,1,0),2.6,110,(1,.84,.66)); area((2.6,3,3),(0,4.4,1.4),1.4,60,(1,.72,.45))
c=cam((-.80,-2.7,1.30),(.12,1.7,1.12),33); c.data.dof.use_dof=True; c.data.dof.focus_distance=3.1; c.data.dof.aperture_fstop=1.6
s.view_settings.exposure=.85
render(sys.argv[1])
