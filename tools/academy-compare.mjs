import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}))
const browser=await chromium.launch({channel:'chrome'})
const dir=resolve('output/academy')
try{
 const page=await browser.newPage({viewport:{width:2892,height:893}})
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 for(const [view,name] of [['approach','Entrance'],['path','Worn approach'],['left','Western gate'],['inspection','Placement check']]){
   await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#17151b;color:#ffe2b3}
    article{min-width:0}header{height:83px;padding:0 33px;display:flex;justify-content:space-between;align-items:center;font:34px Georgia}
    span{font:600 21px Arial;color:#cbb799;letter-spacing:3px;text-transform:uppercase}
    img{display:block;width:1440px;height:810px}
   </style>`+['pass-two','after'].map((file,i)=>`<article><header>${i?'Revised':'Previous'}<span>${name}</span></header><img src="${file}/${view}.jpg"></article>`).join(''))
   await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
   await page.screenshot({path:resolve(dir,'compare-'+view+'.jpg'),quality:96})
 }
}finally{await browser.close()}
