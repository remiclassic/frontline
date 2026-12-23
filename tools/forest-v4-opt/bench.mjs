import {launch,enter} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
for(const profile of ['desktop','gpu','touch']){
const b=await launch()
const touch=profile==='touch',gpu=profile==='gpu'
const dir='output/forest-v4-opt/'
try{
 const page=await enter(b,'V3',(gpu?'webgpu':'webgl')+(touch?'&touch&quality=low':'&notouch&quality=high')+'&stone=C',touch?844:1320,touch?390:888)
 await page.evaluate(async()=>{
  const {camp,gr,terrain}=__game
  const {site,study}=await import('/src/world/WestWood.ts')
  const {outcrop}=await import('/src/world/Outcrop.ts')
  const [,d,r,,k]=study.find(v=>v[0]==='tor')
  const [x,z]=site(d,r)
  const meshes=[]
  gr.scene.traverse(m=>{if(m.userData.veg?.startsWith('study/tor'))meshes.push(m)})
  if(meshes.length!==2)throw Error('Missing boulder LODs')
  const pairs=meshes.map(m=>[m.geometry,outcrop('tor','V4',m.userData.vegLevel>0),outcrop('tor','V4opt',m.userData.vegLevel>0)])
  const select=v=>meshes.forEach((m,i)=>m.geometry=pairs[i][v])
  window.bench=async()=>{
   const r=gr.renderer,gl=r.backend.gl,px=new Uint8Array(4)
   const buffers=pairs[0].map(g=>g.index.array.byteLength+Object.values(g.attributes).reduce((a,b)=>a+b.array.byteLength,0))
   camp.alpine.set(19.55,'clear')
   pose(-80,-9,1.51,.095,1.83,68)
   await settle()
   const rows=[[],[],[]]
   const orders=[[0,1,2],[2,1,0],[1,2,0],[0,2,1],[2,0,1],[1,0,2]]
   for(let i=-12;i<96;i++){
    const step=i<0?0:i%48
    pose(-80-step*.042,-9-step*.003,1.51,.095,1.83,68)
    for(const v of orders[(i+12)%6]){
     select(v)
     const t=performance.now()
     frame()
     if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
     else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
     if(i>=0)rows[v].push([performance.now()-t,gr.frameCalls,gr.frameTris])
    }
   }
   const metrics=rows.map(frames=>{
    const avg=k=>frames.reduce((sum,f)=>sum+f[k],0)/frames.length
    const times=frames.map(f=>f[0]).sort((a,b)=>a-b)
    return {mean:avg(0),median:(times[47]+times[48])/2,p95:times[91],calls:avg(1),triangles:avg(2)}
   })
   return {backend:gr.backend,buffers,metrics,rows}
  }
  window.compare=async(view,version)=>{
   select(version)
   if(view==='clearing'){
    camp.alpine.set(19.23,'clear')
    pose(-79.29,-9.11,1.54,.14,1.76,65)
   }else{
    camp.alpine.set(view==='detail'?16.2:19.23,'clear')
    const X=x+Math.sin(1.09)*3.7*k,Z=z+Math.cos(1.09)*3.7*k
    pose(X,Z,1.09,(.5-1.09)/3.7,terrain.heightAt(x,z)-terrain.heightAt(X,Z)+1.09*k,33)
   }
   await settle();frame()
   return [gr.camera.matrixWorld.toArray(),meshes.map(m=>[m.count,m.geometry.index.count/3]),gr.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]]
  }
 })
 console.log(profile)
 if(profile==='desktop')for(const view of ['detail','dusk','clearing']){
  let camera
  for(const v of [0,1,2]){
   const [matrix,stats,data]=await page.evaluate(([a,b])=>compare(a,b),[view,v])
   if(v&&camera!==JSON.stringify(matrix))throw Error('Camera moved')
   camera=JSON.stringify(matrix)
   if(data.length<20000)throw Error("Empty capture")
   console.log(view,v,stats)
   writeFileSync(dir+view+'-'+['V3','V4','opt'][v]+'.jpg',Buffer.from(data,'base64'))
  }
 }
 const result=await page.evaluate(()=>bench())
 writeFileSync(dir+profile+'.json',JSON.stringify(result))
 console.log(result.backend,result.buffers,result.metrics)
}finally{await b.close()}
}
