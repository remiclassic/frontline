import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='output/west-wood/'
mkdirSync(dir,{recursive:true})
const server=await createServer({configFile:false,logLevel:'error',server:{host:'127.0.0.1',watch:null,hmr:false},cacheDir:'node_modules/.grove-movies',optimizeDeps:{entries:['play.html']}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disk-cache-size=1048576','--disable-gpu-shader-disk-cache']})
try{
 for(const id of process.argv.slice(2)){
  const mobile=id.includes('mobile'),video=id.endsWith('walk'),mode=id[0],gpu=id.includes('gpu')
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1152,height:768},hasTouch:mobile,isMobile:mobile})
  try{
  await page.addInitScript(()=>{
   localStorage.setItem('frontline.warcamp.arrival.v1','1')
   let n=34831;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  })
  page.on('pageerror',e=>console.log(e.message.slice(0,250)))
  const flags=(gpu?'webgpu':'webgl')+(mobile?'&touch&quality=low':'&notouch&quality=high')
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm&grove='+(id==='walk'?'B':mode)+'&'+flags,{waitUntil:'commit'})
  await page.waitForFunction(()=>window.__game?.bootMs&&window.__game.camp,null,{timeout:180000})
  console.log('boot',id,await page.evaluate(async video=>{
   const {gr,camp,world,bootMs}=__game
   camp.walker.teleport(-80.4,-15.3,1.45);camp.close()
   if(!video){await gr.renderer.setAnimationLoop(null);camp.walker.actor.root.visible=false}
   return [bootMs,gr.backend,world.veg.cover.filter(f=>f.meshes[0].userData.veg.startsWith('grove/')).map(f=>[f.meshes[0].userData.veg,f.meshes[0].instanceMatrix.count])]
  },video))
  if(video){
   await page.waitForTimeout(1500)
   await page.keyboard.down('w')
   let turned=false,strafe=false,last=0,stuck=0
   for(let i=0;i<60;i++){
    const {x,z}=await page.evaluate(()=>({x:__game.camp.walker.x,z:__game.camp.walker.z}))
    if(x < -86.2&&!turned){turned=strafe=true;await page.keyboard.down('a')}
    if(strafe&&z > -13.65){strafe=false;await page.keyboard.up('a')}
    if(Math.abs(x-last)<.02)stuck++;else stuck=0
    if(stuck===3)await page.keyboard.down('d')
    if(stuck===8)break
    last=x
    await page.screenshot({path:dir+id+i+'.jpg',quality:90})
    console.log(await page.evaluate(()=>__game.camp.walker.x))
   }
   await page.keyboard.up('w')
   execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','10','-i',dir+id+'%d.jpg','-pix_fmt','yuv420p','-movflags','+faststart',dir+id+'.mp4'])
   continue
  }
  for(const hour of id==='B'?[13,18,23]:[13]){
   const stats=await page.evaluate(async hour=>{
    const {gr,world,terrain,camp,bootMs}=__game,c=gr.camera,r=gr.renderer
    camp.alpine.set(hour,'clear')
    const gl=r.backend.gl,pxl=new Uint8Array(4)
    async function frame(i){
     const x=-80.4-i*.06,z=-15.3-i*.007
     c.fov=62;c.position.set(x,terrain.heightAt(x,z)+1.54,z)
     c.lookAt(x-12,c.position.y-.54,z-1.4);c.updateProjectionMatrix();c.updateMatrixWorld()
     world.veg.update(.1,c.position,true)
     const start=performance.now()
     r._nodes.nodeFrame.update();gr.render()
     const submit=performance.now()-start
     if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
     else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pxl)
     return [performance.now()-start,submit,gr.frameCalls,gr.frameTris]
    }
    const warm=[]
    for(let i=0;i<12;i++){warm.push(await frame(i*2));await new Promise(ok=>setTimeout(ok,100))}
    const frames=[]
    for(let i=0;i<10;i++)await frame(i);for(let i=0;i<(hour===13?64:1);i++){frames.push(await frame(i%32));await new Promise(ok=>setTimeout(ok,0))}
    await frame(0)
    const t=frames.map(f=>f[0]).sort((a,b)=>a-b)
    return {backend:gr.backend,bootMs,memory:r.info.memory,bytes:performance.getEntriesByType('resource').reduce((a,b)=>a+b.transferSize,0),warm,frames,fps:1000*t.length/t.reduce((a,b)=>a+b),percentiles:[.5,.95,.99].map(p=>t[Math.ceil(p*t.length)-1])}
   },hour)
   console.log(id,hour,stats.fps,stats.percentiles,stats.frames[0])
   writeFileSync(dir+id+hour+'.json',JSON.stringify(stats))
   await page.screenshot({path:dir+id+hour+'.jpg',quality:94})
  }
  }catch(e){console.error(id,e);process.exitCode=1}finally{await page.close()}
 }
}finally{await browser.close();await server.close()}
