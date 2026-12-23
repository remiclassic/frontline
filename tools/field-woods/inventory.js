import {BIG_VALLEY} from '../../src/world/BigValley'
import {EMBER_PASS,SHATTERPEAKS} from '../../src/world/MountainMaps'
import {Scene,PerspectiveCamera,Matrix4,Frustum,Sphere} from 'three/webgpu'
import {Terrain} from '../../src/world/Terrain'
import {ColliderWorld} from '../../src/world/Colliders'
import {NavGrid} from '../../src/world/NavGrid'
import {WorldBuilder} from '../../src/world/WorldBuilder'
import {setActiveMap} from '../../src/world/Layout'
import {MAPS} from '../../src/world/maps'
import {GeoAcc} from '../../src/world/Geo'
import {treeSpecies} from '../../src/world/TreeLevels'
import {FROSTFALL} from '../../src/world/Frostfall'
import {sculptedFields} from '../../src/world/BotanicalProfiles'
import {autumnWoods} from '../../src/world/Forest'
import {createHash} from 'node:crypto'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const result=[],dir='output/field-woods/'
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const original=sculptedFields?JSON.parse(readFileSync(dir+'original.json','utf8')):null
for(const def of [...Object.values(MAPS),FROSTFALL,BIG_VALLEY,EMBER_PASS,SHATTERPEAKS]){
 setActiveMap(def)
 const terrain=new Terrain();terrain.generate()
 const col=new ColliderWorld()
 const world=new WorldBuilder(new Scene(),terrain,col,new NavGrid(),def.terrain.seed*7+1260)
 // Trace seeded placement through the same scene generation as the collision server.
 GeoAcc.geometryEnabled=false
 try{world.build()}finally{GeoAcc.geometryEnabled=true}
 const input=Object.fromEntries(Object.entries(world.inst).filter(([id])=>treeSpecies.includes(id)))
 const counts=Object.fromEntries(Object.entries(input).map(([id,data])=>[id,data.length/9]))
 const row={id:def.id,biome:def.biome,season:def.season||(autumnWoods(def.id)?'Autumn':'Local'),counts,colliders:col.count,
  placement:hash(input),collision:hash(col.all.map(({kind,x,z,hx,hz,c,s,r,y0,y1,mat})=>[kind,x,z,hx,hz,c,s,r,y0,y1,mat]))}
 // Rebuild just the tree sectors, without allocating terrain or other GPU assets.
 world.inst=input
 world.buildInstances()
 const groups=world.veg.groups
 const actual={}
 for(const g of groups){
  const id=g.meshes[0].userData.veg
  assert.equal(g.meshes.length,5,id)
  actual[id]=(actual[id]||0)+g.n
  if(sculptedFields&&id!=='cactus')assert.equal(g.meshes[0].userData.botanical,id)
  for(const mesh of g.meshes){
   const geo=mesh.geometry
   assert.ok(geo.attributes.position.count>0&&Number.isFinite(geo.boundingSphere.radius),id)
  }
 }
 row.transforms=hash(groups.map(g=>[g.meshes[0].userData.veg,Array.from(g.mats)]))
 assert.deepEqual(counts,actual)
 if(original)assert.deepEqual(row,original[result.length],def.id)
 if(sculptedFields){
  const camera=new PerspectiveCamera(72,16/9,.1,1800)
  camera.position.set(0,terrain.heightAt(0,0)+3,0)
  const veg=world.veg
  assert.ok(veg.viewCulling)
  veg.update(0,camera.position,true)
  const membership=groups.map(g=>g.membership.slice())
  const sphere=new Sphere(), matrix=new Matrix4()
  for(let turn=0;turn<8;turn++){
   camera.rotation.y=turn*Math.PI/4
   camera.updateMatrixWorld()
   const frustum=new Frustum().setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   veg.update(.016,camera.position,false,camera)
   for(const [index,g] of groups.entries()){
    assert.deepEqual(g.membership,membership[index])
    for(const [l,m] of g.meshes.entries()){
     if(m.castShadow)assert.equal(m.count,g.membership.filter(level=>level===l).length)
    }
    const slots=g.meshes.map(m=>new Set(Array.from({length:m.mainCamera?m.prefix:m.count},(_,j)=>m.instanceMatrix.array[j*16+12]+','+m.instanceMatrix.array[j*16+14])))
    for(let i=0;i<g.n;i++){
     const band=g.membership[i],m=g.meshes[band]
     if(!m)continue
     sphere.copy(m.geometry.boundingSphere).applyMatrix4(matrix.fromArray(g.mats,i*16))
     sphere.radius+=.6
     if(frustum.intersectsSphere(sphere))assert.ok(slots[band].has(g.xz[2*i]+','+g.xz[2*i+1]),def.id)
    }
   }
  }
 }
 result.push(row)
 console.log(def.id,Object.values(counts).reduce((a,b)=>a+b,0))
}
writeFileSync(dir+(sculptedFields?'audit':'original')+'.json',JSON.stringify(result,null,1))
