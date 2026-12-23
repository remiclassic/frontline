import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const [task='test',pass='final']=process.argv.slice(2)
const root='http://127.0.0.1:5792/'
const dir='docs/ironwild-botanical/'
const folder=dir+pass+'/'
mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1200,height:800}})
 let errorCount=0
 p.on('pageerror',e=>{if(errorCount++<3)console.log(e.message.slice(0,480))})
 p.on('console',m=>{if(m.type()==='error'&&errorCount++<3) console.log(m.text().slice(0,440))})
 await p.goto(root+'tools/botanical.html?'+(task==='gpu'?'gpu':''))
 await p.waitForFunction(()=>window.nursery,null,{timeout:45000})
 const {ids,habits,backend}=await p.evaluate(()=>window.nursery)
 console.log(backend)
 const snap=async(name,opts)=>{
  const bytes=await p.evaluate(o=>window.nursery.draw(o),opts)
  writeFileSync(folder+name+'.webp',Buffer.from(bytes,'base64'))
 }
 if(task==='bench'){
   await p.evaluate(()=>import('/tools/botanical-bench.js'))
   writeFileSync(dir+'bench.json',JSON.stringify(await p.evaluate(()=>window.results),null,2))
 }else if(task==='forest'){
   await p.evaluate(()=>import('/tools/botanical-grove.js'))
   await p.locator('canvas').first().screenshot({path:dir+'forest.png'})
 }else{
 const stats=await p.evaluate(()=>window.nursery.stats())
 writeFileSync(folder+'metrics.json',JSON.stringify({backend,ids,habits,stats}))
 for(const id of (task==='test'?['oak','maple','wisteria','lilac','elderFig','apple','palm','dead','cactus','cypress']:ids)){
  await snap(id,{id,size:task==='all'?720:440})
  if(task!=='all')continue
  await snap(id+'-old',{id,old:true})
  await snap(id+'-gray',{id,gray:true})
  await snap(id+'-compact',{id,level:1,compact:true})
  for(const detail of ['trunk','leaf'])await snap(id+'-'+detail,{id,detail})
  for(const habit of habits)await snap(id+'-'+habit,{id,habit,size:340})
  for(let level=0;level<5;level++)await snap(id+'-l'+level,{id,level,size:320})
  for(let j=0;j<16;j++)await snap(id+'-a'+j,{id,angle:.43+j*Math.PI/8,size:384})
  for(let j=0;j<12;j++)await snap(id+'-w'+j,{id,time:j*.34,size:384})
  await snap(id+'-fall',{id,autumn:true})
  console.log(id)
 }
 await snap('crownpine',{id:'crownpine'})
 }
 if(errorCount)throw Error('Browser issues '+errorCount)
}finally{await b.close()}
