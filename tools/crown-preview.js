import * as T from 'three/webgpu'
import {crownpine as before,oldBranch} from './crown-v1/Crownpine'
import {crownpineMaterial as originalMaterial} from './crown-v1/CrownpineMaterial'
import {crownpine,featherBranch,PaintedMesh,habits} from '/src/world/Crownpine'
import {crownpine as previous} from '/src/world/crownV2/Crownpine'
import {crownpineMaterial as prevMaterial} from '/src/world/crownV2/CrownpineMaterial'
import {useCrownV4,growth} from '/src/world/CrownGrowth'
import {treeLevels as levels} from '/src/world/TreeLevels'
import {crownBed} from '/src/warcamp/CrownBed'
import {crownpineMaterial} from '/src/world/CrownpineMaterial'
import {treeMat,LOOK} from '/src/render/Look'
import {VegLod} from '/src/render/VegLod'
const query=new URLSearchParams(location.search)
const r=new T.WebGPURenderer({trackTimestamp:query.has('proto'),antialias:true,forceWebGL:!query.has('gpu'),preserveDrawingBuffer:true})
await r.init()
document.body.append(r.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,2/3,.05,500)
const key=new T.DirectionalLight(0xffe199,2.7), sky=new T.HemisphereLight(0xe4f6ff,0xba8787,1.47)
key.position.set(-6,9,5)
const treeLevels=(type,season,seed)=>type==='v3'||type==='v4'?[0,1,2,3,4].map(i=>crownpine(i,{seed,v4:type==='v4'})):type==='v1'||type==='v2'?[0,1,2,3,4].map(i=>(type==='v1'?before:previous)(i,{seed})):levels(type,season,seed)
// The first mask readback must use the actual atlas, including for V3.
const ready=new Promise(resolve=>{T.DefaultLoadingManager.onLoad=resolve})
const original=originalMaterial(),v2=prevMaterial()
const mat=crownpineMaterial(),old=treeLevels('v1',false,66),pine=treeLevels('crownpine',false,66)
crownpineMaterial(0,false)
await ready
const garden=crownBed(navigator.maxTouchPoints>0)
garden.scale.set(1/.785,1/.85565,1/.785)
garden.position.y=-.18
const clay=new T.MeshStandardNodeMaterial({color:0xaaaaaa,roughness:1})
const black=new T.MeshBasicNodeMaterial({color:0})
const info=g=>[g.index?g.index.count/3:g.attributes.position.count/3,Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength||0)]
window.draw=async({legacy=false,level=0,angle=0,mode='paint',light='day',detail='',seed=66,width=600,habit,version,branch=false})=>{
 scene.clear()
 r.setSize(width,width*1.5);cam.aspect=2/3;cam.updateProjectionMatrix()
 scene.background=new T.Color(mode==='black'?0xffffff:light==='night'?0x263052:0x8399a7)
 const [sun,ambient,color,fill]=({day:[2.6,1.48,0xffe7ab,0xe4f3ff],night:[1.08,.76,0x97bcff,0x819cfd],sunset:[3.1,1.02,0xff984a,0xadadff],overcast:[.55,2,0xdaf0ff,0xdde8ff]})[light]
 key.intensity=sun;sky.intensity=ambient;key.color.setHex(color);sky.color.setHex(fill)
 LOOK.night.value=Number(light==='night')
 LOOK.sunDir.value.copy(key.position).normalize();LOOK.sunVis.value=light==='day'?1:.38
 let model=(seed===66?(legacy?old:pine):treeLevels('crownpine',false,seed))[level]
 if(version)model=treeLevels(version,false,seed)[level]
 if(habit)model=crownpine(level,{habit,seed})
 if(branch){
   const g=new PaintedMesh()
   featherBranch(g,[0,0,0],0,0,{length:3.6,width:1.42,droop:.91,v4:version?version==='v4':useCrownV4,seed:104,wind:0})
   model=legacy?oldBranch():g.build()
 }
 clay.maskNode=black.maskNode=legacy?null:mat.maskNode
 clay.needsUpdate=black.needsUpdate=true
 const tree=new T.Mesh(model,mode==='black'?black:mode==='clay'?clay:legacy||version==='v1'?original:version==='v2'?v2:crownpineMaterial(level,version?version==='v4':useCrownV4))
 scene.add(tree,key,sky)
 if(!branch&&!habit&&mode==='paint'&&level<=1)scene.add(garden)
 const [height,dist]=detail==='bark'?[1.37,4.6]:detail==='leaf'?[5,6.5]:[5.48,mode==='solo'?24.3:21.8]
 cam.position.set(dist*Math.sin(angle),height+(detail?1.3:1.7),dist*Math.cos(angle))
 cam.lookAt(0,height,0)
 if(!branch&&!habit&&!detail&&useCrownV4){cam.position.z*=1.11;cam.position.x*=1.11;cam.lookAt(0,height,0)}
 if(habit){const h=model.boundingBox.max.y;const box=model.boundingBox,x=(box.min.x+box.max.x)*.5;cam.position.set(x,h*.56,Math.max(2.05*h,(box.max.x-box.min.x)*3));cam.lookAt(x,h*.5,0)}
 if(branch){r.setSize(820,560);cam.aspect=820/560;cam.updateProjectionMatrix();cam.position.set(3.6,6,2.1);cam.lookAt(1.75,-.79,0)}
 r.render(scene,cam)
 return {backend:r.backend.constructor.name,levels:(legacy?old:pine).map(info)}
}
window.benchContext={T,scene,cam,r,key,sky,treeLevels,treeMat:original,v2,mat,VegLod,info,crownpine,habits:useCrownV4?growth:habits,crownpineMaterial}
