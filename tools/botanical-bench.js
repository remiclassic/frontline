
// Fixed camera with paired instance transforms. Frame time includes browser pacing.
const {T,scene,cam,r,key,sky,treeLevels,VegLod,info,treeMat,crownpineMaterial,botanicalMaterial,plantLevels}=window.benchContext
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
 const brushes=new Map()
 function brush(material){
  if(brushes.has(material))return brushes.get(material)
  const ink=new T.MeshBasicNodeMaterial({color:new T.Color().setRGB(1/255,0,0),transparent:true,
    side:material.side,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false})
  ink.forceSinglePass=true
  if(masked)ink.maskNode=material.maskNode
  brushes.set(material,ink)
  return ink
 }
 const saved=meshes.map(m=>m.material),bg=scene.background
 scene.background=new T.Color(0)
 meshes.forEach(m=>{m.material=brush(m.material);m.castShadow=false})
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
 target.dispose();brushes.forEach(m=>m.dispose())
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
const mix=['oak','broad','birch','maple','pine','fir','wisteria','cedar']
const oakStudy=new URLSearchParams(location.search).has('botanicalV2')
const pure=new URLSearchParams(location.search).has('oakOnly')
const master=new URLSearchParams(location.search).has('botanicalV3')
const trial=location.search.includes('ablate')
const modes=['candidate','proxy','prepass','compact']
const passes=trial?[...modes,...modes.slice().reverse()]:master?['legacy','v1','v2','candidate','candidate','v2','v1','legacy']:oakStudy?['legacy','v1','candidate','candidate','v1','legacy']:['crownpine','legacy','candidate','candidate','legacy','crownpine']
for(const count of pure?[1000]:[100,500,1000])for(const [pass,species] of passes.entries()){
 const start=now()
 const veg=new VegLod()
 scene.clear()
 scene.add(key,sky,key.target)
 const levels=[],meshes=[]
 const ids=species==='crownpine'?['crownpine']:pure?['oak']:mix
 ids.forEach((id,k)=>{
   const n=Math.ceil((count-k)/ids.length)
   const version=(trial||species==='candidate')&&master?'v3':species==='v2'||species==='candidate'&&oakStudy
   const geos=species==='legacy'||species==='crownpine'?treeLevels(id,false,66):plantLevels(id,66,false,species==='compact','mature',false,version)

   const material=i=>species==='legacy'?treeMat:species==='crownpine'?crownpineMaterial(i,true):botanicalMaterial(id,i,species==='compact',version)
   const mats=new Float32Array(n*16),m=new T.Matrix4()
   for(let j=0;j<n;j++){
     const i=j*ids.length+k,depth=Math.floor(Math.sqrt(i)),column=i-depth*depth-depth
     m.makeRotationY(i*1.4).setPosition(column*5.3,0,-11-depth*5.6).toArray(mats,j*16)
   }
   const batch=veg.add({geos,shadow:[true,true,false,false,false],grass:false,stagger:true},mats,new Float32Array(n*3).fill(1),material(0),true)
   batch.forEach((mesh,i)=>{
    mesh.material=material(i)

   })
   levels.push(...geos);meshes.push(...batch)
 })
 scene.add(...meshes)
 veg.update(.1,cam.position,true)
 const load=now()-start
 const groups=meshes.map(m=>m.count)
 const layers=await coverage(meshes)
 const cut=await coverage(meshes,true)
 const depth=[]
 if(species==='prepass')for(const mesh of meshes){
  const m=new T.MeshBasicNodeMaterial({side:mesh.material.side,colorWrite:false})
  m.positionNode=mesh.material.positionNode
  m.maskNode=mesh.material.maskNode
  const clone=mesh.clone()
  clone.material=m;clone.renderOrder=-10;clone.castShadow=false
  depth.push(clone);scene.add(clone)
 }
 for(const shadows of trial?[true]:[false,true]){
  meshes.forEach((m,i)=>m.castShadow=shadows&&i%5<(species==='proxy'||species==='compact'?1:2))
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
 depth.forEach(m=>{m.material.dispose();m.dispose()})
 meshes.forEach(m=>m.dispose());levels.forEach(g=>g.dispose())
}
window.results={backend:r.backend.constructor.name,adapter:gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),rows}
