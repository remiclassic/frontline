import {it,expect} from 'vitest'
import {botanical,plantLevels} from '../src/world/Botanical'
import {habits} from '../src/world/BotanicalProfiles'

it('keeps the V2 scaffold exclusive to explicitly selected oaks',()=>{
 expect(botanical('oak',0).userData.stages).toBeUndefined()
 expect(botanical('oak',0,66,false,'mature',false,true).userData.stages.stem).toBeGreaterThan(0)
 for(const id of ['pine','maple','lilac'] as const){
  const build=(flag:boolean)=>botanical(id,1,66,false,'mature',false,flag)
  expect(build(true).attributes.position.array).toEqual(build(false).attributes.position.array)
 }
})
it.each(habits)('preserves repeatable %s oak silhouettes and packed atlas bounds',habit=>{
 const build=(mobile:boolean)=>plantLevels('oak',66,false,mobile,habit,false,true)
 const levels=build(false),touch=build(true)
 expect(touch[0]).toBe(touch[1])
 levels.forEach((g,i)=>{
  const pos=g.attributes.position
  expect(pos.array.every(Number.isFinite)).toBe(true)
  expect(g.index!.array.every(n=>n<pos.count)).toBe(true)
  expect(g.attributes.uv.array.every(n=>n>=0&&n<=1)).toBe(true)
  expect(g.boundingBox!.min.y).toBeLessThan(0)
  expect(g.boundingBox!.max.y/levels[0].boundingBox!.max.y).toBeCloseTo(1,1)
  if(i)expect(g.index!.count).toBeLessThanOrEqual(levels[i-1].index!.count)
  if(i)expect(pos.array).toEqual(touch[i].attributes.position.array)
 })
 const {stem,skeleton,mass}=levels[0].userData.stages
 expect(stem).toBeLessThan(skeleton)
 expect(skeleton).toBeLessThan(mass)
 expect(mass).toBeLessThan(levels[0].index!.count)
})

