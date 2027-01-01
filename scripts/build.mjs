// Compile static assets and the news and progress handlers into a self-contained Worker.
import {readFile, readdir, mkdir, writeFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {createHash} from 'node:crypto'
const mime={'.webp':'image/webp','.mp3':'audio/mpeg','.ico':'image/x-icon','.svg':'image/svg+xml','.woff2':'font/woff2','.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json'}
const files={}
for(const file of (await readdir('dist')).sort()){
  const type=mime[extname(file)]
  if(!type)continue
  const bytes=await readFile('dist/'+file)
  const tag=createHash('sha256').update(bytes).digest('hex').slice(0,20)
  files['/'+file]=[type,bytes.toString('base64'),'"'+tag+'"']
}
const feeds=(await readFile('worker/feeds.js','utf8')).replaceAll(/^export /gm,'')
const progress=(await readFile('worker/progress.js','utf8')).replaceAll(/^export /gm,'')
const handler=(await readFile('worker/index.js','utf8')).replaceAll(/^import .*$/gm,'')
const source=feeds+'\n'+progress+'\nconst files='+JSON.stringify(files)+'\n'+handler
await mkdir('dist/server',{recursive:true})
await writeFile('dist/server/index.js',source)
console.log(Object.keys(files).length+' assets, '+Buffer.byteLength(source)+' bytes including the RSS and progress endpoints')

