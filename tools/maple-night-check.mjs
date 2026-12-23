import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const d='docs/maple-night/',json=name=>JSON.parse(fs.readFileSync(d+name+'.json'))
for(const suffix of ['-poses','-light'])assert.deepEqual(json('approved'+suffix),json('revised'+suffix))
for(const [name,row] of Object.entries(json('revised-light'))){
 assert.equal(row.night,Number(name.endsWith('23')))
 assert.equal(row.bands.reduce((a,b)=>a+b),json('approved').trees.filter(t=>t[0]==='maple').reduce((n,g)=>n+g[1],0))
}
assert.deepEqual(json('approved'),json('revised'))
assert.equal(Object.keys(json('approved-light')).length,16)
const req=createRequire(import.meta.url)
const {chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto(pathToFileURL(resolve(d+'index.html')).href)
 console.log(await p.evaluate(async()=>{
  const images=[...document.images]
  if(images.length!==33)throw Error(images.length)
  await Promise.all(images.map(i=>i.decode()))
  for(const button of document.querySelectorAll('button'))button.click()
  return images.length
 }),'decoded images')
}finally{await browser.close()}


