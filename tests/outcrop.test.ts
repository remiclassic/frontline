import {it,expect} from 'vitest'
import {Group} from 'three/webgpu'
import {outcrop} from '../src/world/Outcrop'
import {sourceCount,topology,mossCount} from '../src/world/ScreeTopology'
import {installStudy,site,studyMesh} from '../src/world/WestWood'
import {ColliderWorld} from '../src/world/Colliders'
import {VegLod} from '../src/render/VegLod'
import {NavGrid} from '../src/world/NavGrid'
import {heroMesh} from '../src/world/WoodlandHeroes'

it('builds separate granite, stratified and ancient masses with buried foundations',()=>{
 const counts=new Set<number>()
 for(const variant of ['A','B','C','V4'] as const)for(const type of ['tor','ledge','scree'] as const){
  const a=outcrop(type,variant),b=outcrop(type,variant,true)
  if(type==='tor')counts.add(a.index!.count)
  expect(a.index!.count).toBeGreaterThan(b.index!.count)
  for(const g of [a,b]){
   expect(g.boundingBox!.min.y).toBeLessThan(0)
   expect(g.boundingBox!.max.y).toBeGreaterThan(.1)
   expect(g.index!.array.every(i=>i<g.attributes.position.count)).toBe(true)
   for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true)
   g.dispose()
  }
 }
 expect(counts.size).toBe(4)
})

it('keeps V2 meshes accessible without a selected prototype',()=>{
 for(const id of ['windfall','heartwood','bracken','honey','tor'] as const){
  const a=heroMesh(id),b=studyMesh(id,false),c=studyMesh(id,false,'C')
  expect(a.attributes.position.array.every((x,j)=>x===b.attributes.position.array[j])).toBe(true)
  expect(c.attributes.position.array.some((x,j)=>x!==a.attributes.position.array[j])).toBe(true)
  a.dispose();b.dispose();c.dispose()
 }
})

it('shares collision across all review modes and keeps the central walk clear',()=>{
 const layouts=[]
 for(const variant of ['A','B','C'] as const)for(const mobile of [false,true]){
  const veg=new VegLod(),group=new Group(),col=new ColliderWorld(),nav=new NavGrid()
  installStudy(veg,group,()=>2,col,nav,mobile,variant)
  expect(col.all.length).toBeGreaterThan(3)
  for(let i=0;i<200;i++){
   const [x,z]=site(i*.1,0)
   expect(col.resolveCircle({x,z},.39,2,1.76,.4)).toBe(false)
  }
  layouts.push(col.all.map(c=>[c.x,c.z,c.hx,c.hz,c.r,c.y1]))
  expect(layouts.at(-1)).toEqual(layouts[0])
 }
})

it('keeps V4 limited to the ancient boulder and retains the C support stones',()=>{
 for(const id of ['ledge','scree'] as const){
  const a=outcrop(id,'C'),b=outcrop(id,'V4')
  for(const key of Object.keys(a.attributes)){
   expect(a.attributes[key].array.every((v,i)=>v===b.attributes[key].array[i])).toBe(true)
  }
  a.dispose();b.dispose()
 }
})

it('fits the V3 triangle budget while preserving V4 raised growth and distant geometry',()=>{
 const budget=outcrop('tor','C'),original=outcrop('tor','V4'),optimized=outcrop('tor','V4opt')
 expect(optimized.index!.count).toBeLessThanOrEqual(budget.index!.count)
 expect(optimized.attributes.position.count).toBeLessThan(original.attributes.position.count)
 expect(optimized.index!.array.every(i=>i<optimized.attributes.position.count)).toBe(true)
 // The clipped moss surface is emitted last. Compare every indexed corner
 // after compaction, including its shading attributes.
 const n=original.userData.mossIndices
 expect(n).toBeGreaterThan(1000)
 expect(optimized.userData.mossIndices).toBe(n)
 const src=original.index!.array.slice(-n),dst=optimized.index!.array.slice(-n)
 for(const key of Object.keys(original.attributes)){
  const a=original.attributes[key].array,b=optimized.attributes[key].array
  expect(src.every((v,i)=>[0,1,2].every(k=>a[3*v+k]===b[3*dst[i]+k]))).toBe(true)
 }
 const a=outcrop('tor','V4',true),b=outcrop('tor','V4opt',true)
 expect(a.index!.array).toEqual(b.index!.array)
 for(const key of Object.keys(a.attributes))expect(a.attributes[key].array).toEqual(b.attributes[key].array)
 for(const g of [budget,original,optimized,a,b])g.dispose()
})

it('keeps the optimized hero identical and models moss on both companion sizes',()=>{
 for(const far of [false,true]){
  const hero=outcrop('tor','family',far),base=outcrop('tor','V4opt',far)
  expect(hero.index!.array.every((i,k)=>base.index!.array[k]===i)).toBe(true)
  expect(hero.index!.count).toBe(base.index!.count)
  for(const key of Object.keys(base.attributes)){
   expect(hero.attributes[key].array.every((v,i)=>base.attributes[key].array[i]===v)).toBe(true)
  }
  for(const id of ['ledge','scree'] as const){
   const g=outcrop(id,'family',far)
   expect(g.boundingBox!.min.y).toBeLessThan(0)
   expect(g.index!.array.every(i=>i<g.attributes.position.count)).toBe(true)
   for(const a of Object.values(g.attributes))expect(a.array.every(Number.isFinite)).toBe(true)
   expect(g.userData.mossIndices>0).toBe(!far)
   expect(g.index!.count/3).toBeLessThan(far?500:id==='ledge'?13500:5200)
   g.dispose()
  }
  hero.dispose();base.dispose()
 }
})

