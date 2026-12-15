"""Run using the dedicated UE 5.5 Editor process started by Launch.ps1."""
import json, math, sys, traceback
from pathlib import Path
import unreal as u

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import surfaces as mat
from surfaces import setp
art=here.parent/'SourceArt'
output=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_saved_dir()))/'ValleyBuild'
output.mkdir(parents=True,exist_ok=True)
root='/Game/Blossoms'
MAP=root+'/ValleyOfBlossoms'
assets=u.EditorAssetLibrary
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
tools=u.AssetToolsHelpers.get_asset_tools()
V=u.Vector
def rot(yaw=0,pitch=0):return u.Rotator(roll=0,pitch=pitch,yaw=yaw)
def data(name):return json.loads((art/'Data'/(name+'.json')).read_text(encoding='utf-8'))
def require(ok,why):
    if not ok:raise RuntimeError(why)
def save(asset):
    require(assets.save_loaded_asset(asset,False),'Save failed '+asset.get_name())

def import_one(file,mesh=None):
    key=file.stem
    folder=root+('/Meshes' if mesh else '/Textures')
    target=folder+'/'+key
    if assets.does_asset_exist(target):
        item=assets.load_asset(target)
        require(isinstance(item,u.StaticMesh if mesh else u.Texture2D),'Occupied path '+target)
        return item,False
    task=setp(u.AssetImportTask(),automated=True,save=False,replace_existing=False,
        filename=str(file),destination_path=folder,destination_name=key)
    if mesh:
        # 5.5 introduced Interchange FBX. Launch.ps1 requests the legacy FBX
        # importer to honour this explicit per-asset orientation/colour setup.
        ui=setp(u.FbxImportUI(),automated_import_should_detect_type=False,import_mesh=True,
              import_as_skeletal=False,import_animations=False,import_materials=False,import_textures=False,
              mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH)
        setp(ui.get_editor_property('static_mesh_import_data'),
             convert_scene=False,convert_scene_unit=False,force_front_x_axis=False,
             transform_vertex_to_absolute=True,combine_meshes=True,import_uniform_scale=1.0,
             auto_generate_collision=False,generate_lightmap_u_vs=False,remove_degenerates=True,
             build_nanite=bool(mesh.get('nanite',False)),
             vertex_color_import_option=u.VertexColorImportOption.REPLACE,
             normal_import_method=u.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
        setp(task,factory=u.FbxFactory(),options=ui)
    tools.import_asset_tasks([task])
    objs=task.get_objects()
    result=[a for a in objs if isinstance(a,u.StaticMesh if mesh else u.Texture2D)]
    require(len(result)==1 and result[0].get_name()==key,'Unexpected asset for '+str(file))
    return result[0],True

def textures():
    result={}
    for file in sorted((art/'Textures').iterdir()):
        if file.suffix not in ('.jpg','.png'):continue
        t,new=import_one(file)
        k=file.stem
        if new:
            if k.endswith('_N'):
                setp(t,srgb=False,compression_settings=u.TextureCompressionSettings.TC_NORMALMAP)
            elif k.endswith('_R') or k in ('ValleyMask','CloudField'):
                setp(t,srgb=False,compression_settings=u.TextureCompressionSettings.TC_MASKS)
            else:
                setp(t,srgb=True,compression_settings=u.TextureCompressionSettings.TC_DEFAULT)
            save(t)
        result[k]=t
    return result

def load_geometry(catalog,library):
    meshes={}
    for name,row in catalog.items():
        sm,new=import_one(art/'Meshes'/(name+'.fbx'),row)
        box=sm.get_bounding_box()
        lo,hi=row['bounds']
        # Blender Y is north. FBX's right-handed Y becomes negative UE Y.
        for observed,expected in [(box.min,(lo[0],-hi[1],lo[2])),(box.max,(hi[0],-lo[1],hi[2]))]:
            for actual,v in zip([observed.x,observed.y,observed.z],expected):
                require(abs(actual-v*100.)<max(.45,.0015*abs(v*100.)),
                        'FBX axis or scale mismatch '+name+': '+str((actual,v*100.)))
        if new:
            sm.set_material(0,library[row['material']])
            save(sm)
        require(sm.get_material(0) is not None,'Missing slot 0 on '+name)
        meshes[name]=sm
    return meshes

def spawn(cls,label,at=(0,0,0),angle=None,tags=()):
    a=actors.spawn_actor_from_class(cls,V(*at),angle or rot())
    require(a,'Could not spawn '+label)
    a.set_actor_label(label)
    if tags:setp(a,tags=list(tags))
    return a

def movable(a,cls):
    c=a.get_component_by_class(cls)
    c.set_mobility(u.ComponentMobility.MOVABLE)
    return c

def light_rig(scene,mi):
    spawn(u.SkyAtmosphere,'Atmosphere')
    s=spawn(u.DirectionalLight,'Sun and moon',(0,0,10340),rot(-74,-46))
    sun=movable(s,u.DirectionalLightComponent)
    setp(sun,atmosphere_sun_light=True,light_source_angle=1.24,cast_shadows=True,intensity=9.1)
    sky=movable(spawn(u.SkyLight,'Sky fill',(0,0,7600)),u.SkyLightComponent)
    setp(sky,real_time_capture=True,intensity=1.22)
    fog=movable(spawn(u.ExponentialHeightFog,'Basin haze',(0,0,130)),u.ExponentialHeightFogComponent)
    setp(fog,volumetric_fog=True,fog_density=.014,fog_height_falloff=.28)
    cloud=spawn(u.StaticMeshActor,'Wind-driven cumulus',tags=['Evening'])
    shell=cloud.get_component_by_class(u.StaticMeshComponent)
    shell.set_static_mesh(assets.load_asset('/Engine/BasicShapes/Sphere.Sphere'))
    shell.set_material(0,mi)
    shell.set_collision_profile_name('NoCollision')
    shell.set_cast_shadow(False)
    cloud.set_actor_scale3d(V(1280,1280,1280))
    for i,at in enumerate(scene['lights']):
        c=movable(spawn(u.PointLight,'Lantern %02d'%i,at),u.PointLightComponent)
        c.set_light_color(u.LinearColor(1.,.447,.136,1.))
        setp(c,intensity=0.,attenuation_radius=764.,cast_shadows=False)

def grade_verges(scene):
    """Use PCG's spatial index to grade nearby grass, flowers and undergrowth.

    Source data already excludes roads. A second editor-only density pass
    trims vegetation at the road shoulder, without moving the trees or
    changing the hand-framed sight lines. Bake final scales into HISM.
    """
    try:
        mask=u.PCGPointData()
        points=[]
        for route in data('paths'):
            extent=100*(route['w']+.52)
            for x,y in route['pts']:
                pose=u.Transform()
                pose.translation=V(x*100,y*100,0)
                pose.scale3d=V(1,1,1)
                points.append(u.PCGPoint(transform=pose,density=1.,steepness=.36,
                    seed=len(points)+1857,metadata_entry=-1,
                    bounds_min=V(-extent,-extent,-20),bounds_max=V(extent,extent,20)))
        mask.set_points(points)
        require(mask.get_num_points()==len(points) and
                mask.get_density_at_position(points[0].transform.translation)>.45 and
                mask.get_density_at_position(V(20000,20000,0))==0.,'PCG path density check failed')
        changes=[]
        for name,rows in scene['clusters'].items():
            if not name.startswith(('Tuft','Lupin','Anemone','Grass','Fern','Daisy','Juniper')):continue
            for row in rows:
                d=mask.get_density_at_position(V(row[0],row[1],0))
                if d>.025:changes.append((row,1.-.42*min(1.,d)))
        require(len(changes)>0,'PCG returned no grass near the path')
        for row,factor in changes:row[6]*=factor
        return dict(points=len(points),trimmed=len(changes))
    except (AttributeError,TypeError,ValueError,RuntimeError) as exc:
        u.log_warning('Using original planted heights. PCG pass unavailable: '+str(exc))
        return dict(trimmed=0,warning=str(exc))

def assemble(world,catalog,meshes,library,scene):
    require(u.ValleyBuilder.build_terrain(library['Ground']),'Landscape import failed')
    light_rig(scene,library['Clouds'])
    for name,sm in meshes.items():
        if name in scene['clusters']:continue
        kind=catalog[name]['material']
        tags=['Evening'] if kind in ('Window','Lamp') else []
        if kind in ('Rain','Snow'):tags.append(kind)
        m=spawn(u.StaticMeshActor,name,tags=tags).get_component_by_class(u.StaticMeshComponent)
        if kind in ('Rain','Snow'):
            m.set_mobility(u.ComponentMobility.MOVABLE)
            m.set_visibility(False)
        m.set_static_mesh(sm)
        m.set_collision_profile_name('NoCollision')
        if kind in ['Water','Spray','Fall','Rain','Snow']:m.set_cast_shadow(False)
    for name,rows in scene['clusters'].items():
        obj=spawn(u.ValleyCluster,'Grove / '+name,tags=['PetalFallback'] if name=='Petal' else [])
        poses=[]
        for x,y,z,yaw,sx,sy,sz in rows:
            t=u.Transform()
            t.translation=V(x,y,z)
            t.rotation=rot(yaw).quaternion()
            t.scale3d=V(sx,sy,sz)
            poses.append(t)
        species=catalog[name]['material']
        near=species in ('Fern','Grass','Daisy','Petal') or name in ('Tuft','Lupin','Anemone')
        distance=3400 if near else 7800 if name=='Juniper' else 0
        require(obj.populate(meshes[name],poses,distance,not near and name!='DistantFir')==len(rows),
                'Instance count mismatch '+name)
    for i,(x,y,z,dx,dy,dz,yaw) in enumerate(scene['barriers']):
        a=spawn(u.ValleyBlocker,'Collision %03d'%i,(x,y,z),rot(yaw))
        a.size_volume(V(dx,dy,dz))
    for i,(x,y,z,yaw) in enumerate(scene['seats']):
        spawn(u.ValleySeat,'Rest %02d'%i,(x,y,z),rot(yaw))
    for i,d in enumerate(scene['sites']):
        a=spawn(u.CameraActor,d['key'],d['location'],rot(d['yaw'],d['pitch']),['Lens%02d'%i])
        setp(a.get_component_by_class(u.CameraComponent),field_of_view=float(d['fov']),constrain_aspect_ratio=False)
    start=scene['sites'][0]
    x,y,z=start['location']
    spawn(u.PlayerStart,'Arrive at the square',(x,y,z-58),rot(start['yaw'],start['pitch']))
    require(u.EditorLoadingAndSavingUtils.save_map(world,MAP),'Could not save the level')

def main():
    if assets.does_asset_exist(MAP):
        u.log('Preserving the existing authored map '+MAP)
        return 'kept-existing-map'
    # A dedicated process is essential. An open, edited level must never be replaced.
    require('BlossomsImport' in u.SystemLibrary.get_command_line(),'Use Launch.ps1 in a separate editor process')
    catalog=data('scans')|data('built')
    scene=data('scene')
    verges=grade_verges(scene)
    tex=textures()
    library={}
    for name in sorted({r['material'] for r in catalog.values()}|{'Ground','Clouds'}):
        instance=mat.folder+'/MI_'+name
        library[name]=assets.load_asset(instance) if assets.does_asset_exist(instance) else mat.create(name,tex)
        require(library[name],'Missing material '+name)
    meshes=load_geometry(catalog,library)
    world=u.EditorLoadingAndSavingUtils.new_blank_map(False)
    require(world,'Blank authoring level unavailable')
    assemble(world,catalog,meshes,library,scene)
    return dict(map=MAP,pcg=verges,meshes=len(meshes),textures=len(tex),materials=len(library),
                instances=sum(map(len,scene['clusters'].values())),camera_count=len(scene['sites']))

if __name__=='__main__':
    try:
        report=main()
        (output/'import.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
        u.log('VALLEY_IMPORT_OK '+str(report))
    except Exception:
        u.log_error('VALLEY_IMPORT_FAILED '+traceback.format_exc())
        raise
