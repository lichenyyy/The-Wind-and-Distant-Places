import { build } from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const bundle=await build({entryPoints:['src/main.js'],bundle:true,minify:true,legalComments:'inline',loader:{'.webp':'dataurl'},write:false,format:'iife',target:'es2020'})
const src=await readFile('index.html','utf8'),css=await readFile('src/style.css','utf8'),license=await readFile('node_modules/three/LICENSE','utf8')
const html=src.replace('/*STYLE*/',()=>css).replace('/*CODE*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html+'\n<!--\n'+license+'\n-->')
console.log('dist/index.html', Math.round(html.length/1024)+' KiB')
