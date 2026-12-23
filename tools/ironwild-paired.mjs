import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name=process.argv[2]||'desktop',mobile=name.startsWith('mobile'),out='output/ironwild/',base=name.includes('old'),server={resolvedUrls:{local:['http://127.0.0.1:54987/']}}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+'&fort&ironwild=B'+(base?'':'&perimeter')+(mobile?'&touch':'&notouch')+(mobile?'&webgl':''))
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
  for(let j=-60;j<130;j++){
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
 return {gpu:g.gpuName,backend:g.backend,size:[r.domElement.width,r.domElement.height],survey:layer.map(o=>[o.name,o.position.toArray(),o.userData.survey]),memory:r.info.memory.texturesSize,ink:!!g.coverageInk}
})
const save=()=>fs.writeFileSync(out+name+'.json',JSON.stringify(d))
console.log(d)
const shots={gate:[0,3.45,54,0,6.28,35.45,49],rear:[0,3.45,16.9,0,6.28,35.45,49],overview:[-15,88,63,-9,0,0,53],map:[-12,105,1,-12,0,0,46],wall:[12,2,40,18,2.7,32,52],raised:[-24,9,43,-18,3,32,55],inner:[-14,2,25,-19,2.8,32,52],corner:[40,7,41,27,5,30,54],deck:[20,4,21,27,4,30,55],east:[42,2,.5,30,2.7,.5,58],west:[-19,2,1,-30,3,.5,54],side:[40,8,26,30,3,18,52],annex:[-65,2,-11,-56,1.6,-18,50],academy:[-42,9,-46,-42,4,-31,57],gallery:[-43,3,-23,-42,5,-32,65],mill:[-52,5,-6,-63,8,-18,58],lodge:[12,4,-17,24,4,-18,62],foundry:[39,4,-6,39,5,-19,62],training:[-42,4,6,-42,5,-13,57],town:[0,2,26,0,4,0,62],merchant:[-8,2,22,-15,2.5,19,58],verge:[-32,2,-13,-33,2,-6,63]}
const pair=await p.evaluate(async()=>{
 const {terrain,world}=__game
 const {timberGate}=await import('/src/warcamp/Fortifications.ts')
 const {GeoAcc}=await import('/src/world/Geo.ts')
 const T=await import('/node_modules/.vite-fort/deps/three_webgpu.js')
 const scenery=new T.Group(),a=new GeoAcc()
 const url=location.href,old=new URL(url)
 old.searchParams.delete('perimeter');history.replaceState(null,'',old)
 try{
 timberGate({world:{scenery,pendants:[]},acc:()=>a,col:{addBox(){}},plant(){},frame:(x,z,yaw)=>({
  y0:terrain.heightAt(x,z),w:(u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)]
 })},()=>{})
 }finally{history.replaceState(null,'',url)}
 const prior=scenery.children.slice(),root=world.scenery
 let current=layer
 window.swap=(old,pos)=>{
  root.remove(...current)
  current=old?prior:layer
  root.add(...current)
  window.front=pos;view(pos);world.veg.update(.5,__game.gr.camera.position,true)
  __game.gr.sun.shadow.needsUpdate=true
 }
 return [prior.length,layer.length]
})
console.log(pair)
for(const key of ['gate','east','overview']){
 const runs=d[key]={old:[],new:[]}
 for(const old of [true,false,false,true]){
  await p.evaluate(([old,pos])=>swap(old,pos),[old,shots[key]])
  const sample=await p.evaluate(()=>run('B',true,false))
  runs[old?'old':'new'].push(sample)
  save();console.log(key,old,sample.frames[45])
 }
}
console.log('done')
}finally{await browser.close()}
