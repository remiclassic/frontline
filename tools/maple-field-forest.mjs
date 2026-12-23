import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/maple-field/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const rows=[]
 for(const night of [true,false]){
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake')
 await page.waitForFunction(()=>window.nursery)
 const backend=await page.evaluate(async night=>{
  window.night=night;
  // Independent render context for each lighting rig.
  const ctx=window.benchContext
  const {sky,key}=ctx

  const {LOOK}=await import('/src/render/Look')
  const {library,ReviewLod}=await import('/tools/maple-refined-runtime')
  ctx.VegLod=ReviewLod
  const lib=await library(false,'desktop')
  const original=ctx.treeLevels('maple',false,66)
  const geo=(id,i)=>id==='live'?original[i].clone():lib.geo(i)
  const material=(id,i)=>id==='live'?ctx.treeMat:lib.material(i)
  window.fieldStudy={geo,material}
  key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
  LOOK.sunDir.value.copy(key.position).normalize()
  await import('/tools/maple-field-grove.js')
  return window.results
 },night)
 for(const [name,data] of Object.entries(backend.pictures))writeFileSync(dir+name+'.webp',Buffer.from(data,'base64'))
 rows.push(...backend.rows);await page.close()
 if(errors.length)throw Error(errors.join(' '))
 }
 writeFileSync(dir+"forest.json",JSON.stringify(rows,null,2))
}finally{await browser.close()}
