import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-c/'
const browser=await chromium.launch({channel:'chrome'})
const [task='quick']=process.argv.slice(2)
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake'+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 if(task==='gpu'){
  const backend=await page.evaluate(()=>window.benchContext.r.backend.constructor.name)
  console.log(backend)
  if(!backend.includes('WebGPU'))throw Error('WebGPU unavailable')
 }
 await page.evaluate(async()=>{
 const {T,r,scene,cam,sky,key,botanicalMaterial,botanical,treeLevels,treeMat,plantLevels}=window.benchContext
 const {oakMaster}=await import('/src/world/OakMaster')
 const {LOOK}=await import('/src/render/Look')
 const {dressOak}=await import('/tools/oak6-ground')
 const {oakMaster:stageB}=await import('/src/world/OakMaster.ts?stageB')
 const {sockets}=await import('/tools/oak8-crown.js')
 const {finishMaster}=await import('/tools/oak8c-finish')
 const {paintAtlas}=await import('/tools/oak8c-atlas')
 const {paintedMaster}=await import('/tools/oak8c-paint')
 const surface=await paintAtlas()
 window.sheet=()=>surface.toDataURL().split(',')[1]
 const {masterPaint}=await import('/tools/oak8-paint')
 const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 const paint=paintedMaster(surface),old=masterPaint()
 await ready
 const approved=stageB(0,66,false,'mature',undefined,'7')
 const built=finishMaster(approved)
 for(const key of ['index','position','uv','treeMotion']){
  const get=g=>key==='index'?g.index.array:g.attributes[key].array
  const a=get(approved),b=get(built)
  if(a.length!==b.length||!a.every((v,i)=>b[i]===v))throw Error('Stage B changed '+key)
 }
 if(sockets.length!==39)throw Error('Missing module sockets')
 window.meshData=()=>{
  const g=built,a=g.attributes
  const vertices=Array.from({length:a.position.count},(_,i)=>['position','normal','color','uv'].flatMap(k=>new T.Vector3().fromBufferAttribute(a[k],i).toArray().slice(0,a[k].itemSize)))
  return {vertices,faces:Array.from(g.index.array),sockets,stages:g.userData.stages,bounds:g.boundingBox}
 }
 key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
 LOOK.sunDir.value.copy(key.position).normalize()
 const ortho=new T.OrthographicCamera(-6.92,6.92,6.92,-6.92,.1,120)
 const out=()=>r.domElement.toDataURL('image/webp',.96).split(',')[1]
 window.plate=async(id,name)=>{
  const g=(id==='B'?approved:built).clone()
  const mat=id==='B'?old:paint
  const family=undefined
  key.intensity=name==='neutral'?1.32:3.15;sky.intensity=name==='neutral'?2:1.24
  const mesh=new T.Mesh(g,mat)
  const h=g.boundingBox.max.y
  mesh.scale.setScalar(9.8/h)
  const angle=({side:Math.PI/2,rear:Math.PI,quarter:.73,leaves:-.18})[name]??0
  const elevation=({top:1.569,under:-.55,roots:.3,bed:.17})[name]??.095
  const [x,y,z,zoom]=({leaves:[-2,6.61,2.12,3.42],roots:[0,.92,0,2.24],bark:[.22,2.16,.38,4.2],junction:[-.35,3.85,.06,2.7],summit:[.13,8.1,.11,3.25],fork:[-.5,3.92,.06,2.84]})[name]??[0,4.9,0,1]
  const target=new T.Vector3(x,y,z)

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
   mesh.material.side=T.DoubleSide;mesh.material.maskNode=mat.maskNode
  }
  r.setSize(1440,1440)
  r.render(scene,view)
  const result=out()
  g.dispose();ground.geometry.dispose();ground.material.dispose()
  if(mesh.material!==mat)mesh.material.dispose()
  return result
 }
 })
 if(task!=='gpu')writeFileSync(dir+'paint.png',Buffer.from(await page.evaluate(()=>window.sheet()),'base64'))
 const data=await page.evaluate(()=>window.meshData())
 console.log(data.bounds,data.faces.length/3)
 writeFileSync('tmp/oak8c-tree.json',JSON.stringify(data))
 for(const id of task==='all'?['B','C']:['C']){
  const views=task==='quick'?['front','leaves','junction','bed','neutral']:task==='gpu'?['gpu']:['front','side','rear','quarter','top','under','leaves','roots','fork','junction','summit','bed','wire','clay','stem','neutral']
  for(const view of views){
   const bytes=await page.evaluate(([id,v])=>window.plate(id,v),[id,view])
   writeFileSync(dir+id+'-'+view+'.webp',Buffer.from(bytes,'base64'))
  }
 }
 if(errors.length)throw Error(errors.join(' '))
}finally{await browser.close()}
