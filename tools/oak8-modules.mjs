import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8/'
const gpu=process.argv.includes("--gpu")
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('pageerror',err=>{throw err})
 await page.goto('http://127.0.0.1:5792/tools/botanical.html'+(gpu?'?gpu':''))
 await page.waitForFunction(()=>window.nursery)
 if(gpu&&!(await page.evaluate(()=>window.benchContext.r.backend.constructor.name.includes('WebGPU'))))throw Error('WebGPU unavailable')
 await page.evaluate(async()=>{
 const {T,r,scene,key,sky}=window.benchContext
 const {masterSpecimen}=await import('/src/world/OakMasterModules')
 const {PaintedMesh}=await import('/src/world/Crownpine')
 const {placeBranch}=await import('/src/world/OakModules')
 const {branchFinish}=await import('/src/world/OakModuleFinish')
 const {coverage}=await import('/tools/oak-coverage')
 const {masterPaint}=await import('/tools/oak8-paint')
 const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 const prev=branchFinish(false,true)
 const mat=masterPaint()
 await ready
 const cam=window.benchContext.cam=new T.OrthographicCamera(-1,1,1,-1,.01,90)
 const gray=new T.MeshStandardNodeMaterial({color:0xbdbdbd,roughness:1,side:T.DoubleSide})
 gray.maskNode=mat.maskNode
 const colors=new T.MeshStandardNodeMaterial({roughness:1,vertexColors:true,side:T.DoubleSide})
 colors.maskNode=mat.maskNode
 const wire=new T.MeshBasicNodeMaterial({color:0xffda92,wireframe:true,side:T.DoubleSide})
 const mask=new T.MeshBasicNodeMaterial({color:0xffffff,side:T.DoubleSide});mask.maskNode=mat.maskNode
 r.setSize(1280,1280)
 window.capture=async kind=>{
 const g=masterSpecimen(kind)
 const old=new PaintedMesh()
 placeBranch(old,[3,2,1,5,0,4][kind],new T.Vector3(),Math.PI/2,.12,1,0,0,false,false,true,-1,true,true,true)
 const prior=old.build()
 const box=g.boundingBox,center=box.getCenter(new T.Vector3())
 const radius=g.boundingSphere.radius
 cam.zoom=.96/radius;cam.updateProjectionMatrix()
 const mesh=new T.Mesh(g,mat)
 scene.clear();scene.add(key,sky,mesh)
 const images={},counts=[]
 for(const [view,azimuth,elevation] of [['front',.23,.42],['rear',3.37,.31],['top',0,1.569],['under',-.2,-.96],['side',1.57,.14],['neutral',.23,.42],['clay',.23,.42],['wire',.23,.42],['mask',.23,.42],['stem',.23,.42],['solid',.23,.42],['old',.23,.42],['oldSide',1.57,.14],['pigment',.23,.42],['threeQuarter',.86,.27],['oldNeutral',.23,.42],['oldScale',.23,.42],['newScale',.23,.42]]){
 const baseline=view.startsWith('old')
 mesh.geometry=baseline?prior:g
 const target=mesh.geometry.boundingBox.getCenter(new T.Vector3())
 cam.zoom=.96/(view.endsWith('Scale')?Math.max(g.boundingSphere.radius,prior.boundingSphere.radius):mesh.geometry.boundingSphere.radius)
 cam.updateProjectionMatrix()
 g.setDrawRange(0,view==='stem'?g.userData.stem:view==='solid'?g.userData.ranges[1].start:g.index.count)
 const neutral=view==='neutral'||view==='oldNeutral'||view==='clay'
 key.intensity=neutral?1.45:3.15;sky.intensity=neutral?1.85:1.24
 key.color.set(neutral?0xffffff:0xffedcc)
 key.position.set(-9,10,5)
 cam.position.copy(target).add(new T.Vector3(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation)).multiplyScalar(10))
 cam.lookAt(target);cam.updateMatrixWorld()
 mesh.material=baseline?prev:({clay:gray,mask,wire,pigment:colors})[view]??mat
 scene.background=new T.Color(view==='mask'?0x101a1f:0x75665b)
 r.render(scene,cam)
 images[view]=r.domElement.toDataURL('image/webp',.95).split(',')[1]
 if(counts.length<5){
  const raw=await coverage([mesh]),cut=await coverage([mesh],true)
  counts.push({view,raw,cut})
 }
 }
 return {images,counts,triangles:g.index.count/3,name:g.name,stem:g.userData.stem/3,oldTriangles:prior.index.count/3,ranges:g.userData.ranges,size:box.getSize(new T.Vector3()).toArray(),prior:prior.boundingBox.getSize(new T.Vector3()).toArray()}
 }
 })
 const rows=[]
 for(let i=0;i<6;i++){
 console.log(i)
 const {images,...data}=await page.evaluate(i=>window.capture(i),i)
 for(const [view,bytes] of Object.entries(images))if(!gpu||view==='front')writeFileSync(dir+'mod'+i+'-'+(gpu?'gpu':view)+'.webp',Buffer.from(bytes,'base64'))
 rows.push(data)
 }
 if(!gpu)writeFileSync(dir+'modules.json',JSON.stringify(rows,null,2))
}finally{await browser.close()}

