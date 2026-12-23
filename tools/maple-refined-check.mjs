import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/maple-refined/'
assert.deepEqual(JSON.parse(readFileSync(dir+'bands.json')).map(i=>i.band),[0,1,2,3,2,1,0])
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(dir,'index.html')).href)
 await p.evaluate(async()=>{
  await Promise.all([...document.images].map(img=>img.decode()))
  for(const a of document.querySelectorAll('details'))a.open=true
 })
 for(const option of ['medium','forest','distant','mobile','front']){
  await p.selectOption('#pick',option)
  await p.locator('#left').evaluate(img=>img.decode())
  assert.equal(await p.locator('#left').getAttribute('src'),'before-'+option+'.webp')
  await p.locator('#right').evaluate(img=>img.decode())
  assert.ok((await p.locator('#right').getAttribute('src')).endsWith(option+'.webp'))
 }
 await p.locator('#wipe').fill('37')
 assert.equal(await p.locator('#pair').evaluate(el=>el.style.getPropertyValue('--slice')),'37%')
 assert.equal(await p.locator('video').evaluate(el=>el.duration),18)
 assert.equal(await p.locator('tr').count(),30)
 assert.deepEqual(errors,[])
 console.log('Checked images, slider, tables, video duration and LOD sequence')
}finally{await browser.close()}


