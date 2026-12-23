import {expect,it} from 'vitest'
import {crownpine} from '../src/world/Crownpine'
import {treeLevels} from '../src/world/TreeLevels'

it('keeps each Crownpine level indexed, finite, grounded and within its triangle budget',()=>{
  for(let seed=66;seed<72;seed++){
    const levels=treeLevels('crownpine',false,seed)
    levels.forEach((g,i)=>{
      const n=g.attributes.position.count
      expect(g.index).not.toBeNull()
      expect(g.index!.count/3).toBeLessThanOrEqual([6000,2500,1000,300,100][i])
      expect(g.index!.array.every(x=>x<n)).toBe(true)
      for(const a of Object.values(g.attributes)){
        expect(a.count).toBe(n)
        expect(a.array.every(Number.isFinite)).toBe(true)
      }
      expect(g.boundingBox!.max.y).toBeCloseTo(11.2)
      expect(g.boundingBox!.min.y).toBeLessThanOrEqual(0)
      if(i>1)expect(g.attributes.treeMotion.array.every(x=>x===0)).toBe(true)
    })
  }
})

it('repeats seeded profiles and omits hero storage on compact devices',()=>{
  const a=treeLevels('crownpine',false,17,true)
  expect(a[0]).toBe(a[1])
  expect(a[1].attributes.position.array).toEqual(crownpine(1,{seed:17}).attributes.position.array)
  expect(a[1].attributes.position.array).not.toEqual(crownpine(1,{seed:18}).attributes.position.array)
})
