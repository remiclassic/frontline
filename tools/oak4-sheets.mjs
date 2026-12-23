import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v4/'
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage({viewport:{width:2940,height:950}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(dir+'index.html')).href)
 console.log(await page.evaluate(async()=>{
  await Promise.all([...document.images].map(img=>img.decode()))
  for(const v of ['v2','v3','A','B','C']){
   el('left').value=v;el('right').value='B'
   for(const pose of Object.keys(views)){
    el('view').value=pose;draw()
    await Promise.all([...el('compare').querySelectorAll('img')].map(img=>img.decode()))
   }
  }
  document.querySelector('nav').remove()
  document.querySelectorAll('figcaption').forEach(e=>e.style.fontSize='20px')
  if(!document.querySelector('table'))throw Error('Missing measurements')
  return document.images.length+' images and all selector options decoded'
 }))
 if(errors.length)throw Error(errors.join(' '))
 await page.locator('#strip').screenshot({path:dir+'comparison.png'})
 await page.setViewportSize({width:2010,height:1050})
 for(const [id,selector] of [['presentation','#beds'],['options','#crown + p + section'],['overdraw','section:has(img[src="B-heat.webp"])'],['wood','section:has(img[src="A-fork.webp"])'],['sun','section:has(img[src="A-noon.webp"])']]){
  await page.locator(selector).screenshot({path:dir+id+'.png'})
 }
}finally{await b.close()}
