import {expect,it} from 'vitest'
import {crownpine,habits,type Habit,PaintedMesh} from '../src/world/Crownpine'
import {sprayBranch} from '../src/world/Sprays'

it('keeps atlas triangles in one cell and isolates the bark channel',()=>{
  for(const habit of Object.keys(habits) as Habit[]){
    for(let lod=0;lod<5;lod++){
      const geo=crownpine(lod,{habit,v4:false})
      const uv=geo.attributes.uv,idx=geo.index!.array
      function cell(i:number){
        const u=uv.getX(i),v=uv.getY(i)
        if(u<1.5)return -1
        return Math.floor((u-2)*4)+Math.floor(v*2)*4
      }
      let cards=0,errors=0
      for(let i=0;i<idx.length;i+=3){
        const tile=cell(idx[i])
        if(tile!==cell(idx[i+1])||tile!==cell(idx[i+2])||tile>7)errors++
        if(tile>=0)cards++
      }
      expect(errors).toBe(0)
      expect(cards>0).toBe(lod<3)
      expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true)
    }
  }
})

it('keeps the central shoot attached with the first half growing outward',()=>{
  const g=new PaintedMesh()
  sprayBranch(g,[0,0,0],0,0,{length:3.6,width:1.42,droop:.91,seed:104},'C')
  const geo=g.build(),p=geo.attributes.position
  expect(p.getX(0)).toBe(0)
  expect(g.motion[0]).toBe(0)
  expect(p.getX(3)).toBeGreaterThan(1)
  expect(p.getY(3)).toBeGreaterThan(-.25)
  expect(p.getY(9)).toBeLessThan(-.55)
  expect(Math.max(...g.motion)).toBeGreaterThan(.4)
  expect(geo.index!.count/3).toBeLessThan(88)
})
