import {expect,it,vi} from 'vitest'
import {botanical,plantLevels} from '../src/world/Botanical'
import {habits} from '../src/world/BotanicalProfiles'
import {oakMaster} from '../src/world/OakMaster'
import {sprayStudy} from '../src/world/OakSpray'

it('leaves V1 and V2 opt-ins independent and gives legacyTree priority',async()=>{
 try{
  for(const [search,version] of [['?botanical=all',false],['?botanicalV2=oak',true],
    ['?botanicalV3=oak','v3'],['?botanicalV2=oak&botanicalV3=oak&legacyTree=oak',false]] as const){
   vi.resetModules();vi.stubGlobal('location',{search})
   const {enabledPlants,oakVersion}=await import('../src/world/BotanicalProfiles')
   expect(oakVersion).toBe(version)
   expect(enabledPlants.has('oak')).toBe(!search.includes('legacyTree'))
  }
 }finally{vi.unstubAllGlobals();vi.resetModules()}
})
it('does not alter other species or V2 geometry',()=>{
 for(const id of ['fir','maple','broad','lilac'] as const){
  const build=(version:boolean|'v3')=>botanical(id,0,66,false,'mature',false,version)
  expect(build('v3').attributes.position.array).toEqual(build(true).attributes.position.array)
 }
 expect(oakMaster(0).index!.count).not.toEqual(botanical('oak',0,66,false,'mature',false,true).index!.count)
})
it.each(habits)('keeps the %s V3 oak seeded and within the atlas at every distance',habit=>{
 const make=(compact:boolean)=>plantLevels('oak',66,false,compact,habit,false,'v3')
 const normal=make(false),mobile=make(true)
 expect(mobile[0]).toBe(mobile[1])
 for(const [i,g] of normal.entries()){
  expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(g.attributes.uv.array.every(x=>x>=0&&x<=1)).toBe(true)
  expect(g.index!.array.every(x=>x<g.attributes.position.count)).toBe(true)
  expect(g.boundingBox!.min.y).toBeLessThan(0)
  expect(g.boundingBox!.max.y/normal[0].boundingBox!.max.y).toBeCloseTo(1,1)
  if(i){
   expect(g.index!.count).toBeLessThanOrEqual(normal[i-1].index!.count)
   expect(g.attributes.position.array).toEqual(mobile[i].attributes.position.array)
  }
 }
 expect(normal[0].attributes.position.array).toEqual(oakMaster(0,66,false,habit).attributes.position.array)
})
it('changes the scaffold in each crown plan and preserves four independent studies',()=>{
 const counts=['woodland','forest','ornamental'].map(plan=>{
  const g=oakMaster(0,66,false,'mature',plan as 'woodland'|'forest'|'ornamental')
  const limit=g.userData.stages.skeleton
  return g.attributes.position.getY(g.index!.getX(limit-1))
 })
 expect(new Set(counts).size).toBe(3)
 expect(new Set((['A','B','C','D'] as const).map(mode=>sprayStudy(mode).index!.count)).size).toBe(4)
})
