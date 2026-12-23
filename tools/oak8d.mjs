import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-d/',task=process.argv[2]||'plates'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake&oakV5=C'+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 const backend=await page.evaluate(async task=>{
  const ctx=window.benchContext
  const {T,r,scene,cam,sky,key,botanicalMaterial}=ctx
  const {oakMaster}=await import('/src/world/OakMaster')
  const {LOOK}=await import('/src/render/Look')
  const {library,ReviewLod}=await import('/tools/oak8d-runtime')
  ctx.VegLod=ReviewLod
  const lib=await library(task==='bake')
  const ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
  for(const compact of [false,true])for(const i of [0,1,2,3,4]){
   botanicalMaterial('oak',i,compact,'7')
   for(const id of ['broad','birch','maple','pine','fir','wisteria','cedar'])botanicalMaterial(id,i,compact,false)
  }
  await ready
  const geo=(id,i,mobile=false)=>id==='7'?oakMaster(i,66,false,'mature',undefined,'7'):lib.geo(i,mobile)
  const material=(id,i,mobile=false)=>id==='7'?botanicalMaterial('oak',i,mobile,'7'):lib.material(i,mobile)
  window.oakStudy={geo,material}
  key.position.set(-9,10,5);key.intensity=3.15;sky.intensity=1.24
  LOOK.sunDir.value.copy(key.position).normalize()
  const view=new T.OrthographicCamera(-6.92,6.92,6.92,-6.92,.1,120)
  function draw(id,i,a=0,touch=false,bake=false){
   const g=geo(id,i,touch),mat=material(id,i,touch)
   if(g.userData.multi){
    const index=(Math.round(a*8/Math.PI)+16)%16
    g.attributes.oakTile.setXY(0,index%4,3-Math.floor(index/4))
   }
   const mesh=new T.Mesh(g,mat)
   scene.clear();scene.background=bake?null:new T.Color(0x796960)
   scene.add(mesh,sky,key)
   if(i>=2)a=0
   const e=bake?.065:.095
   view.position.set(32*Math.sin(a)*Math.cos(e),4.9+32*Math.sin(e),32*Math.cos(a)*Math.cos(e))
   view.lookAt(0,4.9,0)
   r.render(scene,view)
   g.dispose()
  }
  const encode=(canvas,quality=.96)=>canvas.toDataURL('image/webp',quality).split(',')[1]
  window.bake=()=>{
   const atlas=document.createElement('canvas')
   atlas.width=atlas.height=2048
   const ctx=atlas.getContext('2d')
   r.setClearColor(0,0);r.setSize(512,512)
   for(let j=0;j<16;j++){
    draw('8',1,j*Math.PI/8,false,true)
    ctx.drawImage(r.domElement,j%4*512,Math.floor(j/4)*512)
   }
   const small=document.createElement('canvas')
   small.width=small.height=1024
   small.getContext('2d').drawImage(atlas,0,0,1024,1024)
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
   for(let j=0;j<32;j++){
    const masks=[],lights=[]
    for(const i of [0,1,2,3,4]){
     draw(id,i===4?1:i,j*Math.PI/16,i===4)
     c.drawImage(r.domElement,0,0)
     const data=c.getImageData(0,0,N,N).data,mask=new Uint8Array(N*N)
     let area=0,light=0,both=0,union=0
     const prev=i===4?masks[0]:masks[i-1]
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
  const data=await page.evaluate(async t=>{window.mode=t;await import('/tools/oak8d-bench.js');return window.results},task)
  for(const [key,val] of Object.entries(data.pictures))save(key,val)
  delete data.pictures
  writeFileSync(dir+task+'.json',JSON.stringify(data,null,2))
 }else if(task==='video'){
  await (await import('./oak8d-video.mjs')).capture(page,dir)
 }else if(task==='audit'){
  const data={}
  for(const id of ['7','8'])data[id]=await page.evaluate(id=>window.audit(id),id)
  writeFileSync(dir+'audit.json',JSON.stringify(data))
 }else{
  for(const id of task==='gpu'?['8']:['7','8'])for(const [j,name] of ['front','medium','forest','distant','mobile'].entries()){
   for(const a of task==='plates'?[0,Math.PI/2]:[0]){
    save(id+'-'+(task==='gpu'?'gpu-':'')+name+(a?'-side':''),await page.evaluate(args=>window.show(...args),[id,j===4?1:j,a,j===4]))
   }
  }
 }
 if(errors.length)throw Error(errors.join(' '))
}finally{await browser.close()}
