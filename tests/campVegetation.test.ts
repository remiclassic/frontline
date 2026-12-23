import {it,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {GeoAcc} from '../src/world/Geo'
import {plantSink,stamp} from '../src/world/BotanicalStamps'
import {campPlants,campMaples,enabledPlants} from '../src/world/BotanicalProfiles'

it('uses the approved broadleaf set only in Warcamp and reserves the three atlas species',()=>{
 expect([...campPlants].sort()).toEqual(['apple','birch','broad','cherry','lilac'])
 expect(enabledPlants.size).toBe(0)
 expect(campMaples).toBe(true)
 const camp=new GeoAcc(),field=new GeoAcc(),send=vi.fn()
 plantSink(camp,send,campPlants)
 plantSink(field,send)
 expect(stamp(field,'lilac',1,2,3,.85,1.2)).toBe(false)
 expect(stamp(camp,'lilac',1,2,3,.85,1.2)).toBe(true)
 expect(send).toHaveBeenCalledExactlyOnceWith('lilac',1,2,3,.85,1.2)
})

it('supports rolling back geometry without changing Woodland Bark',async()=>{
 try{
  vi.resetModules()
  vi.stubGlobal('location',{search:'?vegetation=legacy'})
  const profiles=await import('../src/world/BotanicalProfiles')
  expect(profiles.campPlants.size).toBe(0)
  expect(profiles.campMaples).toBe(false)
  expect((await import('../src/world/WoodlandBark')).woodland).toBe(true)
 }finally{vi.unstubAllGlobals();vi.resetModules()}
})

it('ships approved maple mesh and portrait bytes for both profiles and bark variants',()=>{
 for(const name of ['play.bin','standard.bin','mobile.bin','mobile.webp','paint.png','forest.webp','far.webp','forest-woodland.webp','far-woodland.webp']){
  const file=readFileSync('public/maple/refined/'+name)
  expect(file.equals(readFileSync('docs/maple-refined/'+name)),name).toBe(true)
  if(name.endsWith('.bin')){
   const n=file.readUInt32LE(0),indices=file.readUInt32LE(4)
   expect(file.length).toBe(8+n*16+indices*2)
   expect(indices%3).toBe(0)
   expect(n).toBeGreaterThan(1000)
  }
 }
})
