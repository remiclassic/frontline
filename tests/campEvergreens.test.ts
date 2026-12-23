import {expect,it,vi} from 'vitest'
import {Group,MeshBasicMaterial} from 'three/webgpu'
import {VegLod} from '../src/render/VegLod'
import {addCampEvergreens,campHabit} from '../src/warcamp/CampEvergreens'

vi.mock('../src/world/CrownpineMaterial',()=>{
  const close=new MeshBasicMaterial(),far=new MeshBasicMaterial()
  return {crownpineMaterial:(i=0)=>i<3?close:far}
})

it('keeps the courtyard pilot, small planters and approach trees distinct',()=>{
  expect(campHabit('crownpine',12.483,4,-11.426,.785)).toBe('mature')
  expect(campHabit('fir',6.351,4.89,-10.78,.294)).toBe('young')
  expect(campHabit('pine',24.5,4,-25,1.057)).toBe('slender')
})

for(const compact of [true,false]){
  it('batches all conifers by stable profile, compact='+compact,()=>{
    const veg=new VegLod(),group=new Group()
    const record=(x:number)=>[x,4,-11,1.1,1,0,1,1,1]
    const inst={pine:record(10),fir:record(20),cedar:record(25),larch:record(27),snowpine:record(29),crownpine:record(13),oak:record(19)}
    addCampEvergreens(inst,veg,group,()=>4,compact)
    expect(inst).toEqual({oak:record(19)})
    expect(veg.groups).toHaveLength(2)
    expect(veg.groups.reduce((sum,g)=>sum+g.n,0)).toBe(6)
    for(const g of veg.groups){
      expect(g.meshes).toHaveLength(5)
      expect(g.meshes[0].geometry===g.meshes[1].geometry).toBe(compact)
      expect(g.meshes.map(m=>m.castShadow)).toEqual([true,!compact,false,false,false])
      expect(g.meshes.every(m=>m.userData.veg==='crownpine'&&m.userData.inkProp===.05)).toBe(true)
    }
    expect(new Set(veg.groups.flatMap(g=>g.meshes.map(m=>m.material))).size).toBe(2)
  })
}
