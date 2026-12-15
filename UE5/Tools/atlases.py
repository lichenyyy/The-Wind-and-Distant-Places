"""Rasterize our original painted cutouts for UE material inputs, without a running game."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, subprocess, shutil
ue=Path(__file__).resolve().parents[1]
js="""
import {foliage} from './src/paint.js'
import {joinery} from './src/joinery.js'
window.writeAtlas=()=>[foliage(),joinery()].map(tex=>tex.image.toDataURL('image/png').split(',')[1])
"""
buf=subprocess.check_output(['node','-e',"""const es=require('esbuild')
process.stdout.write(es.buildSync({stdin:{contents:require('fs').readFileSync(0,'utf8'),resolveDir:process.cwd()},bundle:true,minify:true,write:false,loader:{'.webp':'dataurl'}}).outputFiles[0].text)"""],input=js.encode(),cwd=ue.parent)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    page=b.new_page()
    page.add_script_tag(content=buf.decode())
    for key,data in zip(['Petals','Joinery'],page.evaluate('writeAtlas()')):
        (ue/'SourceArt'/'Textures'/(key+'.png')).write_bytes(base64.b64decode(data))
    b.close()
