import {it,expect} from 'vitest'
import {BoxGeometry,MeshBasicMaterial,PerspectiveCamera} from 'three/webgpu'
import {CoverField} from '../src/render/CoverField'
import {VegLod} from '../src/render/VegLod'

it('keeps packed forest data identical on turns, LOD transitions and deferred uploads',()=>{
 const make=(enabled:boolean)=>{
  const veg=new VegLod(true)
  veg.campSubmission=enabled
  const rows=Array.from({length:100},(_,i)=>[i%10*6-30,0,Math.floor(i/10)*6-30,.7+i/200,1,i*.3,.4,.6,.2]).flat()
  const field=new CoverField('woodland/fern',[new BoxGeometry(),new BoxGeometry()],new MeshBasicMaterial(),rows,150)
  field.conform((x,z)=>x*.2-z*.12)
  veg.cover.push(field)
  return veg
 }
 const before=make(false),after=make(true)
 const camera=new PerspectiveCamera(68,1.6,.1,400)
 const buffers=new Map<object,Float32Array>()
 for(let i=0;i<55;i++){
  camera.position.set(Math.sin(i*.25)*32,1.7,Math.cos(i*.25)*32)
  camera.rotation.y=i*.8
  camera.updateMatrixWorld()
  for(const veg of [before,after])veg.update(.05,camera.position,true,camera,68)
  after.cover[0].meshes.forEach((mesh,j)=>{
   const baseline=before.cover[0].meshes[j]
   expect(mesh.count).toBe(baseline.count)
   if(!mesh.count||(i+j)%4===0)return
   for(const key of ['instanceColor','instanceMatrix'] as const){
    const a=mesh[key]!,n=mesh.count*a.itemSize
    const gpu=buffers.get(a)??new Float32Array(a.array.length)
    buffers.set(a,gpu)
    for(const r of a.updateRanges)gpu.set(a.array.subarray(r.start,r.start+r.count),r.start)
    a.clearUpdateRanges()
    expect(gpu.subarray(0,n)).toEqual(baseline[key]!.array.subarray(0,n))
   }
  })
 }
 expect(buffers.size).toBe(4)
})
