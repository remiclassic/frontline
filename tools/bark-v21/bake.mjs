import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const s=await createServer({configFile:false,cacheDir:'node_modules/.wood-bake',optimizeDeps:{include:['three/webgpu','three/tsl'],entries:[]},server:{host:'127.0.0.1',watch:null,hmr:false}})
await s.listen()
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.goto(s.resolvedUrls.local[0]+'tools/bark-v21/bake.html?bark=legacy')
 const sources=['/ironwood/v8n1','/wisteria/v1','/docs/maple-refined'].flatMap(dir=>['forest','far'].map(n=>dir+'/'+n+'.webp')).concat(['/src/world/oak7-2048.webp','/src/world/oak7-1024.webp'])
 for(const src of sources){
  const {data,count}=await p.evaluate(async src=>{
   const {portraits}=await import('/tools/bark-v2/portraits.js')
   const image=new Image();image.src=src;await image.decode()
   const map={image},[sheet]=await portraits([map])
   sheet.apply('moss21')
   return {data:map.image.toDataURL().split(',')[1],count:sheet.count}
  },src)
  if(!count)throw Error(src)
  const path=(src.startsWith('/src')||src.startsWith('/docs')?'':'public/')+src.slice(1).replace('.webp','-woodland.webp')
  execFileSync('ffmpeg',['-loglevel','error','-y','-i','pipe:0','-c:v','libwebp','-lossless','1','-compression_level','5',path],{input:Buffer.from(data,'base64')})
  console.log(path,count)
 }
}finally{await b.close();await s.close()}
