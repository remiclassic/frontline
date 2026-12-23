import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/wisteria-field/'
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
 for(const mode of ['live','pink']){
 console.log(mode,stats.backend,stats.trees.reduce((a,g)=>a+g[1],0))
 

 await p.evaluate(async mode=>{
  const veg=window.__game.world.veg
  const {ReviewLod,library}=await import('/tools/wist2-runtime.js')
  const pink=await library(false,"desktop")
  const groups=veg.groups.filter(g=>g.meshes[0].userData.veg==='wisteria')
  if(!groups.length)throw Error('No wisterias')
  if(mode==='live')return
  const temp=new ReviewLod()
  for(const g of groups){
   const levels={...g.levels,geos:g.meshes.map((_,i)=>pink.geo(i))}
   const batch=temp.add(levels,g.mats,g.cols,pink.material(0),true)
   const replacement=temp.groups.at(-1)
   g.meshes.forEach((m,i)=>{
    m.count=0;m.occupied.makeEmpty()
    m.geometry=batch[i].geometry;m.material=pink.material(i)
    m.boundingSphere=batch[i].boundingSphere
   })
   Object.assign(g,replacement,{meshes:g.meshes})
  }
  veg.update=ReviewLod.prototype.update
 },mode)

 await p.evaluate(()=>{
  for(const g of window.__game.world.veg.groups.filter(g=>g.meshes[0].userData.veg==='wisteria')){
   g.membership.fill(-2);g.counts.fill(0);g.stale=true;g.uniform=-2
   for(const m of g.meshes){m.count=0;m.occupied.makeEmpty()}
  }
 })
 const poses={},lighting={}
 for(const [name,x,z,angle,d,h,aim,hour] of [
 ...[12,23].flatMap(hour=>[
 ['court'+hour,23.9,26.337,-2.1,24,12,7,hour],
 ['walk'+hour,23.9,26.337,-1.52,5,1.62,.78,hour],
 ['near'+hour,23.9,26.337,2.85,6,1.62,.72,hour],
 ['west'+hour,-23.9,26.337,2.45,26,12,6,hour],
 ['walkwest'+hour,-23.9,26.337,1.52,6,1.62,.72,hour],
 ['wood'+hour,-45.04,-106.04,1.7,22,10,5,hour],
 ['walkwood'+hour,-45.04,-106.04,-.55,6,1.62,.62,hour],
 ['walkpine'+hour,-115.18,-50.74,-1.1,6,1.62,.62,hour]])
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
    if(i===2)return {night:gr.look.night.value,bands:world.veg.groups.filter(g=>g.meshes[0].userData.veg==='wisteria').reduce((a,g)=>a.map((v,i)=>v+g.meshes[i].count),[0,0,0,0,0]),pose:[...c.matrixWorld.elements,c.fov],data:gr.renderer.domElement.toDataURL('image/webp',.95).split(',')[1]}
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



