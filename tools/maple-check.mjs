import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir='docs/maple-v1/'
const data=readFileSync(dir+'Maple.glb')
assert.equal(data.readUInt32LE(8),data.length)
const end=20+data.readUInt32LE(12),file=JSON.parse(data.subarray(20,end))
const body=data.subarray(end+8)
assert.equal(file.buffers[0].byteLength,body.length)
let triangles=0
for(const {primitives:[p]} of file.meshes){
 const a=file.accessors[p.indices],v=file.bufferViews[a.bufferView]
 const type=a.componentType===5125?Uint32Array:Uint16Array
 const faces=new type(body.buffer,body.byteOffset+v.byteOffset,a.count)
 const count=file.accessors[p.attributes.POSITION].count
 assert.ok(faces.every(i=>i<count))
 for(const id of Object.values(p.attributes)){
  const b=file.accessors[id],view=file.bufferViews[b.bufferView]
  assert.equal(count,b.count)
  assert.ok(new Float32Array(body.buffer,body.byteOffset+view.byteOffset,view.byteLength/4).every(Number.isFinite))
 }
 triangles+=faces.length/3
}
assert.equal(triangles,JSON.parse(readFileSync(dir+'stats.json')).triangles)
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 await page.waitForFunction(()=>window.plate!==undefined)
 for(const id of ['view','mode'])for(const option of await page.locator('#'+id+' option').evaluateAll(a=>a.map(x=>x.value)))await page.selectOption('#'+id,option)
 await page.click('#reset')
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 assert.deepEqual(errors,[])
 console.log('Verified GLB, cameras, finishes and reset',triangles)
}finally{await b.close()}
