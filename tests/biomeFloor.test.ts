import {expect,it} from 'vitest'
import {planFloor} from '../src/world/BiomeFloor'
import {CAMP_MAP} from '../src/warcamp/Settlement'

function sample(biome:string,compact=false,count=300,id='test'){
  const terrain={half:400,N:321,colors:new Float32Array(321*321*3).fill(1),
    heightAt:(x:number)=>x>120?2:5,isWild:(x:number)=>x<160}
  const oak=Array.from({length:count},(_,i)=>[i%25*15-180,5,Math.floor(i/25)*15-90,1,1,0,1,1,1]).flat()
  const nav={isBlocked:(x:number)=>x< -110}
  return planFloor({...CAMP_MAP,id,biome,season:undefined},{...terrain},{oak},nav,[[0,0,24,100]],x=>Math.abs(x-60),3,compact)
}
it('leaves navigation, paths, wet soil, trenches and the western clearing clear',()=>{
  const plan=sample('woodland',false,300,'warcamp')
  expect(plan.soil).toBeGreaterThan(0)
  for(const rows of plan.batches.values())for(let i=0;i<rows.length;i+=9){
    const x=rows[i],z=rows[i+2]
    expect(x>=-110&&x<=120&&Math.abs(x)>24.7&&Math.abs(x-60)>5).toBe(true)
    expect(x>=-105&&x<=-73&&z>=-25&&z<=7).toBe(false)
  }
})
it('is deterministic and adapts to climate and sparse canopy',()=>{
  const rain=sample('rainforest')
  expect(rain.batches).toEqual(sample('rainforest').batches)
  expect(rain.batches.has('honey')).toBe(true)
  expect(sample('rainforest',true).batches.has('honey')).toBe(false)
  expect([...sample('tundra').batches.keys()]).toEqual(['scree'])
  expect(sample('coast',false,9).batches.size).toBe(0)
})
