import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
const dir='docs/oak-v8-c/'
try{
 const p=await b.newPage({viewport:{width:2060,height:1080}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 await p.goto(pathToFileURL(resolve(dir+'index.html')).href)
 await p.waitForFunction(()=>window.inspected)
 const counts=await p.evaluate(async()=>{
  await Promise.all([...document.images].map(im=>im.decode()))
  document.querySelectorAll('figcaption').forEach(el=>el.style.fontSize='24px')
  const pose=document.getElementById('pose'),slider=document.getElementById('slide')
  for(const opt of Array.from(pose.options).reverse()){
   pose.value=opt.value;pose.onchange()
   await Promise.all(Array.from(document.getElementById('split').children,im=>im.decode()))
  }
  slider.value=37;slider.oninput()
  if(document.getElementById('split').style.getPropertyValue('--edge')!=='37%')throw Error('Divider failed')
  slider.value=50;slider.oninput()
  return window.inspected
 })
 assert.deepEqual(counts,[JSON.parse(readFileSync(dir+'assembly.json')).triangles])
 for(const id of ['comparison','rotation','depth','landmark','structure','neutral','junction','leaves','summit']){
  await p.locator('#'+id).screenshot({path:dir+id+'.png'})
 }
 for(const part of ['wood','crown','tree']){
  for(const mode of ['2','1','0']){
   await p.selectOption('#model',part)
   await p.selectOption('#mode',mode)
  }
  await p.locator('#viewport').screenshot({path:'tmp/oak8c-'+part+'.png'})
 }
 assert.deepEqual(errors,[])
 console.log('Verified',counts)
}finally{await b.close()}
