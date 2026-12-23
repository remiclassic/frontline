import {it,expect} from 'vitest'
import {BoxGeometry,MeshBasicMaterial,PerspectiveCamera,Matrix4,Frustum,Vector3} from 'three/webgpu'
import {VegetationMesh,VegLod} from '../src/render/VegLod'

it('preserves forest visibility and packed attributes across turns, parent transforms and deferred draws',()=>{
 const make=(fast:boolean)=>{
  const v=new VegLod(true)
  v.forestSubmission=fast
  const matrices=new Float32Array(80*16)
  const colors=new Float32Array(80*3)
  for(let i=0;i<80;i++){
   new Matrix4().makeTranslation((i%8-4)*9,0,Math.floor(i/8)*32-150).toArray(matrices,16*i)
   colors.set([i/80,.4,.5],3*i)
  }
  const meshes=v.add({geos:Array.from({length:5},()=>new BoxGeometry(2,6,2)),shadow:[true,true,true,false,false],grass:false},matrices,colors,new MeshBasicMaterial(),true)
  return {v,meshes}
 }
 const a=make(false),b=make(true),cam=new PerspectiveCamera(68,1.6,.1,400)
 const uploaded=new Map<object,Float32Array>()
 let draws=0
 for(let n=0;n<55;n++){
  cam.position.set(Math.sin(n*.45)*70,2,Math.cos(n*.22)*100)
  cam.lookAt(Math.cos(n*.4)*80,0,0)
  cam.updateMatrixWorld()
  const f=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const group of [a,b])group.v.update(.1,cam.position,true,cam)
  b.meshes.forEach((mesh,i)=>{
   const old=a.meshes[i]
   for(const m of [old,mesh]){
    m.matrixWorld.identity()
    if(n%2)m.matrixWorld.makeRotationY(.3).scale(new Vector3(1.2,.9,1)).setPosition(2,1,-3)
   }
   expect(mesh.count).toBe(old.count)
   expect(mesh.intersectsFrustum(f)).toBe(old.intersectsFrustum(f))
   if(!mesh.count||n%4!==2)return
   draws++
   for(const k of ['instanceMatrix','instanceColor'] as const){
    const attr=mesh[k]!,end=attr.itemSize*mesh.count
    const dst=uploaded.get(attr)??new Float32Array(attr.array.length)
    if(!attr.updateRanges.length)dst.set(attr.array)
    for(const {start,count} of attr.updateRanges)dst.set(attr.array.subarray(start,start+count),start)
    attr.clearUpdateRanges()
    uploaded.set(attr,dst)
    expect(dst.slice(0,end)).toEqual(old[k]!.array.slice(0,end))
   }
  })
 }
 expect(draws).toBeGreaterThan(12)
})

it('skips shadow-only batches only for the main camera and respects layer masks',()=>{
 const mesh=new VegetationMesh(new BoxGeometry(),new MeshBasicMaterial(),2)
 const main=new PerspectiveCamera(),shadow=new PerspectiveCamera()
 mesh.castShadow=true
 mesh.mainCamera=main
 mesh.total=mesh.count=2
 mesh.prefix=0
 mesh.enableForestBatch()
 mesh.enableForestBatch()
 expect(mesh.layers.test(main.layers)).toBe(false)
 expect(mesh.layers.test(shadow.layers)).toBe(true)
 mesh.prefix=1
 expect(mesh.layers.test(main.layers)).toBe(true)
 main.layers.set(1)
 expect(mesh.layers.test(main.layers)).toBe(false)
 mesh.mainCamera=undefined
 mesh.prefix=0
 main.layers.set(0)
 expect(mesh.layers.test(main.layers)).toBe(true)
})
