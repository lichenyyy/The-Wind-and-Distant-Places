import { build } from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const bundle=await build({entryPoints:['src/main.js'],bundle:true,minify:true,legalComments:'inline',loader:{'.webp':'dataurl'},write:false,format:'iife',target:'es2020'})
const src=await readFile('index.html','utf8'),css=await readFile('src/style.css','utf8'),license=await readFile('node_modules/three/LICENSE','utf8')
const cover=await readFile('assets/cover.jpg').catch(()=>null)
const style=css.replace('url("COVER")',()=>cover?'url(data:image/jpeg;base64,'+cover.toString('base64')+')':'linear-gradient(140deg,#96c9d9,#6f8094)')
const html=src.replace('/*STYLE*/',()=>style).replace('/*CODE*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html+'\n<!--\n'+license+'\n-->')
console.log('dist/index.html', Math.round(html.length/1024)+' KiB')
await writeFile('dist/guide.html',await readFile('guide.html'))
if(cover)await writeFile('dist/valley.jpg',cover)
