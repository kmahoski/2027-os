import {feedRequest} from './feeds.js'
import {progressRequest} from './progress.js'
import {files} from './files.js'

function serveFile(request,url) {
  const path=url.pathname==='/'?'/index.html':url.pathname
  if(!Object.hasOwn(files,path))return new Response('Page not found',{status:404})
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
  const [type,payload,tag]=files[path]
  const headers={
    'Content-Type':type,'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'private, no-cache',ETag:tag,
    'Accept-Ranges':'bytes'
  }
  if(request.headers.get('if-none-match')===tag)return new Response(null,{status:304,headers})
  const str=atob(payload),size=str.length
  let first=0,last=size-1,status=200
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range')||'')
  if(range){
    first=Number(range[1])
    if(range[2])last=Math.min(last,Number(range[2]))
    if(first>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
    status=206
    headers['Content-Range']='bytes '+first+'-'+last+'/'+size
  }
  headers['Content-Length']=String(last-first+1)
  if(request.method==='HEAD')return new Response(null,{headers,status})
  const buffer=new Uint8Array(last-first+1)
  for(let k=0;k<buffer.length;k++)buffer[k]=str.charCodeAt(first+k)
  return new Response(buffer,{headers,status})
}
export default {
  async fetch(request,env,ctx){
    const url=new URL(request.url)
    if(url.pathname==='/api/feed')return feedRequest(request,env,ctx)
    if(url.pathname==='/api/progress')return progressRequest(request,env,ctx)
    return serveFile(request,url)
  }
}
