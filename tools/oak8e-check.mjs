import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-e/'
const json=name=>JSON.parse(readFileSync(dir+name+'.json'))
assert.deepEqual(json('7'),json('8'))
assert.deepEqual(json('7-poses'),json('8-poses'))
assert.equal(Object.keys(json('7-poses')).length,12)
const rows=json('forest')
assert.equal(rows.length,12)
for(const row of rows){
 assert.equal(row.counts.reduce((a,b)=>a+b),1000)
 assert.equal(row.counts.slice(0,5).reduce((a,b)=>a+b),125)
 assert.deepEqual({...row,test:'8'},rows.find(r=>r.test==='8'&&r.pose===row.pose&&r.night===row.night))
}
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(dir,'index.html')).href)
 for(const light of ['sun','moon']){
  await p.click('#'+light)
  assert.equal(await p.locator('img').count(),18)
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await p.click('#wipe')
  await p.locator('input').first().fill('30')
  assert.equal(await p.locator('article').first().evaluate(e=>e.style.getPropertyValue('--pos')),'30%')
  await p.click('#wipe')
 }
 await p.selectOption('#where','eye')
 assert.equal(await p.locator('img').count(),10)
 assert.deepEqual(errors,[])
 console.log('36 renders, matched cameras, forest bands, Warcamp snapshots and gallery controls verified')
}finally{await b.close()}
