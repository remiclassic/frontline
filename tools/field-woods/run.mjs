import {preview} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const server=await preview({configFile:false,build:{outDir:process.env.BUILD||'node_modules/.vegetation-build'},preview:{host:'127.0.0.1',port:4292}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const out=process.env.DEST||'output/field-woods/'
mkdirSync(out,{recursive:true})
try{for(const key of process.argv.slice(2)){
 const [map,api,quality,version]=key.split('-'), touch=api==='touch',camp=false,battle=map==='combat',old=version==='old'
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
 const url=server.resolvedUrls.local[0]+'play.html?debug&nowarm&'+(api==='gpu'?'webgpu':'webgl')+(touch?'&touch':'&notouch')+(old?'&bark=legacy&vegetation=legacy':'&vegetation=fields')+(camp?'&camp':'&map='+(battle?'valley':map)+(battle?'&bench&size=50&frames=9000':''))
 await page.goto(url,{waitUntil:'commit'})
 await page.waitForFunction(({camp,battle})=>window.__game?.bootMs&&(!camp||!!__game.camp)&&(!battle||!!__game.bench),{camp,battle},{timeout:100000})
 const audit=await page.evaluate(async({camp,battle,map})=>{
  const game=window.__game,{gr,world,terrain,col}=game,c=gr.camera,r=gr.renderer,veg=world.veg
  const groups=veg.groups.filter(g=>g.meshes.length===5),trees={},models={},positions=[]
  for(const g of groups){
   const u=g.meshes[0].userData,k=u.veg
   trees[k]=(trees[k]||0)+g.n
   models[k]=u.ironwood?'Ironwood':u.pinkWisteria?'Pink':u.autumnMaple?'Sculpted':u.botanical?'Botanical':k==='crownpine'?'Crownpine V4':'field'
   for(let i=0;i<g.n;i++)positions.push([k,...g.mats.slice(16*i,16*i+16)])
  }
  async function hash(o){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(o))))].map(v=>v.toString(16).padStart(2,'0')).join('')}
  const collisions=col.all.map(({kind,x,z,hx,hz,c,s,r,y0,y1,mat})=>[kind,x,z,hx,hz,c,s,r,y0,y1,mat])
  const audit={gpu:gr.gpuName,backend:gr.backend,quality:game.settings.data.quality,boot:game.bootMs,load:game.loadMs,map:game.mapId,trees,models,collisions:collisions.length,colliderHash:await hash(collisions),placements:await hash(positions.sort()),soldiers:game.match?.soldiers.length,frames:{}}
  const stats=()=>({calls:gr.frameCalls,tris:gr.frameTris,bytes:r.info.memory.total,textureBytes:r.info.memory.texturesSize})
  const image=()=>r.domElement.toDataURL('image/jpeg',.94).split(',')[1]
  const wanted={vermilion:'cherry',silt:'palm',hollow:'cypress',frostwatch:'snowpine',valley:'oak',oakheart:'maple',frost:'snowpine',jungle:'jungle',dust:'palm',coast:'palm',medcoast:'olive',hollowlands:'broad',briarwood:'larch',dreadmarsh:'cypress',cairns:'snowpine',ironwood:'wisteria',kingsfall:'broad'}[map]
  const pts=positions.filter(p=>p[0]===wanted&&Math.abs(p[13])<240&&Math.abs(p[15])<240)
  // Choose a clearing from original placement data, independently of the meshes.
  let best=-Infinity,target=[0,0,0]
  for(const p of pts.slice(0,45))for(let dir=0;dir<6;dir++){
   const x=p[13],z=p[15],a=dir*1.0472,h=terrain.heightAt(x,z)
   if(h<.6)continue
   let score=0
   for(const d of [6,12,18]){
    const px=x+d*Math.sin(a),pz=z+d*Math.cos(a),y=terrain.heightAt(px,pz)
    score-=Math.abs(y-h)*3+Math.abs(p[6]-1)*3
    if(col.resolveCircle({x:px,z:pz},1.1,y,3,.4))score-=45
   }
   for(const q of positions){const dx=q[13]-x,dz=q[15]-z
    if(Math.abs(dx)>26||Math.abs(dz)>26)continue
    const dist=dx*Math.sin(a)+dz*Math.cos(a)
    if(dist<0)score+=1
    if(dist>1&&dist<19&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<2.6)score-=30
   }
   if(score>best){best=score;target=[x,z,a]}
  }
  const district=map==='vermilion'||map==='silt'
  if(district){
   target=map==='vermilion'?[177,32,Math.PI]:[21,8,-Math.PI/4]
   audit.stems=positions.filter(p=>p[0]===wanted).map(p=>p.slice(13,16).join(','))
   audit.other=await hash(positions.filter(p=>p[0]!==wanted))
  }
  audit.target=target

  if(camp||battle){
   const t=[],calls=[],tris=[],original=gr.render
   await new Promise(done=>{
    gr.render=function(...args){
     original.apply(this,args)
     t.push(performance.now());calls.push(this.frameCalls);tris.push(this.frameTris)
     if(t.length===181){gr.render=original;done()}
    }
   })
   audit.live={times:t.slice(41).map((v,i)=>v-t[i+40]),callsByFrame:calls.slice(41),trisByFrame:tris.slice(41),...stats()}
  }
  await r.setAnimationLoop(null)
  const frame=()=>{r._nodes.nodeFrame.update();gr.render()}
  let prev,transitions=0,jumps=0
  function pose(x,z,a,d,h,tilt,fov){
   const px=x+d*Math.sin(a),pz=z+d*Math.cos(a)
   c.position.set(px,terrain.heightAt(px,pz)+h,pz);c.fov=fov
   c.lookAt(x,c.position.y+tilt*d,z);c.updateProjectionMatrix();c.updateMatrixWorld()
   game.updateScenery(.05,gr.lodScale)
   gr.update(0,0,false)
  }
  window.take=async id=>{
   if(!battle){
    const args=district?[...target,id==='close'?8:16,map==='silt'?6:2.55,.14,64]:id==='close'?[...target,6,1.72,.35,70]:[...target,17,2.2,.18,72]
    for(let i=0;i<8;i++){pose(...args);frame();await new Promise(ok=>setTimeout(ok,60))}
   }
   frame()
   return {data:image(),...stats(),cam:[...c.position.toArray(),...c.quaternion.toArray(),c.fov]}
  }
  window.walk=async(video)=>{
   prev=undefined;transitions=jumps=0
   const times=[],calls=[],tris=[],frames=[]
   const n=151
   for(let i=-45;i<n;i++){
    const t=Math.max(0,i)/(n-1),start=performance.now()
    pose(...target,21-14*t,map==='silt'?6:district?2.55:2.2,.18,72)
    frame()
    if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
    else {const gl=r.backend.gl;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}
    if(i<0)continue
    times.push(performance.now()-start);calls.push(gr.frameCalls);tris.push(gr.frameTris)
    const next=groups.flatMap(g=>Array.from(g.membership))
    if(prev)for(let j=0;j<next.length;j++)if(next[j]>=0&&prev[j]>=0&&next[j]!==prev[j]){transitions++;if(Math.abs(next[j]-prev[j])>1)jumps++}
    prev=next
    if(video)frames.push(r.domElement.toDataURL('image/jpeg',.86).split(',')[1])
   }
   return {times,transitions,jumps,frames,...stats(),callsByFrame:calls,trisByFrame:tris}
  }
  return audit
 },{camp,battle,map})
 console.log(key,audit.backend,audit.quality,audit.map,audit.boot,audit.models)
 if(audit.map!==(battle?'valley':map))throw Error('Wrong map')
 if(!old&&Object.keys(audit.models).some(k=>k!=='cactus'&&audit.models[k]==='field'))throw Error('Missed species')
 for(const id of battle?['field']:['close','forest']){
  const {data,...info}=await page.evaluate(id=>window.take(id),id)
  audit.frames[id]=info
  writeFileSync(dest+'-'+id+'.jpg',Buffer.from(data,'base64'))
 }
 if(!battle){
  const {frames,...walk}=await page.evaluate(()=>window.walk(false))
  audit.walk=walk
 }
 writeFileSync(dest+'.json',JSON.stringify(audit))
 }catch(e){console.log('FAIL',key,e.message);await page.screenshot({path:dest+'-error.jpg'})}
 finally{await page.close()}
}}finally{await browser.close();await server.close()}



