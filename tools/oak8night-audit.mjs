import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v8-night/',task='stand'
const browser=await chromium.launch({channel:'chrome'})
try{
 const rows=[]
 for(const night of [true,false])for(const baseline of [true,false]){
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
 await page.goto('http://127.0.0.1:5793/tools/botanical.html?bake&oakV5=C'+(task==='gpu'?'&gpu':''))
 await page.waitForFunction(()=>window.nursery)
 const backend=await page.evaluate(async ([night,baseline])=>{
  const task="stand";window.night=night;
  // Independent render context for each lighting rig.
  const ctx=window.benchContext
  const {T,r,scene,cam,sky,key,botanicalMaterial}=ctx
  const {oakMaster}=await import('/src/world/OakMaster')
  const {LOOK}=await import('/src/render/Look.ts')
  const {library,ReviewLod}=await import('/tools/oak8night')
  ctx.VegLod=ReviewLod
  const lib=await library(task==='bake')
  const source=baseline?await (await import('/tools/oak8d-runtime')).library(false):lib
  key.position.set(-12,30,-2);key.target.position.set(0,0,-18)
  LOOK.sunDir.value.copy(key.position).normalize()
  LOOK.night.value=+night;LOOK.sunVis.value=+!night
  key.color.set(night?0xabcaff:0xffedcc);key.intensity=night?.67:3.15
  sky.color.set(night?0x7898db:0xe4f3ff);sky.groundColor.set(night?0x554470:0xc6a4a3);sky.intensity=night?.55:1.24
  const c=new T.OrthographicCamera(-6.92,6.92,6.92,-6.92,.1,120)
  const canvas=document.createElement('canvas'),N=256
  canvas.width=canvas.height=N
  const d=canvas.getContext('2d',{willReadFrequently:true})
  r.setSize(N,N);r.setClearColor(0,0);scene.background=null
  const result=[]
  for(let j=0;j<16;j++)for(const band of [1,2,3]){
   const g=source.geo(band)
   if(band>=2)g.attributes.oakTile.setXY(0,j%4,3-Math.floor(j/4))
   const a=band>=2?0:j*Math.PI/8
   c.position.set(32*Math.sin(a),7,32*Math.cos(a));c.lookAt(0,4.9,0)
   scene.clear();scene.add(sky,key,key.target,new T.Mesh(g,source.material(band)))
   r.render(scene,c)
   d.clearRect(0,0,N,N);d.drawImage(r.domElement,0,0)
   let n=0,l=0,hash=0
   const pixels=d.getImageData(0,0,N,N).data
   for(let i=0;i<pixels.length;i+=4){
    hash=Math.imul(hash^pixels[i+3],31)
    if(pixels[i+3]<200)continue
    n++;l+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]
   }
   result.push({night,j,band,baseline,luma:l/n,n,hash})
   g.dispose()
  }
  return result
 },[night,baseline])
 rows.push(...backend);await page.close()
 if(errors.length)throw Error(errors.join(' '))
 }
 writeFileSync(dir+'audit.json',JSON.stringify(rows))
 for(const night of [true,false])for(const band of [1,2,3])console.log(night,band,...[true,false].map(b=>rows.filter(x=>x.night===night&&x.band===band&&x.baseline===b).reduce((s,x)=>s+x.luma,0)/16))
}finally{await browser.close()}

