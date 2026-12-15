import http from 'node:http'
import {readFile} from 'node:fs/promises'
const files={'/':'index.html','/index.html':'index.html','/WindValley.html':'index.html','/WindValley.zip':'WindValley.zip','/guide':'guide.html','/valley.jpg':'valley.jpg'}
http.createServer(async (req,res)=>{
 const path=req.url.split('?')[0],file=Object.hasOwn(files,path)?files[path]:null
 if(!file){res.writeHead(404);res.end();return}
 try{
  const data=await readFile(new URL('./dist/'+file,import.meta.url))
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type',file.endsWith('html')?'text/html; charset=utf-8':file.endsWith('jpg')?'image/jpeg':'application/zip')
  if(path.startsWith('/WindValley.'))res.setHeader('Content-Disposition','attachment; filename="'+path.slice(1)+'"')
  res.end(data)
 }catch{res.writeHead(404);res.end('Run npm run build to generate the game.')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Wind Valley ready'))
