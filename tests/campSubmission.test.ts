import {expect,it} from 'vitest'
import {BoxGeometry,Frustum,InstancedBufferAttribute,InstancedMesh,Matrix4,MeshBasicMaterial,Sphere} from 'three/webgpu'
import {campCoverVisible,queueCampInstances} from '../src/render/CampSubmission'

it('skips identical prefixes and coalesces changes across skipped draws',()=>{
 const a=new InstancedBufferAttribute(new Float32Array(12).fill(1),3)
 queueCampInstances(a,3)
 expect(a.updateRanges).toEqual([{start:0,count:9}])
 a.clearUpdateRanges()
 queueCampInstances(a,2)
 expect(a.version).toBe(1)
 a.array[5]=3
 queueCampInstances(a,2)
 expect(a.updateRanges).toEqual([{start:5,count:1}])
 a.array[1]=4
 queueCampInstances(a,1)
 expect(a.updateRanges).toEqual([{start:1,count:5}])
 a.clearUpdateRanges()
 queueCampInstances(a,4)
 expect(a.updateRanges).toEqual([{start:9,count:3}])
 a.clearUpdateRanges()
 queueCampInstances(a,4)
 expect(a.updateRanges).toHaveLength(0)
})
it('matches full repacks through growth, shrinkage, zero count and deferred uploads',()=>{
 for(const size of [3,16]){
  const a=new InstancedBufferAttribute(new Float32Array(96*size),size)
  const device=new Float32Array(a.array.length)
  for(let step=0;step<160;step++){
   const n=step*17%97
   for(let j=step%7;j<n*size;j+=23)a.array[j]=step
   queueCampInstances(a,n)
   if(step%3===0||!n)continue
   for(const r of a.updateRanges)device.set(a.array.subarray(r.start,r.start+r.count),r.start)
   a.clearUpdateRanges()
   expect(device.subarray(0,n*size)).toEqual(a.array.subarray(0,n*size))
  }
 }
})
it('retains partly visible and sheared batches, using the active camera and world transform',()=>{
 const geometry=new BoxGeometry()
 geometry.computeBoundingSphere()
 const m=new InstancedMesh(geometry,new MeshBasicMaterial(),2)
 const view=new Frustum().setFromProjectionMatrix(new Matrix4())
 const visible=()=>campCoverVisible(m,view,new Sphere())
 m.setMatrixAt(0,new Matrix4().makeTranslation(12,0,0))
 m.setMatrixAt(1,new Matrix4().makeTranslation(13,0,0))
 expect(visible()).toBe(false)
 m.matrixWorld.makeTranslation(-12,0,0)
 expect(visible()).toBe(true)
 m.matrixWorld.identity()
 m.setMatrixAt(1,new Matrix4().makeShear(0,0,0,0,0,8).setPosition(0,4,0))
 expect(visible()).toBe(true)
 m.count=1
 expect(visible()).toBe(false)
})
