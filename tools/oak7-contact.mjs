import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
 const [name,n,size,...files]=process.argv.slice(2),dir='docs/oak-v7/'
 const p=await b.newPage({viewport:{width:n*size,height:Math.ceil(files.length/n)*size}})
 await p.setContent('<body style="margin:0;background:#213027">'+files.map(x=>'<img style="vertical-align:top;object-fit:contain" width="'+size+'" height="'+size+'" src="data:image/webp;base64,'+readFileSync(dir+x+'.webp').toString('base64')+'">').join(''))
 await p.screenshot({path:dir+name+'.png'})
}finally{await b.close()}



