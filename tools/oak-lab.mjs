import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v3/'
const b=await chromium.launch({channel:'chrome'})
const task=process.argv[2]
try{
 const p=await b.newPage()
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto('http://127.0.0.1:5792/tools/botanical.html?study'+(task==='bake'?'&bake':task==='gpu'?'&gpu':task==='pure'?'&oakOnly':''))
 await p.waitForFunction(()=>window.nursery)

 const samples=await p.evaluate(async()=>{await import('/tools/oak-lab.js');return window.samples})
 for(const [mode,study] of Object.entries(samples)){
 study.snaps.forEach((bytes,i)=>writeFileSync(dir+mode+i+'.webp',Buffer.from(bytes,'base64')))
 delete study.snaps
 }
 writeFileSync(dir+'lab.json',JSON.stringify(samples,null,2))
}finally{await b.close()}
