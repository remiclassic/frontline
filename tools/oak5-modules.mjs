import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v5/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('pageerror',console.error)
 await page.goto('http://127.0.0.1:5792/tools/botanical.html')
 await page.waitForFunction(()=>window.nursery)
 await page.evaluate(async()=>{
 const {T,r,scene,key,sky}=window.benchContext
 const {branchSpecimen}=await import('/src/world/OakModules')
 const {branchFinish}=await import('/src/world/OakModuleFinish')
 const {coverage}=await import('/tools/oak-coverage')
 const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 const mat=branchFinish()
 await ready
 const cam=window.benchContext.cam=new T.OrthographicCamera(-1,1,1,-1,.01,90)
 const gray=new T.MeshStandardNodeMaterial({color:0xbdbdbd,roughness:1,side:T.DoubleSide})
 gray.maskNode=mat.maskNode
 const wire=new T.MeshBasicNodeMaterial({color:0xffda92,wireframe:true,side:T.DoubleSide})
 const mask=new T.MeshBasicNodeMaterial({color:0xffffff,side:T.DoubleSide});mask.maskNode=mat.maskNode
 r.setSize(720,720)
 window.capture=async kind=>{
 const g=branchSpecimen(kind),box=g.boundingBox,center=box.getCenter(new T.Vector3())
 const radius=g.boundingSphere.radius
 cam.zoom=.91/radius;cam.updateProjectionMatrix()
 const mesh=new T.Mesh(g,mat)
 scene.clear();scene.add(key,sky,mesh)
 const images={},counts=[]
 for(const [view,azimuth,elevation] of [['front',.23,.42],['rear',3.37,.31],['top',0,1.569],['under',-.2,-.96],['side',1.57,.14],['neutral',.23,.42],['clay',.23,.42],['wire',.23,.42],['mask',.23,.42]]){
 const neutral=view==='neutral'||view==='clay'
 key.intensity=neutral?1.45:3.15;sky.intensity=neutral?1.85:1.24
 key.color.set(neutral?0xffffff:0xffedcc)
 key.position.set(-9,10,5)
 cam.position.copy(center).add(new T.Vector3(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation)).multiplyScalar(10))
 cam.lookAt(center);cam.updateMatrixWorld()
 mesh.material=({clay:gray,mask,wire})[view]??mat
 scene.background=new T.Color(view==='mask'?0x101a1f:0x75665b)
 r.render(scene,cam)
 images[view]=r.domElement.toDataURL('image/webp',.95).split(',')[1]
 if(counts.length<5){
  const raw=await coverage([mesh]),cut=await coverage([mesh],true)
  counts.push({view,raw,cut})
 }
 }
 return {images,counts,triangles:g.index.count/3,compact:branchSpecimen(kind,true).index.count/3}
 }
 })
 const rows=[]
 for(let i=0;i<6;i++){
 const {images,...data}=await page.evaluate(i=>window.capture(i),i)
 for(const [view,bytes] of Object.entries(images))writeFileSync(dir+'mod'+i+'-'+view+'.webp',Buffer.from(bytes,'base64'))
 rows.push(data)
 }
 writeFileSync(dir+'modules.json',JSON.stringify(rows,null,2))
}finally{await browser.close()}
