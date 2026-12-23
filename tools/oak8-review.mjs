import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/oak-v8/'
const data=JSON.parse(readFileSync(dir+'modules.json'))
const notes=[
 'Three depths surround the rising leader. The offset young blades break the high edge. The bright upper leaves still form a tighter rosette than in the concept.',
 'A long western fork and a shorter returning branch carry the shoulder. The side view shows the second ridge behind the main one. The lower margin is sharper than in the painting.',
 'A compact fork bridges the gap between a leader and its nearest lateral branch. Its upper notch is shallow, so neighboring modules will need space around it.',
 'Two uneven tips and an exposed diagonal branch leave a deliberate opening. This is the most open accent and should be used sparingly.',
 'A short twig with two rising side shoots supports a young flush. It is designed for the edge. The exposed twig reads most clearly from the side.',
 'An outward step in the wood lowers the front leaf group. Cooler pigment and shorter shoots bring the lower edge into shadow. The darkest underside may need more reflected light in a fully assembled tree.'
]
const lib=JSON.parse(readFileSync('src/world/oak8-masters.json'))
assert.equal(data.length,6)
for(const [i,m] of data.entries()){
 m.note=notes[i]
 const {vertices,faces}=lib[i]
 assert.equal(faces.length,m.triangles*3)
 assert(faces.every(x=>Number.isInteger(x)&&x>=0&&x<vertices.length))
 assert(vertices.every(v=>v.every(Number.isFinite)&&v[4]>=0&&v[4]<=1&&v[5]>=0&&v[5]<=1))
 assert(m.counts.every(c=>c.cut.covered>0&&c.cut.fragments<=c.raw.fragments))
}
writeFileSync(dir+'summary.js','window.data='+JSON.stringify(data))
const report=['# Ironwood Oak V8 • Stage A',
'These six independent masters are prepared for review before assembly. Each V8 branch is a collection of smaller forks with attached flushes. V7 counterparts are individual source sprays, ordered by role. The paired comparison uses the same scale within each row. Neutral plates fit each specimen separately.',
'## Construction',
'The authoring file stores named leaf arrangements and parent-linked stem paths, including measured socket positions, hand-shaped bends, roll, pitch and palette offsets. The offline compiler exports indexed geometry with folded midribs and asymmetric lobes, illustrated inserts, hand-directed normals and occlusion from nearby branch stations. All six meshes use a single atlas. There is no interior shell. The GLB uses separate named nodes and a portable masked material, so the game-shader plates are the color reference.',
'## Artistic review',...data.map(m=>'**'+m.name+'** — '+m.note),
'## Geometry audit',
'| Name | V7 spray | V8 section | Width × height × depth (m) | Front retention | Masked layers |',
'|---|---:|---:|---|---:|---:|',
...data.map(m=>{const {raw,cut}=m.counts[0];return '| '+[m.name,m.oldTriangles,m.triangles,m.size.map(x=>x.toFixed(2)).join(' × '),(100*cut.fragments/raw.fragments).toFixed(1)+'%',cut.overdraw.toFixed(2)].join(' | ')+' |'}),
'','Additive masked layers are counted without depth rejection per occupied pixel. Retention compares masked and unmasked fragments. These isolated measurements do not predict assembled forest cost. A one-for-one swap at every old spray socket would be expensive. Stage B must place whole crown sections at structural forks. The separate hero, runtime profiles, gameplay validation and physical mobile testing remain pending.',
'## Reproduce','Run node tools/ironwood-atlas.mjs --v8 and node tools/oak8-author.mjs. Start the project review server with node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Render with node tools/oak8-modules.mjs and then repeat with --gpu. Run node tools/oak8-export.mjs followed by node tools/oak8-review.mjs.']
writeFileSync(dir+'review.md',report.join('\n').replace(/\n##/g,'\n\n##')+'\n')
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:2030,height:1150}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,240))})
 await p.goto(pathToFileURL(resolve(dir+'index.html')).href)
 await p.waitForFunction(()=>window.inspected)
 const check=await p.evaluate(async()=>{
  await Promise.all([...document.images].map(im=>im.decode()))
  const model=document.querySelector('#model'),mode=document.querySelector('#mode')
  for(let i=5;i>=0;i--)for(let j=2;j>=0;j--){
   model.value=i;mode.value=j;model.onchange();mode.onchange()
  }
  return [window.inspected,document.images.length]
 })
 assert.deepEqual(check[0],data.map(m=>m.triangles))
 console.log(check)
 for(const id of ['modules','reference','comparison','materials','viewport','views0']){
  await p.locator('#'+id).screenshot({path:dir+id+'.png',timeout:60000})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
