import {expect,it} from 'vitest'
import {growth,type Growth,useCrownV4} from '../src/world/CrownGrowth'
import {crownpine} from '../src/world/Crownpine'

it('uses V4 for the courtyard by default',()=>{
  expect(useCrownV4).toBe(true)
  expect(crownpine(0).attributes.position.array).toEqual(crownpine(0,{v4:true}).attributes.position.array)
})

for(const habit of Object.keys(growth) as Growth[]){
  it(`preserves the ${habit} leader and atlas boundaries across five levels`,()=>{
    let previous=Infinity
    for(let level=0;level<5;level++){
      const geo=crownpine(level,{habit,v4:true})
      geo.computeBoundingBox()
      expect(geo.boundingBox!.max.y).toBeCloseTo(growth[habit].height,4)
      const indices=geo.index!.array
      expect(indices.length/3).toBeLessThan(previous)
      previous=indices.length/3
      if(!level && (habit==='hero'||habit==='mature'))expect(previous).toBeLessThanOrEqual(4332)
      if(habit==='mature'&&level===1)expect(previous).toBeLessThanOrEqual(1350)
      if(habit==='mature'&&level===2)expect(previous).toBeLessThanOrEqual(850)
      const {uv,position,treeMotion}=geo.attributes
      expect(position.array.every(Number.isFinite)).toBe(true)
      if(level>=2)expect(treeMotion.array.every(v=>v===0)).toBe(true)
      const cell=(i:number)=>uv.getX(i)<1.5?-1:Math.floor((uv.getX(i)-2)*4)+4*Math.floor(uv.getY(i)*2)
      let cards=0,invalid=0
      for(let i=0;i<indices.length;i+=3){
        const tile=cell(indices[i])
        if(tile>=0)cards++
        if(tile>7||tile!==cell(indices[i+1])||tile!==cell(indices[i+2]))invalid++
      }
      expect(invalid).toBe(0)
      expect(cards>0).toBe(level<3)
    }
  })
}
