import * as T from 'three/webgpu'
import {botanical,plantLevels} from '/src/world/Botanical'
import {botanicalIds,habits,orchard,isNeedle} from '/src/world/BotanicalProfiles'
import {botanicalMaterial} from '/src/world/BotanicalMaterial'
import {crownpineMaterial} from '/src/world/CrownpineMaterial'
import {crownpine} from '/src/world/Crownpine'
import {treeLevels} from '/src/world/TreeLevels'
import {treeMat,LOOK,worldMat} from '/src/render/Look'
import {VegLod} from '/src/render/VegLod'
import {blossomTree} from '/src/world/Orchard'
import {GeoAcc} from '/src/world/Geo'
const query=new URLSearchParams(location.search)
const r=new T.WebGPURenderer({alpha:query.has('bake'),antialias:true,forceWebGL:!query.has('gpu'),preserveDrawingBuffer:true})
await r.init()
document.body.append(r.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,400)
const key=new T.DirectionalLight(0xffedcc,2.35),sky=new T.HemisphereLight(0xe4f3ff,0xc6a4a3,1.58)
key.position.set(-8,12,6)
LOOK.sunDir.value.copy(key.position).normalize()
LOOK.sunVis.value=1
const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
if(query.has('botanicalV2')){
 botanicalMaterial('oak',0,false,false)
 botanicalMaterial('oak',3)
 botanicalMaterial('oak',3,true)
 if(query.has('botanicalV3'))for(const i of [0,3])botanicalMaterial('oak',i,false,true)
}
botanicalMaterial('oak');botanicalMaterial('oak',1,true);crownpineMaterial()
await ready
const info=g=>[(g.index?.count??g.attributes.position.count)/3,Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength??0)]
function original(id){
 if(!orchard.includes(id))return treeLevels(id,false,66)[0]
 const a=new GeoAcc()
 blossomTree(a,0,0,0,1,0,id)
 const g=a.build();g.computeBoundingBox()
 return g
}
const cache=new Map()
function model(id,level,habit,old,autumn,v1=false){
 const code=[id,level,habit,old,autumn,v1].join()
 if(!cache.has(code))cache.set(code,old?original(id):id==='crownpine'?crownpine(level,{habit,v4:true}):botanical(id,level,66,autumn,habit,true,v1?false:undefined))
 return cache.get(code)
}
const clay=new Map()
function draw({id='oak',level=0,habit='mature',old=false,gray=false,angle=.43,detail='',size=480,time=0,compact=false,autumn=false,v1=false,stage=''}){
 scene.clear()
 scene.background=new T.Color(0x867770)
 const geo=model(id,level,habit,old,autumn,v1)
 geo.setDrawRange(0,geo.userData.stages?.[stage]??Infinity)
 let material=old?orchard.includes(id)?worldMat:treeMat:id==='crownpine'?crownpineMaterial(level,true):botanicalMaterial(id,level,compact,v1?false:undefined)
 if(gray){
  if(!clay.has(material)){
   const plain=new T.MeshStandardNodeMaterial({color:0xaaaaaa,roughness:1,side:material.side})
   plain.maskNode=material.maskNode
   clay.set(material,plain)
  }
  material=clay.get(material)
 }
 const mesh=new T.Mesh(geo,material)
 scene.add(key,sky,mesh)
 LOOK.breeze.value=time
 LOOK.wind.value=1
 const box=(query.has('botanicalV2')&&(old||v1)?geo:model(id,0,habit,false,autumn)).boundingBox
 const h=box.max.y,sz=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
 const width=Math.max(h,sz.x,sz.z)
 if(query.has('botanicalV2')){
  const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({color:0x867770}))
  floor.rotation.x=-Math.PI/2;scene.add(floor)
 }
 const oak=query.has('botanicalV2')
 if(oak){
  key.position.set(-9,9,4);key.intensity=3.22;sky.intensity=1.03
  LOOK.sunDir.value.copy(key.position).normalize()
 }
 const d=oak?(detail==='roots'?10.3:detail==='branch'?8.3:detail==='leaf'?6.7:stage==='stem'?18.6:width*2.04):detail==='trunk'?h*.79:detail==='leaf'?h*.97:width*2.36
 const target=oak?(detail==='roots'?new T.Vector3(0,1,0):detail==='branch'?new T.Vector3(-.4,4.28,0):detail==='leaf'?new T.Vector3(-1.36,7.15,3):stage==='stem'?new T.Vector3(0,4.45,0):center):detail?new T.Vector3(0,h*(detail==='trunk'?.27:.74),detail==='leaf'?sz.z*.25:0):center
 cam.position.copy(target).add(new T.Vector3(Math.sin(angle)*d,d*(detail==='roots'?.32:.103),Math.cos(angle)*d))
 cam.lookAt(target)
 if(r.domElement.width!==size)r.setSize(size,size)
 r.render(scene,cam)
 return r.domElement.toDataURL('image/webp',.93).split(',')[1]
}
window.nursery={draw,ids:botanicalIds,habits,backend:r.backend.constructor.name,stats:()=>Object.fromEntries(botanicalIds.map(id=>[id,habits.map(h=>plantLevels(id,66,false,false,h).map(info))]))}
window.benchContext={T,scene,cam,r,key,sky,VegLod,info,treeLevels,plantLevels,botanicalMaterial,treeMat,crownpine,crownpineMaterial,habits:{},mat:crownpineMaterial()}

