"""Blender-only composition diagnostics from source FBX. No UE rendering or reference images."""
import bpy, math, numpy as np, json, sys
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
art=Path(__file__).resolve().parents[1]/'SourceArt'
def data(n):return json.loads((art/'Data'/(n+'.json')).read_text())
meta=data('scans')|data('built')
layout=data('scene')
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=20
s.cycles.use_denoising=False
s.cycles.max_bounces=2
s.cycles.transparent_max_bounces=44
s.render.resolution_x=640
s.render.resolution_y=360
s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=93
s.render.use_stamp=True
for key in ('time','date','render_time','frame','scene','camera','filename','memory','lens','hostname','marker','strip'):
    if hasattr(s.render,'use_stamp_'+key):setattr(s.render,'use_stamp_'+key,False)
s.render.use_stamp_note=True
s.render.stamp_font_size=14
s.render.stamp_background=(.025,.038,.065,.88)
s.world=bpy.data.worlds.new('Diagnostic sky')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.67,1.,1.)
s.world.node_tree.nodes['Background'].inputs[1].default_value=1.14
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object
sun.data.energy=3.88
sun.data.angle=.075
sun.rotation_euler=Vector((.5,.62,-.839)).to_track_quat('-Z','Y').to_euler()
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def surface(obj,kind):
    mat=bpy.data.materials.new(kind)
    mat.use_nodes=True
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    g=mat.node_tree
    n=g.nodes['Principled BSDF']
    link=g.links.new
    def mul(a,b):
        x=g.nodes.new('ShaderNodeMixRGB');x.blend_type='MULTIPLY'
        x.inputs[0].default_value=1.
        for i,v in enumerate((a,b)):
            if isinstance(v,tuple):x.inputs[i+1].default_value=v
            else:link(v,x.inputs[i+1])
        return x.outputs[0]
    def tex(name):
        t=g.nodes.new('ShaderNodeTexImage')
        t.image=bpy.data.images.load(str(next((art/'Textures').glob(name+'.*'))),check_existing=True)
        return t
    def constant(c):
        x=g.nodes.new('ShaderNodeRGB')
        x.outputs[0].default_value=c
        return x.outputs[0]
    if kind=='Ground':
        mask=tex('ValleyMask')
        mask.image.colorspace_settings.name='Non-Color'
        ch=g.nodes.new('ShaderNodeSeparateColor')
        link(mask.outputs[0],ch.inputs[0])
        def mix(a,b,i):
            x=g.nodes.new('ShaderNodeMixRGB');link(ch.outputs[i],x.inputs[0]);link(a,x.inputs[1]);link(b,x.inputs[2]);return x.outputs[0]
        albedo=mix(mix(constant((.18,.345,.076,1.)),mix(constant((.59,.406,.241,1.)),constant((.41,.349,.295,1.)),1),0),constant((.54,.405,.308,1.)),2)
    elif kind in ('Daisy','Grass','Fern','Boulder','Moss'):
        t=tex(kind+'_D')
        albedo=t.outputs[0]
        if kind not in ('Boulder','Moss'):link(t.outputs[1],n.inputs['Alpha'])
    else:
        tint=g.nodes.new('ShaderNodeVertexColor')
        assert obj.data.color_attributes, obj.name
        tint.layer_name=obj.data.color_attributes[0].name
        albedo=tint.outputs[0]
        if kind in ('Signs','Joinery','Window','Flowers'):
            t=tex('Petals' if kind in ('Flowers','Signs') else 'Joinery')
            link(t.outputs[1],n.inputs['Alpha'])
            albedo=mul(albedo,t.outputs[0])
        if kind in ('Stone','Tile','Timber','Slate','Plaster','Bark','Alpine'):
            # Approximate the game shader's grain. This also reveals rotated
            # or stretched wall/roof UVs, invisible under vertex colour alone.
            material='Granite' if kind=='Alpine' else kind
            grain=tex(material+'_D')
            adjust=g.nodes.new('ShaderNodeMapRange')
            adjust.inputs['To Min'].default_value=.68
            adjust.inputs['To Max'].default_value=2.39
            link(grain.outputs[0],adjust.inputs['Value'])
            albedo=mul(albedo,adjust.outputs[0])
            n.inputs['Roughness'].default_value=.72
        if kind=='Water':
            n.inputs['Roughness'].default_value=.093
            n.inputs['Metallic'].default_value=.47
            n.inputs['Alpha'].default_value=.84
        if kind=='Lamp':
            n.inputs['Emission Color'].default_value=(1,.65,.29,1.)
            n.inputs['Emission Strength'].default_value=1.3
    link(albedo,n.inputs['Base Color'])

N=505
z=np.fromfile(art/'Data/Valley.r16',dtype='<u2').astype(float)
xx,yy=np.meshgrid(np.arange(N)*.5-126,126-np.arange(N)*.5)
v=np.column_stack([xx.reshape(-1),yy.reshape(-1),(z-32768)/320])
ids=np.arange(N*N).reshape(N,N)[:-1,:-1].reshape(-1)
quads=np.column_stack([ids,ids+N,ids+N+1,ids+1])
land=bpy.data.meshes.new('Terrain')
land.from_pydata(v.tolist(),[],quads.tolist())
uv=np.column_stack([(v[:,0]+126)/252,(v[:,1]+126)/252])
land.uv_layers.new(name='UV').data.foreach_set('uv',uv[quads.reshape(-1)].astype('f').reshape(-1))
land.polygons.foreach_set('use_smooth',np.ones(len(quads),dtype='bool'))
terrain=bpy.data.objects.new('Landscape grid',land)
s.collection.objects.link(terrain)
surface(terrain,'Ground')
library={}
for name,row in meta.items():
    if name in ('Petal','Rain','Snow'):continue
    bpy.ops.import_scene.fbx(filepath=str(art/'Meshes'/(name+'.fbx')),use_image_search=False)
    obj=bpy.context.selected_objects[0]
    surface(obj,row['material'])
    if name in layout['clusters']:
        library[name]=obj.data
        bpy.data.objects.remove(obj,do_unlink=True)
for name,poses in layout['clusters'].items():
    if name=='Petal':continue
    for i,(x,y,h,yaw,sx,sy,sz) in enumerate(poses):
        obj=bpy.data.objects.new(name+str(i),library[name])
        s.collection.objects.link(obj)
        obj.location=(x*.01,-y*.01,h*.01)
        obj.scale=(sx,sy,sz)
        obj.rotation_euler.z=-math.radians(yaw)
cam=bpy.data.objects.new('Survey',bpy.data.cameras.new('Survey'))
s.collection.objects.link(cam);s.camera=cam
cam.data.clip_end=950
s.render.use_persistent_data=True
for p in layout['sites']:
    if args[1:] and p['key'] not in args[1:]:continue
    x,y,h=p['location']
    cam.location=(x*.01,-y*.01,h*.01)
    a=math.radians(-p['yaw']);b=math.radians(p['pitch'])
    cam.rotation_euler=Vector((math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))).to_track_quat('-Z','Y').to_euler()
    cam.data.angle=math.radians(p['fov'])
    s.render.stamp_note_text='BLENDER  /  FBX LAYOUT CHECK     '+p['key']
    s.render.filepath=str(out/(p['key']+'.jpg'))
    bpy.ops.render.render(write_still=True)
