// Paired renderer check. Intercept source colors only on the test server.
// No alternate meshes or live game settings are required.
import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const server=await createServer({configFile:false,logLevel:'error',server:{host:'127.0.0.1',watch:null,hmr:false},
 cacheDir:'node_modules/.wood-benchmark',optimizeDeps:{entries:['play.html']},
 plugins:[{name:'measure-wood',enforce:'pre',transform(code,id){
  if(id.endsWith('/world/WoodlandBark.ts'))return code
   .replace('const pine=type===', 'window.originals.set(g,c.array.slice());const pine=type===')
   .replace('pending.delete(model);','window.originals.set(model,model.attributes.color.array.slice());pending.delete(model);')
  if(id.endsWith('/world/Ironwood.js')||id.endsWith('/world/PinkWisteria.js'))return code.replace('function distant(map){','function distant(map){window.portraits.add(map);')
 }}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const profile of process.argv.slice(2)){
  const mobile=profile==='mobile'
  const page=await browser.newPage({viewport:mobile?{width:960,height:420}:{width:2078,height:757},hasTouch:mobile,isMobile:mobile})
  await page.addInitScript(()=>{
   window.originals=new WeakMap();window.portraits=new Set()
   localStorage.setItem('frontline.warcamp.arrival.v1','1')
   let n=34831;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  })
  page.on('pageerror',e=>console.log(e.message.slice(0,200)))
  const flags=(profile==='gpu'?'webgpu':'webgl')+(mobile?'&touch&quality=low':'&notouch&quality=high')
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&bark=woodland&'+flags,{waitUntil:'commit'})
  await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:180000})
  const stats=await page.evaluate(async()=>{
   const {gr,world,terrain,camp}=window.__game,c=gr.camera,r=gr.renderer
   await r.setAnimationLoop(null);camp.walker.skip();camp.close()
   const edits=[],seen=new Set(),species=new Set()
   for(const group of world.veg.groups)for(const m of group.meshes){
    const geo=m.geometry
    if(seen.has(geo)||!originals.has(geo))continue
    seen.add(geo);species.add(m.userData.veg)
    const color=geo.attributes.color,old=originals.get(geo),current=color.array.slice()
    edits.push(legacy=>{color.array.set(legacy?old:current);color.needsUpdate=true})
   }
   for(const map of portraits){
    const current=map.image,old=new Image()
    old.src=current.src.replace('-woodland.webp','.webp')
    await old.decode()
    edits.push(legacy=>{map.image=legacy?old:current;map.needsUpdate=true})
   }
   if(!species.has('oak')||!species.has('maple')||!species.has('crownpine')||!portraits.size)throw Error('missing controls')
   const x=-92.3,z=-16.7,a=1.45,d=12,px=x+d*Math.sin(a),pz=z+d*Math.cos(a)
   camp.alpine.set(13.4,'clear')
   c.fov=62;c.position.set(px,terrain.heightAt(px,pz)+1.65,pz)
   c.lookAt(x,c.position.y+.14*d,z);c.updateProjectionMatrix();c.updateMatrixWorld()
   for(let i=0;i<8;i++){world.veg.update(.5,c.position,true);(gr.renderer._nodes.nodeFrame.update(),gr.render());await new Promise(ok=>setTimeout(ok,120))}
   const gl=r.backend.gl,pxl=new Uint8Array(4)
   async function flush(){
    if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
    else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pxl)
   }
   const results={backend:gr.backend,species:[...species],portraits:portraits.size,frames:[],legacy:[],woodland:[]}
   const touch=matchMedia("(pointer:coarse)").matches, batch=touch?48:16, warmup=touch?7:2
   for(let round=0;round<12+warmup;round++)for(const legacy of round%2?[false,true]:[true,false]){
    for(const apply of edits)apply(legacy)
    for(let i=0;i<3;i++)(gr.renderer._nodes.nodeFrame.update(),gr.render())
    await flush()
    const start=performance.now()
    for(let i=0;i<batch;i++)(gr.renderer._nodes.nodeFrame.update(),gr.render())
    await flush()
    if(round>=warmup){
     results[legacy?'legacy':'woodland'].push((performance.now()-start)/batch)
     if(gr.frameCalls<10)throw Error("Scene pass skipped");results.frames.push([gr.frameCalls,gr.frameTris,r.info.memory.texturesSize])
    }
   }
   return results
  })
  console.log(profile,stats.backend,stats.species,stats.legacy,stats.woodland)
  writeFileSync('output/bark-v21/paired-'+profile+'.json',JSON.stringify(stats))
  await page.close()
 }
}finally{await browser.close();await server.close()}



