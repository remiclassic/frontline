import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const v4=process.env.OAK_V4==='yes'
const study=process.env.OAK_MASTER==='yes'
const v7=process.env.OAK_V7==='yes'
const v6=process.env.OAK_V6==='yes'
const v5=process.env.OAK_V5==='yes'
const dir=v7?'docs/oak-v7/':v6?'docs/oak-v6/':v5?'docs/oak-v5/':v4?'docs/oak-v4/':study?'docs/oak-v3/':'docs/ironwild-botanical/'
const b=await chromium.launch({channel:'chrome'})
try{
for(const mode of process.argv.slice(2)){
 const compact=mode==='touch',gpu=mode==='gpu'
 const p=await b.newPage({viewport:compact?{width:844,height:390}:{width:1152,height:768},isMobile:compact,hasTouch:compact})
 let errors=0
 p.on('pageerror',e=>{if(errors++<4)console.log(e.message.slice(0,480))})
 p.on('console',e=>{if(e.type()==='error'&&errors++<4)console.log(e.text().slice(0,380))})
 const params=(gpu?'':'&webgl')+(compact?'&touch&quality=low':'&notouch&quality=high')+(mode==='before'?'':v7?(mode==='6'?'&oakV6=master':'&oakV7=master'):v6?(mode==='5C'?'&oakV5=C':'&oakV6=master'):v5?'&oakV5='+mode.slice(-1):v4?'&oakV4='+mode:study?'&botanicalV3=oak':'&botanical=all&leafFall')
 await p.goto('http://127.0.0.1:5792/play.html?camp&debug&nowarm'+params,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs,null,{timeout:220000})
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
 console.log(mode,stats.backend,stats.trees.reduce((a,g)=>a+g[1],0))
 writeFileSync(dir+mode+'.json',JSON.stringify(stats))
 for(const [name,x,z,angle,d,h,aim,hour] of v4||v5||v6||v7?[
  ['bridge',116,-40,-1.25,21,4.9,2.6,13],
  ['sunrise',-35.12,-105.17,1.55,23,10.7,8,6.4],
  ['noon',-35.12,-105.17,1.55,23,10.7,8,12],
  ['sunset',-35.12,-105.17,1.55,23,10.7,8,18.5],
  ['night',-35.12,-105.17,1.55,23,10.7,8,23],
  ['walk',-35.12,-105.17,1.55,11,1.62,.235,13]
 ]:study?[
 ['camp-day',-71.26,-57.73,-.19,17,8.7,6.8,15],['camp-night',-71.26,-57.73,-.19,17,8.7,6.8,23],
 ['camp-square',12.74,15.47,-.38,14,2.3,4,15],['camp-lights',12.74,15.47,-.38,14,2.3,4,23]
 ]:[
 ['rose',12.74,15.47,-.38,14,2.3,4,15],['night',12.74,15.47,-.38,14,2.3,4,23],
 ['willow',23.9,26.337,-2.33,9,21,8,15],['walk',12.74,15.47,-.68,9,1.62,.31,15],
 ['near',12.74,15.47,.26,5,1.62,.48,15]]){
 if(v4&&process.env.OAK_SHOT&&name!==process.env.OAK_SHOT)continue
 if(process.env.ONLY_WILLOW&&name!=='willow')continue
 const image=await p.evaluate(async([name,x,z,a,d,h,aim,hour])=>{
  const {gr,world,camp,terrain}=window.__game
  if(name==='bridge'||name==='sunrise'||name==='rose'||name==='willow'||name.startsWith('camp'))await new Promise(ok=>setTimeout(ok,800))
  const c=gr.camera,y=terrain.heightAt(x,z)
  camp.alpine.set(hour,'clear')
  const px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d
  for(let i=0;i<5;i++){
  if(name==='walk'||name==='near'){
   const w=camp.walker
   w.teleport(px,pz,a);w.poseFirst(true);w.pitch=aim;w.tick(1/60,0,0,0,0,false,false)
   if(!w.first)throw Error('Expected first person')
  }else{
   c.fov=46;c.position.set(px,y+h,pz);c.lookAt(x,y+aim,z);c.updateProjectionMatrix()
  }
  c.updateMatrixWorld()
  world.veg.update(.5,c.position,true)
    gr.render()
    if(i===4)return gr.renderer.domElement.toDataURL('image/webp',.95).split(',')[1]
    await new Promise(ok=>setTimeout(ok,170))
  }
 },[name,x,z,angle,d,h,aim,hour])
 writeFileSync(dir+mode+'-'+name+'.webp',Buffer.from(image,'base64'))
 }
 await p.close()
 if(errors)console.log(mode,errors,'console issues')
}
}finally{await b.close()}
