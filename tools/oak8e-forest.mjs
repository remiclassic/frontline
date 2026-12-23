import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-e/',task='stand'
const browser=await chromium.launch({channel:'chrome'})
try{
 const rows=[]
 for(const night of [true,false]){
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake&oakV5=C'+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 const backend=await page.evaluate(async night=>{
  const task="stand";window.night=night;
  // Independent render context for each lighting rig.
  const ctx=window.benchContext
  const {T,r,scene,cam,sky,key,botanicalMaterial}=ctx
  const {oakMaster}=await import('/src/world/OakMaster')
  const {LOOK}=await import('/src/render/Look')
  const {library,ReviewLod}=await import('/tools/oak8d-runtime')
  ctx.VegLod=ReviewLod
  const lib=await library(task==='bake')
  const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
  for(const compact of [false,true])for(const i of [0,1,2,3,4]){
   botanicalMaterial('oak',i,compact,'7')
   for(const id of ['broad','birch','maple','pine','fir','wisteria','cedar'])botanicalMaterial(id,i,compact,false)
  }
  await ready
  const geo=(id,i,mobile=false)=>id==='7'?oakMaster(i,66,false,'mature',undefined,'7'):lib.geo(i,mobile)
  const material=(id,i,mobile=false)=>id==='7'?botanicalMaterial('oak',i,mobile,'7'):lib.material(i,mobile)
  window.oakStudy={geo,material}
  key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
  LOOK.sunDir.value.copy(key.position).normalize()
  await import('/tools/oak8e-grove.js')
  return window.results
 },night)
 for(const [name,data] of Object.entries(backend.pictures))writeFileSync(dir+name+'.webp',Buffer.from(data,'base64'))
 rows.push(...backend.rows);await page.close()
 if(errors.length)throw Error(errors.join(' '))
 }
 writeFileSync(dir+"forest.json",JSON.stringify(rows,null,2))
}finally{await browser.close()}
