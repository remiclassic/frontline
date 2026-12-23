// Controlled WebGL2 trials. Keep the V2/V3 light, camera, positions and warm-up.
import {coverage} from './oak-coverage'
const {T,scene,cam,r,key,sky,VegLod,info,treeMat,botanicalMaterial,plantLevels,treeLevels}=window.benchContext
const {geo,material}=window.oakStudy
const gl=r.domElement.getContext('webgl2'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
const tick=()=>new Promise(ok=>requestAnimationFrame(ok))
const quantile=values=>{
 values.sort((a,b)=>a-b)
 return [.5,.95,.99].map(p=>values[Math.floor(values.length*p)]??null)
}
const trial=window.mode==='trial',stand=window.mode==='stand'
const versions=window.mode==='probe'?['7']:window.five?(trial?['7','allModules','singleSide','solid','nearCaster','compact','flat','smallMap']:stand?['6','7']:['old','C','5C','6','7']):trial?['B','allFaces','allShoots','rectangle','noLeaves','twoSided','crossed','solid','nearCaster','compact']:stand?['A','B','C']:['old','v2','v3','A','B','C']
const rows=[],pictures={}
r.setSize(800,450)
cam.aspect=800/450;cam.fov=55;cam.updateProjectionMatrix()
cam.position.set(0,6,0);cam.lookAt(0,4,-42);cam.updateMatrixWorld()
key.castShadow=true;key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:100})
key.shadow.camera.updateProjectionMatrix()
key.position.set(-12,30,-2);key.target.position.set(0,0,-18)
r.info.autoReset=false;r.shadowMap.enabled=true
for(const mix of window.mode==='probe'?[true]:trial?[false]:stand?[true]:[false,true]){
 const ids=mix?['oak','broad','birch','maple','pine','fir','wisteria','cedar']:['oak']
 for(const [pass,test] of (stand?versions:[...versions,...versions.slice().reverse()]).entries()){
  const veg=new VegLod(),meshes=[],levels=[],owned=[]
  const start=performance.now(),option=trial?window.five?'7':'B':test
  scene.clear();scene.add(key,sky,key.target)
  ids.forEach((id,k)=>{
   const n=Math.ceil((1000-k)/ids.length)
   const geos=option==='old'?treeLevels(id,false,66):id==='oak'?
    [0,1,2,3,4].map(i=>geo(option,test==='flat'&&i===2?3:test==='compact'?Math.max(i,1):i,'mature',false,{[test]:true})):plantLevels(id,66,false,false,'mature',false,false)
   const brush=i=>{
    const m=option==='old'?treeMat:id==='oak'?material(option,i,test==='compact'||test==='smallMap'):botanicalMaterial(id,i,false,false)
    if(test==='singleSide'||test==='twoSided'||test==='solid'||test==='crossed'&&i>=2){
     const copy=m.clone()
     if(test==='solid')copy.maskNode=null
     else copy.side=test==='singleSide'?T.FrontSide:T.DoubleSide
     owned.push(copy);return copy
    }
    return m
   }
   const mats=new Float32Array(n*16),m=new T.Matrix4()
   for(let j=0;j<n;j++){
    const i=j*ids.length+k,d=Math.floor(Math.sqrt(i)),column=i-d*d-d
    m.makeRotationY(i*1.4).setPosition(column*5.3,0,-11-d*5.6).toArray(mats,j*16)
   }
   const batch=veg.add({geos,shadow:[true,true,false,false,false],grass:false,stagger:true},mats,new Float32Array(n*3).fill(1),brush(0),true)
   batch.forEach((m,i)=>m.material=brush(i))
   levels.push(...geos);meshes.push(...batch)
  })
  scene.add(...meshes);veg.update(.1,cam.position,true)
  const load=performance.now()-start
  if(stand){
   const floor=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshStandardMaterial({color:0x729049}))
   floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
   scene.background=new T.Color(0xa7d6f4);scene.fog=new T.FogExp2(0xacc9d2,.008)
   r.setSize(1600,900)
   for(const [pose,x,y,z,aim] of [['trail',2.4,1.68,0,4.65],['stand',12,26,14,1]]){
    cam.position.set(x,y,z);cam.lookAt(0,aim,-47);cam.updateMatrixWorld()
    veg.update(.2,cam.position,true)
    r.render(scene,cam)
    pictures[test+'-'+pose]=r.domElement.toDataURL('image/webp',.95).split(',')[1]
   }
   scene.fog=null
  }else{
   const raw=await coverage(meshes),cut=await coverage(meshes,true)
   const tiers=test==='nearCaster'||test==='compact'?1:2
   // Measure overlap from the light separately. Camera draws use the
   // original materials and actual renderer shadow maps.
   key.updateMatrixWorld();key.target.updateMatrixWorld();key.shadow.updateMatrices(key)
   const observer=window.benchContext.cam
   window.benchContext.cam=key.shadow.camera
   const casters=meshes.filter((m,i)=>i%5<tiers)
   const hidden=meshes.filter(m=>!casters.includes(m))
   hidden.forEach(m=>scene.remove(m))
   const light=await coverage(casters,true)
   scene.add(...hidden);window.benchContext.cam=observer
   for(const shadows of trial?[true]:[false,true]){
    meshes.forEach((m,i)=>m.castShadow=shadows&&i%5<tiers)
    const queries=[],cpu=[],frame=[]
    let last=await tick()
    for(let i=-15;i<80;i++){
     const q=i>=0&&ext?gl.createQuery():null
     if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
     const t=performance.now()
     veg.update(.016,cam.position);r.info.reset();r.render(scene,cam)
     if(i>=0)cpu.push(performance.now()-t)
     if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q)}
     const next=await tick()
     if(i>=0)frame.push(next-last)
     last=next
    }
    const gpu=queries.filter(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)).map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
    queries.forEach(q=>gl.deleteQuery(q))
    rows.push({mix,test,pass,shadows,load,groups:meshes.map(m=>m.count),raw,cut,light,
     calls:r.info.render.drawCalls,triangles:r.info.render.triangles,bytes:levels.reduce((s,g)=>s+info(g)[1],0),
     cpu:quantile(cpu),frame:quantile(frame),gpu:quantile(ext&&gl.getParameter(ext.GPU_DISJOINT_EXT)?[]:gpu)})
   }
  }
  owned.forEach(m=>m.dispose());levels.forEach(g=>g.dispose());meshes.forEach(m=>m.dispose())
 }
}
window.results={adapter:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),rows,pictures}

