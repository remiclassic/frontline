import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v3/'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:2140,height:900}})
 await p.goto(pathToFileURL(resolve(dir+'index.html')).href)
 console.log('Decoded',await p.evaluate(async()=>{
  await Promise.all([...document.images].map(img=>img.decode()))
  document.querySelector('nav').remove()
  document.querySelectorAll('figcaption').forEach(el=>el.style.fontSize='17px')
  return document.images.length
 }))
 for(const [id,name] of [['#line + p + section','comparison'],['#atlas','leaves'],['#lab + p + section','prototypes'],['#plans + p + section','plans'],['#wood + p + section','branches']]){
  await p.locator(id).screenshot({path:dir+name+'.png'})
 }
}finally{await b.close()}
