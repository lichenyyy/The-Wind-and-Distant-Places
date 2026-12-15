"""Pre-editor contract: terrain, mesh catalog, materials, sightlines and route reachability."""
from pathlib import Path
import hashlib, json, math, collections
import numpy as np
from PIL import Image

ue=Path(__file__).resolve().parents[1]
art=ue/'SourceArt'
def data(name):return json.loads((art/'Data'/(name+'.json')).read_text())
def verify_manifest():
    manifest=art/'SHA256SUMS'
    records={}
    for line in manifest.read_text().splitlines():
        expected,name=line.split('  ',1)
        target=ue/name
        assert target not in records and art in target.resolve().parents, name
        assert hashlib.sha256(target.read_bytes()).hexdigest()==expected,name
        records[target]=expected
    assert set(records)=={f for f in art.rglob('*') if f.is_file() and f!=manifest}
    print('Verified SHA-256 for',len(records),'source files')
verify_manifest()
scene=data('scene')
meshes=data('built')|data('scans')
assert set(meshes)=={f.stem for f in (art/'Meshes').glob('*.fbx')}
assert set(scene['clusters'])<=set(meshes)
for key,inst in scene['clusters'].items():
    assert len(inst)>0 and all(len(t)==7 and all(math.isfinite(n) for n in t) and min(t[4:])>0 for t in inst)
for name in ['Bark','Tile','Slate','Timber','Plaster','Stone','Granite','Path','Meadow','Paving','Shingle',
             'Moss','Boulder','Daisy','Grass','Fern']:
    for suffix in ('DN' if name in ['Moss','Boulder','Daisy','Grass','Fern'] else 'DNR'):
        assert len(list((art/'Textures').glob(name+'_'+suffix+'.*')))==1,(name,suffix)
assert [item['key'] for item in scene['sites']]==[
    'Spawn','BlossomLane','Grove','Lake','Square','Ridge','Overlook','ForestPool','Bridge','Roofs']
assert scene['clusters']['Petal']==scene['clusters']['YoshinoBark']+scene['clusters']['AkebonoBark']
for key in scene['clusters']:
    if key.endswith('Crown'):
        assert scene['clusters'][key]==scene['clusters'][key.replace('Crown','Bark')]
assert len(data('paths'))>0 and all(row['w']>0 and len(row['pts'])>2 for row in data('paths'))
for f in (art/'Textures').iterdir():
    with Image.open(f) as img:
        assert min(img.size)>=512
        if f.stem in ('Petals','Joinery','Daisy_D','Fern_D','Grass_D'):assert 'A' in img.getbands()
        img.verify()
grid=(np.fromfile(art/'Data/Valley.r16',dtype='<u2').astype(float).reshape(505,505)-32768)/320
print(len(meshes),'FBX',len(list((art/'Textures').iterdir())),'textures',sum(map(len,scene['clusters'].values())),'instances', 'altitude',grid.min(),grid.max())
# Check the actual collision plan, not just geometric distance between points.
z,x=np.mgrid[-126:126.01:.5,-126:126.01:.5]
height=grid.copy()
denied=np.zeros_like(height,dtype=bool)
for X,Z,H,w,d,h,yaw in scene['barriers']:
    a=math.radians(yaw)
    u=np.abs((x*100-X)*math.cos(a)+(z*100-Z)*math.sin(a))
    v=np.abs((z*100-Z)*math.cos(a)-(x*100-X)*math.sin(a))
    if 28<h*2<39 and w>100:
        inside=(u<=w)&(v<=d)
        height[inside]=np.maximum(height[inside],(H+h)*.01)
    else:
        denied|=(u<w+32)&(v<d+32)
ok=(height>=.015)&~denied&((x/81)**2+(z/79)**2<1)
def idx(pos):return (round(252+pos[1]/50),round(252+pos[0]/50))
def walk(start):
    seen=set([start])
    q=collections.deque(seen)
    while q:
        i,j=q.popleft()
        for p in [(i-1,j),(i+1,j),(i,j-1),(i,j+1)]:
            if p in seen or not ok[p] or abs(height[p]-height[i,j])>.545:continue
            seen.add(p);q.append(p)
    return seen
start=idx(scene['sites'][0]['location'])
assert ok[start],'spawn blocked'
seen=walk(start)
for t in scene['sites']:
    at=idx(t['location'])
    print(t['key'],at,round(height[at],2),round(t['location'][2]*.01-height[at],2),
          'photo' if t['key'] in ('Overlook','Roofs','Bridge') else 'walk')
    if t['key'] not in ('Overlook','Roofs','Bridge'):
        assert at in seen,t
for seat in scene['seats']:
    row,col=idx(seat)
    assert any((row+a,col+b) in seen for a in range(-4,5) for b in range(-4,5)),seat
assert (218,395) not in seen and grid[220,395]<0
assert grid[220,376]<0 and height[220,376]>2.52 and (220,376) in seen
print('Reachable walkable samples',len(seen),'All 7 benches, both sides of the stream and 7 ground views OK')
