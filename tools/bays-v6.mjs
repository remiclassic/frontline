import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name=process.argv[2]||'desktop',mobile=name==='mobile',out='output/crown-v6/',base=false,server={resolvedUrls:{local:['http://127.0.0.1:54986/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage()
p.on('pageerror',e=>console.error(e))
await p.goto(server.resolvedUrls.local[0]+'tools/bays-v6.html')
await p.waitForFunction(()=>window.capture)
const stats={}
for(const key of ['front','rear','detail','inside','tips','play','run','corner','grade','clay','near','far'])for(const i of [0,1,2]){
 const {jpeg,...data}=await p.evaluate(([i,key])=>capture(i,key),[i,key])
 fs.writeFileSync(out+key+i+'.jpg',Buffer.from(jpeg,'base64'));stats[key+i]=data
}
fs.writeFileSync(out+'bays.json',JSON.stringify(stats))
}finally{await browser.close()}
