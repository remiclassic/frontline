import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const out='output/bark-v2/'
const profile=process.env.PROFILE||'gl',mobile=profile==='mobile'
const plugin={name:'isolated-wood',enforce:'pre',transform(code,id){
 function swap(a,b){
  if(code.split(a).length!==2)throw Error('Review hook changed '+id+' '+a)
  code=code.replace(a,b)
 }
 if(id.endsWith('/world/Ironwood.js')||id.endsWith('/world/PinkWisteria.js')||id.endsWith('/world/CampMaple.js')){
  swap('function distant(map){',"function distant(map){ (window.barkMaps??=new Set()).add(map);")
 }else if(id.endsWith('/world/OakFinish.ts')){
  swap('sheets.set(sheet,map)',"sheets.set(sheet,map);if(distant)((window as any).barkMaps??=new Set()).add(map)")
 }else if(id.endsWith('/world/Orchard.ts')||id.endsWith('/world/WildDistricts.ts')){
  const orchard=id.endsWith('Orchard.ts')
  const line=orchard?'const palette=bloom[kind]':'const bark=0x744731'
  swap(line,';(a as any).barkOrigin=[x,y,z,'+(orchard?'s':'k')+'];'+line)
  const end=orchard?'export function cascade':'function bower'
  const i=code.indexOf(end),close=code.lastIndexOf('}',i)
  if(i<0||close<0)throw Error(id)
  code=code.slice(0,close)+';(a as any).barkOrigin=null;'+code.slice(close)
 }else if(id.endsWith('/render/SceneryBatch.ts')){
  swap('const geo=super.build();','const geo=super.build();geo.userData.stems=(this as any).stems;')
  swap('function copy(begin:number,end:number){',`const stems=(this as any).stems
      function copy(begin:number,end:number){
        if(stems)for(const [i,s,hex,origin] of stems)if(i>=begin&&i<end)
          (geometry.userData.stems??=[]).push([cursor+i-begin,s,hex,origin])`)
 }else if(id.endsWith('/world/Botany.ts')){
  swap('import { tri, type V3 }','import { tri as draw, type V3 }')
  code+=`
function tri(...args:Parameters<typeof draw>){
 const [g,,,,paint,shade=1]=args,start=g.col.length
 draw(...args)
 if(start!==g.col.length&&typeof paint==='number'&&![0xaa5933,0xcf8046,0xe8b780,0x335740,0x45966f,0xa76228,0xc88737,0x7c4828,0xb7cdda].includes(paint))
   if((g as any).barkOrigin)((g as any).stems??=[]).push([start/3,shade,paint,(g as any).barkOrigin])
   else ((g as any).wood??=[]).push(start/3,shade,paint)
}`
 }else if(id.endsWith('/world/Forest.ts')||id.endsWith('/world/TreeLevels.ts')){
  swap('const model=g.build();','const model=g.build();model.userData.wood=(g as any).wood;model.userData.seed=seed;return model;')
 }else if(id.endsWith('/world/TreeCache.ts')){
  swap('attributes:Object.entries','userData:g.userData,attributes:Object.entries')
  swap('if(t.index)', 'g.userData=t.userData;if(t.index)')
 }else if(id.endsWith('/world/Botanical.ts')){
  swap('const index=g.vertex(p,c,shade,',`if((tile===10||tile===11)&&!tip&&!drift&&c!==0x79843a&&c!==0xe3c570)((g as any).wood??=[]).push(g.p.length/3,shade,c)
   const index=g.vertex(p,c,shade,`)
  swap('const geo=g.build()', 'const geo=g.build();geo.userData.wood=(g as any).wood;geo.userData.seed=seed')
 }else if(id.endsWith('/world/Crownpine.ts')){
  swap('const geo=g.build()', 'const geo=g.build();geo.userData.seed=seed')
 }else return
 return code
}}
const server=await createServer({configFile:false,optimizeDeps:{entries:['play.html']},cacheDir:'node_modules/.bark-v2',logLevel:'error',plugins:[plugin],server:{host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{for(const mode of process.argv.slice(2)){
 const page=await browser.newPage({viewport:mobile?{width:960,height:420}:{width:2078,height:757},isMobile:mobile,hasTouch:mobile})
 page.on('pageerror',e=>console.log(e.message.slice(0,300)))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('unavailable'))console.log(m.text().slice(0,230))})
 await page.addInitScript(()=>{localStorage.setItem('frontline.warcamp.arrival.v1','1');let state=34831; Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)})
 const options=(profile==='gpu'?'webgpu':'webgl')+(mobile?'&touch&quality=low':'&notouch&quality=high')
 const params=mode==='live'?'&vegetation=legacy':'&sculpted&botanical=broad,birch,lilac,apple,cherry'+(mode==='seven'?'&oakV7=master':'')
 await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&bark=legacy&'+options+params,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:150000})
 const dest=out+(process.env.REPEAT?'repeat-':'')+mode+'-'+profile+'/'
 mkdirSync(dest,{recursive:true})
 const result=await page.evaluate(async()=>{
  const {gr,world,camp,terrain}=window.__game
  await gr.renderer.setAnimationLoop(null)
  camp.walker.skip();camp.close()
  const groups=world.veg.groups.filter(g=>g.meshes.length===5)
  const trees=[]
  for(const g of groups)for(let i=0;i<g.n;i++){
   const u=g.meshes[0].userData
   trees.push([u.veg,...g.mats.slice(16*i+12,16*i+15),u.ironwood?'V8':u.pinkWisteria?'Pink':u.autumnMaple?'Maple':u.botanical?'Botanical':'default'])
  }
  window.aim=async([x,z,a,d,h,aim,hour,fov=58])=>{
   const c=gr.camera,y=terrain.heightAt(x,z)
   camp.alpine.set(hour,'clear')
   c.fov=fov;c.position.set(x+d*Math.sin(a),terrain.heightAt(x+d*Math.sin(a),z+d*Math.cos(a))+h,z+d*Math.cos(a))
   c.lookAt(x,c.position.y+aim*d,z);c.updateProjectionMatrix();c.updateMatrixWorld()
   for(let i=0;i<4;i++){world.veg.update(.5,c.position,true);gr.render();await new Promise(ok=>setTimeout(ok,65))}
  }
  window.snap=()=>{gr.render();return gr.renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]}
  return {trees,maps:[...window.barkMaps??[]].map(m=>m.image?.src),backend:gr.backend}
 })
 writeFileSync(dest+'trees.json',JSON.stringify(result))
 console.log(mode,result.backend,result.trees.length,result.maps)
 const {capture}=await import('./views.mjs')
 await capture(page,dest,mode,profile)
 await page.close()
}}finally{await browser.close();await server.close()}
