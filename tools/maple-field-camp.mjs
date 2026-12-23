import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/maple-field/'
const b=await chromium.launch({channel:'chrome'})
try{
{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 let errors=0
 p.on('pageerror',e=>{if(errors++<4)console.log(e.message.slice(0,480))})
 p.on('console',e=>{if(e.type()==='error'&&errors++<4)console.log(e.text().slice(0,380))})
 const params='&webgl&notouch&quality=high'
 await p.goto('http://127.0.0.1:5793/play.html?camp&debug&nowarm'+params,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs,null,{timeout:120000})
 const stats=await p.evaluate(async()=>{
  const {gr,world,camp}=window.__game
  await gr.renderer.setAnimationLoop(null)
  camp.walker.skip();camp.close()
  const groups=world.veg.groups.filter(g=>g.meshes.length===5)
  function fingerprint(values){
   let h=2166136261
   for(const x of values)h=Math.imul(h^x,16777619)
   return h>>>0
  }
  const bounds=world.col.all.flatMap(c=>[c.kind,c.x,c.z,c.hx,c.hz,c.c,c.s,c.r,c.y0,c.y1,c.mat])
  return {colliders:world.col.all.length,geometry:fingerprint(new Uint8Array(new Float64Array(bounds).buffer)),blocked:fingerprint(world.nav.blocked),cost:fingerprint(new Uint8Array(world.nav.cost.buffer)),backend:gr.renderer.backend.constructor.name,trees:groups.map(g=>[g.meshes[0].userData.veg,g.n,Array.from(g.xz)])}
 })
 for(const mode of ['live','autumn']){
 console.log(mode,stats.trees.filter(t=>t[0]==="maple").reduce((a,g)=>a+g[1],0),stats.backend,stats.trees.reduce((a,g)=>a+g[1],0))
 

 await p.evaluate(async mode=>{
  const veg=window.__game.world.veg
  const {ReviewLod,library}=await import('/tools/maple-refined-runtime.js')
  const autumn=await library(false,"desktop")
  const groups=veg.groups.filter(g=>g.meshes[0].userData.veg==='maple')
  if(!groups.length)throw Error('No maples')
  if(mode==='live')return
  const temp=new ReviewLod()
  for(const g of groups){
   const levels={...g.levels,geos:g.meshes.map((_,i)=>autumn.geo(i))}
   const batch=temp.add(levels,g.mats,g.cols,autumn.material(0),true)
   const replacement=temp.groups.at(-1)
   g.meshes.forEach((m,i)=>{
    m.count=0;m.occupied.makeEmpty()
    m.geometry=batch[i].geometry;m.material=autumn.material(i)
    m.boundingSphere=batch[i].boundingSphere
   })
   Object.assign(g,replacement,{meshes:g.meshes})
  }
  veg.update=ReviewLod.prototype.update
 },mode)

 await p.evaluate(()=>{
  for(const g of window.__game.world.veg.groups.filter(g=>g.meshes[0].userData.veg==='maple')){
   g.membership.fill(-2);g.counts.fill(0);g.stale=true;g.uniform=-2
   for(const m of g.meshes){m.count=0;m.occupied.makeEmpty()}
  }
 })
 const poses={},lighting={}
 for(const [name,x,z,angle,d,h,aim,hour] of [
 ...[12,23].flatMap(hour=>[
 ['court'+hour,-45.6,48,-.18,21,9,5,hour],
 ['walk'+hour,-45.6,48,1.82,12,1.62,.33,hour],
 ['near'+hour,-45.6,48,-.35,7,1.62,.57,hour],
 ['west'+hour,-61.5,-57.4,-.38,20,10,6,hour],
 ['walkwest'+hour,-61.5,-57.4,1.43,9,1.62,.42,hour],
 ['wood'+hour,-92.3,-16.7,1.45,32,16,6,hour],
 ['walkwood'+hour,-92.3,-16.7,1.4,10,1.62,.39,hour],
 ['walkpine'+hour,-36.4,-89.4,-.54,8,1.62,.52,hour],
 ['ridge'+hour,-35,-90,2.2,21,11,6,hour],
 ['walkridge'+hour,-34.1,-90.8,1.4,8,1.62,.48,hour]])
 ]){
 const image=await p.evaluate(async([name,x,z,a,d,h,aim,hour])=>{
  const {gr,world,camp,terrain}=window.__game
  if(name==='court12')await new Promise(ok=>setTimeout(ok,800))
  const c=gr.camera,y=terrain.heightAt(x,z)
  camp.alpine.set(hour,'clear')
  const px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d
  for(let i=0;i<3;i++){
  if(/^(walk|near)/.test(name)){
   const w=camp.walker
   w.teleport(px,pz,a);w.poseFirst(true);w.pitch=aim;w.tick(1/60,0,0,0,0,false,false)
   if(!w.first)throw Error('Expected first person')
  }else{
   c.fov=46;c.position.set(px,y+h,pz);c.lookAt(x,y+aim,z);c.updateProjectionMatrix()
  }
  c.updateMatrixWorld()
  world.veg.update(.5,c.position,true)
    gr.render()
    if(i===2)return {night:gr.look.night.value,bands:world.veg.groups.filter(g=>g.meshes[0].userData.veg==='maple').reduce((a,g)=>a.map((v,i)=>v+g.meshes[i].count),[0,0,0,0,0]),pose:[...c.matrixWorld.elements,c.fov],data:gr.renderer.domElement.toDataURL('image/webp',.95).split(',')[1]}
    await new Promise(ok=>setTimeout(ok,70))
  }
 },[name,x,z,angle,d,h,aim,hour])
 poses[name]=image.pose;lighting[name]={night:image.night,bands:image.bands}
 writeFileSync(dir+mode+'-'+name+'.webp',Buffer.from(image.data,'base64'))
 }
 const actual=await p.evaluate(()=>window.__game.world.veg.groups.filter(g=>g.meshes.length===5).map(g=>[g.meshes[0].userData.veg,g.n,Array.from(g.xz)]))
 if(JSON.stringify(actual)!==JSON.stringify(stats.trees))throw Error('Placement changed')
 writeFileSync(dir+mode+'.json',JSON.stringify(stats))
 writeFileSync(dir+mode+'-light.json',JSON.stringify(lighting))
 writeFileSync(dir+mode+'-poses.json',JSON.stringify(poses))
 }
 await p.close()
 if(errors)throw Error(errors+' console issues')
}
}finally{await b.close()}



