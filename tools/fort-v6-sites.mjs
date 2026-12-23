import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name=process.argv[2]||'desktop',mobile=name==='mobile',out='output/crown-v6/',base=false,server={resolvedUrls:{local:['http://127.0.0.1:54986/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+(base?'':'&fort&ironwild=V5')+(mobile?'&touch':'&notouch')+(mobile?'&webgl':''))
console.log("loaded");await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:220000})
await p.evaluate(()=>{
const {camp,gr,terrain,world}=__game
camp.walker.skip();camp.close();camp.alpine.set(15,'clear')
window.view=([x,h,z,u=0,v=6,d=35.45,f=49])=>{
 const c=gr.camera,y=terrain.heightAt(0,35.45)
 c.position.set(x,y+h,z);c.lookAt(u,y+v,d);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()
 if(!window.fixed)world.veg.update(.5,c.position,true)
}
window.front=[0,3.45,54,0,6.28,35.45,49]
window.raf=()=>new Promise(requestAnimationFrame)
for(let i=0;i<3;i++){view(front);gr.render()}
})

const modes=['V5','A','B','C']
await p.evaluate(async()=>{await __game.gr.renderer.setAnimationLoop(null)})
async function snap(key,m,pos,ink=true,solo=false){
 const jpg=await p.evaluate(([m,pos,ink,solo])=>{
  const g=__game.gr,r=g.renderer
  ironStudy(m,ink);view(pos)
  g.sun.shadow.needsUpdate=true
  if(solo)r.render(neutral,g.camera);else g.render()
  return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]
 },[m,pos,ink,solo])
 fs.writeFileSync(out+key+'-'+m+'.jpg',Buffer.from(jpg,'base64'))
}

for(const [key,pos] of Object.entries({lodge:[12,4,-17,24,4,-18,62],lodge2:[15,3,-18,24,4,-18,74],lodge3:[9,10,-17,24,4,-18,55],foundry2:[39,4,-6,39,5,-19,62]})){
 for(const m of modes)await snap(key,m,pos)
}
}finally{await browser.close()}
