import {it,expect,vi} from 'vitest'
import {treeLevels,treeSpecies} from '../src/world/TreeLevels'
import {fieldLevels} from '../src/world/FieldTrees'
import {fieldPigment} from '../src/world/Botanical'
import {fieldNeedles} from '../src/world/Conifer'
import {fieldLeaves} from '../src/world/Forest'
import {campPlants,sculptedFields} from '../src/world/BotanicalProfiles'

it('defaults to sculpted field trees and retains the legacy switch',async()=>{
 expect(sculptedFields).toBe(true)
 try{
  vi.resetModules()
  vi.stubGlobal('location',{search:'?vegetation=fields'})
  const flags=await import('../src/world/BotanicalProfiles')
  expect(flags.campPlants).toEqual(campPlants)
  expect(flags.fieldPlants.has('cactus')).toBe(false)
  expect(flags.fieldPlants.has('snowpine')).toBe(true)
  expect(flags.fieldPlants.has('cherry')).toBe(true)
  expect((await import('../src/world/WoodlandBark')).woodland).toBe(true)
  vi.resetModules()
  vi.stubGlobal('location',{search:'?vegetation=legacy'})
  expect((await import('../src/world/BotanicalProfiles')).sculptedFields).toBe(false)
 }finally{vi.unstubAllGlobals();vi.resetModules()}
})

it('preserves the seasonal pigments used by each biome',()=>{
 for(const kind of ['oak','broad','maple','birch','olive','jungle','cypress'] as const)
  for(const autumn of [true,false])
   expect(fieldPigment(kind,autumn)).toEqual(fieldLeaves(kind,autumn))
 expect(fieldPigment('maple',true)?.[3]).toBe(0xff9821)
 expect(fieldPigment('maple',false)?.[3]).toBe(0xedb63c)
 expect(fieldPigment('wisteria',true)).not.toEqual(fieldPigment('wisteria',false))
 expect(fieldNeedles('larch',true)[5]).toBe(0xf2ca55)
 expect(fieldNeedles('larch',false)[5]).toBe(0xaac755)
 expect(fieldNeedles('snowpine',false)).toEqual(fieldNeedles('snowpine',true))
})

it('keeps the last three field levels, canopy heights, compact aliases and independent cache copies',()=>{
 for(const kind of treeSpecies){
  if(kind==='cactus'||kind==='crownpine')continue
  for(const autumn of [false,true]){
   const before=treeLevels(kind,autumn,66)
   const after=fieldLevels(kind,66,autumn,false)
   const again=fieldLevels(kind,66,autumn,false)
   const mobile=fieldLevels(kind,66,autumn,true)
   expect(after).toHaveLength(5)
   expect(mobile[0]).toBe(mobile[1])
   expect(after[0]).not.toBe(after[1])
   for(const [i,g] of after.entries()){
    expect(g.attributes.position.array).not.toBe(again[i].attributes.position.array)
    expect(g.attributes.position.count).toBe(g.attributes.treeMotion.count)
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
    expect(g.hasAttribute('uv')).toBe(i<2)
    if(i<2)expect(g.boundingBox!.max.y).toBeCloseTo(after[2].boundingBox!.max.y,4)
    else for(const attr of ['position','normal','color','treeMotion']){
     const x=g.attributes[attr].array,y=before[i].attributes[attr].array
     expect(x.length===y.length&&x.every((v,j)=>v===y[j]),kind+' '+i+' '+attr).toBe(true)
    }
   }
  }
 }
},60000)
