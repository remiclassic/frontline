import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v3/'
const b=await chromium.launch({channel:'chrome'})
const task=process.argv[2]
try{
 const p=await b.newPage()
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto('http://127.0.0.1:5792/tools/botanical.html?botanicalV2=oak&botanicalV3=oak'+(task==='gpu'?'&gpu':''))
 await p.waitForFunction(()=>window.nursery)
 await p.evaluate(async()=>{
 const {T,r,scene,cam,key,sky}=window.benchContext
 const {dressOak}=await import('/tools/oak-plinth.js')
 const {oakMaster}=await import('/src/world/OakMaster')
 const {oakFinish}=await import('/src/world/OakFinish')
 const {LOOK}=await import('/src/render/Look')
 const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 oakFinish(0,true);oakFinish(0);oakFinish(3,true);oakFinish(3)
 await ready
 window.oakShot=({plan,base=false,habit='mature',level=0,angle=0,high=.103,stage,gray,detail,mobile=false,autumn=false,size=900})=>{
 scene.clear()
 scene.background=new T.Color(0x73645b)
 key.position.set(-9,9,4);key.intensity=3.22;sky.intensity=1.03
 LOOK.sunDir.value.copy(key.position).normalize()
 const g=oakMaster(level,66,autumn,habit,plan)
 const m=oakFinish(level,mobile)
 const mat=gray?new T.MeshStandardNodeMaterial({color:0xb0aeab,roughness:1,side:T.DoubleSide}):m
 if(gray)mat.maskNode=m.maskNode
 g.setDrawRange(0,g.userData.stages?.[stage]??Infinity)
 const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({color:0x73645b}))
 floor.rotation.x=-Math.PI/2
 scene.add(key,sky,floor,new T.Mesh(g,mat))
 if(base)dressOak(T,scene)
 const box=oakMaster(0,66,autumn,habit,plan).boundingBox
 const center=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3())
 const [x,y,z,d]=({roots:[0,1,0,11.3],branch:[-.38,3.82,.3,7.7],bark:[.1,1.94,.5,5.3],leaf:[-1.8,6.43,2.52,6.7],stem:[0,4.35,0,18.72]})[detail]??[...center.toArray(),Math.max(sz.x,sz.y,sz.z)*2.23]
 const target=new T.Vector3(x,y,z)
 cam.position.copy(target).add(new T.Vector3(Math.sin(angle)*d,high*d,Math.cos(angle)*d).setLength(d))
 cam.lookAt(target)
 cam.zoom=1
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 if(!detail){
  // Fit the projected near mesh once so the distant levels retain its scale.
  const near=level?oakMaster(0,66,autumn,habit,plan):g
  const point=new T.Vector3(),bounds=new T.Box2()
  const attr=near.attributes.position
  for(let i=0;i<attr.count;i++){
   point.fromBufferAttribute(attr,i)
   if(point.y<0)continue
   point.project(cam)
   bounds.expandByPoint(new T.Vector2(point.x,point.y))
  }
  const extent=bounds.getSize(new T.Vector2()),offset=bounds.getCenter(new T.Vector2())
  cam.zoom=Math.min(base?1.04:1.26,(base?1.72:1.89)/Math.max(extent.x,extent.y))
  const shift=new T.Vector3(offset.x,offset.y,target.clone().project(cam).z).unproject(cam).sub(target)
  cam.position.add(shift)
  cam.updateProjectionMatrix()
  if(level)near.dispose()
 }
 r.setSize(size,size);r.render(scene,cam)
 return r.domElement.toDataURL('image/webp',.96).split(',')[1]
 }
 })
 const snap=async(name,opts)=>writeFileSync(dir+name+'.webp',Buffer.from(await p.evaluate(o=>window.oakShot(o),opts),'base64'))
 if(task==='gpu')await snap('gpu',{})
 else{
 for(const [name,opts] of Object.entries({stem:{gray:true,stage:'stem',detail:'stem'},skeleton:{gray:true,stage:'skeleton'},roots:{gray:true,stage:'stem',detail:'roots',high:.34},branch:{detail:'branch',stage:'skeleton'},bark:{detail:'bark',stage:'stem'}}))await snap(name,opts)
 for(const plan of ['woodland','forest','ornamental'])await snap(plan,{plan})
 for(const [name,opts] of Object.entries({front:{},presentation:{base:true,high:.135},side:{angle:Math.PI/2},rear:{angle:Math.PI},overhead:{high:34},clay:{gray:true},leaf:{detail:'leaf'},touch:{mobile:true,level:1},autumn:{autumn:true}}))await snap(name,opts)
 for(const habit of await p.evaluate(()=>window.nursery.habits))await snap(habit,{habit,size:640})
 for(let level=0;level<5;level++)await snap('level'+level,{level,size:640})
 writeFileSync(dir+'geometry.json',JSON.stringify(await p.evaluate(()=>window.nursery.stats().oak)))
 }
}finally{await b.close()}
