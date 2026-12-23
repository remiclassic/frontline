import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const dir='docs/crownpine-v4/'
const [task,profile]=process.argv.slice(2)
try{
const mobile=profile==='mobile',gpu=profile==='gpu'
const p=await b.newPage({viewport:mobile&&task==='camp'?{width:844,height:390}:{width:mobile?390:960,height:mobile?844:900},hasTouch:mobile,isMobile:mobile})
p.on('pageerror',e=>console.log(e.message.slice(0,500)))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,350))})
p.setDefaultTimeout(100000);const root='http://127.0.0.1:5792/'
if(task==='proto'){
 await p.goto(root+'tools/crown.html?proto'+(gpu?'&gpu':''))
 await p.waitForFunction(()=>window.draw)
 await p.evaluate(()=>import('/tools/crown-prototypes.js'))
 for(const id of ['v2','A','B','C']){
  if(!profile)for(const view of ['top','low','end']){
   await p.evaluate(([id,view])=>window.branchView(id,view),[id,view])
   await p.locator('canvas').first().screenshot({path:dir+id+'-'+view+'.png'})
  }
  await p.evaluate(id=>window.timeBranch(id),id)
 }
 writeFileSync(dir+'proto'+(profile||'')+'.json',JSON.stringify(await p.evaluate(()=>window.results),null,2))
}else if(task==='sheets'){
 await p.setViewportSize({width:1440,height:900})
 await p.goto(pathToFileURL(resolve(dir,'index.html')).href)
 await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 for(const id of ['compare','bough','form','lod','seed','camp','turn','light','render','detail','firstperson','optimization','sprays','groves','court','walkthrough'])
   await p.locator('#'+id).screenshot({path:dir+id+'-sheet.png'})
}else if(task==='map'){
 await p.goto(root+'review.html?webgl&notouch&nowarm&quality=high&clean&time=morning&lens=62&weather=clear&gpu&'+(profile==='briarwood'?'map=briarwood&scene=briarwood':'map=valley&scene=woods'),{waitUntil:'commit'})
 await p.waitForFunction(()=>!!window.review?.game,null,{timeout:220000})
 await p.evaluate(()=>import('/tools/crown-map.js'))
}else if(task==='camp'){
 await p.goto(root+'play.html?camp&debug&nowarm'+(profile==='v3'?'&crownV3':'')+(gpu?'':'&webgl')+(mobile?'&touch&quality=low':'')+(profile==='old'?'&legacyFir':''))
 await p.waitForFunction(()=>window.__game?.bootMs,null,{timeout:220000})
 await p.evaluate(async()=>{
 const {gr,camp}=window.__game
 await gr.renderer.setAnimationLoop(null)
 camp.walker.skip()
 })
 await p.evaluate(()=>import('/tools/crown-camp.js'))
}else{
 await p.goto(root+'tools/crown.html?'+(profile==='v3'?'crownV3':'')+(task==='probe'?'&probe':'')+(gpu?'&gpu':''))
 await p.waitForFunction(()=>window.draw)
 const snap=async(name,params)=>{
 const result=await p.evaluate(o=>window.draw(o),params)
 if(name==='hero'||profile||name==='original')writeFileSync(dir+name+'.json',JSON.stringify(result))
 await p.waitForTimeout(150)
 await p.locator('canvas').first().screenshot({path:dir+name+'.png'})
 }
 if(task!=='bench'&&profile!=='v3')await snap('hero'+(profile||''),{width:mobile?390:600,level:mobile?1:0})
 if(task==='all'||task==='test'){
 for(const legacy of [true,false])await snap(legacy?'plate':'branch',{legacy,branch:true})
 await snap('heroclay',{mode:'clay'})
 }
 if(task==='all'){
 for(const version of ['v1','v2','v3','v4'])await snap(version,{version})
 await snap('branch3',{version:'v3',branch:true})
 for(const legacy of [true,false])for(const mode of ['clay','black','paint'])
 if(legacy||mode!=='paint')await snap((legacy?'original':'hero')+(mode==='paint'?'':mode),{legacy,mode})
 for(const light of ['night','overcast','sunset'])await snap(light,{light})
 for(const [name,angle] of [['side',1.57],['quarter',.785]])await snap(name,{angle})
 for(const detail of ['bark','leaf'])await snap(detail,{detail})
 for(let level=0;level<5;level++)await snap('lod'+level,{mode:'solo',level,width:320})
 for(const habit of ['young','mature','slender','broad','mountain','dense','elder','windswept','hero'])await snap('variant-'+habit,{habit,width:360,mode:'solo'})
 }
 if(task==='forest'){
 await p.evaluate(()=>import('/tools/crown-grove.js'))
 await p.waitForTimeout(300)
 await p.locator('canvas').first().screenshot({path:dir+'forest'+(profile||'')+'.png'})
 await p.evaluate(()=>{
   const {cam,r,scene}=window.benchContext
   cam.position.set(-6,7,12);cam.lookAt(9,7,-19);r.render(scene,cam)
 })
 await p.locator('canvas').first().screenshot({path:dir+'canopy'+(profile||'')+'.png'})
 }
 if(task==='coverage')await p.evaluate(()=>import('/tools/crown-coverage.js'))
 if(task==='probe'||task==='bench'){await p.evaluate(()=>window.draw({width:600}));await p.evaluate(()=>import('/tools/crown-bench.js'))}
}
if(['camp','bench','map','coverage','probe'].includes(task)){
 const data=await p.evaluate(()=>window.results)
 for(const [name,image] of Object.entries(data.images||{}))writeFileSync(dir+name+(profile||'')+'.png',Buffer.from(image.split(',')[1],'base64'))
 delete data.images
 writeFileSync(dir+task+(profile||'')+'.json',JSON.stringify(data,null,2))
}
}finally{await b.close()}

