import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const master=process.argv.includes('--master')
const dir=master?'docs/oak-v3/':'docs/oak-v2/'
const b=await chromium.launch({channel:'chrome'})
const task=process.argv[2]
try{
 const p=await b.newPage()
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto('http://127.0.0.1:5792/tools/botanical.html?botanicalV2=oak'+(master?'&botanicalV3=oak':'')+(task==='bake'?'&bake':task==='gpu'?'&gpu':task==='ablate'?'&oakOnly&ablate':task==='pure'?'&oakOnly':''))
 await p.waitForFunction(()=>window.nursery)
 const shot=async(name,o={})=>{
 const bytes=await p.evaluate(opts=>window.nursery.draw(opts),{size:900,angle:0,...o})
 writeFileSync(dir+name+'.webp',Buffer.from(bytes,'base64'))
 }
 if(task==='bake'){
 const data=await p.evaluate(async()=>{
 const {T,r,scene,sky,key,botanicalMaterial}=window.benchContext
 const ironwoodOak=location.search.includes('botanicalV3')?(await import('/src/world/OakMaster')).oakMaster:(await import('/src/world/IronwoodOak')).ironwoodOak
 const {traits,habits}=await import('/src/world/BotanicalProfiles')
 const atlas=document.createElement('canvas')
 atlas.width=2048;atlas.height=1024
 const ctx=atlas.getContext('2d')
 r.setSize(256,256);r.setClearColor(0,0)
 scene.background=null
 for(let j=0;j<32;j++){
  const habit=habits[Math.floor(j/2)%8],h=9.8*traits[habit][0],d=1.02*h
  const g=ironwoodOak(0,66,j>=16,habit)
  scene.clear()
  scene.add(sky,key,new T.Mesh(g,botanicalMaterial('oak')))
  const cam=new T.OrthographicCamera(-d,d,d,-d,.1,120)
  cam.position.set(j%2?40:0,h*.5,j%2?0:40);cam.lookAt(0,h*.5,0)
  r.render(scene,cam)
  ctx.drawImage(r.domElement,(j%4+4*Math.floor(j/16))*256,Math.floor(j%16/4)*256,256,256)
  g.dispose()
 }
 const small=document.createElement('canvas')
 small.width=1024;small.height=512
 small.getContext('2d').drawImage(atlas,0,0,1024,512)
 return [atlas,small].map(c=>c.toDataURL('image/webp',.94).split(',')[1])
 })
 data.forEach((s,i)=>writeFileSync(('src/world/'+(master?'ironwood':'oak')+'-crowns-')+(i?1024:2048)+'.webp',Buffer.from(s,'base64')))
 }else if(task==='bench'||task==='pure'||task==='ablate'){
 await p.evaluate(()=>import('/tools/botanical-bench.js'))
 writeFileSync(dir+task+'.json',JSON.stringify(await p.evaluate(()=>window.results),null,2))
 }else if(task==='gpu')await shot('gpu')
 else if(task==='forest'){
 await p.evaluate(()=>import('/tools/botanical-grove.js'))
 for(const mode of ['day','night','still','wind']){
 const night=mode==='night'
 const sample=await p.evaluate(async ({night,mode})=>{
 const {scene,cam,r,key,sky}=window.benchContext
 if(night){key.color.set(0x94baff);key.intensity=1.1;sky.intensity=.46;scene.background.set(0x263357);scene.fog.color.set(0x343965)}
 const frames=[]
 const staticWind=mode==='still'
 const active=new Map()
 if(staticWind)scene.traverse(m=>{
  if(m.isInstancedMesh&&m.material.positionNode&&m.geometry.attributes.treeMotion){
   const fixed=m.material.clone()
   fixed.positionNode=null;active.set(m,m.material);m.material=fixed
  }
 })
 for(let i=0;i<120;i++){
 const z=13-i*.16
 cam.position.set(Math.sin(z*.22)*2.8,1.68+.56*Math.sin(.14*z)+Math.cos(.33*z)*.38,z)
 cam.lookAt(Math.sin((z-7)*.22)*2.8,3.7,z-7)
 const t=performance.now()
 window.oakLight.wind.value=1
 window.oakLight.breeze.value=i/60
 window.oakTrail.update(.016,cam.position)
 r.render(scene,cam)
 if(i===44)window.view=r.domElement.toDataURL('image/webp',.95).split(',')[1]
 await new Promise(requestAnimationFrame)
 frames.push(performance.now()-t)
 }
 for(const [m,mat] of active){m.material.dispose();m.material=mat}
 return [frames,window.view]
 },{night,mode})
 const name=mode
 writeFileSync(dir+name+'.webp',Buffer.from(sample[1],'base64'))
 writeFileSync(dir+name+'.json',JSON.stringify(sample[0]))
 }
 }else{
 await shot('front')
 await shot('roots',{detail:'roots',gray:true,stage:'stem'})
 await shot('skeleton',{stage:'skeleton',gray:true})
 await shot('mass',{stage:'mass',gray:true})
 if(task!=='quick'){
 for(const [name,o] of Object.entries({old:{old:true},v1:{v1:true},stem:{gray:true,stage:'stem'},clay:{gray:true},side:{angle:Math.PI/2},rear:{angle:Math.PI},branch:{detail:'branch',stage:'skeleton'},leaf:{detail:'leaf'},touch:{level:1,compact:true},autumn:{autumn:true}}))await shot(name,o)
 for(const habit of await p.evaluate(()=>window.nursery.habits))await shot(habit,{habit,size:640})
 for(let level=0;level<5;level++)await shot('level'+level,{level,size:640})
 writeFileSync(dir+'geometry.json',JSON.stringify(await p.evaluate(()=>window.nursery.stats().oak)))
 }
 }
}finally{await b.close()}
