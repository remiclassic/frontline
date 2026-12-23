import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const b=await chromium.launch({channel:'chrome'})
try{
const page=await b.newPage()
for(const size of [1024,512]){
 const data=await page.evaluate(size=>{
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d')
 c.scale(size/512,size/512)
 let seed=31337
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function line(d,color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(d))}
 function fill(d,color){c.fillStyle=color;c.fill(new Path2D(d))}
 // The midrib splits each blade into a warm light plane and a cool folded plane.
 function blade(x,y,a,s,l){
 c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
 const left='M0 0 Q-27 6 -19 27 L-15 24 Q-19 37 2 59 Q-3 28 0 0'
 const right='M0 0 Q21 4 19 18 L15 17 Q25 32 2 59 Q-3 28 0 0'
 const wash=c.createLinearGradient(0,0,0,57)
 wash.addColorStop(0,'#41514d');wash.addColorStop(.54,'rgb('+l+','+l+','+(l-20)+')');wash.addColorStop(1,'#ffefa0')
 fill(left,wash);fill(right,wash);fill(right,'#24434344')
 line('M0 5 Q-3 27 2 53 M-1 28 L-12 18 M0 37 L12 24','#fff9b566',1.2)
 line('M-16 30 Q-13 44 2 59 L9 50','#fff8b0ba',1.7)
 c.restore()
 }
 for(let tile=0;tile<4;tile++){
 c.save();c.translate(tile%2*256,tile>1?256:0)
 c.beginPath();c.rect(0,0,256,256);c.clip()
 if(tile<2){
  if(!tile){
   c.fillStyle='#687a66';c.fillRect(0,0,256,256)
   for(let y=215;y>=-62;y-=32)for(let x=-15;x<290;x+=34)blade(x+rand()*22,y+rand()*19,rand()-.5,.9+rand()*.47,145+80*rand())
  }else{
   for(const [x,y,a,s] of [[112,86,1,1.83],[146,78,-.95,1.75],[94,117,.57,1.91],[154,113,-.51,1.93],[130,120,.02,2.15],[107,47,.64,1.52],[149,43,-.63,1.54],[126,21,.02,1.98]])blade(x,y,a,s,178+72*rand())
  }
 }else{
 c.fillStyle='#99867b';c.fillRect(0,0,256,256)
 for(let i=-1;i<19;i++){
 const x=i*16,t=22*rand()-11
 const d='M'+x+' -5 q'+(t*2)+' 46 0 98 t0 84 t0 91'
 line(d,'#52495888',12);line(d,'#473646',3)
 c.save();c.translate(5,0);line(d,'#ffdd987a',4);c.restore()
 for(let j=0;j<7;j++){
 const y=260*rand()
 line('M'+(x+12*rand())+' '+y+' q'+(rand()*9-5)+' -10 3 -32',rand()<.5?'#ffddaa99':'#372337aa',rand()*2+.6)
 }
 }
 for(const [x,y] of [[55,95],[190,178]]){
 for(let j=4;j>0;j--){c.beginPath();c.ellipse(x,y,j*3,j*6,.27,0,7);c.fillStyle=['','#402839','#f1b77f','#604352','#d7a177'][j];c.fill()}
 }
 if(tile===3)for(let j=0;j<560;j++){
 const x=rand()*256,y=rand()*255
 if(y<110+52*Math.sin(x*.048)+rand()*44){c.fillStyle=rand()<.55?'#69a043':'#aabb4b';c.fillRect(x,y,2+rand()*7,rand()*6)}
 }
 }
 c.restore()
 }
 return canvas.toDataURL('image/webp',.96).split(',')[1]
 },size)
 writeFileSync('src/world/oak-v2-'+size+'.webp',Buffer.from(data,'base64'))
}
}finally{await b.close()}
