import {writeFileSync} from 'node:fs'
const views={
 forest:[-96,-12.2,1.165,15.2,1.68,.225,13.05,78],
 birch:[-70.4,-98.7,.26,5,1.67,.1,13.4,56],
 lilac:[12.74,15.47,-1.54,8,1.8,.16,13.4,55],
 maple:[-92.3,-16.7,1.44,4.2,1.36,.035,13.4,48],
 oak:[-96.2,-26.5,1.64,4.6,1.45,.06,13.4,52],
 pine:[-83,-35.7,.98,4.1,1.38,.07,13.4,52],
 grove:[-92.3,-16.7,1.45,12,1.65,.14,13.4,62],
 sunset:[-92.3,-16.7,1.45,12,1.65,.14,17.65,62],
 night:[-92.3,-16.7,1.45,12,1.65,.14,23,62],
 pink:[-24,26,1.52,5,1.58,.1,13.4,57],
 far:[-96,-16,1.23,39,4.1,.045,13.4,32],
 broad:[-95.1,.1,1.34,4,1.45,.04,13.4,49],
}
export async function capture(page,dest,mode,profile){
 await page.evaluate(async()=>{await window.aim([-96,-12.2,1.165,15.2,1.68,.225,13.05,78]);window.snap()})
 const report=await page.evaluate(async()=> (await import('/tools/bark-v2/wood.js')).setup())
 console.log(report)
 const save=()=>writeFileSync(dest+'report.json',JSON.stringify(report,null,2))
 report.frames={}
 save()
 const selected=process.env.REPEAT?[]:process.env.VIEWS?.split(',')??(profile!=='gl'?['forest','grove','oak','far']:mode==='seven'?['oak','forest','far']:mode==='live'?['forest','oak','grove','pink','far','lilac']:Object.keys(views))
 for(const id of selected){
  const v=views[id]
  const frames=report.frames[id]={v}
  await page.evaluate(async v=>{
   window.choose('original')
   await window.aim(v)
   window.snap()
   await new Promise(done=>setTimeout(done,180))
   window.snap()
  },v)
  for(const look of ['original','v1','v2','moss']){
   const {data,stats}=await page.evaluate(look=>{
    window.choose(look)
    let data=window.snap();if(window.counters().calls<5)data=window.snap()
    return {data,stats:window.counters()}
   },look)
   frames[look]=stats
   writeFileSync(dest+id+'-'+look+'.jpg',Buffer.from(data,'base64'))
  }
  console.log(id,frames.original.calls,frames.moss.calls)
  save()
 }
 if(process.env.VIEWS)return
 await page.evaluate(v=>window.aim(v),views.grove)
 report.bench=await page.evaluate(async repeat=>{
  const {gr}=window.__game,times={}
  for(let round=0;round<(repeat?12:4);round++)for(const look of [['original','v1','v2','moss'],['v1','moss','original','v2'],['v2','original','moss','v1'],['moss','v2','v1','original']][round%4]){
   choose(look)
   const flush=()=>new Promise(done=>gr.renderer.domElement.toBlob(done,'image/jpeg',.5))
   gr.render();await flush()
   for(let j=0;j<2;j++){
    const t=performance.now()
    const n=repeat?12:5;for(let i=0;i<n;i++)gr.render()
    await flush()
    ;(times[look]??=[]).push((performance.now()-t)/n)
   }
  }
  return times
 },Boolean(process.env.REPEAT))
 save()
}
