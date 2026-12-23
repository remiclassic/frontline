import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/maple-refined/',task=process.argv[2]||'plates'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake'+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 const backend=await page.evaluate(async task=>{
  const ctx=window.benchContext
  const {T,r,scene,cam,sky,key,botanicalMaterial}=ctx

  const {LOOK}=await import('/src/render/Look.ts')
  const {library,ReviewLod,shadowProfile}=await import('/tools/maple-refined-runtime')
  ctx.VegLod=ReviewLod
  const profile=task==='mobile'?'mobile':['bench','video','stand','bake'].includes(task)?'desktop':'both'
  const lib=await library(task==='bake',profile)
  const old=await import('/tools/maple-lod-runtime')
  const original=task==='bake'?null:await old.library(false,profile)
  const geo=(id,i,mobile=false)=>(id==='before'?original:lib).geo(i,mobile)
  const material=(id,i,mobile=false)=>(id==='before'?original:lib).material(i,mobile)
  let master
  if(['audit','plates'].includes(task)){
   const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
   master=(await new GLTFLoader().loadAsync('/docs/maple-v1/Maple.glb')).scene
   master.children.forEach((mesh,j)=>{
    const g=mesh.geometry
    g.setAttribute('treeMotion',new T.BufferAttribute(new Uint8Array(g.attributes.position.count*2),2,true))
    if(!j){
     const u=g.attributes.uv
     for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i),1-u.getY(i))
     mesh.material=lib.material(0)
    }else{
     const mat=ctx.treeMat.clone();mat.side=2;mat.emissiveNode=null;mat.roughness=.96;mat.roughnessNode=null
     mesh.material=mat
     g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    }
   })
  }
  window.mapleStudy={geo,material,shadowProfile}
  key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
  LOOK.sunDir.value.copy(key.position).normalize()
  const view=new T.OrthographicCamera(-6.92,6.92,6.92,-6.92,.1,120)
  function draw(id,i,a=0,touch=false,bake=false){
   const g=geo(id,i,touch),mat=material(id,i,touch)
   if(g.userData.multi){
    const count=g.userData.maple32?32:16,cols=count/4,index=(Math.round(a*count/(2*Math.PI))+count)%count
    g.attributes.oakTile.setXY(0,index%cols,3-Math.floor(index/cols))
   }
   const mesh=new T.Mesh(g,mat)
   scene.clear();scene.background=bake?null:new T.Color(0x796960)
   scene.add(id==="master"?master:mesh,sky,key)
   if(i>=2)a=0
   const e=bake?.065:.095
   const [x,y,z,zoom]=window.closeup?[-2.1,5.8,3.8,3.4]:[0,5.45,0,1]
   view.zoom=zoom;view.updateProjectionMatrix()
   view.position.set(x+32*Math.sin(a)*Math.cos(e),y+32*Math.sin(e),z+32*Math.cos(a)*Math.cos(e))
   view.lookAt(x,y,z)
   r.render(scene,view)
   g.dispose()
  }
  const encode=(canvas,quality=.96)=>canvas.toDataURL('image/webp',quality).split(',')[1]
  window.bake=()=>{
   const atlas=document.createElement('canvas')
   atlas.width=2816;atlas.height=1408
   const ctx=atlas.getContext('2d')
   r.setClearColor(0,0);r.setSize(352,352)
   for(let j=0;j<32;j++){
    draw('v1',1,j*Math.PI/16,false,true)
    ctx.drawImage(r.domElement,j%8*352,Math.floor(j/8)*352)
   }
   const small=document.createElement('canvas')
   small.width=1408;small.height=704
   small.getContext('2d').drawImage(atlas,0,0,1408,704)
   return [encode(atlas),encode(small)]
  }
  window.show=(id,i,a,touch)=>{
   r.setSize(1000,1000)
   draw(id,i,a,touch)
   return encode(r.domElement)
  }
  window.audit=id=>{
   const N=384,canvas=document.createElement('canvas')
   canvas.width=canvas.height=N;r.setSize(N,N)
   const c=canvas.getContext('2d',{willReadFrequently:true}),rows=[]
   for(let j=0;j<64;j++){
    const masks=[],lights=[]
    for(const i of [-1,0,1,2,3,4]){
     draw(i===-1?'master':id,i===4?1:Math.max(0,i),j*Math.PI/32,i===4)
     c.drawImage(r.domElement,0,0)
     const data=c.getImageData(0,0,N,N).data,mask=new Uint8Array(N*N)
     let area=0,light=0,both=0,union=0
     const prev=i===4?masks[1]:masks[i]
     for(let k=0;k<mask.length;k++){
      const p=k*4
      if(Math.hypot(data[p]-data[0],data[p+1]-data[1],data[p+2]-data[2])>29){
       mask[k]=1;area++;light+=.213*data[p]+.715*data[p+1]+.072*data[p+2]
      }
      if(prev){both+=mask[k]&prev[k];union+=mask[k]|prev[k]}
     }
     masks.push(mask);lights.push({area,brightness:light/area,iou:prev?both/union:1})
    }
    rows.push(lights)
   }
   return rows
  }
  return r.backend.constructor.name
 },task)
 console.log(backend)
 if(task==='gpu'&&!backend.includes('WebGPU'))throw Error('WebGPU fallback')
 const save=(key,bytes)=>writeFileSync(dir+key+'.webp',Buffer.from(bytes,'base64'))
 if(task==='bake'){
  const [forest,far]=await page.evaluate(()=>window.bake())
  save('forest',forest);save('far',far)
 }else if(['bench','mobile','stand'].includes(task)){
  const data=await page.evaluate(async t=>{window.mode=t;await import('/tools/maple-refined-bench.js');return window.results},task)
  for(const [key,val] of Object.entries(data.pictures))save(key,val)
  delete data.pictures
  writeFileSync(dir+task+'.json',JSON.stringify(data,null,2))
 }else if(task==='video'){
  await (await import('./maple-refined-video.mjs')).capture(page,dir)
 }else if(task==='audit'){
  const data={}
  for(const id of ['before','v1'])data[id]=await page.evaluate(id=>window.audit(id),id)
  writeFileSync(dir+'audit.json',JSON.stringify(data))
 }else{
  if(task==='plates'){
   for(const id of ['master','before','play','mobile'])save('detail-'+id,await page.evaluate(id=>{
    window.closeup=true
    const picture=window.show(id,0,0,id==='mobile')
    window.closeup=false
    return picture
   },id))
  }
  if(task==='plates')for(const a of [0,Math.PI/2])save('master'+(a?'-side':''),await page.evaluate(a=>window.show('master',0,a,false),a))
  for(const id of task==='gpu'?['v1']:['before','v1'])for(const [j,name] of ['front','medium','forest','distant','mobile'].entries()){
   for(const a of task==='plates'?[0,Math.PI/2]:[0]){
    save(id+'-'+(task==='gpu'?'gpu-':'')+name+(a?'-side':''),await page.evaluate(args=>window.show(...args),[id,j===4?1:j,a,j===4]))
   }
  }
 }
 if(errors.length)throw Error(errors.join(' '))
}finally{await browser.close()}


