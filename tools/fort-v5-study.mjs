import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-sample-cg',optimizeDeps:{entries:['tools/fort-v5-study.html']},server:{host:'127.0.0.1',port:5419,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.error(e))
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,350))})
 await p.goto(server.resolvedUrls.local[0]+'tools/fort-v5-study.html')
 await p.waitForFunction(()=>!!window.take,null,{timeout:90000})
 const out='output/crown-v5/'
 for(const view of ['bay','bayBack','bayNear','bayBackNear','bayPlay','bayBackPlay','wood','gate']){
  for(const mode of view.startsWith('bay')?[0,1,2]:['key','reverse','fill','nearest','low','noAO','unlit']){
   fs.writeFileSync(out+view+'-'+mode+'.jpg',Buffer.from(await p.evaluate(([v,m])=>take(v,m),[view,mode]),'base64'))
  }
 }
 for(const view of ['gate','wood','roof','stone','iron','brass','fabric']){
  for(const mode of process.argv.includes('trial')?['0','1','2']:['2','Clay']){
   const frame=await p.evaluate(([v,m])=>take(v,m),[view,mode])
   fs.writeFileSync(out+(process.argv.includes('trial')?'trial-':'')+view+'-'+mode+'.jpg',Buffer.from(frame,'base64'))
  }
 }
}finally{await browser.close();await server.close()}


