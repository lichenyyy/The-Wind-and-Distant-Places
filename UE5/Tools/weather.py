"""Prepare small, seeded particle meshes. Niagara overrides are optional."""
from pathlib import Path
import sys, json, random, math
src=Path(__file__).resolve().parents[1]/'SourceArt'/'Data'
tmp=Path(sys.argv[1]).resolve()
tmp.mkdir(exist_ok=True,parents=True)
rng=random.Random(34771)
scene=json.loads((src/'scene.json').read_text())
def patch(name,count,width,height):
    payload=dict(pos=[],rgb=[],tris=[],uv=[],material=name)
    for i in range(count):
        t,u=rng.random(),rng.random()
        x,y=(rng.random()-.5)*width,(rng.random()-.5)*width
        h=t*height
        if name!='Petal':h-=height*.5
        angle=rng.random()*math.tau
        if name=='Petal':
            size=.009+u*.012
            outline=[(0,-1),(.69,.05),(.47,.87),(0,.63),(-.49,.85),(-.676,.11)]
            color=(1.,.67+u*.26,.82+u*.14)
        elif name=='Rain':
            size=.0058
            outline=[(-1,0),(1,0),(3,37)]
            color=(.74,.88,.97)
        else:
            size=.008+u*.014
            outline=[(math.cos(q*math.tau/5),math.sin(q*math.tau/5)) for q in range(5)]
            color=(.91,.976,1.)
        for j,(du,dv) in enumerate(outline):
            payload['pos']+=[x+du*size*math.cos(angle),y+du*size*math.sin(angle),h+size*dv]
            payload['uv']+=[t,u]
            payload['rgb']+=color
            if j>1:
                k=len(payload['pos'])//3-1
                payload['tris']+=[k-j,k-1,k]
    (tmp/(name+'.json')).write_text(json.dumps(payload))
patch('Petal',79,7.7,6.36)
patch('Rain',3513,21,15)
patch('Snow',2449,22,15)
scene['clusters']['Petal']=[r for tree in ['YoshinoBark','AkebonoBark'] for r in scene['clusters'][tree]]
(src/'scene.json').write_text(json.dumps(scene,separators=(',',':'))+'\n')
