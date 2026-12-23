import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const version=4,baseline='v'+(version-1)
const out='output/crown-v'+version+'/',name=process.argv[2],mobile=name.includes('mobile'),base=name.startsWith('before')
fs.mkdirSync(out,{recursive:true})
const server=await createServer({plugins:[{name:'frozen-gate',enforce:'pre',load(id){if(name.startsWith(baseline)&&id.endsWith('/warcamp/Fortifications.ts'))return fs.readFileSync(out+baseline+'.txt','utf8')}}],configFile:false,cacheDir:'node_modules/.vite-fort',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5361}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+(base?'':'&fort')+(mobile?'&touch':'&notouch')+(name.includes('gl')?'&webgl':''))
console.log("loaded");await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:220000})
await p.evaluate(()=>{
const {camp,gr,terrain,world}=__game
camp.walker.skip();camp.close();camp.alpine.set(15,'clear')
window.view=([x,h,z,u=0,v=6,d=35.45,f=49])=>{
 const c=gr.camera,y=terrain.heightAt(0,35.45)
 c.position.set(x,y+h,z);c.lookAt(u,y+v,d);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()
 world.veg.update(.5,c.position,true)
}
window.front=[0,2,16]
window.raf=()=>new Promise(requestAnimationFrame)
for(let i=0;i<3;i++){view(front);gr.render()}
})
const report=await p.evaluate(async()=>{
const {gr:g,camp}=__game,r=g.renderer
const render=g.render.bind(g);g.render=(...args)=>{view(front);return render(...args)}
for(let i=0;i<25;i++)await raf()
const start=await raf()
const live=[]
for(let i=0;i<90;i++){await raf();live.push([g.frameCalls,g.frameTris])}
const frameMs=(performance.now()-start)/90
const materials=new Set()
g.scene.traverseVisible(m=>{if(m.material)materials.add(m.material)})
const shadow=[]
for(const refresh of [false,true]){
 const draws=[]
 g.render=(...args)=>{view(front);g.sun.shadow.needsUpdate=refresh;const ret=render(...args);draws.push([g.frameCalls,g.frameTris]);return ret}
 for(let i=0;i<18;i++)await raf()
 shadow.push({refresh,draws})
}
g.render=render
await r.setAnimationLoop(null)
const times=[]
for(let i=-15;i<60;i++){
 view(front);const t=performance.now();g.render();r.domElement.toDataURL('image/jpeg',.2)
 if(i>=0){times.push(performance.now()-t);}
 if(i%10===0)await raf()
}
const mean=a=>a.reduce((x,y)=>x+y)/a.length
return {materials:materials.size,shadow,frameMs,fps:1000/frameMs,backend:g.backend,gpu:g.gpuName,readbackMs:mean(times),calls:mean(live.map(a=>a[0])),tris:mean(live.map(a=>a[1])),maxCalls:Math.max(...live.map(a=>a[0])),maxTris:Math.max(...live.map(a=>a[1])),memory:r.info.memory,heap:performance.memory.usedJSHeapSize}
})
console.log(report);fs.writeFileSync(out+name+'.json',JSON.stringify(report,null,2))
const shot=async(id,pos)=>fs.writeFileSync(out+id+'.jpg',Buffer.from(await p.evaluate(pos=>{
const {gr}=__game
if(pos)view(pos)
gr.render();return gr.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
},pos),'base64'))
await shot(name,[0,2,16])
if(name.includes('probe')){
 const gate=await p.evaluate(()=>{
  const {camp}=__game
  camp.walker.teleport(4,24,Math.PI)
  camp.open('gate')
  return {page:camp.page,guide:document.body.innerText.includes('Move with WASD'),host:document.body.innerText.includes('Reed')}
 })
 console.log(gate)
 fs.writeFileSync(out+name+'-gate.json',JSON.stringify(gate))
}
await shot(name+'-front',[0,3.45,54,0,6.28,35.45,49])
if(name==='v3')await (await import('./fort-v2-views.mjs')).default(p,(id,pos)=>shot('baseline/'+id,pos),out+'baseline/','draft')
if(name==='v4'||name==='draft'){
 await p.evaluate(()=>{const ink=__game.gr.coverageInk??__game.gr.defaultInk;window.inkSwitch=ink;window.width0=ink.depthWidth.value})
 console.log('ink width',await p.evaluate(()=>width0))
 for(const mode of ['on','off']){
  await p.evaluate(on=>inkSwitch.depthWidth.value=on?width0:0,mode==='on')
  await shot('ink-'+mode,[0,3.45,54,0,6.28,35.45,49])
 }
 await p.evaluate(()=>inkSwitch.depthWidth.value=width0)
}
if(name==='v'+version||name==='draft')await (await import('./fort-v2-views.mjs')).default(p,shot,out,name)
}finally{await browser.close();await server.close()}












