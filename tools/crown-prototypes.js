import {featherBranch,PaintedMesh} from '/src/world/crownV2/Crownpine'
import {crownpineMaterial} from '/src/world/crownV2/CrownpineMaterial'
import {sprayBranch} from '/src/world/Sprays'
import {sprayMaterial} from '/src/world/SprayMaterial'
import {LOOK} from '/src/render/Look'
const {T,scene,cam,r,key,sky,info}=window.benchContext
const mobile=navigator.maxTouchPoints>0
const mats={v2:crownpineMaterial(),A:crownpineMaterial(),B:sprayMaterial(),C:sprayMaterial()}
const geos={}
for(const id of Object.keys(mats)){
 const g=new PaintedMesh()
 const opt={length:3.6,width:1.42,droop:id==='v2'?1.97:.91,seed:104,wind:0}
 if(id==='v2')featherBranch(g,[0,0,0],0,0,opt)
 else sprayBranch(g,[0,0,0],0,0,opt,id)
 geos[id]=g.build()
}
key.position.set(-4,8,4);LOOK.sunDir.value.copy(key.position).normalize()
LOOK.sunVis.value=1
scene.background=new T.Color(0xaeb9bc)
window.branchView=(id,view)=>{
 scene.clear();scene.add(key,sky,new T.Mesh(geos[id],mats[id]))
 r.setSize(800,500);cam.aspect=1.6;cam.updateProjectionMatrix()
 cam.position.set(...({top:[2,6.9,1.8],low:[2,1.5,6],end:[7.1,1.7,2.4]})[view])
 cam.lookAt(1.8,id==='v2'?-.83:-.41,0)
 r.render(scene,cam)
}
r.info.autoReset=false
r.shadowMap.enabled=true;key.castShadow=true
Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11})
key.shadow.camera.updateProjectionMatrix()
const tick=()=>new Promise(requestAnimationFrame)
const stats=a=>a.length?a.sort((a,b)=>a-b)[a.length>>1]:null
window.results={backend:r.backend.constructor.name,rows:[]}
window.timeBranch=async id=>{
 scene.clear()
 const m=new T.InstancedMesh(geos[id],mats[id],64)
 for(let i=0;i<64;i++)m.setMatrixAt(i,new T.Matrix4().makeRotationY(i*2.4).setPosition(i%8-4,(i%3)*.18,Math.floor(i/8)-4))
 m.receiveShadow=true
 scene.add(key,sky,m)
 r.setSize(mobile?390:800,mobile?260:500)
 cam.aspect=mobile?1.5:1.6;cam.updateProjectionMatrix()
 cam.position.set(0,14,9);cam.lookAt(0,0,0)
 const target=new T.RenderTarget(800,500)
 const bg=scene.background;scene.background=new T.Color(0)
 const proxy=new T.MeshBasicMaterial({color:new T.Color().setRGB(1/255,0,0),blending:T.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false})
 m.material=proxy;r.setRenderTarget(target);r.render(scene,cam);r.setRenderTarget(null)
 const data=await r.readRenderTargetPixelsAsync(target,0,0,800,500)
 let area=0,sum=0
 for(let i=0;i<data.length;i+=4){if(data[i])area++;sum+=data[i]}
 target.dispose();proxy.dispose()
 scene.background=bg;m.material=mats[id]
 for(const shadows of [false,true]){
  m.castShadow=shadows
  const gpu=[],frame=[]
  let last=await tick()
  for(let i=-8;i<32;i++){
   r.info.reset();r.render(scene,cam)
   const duration=await r.resolveTimestampsAsync('render')
   const t=await tick()
   if(i>=0){frame.push(t-last);if(duration>0)gpu.push(duration)}
   last=t
  }
  window.results.rows.push({id,shadows,triangles:info(geos[id])[0],submitted:r.info.render.triangles,rawLayers:sum/area,fragments:sum,gpu:stats(gpu),frame:stats(frame)})
 }
 m.dispose()
}
await new Promise(resolve=>setTimeout(resolve,400))
