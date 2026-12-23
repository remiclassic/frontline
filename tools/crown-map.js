// Paired evergreen batches for this render-only session.
import {crownpine} from '/src/world/Crownpine'
import {crownpineMaterial} from '/src/world/CrownpineMaterial'
import {Frustum} from 'three/webgpu'
const {world,gr}=window.review.game
await gr.renderer.setAnimationLoop(null)
const c=gr.camera
c.updateMatrixWorld()
const frustum=new Frustum().setFromProjectionMatrix(c.projectionMatrix.clone().multiply(c.matrixWorldInverse),c.coordinateSystem)
const forest=world.veg.groups.filter(g=>g.meshes.length===5)
const firs=forest.filter(g=>['pine','fir','cedar','larch','snowpine'].includes(g.meshes[0].userData.veg))
if(!firs.length)throw Error('No conifers '+[...new Set(forest.map(g=>g.meshes[0].userData.veg))])
const rows=[]
const percentile=a=>[.5,.95,.99].map(q=>a.sort((a,b)=>a-b)[Math.floor(q*a.length)]??null)
const tick=()=>new Promise(requestAnimationFrame)
for(const type of ['v3','v4','v4','v3']){
 const start=performance.now(),cache=new Map()
 for(const g of firs){
  const key=g.meshes[0].geometry
  if(!cache.has(key))cache.set(key,[0,1,2,3,4].map(i=>crownpine(i,{seed:66+cache.size,v4:type==='v4'})))
  g.meshes.forEach((mesh,i)=>{
   mesh.geometry=cache.get(key)[i]
   mesh.material=crownpineMaterial(i,type==='v4')
   mesh.userData.inkProp=.05
  })
 }
 const setup=performance.now()-start
 await new Promise(resolve=>setTimeout(resolve,350))
 const visible=groups=>groups.flatMap(g=>g.meshes).filter(m=>m.visible&&m.count&&m.intersectsFrustum(frustum)).reduce((n,m)=>n+m.count,0)
 let last=await tick()
 const cpu=[],frame=[]
 gr.gpuSamples.length=0
 for(let i=-20;i<60;i++){
  if(i===0)gr.gpuSamples.length=0
  const start=performance.now()
  gr.render()
  const t=performance.now()-start
  const now=await tick()
  if(i>=0){cpu.push(t);frame.push(now-last)}
  last=now
 }
 rows.push({order:rows.length,type,trees:forest.reduce((s,g)=>s+g.n,0),firs:firs.reduce((s,g)=>s+g.n,0),submitted:visible(forest),submittedFirs:visible(firs),setup,frame:percentile(frame),cpu:percentile(cpu),gpu:percentile(gr.gpuSamples),calls:gr.frameCalls,triangles:gr.frameTris})
 for(const models of cache.values())for(const g of models)g.dispose()
}
window.results={rows,backend:gr.renderer.backend.constructor.name}
