import {createRequire} from 'node:module'
import fs from 'node:fs'
const req=createRequire(import.meta.url),{chromium}=req(req.resolve('playwright-core',{paths:[process.cwd(),'./node_modules/.phase8-tools','./tmp/mobile-tools']}))
const name=process.argv[2]||'desktop',mobile=name.startsWith('mobile'),out='output/ironwild-final/',base=name.includes('old'),server={resolvedUrls:{local:['http://127.0.0.1:54988/']}}
if(name.includes('build'))server.resolvedUrls.local[0]='http://127.0.0.1:54989/'
const trace=name.includes('trace')
// Avoid keeping an extra game loop active during unrelated GPU work.
const wait=ms=>new Promise(done=>setTimeout(done,ms))
function samples(){
 const fd=fs.openSync(out+'activity.log','r')
 const bytes=Buffer.alloc(131072)
 const len=fs.readSync(fd,bytes,0,bytes.length,Math.max(0,fs.fstatSync(fd).size-bytes.length))
 fs.closeSync(fd)
 const raw=bytes.toString('utf8',0,len).trim().split(/\r?\n/).slice(-120)
 return raw.map(line=>({time:+line.split(' ')[0],data:line.split(' ').slice(1)}))
}
const adapterId=process.env.IRONWILD_ADAPTER??(fs.existsSync(out+'audit.json')?
 JSON.parse(fs.readFileSync(out+'audit.json','utf8')).find(b=>b.accepted)?.adapter:undefined)
if(adapterId){
 const limit=Number(process.env.IRONWILD_UNTIL)||Date.now()+180000
 while(samples().slice(-4).some(s=>s.data.some(v=>v.includes('_luid_'+adapterId+'_')&&!v.startsWith('pid_4_')))){
  if(Date.now()>limit)throw Error('GPU in use')
  await wait(2000)
 }
}
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
await p.addInitScript(m=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:m?'medium':'high',dynRes:false,autoQuality:false})),mobile)
await p.goto(server.resolvedUrls.local[0]+'play.html?camp&debug&nowarm'+(trace?'&gpu':'')+'&fort&ironwild=B'+(base?'':'&perimeter')+(mobile?'&touch':'&notouch')+(mobile?'&webgl':''))
console.log("loaded");await p.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0,null,{timeout:220000})
await p.evaluate(()=>{
const {camp,gr,terrain,world}=__game
camp.walker.skip();camp.close();camp.alpine.set(15,'clear')
window.view=([x,h,z,u=0,v=6,d=35.45,f=49])=>{
 const c=gr.camera,y=terrain.heightAt(0,35.45)
 c.position.set(x,y+h,z);c.lookAt(u,y+v,d);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()
 if(!window.fixed)world.veg.update(.5,c.position,true)
}
window.front=[0,3.45,54,0,6.28,35.45,49]
window.raf=()=>new Promise(requestAnimationFrame)
for(let i=0;i<3;i++){view(front);gr.render()}
})



const shots={gate:[0,3.45,54,0,6.28,35.45,49],east:[42,2,.5,30,2.7,.5,58],overview:[-15,88,63,-9,0,0,53]}
const cdp=await browser.newBrowserCDPSession()
const pid=(await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='GPU').id
const self=new RegExp('^pid_'+pid+'_luid_(.+?)_phys_.*engtype_3D=')
function idle(since){
 const log=samples(),adapter=log.flatMap(s=>s.data).map(v=>v.match(self)).find(Boolean)?.[1]
 if(!adapter||Date.now()-log.at(-1).time>1000)return false
 return log.filter(s=>s.time>=since).every(s=>!s.data.some(v=>v.includes('_luid_'+adapter+'_phys_')&&!v.startsWith('pid_'+pid+'_')&&!(v.startsWith('pid_4_')&&v.includes('engtype_Copy='))))
}
const d=await p.evaluate(()=>{
 const {gr:g}=__game,r=g.renderer,draw=g.render.bind(g)
 window.fixed=true
 g.render=(...a)=>{view(front);return draw(...a)}
 return {gpu:g.gpuName,backend:g.backend,size:[r.domElement.width,r.domElement.height],ink:!!g.coverageInk,art:g.artWarcamp,timing:g.gpuTiming}
})
console.log(d,pid)
d.pid=pid;d.blocks=[]
const save=()=>fs.writeFileSync(out+name+'.json',JSON.stringify(d))
save()
const queue=process.argv.slice(3)
if(!queue.length)queue.push('gate','east','overview','overview','east','gate')
const deadline=Math.min(Number(process.env.IRONWILD_UNTIL)||Infinity,Date.now()+240000)
while(queue.length&&Date.now()<deadline){
 if(!idle(Date.now()-1800)){await wait(1000);continue}
 const key=queue[0]
 const b=await p.evaluate(async pos=>{
  const {gr:g,world}=__game
  window.front=pos;view(pos);world.veg.update(.5,g.camera.position,true);g.sun.shadow.needsUpdate=true
  const frames=[]
  for(let j=0;j<150;j++)await raf()
  const start=Date.now(),offset=g.gpuSamples.length
  let t=performance.now()
  for(let j=0;j<500;j++){
   await raf()
   const now=performance.now()
   frames.push([now-t,__game.frameMs,g.frameCalls,g.frameTris,__game.renderMs,__game.simMs,performance.memory.usedJSHeapSize,g.shadowTick,__game.contrast?.next])
   t=now
  }
  return {start,end:Date.now(),frames,gpu:g.gpuSamples.slice(offset)}
 },shots[key])
 b.key=key;d.blocks.push(b);save()
 await wait(650)
 if(idle(b.start))queue.shift()
 else console.log('Other GPU activity, retrying',key)
 console.log(key,[.5,.95,.99].map(q=>b.frames.map(f=>f[0]).sort((a,b)=>a-b)[Math.ceil(500*q)-1]))
}
}finally{await browser.close()}
