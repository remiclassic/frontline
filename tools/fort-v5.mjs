import {createRequire} from 'node:module'
import fs from 'node:fs'
import {createServer} from 'vite'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const version=5,baseline='v'+(version-1)
const out='output/crown-v'+version+'/',name=process.argv[2],mobile=name.includes('mobile'),base=name.startsWith('before')
fs.mkdirSync(out,{recursive:true})
const server=await createServer({plugins:[{name:'frozen-gate',enforce:'pre',transform(code,id){if(id.endsWith('/warcamp/Settlement.ts'))return code.replace('timberGate(w,inscribe);','{window.work=w;const root=w.world.scenery,n=root.children.length;timberGate(w,inscribe);window.layer=root.children.slice(n)}')}}],configFile:false,cacheDir:'node_modules/.vite-fort',optimizeDeps:{entries:['play.html']},server:{watch:null,hmr:false,host:'127.0.0.1',port:5361}})
fs.mkdirSync('tmp/cg5versions',{recursive:true})
for(const [k,path] of Object.entries({V3:'output/crown-v4/v3.txt',V4:out+'v4.txt',Finish4:out+'v4-finish.txt'}))
 fs.writeFileSync('tmp/cg5versions/'+k+'.ts',fs.readFileSync(path,'utf8').replaceAll("'../","'../../src/").replace("'./Places'","'../../src/warcamp/Places'").replace("'./TimberFinish'","'./Finish4'").replace("'./Settlement'","'../../src/warcamp/Settlement'"))
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&gpu'+(base?'':'&fort')+(mobile?'&touch':'&notouch')+(name.includes('gl')?'&webgl':''))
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
const report=await p.evaluate(async()=>{
const {gr:g,camp,terrain}=__game,r=g.renderer,root=work.world.scenery
const T=await import('/node_modules/.vite-fort/deps/three_webgpu.js')
const {GeoAcc}=await import('/src/world/Geo.ts')
const layers={5:layer}
for(const i of [3,4]){
 const scenery=new T.Group(),a=new GeoAcc()
 const mod=await import('/tmp/cg5versions/V'+i+'.ts')
 mod.timberGate({frame:work.frame.bind(work),col:{addBox(){}},world:{scenery,pendants:[]},acc:()=>a,plant(){}},()=>{})
 layers[i]=scenery.children.slice()
}
const people=new T.Group()
for(let i=0;i<7;i++){
 function copy(o){
  const node=o.isMesh?new T.Mesh(o.geometry,o.material):new T.Group()
  node.position.copy(o.position);node.quaternion.copy(o.quaternion);node.scale.copy(o.scale);node.visible=o.visible
  for(const child of o.children)node.add(copy(child))
  return node
 }
 const m=copy(camp.walker.actor.root)
 const x=(i-3)*1.29,z=40+i%2
 m.position.set(x,terrain.heightAt(x,z),z);m.visible=true;people.add(m)
}
const render=g.render.bind(g)
window.fixed=true
let refresh=null
g.render=(...args)=>{view(front);if(refresh!==null)g.sun.shadow.needsUpdate=refresh;return render(...args)}
let current=layer
window.swap=i=>{
 root.remove(...current);current=layers[i]||[]
 if(current.length)root.add(...current)
 g.sun.shadow.needsUpdate=true
}
window.people=people
window.bench=async(i,mode,n)=>{
 swap(i)
 refresh=mode==='shadow'?true:['empty','cached'].includes(mode)?false:null
 if(mode==='crowd')g.scene.add(people);else people.removeFromParent()
 for(let j=0;j<45;j++)await raf()
 const offset=g.gpuSamples.length,frames=[]
 let t=performance.now()
 for(let j=0;j<n;j++){
  await raf()
  const now=performance.now()
  frames.push([now-t,__game.frameMs,__game.renderMs,g.frameCalls,g.frameTris]);t=now
 }
 return {frames,gpu:g.gpuSamples.slice(offset),memory:{...r.info.memory}}
}
window.studioBench=async()=>{
 people.removeFromParent();swap(0);g.render=render
 await r.setAnimationLoop(null)
 view(front)
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xfff1db,2.4)
 sun.position.set(4,8,7);scene.add(sun,new T.HemisphereLight(0xffffff,0x888899,1.2))
 const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const result={}
 for(const i of [3,4,5]){
  const whole=layers[i],core=whole.filter(o=>Math.abs(o.position.x)<10&&!o.name.includes('return')&&!o.name.includes('wall'))
  for(const mode of ['core','all','far','plain']){
   const objs=mode==='core'?core:whole
   scene.add(...objs)
   scene.overrideMaterial=mode==='plain'?plain:null
   for(const o of objs)if(o.isLOD){
    o.autoUpdate=mode!=='far'
    if(!o.autoUpdate)o.levels.forEach((l,j)=>l.object.visible=j===1)
   }
   const frames=[],offset=g.gpuSamples.length
   let t=performance.now()
   for(let j=-12;j<65;j++){
    await raf()
    const now=performance.now()
    r.info.reset();r.render(scene,g.camera)
    const cpu=performance.now()-now
    g.pollGpu()
    if(j>=0)frames.push([now-t,cpu,cpu,r.info.render.drawCalls,r.info.render.triangles])
    t=now
   }
   result[i+mode]={frames,gpu:g.gpuSamples.slice(offset)}
   scene.remove(...objs)
  }
 }
 swap(5)
 return result
}
return {backend:g.backend,gpu:g.gpuName,timestamps:g.gpuTiming,size:[r.domElement.width,r.domElement.height],memory:{...r.info.memory},names:layer.map(o=>o.name)}
})
console.log(report)
const save=()=>fs.writeFileSync(out+name+'.json',JSON.stringify(report))
save()
for(const [i,mode,n] of [[5,'camp',80],[4,'camp',80],[3,'camp',80],[3,'repeat',80],[4,'repeat',80],[5,'repeat',80],[5,'cached',75],[0,'empty',75],[5,'shadow',75],[3,'crowd',65],[4,'crowd',65],[5,'crowd',65]]){
 const sample=await p.evaluate(args=>bench(...args),[i,mode,n])
 console.log(i,mode,sample.frames[30],sample.gpu.length)
 report[i+mode]=sample;save()
}
Object.assign(report,await p.evaluate(()=>studioBench()));save()

