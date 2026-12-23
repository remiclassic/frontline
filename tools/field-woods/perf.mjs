import {preview} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const server=await preview({configFile:false,build:{outDir:process.env.BUILD||'node_modules/.vegetation-build'},preview:{host:'127.0.0.1',port:4292}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--disable-component-update']})
const out=process.env.DEST||'output/field-perf/'
const targets={
 "briarwood-gpu-high": [174.61367797851562, -149.69943237304688, 4.1888],
 "dreadmarsh-gl-high": [-235.90029907226562, 107.01528930664062, 5.236],
 "dust-gl-high": [-30.6363468170166, 180.9767608642578, 5.236],
 "frost-gl-high": [211.14080810546875, -195.03656005859375, 3.1415999999999995],
 "hollowlands-gpu-high": [56.29800796508789, -210.4171142578125, 3.1415999999999995],
 "jungle-touch-low": [-179.79208374023438, -114.65961456298828, 0],
 "medcoast-gl-medium": [-104.85633087158203, 6.350591659545898, 3.1415999999999995],
 "oakheart-gpu-ultra": [236.4149932861328, 223.69725036621094, 5.236],
 "silt-gl-high": [21, 8, -0.7853981633974483],
 "valley-gl-high": [-84.50626373291016, -65.0086898803711, 4.1888],
 "vermilion-gl-high": [177, 32, 3.141592653589793]
}
mkdirSync(out,{recursive:true})
try{for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(targets)){
 const [map,api,quality]=key.split('-'), touch=api==='touch'
 const dest=out+key
 const page=await browser.newPage({viewport:touch?{width:960,height:420}:{width:1600,height:900},hasTouch:touch,isMobile:touch})
 try{
 page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,200)))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('unavailable'))console.log(m.text().slice(0,200))})
 await page.route('**/*',route=>/^https?:\/\/(?!127\.0\.0\.1:)/.test(route.request().url())?route.abort():route.continue())
 await page.addInitScript(q=>{
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:q,autoQuality:false,dynRes:false,renderScale:1}))
  localStorage.setItem('frontline.warcamp.arrival.v1','1')
  let n=34831;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 },quality)
 const url=server.resolvedUrls.local[0]+'play.html?debug&nowarm&'+(api==='gpu'?'webgpu':'webgl')+(touch?'&touch':'&notouch')+'&vegetation=fields&map='+map
 await page.goto(url,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.__game?.bootMs,undefined,{timeout:100000})
 const target=targets[key]
 const result=await page.evaluate(async({target,map,cycles})=>{
  const game=window.__game,{gr,world,terrain}=game,c=gr.camera,r=gr.renderer,veg=world.veg
  await r.setAnimationLoop(null)
  if(!veg.viewCulling)throw Error('candidate disabled')
  const [x,z,a]=target,px=new Uint8Array(4), gl=r.backend.gl
  const runs=[],images=[],pixels=[]
  let sceneryMs=0
  async function draw(i,reset=false){
    const d=21-14*i/31, angle=a+.22*Math.sin(i*Math.PI/15.5)
    const u=x+d*Math.sin(a),v=z+d*Math.cos(a)
    c.position.set(u,terrain.heightAt(u,v)+(map==='silt'?6:map==='vermilion'?2.55:2.2),v)
    c.fov=72;c.lookAt(u-d*Math.sin(angle),c.position.y+.18*d,v-d*Math.cos(angle))
    c.updateProjectionMatrix();c.updateMatrixWorld()
    if(reset) veg.update(.5,c.position,true,c,game.settings.data.fov)
    const start=performance.now()
    game.updateScenery(.05,gr.lodScale)
    sceneryMs=performance.now()-start
    gr.update(0,0,false)
    r._nodes.nodeFrame.update();gr.render()
    if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
    else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  }
  for(const mode of [0,1,...Array.from({length:cycles},()=>[0,1,1,0,1,0,0,1]).flat()]){
    veg.viewCulling=!!mode
    await draw(0,true)
    await draw(0)
    const frames=[]
    for(let i=0;i<32;i++){
      const t=performance.now()
      await draw(i)
      frames.push([performance.now()-t,gr.frameTris,gr.frameCalls,r.info.memory.total,sceneryMs])
    }
    runs.push({mode,frames})
  }
  for(const mode of [0,0,1,1]){
    veg.viewCulling=!!mode
    await draw(10,true)
    await draw(10)
    gr.sun.shadow.needsUpdate=true
    // Capture in the same task as render before browser presentation.
    r._nodes.nodeFrame.update();gr.render()
    const canvas=document.createElement('canvas')
    canvas.width=r.domElement.width;canvas.height=r.domElement.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(r.domElement,0,0)
    pixels.push(ctx.getImageData(0,0,canvas.width,canvas.height).data)
    images.push(canvas.toDataURL('image/jpeg',.9).split(',')[1])
  }
  function compare(a,b){
  let changes=0,max=0,sum=0
  for(let i=0;i<pixels[0].length;i+=4){
    let d=0
    for(let k=i;k<i+3;k++)d=Math.max(d,Math.abs(pixels[a][k]-pixels[b][k]))
    sum+=d; if(d)changes++
    max=Math.max(max,d)
  }
  return {changes,max,sum}
  }
  return {control:compare(0,1),repeat:compare(2,3),gpu:gr.gpuName,api:gr.backend,map:game.mapId,quality:game.settings.data.quality,target,...compare(1,2),images:images.slice(1,3),runs:runs.slice(2)}
 },{target,map,cycles:Number(process.env.CYCLES||1)})
 result.images.forEach((data,i)=>writeFileSync(dest+'-'+i+'.jpg',Buffer.from(data,'base64')))
 delete result.images
 writeFileSync(dest+'.json',JSON.stringify(result))
 console.log(key,result.api,result.changes,result.max,...result.runs.map(r=>Math.round(r.frames.reduce((s,f)=>s+f[0],0)/32*10)/10),result.runs.slice(0,2).map(r=>r.frames[10]))
 }catch(e){console.log('FAIL',key,e.message);process.exitCode=1}
 finally{await page.close()}
}}finally{await browser.close();await server.close()}
