import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const d='docs/wisteria-field/',json=name=>JSON.parse(fs.readFileSync(d+name+'.json'))
for(const suffix of ['-poses','-light'])assert.deepEqual(json('live'+suffix),json('pink'+suffix))
for(const [name,row] of Object.entries(json('pink-light'))){
 assert.equal(row.night,Number(name.endsWith('23')))
 assert.equal(row.bands.reduce((a,b)=>a+b),22)
}
const forest=json('forest')
assert.equal(forest.length,12)
for(const {test,...row} of forest.filter(r=>r.test==='live')){
 assert.ok(forest.some(({test,...other})=>test==='pink'&&JSON.stringify(row)===JSON.stringify(other)))
 assert.equal(row.counts.reduce((a,b)=>a+b),1000)
}
const req=createRequire(import.meta.url)
const {chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto(pathToFileURL(resolve(d+'index.html')).href)
 console.log(await p.evaluate(async()=>{
  const images=[...document.images]
  await Promise.all(images.map(i=>i.decode()))
  for(const button of document.querySelectorAll('button'))button.click()
  return images.length
 }),'decoded images')
}finally{await browser.close()}
