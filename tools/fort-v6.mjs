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
const d=await p.evaluate(async()=>{
 const {gr:g}=__game,r=g.renderer,T=await import('/node_modules/.vite-fort/deps/three_webgpu.js')
 const draw=g.render.bind(g)
 window.fixed=true
 g.render=(...a)=>{view(front);return draw(...a)}
 window.stopLoop=async()=>{await r.setAnimationLoop(null);g.render=draw;window.fixed=false}
 window.run=async(m,ink,solo)=>{
  ironStudy(m,ink)
  const frames=[]
  let t,offset
  for(let j=-32;j<65;j++){
   await raf()
   const now=performance.now()
   if(j===0)offset=g.gpuSamples.length
   if(solo){r.info.reset();r.render(neutral,g.camera);g.pollGpu()}
   if(j>=0)frames.push([now-t,solo?performance.now()-now:__game.frameMs,solo?r.info.render.drawCalls:g.frameCalls,solo?r.info.render.triangles:g.frameTris])
   t=now
  }
  return {frames,gpu:g.gpuSamples.slice(offset)}
 }
 window.isolate=()=>{
  view(front)
  const scene=window.neutral=new T.Scene(),sun=new T.DirectionalLight(0xfff1db,2.4)
  sun.position.set(4,8,7);scene.add(sun,new T.HemisphereLight(0xffffff,0x888899,1.2))
  scene.background=new T.Color(0x303542)
  scene.add(...layer.filter(o=>Math.abs(o.position.x)<10&&!o.name.includes('return')&&!o.name.includes('wall')))
 }
 return {gpu:g.gpuName,backend:g.backend,size:[r.domElement.width,r.domElement.height],memory:r.info.memory.texturesSize,ink:!!g.coverageInk}
})
const save=()=>fs.writeFileSync(out+name+'.json',JSON.stringify(d))
console.log(d)
for(const ink of [true,false])for(const m of [...modes,...modes.slice().reverse()]){
 const k=m+(ink?'on':'off')
 const a=await p.evaluate(([m,i])=>run(m,i,false),[m,ink])
 ;(d[k]??=[]).push(a);save();console.log(k,a.frames[12],a.gpu.length)
}
await p.evaluate(()=>stopLoop())
const shots={day:[0,3.45,54,0,6.28,35.45,49],timber:[-3.6,5.7,43,-5.13,6.42,38,47],roof:[12,13.7,43,6.87,11.8,35.45,39],base:[-3.5,1.32,41,-4.72,.77,38,40],lamp:[-2,3.3,40.8,-3.7,3.6,38,42],crest:[-1,7.9,44,0,7.83,38,42],mill:[-52,5,-6,-63,8,-18,58],lodge:[7,4,-15,23,5,-18,56],foundry:[39,5,0,39,6,-19,57],training:[-42,4,6,-42,5,-13,57],rear:[0,3.45,16.9,0,6.28,35.45,49]}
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
if(!mobile){
 for(const [key,pos] of Object.entries(shots))for(const m of modes)await snap(key,m,pos)
 for(const m of modes)await snap('off',m,shots.day,false)
 await p.evaluate(()=>{__game.camp.alpine.set(23,'clear')})
 for(const m of modes)await snap('night',m,shots.day)
}else for(const m of modes)await snap('mobile',m,shots.day)
await p.evaluate(()=>isolate())
for(const m of modes){
 d[m+'gate']=[await p.evaluate(m=>run(m,true,true),m)];save()
 if(!mobile)await snap('neutral',m,shots.day,true,true)
}
console.log('done')
}finally{await browser.close()}
