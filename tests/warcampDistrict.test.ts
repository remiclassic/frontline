import {test,expect,vi} from 'vitest'
import {LOD,InstancedMesh,Matrix4,Vector3} from 'three/webgpu'
import {world} from './harness'
import {CAMP_MAP} from '../src/warcamp/Settlement'
import {defensiveTiers,socket} from '../src/warcamp/WorldStandard'

test('district sockets, opposite side gates and shared near/far profiles',()=>{
 vi.stubGlobal('location',new URL('http://localhost/play.html?camp&fort&perimeter&ironwild=B'))
 vi.stubGlobal('navigator',{maxTouchPoints:0})
 try{
  const {builder,col,terrain}=world('district-test',CAMP_MAP,true)
  const surveyed=builder.scenery.children.filter(o=>o.userData.survey) as LOD[]
  expect(surveyed).toHaveLength(12)
  const shapes=new Set(),materials=new Set()
  for(const o of surveyed){
   const {length,count,ends}=o.userData.survey
   // Every quarter metre of installed timber must meet both the ground
   // and a barrier. In particular the south returns continue past z=28.
   o.updateMatrixWorld(true)
   for(let j=0;j<=Math.ceil(length*4);j++){
    const u=Math.min(length,j/4)
    const p=new Vector3(u-length/2,0,0).applyMatrix4(o.matrixWorld)
    const h=terrain.heightAt(p.x,p.z)
    const t=u*count/length,i=Math.min(count-1,Math.floor(t))
    const sill=o.position.y+ends[i]+(ends[i+1]-ends[i])*(t-i)
    if(Math.abs(sill-h)>.12)throw Error('Raised sill '+o.name+' '+u)
    if(!col.resolveCircle({x:p.x,z:p.z},.39,h,1.76,.4))throw Error('Open barrier '+o.name+' '+p.x+','+p.z)
   }
   const triangles=[0,0]
   for(const tier of [0,1]){
    const links=new Set<number>()
    for(const m of o.levels[tier].object.children as InstancedMesh[]){
     shapes.add(m.geometry);materials.add(m.material)
     triangles[tier]+=m.count*m.geometry.attributes.position.count/3
     for(let j=0;j<m.count;j++){
      const t=new Matrix4();m.getMatrixAt(j,t)
      for(const x of [-1.5,1.5]){
       const p=new Vector3(x,0,0).applyMatrix4(t)
       const k=Math.round((p.x/length+.5)*count)
       expect(p.x).toBeCloseTo(length*(k/count-.5),4)
       expect(p.y).toBeCloseTo(ends[k],4)
       links.add(k)
      }
     }
    }
    expect(links.size).toBe(count+1)
   }
   expect(triangles[1]).toBeLessThan(triangles[0]*.5)
  }
  expect(shapes.size).toBe(4);expect(materials.size).toBe(1)
  expect(defensiveTiers.every(t=>t.socket===socket)).toBe(true)
  const clear=(x:number,z:number)=>!col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4)
  for(const s of [-1,1])for(let z=-2.5;z<=3.5;z+=.25)for(let x=24;x<=33;x+=.25){
   if(!clear(s*x,z))throw Error('Side gate blocked '+s*x+','+z)
  }
  // Avenue planters centre on ±3.22 at z=27.21. Verify the approach
  // between their rims and the full seven metres through the arch.
  for(let z=26;z<=40;z+=.25){
   const half=z<28.25?2.25:3.5
   for(let x=-half;x<=half;x+=.25)if(!clear(x,z))throw Error('Gate lane blocked '+x+','+z)
  }
 }finally{vi.unstubAllGlobals()}
},60000)



test('sloped and reversed runs remain grounded at every shared socket',async()=>{
 const {timberDistrict}=await import('../src/warcamp/TimberDistrict')
 const {timberMaterials}=await import('../src/warcamp/Fortifications')
 const {Group}=await import('three/webgpu')
 const {GeoAcc}=await import('../src/world/Geo')
 const scenery=new Group(),a=new GeoAcc()
 const floor=(x:number,z:number)=>3+.185*x-.12*z
 const w={world:{scenery},acc:()=>a,frame:(x:number,z:number,yaw:number)=>({
  y0:floor(x,z),w:(u:number,v:number)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)]
 })}
 vi.stubGlobal('navigator',{maxTouchPoints:0})
 try{
  const kit=timberMaterials()
  const district=timberDistrict(w as unknown as import('../src/warcamp/Settlement').Workshop,kit.mesh)
  for(const yaw of [0,Math.PI/2,-Math.PI/2,Math.PI])district.line({x:6,z:4,yaw,length:18})
  scenery.updateMatrixWorld(true)
  for(const lod of scenery.children as LOD[])for(const tier of lod.levels.slice(0,2)){
   for(const m of tier.object.children as InstancedMesh[])for(let j=0;j<m.count;j++){
    const t=new Matrix4();m.getMatrixAt(j,t)
    for(const x of [-1.5,-1.125,-.375,.375,1.125,1.5]){
     const p=new Vector3(x,0,0).applyMatrix4(t).applyMatrix4(m.matrixWorld)
     expect(p.y).toBeCloseTo(floor(p.x,p.z),4)
    }
   }
  }
 }finally{vi.unstubAllGlobals()}
})
