import {expect,it} from 'vitest'
import {Group} from 'three/webgpu'
import {catalog,specimen} from '../src/world/Understory'
import {dressGrove} from '../src/world/GroveReview'
import {VegLod} from '../src/render/VegLod'
import {NavGrid} from '../src/world/NavGrid'
import {ColliderWorld} from '../src/world/Colliders'

it('builds repeatable non-empty templates with finite normals and colours',()=>{
 expect(catalog.length).toBe(73)
 for(const {family,i} of catalog)for(const far of [true,false]){
  const a=specimen(family,i,far),b=specimen(family,i,far)
  expect(a.boundingSphere!.radius).toBeGreaterThan(0)
  expect(a.attributes.position.array.every((x,j)=>x===b.attributes.position.array[j])).toBe(true)
  for(const k of ['position','color','normal'])expect(a.attributes[k].array.every(Number.isFinite)).toBe(true)
  a.dispose();b.dispose()
 }
})
function study(mode:string,touch=false,clear=true){
 const v=new VegLod(),group=new Group(),col=new ColliderWorld(),nav=new NavGrid()
 const oak=Array.from({length:30},(_,i)=>[-92-i*.4,1,-17+i*.5,1,1,0,1,1,1]).flat()
 dressGrove(new URLSearchParams('grove='+mode),touch,{oak},()=>1.5,()=>clear,v,group,col,nav)
 return {footprints:col.all.map(c=>[c.x,c.z,c.y0,c.y1]),count:v.cover.reduce((n,f)=>n+f.meshes[0].instanceMatrix.count,0)}
}
it('keeps treatment and touch density independent of collision',()=>{
 const a=study('A'),b=study('B'),c=study('C'),mobile=study('B',true)
 expect(a.footprints.length).toBe(6)
 for(const s of [b,c,mobile])expect(s.footprints).toEqual(a.footprints)
 expect(a.count).toBeLessThan(b.count)
 expect(b.count).toBeLessThan(c.count)
 expect(mobile.count).toBeLessThan(b.count)
 expect(study('B')).toEqual(b)
 expect(study('B',false,false)).toEqual({footprints:[],count:0})
 expect(study('O')).toEqual({footprints:[],count:0})
})

it('bakes local grade and reuses it when the camera moves',()=>{
 const v=new VegLod(),group=new Group(),col=new ColliderWorld(),nav=new NavGrid()
 let samples=0
 dressGrove(new URLSearchParams('grove=B'),false,{},(x,z)=>{samples++;return 12+.1*x-.02*z},()=>true,v,group,col,nav)
 const before=samples
 const field=v.cover.find(f=>f.meshes[0].userData.veg.startsWith('grove/Stone/13/'))!
 const cam=group.position.set(-85,4,-18)
 field.update(cam,{near:40,mid:120,grassNear:40,grassKeep:1},true)
 const m=field.meshes[0].instanceMatrix.array
 expect(field.meshes[0].count).toBeGreaterThan(0)
 expect(m[1]).toBeCloseTo(.1*m[0]-.02*m[2],5)
 expect(m[9]).toBeCloseTo(.1*m[8]-.02*m[10],5)
 expect(samples).toBe(before)
})