const shot=async(id,pos)=>fs.writeFileSync(out+id+'.jpg',Buffer.from(await p.evaluate(pos=>{
const {gr}=__game
if(pos)view(pos)
gr.render();return gr.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
},pos),'base64'))
if(!mobile){
for(const i of [3,4,5]){
 await p.evaluate(i=>{swap(i);__game.gr.sun.shadow.needsUpdate=true},i)
 await shot('v'+i, [0,3.45,54,0,6.28,35.45,49])
}
await shot('match',[0,2.25,53.5,0,6.55,35.45,47])
await p.evaluate(()=>{__game.gr.scene.add(people)})
await shot('crowd',frontArg())
await p.evaluate(()=>{people.removeFromParent()})
await p.evaluate(()=>{const ink=__game.gr.coverageInk??__game.gr.defaultInk;window.inkSwitch=ink;window.width0=ink.depthWidth.value;ink.depthWidth.value=0})
await shot('inkOff',frontArg())
await p.evaluate(()=>inkSwitch.depthWidth.value=width0)
await (await import('./fort-v2-views.mjs')).default(p,shot,out,'draft')
}else await shot('mobile',frontArg())
console.log(await p.evaluate(()=>{const {camp}=__game;camp.walker.teleport(4,24,Math.PI);camp.open('gate');return {page:camp.page,host:document.body.innerText.includes('Reed')}}))
function frontArg(){return [0,3.45,54,0,6.28,35.45,49]}
}finally{await browser.close();await server.close()}



