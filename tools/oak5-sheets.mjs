import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v5/'
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage({viewport:{width:2940,height:950}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(dir+'index.html')).href)
 console.log(await page.evaluate(async()=>{
  await Promise.all([...document.images].map(img=>img.decode()))
  for(const item of document.querySelectorAll('details'))item.open=true
  for(const option of ['5A','5B','5C']){
   l.value=option;r.value='5B'
   for(const pose of [...v.options].map(o=>o.value)){
    v.value=pose;draw()
    await Promise.all([...document.querySelector('#pair').querySelectorAll('img')].map(img=>img.decode()))
   }
  }
  l.value='5A';r.value='5C';v.value='front';draw()
  document.querySelectorAll('figcaption').forEach(e=>e.style.fontSize='20px')
  if(!document.querySelector('table'))throw Error('Missing measurements')
  return document.images.length+' images and all selector options decoded'
 }))
 if(errors.length)throw Error(errors.join(' '))
 await page.locator('#strip').screenshot({path:dir+'comparison.png'})
 await page.setViewportSize({width:2010,height:1050})
 await page.evaluate(()=>{
  const block=document.createElement('div')
  block.id='levels'
  for(const id of ['near','mobile','far'])block.append(document.getElementById(id))
  document.querySelector('main').append(block)
 })
 for(const [id,selector] of [['lod','#levels'],['first-person','#walk'],['forest','#stand'],['presentation','#beds'],['options','#options'],['overdraw','#heat'],['wood','#fork'],['sun','#noon']]){
  await page.locator(selector).screenshot({path:dir+id+'.png'})
 }
}finally{await b.close()}
