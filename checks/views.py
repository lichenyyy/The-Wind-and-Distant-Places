"""Fixed lenses for reproducible, full WebGL scene frames. No HUD or filters."""
from pathlib import Path
import argparse,subprocess,base64,shutil,time
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('out',type=Path)
parser.add_argument('views',nargs='*',default=['gate','pier','grove','hill','town','above'])
parser.add_argument('--width',type=int,default=1056)
parser.add_argument('--quality',type=int,default=1)
parser.add_argument('--height',type=int)
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
js="""
import {createRenderer} from './src/render.js'
import {places,walkY} from './src/land.js'
import {animateValley} from './src/life.js'
const canvas=document.getElementById('game'),g=createRenderer(canvas)
async function launch(){
 await g.init(async()=>{})
 const tick=animateValley(g)
 window.shot=([id,hour,T,quality])=>{
  let p=places.find(p=>p.id===id)
  let v=p?{...p,y:walkY(p.x,p.z)+1.62,fov:p.fov||64}:null
  const extra={
    above:[55,52,-1.02,-.41,63,42],
    roofs:[-56,27,1,-.27,68,26],
    lane:[-22,6,-.41,.17,67],
    street:[-35.4,4.5,.12,.12,71],
    cafe:[-25,-10,-2.56,.15,69],
    edge:[-11.6,31,-.42,.07,65],
    up:[-6.9,35,-1.06,.53,71],
    back:[-5.2,36,2.54,.24,68],
    shore:[-6,28.7,.52,.03,68],
    downhill:[-3.2,38.5,-.29,.025,64],
    valley:[4,46,.02,-.06,59],
    garden:[-25,-5,-.78,.14,68],
    high:[-57,41,.82,-.16,65]
  }
  if(extra[id]){const [x,z,yaw,pitch,fov,y]=extra[id];v={x,z,yaw,pitch,fov,y:y??walkY(x,z)+1.62}}
  if(!v)throw Error('Missing view '+id)
  g.resize(quality)
  tick(T);const start=performance.now()
  g.draw(v,hour,{rain:0,cloud:0,mist:0},T,0,true)
  const url=canvas.toDataURL('image/jpeg',.956)
  return [url.split(',')[1],g.renderer.info.render,Math.round(performance.now()-start)]
 }
}
launch().catch(e=>console.error(e.stack))
"""
code=subprocess.check_output(['node','-e',"""const es=require('esbuild')
process.stdout.write(es.buildSync({stdin:{contents:require('fs').readFileSync(0,'utf8'),resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.webp':'dataurl'}}).outputFiles[0].text)"""],input=js.encode()).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':args.width,'height':args.height or round(args.width*.625)})
 p.on('console',lambda m:print(m.type,m.text[:2100],flush=True))
 p.on('pageerror',lambda e:print('Error:',e,flush=True))
 p.set_content('<canvas id="game"></canvas>')
 p.add_script_tag(content=code)
 p.wait_for_function('!!window.shot',timeout=60000)
 for name in args.views:
  shot,hr,tm=(name.split('@')+['',''])[:3]
  pic,stat,duration=p.evaluate('data=>window.shot(data)',[shot,float(hr or '9.5'),float(tm or '3.84'),args.quality])
  (args.out/(name+'.jpg')).write_bytes(base64.b64decode(pic))
  print(name,duration,'ms',stat,flush=True)
 b.close()
