import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const root='tmp/forest-live/biomes/', paths=new Set(JSON.parse(readFileSync(root+'files.json')))
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache','--disk-cache-size=1048576','--disable-component-update']})
const cache=new Map()
const base=readFileSync(root+'base','utf8').trim()
if(!process.env.PUBLIC_CHECK){
 const files=execFileSync('git',['ls-tree','-r','--name-only',base,'assets/'],{encoding:'utf8'}).split('\n').filter(p=>/\.(js|css)$/.test(p)&&!p.includes('\\'))
 const graph=[...paths].filter(p=>p.endsWith('.js'))
 const seen=new Set(graph)
 for(const p of graph){
  const data=paths.has(p)?readFileSync(root+p):execFileSync('git',['show',base+':'+p],{maxBuffer:20000000})
  cache.set(p,data)
  for(const [,name] of data.toString().matchAll(/(?:assets\/|\.\/)([\w.-]+\.js)/g)){
   const key='assets/'+name
   if(!seen.has(key)&&files.includes(key)){seen.add(key);graph.push(key)}
  }
 }
}
const out='output/woodland-rollout/'
const scenes=process.argv.slice(2)
if(process.env.REVERSE&&scenes.includes('oakheart:gpu')&&!scenes.includes('hollowlands:gpu'))scenes.push('hollowlands:gpu')
try{for(const key of scenes){
 const [id,api]=key.split(':')
 const touch=api==='touch'
 const map=(id==='warcamp'?'camp':'map='+id)+'&'+(api==='gpu'?'webgpu':'webgl')+(touch?'&touch&quality=low':'&notouch&quality=high')
 const reverse=!!process.env.REVERSE,probe=!!process.env.PROBE
 let target=reverse?JSON.parse(readFileSync(out+key.replace(':','-')+'-new.json')).target:undefined
 for(const legacy of probe||process.env.PUBLIC_CHECK?[false]:reverse?[true,false]:[false,true]){
 const label=key.replace(':','-')+(legacy?'-old':'-new')
 console.log('loading',label)
 const p=await browser.newPage({viewport:{width:touch?844:1280,height:touch?390:800},hasTouch:map.includes('quality=low'),isMobile:map.includes('quality=low')})
 let errors=0
 p.on('pageerror',e=>{if(errors++<3)console.log(e.stack?.slice(0,420))})
 p.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().includes('previous field'))console.log(m.text().slice(0,130))})
 if(!process.env.PUBLIC_CHECK)await p.route('**/*',route=>{
 const url=new URL(route.request().url()),path=decodeURIComponent(url.pathname.slice(1))
 if(url.hostname!=='127.0.0.1'||!path||path.includes('..'))return route.abort()
 try{
 if(!cache.has(path))cache.set(path,paths.has(path)?readFileSync(root+path):execFileSync('git',['show',base+':'+path],{maxBuffer:20000000,stdio:['ignore','pipe','ignore']}))
 return route.fulfill({body:cache.get(path),contentType:({js:'application/javascript',css:'text/css',html:'text/html',json:'application/json',webp:'image/webp',png:'image/png',woff2:'font/woff2'})[path.split('.').pop()]||'application/octet-stream'})
 }catch{console.log('missing',path.slice(0,95));return route.fulfill({status:404})}
 })
 await p.addInitScript(touch=>{
  localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:touch?'low':'high',renderScale:1,autoQuality:false,dynRes:false}))
  localStorage.setItem('frontline.warcamp.arrival.v1','1')
  let n=34831; Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 },touch)
 const url=(process.env.PUBLIC_CHECK?'https://frontlineascendant.com':'http://127.0.0.1')+'/play.html?debug&nowarm&'+map+(legacy?'&forestFloor=legacy':'')
 await p.goto(url,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__game?.bootMs,undefined,{timeout:105000})
 const result=await p.evaluate(async({target,legacy,id,probe,smoke,reverse})=>{
  const game=window.__game,{gr,terrain,world,camp}=game,c=gr.camera,r=gr.renderer
  await r.setAnimationLoop(null)
  if(camp)camp.close()
  const plan=world.group.userData.biomeFloor
  if(!legacy&&!plan?.positions?.length)throw Error('No eligible placements on '+id)
  if(legacy&&plan)throw Error('Unexpected baseline')
  if(!target){
   // Target a well-populated tree edge, not an unrepresentative empty spawn.
   const cells=new Map()
   for(const [kind,x,z] of plan.positions){
    const key=Math.floor(x/14)+','+Math.floor(z/14)
    const record=cells.get(key)||{score:0}
    const weight=['windfall','tor','ledge','heartwood'].includes(kind)?4:1
    record.score+=weight
    if(!record.target||weight>record.weight){record.target=[x,z];record.weight=weight}
    cells.set(key,record)
   }
   const best=[...cells.values()].sort((a,b)=>b.score-a.score)[0]
   const [x,z]=best.target
   let yaw=0,score=-1e6
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8
    let q=0
    for(let d=2;d<=15;d+=2){
     const u=x+d*Math.sin(a),v=z+d*Math.cos(a)
     q-=(world.nav.isBlocked(u,v)?5:0)+Math.abs(terrain.heightAt(u,v)-terrain.heightAt(x,z))*.5
     if(world.col.resolveCircle({x:u,z:v},.45,terrain.heightAt(u,v),1.7,.04))q-=4
    }
    if(q>score){yaw=a;score=q}
   }
   target=[x,z,yaw]
  }
  const [x,z,yaw]=target,gl=r.backend.gl,px=new Uint8Array(4)
  const visible=()=>{let n=0;world.group.traverse(m=>{if(m.userData.veg?.startsWith('woodland/'))n+=m.count});return n}
  const fields=[]
  world.group.traverse(m=>{if(m.userData.veg?.startsWith('woodland/'))fields.push(m)})
  async function draw(i,hide=false){
   const d=15-11*i/31,u=x+Math.sin(yaw)*d,v=z+Math.cos(yaw)*d
   c.position.set(u,terrain.heightAt(u,v)+1.66,v);c.fov=68
   c.lookAt(x,terrain.heightAt(x,z)+.49,z);c.updateProjectionMatrix();c.updateMatrixWorld()
   world.veg.update(.1,c.position,true,c,68)
   const start=performance.now()
   game.updateScenery(.05,gr.lodScale)
   gr.update(0,0,false)
   if(hide)for(const m of fields)m.visible=false
   r._nodes.nodeFrame.update();gr.render()
   if(r.backend.isWebGPUBackend)await r.backend.device.queue.onSubmittedWorkDone()
   else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
   if(hide)for(const m of fields)m.visible=true
   return [performance.now()-start,gr.frameTris,gr.frameCalls,visible()]
  }
  for(let i=0;i<(smoke?4:reverse?96:32);i++)await draw(i%32)
  const frames=[]
  if(probe){
   const rows=[],cost={}
   for(let j=0;j<8;j++){
    const hide=j%4===0||j%4===3
    const times=[]
    for(let i=0;i<32;i++){
     times.push((await draw(i,hide))[0])
     if(!j)for(const m of fields){
      const k=m.userData.veg+'-'+m.userData.vegLevel
      cost[k]=(cost[k]||0)+m.count*m.geometry.index.count/96
     }
    }
    rows.push([hide?'hidden':'visible',times.reduce((a,b)=>a+b,0)/32,times.sort((a,b)=>a-b)[16]])
   }
   return {rows,cost}
  }
  if(!smoke)for(let pass=0;pass<3;pass++)for(let i=0;i<32;i++)frames.push(await draw(i))
  await draw(29)
  r._nodes.nodeFrame.update();gr.render()
  const image=r.domElement.toDataURL('image/jpeg',.88).split(',')[1]
  const {positions,...stats}=plan||{}
  return {target,backend:gr.backend,boot:game.bootMs,stats,visible:visible(),frames,image}
 },{target,legacy,id,probe,reverse,smoke:!!process.env.PUBLIC_CHECK})
 if(probe){writeFileSync(out+'probe-'+label+'.json',JSON.stringify(result));console.log(label,result.rows);await p.close();continue}
 target=result.target
 const {image,...data}=result
 console.log(label,data.backend,data.stats.zone,data.visible,data.stats.buildMs,errors)
 const path=out+(process.env.PUBLIC_CHECK?'public-':reverse?'repeat-':'')+label
 writeFileSync(path+'.json',JSON.stringify(data))
 writeFileSync(path+'.jpg',Buffer.from(image,'base64'))
 if(errors||!legacy&&!data.visible||image.length<20000)throw Error('Check capture for '+label)
 await p.close()
 }
}}finally{await browser.close()}
