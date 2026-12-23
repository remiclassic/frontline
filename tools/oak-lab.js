import {sprayStudy} from '/src/world/OakSpray'
import {oakFinish} from '/src/world/OakFinish'
import {coverage} from './oak-coverage'
const {T,r,scene,cam,key,sky}=window.benchContext
const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
const mat=oakFinish()
await ready
scene.background=new T.Color(0x74655c)
key.position.set(-8,10,5);sky.intensity=1.3
const gl=r.domElement.getContext('webgl2'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
const tick=()=>new Promise(ok=>requestAnimationFrame(ok))
const samples={}
for(const mode of ['A','B','C','D','fitted','rectangle','core','master','shell']){
 mat.side=mode==='shell'?T.FrontSide:T.DoubleSide
 mat.needsUpdate=true
 const g=sprayStudy(mode)
 scene.clear();scene.add(key,sky,new T.Mesh(g,mat))
 r.setSize(640,640)
 const snaps=[]
 for(const [a,h] of [[0,.42],[1.57,0],[.4,1.36],[2.2,-.85]]){
  cam.position.set(Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)).multiplyScalar(4.94)
  cam.lookAt(0,0,0);r.render(scene,cam)
  snaps.push(r.domElement.toDataURL('image/webp',.95).split(',')[1])
 }
 const batch=new T.InstancedMesh(g,mat,100)
 for(let i=0;i<100;i++)batch.setMatrixAt(i,new T.Matrix4().makeRotationY(i*2.4).setPosition((i%10-4.5)*1.58,(Math.floor(i/10)-4.5)*1.35,0))
 scene.clear();scene.add(key,sky,batch)
 cam.position.set(0,14,27);cam.lookAt(0,0,0)
 r.setSize(800,450)
 const raw=await coverage([batch]),cut=await coverage([batch],true)
 const gpu=[]
 for(let run=0;run<2;run++){
 const queries=[]
 for(let i=-12;i<64;i++){
  const q=ext&&i>=0?gl.createQuery():null
  if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
  r.render(scene,cam)
  if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q)}
  await tick()
 }
 const times=queries.filter(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)).map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6).sort((a,b)=>a-b)
 gpu.push(ext&&!gl.getParameter(ext.GPU_DISJOINT_EXT)?times[Math.floor(times.length*.5)]:null)
 queries.forEach(q=>gl.deleteQuery(q))
 }
 samples[mode]={snaps,raw,cut,gpu,triangles:g.index.count/3}
 batch.dispose();g.dispose()
}
window.samples=samples
