import {it,expect} from 'vitest'
import {habits,oakPreview} from '../src/world/BotanicalProfiles'
import {plantLevels} from '../src/world/Botanical'

it('selects only the named master and preserves rollback and older previews',()=>{
 for(const [q,want] of [['oakV7=master','7'],['oakV7=1',undefined],['oakV7=master&legacyTree=oak',undefined],['oakV6=master','6'],['oakV5=C','5C'],['oakV4=C','C']])
  expect(oakPreview(new URLSearchParams(q))).toBe(want)
})
it.each(habits)('keeps %s reproducible with separate gameplay, relief and distant meshes',habit=>{
 const build=(mobile:boolean)=>plantLevels('oak',66,false,mobile,habit,false,'7')
 const levels=build(false),mobile=build(true),repeat=build(false)
 expect(mobile[0]).toBe(mobile[1])
 for(const [i,g] of levels.entries()){
  expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(g.attributes.uv.array.every(n=>n>=0&&n<=1)).toBe(true)
  expect(g.index!.array.every(n=>n<g.attributes.position.count)).toBe(true)
  expect(g.attributes.position.array).toEqual(repeat[i].attributes.position.array)
  if(i>=2)expect(g.userData.oakPortrait).toBe(true)
  if(i>0&&i<4)expect(g.index!.count).toBeLessThan(levels[i-1].index!.count)
 }
})


