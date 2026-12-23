import {launch,root} from '../forest-v2/browser.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1800,height:720}})
 await p.goto(root+'tools/forest-moss-opt/')
 const views=await p.locator('button').evaluateAll(els=>els.map(el=>el.dataset.id))
 assert.equal(views.length,5)
 for(const view of views){
  await p.click('[data-id='+view+']')
  const sources=await p.evaluate(async()=>{
   await Promise.all([...document.images].map(img=>img.decode()))
   return [...document.images].map(img=>img.src.split('/').pop())
  })
  assert.deepEqual(sources,[view+'-opt.jpg',view+'-moss.jpg'])
  await p.locator('input').press('Home')
  assert.equal(await p.locator('figure').evaluate(el=>el.style.getPropertyValue('--cut')),'0%')
  await p.locator('input').press('End')
  assert.equal(await p.locator('figure').evaluate(el=>el.style.getPropertyValue('--cut')),'100%')
 }
 await p.addStyleTag({content:'body{padding:0;max-width:none}body>*:not(figure){display:none}figure{margin:0;display:flex;flex-direction:row-reverse}figure:after{display:none}img,#before{width:50%;position:static;clip-path:none}'})
 for(const view of views){
  await p.locator('[data-id='+view+']').evaluate(el=>el.click())
  await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  await p.locator('figure').screenshot({path:'output/forest-moss-opt/'+view+'-pair.jpg',quality:95})
 }
 console.log('Verified',views)
}finally{await b.close()}
