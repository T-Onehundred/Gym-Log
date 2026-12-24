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
def srgb(x): x=np.maximum(x,0); return np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def neutral(c):
    """Khronos PBR Neutral, so passes added up by hand look like Blender's own"""
    c=np.maximum(c,0); start=.8-.04; des=.15; x=c.min(-1,keepdims=True); off=np.where(x<.08,x-6.25*x*x,.04); c=c-off; p=c.max(-1,keepdims=True); d=1-start; n=1-d*d/(p+d-start); o=c*(n/np.maximum(p,1e-6)); g=1-1/(des*(p-n)+1); o=o*(1-g)+n*g; return np.where(p<start,c,o)
