import {expect,it} from 'vitest'
import {Matrix4,MeshBasicMaterial,Vector3} from 'three/webgpu'
import {VegLod} from '../src/render/VegLod'
import {habits,oakPreview} from '../src/world/BotanicalProfiles'
import {plantLevels,botanical} from '../src/world/Botanical'

const options=['5A','5B','5C'] as const
it('requires a named V5 option and respects explicit rollback',()=>{
 for(const query of ['','botanical=all','oakV5=1','oakV5=A&legacyTree=oak','oakV5=C&legacyTree=fir,oak']){
  expect(oakPreview(new URLSearchParams(query))).toBeUndefined()
 }
 for(const design of options)expect(oakPreview(new URLSearchParams('oakV5='+design.slice(-1)))).toBe(design)
})
it('keeps the crown constructions distinct and changes only oak',()=>{
 expect(new Set(options.map(option=>botanical('oak',0,66,false,'mature',false,option).index!.count)).size).toBe(3)
 for(const id of ['pine','broad','maple'] as const){
  const original=botanical(id,1)
  for(const option of options)expect(botanical(id,1,66,false,'mature',false,option).attributes.position.array).toEqual(original.attributes.position.array)
 }
})
it.each(options)('keeps %s deterministic across the eight growth habits and mobile tiers',option=>{
 for(const habit of habits){
  const make=(compact:boolean)=>plantLevels('oak',66,false,compact,habit,false,option)
  const levels=make(false),mobile=make(true)
  expect(mobile[0]).toBe(mobile[1])
  for(const [i,g] of levels.entries()){
   expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
   expect(g.attributes.uv.array.every(n=>n>=0&&n<=1)).toBe(true)
   expect(g.index!.array.every(n=>n<g.attributes.position.count)).toBe(true)
   expect(g.boundingBox!.max.y/levels[0].boundingBox!.max.y).toBeCloseTo(1,1)
   if(i>0)expect(mobile[i].attributes.position.array).toEqual(g.attributes.position.array)
  }
  expect(make(false)[0].attributes.position.array).toEqual(levels[0].attributes.position.array)
 }
},30000)
it('refreshes a distant oak within one band and restores its exact transform on approach',()=>{
 const veg=new VegLod(),pose=new Matrix4().makeRotationY(.77)
 const m=new Float32Array(pose.elements)
 const batches=veg.add({geos:plantLevels('oak',66,false,false,'mature',false,'5C'),shadow:[true,true,false,false,false],grass:false},m,new Float32Array([1,1,1]),new MeshBasicMaterial(),true)
 for(const p of [new Vector3(80,0,0),new Vector3(0,0,-80),new Vector3(5,0,0)]){
  veg.update(.3,p)
  expect(batches.reduce((sum,mesh)=>sum+mesh.count,0)).toBe(1)
  const active=batches.find(mesh=>mesh.count)!
  const mat=new Matrix4()
  active.getMatrixAt(0,mat)
  if(p.length()>40)expect(new Vector3(0,0,1).transformDirection(mat).dot(p.clone().normalize())).toBeCloseTo(1)
  else expect(mat.elements).toEqual([...m])
 }
})

