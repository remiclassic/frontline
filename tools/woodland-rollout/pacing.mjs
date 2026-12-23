import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {stripTypeScriptTypes} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync,appendFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--disable-component-update']})

const raf=!!process.env.PACE_RAF
const revision=process.env.PACE_BASE||'bdcae80e'
const builds={L:revision,P:revision}
const controlled=!!process.env.EAST_SYNC
const folder='output/forest-pacing-v4/'
let mapId,target=[155.2147128758952,-46.867954856716096,Math.PI]
mkdirSync(folder,{recursive:true})
let file=folder+(process.argv[3]||process.argv[2]||'LP')+'.jsonl'

const pages={},rawAssets=new Map()
function save(obj){appendFileSync(file,JSON.stringify(obj)+'\n')}
async function open(key){
 const base=execFileSync('git',['rev-parse',builds[key]]).toString().trim(),cache=new Map()
 const touch=false,map='map='+mapId+'&webgpu&notouch&quality=high'
 console.log('open',key,base)
 const p=await browser.newPage({viewport:{width:touch?844:1280,height:touch?390:800},hasTouch:map.includes('quality=low'),isMobile:map.includes('quality=low')})
 let errors=0
 p.on('pageerror',e=>{if(errors++<3)console.log(e.stack?.slice(0,420))})
 p.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().includes('previous field'))console.log(m.text().slice(0,130))})
 await p.route('**/*',route=>{
 const url=new URL(route.request().url()),path=decodeURIComponent(url.pathname.slice(1))
 if(url.hostname!=='127.0.0.1'||!path||path.includes('..'))return route.abort()
 try{
 if(!cache.has(path)){let raw=rawAssets.get(base+path)||execFileSync('git',['show',base+':'+path],{maxBuffer:20000000,stdio:['ignore','pipe','ignore']});rawAssets.set(base+path,raw);if(key==='P'&&path.startsWith('assets/'))raw=stage(path,raw);cache.set(path,raw)}
 return route.fulfill({body:cache.get(path),contentType:({js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',webp:'image/webp',png:'image/png',woff2:'font/woff2'})[path.split('.').pop()]||'application/octet-stream'})
 }catch(err){console.log(String(err).slice(0,180));console.log('missing',path.slice(0,95));return route.fulfill({status:404})}
 })
 await p.addInitScript(touch=>{
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:touch?'low':'high',renderScale:1,autoQuality:false,dynRes:false}))
  localStorage.setItem('frontline.warcamp.arrival.v1','1')
  let n=34831; Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 },touch)
 const url=('http://127.0.0.1')+'/play.html?debug&nowarm&'+map
 await p.goto(url+'&v=bdcae80e',{waitUntil:'commit'})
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
   let bytes=0,writes=0
   const queue=device.queue,write=queue.writeBuffer
   const arrays=new Set()
   for(const m of [...world.veg.cover.flatMap(f=>f.meshes),...world.veg.groups.flatMap(g=>g.meshes)]){
    arrays.add(m.instanceMatrix.array.buffer);arrays.add(m.instanceColor.array.buffer)
   }
   if(mode.startsWith('audit'))queue.writeBuffer=function(...args){
    const data=args[2]
    if(arrays.has(data.buffer||data)){writes++;bytes+=args[4]===undefined?data.byteLength:args[4]*(data.BYTES_PER_ELEMENT||1)}
    return write.apply(this,args)
   }
   count=0
   if(stamp&&!window.plain)proto.beginRenderPass=function(desc){
    if(!desc.timestampWrites&&count<2048)desc={...desc,timestampWrites:{querySet:query,beginningOfPassWriteIndex:count++,endOfPassWriteIndex:count++}}
    return orig.call(this,desc)
   }
   for(let i=0;i<n;i++){
    const d=15-11*(i%32)/31,u=x+Math.sin(yaw)*d,v=z+Math.cos(yaw)*d
    c.position.set(u,terrain.heightAt(u,v)+1.66,v);c.fov=68
    c.lookAt(x,terrain.heightAt(x,z)+.49,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    ranges.push(count)
    const t=now()
    if(mode!=='flow'&&mode!=='game'&&mode!=='auditGame')world.veg.update(.1,c.position,mode!=='normal',c,68)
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
   if(mode.startsWith('audit'))queue.writeBuffer=write;return {samples,cost,gpu,writes,bytes}
  }
  window.cadence=async n=>{
   const limiter=world.veg.forestSubmission?new window.ForestQueue():null
   const [x,z,yaw]=target
   const frames=[]
   let depth=0
   await device.queue.onSubmittedWorkDone()
   for(let i=0;i<n;i++){
    const t=await new Promise(requestAnimationFrame)
    const start=performance.now()
    const d=15-11*(i%32)/31,u=x+Math.sin(yaw)*d,v=z+Math.cos(yaw)*d
    c.position.set(u,terrain.heightAt(u,v)+1.66,v);c.fov=68
    c.lookAt(x,terrain.heightAt(x,z)+.49,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    game.updateScenery(.05,gr.lodScale)
    gr.update(0,0,false)
    const f={t,start,depth}
    frames.push(f)
    const draw=()=>{
     const a=performance.now()
     r._nodes.nodeFrame.update();gr.render()
     f.cpu=performance.now()-a
     depth++
     device.queue.onSubmittedWorkDone().then(()=>{depth--;f.done=performance.now()})
    }
    if(limiter)limiter.run(device.queue,t,draw)
    else draw()
   }
   await device.queue.onSubmittedWorkDone()
   return frames
  }
  window.compare=async route=>{
   const [x,z,yaw]=route==='east'?target:[-90,-9,Math.PI/2]
   const frame=r._nodes.nodeFrame
   const all=world.veg.cover.flatMap(f=>f.meshes)
   const result=[]
   const frozen=performance.now(),stamp=Date.now()
   const native=performance.now,originalDate=Date.now
   performance.now=()=>frozen
   Date.now=()=>stamp
   const origUpdate=frame.update
   frame.update=function(){this.frameId++;this.time=2;this.deltaTime=0}
   const canvas=document.createElement('canvas')
   canvas.width=r.domElement.width;canvas.height=r.domElement.height
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   function stats(a,b){
    let pixels=0,max=0
    for(let i=0;i<a.length;i+=4){
     const diff=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
     if(diff)pixels++
     if(diff>max)max=diff
    }
    return {pixels,max}
   }
   for(const [j,angle] of [[15,0],[4,0],[8,1.6],[6,3.12],[10,-1.6],[5,0]]){
    const u=x+j*Math.sin(yaw),v=z+j*Math.cos(yaw)
    c.position.set(u,terrain.heightAt(u,v)+1.66,v)
    c.lookAt(x,terrain.heightAt(x,z)+.49,z);c.rotateY(angle);c.updateMatrixWorld()
    world.veg.update(.1,c.position,true,c,68)
    game.updateScenery(.05,gr.lodScale);gr.update(0,0,false)
    const draw=()=>{
     frame.update();frame.time=2
     gr.render()
     ctx.drawImage(r.domElement,0,0)
     return ctx.getImageData(0,0,canvas.width,canvas.height).data
    }
    // Allow temporal lighting and shadow maps to settle after a camera cut.
    for(let k=0;k<12;k++){frame.update();gr.render();await device.queue.onSubmittedWorkDone()}
    let first=draw(),last=first
    // A few sky/lighting passes can take longer after a large turn.
    for(let k=0;k<48;k++){
     first=draw()
     if(k>=12&&!stats(first,last).pixels)break
     last=first
    }
    if(!angle&&j===4)window.sample=canvas.toDataURL()
    const again=draw()
    const original=all.map(m=>m.campCover)
    const refresh=()=>{
     for(const m of [...all,...world.veg.groups.flatMap(g=>g.meshes)])if(m.count){
      for(const attr of [m.instanceMatrix,m.instanceColor]){
       attr.clearUpdateRanges();attr.needsUpdate=true
      }
     }
    }
    const trees=world.veg.groups.flatMap(g=>g.meshes)
    for(const m of trees)m.forestBatch=false
    const before=draw()
    const byKind={}
    let prior=before
    for(const [name,list] of [['floor',meshes],['cover',all],['tree',world.veg.groups.flatMap(g=>g.meshes)]]){
     for(const field of ['instanceColor','instanceMatrix']){
      for(const m of list)if(m.count){
       m[field].clearUpdateRanges();m[field].needsUpdate=true
      }
      const curr=draw()
      byKind[name+field]=stats(prior,curr).pixels
      prior=curr
     }
    }
    refresh()
    const afterUpload=draw()
    const uploadDiff=stats(before,afterUpload)
    for(const m of all)m.campCover=false
    for(const m of [...all,...world.veg.groups.flatMap(g=>g.meshes)])if(m.count){
     for(const attr of [m.instanceMatrix,m.instanceColor]){
      attr.clearUpdateRanges();attr.needsUpdate=true
     }
    }
    for(let k=0;k<12;k++){frame.update();gr.render();await device.queue.onSubmittedWorkDone()}
    const second=draw()
    const third=draw()
    all.forEach((m,i)=>m.campCover=original[i])
    for(const m of trees)m.forestBatch=true
    const restored=draw()
    const diff=stats(first,second),ref=stats(second,third)
    for(const m of all)m.campCover=false
    const finalReference=draw()
    all.forEach((m,i)=>m.campCover=original[i])
    const finalCandidate=draw()
    result.push({j,angle,identical:!diff.pixels,stable:!ref.pixels,diff,ref,byKind,uploadDiff,toggle:stats(finalReference,finalCandidate),repeat:stats(first,again),restored:stats(restored,third)})
    await device.queue.onSubmittedWorkDone()
   }
   performance.now=native;Date.now=originalDate;frame.update=origUpdate
   return result
  }
  const info=device.adapterInfo||{}
  return {optimized:!!world.veg.forestSubmission,boot:game.bootMs,install:plan?.buildMs,counts:plan?.counts,fields:fields.length,gpu:[info.vendor,info.architecture,info.description],size:[r.domElement.width,r.domElement.height],backend:gr.backend}
 },{target,instrument:process.argv[2]!=='ABC'&&!!process.argv[2]})
 if(errors||meta.size.join()!=='1280,800'||!meta.fields||!!meta.optimized!==(key==='P'))throw Error('Unexpected build '+key)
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

const targets={
 "valley": [
  -214.1186361014843,
  32.126445164904,
  3.5342917352885173
 ],
 "oakheart": [
  -178.70631458703429,
  -148.96562184905633,
  3.9269908169872414
 ],
 "frost": [
  -115.14369275188074,
  207.37950773211196,
  0
 ],
 "jungle": [
  132.34502097126096,
  275.5298707028851,
  0.7853981633974483
 ],
 "dreadmarsh": [
  243.40824739076197,
  -52.152462913654745,
  1.1780972450961724
 ],
 "hollowlands": [
  -39.90926943393424,
  218.87156714079902,
  2.356194490192345
 ],
 "medcoast": [
  -145.5216029798612,
  14.328364739194512,
  4.319689898685965
 ],
 "ravenspike": [
  101.02658214513212,
  -168.4888615878299,
  3.9269908169872414
 ],
 "titans-reach": [
  -326.4734180131927,
  -50.594075575936586,
  3.141592653589793
 ]
}
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const monitor=spawn('nvidia-smi',['--query-gpu=utilization.gpu,clocks.gr,power.draw','--format=csv,noheader,nounits','-lms','200'],{windowsHide:true})
const log=[]
import {createInterface} from 'node:readline'
createInterface({input:monitor.stdout}).on('line',l=>log.push([Date.now(),...l.split(',').map(Number)]))
async function quiet(){
 await wait(1150)
 while(log.length<3||!log.slice(-3).every(x=>x[1]<=20))await wait(200)
 if(Date.now()-log.at(-1)[0]>1500)throw Error('monitor')
 save({idle:log.slice(-3)})
}
try{
for(const id of process.argv.slice(2)){
 mapId=id;target=targets[id];file=folder+id+(raf?(process.env.RECHECK?'.recheck':'.cadence'):process.env.RECHECK?'.repeat':'.jsonl')
 if(existsSync(file))throw Error(file)
 console.log(id)
 for(const k of 'LP')await open(k)
 for(const k of 'LP')await run(k,'east','game',-1,64)
 if(raf){
  for(const k of 'LP'){
   await pages[k].bringToFront()
   await pages[k].evaluate(()=>window.cadence(12))
  }
  for(const order of (process.env.RECHECK?['PL','LP','LP','PL','PL','LP','LP','PL']:['LP','PL','PL','LP'])){
   await quiet()
   for(const key of order){
    await pages[key].bringToFront()
    const timestamp=Date.now()
    const frames=await pages[key].evaluate(()=>window.cadence(32))
    save({key,timestamp,end:Date.now(),frames})
   }
   save({monitor:log.splice(0)})
  }
 }else{
 for(const mode of ['game','flow']){
 for(let i=0;i<6;i+=2){
 await quiet()
 const order=(i===2)!==!!process.env.RECHECK?'PLLP':'LPPL'
 for(const k of order.slice(0,2))await run(k,'east',mode,-1,12)
 for(let j=0;j<4;j++)await run(order[j],'east',mode,i+(j>>1))
 save({monitor:log.splice(0)})
 }}
 for(const k of 'PL')await run(k,'east','auditGame',0)
 }
 const visual=await pages.P.evaluate(()=>window.compare('east'))
 save({visual});console.log('pixels',id,visual.map(v=>v.diff.pixels))
 for(const k of 'LP')await pages[k].close()
}
}finally{monitor.kill();await browser.close()}
function stage(path,raw){
 if(path.startsWith('assets/west-wood-')){
  const s=raw.toString(),k='if(d.batches.size)e.veg.campSubmission=true;'
  if(!s.includes(k))throw Error(path)
  return Buffer.from(s.replace(k,k+'e.veg.forestSubmission=!s&&d.batches.size>0;'))
 }
 if(!path.startsWith('assets/field-runtime-field'))return raw
 let s=raw.toString()
 const patch=(a,b)=>{if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b)}
 const src=readFileSync('src/render/VegLod.ts','utf8')
 const fast=src.slice(src.indexOf('    if(this.forestBatch && this.matrixWorld'),src.indexOf('    if(!frustum.intersectsSphere(this.transformed')).replaceAll('frustum.','e.')
 patch('if (!e.intersectsSphere(this.transformed',fast+'if (!e.intersectsSphere(this.transformed')
 patch('if (t.count = t.total = b[n]', 'if(this.forestSubmission)t.enableForestBatch();else t.forestBatch=false;if (t.count = t.total = b[n]')
 const method=src.slice(src.indexOf('  forestBatch=false;'),src.indexOf('  prefix=0;')).replace('private forestLayers','forestLayers')
 patch('mainCamera;', 'mainCamera;'+method)
 if(raf)s+='\n'+stripTypeScriptTypes(readFileSync('src/render/ForestFrameQueue.ts','utf8'))+'\nglobalThis.ForestQueue=ForestFrameQueue;'
 return Buffer.from(s+'\nconst forestIdentity=new e.Matrix4();\n')
}
