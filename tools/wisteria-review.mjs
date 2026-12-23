import {build} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/wisteria-v1/'
await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:dir,emptyOutDir:false,lib:{entry:'tools/wisteria-viewer.js',name:'Wisteria',formats:['iife'],fileName:()=> 'viewer.js'}}})
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 await page.waitForFunction(()=>window.plate!==undefined)
 for(const name of ['front','detail','three','side','back','night','clay','structure','foot','top','bark','flowers','wire']){
  const mode=['night','clay','structure','flowers','wire'].includes(name)?name:'paint'
  const data=await page.evaluate(([n,m,w])=>window.plate(n,m,w),[name,mode,process.argv[2]?640:1440])
  writeFileSync(dir+name+'.webp',Buffer.from(data,'base64'))
  if(process.argv[2]&&name==='three')break
 }
}finally{await b.close()}
