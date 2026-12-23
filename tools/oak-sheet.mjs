import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v2/'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1960,height:950}})
 await p.goto(pathToFileURL(resolve(dir+'index.html')).href)
 await p.evaluate(async()=>{
  await Promise.all([...document.images].map(img=>img.decode()))
  const section=document.querySelector('section')
  document.body.replaceChildren(section)
  document.body.style.margin='18px'
  document.querySelectorAll('figcaption').forEach(el=>el.style.fontSize='18px')
 })
 await p.locator('section').screenshot({path:dir+'comparison.png'})
}finally{await b.close()}
