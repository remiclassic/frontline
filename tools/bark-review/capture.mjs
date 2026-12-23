import {createServer} from 'vite'
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const plugin={name:'bark-study',enforce:'pre',transform(code,id){
 function hook(names,from,to){
  if(!code.includes(from))throw Error('Review hook changed: '+id)
  return "import {"+names+"} from '/tools/bark-review/palette.js'\n"+code.replace(from,to)
 }
 if(id.endsWith('/world/WoodlandBark.ts'))return code.replace(/export const woodland = [^;]*;/,'export const woodland = false;')
 if(id.endsWith('/world/Botany.ts'))return hook('tri','import { tri, type V3 }','import { type V3 }')
 if(id.endsWith('/world/Forest.ts'))return hook('bind','const model=g.build();','const model=bind(g,species,seed);')
 if(id.endsWith('/world/TreeLevels.ts'))return hook('finish,bind','if(HalfArray)','finish(g); if(HalfArray)').replace('const model=g.build();','const model=bind(g,type,seed);')
 if(id.endsWith('/world/Crownpine.ts'))return hook('atlas','const geo=g.build()', "const geo=g.build();atlas(geo,'pine',seed)")
 if(id.endsWith('/world/Ironwood.js')||id.endsWith('/world/PinkWisteria.js')){
  const type=id.endsWith('Ironwood.js')?'oak':'wisteria'
  return hook('atlas','return paintAtlas(g,', "atlas(g,'"+type+"',0);return paintAtlas(g,")
 }
}}
const server=await createServer({logLevel:'error',configFile:false,plugins:[plugin],server:{host:'127.0.0.1',watch:null,hmr:false},optimizeDeps:{entries:['review.html']},cacheDir:'node_modules/.bark-review'})
await server.listen()
const profile=process.env.PROFILE||'webgl'
const mobile=profile==='mobile',autumn=process.env.MAP==='oakheart'
const out=(process.env.BENCH?'output/bark/timing/':'output/bark/')+(autumn?'oakheart':'valley')+'-'+profile
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const bark of process.argv.slice(2)){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1152,height:648},isMobile:mobile,hasTouch:mobile})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 await page.addInitScript(()=>{let state=34831; Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)})
 const options=(profile==='gpu'?'webgpu':'webgl')+(mobile?'&touch&quality=low':'&notouch&quality=high')
 const scene=autumn?'map=oakheart&scene=oakheart&view=-103,2.12,-11,-1.75,.134':'map=valley&scene=woods&view=-136,1.68,134,.78,.15'
 await page.goto(server.resolvedUrls.local[0]+'review.html?'+options+'&nowarm&step&frames=5&clean&time=morning&'+scene+'&bark='+bark,{waitUntil:'commit'})
 await page.waitForFunction(()=>document.querySelector('canvas + img')?.naturalWidth,null,{timeout:180000})
 const result=await page.evaluate(async()=>{
  const game=review.game,r=game.gr
  const {MAP}=await import('/src/world/Layout.ts')
  const trees=[]
  const unique=new Set()
  let bytes=0
  for(const group of game.world.veg.groups)for(const m of group.meshes){
    if(!unique.has(m.geometry)){
     unique.add(m.geometry)
     for(const a of Object.values(m.geometry.attributes))bytes+=a.array.byteLength
     bytes+=m.geometry.index?.array.byteLength??0
    }
    if(['oak','broad','maple'].includes(m.userData.veg))for(let i=0;i<m.count;i++){
      const [x,y,z]=m.instanceMatrix.array.slice(16*i+12,16*i+15)
      trees.push([m.userData.veg,x,y,z,Math.hypot(x-game.fixedCam.x,z-game.fixedCam.z)])
    }
  }
  window.shot=(x,h,z,yaw,pitch,time,weather='clear')=>{
    game.fixedCam={x,y:game.terrain.heightAt(x,z)+h,z,yaw,pitch,fov:62}
    r.setEnvironment(time,weather,MAP.lighting,MAP.weather.precip)
    const start=performance.now()
    for(let i=0;i<5;i++){r.renderer._nodes?.nodeFrame?.update?.();game.frame(game.last+1000/60)}
    const data=document.querySelector('canvas').toDataURL('image/jpeg',.97)
    return {data,ms:performance.now()-start,...review.report(),bytes,textures:r.renderer.info.memory.textures}
  }
  return trees.sort((a,b)=>a[4]-b[4]).slice(0,6)
 })
 console.log(bark,result[0])
 if(!result.length)throw Error('No visible trees')
 const [,x,,z]=result[0]
 const views=autumn?{autumn:[x+5,1.65,z+6.36,.666,.21,'afternoon'],amber:[x+2.4,1.48,z+3.05,.666,.14,'sunset'],forest:[x-4,1.8,z-4,-2.356,.08,'morning']}:{detail:[x+1.65,1.35,z+2.1,.666,.04,'afternoon'],play:[-136,1.68,134,.78,.15,'morning'],grove:[x+4,1.64,z+5,.666,.11,'afternoon'],sunset:[x+3,1.6,z+3.82,.666,.16,'sunset'],night:[x+3,1.6,z+3.82,.666,.16,'night'],fog:[-136,1.68,134,.78,.15,'morning','fog']}
 for(const [id,view] of Object.entries(views)){
  const {data,...stats}=await page.evaluate(v=>window.shot(...v),view)
  const path=out+'/'+bark+'-'+id
  writeFileSync(path+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  writeFileSync(path+'.json',JSON.stringify({view,...stats}))
  console.log(id,stats.calls,stats.ms)
 }
 if(!autumn){
  const stats=await page.evaluate(async long=>{
   const game=review.game,r=game.gr,canvas=document.querySelector('canvas')
   const samples=[]
   for(let j=0;j<(long?25:7);j++){
    const start=performance.now()
    for(let i=0;i<10;i++){r.renderer._nodes?.nodeFrame?.update?.();game.frame(game.last+1000/60)}
    await new Promise(done=>canvas.toBlob(done,'image/jpeg',.5))
    if(j>=(long?5:1))samples.push((performance.now()-start)/10)
   }
   return {samples,...review.report()}
  },Boolean(process.env.BENCH))
  writeFileSync(out+'/'+bark+'-bench.json',JSON.stringify(stats))
 }
 await page.close()
}
}finally{await browser.close();await server.close()}


