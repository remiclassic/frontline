import {it,expect} from 'vitest'
import {Matrix4,Vector3,MeshBasicMaterial} from 'three/webgpu'
import {crownpine,featherBranch,PaintedMesh,habits,type Habit} from '../src/world/crownV2/Crownpine'
import {VegLod} from '../src/render/VegLod'
import {treeLevels} from '../src/world/TreeLevels'

it('keeps all eight growth habits grounded and height-stable between levels',()=>{
  const silhouettes=new Set<string>()
  for(const habit of Object.keys(habits) as Habit[]){
    const heights=[]
    for(let i=0;i<5;i++){
      const geo=crownpine(i,{habit})
      const box=geo.boundingBox!
      expect(box.min.y).toBeLessThanOrEqual(0)
      expect(geo.attributes.normal.array.every(Number.isFinite)).toBe(true)
      heights.push(box.max.y)
      if(i===0)silhouettes.add([box.min.x,box.max.x,geo.index!.count].join('/'))
    }
    for(const h of heights)expect(h).toBeCloseTo(heights[0])
  }
  expect(silhouettes.size).toBe(8)
})

it('builds closed opaque sprays with stationary sockets and flexible tips',()=>{
  const g=new PaintedMesh()
  featherBranch(g,[0,0,0],0,0,{length:3,width:1.3,droop:1.4,seed:66})
  const edges=new Set<string>()
  for(let i=0;i<g.index.length;i+=3){
    for(let j=0;j<3;j++){
      const a=g.index[i+j],b=g.index[i+(j+1)%3]
      if(!edges.delete(b+','+a))edges.add(a+','+b)
    }
  }
  expect(edges.size).toBe(0)
  expect(Math.min(...g.motion)).toBe(0)
  expect(Math.max(...g.motion)).toBeGreaterThan(.4)
})

it('holds the last LOD during a 1 m oscillation at each threshold',()=>{
  const veg=new VegLod()
  const geos=treeLevels('crownpine',false,66)
  const meshes=veg.add({geos,shadow:[true,true,false,false,false],grass:false,hysteresis:1.5},
    new Float32Array(new Matrix4().elements),new Float32Array([1,1,1]),new MeshBasicMaterial(),true)
  for(const [index,d] of [22,42.4,110.4,235.2].entries()){
    const levels=[-3,.5,-.5,.5,2,-.5,.5,-2].map(offset=>{
      veg.update(.3,new Vector3(d+offset,4,0),true)
      expect(meshes.reduce((s,m)=>s+m.count,0)).toBe(1)
      return meshes.findIndex(m=>m.count)-index
    })
    expect(levels).toEqual([0,0,0,0,1,1,1,0])
  }
})
