import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1680,height:965}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const root='output/bark-v2/'
 await p.goto(pathToFileURL(resolve(root+'index.html')).href)
 const sets=await p.locator('#sets button').evaluateAll(bs=>bs.map(b=>b.dataset.id))
 let count=0
 for(const set of sets){
  await p.click('[data-id="'+set+'"]')
  const ids=await p.locator('#scene option').evaluateAll(opts=>opts.map(o=>o.value))
  for(const id of ids){
   await p.selectOption('#scene',id)
   const urls=await p.evaluate(async()=>{
    const images=[...document.images]
    await Promise.all(images.map(im=>im.decode()))
    return images.map(im=>im.src)
   })
   assert.equal(new Set(urls).size,4)
   assert(urls.every(url=>url.includes(set+'/'+id+'-')))
   if(set==='sculpted-gl'&&['forest','maple','grove'].includes(id))await p.screenshot({path:root+id+'.png',fullPage:true})
   count++
  }
 }
 assert.equal(count,29)
 await p.click('[data-id="sculpted-gl"]')
 await p.selectOption('#scene','forest')
 await p.click('#wipe')
 await p.selectOption('#left','live')
 await p.locator('input').press('ArrowRight')
 assert.equal(await p.locator('input').inputValue(),'51')
 await p.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())))
 await p.setViewportSize({width:390,height:844})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('footer a')
 await p.waitForSelector('table')
 assert.deepEqual(errors,[])
 console.log(count+' camera sets verified, including drag comparison and report')
}finally{await b.close()}
