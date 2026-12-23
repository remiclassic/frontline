import {launch,root} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=[]
for(const stone of ['mossLive','mossOpt','mossOpt','mossLive']){
 const b=await launch()
 try{
  const page=await b.newPage({viewport:{width:1320,height:888}})
  page.on('pageerror',e=>console.log(e.message.slice(0,180)))
  await page.addInitScript(()=>{
   localStorage.setItem('frontline.warcamp.arrival.v1','1')
   let n=34831;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  })
  await page.goto(root+'play.html?camp&debug&grove=V3&webgl&notouch&quality=high&stone='+stone,{waitUntil:'commit'})
  await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:180000})
  const data=await page.evaluate(()=>{
   const {bootMs,world,gr}=__game
   return {bootMs,backend:gr.backend,...world.group.userData.woodStudy}
  })
  assert.ok(data.screeMs>0&&data.fields>0)
  rows.push({stone,...data})
  console.log(stone,JSON.stringify(data))
  writeFileSync('output/forest-startup/startup.json',JSON.stringify(rows,null,2))
 }finally{await b.close()}
}
