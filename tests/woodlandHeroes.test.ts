import {expect,it} from 'vitest'
import {Group} from 'three/webgpu'
import {heroMesh,type Hero} from '../src/world/WoodlandHeroes'
import {study,site,installStudy} from '../src/world/WestWood'
import {ColliderWorld} from '../src/world/Colliders'
import {VegLod} from '../src/render/VegLod'
import {NavGrid} from '../src/world/NavGrid'

it('builds eight inspectable, indexed heroes with lighter distance meshes',()=>{
 const keys:Hero[]=['tor','ledge','scree','windfall','heartwood','bracken','honey','drift']
 for(const id of keys){
  const a=heroMesh(id),b=heroMesh(id,true)
  expect(study.some(row=>row[0]===id)).toBe(true)
  expect(a.index!.count,id).toBeGreaterThan(b.index!.count)
  for(const mesh of [a,b]){
   expect(mesh.index!.array.every(i=>i<mesh.attributes.position.count)).toBe(true)
   for(const attr of Object.values(mesh.attributes))expect(attr.array.every(Number.isFinite),id).toBe(true)
   expect(mesh.boundingBox!.min.y,id).toBeLessThan(.04)
   mesh.dispose()
  }
 }
})
it('preserves the hero footprints across budgets and leaves a central walking lane',()=>{
 const make=(touch:boolean)=>{
  const veg=new VegLod(),group=new Group(),col=new ColliderWorld(),nav=new NavGrid()
  installStudy(veg,group,()=>1,col,nav,touch)
  expect(col.all.length).toBe(3)
  for(let j=0;j<80;j++){
   const [x,z]=site(j*.1,0)
   expect(col.resolveCircle({x,z},.39,1,1.76,.4)).toBe(false)
  }
  return col.all.map(c=>[c.x,c.z,c.hx,c.hz,c.r,c.y1])
 }
 expect(make(true)).toEqual(make(false))
})
