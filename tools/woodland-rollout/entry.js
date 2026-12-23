import {planFloor} from '../../src/world/BiomeFloor'
import {installBiomeFloor,installStudy,woodlandGround} from '../../src/world/WestWood'
import {configure} from 'bindings'
export function installWestWood(world,worldMat,foliageMat,half,map,trench,water,camp){
 const t=world.terrain
 configure(worldMat,foliageMat,half)
 if(camp){
 installStudy(world.veg,world.group,(x,z)=>world.h(x,z),world.col,world.nav,world.touchTrees,'mossOpt',world.inst)
 const chunk=t.chunkMesh
 t.chunkMesh=function(...args){
  const mesh=chunk.apply(this,args)
  const box=mesh.geometry.boundingBox
  if(box.min.x<=-76&&box.max.x>=-102&&box.min.z<4&&box.max.z>=-22){
   configure(worldMat,foliageMat,half,mesh.material)
   mesh.material=woodlandGround(true)
   mesh.userData.westWood=true
  }
  return mesh
 }
}
 if(new URLSearchParams(location.search).get('forestFloor')==='legacy')return
 const compact=!!world.compactPlants||world.touchTrees||new URLSearchParams(location.search).get('quality')==='low'
 const start=performance.now()
 const plan=planFloor(map,t,world.inst,world.nav,world.paths,trench,water,compact)
 installBiomeFloor(world.veg,world.group,plan,compact,(x,z)=>world.h(x,z))
 world.group.userData.biomeFloor.buildMs=performance.now()-start
 if(new URLSearchParams(location.search).has('debug')){
  const positions=[]
  for(const [key,rows] of plan.batches){
   for(let i=0;i<rows.length;i+=9)positions.push([key,rows[i],rows[i+2]])
  }
  world.group.userData.biomeFloor.positions=positions
 }
}
