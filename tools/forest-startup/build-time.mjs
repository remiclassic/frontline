import {launch,root} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
const b=await launch()
try{
 const page=await b.newPage()
 await page.goto(root+'tools/forest-moss-opt/')
 const rows=await page.evaluate(async()=>{
  const {outcrop}=await import('/src/world/Outcrop.ts')
  const rows=[[],[]]
  for(let i=-3;i<16;i++)for(const v of i%2?[0,1]:[1,0]){
   const start=performance.now()
   const g=outcrop('scree',v?'mossOpt':'mossLive')
   const ms=performance.now()-start
   if(i>=0)rows[v].push(ms)
   g.dispose()
  }
  return rows
 })
 writeFileSync('output/forest-startup/build-time.json',JSON.stringify(rows))
 console.log(rows.map(r=>r.sort((a,b)=>a-b)))
}finally{await b.close()}
