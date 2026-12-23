import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-night/'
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
const shots=json('audit')
assert.equal(shots.length,192)
for(const a of shots.filter(x=>x.baseline)){
 const b=shots.find(y=>!y.baseline&&a.night===y.night&&a.band===y.band&&a.j===y.j)
 assert.equal(a.hash,b.hash)
 if(!a.night||a.band===1)assert.equal(a.luma,b.luma)
 else assert.ok(b.luma<a.luma*.5)
}
for(const k of ['stand','trail','path']){
 const file='8-'+k+'12.webp'
 assert.deepEqual(readFileSync(dir+file),readFileSync('docs/oak-v8-e/'+file))
}
assert.deepEqual(json('7-light'),json('8-light'))
for(const [key,s] of Object.entries(json('8-light'))){
 assert.equal(s.bands.reduce((a,b)=>a+b),52)
 assert.equal(s.night,Number(key.endsWith('23')))
}
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(dir,'index.html')).href)
 for(const light of ['sun','moon']){
  await p.click('#'+light)
  assert.equal(await p.locator('main img').count(),18)
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await p.click('#wipe')
  await p.locator('input').first().fill('30')
  assert.equal(await p.locator('main article').first().evaluate(e=>e.style.getPropertyValue('--pos')),'30%')
  await p.click('#wipe')
 }
 await p.selectOption('#where','eye')
 assert.equal(await p.locator('main img').count(),10)
 assert.deepEqual(errors,[])
 console.log('36 renders, matched cameras, forest bands, Warcamp snapshots and gallery controls verified')
}finally{await b.close()}
