// Original brush shapes. Each cell has its own silhouette and relief wash.
// The mesh supplies the species pigment and occlusion.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),resolve('node_modules/.tree-tools')]}))
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
for(const size of [1024,512]){
const data=await page.evaluate(size=>{
const sheet=document.createElement('canvas')
sheet.width=sheet.height=size
const c=sheet.getContext('2d')
c.scale(size/1024,size/1024)
let seed=772
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const ink=(v,a=1)=>'rgba('+[v,v,v,a].join(',')+')'
function stroke(d,col,w=1){
 c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))
}
function leaf(x,y,l,w,a,v,type=0){
 c.save();c.translate(x,y);c.rotate(a);c.scale(l/100,w/100)
 const half=type===1?'M0 0 L18 -17 13 -31 42 -25 51 -46 62 -20 79 -22 77 -14 100 0':
 type===2?'M0 0 Q27 -58 85 -39 Q107 -32 95 -10 L88 0':
 'M0 0 Q16 -34 54 -37 L51 -31 Q72 -30 100 0'
 for(const s of [1,-1]){
  c.save();c.scale(1,s)
  const g=c.createLinearGradient(0,0,98,0)
  g.addColorStop(0,ink(v-57));g.addColorStop(.55,ink(v-(s===1?0:38)));g.addColorStop(1,ink(v+30))
  c.fillStyle=g;c.fill(new Path2D(half+' L0 1Z'))
  stroke(half,ink(v+55,.75),1.9)
  for(let k=0;k<3;k++)stroke('M'+(15+k*17)+' 0 l28 -19',ink(v+31,.48),1.6)
  c.restore()
 }
 stroke('M0 0 Q50 -2 84 0',ink(v+48,.76),2)
 c.restore()
}
function bloom(x,y,r,v){
 for(let k=0;k<5;k++)leaf(x,y,r,r*.96,k*1.256+x,v+13*Math.sin(k),2)
 c.fillStyle=ink(242);c.beginPath();c.arc(x,y,r*.21,0,7);c.fill()
 c.fillStyle=ink(131);c.beginPath();c.arc(x,y,r*.1,0,7);c.fill()
}
for(let t=0;t<16;t++){
 c.save();c.translate(t%4*256,768-Math.floor(t/4)*256)
 c.beginPath();c.rect(4,4,248,248);c.clip()
 if([10,11,14,15].includes(t)){
   c.fillStyle=ink(162);c.fillRect(0,0,256,256)
   for(let j=0;j<38;j++){
    const x=256*rnd(),y=310*rnd()-25,w=2+10*rnd()
    const path='M'+x+' '+y+' q-14 -34 1 -70 t-1 -100'
    stroke(path,ink(65+55*rnd(),.67),w)
    c.save();c.translate(w*.63,0);stroke(path,ink(206+46*rnd(),.84),w*.34);c.restore()
   }
   if(t===14)for(let i=0;i<240;i++)leaf(245*rnd(),245*rnd(),25,21,6*rnd(),130+90*rnd())
   if(t===11)for(let i=0;i<16;i++)stroke('M'+rnd()*256+' '+rnd()*256+'l33 4',ink(63),5)
   if(t===15)for(let i=0;i<11;i++)stroke('M'+rnd()*256+' 0v256',ink(223),2)
 }else if(t===12)bloom(128,128,116,202)
 else if(t===13)leaf(10,128,235,204,0,200,1)
 else if(t===6||t===7){
   stroke('M6 126 Q100 111 243 130',ink(117),6)
   for(let i=11;i>=0;i--){
     const r=40-i*2.15
     for(const s of [-1,1]){
       const x=14+i*18,y=124+s*r*.4
       if(t===6)bloom(x+r*.63,y+s*r*.44,r*.96,149+5*i+22*rnd())
       else leaf(x,y,r*1.64,r*1.23,s*.92,171+35*rnd())
     }
   }
 }else{
   const count=t===8?17:t===9?11:6
   stroke('M8 128 L235 128',ink(125),7)
   for(let j=count-1;j>=0;j--){
    const f=j/count
    for(const s of [-1,1]){
     const x=10+166*f,y=128+s*(rnd()*10)
     const a=(.66+.59*Math.sin(f*3))*(t===8?1.18:1)
     const l=85+32*Math.sin(f*3)-16*f
     leaf(x,y,l,t===8?17:t===9?34:t===2?52:84,s*a,143+41*f+36*rnd(),t===1?1:0)
     if(t===4||t===5)bloom(x+22,y+s*(44+24*rnd()),27+14*rnd(),176+54*rnd())
    }
    if(t!==8)leaf(xSafe(f),129,78,62,.32*(rnd()-.5),164+38*rnd(),t===1?1:0)
   }
   if(t===4||t===5)for(let i=0;i<6;i++)bloom(45+32*i,118+30*rnd(),34,191+40*rnd())
   else leaf(154,128,94,58,0,209,t===1?1:0)
 }
 c.restore()
}
function xSafe(f){return 8+168*f}
return sheet.toDataURL('image/webp',.94).split(',')[1]
},size)
writeFileSync('src/world/botanical-'+size+'.webp',Buffer.from(data,'base64'))
}
}finally{await browser.close()}
