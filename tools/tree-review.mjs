// node tools/tree-review.mjs after woods scope bench
// Set MATRIX=1 to repeat in WebGPU and emulated touch. The before label
// reads a source snapshot at node_modules/.tree-base/src and reuses the same assets.
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
import {createServer} from 'vite'
import {mkdirSync,readFileSync,globSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
mkdirSync('output/trees',{recursive:true})
const [name,...ids]=process.argv.slice(2)
const source=name.startsWith('round4-base')?'node_modules/.tree-round4':name.startsWith('round3-base')?'node_modules/.tree-round3':name.startsWith('before')?'node_modules/.tree-base':name.startsWith('round2-base')?'node_modules/.tree-round2':'.'
const files=new Map(globSync('src/**/*.ts',{cwd:source}).map(f=>[resolve(f).replaceAll('\\','/'),readFileSync(resolve(source,f),'utf8')]))
const s=await createServer({configFile:false,logLevel:'error',optimizeDeps:{entries:['review.html','play.html']},plugins:[{name:'snapshot',enforce:'pre',load(id){return files.get(id.split('?')[0])}}],server:{host:'127.0.0.1',watch:null,hmr:false,port:5901},cacheDir:'node_modules/.trees-'+(name.startsWith('round')?'before':name.replace('after','before'))})
await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {for(const profile of (process.env.MATRIX?['','-gpu','-mobile']:[''])){
const touch=profile==='-mobile'||name.includes('mobile'),gpu=profile==='-gpu'||name.includes('gpu')
const p=await b.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch})
p.on('requestfailed',r=>console.log(r.url(),r.failure())); p.on('pageerror',e=>console.error(e.message))
p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,300))})
const views=readFileSync('docs/realm-review/views.js','utf8').split(/\r?\n/).filter(x=>x.startsWith('  {')).map(x=>JSON.parse(x.replace(/,$/,'')))
await p.addInitScript(()=>localStorage.setItem('frontline.warcamp.arrival.v1','1'))
for(const id of ids){
if(process.env.MATRIX==='trees'&&((id==='bench'&&!touch)||((id==='scope'||id==='meadow'&&!touch)&&profile)))continue
if(profile&&(id==='scope'||id==='warcamp'||(id==='bench'&&process.env.MATRIX==='photos')))continue
const {map='valley',weather='clear',view,scene}=views.find(v=>v.id===id)??{}
const camp=id==='warcamp', bench=id==='bench'
const q=new URLSearchParams({[gpu?'webgpu':'webgl']:'',[touch?'touch':'notouch']:'',nowarm:'',quality:touch?'low':'high',...!bench&&{step:'',frames:5},clean:'',time:id==='night'?'night':'morning',lens:id==='scope'?18:62,weather,map,scene:scene??(['night','scope','bench'].includes(id)?'woods':id),...view&&{view},...id==='aerial'&&{view:'-80,45,-40,-1.5,-.45'}})
const extraViews={foot:['valley','woods','-136,1.68,134,.78,.36'],meadow:['valley','woods','-83,1.68,205,-1.12,.08'],battle:['ravenspike','ravenspike'],grove:['briarwood','briarwood'],snowforest:['frost','frost']}
if(extraViews[id]){
  const [field,pose,view]=extraViews[id]
  q.set('map',field)
  q.set('scene',pose)
  if(view)q.set('view',view)
}
if(bench&&process.env.PROFILE)q.set('gpu','')
if(camp)for(const key of ['map','scene','step','frames','time','weather','clean'])q.delete(key);await p.goto(s.resolvedUrls.local[0]+(camp?'play.html?camp&':'review.html?')+q,{waitUntil:'commit'})
await p.waitForFunction(({bench,camp})=>camp?window.__game?.bootMs>0&&!!__game.camp:bench?!!window.review?.game:document.querySelector('canvas + img')?.naturalWidth,{bench,camp},{timeout:220000})
const row=await p.evaluate(async({camp,bench})=>{
const g=camp?window.__game:window.review.game,r=g.gr
if(camp){g.camp.close();g.camp.alpine.set(17.65,'clear')}
const dt=[],cpu=[],work=[]
let gpuStart=0
if(camp||bench){let last; for(let i=0;i<(camp?30:391);i++){const t=await new Promise(requestAnimationFrame);if(i===90)gpuStart=r.gpuSamples.length;if(i>90){dt.push(t-last);cpu.push(g.renderMs);work.push(r.frameTris)}last=t}}
dt.sort((a,b)=>a-b)
const trees = {calls:0,instances:0,tris:0,bytes:0,buffers:0}
const seen = new Set()
const {Frustum}=await import('/node_modules/three/build/three.webgpu.js')
const camera=r.camera
const frustum=new Frustum().setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse),camera.coordinateSystem)
const visible={calls:0,instances:0,tris:0,lod:Array(g.world?.veg?.groups?.[0]?.meshes.length??0).fill(0)}
trees.visible=visible
for(const group of g.world?.veg?.groups??[])for(const m of group.meshes??[]){
  trees.buffers+=m.instanceMatrix?.array.byteLength??0
  if(!seen.has(m.geometry)){
    seen.add(m.geometry)
    for(const a of Object.values(m.geometry.attributes))trees.bytes+=a.array?.byteLength??0
  }
  if(m.visible&&m.count){
    if(!group.levels.grass&&m.intersectsFrustum(frustum)){
      visible.calls++
      visible.instances+=m.count
      visible.tris+=m.geometry.attributes.position.count*m.count/3
      const level=group.meshes.indexOf(m)
      visible.lod[level]=(visible.lod[level]??0)+m.count
    }
    trees.calls++
    trees.instances+=m.count
    trees.tris+=m.geometry.attributes.position.count*m.count/3
  }
}
const avg=arr=>arr.length?arr.reduce((s,x)=>s+x,0)/arr.length:null
const projection={
  fogFar:r.scene.fog?.far??null,near:camera.near,far:camera.far,aspect:camera.aspect,
  focal:camera.projectionMatrix.elements[5],height:r.renderer.domElement.height,width:r.renderer.domElement.width,
  fov:camera.fov,coordinateSystem:camera.coordinateSystem,pixelRatio:r.renderer.getPixelRatio()
}
return {projection,...bench&&{renderMs:avg(cpu),gpuMs:avg(r.gpuSamples.slice(gpuStart)),meanTriangles:avg(work)},trees,backend:r.backend,quality:g.settings.data.quality,cam:g.fixedCam,draws:r.frameCalls,tris:r.frameTris,geometry:r.renderer.info.memory.geometries,load:g.loadMs,...bench&&{fps:300000/dt.reduce((a,b)=>a+b),p95:dt[284],p99:dt[296],low:3000/(dt[297]+dt[298]+dt[299]),dt}}
},{camp,bench})
const path='output/trees/'+name+profile+'-'+id
writeFileSync(path+'.json',JSON.stringify(row,null,2))
if(/^round[34]/.test(name))await p.screenshot({path:path+'.png'})
else await p.screenshot({path:path+'.jpg',quality:94})
console.log(id,row.backend,row.draws,row.tris,row.fps)
}
await p.close()
}}finally{await b.close();await s.close()}
