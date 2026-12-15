"""Blender 4.3 background conversion. Nothing in a user's .blend file is touched."""
from pathlib import Path
import bpy, json, sys, math
from mathutils import Vector

UE = Path(__file__).resolve().parents[1]
dest = UE/'SourceArt'/'Meshes'
source = Path(sys.argv[sys.argv.index('--')+1])
meta = {}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def export(obj,name,material,**extra):
    mesh=obj.data
    mesh.update()
    assert mesh.uv_layers.active and len(mesh.polygons)
    assert all(math.isfinite(f) for v in mesh.vertices for f in v.co)
    limits=[list(map(lambda n:round(n,4),k)) for k in zip(*[(min(a),max(a)) for a in zip(*(v.co[:] for v in mesh.vertices))])]
    bpy.ops.object.select_all(action='DESELECT')
    obj.name=name
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    result=bpy.ops.export_scene.fbx(filepath=str(dest/(name+'.fbx')),use_selection=True,
        use_mesh_modifiers=False,object_types={'MESH'},axis_forward='Y',axis_up='Z',add_leaf_bones=False,
        bake_anim=False,use_custom_props=False,apply_unit_scale=True,global_scale=1.0,apply_scale_options='FBX_SCALE_NONE',
        mesh_smooth_type='FACE',colors_type='SRGB',path_mode='STRIP',use_triangles=True)
    assert 'FINISHED' in result
    meta[name]=dict(material=material,bounds=limits,triangles=sum(len(p.vertices)-2 for p in mesh.polygons),**extra)
    print(name,meta[name],flush=True)
def scanned():
    sets={'Boulder':('boulder_01',1),'Moss':('rock_moss_set_01',3),'Fern':('fern_02',2),
        'Grass':('grass_medium_02',2),'Daisy':('flower_gazania',3)}
    for label,(key,count) in sets.items():
        reset()
        bpy.ops.import_scene.gltf(filepath=str(source/key/(key+'.gltf')))
        plants=label in ('Fern','Daisy','Grass')
        meshes=sorted([o for o in bpy.context.scene.objects if o.type=='MESH'],key=lambda o:len(o.data.polygons))
        # Select complete, inexpensive plant variants, not the full collection as one clump.
        indices={'Fern':[0,3],'Grass':[0,2],'Daisy':[0,1,2],'Moss':[1,3,5],'Boulder':[0]}[label]
        for j,ix in enumerate(indices):
            obj=meshes[ix]
            obj.data=obj.data.copy()
            bpy.ops.object.select_all(action='DESELECT')
            obj.select_set(True);bpy.context.view_layer.objects.active=obj
            bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
            obj.location=(0,0,0)
            mesh=obj.data
            mid=sum((Vector(c) for c in obj.bound_box),Vector((0,0,0)))/8
            if plants:mid.z=min(v.co.z for v in mesh.vertices)
            for v in mesh.vertices:v.co-=mid
            mesh.materials.clear()
            # A single texture set per species, materials are rebuilt in the editor.
            export(obj,label+str(j+1),label,nanite=not plants)
    assert len(meta)==sum(v[1] for v in sets.values())
    (UE/'SourceArt/Data/scans.json').write_text(json.dumps(meta,indent=1)+'\n')
if (source/'boulder_01').is_dir():
    scanned()
else:
    import numpy as np
    for path in sorted(source.glob('*.json')):
        reset()
        info=json.loads(path.read_text())
        co=np.array(info.pop('pos'),dtype='f').reshape((-1,3))
        uv=np.array(info.pop('uv'),dtype='f').reshape((-1,2))
        col=np.array(info.pop('rgb'),dtype='f').reshape((-1,3)).clip(0,1)
        tris=np.array(info.pop('tris'),dtype='i').reshape((-1,3))
        p=co[tris]
        ok=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)>1e-7
        idx,inv=np.unique(tris[ok].flatten(),return_inverse=True)
        tris=inv.reshape((-1,3))
        mesh=bpy.data.meshes.new(path.stem)
        obj=bpy.data.objects.new(path.stem,mesh)
        bpy.context.scene.collection.objects.link(obj)
        mesh.from_pydata(co[idx].tolist(),[],tris.tolist())
        mesh.update()
        mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',uv[idx][tris.flatten()].reshape(-1))
        attr=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
        rgba=np.ones((tris.size,4),dtype='f')
        rgba[:,:3]=col[idx][tris.flatten()]
        attr.data.foreach_set('color_srgb',rgba.reshape(-1))
        if info['material'] in ('Bark','Alpine','Water'):
            mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype='bool'))
        export(obj,path.stem,**info)
    catalog=UE/'SourceArt/Data/built.json'
    if catalog.is_file() and set(meta) < set(json.loads(catalog.read_text())):
        meta=json.loads(catalog.read_text())|meta
    catalog.write_text(json.dumps(meta,indent=1)+'\n')
