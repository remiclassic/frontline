import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const out='output/bark-v21/'
mkdirSync(out,{recursive:true})
const profile=process.env.PROFILE||'gl',mobile=profile==='mobile'
const frostReview={name:"winter-review",enforce:"pre",transform(code,id){
 if(id.endsWith("/dev/Review.ts"))return "import {FROSTFALL} from "+JSON.stringify("/src/world/Frostfall.ts")+";\n"+code.replace("const game = new Game(canvas);","if(params.get('map')==='frostfall')MAPS.frostfall=FROSTFALL;const game = new Game(canvas);")
}}
const server=await createServer({configFile:false,optimizeDeps:{entries:['play.html','review.html']},cacheDir:'node_modules/.wood-qa-'+profile,logLevel:'error',plugins:process.argv.includes("frostfall")?[frostReview]:[],server:{host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{for(const mode of process.argv.slice(2))for(const look of (process.env.LOOKS||'legacy,woodland').split(',')){
 const page=await browser.newPage({viewport:mobile?{width:960,height:420}:{width:2078,height:757},isMobile:mobile,hasTouch:mobile})
 page.on('pageerror',e=>console.log(e.message.slice(0,300)))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('unavailable'))console.log(m.text().slice(0,230))})
 await page.addInitScript(()=>{localStorage.setItem('frontline.warcamp.arrival.v1','1');let state=34831; Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)})
 const options=(profile==='gpu'?'webgpu':'webgl')+(mobile?'&touch&quality=low':'&notouch&quality=high')
 const dest=out+mode+'-'+profile+'-'+look
 const camp=['live','sculpted','seven'].includes(mode)
 const flags=options+'&nowarm'+(look==='default'?'':'&bark='+look)
 const poses={hollow:'15,4,85,0,.27',cairns:'-34,28,-64,0,-.5',silt:'13,6,16,-.78,.05',frostfall:'0,9,27,.84,-.14',oakheart:'-94.41,1.48,-10,.666,.14',valley:'-146.435,1.64,126.017,.666,.11',kingsfall:'-222,2.35,58,0,.22',vermilion:'177,2.55,21,3.14159,.16',hollowlands:'-51,19,-17,-.057,.31',briarwood:'-43,16,17,-1.18,-.114'}
 const url=camp?'play.html?camp&debug&'+flags+(mode==='live'?'&vegetation=legacy':'&sculpted&botanical=broad,birch,lilac,apple,cherry'+(mode==='seven'?'&oakV7=master':'')):
  'review.html?step&clean&frames=6&scene=woods&map='+mode+'&view='+poses[mode]+'&time='+(mode==='oakheart'?'sunset':'afternoon')+'&'+flags
 await page.goto(server.resolvedUrls.local[0]+url,{waitUntil:'commit'})
 await page.waitForFunction(camp=>camp?window.__game?.bootMs&&window.__game.camp:document.querySelector('canvas + img')?.naturalWidth,camp,{timeout:170000})
 const audit=await page.evaluate(async camp=>{
  const game=camp?window.__game:window.review.game
  const {gr,world,terrain}=game
  if(camp){await gr.renderer.setAnimationLoop(null);game.camp.walker.skip();game.camp.close()}
  const {woodland}=await import('/src/world/WoodlandBark.ts')
  const seen=new Set(),trees={}
  let bytes=0
  for(const g of world.veg.groups.filter(g=>g.meshes.length===5)){
   const u=g.meshes[0].userData
   const key=u.ironwood?'V8':u.pinkWisteria?'Pink':u.autumnMaple?'Maple':u.veg
   trees[key]=(trees[key]||0)+g.n
   for(const m of g.meshes){
    bytes+=m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength||0)
    if(seen.has(m.geometry))continue
    seen.add(m.geometry)
    for(const a of Object.values(m.geometry.attributes))bytes+=a.array.byteLength
    bytes+=m.geometry.index?.array.byteLength||0
   }
  }
  window.shoot=async pose=>{
   const c=gr.camera
   if(pose){
    const [x,z,a,d,h,tilt,hour,fov]=pose
    game.camp.alpine.set(hour,'clear')
    const px=x+d*Math.sin(a),pz=z+d*Math.cos(a)
    c.fov=fov;c.position.set(px,terrain.heightAt(px,pz)+h,pz)
    c.lookAt(x,c.position.y+tilt*d,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    for(let i=0;i<6;i++){world.veg.update(.5,c.position,true);(gr.renderer._nodes.nodeFrame.update(),gr.render());await new Promise(ok=>setTimeout(ok,85))}
   }
   gr.renderer._nodes.nodeFrame.update();gr.render();if(gr.frameCalls<10)throw Error("Scene skipped")
   const data=gr.renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
   const {textures,texturesSize,geometries,total}=gr.renderer.info.memory
   return {data,calls:gr.frameCalls,tris:gr.frameTris,textures,texturesSize,geometries,total,cam:[...c.position.toArray(),...c.quaternion.toArray(),c.fov]}
  }
  return {trees,bytes,woodland,backend:gr.backend,frames:{}}
 },camp)
 if(audit.woodland!==(look!=="legacy"))throw Error('Material mismatch')
 if(camp&&(!audit.trees.Pink||mode!=='seven'&&!audit.trees.V8))throw Error('Atlas fallback')
 const views=camp?{forest:[-96,-12.2,1.165,15.2,1.68,.225,13.05,78],oak:[-96.2,-26.5,1.64,4.6,1.45,.06,13.4,52],pink:[-24,26,1.52,5,1.58,.1,13.4,57],far:[-96,-16,1.23,39,4.1,.045,13.4,32],sunset:[-92.3,-16.7,1.45,12,1.65,.14,17.65,62],night:[-92.3,-16.7,1.45,12,1.65,.14,23,62],grove:[-92.3,-16.7,1.45,12,1.65,.14,13.4,62]}:{field:null}
 for(const [id,pose] of Object.entries(views)){
  const {data,...stats}=await page.evaluate(v=>window.shoot(v),pose)
  writeFileSync(dest+'-'+id+'.jpg',Buffer.from(data,'base64'))
  audit.frames[id]=stats
 }

 writeFileSync(dest+'.json',JSON.stringify(audit,null,2))
 console.log(dest,audit.backend,audit.bytes)
 await page.close()
}}finally{await browser.close();await server.close()}
