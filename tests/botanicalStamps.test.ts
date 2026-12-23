import {it,expect,afterEach} from 'vitest'
import {GeoAcc} from '../src/world/Geo'
import {blossomTree} from '../src/world/Orchard'
import {scenicTrees} from '../src/world/ScenicTrees'
import {plantSink,scenicFir} from '../src/world/BotanicalStamps'
import {enabledPlants} from '../src/world/BotanicalProfiles'

const original=new Set(enabledPlants)
afterEach(()=>{
  enabledPlants.clear()
  original.forEach(id=>enabledPlants.add(id))
})

it('retains the original orchard in detached scenes and when a specific ID is disabled',()=>{
  const owned=new GeoAcc(),detached=new GeoAcc()
  const records:unknown[][]=[]
  plantSink(owned,(...v)=>records.push(v))
  enabledPlants.add('apple')
  blossomTree(owned,1,2,3,.8,.55,'apple')
  expect(records).toEqual([['apple',1,2,3,.8,.55]])
  expect(owned.vertexCount).toBe(0)
  blossomTree(detached,1,2,3,.8,.55,'apple')
  expect(detached.vertexCount).toBeGreaterThan(0)
  enabledPlants.delete('apple')
  blossomTree(owned,1,2,3,.8,.55,'apple')
  expect(owned.pos).toEqual(detached.pos)
})

it('keeps scenic world bases and height independently of district batching',()=>{
  const a=new GeoAcc()
  const placements:unknown[][]=[]
  plantSink(a,(...v)=>placements.push(v))
  enabledPlants.add('snowpine')
  scenicTrees('snowpine')(a,5,47,2,9.4,.76,1)
  expect(scenicFir(a,2,13,7,11.2)).toBe(false)
  enabledPlants.add('fir')
  expect(scenicFir(a,2,13,7,11.2)).toBe(true)
  expect(placements[0]).toEqual(['snowpine',5,47,2,1,-.76])
  expect(placements[1].slice(0,5)).toEqual(['fir',2,7.4,7,1])
  expect(a.vertexCount).toBe(0)
})
