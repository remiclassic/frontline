import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const dir='docs/oak-v7/'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:2010,height:1050}})
 if(process.argv.includes('--measure')){
  const files=['front','medium','forest','distant','mobile']
  const results=await p.evaluate(async urls=>{
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=1000
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),masks=[],values=[]
   for(const url of urls){
    const image=new Image()
    image.src=url
    await image.decode()
    ctx.drawImage(image,0,0)
    const data=ctx.getImageData(0,0,1000,1000).data
    const mask=new Uint8Array(1000000)
    let pixels=0,light=0
    for(let i=0;i<mask.length;i++){
     const k=i*4
     if(Math.hypot(data[k]-data[0],data[k+1]-data[1],data[k+2]-data[2])>29){
      pixels++;mask[i]=1
      light+=.213*data[k]+.715*data[k+1]+.072*data[k+2]
     }
    }
    const previous=masks.length===4?masks[0]:masks.at(-1)||mask
    let union=0,both=0
    for(let i=0;i<mask.length;i++){union+=mask[i]|previous[i];both+=mask[i]&previous[i]}
    values.push({pixels,brightness:light/pixels,iou:both/union})
    masks.push(mask)
   }
   return values
  },files.map(v=>'data:image/webp;base64,'+readFileSync(dir+'7-'+v+'.webp').toString('base64')))
  writeFileSync(dir+'transitions.json',JSON.stringify(Object.fromEntries(files.map((v,i)=>[v,results[i]])),null,2))
 }else{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(dir+'index.html')).href)
  console.log(await p.evaluate(async()=>{
   await Promise.all([...document.images].map(img=>img.decode()))
   if(!document.querySelector('table'))throw Error('Missing data')
   document.querySelectorAll('figcaption').forEach(el=>el.style.fontSize='23px')
   return document.images.length
  }))
  if(errors.length)throw Error(errors.join(' '))
  for(const id of ['families','strip','structure','development','neutral','leaves','turn','depth','wood','landmark','lod','mobile','cost','walk','noon','night','stand']){
   await p.locator('#'+id).screenshot({path:dir+(id==='strip'?'comparison':id)+'.png'})
  }
 }
}finally{await b.close()}

