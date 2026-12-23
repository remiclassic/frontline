import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-sample-cg',optimizeDeps:{entries:['tools/fort-study.html']},server:{host:'127.0.0.1',port:5419,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.error(e))
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,350))})
 await p.goto(server.resolvedUrls.local[0]+'tools/fort-study.html')
 await p.waitForFunction(()=>!!window.take,null,{timeout:90000})
 const out='output/crown-v4/'
 for(const key of ['timber','iron','stone','metal','roof','cloth'])fs.writeFileSync(out+'only-'+key+'.jpg',Buffer.from(await p.evaluate(k=>take('gate',k),key),'base64'))
 for(const view of ['wall','gate','wood','roof','stone','iron','brass','fabric']){
  for(const mode of ['wall','gate'].includes(view)?['A','B','C','ao','ids']:['A','B','C']){
   const frame=await p.evaluate(([v,m])=>take(v,m),[view,mode])
   fs.writeFileSync(out+view+'-'+mode+'.jpg',Buffer.from(frame,'base64'))
  }
  console.log(view)
 }
 fs.writeFileSync(out+'atlas.png',Buffer.from(await p.evaluate(()=>window.atlas),'base64'))
}finally{await browser.close();await server.close()}

