import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync,readFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1440,height:960}})
 const dir='docs/ironwild-botanical/'
 const {ids}=JSON.parse(readFileSync(dir+'final/metrics.json'))
 for(const id of ids){
   for(const [letter,count] of [['a',16],['w',12]]){
    const frames=new Set()
    for(let i=0;i<count;i++)frames.add(readFileSync(dir+'final/'+id+'-'+letter+i+'.webp').toString('base64'))
    if(frames.size<2)throw Error('Static '+id+' '+letter)
   }
   if(!existsSync(dir+'gpu/'+id+'.webp'))throw Error('Missing WebGPU '+id)
 }
 await p.goto(pathToFileURL(resolve(dir,'index.html')).href)
 const loaded=()=>p.evaluate(async()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{throw Error(i.src)})})))
 await loaded()
 await p.addStyleTag({content:'.bar{position:static}'})
 for(const id of ['hero','sign','textures','street','passes']){
   await p.locator('#'+id).screenshot({path:dir+id+'.png'})
 }
 for(const id of ids){
   await p.selectOption('#id',id)
   await loaded()
   if(['wisteria','lilac','elderFig'].includes(id))await p.locator('#specimen').screenshot({path:dir+id+'-sheet.png'})
 }
 for(const button of ['spin','wind']){
  await p.click('#'+button)
  await p.waitForTimeout(600)
  await p.click('#pause')
  if(!await p.locator('#motion').evaluate(i=>i.complete&&i.naturalWidth>0))throw Error(button)
 }
 console.log('Decoded gallery and checked motion for',ids.length,'IDs')
}finally{await b.close()}