it('changes only the near scree moss, including no changes to indexed rock faces',()=>{
 for(const id of ['tor','ledge','scree'] as const)for(const far of [false,true]){
  const before=outcrop(id,'family',far),after=outcrop(id,'moss',far)
  const changed=id==='scree'&&!far
  const stoneCount=before.index!.count-before.userData.mossIndices
  expect(after.index!.count-after.userData.mossIndices).toBe(stoneCount)
  if(changed){
   expect(after.userData.mossIndices).toBeGreaterThan(before.userData.mossIndices)
   expect(after.index!.count/3).toBeLessThan(8000)
   // No moss triangle may bridge separate stones.
   const pos=after.attributes.position.array,indices=after.index!.array
   let longest=0
   for(let j=stoneCount;j<indices.length;j++){
    const a=3*indices[j],b=3*indices[j%3===2?j-2:j+1]
    longest=Math.max(longest,Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2]))
   }
   expect(longest).toBeLessThan(.20)
  }else{
   expect(after.index!.count).toBe(before.index!.count)
   expect(before.index!.array.every((i,j)=>after.index!.array[j]===i)).toBe(true)
  }
  const src=before.index!.array.subarray(0,changed?stoneCount:before.index!.count)
  const dst=after.index!.array
  for(const key of Object.keys(before.attributes)){
   const a=before.attributes[key].array,b=after.attributes[key].array
   expect(b.every(Number.isFinite)).toBe(true)
   expect(src.every((i,j)=>a[3*i]===b[3*dst[j]]&&a[3*i+1]===b[3*dst[j]+1]&&a[3*i+2]===b[3*dst[j]+2])).toBe(true)
  }
  before.dispose();after.dispose()
 }
})

it('meets the old scree budget without changing moss contours, stone creases or other meshes',()=>{
 function boundary(g:ReturnType<typeof outcrop>,mat:boolean){
  const idx=g.index!.array,start=idx.length-g.userData.mossIndices
  const {position:p,normal:n}=g.attributes
  const key=(v:number)=>[p.getX(v),p.getY(v),p.getZ(v),n.getX(v),n.getY(v),n.getZ(v)].join(',')
  const edges=new Map<string,number>()
  for(let i=mat?start:0;i<(mat?idx.length:start);i+=3){
   for(let j=0;j<3;j++){
    const k=[key(idx[i+j]),key(idx[i+(j+1)%3])].sort().join('/')
    edges.set(k,(edges.get(k)??0)+1)
   }
  }
  return [...edges].filter(([,count])=>count!==2).sort()
 }
 for(const id of ['tor','ledge','scree'] as const)for(const far of [false,true]){
  const src=outcrop(id,'moss',far),dst=outcrop(id,'mossOpt',far)
  if(id==='scree'&&!far){
   expect(dst.index!.count/3).toBeLessThanOrEqual(5018)
   expect(dst.attributes.position.count).toBeLessThan(src.attributes.position.count)
   expect(dst.index!.array.every(i=>i<dst.attributes.position.count)).toBe(true)
   for(const mat of [true,false]){
    const a=boundary(src,mat),b=boundary(dst,mat)
    expect(b.length).toBe(a.length)
    expect(JSON.stringify(a)===JSON.stringify(b)).toBe(true)
   }
  }else{
   expect(src.index!.count).toBe(dst.index!.count)
   expect(src.index!.array.every((v,i)=>dst.index!.array[i]===v)).toBe(true)
   for(const key of Object.keys(src.attributes)){
    const a=src.attributes[key].array,b=dst.attributes[key].array
    expect(a.length===b.length&&a.every((v,i)=>v===b[i])).toBe(true)
   }
  }
  src.dispose();dst.dispose()
 }
})

it('replays the baked topology byte for byte, including the moss fringe',()=>{
 for(const id of ['tor','ledge','scree'] as const)for(const far of [false,true]){
  const live=outcrop(id,'mossLive',far),fast=outcrop(id,'mossOpt',far)
  expect(fast.userData.mossIndices).toBe(live.userData.mossIndices)
  expect(fast.index!.count).toBe(live.index!.count)
  expect(fast.index!.array.every((v,i)=>v===live.index!.array[i])).toBe(true)
  for(const key of Object.keys(live.attributes)){
   const a=live.attributes[key].array,b=fast.attributes[key].array
   expect(a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]))).toBe(true)
  }
  if(id==='scree'&&!far)expect(fast.index!.count/3).toBe(5017)
  fast.dispose();live.dispose()
 }
})

it('keeps the generated scree recipe synchronized with the source reducer',()=>{
 let recorded=false
 outcrop('scree','mossOpt',false,(indices,moss,count)=>{
  recorded=true
  expect(count).toBe(sourceCount)
  expect(moss).toBe(mossCount)
  const raw=atob(topology)
  expect(raw.length).toBe(2*indices.length)
  expect(indices.every((v,i)=>v===(raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8)))).toBe(true)
 }).dispose()
 expect(recorded).toBe(true)
})
