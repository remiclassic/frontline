import {launch,enter} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
for(let session=0;session<3;session++){
 const browser=await launch()
 try{
  const page=await enter(browser,'V3','webgpu&notouch&quality=high&stone=C',1320,888)
  page.on('console',msg=>{if(msg.text().startsWith('bench:'))console.log(msg.text())})
  const result=await page.evaluate(async seed=>{
   const {camp,gr}=__game
   const backend=gr.renderer.backend
   if(!backend.isWebGPUBackend)throw Error('WebGPU required')
   const {device}=backend
   const info=device.adapterInfo||backend.adapter?.info||{}
   const adapter=[info.vendor,info.architecture,info.description]
   const {outcrop}=await import('/src/world/Outcrop.ts')
   const meshes=[]
   gr.scene.traverse(m=>{if(m.userData.veg==='study/tor')meshes.push(m)})
   if(meshes.length!==2)throw Error('Missing study')
   const sets=meshes.map(m=>[m.geometry,...['V4','V4opt'].map(v=>outcrop('tor',v,m.userData.vegLevel>0))])
   const select=v=>meshes.forEach((m,i)=>m.geometry=sets[i][v])
   const aim=i=>pose(-80-i*.042,-9-i*.003,1.51,.095,1.83,68)
   const orders=[[0,1,2],[2,1,0],[1,2,0],[0,2,1],[2,0,1],[1,0,2]]
   const rows=[]
   async function draw(mode,pass,i,slot,v){
    const t=performance.now()
    frame()
    const submit=performance.now()-t
    await device.queue.onSubmittedWorkDone()
    const total=performance.now()-t
    if(mode)rows.push([mode,pass,i,slot,v,total,submit,gr.frameCalls,gr.frameTris])
   }
   camp.alpine.set(19.55,'clear')
   aim(0)
   await settle()
   for(let i=0;i<30;i++)for(const v of orders[i%6]){select(v);await draw()}
   console.log('bench: ready '+seed+' '+adapter.join(' '))
   for(let pass=0;pass<6;pass++){
    for(const mode of (pass+seed)%2?['steady','paired']:['paired','steady']){
     if(mode==='paired'){
      for(let i=0;i<48;i++){
       aim(i)
       for(const [slot,v] of orders[(i+pass+seed)%6].entries()){
        select(v)
        await draw(mode,pass,i,slot,v)
       }
      }
     }else{
      for(const [slot,v] of orders[(pass+seed)%6].entries()){
       select(v)
       aim(0)
       for(let j=0;j<6;j++)await draw()
       for(let i=0;i<48;i++){
        aim(i)
        await draw(mode,pass,i,slot,v)
       }
      }
     }
    }
    console.log('bench: pass '+pass)
   }
   return {adapter,backend:gr.backend,rows}
  },session)
  result.browser=browser.version()
  writeFileSync('output/forest-v4-opt/repeat-'+session+'.json',JSON.stringify(result))
  console.log('saved',session,result.rows.length)
 }finally{await browser.close()}
}
