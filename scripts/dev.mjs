import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {feedRequest} from '../worker/feeds.js'
import {progressRequest} from '../worker/progress.js'
const port=Number(process.env.PORT||4173)
const types={js:'text/javascript',html:'text/html',svg:'image/svg+xml',woff2:'font/woff2',json:'application/json',webp:'image/webp',txt:'text/plain',css:'text/css',mp3:'audio/mpeg'}
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost:'+port)
  if(url.pathname==='/api/feed'||url.pathname==='/api/progress'){
    const handler=url.pathname==='/api/feed'?feedRequest:progressRequest
    const reply=await handler(new Request(url,{method:req.method}))
    res.writeHead(reply.status,Object.fromEntries(reply.headers))
    res.end(await reply.text())
    return
  }
  const file=url.pathname==='/'?'/index.html':url.pathname
  if(/^\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)&&types[file.split('.')[1]]){
    try{
      const bytes=await readFile('dist'+file)
      res.writeHead(200,{'Content-Type':types[file.split('.')[1]],'Cache-Control':'no-store'})
      res.end(bytes)
      return
    }catch{}
  }
  res.writeHead(404);res.end('File not found')
}).listen(port,'0.0.0.0',()=>console.log('Ready on port '+port))
