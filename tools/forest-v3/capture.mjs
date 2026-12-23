import {launch,enter} from '../forest-v2/browser.mjs'
import {writeFileSync} from 'node:fs'
const dir='output/forest-v3/'
const b=await launch()
try{
 const flags=process.argv[2]==='mobile'?'webgl&touch&quality=low':process.argv[2]==='gpu'?'webgpu&notouch&quality=high':'webgl&notouch&quality=high'
 const mobile=flags.includes('&touch'),gpu=flags.includes('webgpu')
 const version=process.argv[3]||'V3'
 const stone=process.argv[4]||'C'
 const page=await enter(b,version,flags+'&stone='+stone,mobile?844:1320,mobile?390:888)
 console.log('ready')
 const status=await page.evaluate(async()=>{
  const {camp,gr,world,terrain}=__game
  const {site,study,vista}=await import('/src/world/WestWood.ts')
  const {terrainMat}=await import('/src/render/Look.ts')
  const patches=[],meshes=[]
  gr.scene.traverse(m=>{
    if(m.userData.veg?.startsWith('study/'))meshes.push(m)
    if(m.isMesh&&m.material?.isNodeMaterial&&m.material.userData?.celSurface==='terrain'&&m.material!==terrainMat)patches.push([m,m.material])
  })
  window.toggle=on=>{
   for(const m of meshes)m.visible=on
   for(const [m,mat] of patches)m.material=on?mat:terrainMat
  }
  window.go=(id,hour)=>{
   camp.alpine.set(hour,'clear')
   if(!id)return pose(...vista)
   const [,d,r,a,k]=id==='drift'?study.find(v=>v[0]===id&&v[1]===4.34):study.find(v=>v[0]===id)
   const [x,z]=site(d,r)
   const [distance,elevation,h,yaw]={
    tor:[3.7,1.09,.5,1.09],ledge:[2.36,1.13,.19,2.27],scree:[1.82,1.15,.09,1.29],
    windfall:[5.37,2.14,.34,1.36],heartwood:[2.98,1.04,.5,1.14],
    bracken:[2.57,1.47,.29,1.42],honey:[1.09,.54,.113,1.61],drift:[1.6,2.14,.04,1.49]
   }[id]
   const X=x+Math.sin(yaw)*distance*k,Z=z+Math.cos(yaw)*distance*k
   pose(X,Z,yaw,(h-elevation)/distance,terrain.heightAt(x,z)-terrain.heightAt(X,Z)+elevation*k,33)
  }
  window.snap=()=>{frame();return gr.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]}
  go(null,19.55);await settle()
  return [gr.backend,world.group.userData.woodStudy,meshes.length,patches.length,performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0),rMemory()]
  function rMemory(){const m=gr.renderer.info.memory;return [m.attributesSize+m.indexAttributesSize,m.texturesSize]}
 })
 console.log(status)
 if(!status[2])throw Error('missing study')
 async function photo(id,hour,file){
  const data=await page.evaluate(async({id,hour})=>{go(id,hour);await settle();return snap()},{id,hour})
  writeFileSync(dir+file+'.jpg',Buffer.from(data,'base64'))
 }
 const profile=version+'-'+(mobile?'touch':gpu?'gpu':'desktop')
 if(stone!=='C'){
  await photo('tor',16.2,stone)
  await photo(null,19.55,'scene-'+stone)
  await page.close()
 }else{
 await photo(null,19.55,profile)
 if(!mobile&&!gpu&&version==='V3'){
  for(const [name,hour,pitch,h,yaw,x,z,fov] of [
    ['gold',18.1,.105,1.67,1.49,-79.48,-9.16,64],
    ['twilight',19.08,.113,1.81,1.54,-79.18,-9.09,62],
    ['aurora',21,.085,1.68,1.51,-79.43,-9,63],
    ['reference',19.23,.14,1.76,1.54,-79.29,-9.11,65]
  ]){
    const raw=await page.evaluate(async args=>{
      const [hour,pitch,h,yaw,x,z,fov]=args
      __game.camp.alpine.set(hour,'clear')
      pose(x,z,yaw,pitch,h,fov)
      await settle()
      return snap()
    },[hour,pitch,h,yaw,x,z,fov])
    writeFileSync(dir+name+'.jpg',Buffer.from(raw,'base64'))
  }
  await photo(null,13.4,'day')
  await photo(null,23,'night')
  for(const id of ['tor','ledge','scree','windfall','heartwood','bracken','honey','drift'])await photo(id,16.2,id)
 }
 console.log('photographed')
 const metrics=await page.evaluate(async()=>{
  const {gr,world}=__game,r=gr.renderer,gl=r.backend.gl,pxl=new Uint8Array(4)
  go(null,19.55);await settle()
  const rows=[[],[]]
  for(let i=-10;i<48;i++)for(const on of i%2?[true,false]:[false,true]){
    toggle(on)
    pose(-80-i*.042,-9-i*.003,1.51,.095,1.83,68)
    const t=performance.now()
    frame()
    const submit=performance.now()-t
    if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
    else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pxl)
    if(i>=0)rows[+on].push([performance.now()-t,submit,gr.frameCalls,gr.frameTris])
  }
  return rows.map(frames=>{
   const avg=k=>frames.reduce((t,row)=>t+row[k],0)/frames.length
   const times=frames.map(f=>f[0]).sort((a,b)=>a-b)
   return {fps:1000/avg(0),mean:avg(0),median:times[23],p95:times[45],submit:avg(1),calls:avg(2),triangles:avg(3),frames}
  })
 })
 writeFileSync(dir+profile+'.json',JSON.stringify({status,metrics}))
 console.log(metrics.map(({frames,...rest})=>rest))
 }
}finally{await b.close()}
