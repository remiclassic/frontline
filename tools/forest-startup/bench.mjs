import {launch,enter} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
const reverse=process.argv.includes('--reverse')
const repeat=reverse||process.argv.includes('--touch-repeat')
for(const profile of repeat?['touch']:['desktop','gpu','touch']){
const b=await launch()
const touch=profile==='touch',gpu=profile==='gpu'
const dir='output/forest-startup/'
try{
 const page=await enter(b,'V3',(gpu?'webgpu':'webgl')+(touch?'&touch&quality=low':'&notouch&quality=high')+'&stone=mossLive',touch?844:1320,touch?390:888)
 await page.evaluate(async ({touch,reverse})=>{
  const {camp,gr,terrain}=__game
  const {site,study}=await import('/src/world/WestWood.ts')
  const {outcrop}=await import('/src/world/Outcrop.ts')
  const meshes=[]
  gr.scene.traverse(m=>{if(m.userData.veg==='study/scree')meshes.push(m)})
  if(meshes.length!==(touch?1:2))throw Error('Missing boulder LODs')
  const pairs=meshes.map(m=>{
   const id=m.userData.veg.split('/')[1]
   return [m.geometry,outcrop(id,'mossOpt',m.userData.vegLevel>0||touch&&id==='scree')]
  })
  for(const [live,fast] of pairs){
   const buffers=g=>[g.index,...Object.values(g.attributes)].map(a=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))
   const expected=buffers(live)
   if(!buffers(fast).every((a,i)=>a.length===expected[i].length&&a.every((x,j)=>x===expected[i][j])))throw Error('Mesh mismatch')
  }
  const select=v=>meshes.forEach((m,i)=>m.geometry=pairs[i][v])
  window.bench=async()=>{
   const r=gr.renderer,gl=r.backend.gl,px=new Uint8Array(4)
   if((gr.backend==='WebGPU')!==!!r.backend.isWebGPUBackend)throw Error('Backend mismatch')
   const buffers=[0,1].map(v=>pairs.reduce((s,p)=>s+p[v].index.array.byteLength+Object.values(p[v].attributes).reduce((a,b)=>a+b.array.byteLength,0),0))
   camp.alpine.set(19.55,'clear')
   pose(-80,-9,1.51,.095,1.83,68)
   await settle()
   const rows=[[],[]]
   const orders=[[0,1],[1,0]]
   if(reverse)orders.reverse()
   for(let i=-72;i<288;i++){
    const step=i<0?0:i%48
    pose(-80-step*.042,-9-step*.003,1.51,.095,1.83,68)
    for(const v of orders[(i+72+Math.floor((i+72)/48))%2]){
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
    return {mean:avg(0),median:(times[143]+times[144])/2,p95:times[273],calls:avg(1),triangles:avg(2)}
   })
   return {backend:gr.backend,buffers,metrics,rows}
  }
  window.compare=async(view,version)=>{
   select(version)
   if(view==='clearing'){
    camp.alpine.set(19.23,'clear')
    pose(-79.29,-9.11,1.54,.14,1.76,65)
   }else{
    const id='scree'
    const [,d,r,,k]=study.find(v=>v[0]===id)
    const [x,z]=site(d,r)
    camp.alpine.set(view.endsWith('dusk')?19.23:16.2,'clear')
    const [distance,elevation,h,yaw]=view.startsWith('detail')?[1.12,.77,.102,1.29]:view==='side'?[1.3,.78,.107,2.01]:[1.82,1.15,.09,1.29]
    const X=x+Math.sin(yaw)*distance*k,Z=z+Math.cos(yaw)*distance*k
    pose(X,Z,yaw,(h-elevation)/distance,terrain.heightAt(x,z)-terrain.heightAt(X,Z)+elevation*k,33)
   }
   await settle();frame()
   return [gr.camera.matrixWorld.toArray(),meshes.map(m=>[m.count,m.geometry.index.count/3]),gr.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]]
  }
 },{touch,reverse})
 console.log(profile)
 if(profile==='desktop')for(const view of ['detail','scree','detail-dusk','side','clearing']){
  let camera
  for(const v of [0,1]){
   const [matrix,stats,data]=await page.evaluate(([a,b])=>compare(a,b),[view,v])
   if(v&&camera!==JSON.stringify(matrix))throw Error('Camera moved')
   camera=JSON.stringify(matrix)
   if(data.length<20000)throw Error("Empty capture")
   console.log(view,v,stats)
   writeFileSync(dir+view+'-'+['live','fast'][v]+'.jpg',Buffer.from(data,'base64'))
  }
 }
 const result=await page.evaluate(()=>bench())
 writeFileSync(dir+profile+(reverse?'-reverse':repeat?'-repeat':'')+'.json',JSON.stringify(result))
 console.log(result.backend,result.buffers,result.metrics)
}finally{await b.close()}
}
