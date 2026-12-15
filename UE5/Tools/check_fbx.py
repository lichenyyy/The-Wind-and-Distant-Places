"""Round-trip the supplied FBX files in Blender. This is not an Unreal test."""
from pathlib import Path
import json, bpy, math, sys
from io_scene_fbx import parse_fbx
src=Path(__file__).resolve().parents[1]/'SourceArt'
files=sorted((src/'Meshes').glob('*.fbx'))
records={}
for filename in ('scans','built'):
    file=src/'Data'/(filename+'.json')
    if file.exists():records.update(json.loads(file.read_text()))
assert files and {f.stem for f in files}==set(records)
bpy.ops.wm.read_factory_settings(use_empty=True)
total=0
for f in files:
    # Re-importing to Blender reverses its own axis conversion. Inspect raw
    # FBX nodes too, because the UE importer deliberately uses convert_scene=False.
    raw,_=parse_fbx.parse(str(f))
    for objects in raw.elems:
        if objects.id!=b'Objects':continue
        for model in objects.elems:
            if model.id!=b'Model':continue
            props={q.props[0]:q.props[-3:] for group in model.elems if group.id==b'Properties70' for q in group.elems if q.id==b'P'}
            assert all(abs(i)<.001 for i in props.get(b'Lcl Rotation',[])),f
            assert all(abs(i-100)<.002 for i in props[b'Lcl Scaling']),f
    bpy.ops.import_scene.fbx(filepath=str(f),use_image_search=False)
    objs=list(bpy.context.selected_objects)
    assert len(objs)==1 and objs[0].type=='MESH',f
    obj=objs[0];m=obj.data
    assert m.uv_layers.active,f
    if f.stem in ('AkebonoCrown','YoshinoCrown','TownSigns'):
        values=[uv.uv.y for uv in m.uv_layers.active.data]
        if f.stem=='TownSigns':assert min(values)>.75,f
        else:assert max(values)<.25,f
    assert not m.validate(verbose=True),f
    assert all(math.isfinite(v.normal.length) and v.normal.length>.97 for v in m.vertices),f
    assert all(math.isfinite(x) for uv in m.uv_layers.active.data for x in uv.uv),f
    assert len(m.polygons)==records[f.stem]['triangles'],f
    total+=len(m.polygons)
    for axis,coords in enumerate(zip(*[obj.matrix_world@v.co for v in m.vertices])):
        for i,value in enumerate([min(coords),max(coords)]):
            expected=records[f.stem]['bounds'][i][axis]
            assert abs(expected-value)<.002,(f,value,expected)
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(m)
print('FBX OK',len(files),'meshes',total,'triangles')
