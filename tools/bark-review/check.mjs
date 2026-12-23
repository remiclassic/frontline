import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1600,height:990}})
 await page.goto(pathToFileURL(resolve('output/bark/index.html')).href)
 const scenes=await page.locator('option').evaluateAll(options=>options.map(o=>o.value))
 assert.equal(scenes.length,9)
 for(const scene of scenes){
  await page.selectOption('select',scene)
  for(const skin of ['weathered','chestnut','ancient','woodland']){
   await page.click('[data-id="'+skin+'"]')
   const urls=await page.evaluate(async()=>{
    const images=[...document.images]
    await Promise.all(images.map(im=>im.decode()))
    return images.map(im=>im.src)
   })
   assert.equal(new Set(urls).size,5)
   assert(urls[0].endsWith('production-'+scene+'.jpg')&&urls[1].endsWith(skin+'-'+scene+'.jpg'))
  }
  if(scene==='amber'||scene==='detail')await page.screenshot({path:'output/bark/'+scene+'.png',fullPage:true})
 }
 console.log('36 pairs verified')
}finally{await browser.close()}
