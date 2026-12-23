import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync,appendFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--disable-component-update']})

const builds={A:'1e288826',B:'e89893ed',C:'b92d1e8e'}
const target=JSON.parse(readFileSync('output/woodland-rollout/warcamp-gpu-new.json')).target
const file='output/warcamp-gpu/'+(process.argv[3]||process.argv[2]||'ABC')+'.jsonl'
if(existsSync(file)){await browser.close();throw Error('Choose a fresh output name')}
const pages={}
function save(obj){appendFileSync(file,JSON.stringify(obj)+'\n')}
async function open(key){
 const base=execFileSync('git',['rev-parse',builds[key]]).toString().trim(),cache=new Map()
 const touch=false,map='camp&webgpu&notouch&quality=high'
 console.log('open',key,base)
 const p=await browser.newPage({viewport:{width:touch?844:1280,height:touch?390:800},hasTouch:map.includes('quality=low'),isMobile:map.includes('quality=low')})
 let errors=0
 p.on('pageerror',e=>{if(errors++<3)console.log(e.stack?.slice(0,420))})
 p.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().includes('previous field'))console.log(m.text().slice(0,130))})
 await p.route('**/*',route=>{
 const url=new URL(route.request().url()),path=decodeURIComponent(url.pathname.slice(1))
 if(url.hostname!=='127.0.0.1'||!path||path.includes('..'))return route.abort()
 try{
 if(!cache.has(path))cache.set(path,execFileSync('git',['show',base+':'+path],{maxBuffer:20000000,stdio:['ignore','pipe','ignore']}))
 return route.fulfill({body:cache.get(path),contentType:({js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',webp:'image/webp',png:'image/png',woff2:'font/woff2'})[path.split('.').pop()]||'application/octet-stream'})
 }catch{console.log('missing',path.slice(0,95));return route.fulfill({status:404})}
 })
 await p.addInitScript(touch=>{
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:touch?'low':'high',renderScale:1,autoQuality:false,dynRes:false}))
  localStorage.setItem('frontline.warcamp.arrival.v1','1')
  let n=34831; Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 },touch)
 const url='http://127.0.0.1'+'/play.html?debug&nowarm&'+map
 await p.goto(url,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs,undefined,{timeout:105000})

 const meta=await p.evaluate(async ({target,instrument})=>{
  const game=window.__game,{gr,terrain,world,camp}=game,c=gr.camera,r=gr.renderer
  await r.setAnimationLoop(null)
  camp?.close()
  if(!r.backend.isWebGPUBackend)throw Error('WebGPU required')
  const device=r.backend.device,plan=world.group.userData.biomeFloor
  const fields=world.veg.cover.filter(f=>f.meshes[0].userData.veg?.startsWith('woodland/'))
  const meshes=fields.flatMap(f=>f.meshes)
  const now=()=>performance.now()
  const stamp=instrument&&device.features.has('timestamp-query')
  const proto=GPUCommandEncoder.prototype,orig=proto.beginRenderPass
  let count=0,query,buffer,read
  if(stamp){
   query=device.createQuerySet({type:'timestamp',count:2048})
   buffer=device.createBuffer({size:16384,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
   read=device.createBuffer({size:16384,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  }
  window.measure=async function(route,mode,n=32){
   const [x,z,yaw]=route==='east'?target:route==='west'?[-90,-9,Math.PI/2]:[0,0,0]
   const samples=[],cost={},ranges=[]
   count=0
   if(stamp)proto.beginRenderPass=function(desc){
    if(!desc.timestampWrites&&count<2048)desc={...desc,timestampWrites:{querySet:query,beginningOfPassWriteIndex:count++,endOfPassWriteIndex:count++}}
    return orig.call(this,desc)
   }
   for(let i=0;i<n;i++){
    const d=15-11*(i%32)/31,u=x+Math.sin(yaw)*d,v=z+Math.cos(yaw)*d
    c.position.set(u,terrain.heightAt(u,v)+1.66,v);c.fov=68
    c.lookAt(x,terrain.heightAt(x,z)+.49,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    ranges.push(count)
    const t=now()
    if(mode!=='flow'&&mode!=='game')world.veg.update(.1,c.position,mode!=='normal',c,68)
    const a=now()
    game.updateScenery(.05,gr.lodScale)
    gr.update(0,0,false)
    const h=now()
    for(const m of meshes){
     const id=m.userData.veg.slice(9)
     const wood=id==='heartwood'||id==='windfall'
     if(mode==='hidden'||mode==='wood'&&wood||mode==='small'&&!wood)m.visible=false
    }
    const s=now()
    r._nodes.nodeFrame.update();gr.render()
    const q=now()
    if(mode!=='flow'||i%4===3)await device.queue.onSubmittedWorkDone()
    const end=now()
    samples.push([end-t-(s-h),a-t,h-a,q-s,end-q,gr.frameTris,gr.frameCalls])
    for(const m of meshes){
     const id=m.userData.veg+'-'+m.userData.vegLevel
     if(m.visible)cost[id]=(cost[id]||0)+m.count*m.geometry.index.count/(3*n)
     m.visible=true
    }
   }
   const gpu=[]
   if(stamp)proto.beginRenderPass=orig
   if(count){
    const encoder=device.createCommandEncoder()
    encoder.resolveQuerySet(query,0,count,buffer,0)
    encoder.copyBufferToBuffer(buffer,0,read,0,count*8)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const values=new BigUint64Array(read.getMappedRange())
    ranges.push(count)
    for(let i=0;i<n;i++){
     const passes=[]
     for(let j=ranges[i];j<ranges[i+1];j+=2)passes.push(Number(values[j+1]-values[j])/1e6)
     gpu.push(passes)
    }
    read.unmap()
   }
   return {samples,cost,gpu}
  }
  const info=device.adapterInfo||{}
  return {boot:game.bootMs,install:plan?.buildMs,counts:plan?.counts,fields:fields.length,gpu:[info.vendor,info.architecture,info.description],size:[r.domElement.width,r.domElement.height],backend:gr.backend}
 },{target,instrument:process.argv[2]!=='ABC'&&!!process.argv[2]})
 if(errors||meta.size.join()!=='1280,800'||!!meta.fields!==(key!=='A'))throw Error('Unexpected build '+key)
 save({key,base,meta,target});console.log(key,meta)
 pages[key]=p
}
async function run(key,route,mode,block,n=32){
 const p=pages[key]
 const timestamp=Date.now()
 const data=await p.evaluate(args=>window.measure(...args),[route,mode,n])
 if(block<0)return
 save({key,route,mode,block,timestamp,end:Date.now(),...data})
 console.log(key,route,mode,block,data.samples[0].map((_,i)=>+(data.samples.reduce((s,f)=>s+f[i],0)/n).toFixed(2)).join(' '))
}
try{
 const keys=process.argv[2]||'ABC'
 for(const k of keys)await open(k)
 for(const route of keys==='BA'?['west']:['east','west']){
  for(const k of keys)await run(k,route,'full',-1,64)
  for(let i=0;i<6;i++)for(const k of i%2?[...keys].reverse():keys)await run(k,route,'full',i)
  if(route==='east'||keys==='BA'){
   for(const m of keys==='ABC'?['normal']:['game','flow'])for(let i=0;i<(keys==='ABC'?4:8);i++)for(const k of i%2?[...keys].reverse():keys)await run(k,route,m,i)
   const k=keys==='ABC'?'C':'B'
   for(let i=0;i<8;i++)for(const m of Array.from({length:4},(_,j)=>['full','hidden','wood','small'][(i+(i>=4?-j:j)+4)%4]))await run(k,route,m,10+i)
  }
 }
}finally{await browser.close()}
