import {crownpineMaterial} from '/src/world/CrownpineMaterial'
// Fixed camera with paired instance transforms. Frame time includes browser pacing.
const {T,scene,cam,r,key,sky,treeLevels,VegLod,info}=window.benchContext
const gl=r.domElement.getContext('webgl2')
const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2')
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const now=()=>performance.now()
const stats=a=>{
 a.sort((x,y)=>x-y)
 return [0.5,.95,.99].map(q=>a[Math.floor(a.length*q)]??null)
}
const rows=[]
// Add one UNORM step per front-facing fragment without depth rejection.
// Saturation at 255 makes this a lower bound in exceptionally deep pixels.
async function coverage(meshes,masked=false){
 const target=new T.RenderTarget(800,450)
 const ink=new T.MeshBasicNodeMaterial({color:new T.Color().setRGB(1/255,0,0),transparent:true,
    blending:T.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false})
 if(masked)ink.maskNode=meshes[0].material.maskNode
 const saved=meshes.map(m=>m.material),bg=scene.background
 scene.background=new T.Color(0)
 meshes.forEach(m=>{m.material=ink;m.castShadow=false})
 r.setRenderTarget(target)
 r.render(scene,cam)
 r.setRenderTarget(null)
 const pixels=await r.readRenderTargetPixelsAsync(target,0,0,800,450)
 let covered=0,fragments=0,peak=0
 for(let i=0;i<pixels.length;i+=4){
   const value=pixels[i]
   if(value)covered++
   fragments+=value
   peak=Math.max(peak,value)
 }
 meshes.forEach((m,i)=>m.material=saved[i])
 scene.background=bg
 target.dispose();ink.dispose()
 return {covered,fragments,peak,overdraw:fragments/covered}
}
r.setSize(800,450)
cam.aspect=800/450;cam.fov=55;cam.updateProjectionMatrix()
cam.position.set(0,6,0)
cam.lookAt(0,4,-42)
cam.updateMatrixWorld()
key.castShadow=true
key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:100})
key.shadow.camera.updateProjectionMatrix()
key.position.set(-12,30,-2)
key.target.position.set(0,0,-18)
r.info.autoReset=false
r.shadowMap.enabled=true
const probe=new URLSearchParams(location.search).has('probe')
for(const count of (probe?[1,25,1000]:[1,25,100,500,1000]))for(const [pass,species] of (probe?['v4']:['v3','v4','v4','v3']).entries()){
 const start=now()
 const veg=new VegLod()
 scene.clear()
 scene.add(key,sky,key.target)
 const levels=treeLevels(species,false,66)
 const mats=new Float32Array(count*16)
 const m=new T.Matrix4()
 for(let i=0;i<count;i++){
  const depth=Math.floor(Math.sqrt(i)),column=i-depth*depth-depth
  m.makeRotationY(i*1.4).setPosition(column*5.3,0,-11-depth*5.6).toArray(mats,i*16)
 }
 const meshes=veg.add({geos:levels,shadow:[true,true,false,false,false],grass:false,stagger:true},mats,new Float32Array(count*3).fill(1),crownpineMaterial(0,species==='v4'),true)
 meshes.forEach((mesh,i)=>mesh.material=crownpineMaterial(i,species==='v4'))
 scene.add(...meshes)
 veg.update(.1,cam.position,true)
 const load=now()-start
 const groups=meshes.map(m=>m.count)
 const layers=await coverage(meshes)
 const cut=await coverage(meshes,true)
 if(probe)rows.push({count,raw:layers.overdraw,masked:cut.overdraw,covered:cut.covered})
 for(const shadows of (probe?[]:[false,true])){
  meshes.forEach((m,i)=>m.castShadow=shadows&&i<2)
  const frame=[],cpu=[],queries=[]
  let last=await tick()
  for(let i=-15;i<80;i++){
   const q=i>=0&&ext?gl.createQuery():null
   if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
   const t=now()
   veg.update(.016,cam.position)
   r.info.reset()
   r.render(scene,cam)
   if(i>=0)cpu.push(now()-t)
   if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q)}
   const next=await tick()
   if(i>=0)frame.push(next-last)
   last=next
  }
  const gpu=queries.filter(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)).map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
  queries.forEach(q=>gl.deleteQuery(q))
  rows.push({pass,count,species,shadows,groups,...layers,cut,calls:r.info.render.drawCalls,triangles:r.info.render.triangles,
    cpu:stats(cpu),frame:stats(frame),gpu:stats(ext&&gl.getParameter(ext.GPU_DISJOINT_EXT)?[]:gpu),load,bytes:levels.reduce((s,g)=>s+info(g)[1],0)})
 }
 meshes.forEach(m=>m.dispose());levels.forEach(g=>g.dispose())
}
window.results={backend:r.backend.constructor.name,adapter:gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),rows}
