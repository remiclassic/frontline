import {launch,enter} from './browser.mjs'
import {writeFileSync} from 'node:fs'
const browser=await launch()
try{
 const page=await enter(browser,'V2','webgl&notouch&quality=high',1320,888,true)
 await page.evaluate(async()=>{
  const {gr,camp}=__game
  camp.close()
  const {terrainMat}=await import('/src/render/Look.ts')
  const parts=[],soil=[]
  gr.scene.traverse(m=>{
   if(m.userData.veg?.startsWith('study/'))parts.push(m)
   if(m.isMesh&&m.material?.userData?.celSurface==='terrain'&&m.material!==terrainMat)soil.push([m,m.material])
  })
  if(parts.length!==24||soil.length!==1)throw Error('Study not active')
  window.restart=on=>{
   camp.walker.teleport(-80,-9,1.51)
   camp.alpine.set(19.55,'clear')
   for(const m of parts)m.visible=on
   for(const [m,mat] of soil)m.material=on?mat:terrainMat
  }
 })
 const runs=[]
 for(const on of [false,true,true,false,true,false]){
  await page.evaluate(on=>restart(on),on)
  await page.waitForTimeout(500)
  await page.keyboard.down('w')
  const result=await page.evaluate(async()=>{
   const {gr,camp}=__game,start=performance.now(),frames=[]
   let last=start
   while(camp.walker.x>-87&&performance.now()-start<4000){
    await new Promise(requestAnimationFrame)
    const now=performance.now()
    frames.push([now-last,gr.frameCalls,gr.frameTris,camp.walker.x,camp.walker.z]);last=now
   }
   return {frames,x:camp.walker.x,z:camp.walker.z}
  })
  await page.keyboard.up('w')
  runs.push({on,...result})
  console.log(on,result.frames.length,result.x,result.z)
 }
 const summary=[false,true].map(on=>{
  const rows=runs.filter(r=>r.on===on).flatMap(r=>r.frames.filter(f=>f[3]<-80.6&&f[3]>-86.8))
  const avg=k=>rows.reduce((a,r)=>a+r[k],0)/rows.length
  const times=rows.map(r=>r[0]).sort((a,b)=>a-b)
  return {on,frames:rows.length,fps:1000/avg(0),median:times[Math.floor(times.length/2)],p95:times[Math.floor(times.length*.95)],calls:avg(1),triangles:avg(2)}
 })
 console.log(summary)
 writeFileSync('output/forest-v2/play.json',JSON.stringify({summary,runs}))
}finally{await browser.close()}
