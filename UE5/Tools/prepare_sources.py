"""Build a portable UE source-art shelf from verified Poly Haven downloads."""
from pathlib import Path
import datetime, hashlib, json, subprocess, sys

UE = Path(__file__).resolve().parents[1]
dest = UE/'SourceArt'/'Textures'
cache = Path(sys.argv[1]).resolve()
models = dict(Boulder='boulder_01', Moss='rock_moss_set_01', Daisy='flower_gazania', Fern='fern_02', Grass='grass_medium_02')
surfaces = dict(Bark='sakura_bark', Timber='wood_planks_grey', Tile='clay_roof_tiles_02',
    Slate='roof_slates_02', Paving='cobblestone_floor_05', Granite='rock_face_03',
    Stone='old_stone_wall_02', Path='gravel_road', Shingle='dry_river_pebbles',
    Plaster='white_plaster_rough_02', Meadow='grass_ground')
def load(file):return json.loads(file.read_text())
registry=UE/'Tools'/'provenance.json'
if registry.exists():
    sources=load(registry)
else:
    sources={key:load(cache/key/'receipt.json') for key in [*surfaces.values(),*models.values()]}
    registry.write_text(json.dumps(sources,indent=1)+'\n')

def image(*args):
    subprocess.run(['convert',*map(str,args)],check=True)

for key,n in (models|surfaces).items():
    folder=cache/n
    for rel,url,digest,_ in sources[n]:
        f=folder/rel
        if not f.exists():
            f.parent.mkdir(parents=True,exist_ok=True)
            assert url.startswith('https://dl.polyhaven.org/')
            subprocess.run(['curl','-fsSL','--retry','2',url,'-o',f],check=True)
        assert hashlib.md5(f.read_bytes()).hexdigest()==digest,rel
    diffuse = next((folder/'textures').glob('*diff*.jpg')) if key in models else folder/'Diffuse.jpg'
    alpha = folder/'Alpha.jpg'
    if alpha.exists():
        image(diffuse,alpha,'-alpha','off','-compose','CopyOpacity','-composite','-strip',dest/(key+'_D.png'))
    else:
        (dest/(key+'_D.jpg')).write_bytes(diffuse.read_bytes())
    (dest/(key+'_N.jpg')).write_bytes((folder/'nor_dx.jpg').read_bytes())
    if key in surfaces:
        (dest/(key+'_R.jpg')).write_bytes((folder/'Rough.jpg').read_bytes())
print('Verified',sum(map(len,sources.values())),'files,',len(sources),'licensed asset sets')
