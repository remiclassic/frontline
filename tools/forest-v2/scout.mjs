import {launch,enter} from './browser.mjs'
import {writeFileSync} from 'node:fs'
const b=await launch()
try{
 const p=await enter(b,'O','webgl&notouch&quality=high',640,420)
 console.log(await p.evaluate(async()=>{
  const {camp,world}=__game
  camp.alpine.set(19.4,'clear')
  const views=[[-79,-15,1.45],[-78,-20,1.6],[-80,-24,1.78],[-80,-29,1.76],[-81,-34,1.53],[-80,-39,1.55],[-80,-9,1.51],[-79,-5,1.3],[-82,0,1.59]]
  const cv=document.createElement('canvas');cv.width=1110;cv.height=735
  const ctx=cv.getContext('2d')
  for(const [i,v] of views.entries()){
    pose(...v,.07,1.5,73);await settle();frame()
    ctx.drawImage(__game.gr.renderer.domElement,i%3*370,Math.floor(i/3)*245,370,245)
  }
  window.contact=cv.toDataURL('image/jpeg',.89)
  return views.map(([x,z])=>[x,z,world.nav?.isBlocked(x,z)])
 }))
 writeFileSync('tmp/wood-view.jpg',Buffer.from((await p.evaluate(()=>contact)).split(',')[1],'base64'))
}finally{await b.close()}
