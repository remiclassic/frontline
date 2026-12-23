import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const five=true
const variants=['7']
const dir=five?'docs/oak-v7/':'docs/oak-v4/'
const browser=await chromium.launch({channel:'chrome'})
const [task='quick']=process.argv.slice(2)
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5792/tools/botanical.html?oakV4=B&bake'+(five?'&oakV5=B':'')+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 if(five&&task==='gpu'){
  const backend=await page.evaluate(()=>window.benchContext.r.backend.constructor.name)
  console.log(backend)
  if(!backend.includes('WebGPU'))throw Error('WebGPU unavailable')
 }
 await page.evaluate(async()=>{
 const {T,r,scene,cam,sky,key,botanicalMaterial,botanical,treeLevels,treeMat,plantLevels}=window.benchContext
 const {oakMaster}=await import('/src/world/OakMaster')
 const {LOOK}=await import('/src/render/Look')
 const {dressOak}=await import('/tools/oak6-ground')
 const {habits,traits}=await import('/src/world/BotanicalProfiles')
 const {coverage}=await import('/tools/oak-coverage')
 const five=location.search.includes('oakV5')
 window.five=five
 const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 for(const code of [true,'v3','A','B','C',...(five?['5A','5C','6','7']:[])])for(const compact of [false,true])for(const level of [0,2])botanicalMaterial('oak',level,compact,code)
 if(five)for(const species of ['broad','birch','maple','pine','fir','wisteria','cedar']){
  for(const level of [0,1,2,3,4])botanicalMaterial(species,level,false,false)
 }
 await ready
 const geo=(id,level=0,habit='mature',fall=false,study={})=>id==='old'?treeLevels('oak',false,66)[0]:id==='v2'?plantLevels('oak',66,fall,false,habit,false,true)[level]:oakMaster(level,66,fall,habit,undefined,id==='v3'?undefined:id,study)
 const material=(id,level=0,compact=false)=>id==='old'?treeMat:botanicalMaterial('oak',level,compact,id==='v2'?true:id)
 key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
 LOOK.sunDir.value.copy(key.position).normalize()
 const ortho=new T.OrthographicCamera(-6.92,6.92,6.92,-6.92,.1,120)
 const out=()=>r.domElement.toDataURL('image/webp',.96).split(',')[1]
 window.bake=id=>{
  const atlas=document.createElement('canvas')
  atlas.width=2048;atlas.height=1024
  const ctx=atlas.getContext('2d')
  scene.background=null
  r.setClearColor(0,0);r.setSize(256,256)
  for(let j=0;j<32;j++){
   const habit=habits[Math.floor(j/2)%8],h=9.8*traits[habit][0],d=1.02*h
   const g=geo(id,1,habit,j>=16)
   scene.clear();scene.add(sky,key,new T.Mesh(g,material(id)))
   const view=new T.OrthographicCamera(-d,d,d,-d,.1,120)
   view.position.set(j%2?40:0,h*.5+1.65,j%2?0:40);view.lookAt(0,h*.5,0)
   r.render(scene,view)
   ctx.drawImage(r.domElement,(j%4+4*Math.floor(j/16))*256,Math.floor(j%16/4)*256,256,256)
   g.dispose()
  }
  const small=document.createElement('canvas')
  small.width=1024;small.height=512
  small.getContext('2d').drawImage(atlas,0,0,1024,512)
  return [atlas,small].map(c=>c.toDataURL('image/webp',.95).split(',')[1])
 }
 window.plate=async(id,name)=>{
  const mobile=name==='mobile',level=mobile||name==='medium'?1:name==='forest'?2:name==='distant'?3:0
  const family=name.startsWith('family')?Number(name.at(-1)):undefined
  const g=geo(id,level,'mature',false,{[name]:true,family})
  if(family!==undefined)g.setDrawRange(g.userData.stages.skeleton,g.index.count-g.userData.stages.skeleton)
  const mat=material(name==='composition'?'5C':id,level,mobile)
  key.intensity=name==='neutral'?1.32:3.15;sky.intensity=name==='neutral'?2:1.24
  const mesh=new T.Mesh(g,mat)
  const h=g.boundingBox.max.y
  mesh.scale.setScalar(9.8/h)
  const angle=({side:Math.PI/2,rear:Math.PI,quarter:.73,leaves:-.18})[name]??0
  const elevation=({top:1.569,under:-.55,roots:.3,bed:.17})[name]??.095
  const [x,y,z,zoom]=({leaves:[-2,6.61,2.12,3.42],roots:[0,.92,0,2.24],bark:[.22,2.16,.38,4.2],fork:[-.5,3.92,.06,2.84]})[name]??[0,4.9,0,1]
  const target=new T.Vector3(x,y,z)
  if(family!==undefined)target.set(...[[-4,4.4,.5],[3.6,5.2,0],[-1,6,-3],[-2.6,6.3,1],[2,7.1,-1],[-.35,8,0]][family])
  const view=ortho
  view.zoom=family===undefined?zoom:family===4?1.37:1.54;view.updateProjectionMatrix()
  view.position.copy(target).add(new T.Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(32))
  view.lookAt(target)
  scene.clear();scene.background=new T.Color(0x796960)
  scene.add(mesh,sky,key)
  const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshBasicMaterial({color:0x796960}))
  ground.rotation.x=-Math.PI/2
  if(name!=='under'&&family===undefined)scene.add(ground)
  if(name==='bed')dressOak(T,scene)
  if(name==='fork'||name==='stem')g.setDrawRange(0,g.userData.stages.skeleton)
  if(name==='wire')mesh.material=new T.MeshBasicNodeMaterial({color:0xf5dc9e,wireframe:true})
  if(name==='clay'||name==='stem'){
   mesh.material=new T.MeshStandardNodeMaterial({color:0xaeaaa4,roughness:1})
   mesh.material.maskNode=mat.maskNode
  }
  r.setSize(1000,1000)
  if(name==='heat'){
   scene.remove(ground)
   const ink=new T.MeshBasicNodeMaterial({color:new T.Color().setRGB(1/255,0,0),transparent:true,side:mat.side,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false})
   ink.forceSinglePass=true;ink.maskNode=mat.maskNode;mesh.material=ink
   const rt=new T.RenderTarget(1000,1000)
   scene.background=new T.Color(0)
   r.setRenderTarget(rt);r.render(scene,view);r.setRenderTarget(null)
   const values=await r.readRenderTargetPixelsAsync(rt,0,0,1000,1000)
   const surface=document.createElement('canvas')
   surface.width=surface.height=1000
   const ctx=surface.getContext('2d'),img=ctx.createImageData(1000,1000)
   const ramp=[[16,27,31],[32,119,128],[69,179,145],[189,210,100],[252,194,79],[239,112,61],[226,52,67],[245,126,198],[255,237,249]]
   for(let i=0;i<1e6;i++){
    const value=values[i*4],dest=(999-Math.floor(i/1000))*1000+i%1000
    img.data.set([...ramp[Math.min(value,8)],255],dest*4)
   }
   ctx.putImageData(img,0,0);rt.dispose();g.dispose();ink.dispose()
   return surface.toDataURL('image/webp',.97).split(',')[1]
  }
  r.render(scene,view)
  const result=out()
  g.dispose();ground.geometry.dispose();ground.material.dispose()
  if(mesh.material!==mat)mesh.material.dispose()
  return result
 }
 window.oakStudy={geo,material}
 })
 const save=(name,data)=>writeFileSync(dir+name+'.webp',Buffer.from(data,'base64'))
 if(task==='video'){
  await (await import('./oak7-video.mjs')).capture(page,dir)
 }else if(task==='area'){
  const stats=await page.evaluate(async()=>{
   const {T,r,scene}=window.benchContext
   const {geo,material}=window.oakStudy
   const cam=new T.OrthographicCamera(-7,7,7,-7,.1,90)
   const rt=new T.RenderTarget(640,640)
   scene.background=new T.Color(0)
   const sets={}
   for(const id of ['6','7'])for(let family=-1;family<6;family++){
    const g=geo(id,0,'mature',false,family<0?{}:{family}),source=material(id),m=new T.MeshBasicNodeMaterial({color:0xffffff,side:source.side})
    m.maskNode=source.maskNode
    const start=g.userData.stages.skeleton
    g.setDrawRange(start,g.index.count-start)
    const canopy=new T.Mesh(g,m)
    scene.clear();scene.add(canopy)
    const pixels=[],heights=[]
    for(let j=0;j<9;j++){
     const a=j*Math.PI/4
     cam.position.set(32*Math.sin(a),j===8?37:7,32*Math.cos(a))
     if(j===8)cam.position.z=.02
     cam.lookAt(0,5,0)
     r.setRenderTarget(rt);r.render(scene,cam);r.setRenderTarget(null)
     const data=await r.readRenderTargetPixelsAsync(rt,0,0,640,640)
     let count=0,lo=640,hi=0
     for(let i=0;i<data.length;i+=4)if(data[i]){count++;lo=Math.min(lo,Math.floor(i/2560));hi=Math.max(hi,Math.floor(i/2560))}
     heights.push(hi-lo+1)
     pixels.push(count)
    }
    sets[family<0?id:id+"-"+family]={heights,pixels,mean:pixels.slice(0,8).reduce((a,b)=>a+b)/8,top:pixels[8],triangles:g.index.count/3}
    m.dispose();g.dispose()
   }
   rt.dispose()
   return sets
  })
  writeFileSync(dir+'area.json',JSON.stringify(stats,null,2))
 }else if(task==='bake')for(const id of variants){
  const sheets=await page.evaluate(id=>window.bake(id),id)
  sheets.forEach((bytes,i)=>writeFileSync('src/world/'+'oak7'+'-'+(i?1024:2048)+'.webp',Buffer.from(bytes,'base64')))
 }else if(task==='probe'||task==='bench'||task==='trial'||task==='stand'){
  const stats=await page.evaluate(async task=>{window.mode=task;await import('/tools/oak7-bench.js');return window.results},task)
  for(const [name,bytes] of Object.entries(stats.pictures))save(name,bytes)
  delete stats.pictures
  writeFileSync(dir+task+'.json',JSON.stringify(stats,null,2))
 }else{
  for(const id of task==='quick'?['7']:['old','C','5C','6','7']){
   const views=!['6','7'].includes(id)?['front']:task==='quick'?['front','volume','paint','groups','rear','side','under','medium']:task==='gpu'?['front']:['front','side','rear','quarter','top','under','leaves','bark','fork','roots','bed','mobile','distant','wire','heat','clay','stem','volume','paint','groups','medium','forest','neutral',...Array.from({length:6},(_,i)=>'family'+i)]
   for(const name of views)save(id+'-'+(task==='gpu'?'gpu-'+name:name),await page.evaluate(([id,name])=>window.plate(id,name),[id,name]))
  }
 }
 if(errors.length)throw Error('Browser errors '+errors.length)
}finally{await browser.close()}

