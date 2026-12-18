import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.ttf':'font/ttf','.svg':'image/svg+xml'}
export function serve(port=0) {
  return new Promise((ready,reject)=>{
    const server=createServer(async(req,res)=>{
      try{
        const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
        const file=resolve(root,'.'+(path==='/'?'/index.html':path))
        if(!file.startsWith(resolve(root)+sep)||!types[extname(file)]||file.includes(sep+'.')) throw Error()
        const bytes=await readFile(file)
        res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'})
        res.end(bytes)
      }catch{res.writeHead(404);res.end()}
    })
    server.on('error',reject)
    server.listen(port,'127.0.0.1',()=>ready(server))
  })
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=await serve(Number(process.env.PORT||4173))
  console.log('http://127.0.0.1:'+server.address().port+'/')
}
