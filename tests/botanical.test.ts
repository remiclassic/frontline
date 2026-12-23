import {it,expect} from 'vitest'
import {botanical,plantLevels} from '../src/world/Botanical'
import {botanicalIds,habits,selection} from '../src/world/BotanicalProfiles'
import {treeSpecies} from '../src/world/TreeLevels'
import {Matrix4,Vector3} from 'three/webgpu'
import {VegLod} from '../src/render/VegLod'
import {MeshBasicMaterial} from 'three/webgpu'

it('requires a positive per-ID opt-in and lets rollback win',()=>{
 expect(selection(new URLSearchParams())).toEqual(new Set())
 expect(selection(new URLSearchParams('botanical=oak,apple&botanical=lilac&legacyTree=apple'))).toEqual(new Set(['oak','lilac']))
 expect(selection(new URLSearchParams('botanical=all&legacyTree=pine')).has('pine')).toBe(false)
 expect(new Set(botanicalIds)).toEqual(new Set([...treeSpecies,'apple','lilac','cherry']))
})

for(const id of botanicalIds){
 it(id+' retains bounds, valid indices, packed motion and repeatable seed data',()=>{
  const shapes=new Set()
  for(const habit of habits){
   const levels=plantLevels(id,66,false,false,habit)
   const h=levels[0].boundingBox!.max.y
   shapes.add(levels[0].attributes.position.array.slice(0,18).join()+'/'+h)
   for(const [i,g] of levels.entries()){
     const pos=g.attributes.position
     expect(g.index!.array.every(x=>x<pos.count)).toBe(true)
     expect(g.index!.count%3).toBe(0)
     expect(g.boundingBox!.max.y).toBeCloseTo(h,3)
     expect(g.boundingBox!.min.y).toBeLessThanOrEqual(0)
     expect(Object.values(g.attributes).every(a=>a.count===pos.count&&a.array.every(Number.isFinite))).toBe(true)
     if(i>=2)expect(g.attributes.treeMotion.array.every(x=>!x)).toBe(true)
   }
  }
  expect(shapes.size).toBe(8)
  const a=plantLevels(id,71,true,true)
  expect(a[0]).toBe(a[1])
  const b=botanical(id,1,71,true,'hero')
  expect(a[1].attributes.position.array.every((v,i)=>v===b.attributes.position.array[i])).toBe(true)
 },15000)
}
it('holds a single instance across an approach and retreat for every profile',()=>{
 const veg=new VegLod(),origin=new Matrix4(),m=new MeshBasicMaterial()
 for(const id of botanicalIds){
   veg.add({geos:plantLevels(id,66,false,false),shadow:[true,true,false,false,false],grass:false,hysteresis:1.5},
     new Float32Array(origin.elements),new Float32Array([1,1,1]),m,true)
 }
 const path=[2,23,48,130,260,130,48,23,2]
 for(const d of path){
   veg.update(.25,new Vector3(d,4,0),true)
   for(const g of veg.groups)expect(g.meshes.reduce((s,x)=>s+x.count,0)).toBe(1)
 }
})

