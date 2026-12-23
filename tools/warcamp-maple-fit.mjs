import fs from 'node:fs'
// Collapse the union of the three packed wood meshes into offset prisms.
// Clip in X and Z before fitting vertical spans so sloped roots remain low.
const dir='docs/maple-refined/',step=.10,cells=new Map()
function clip(poly,axis,plane,sign){
 const out=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  const A=(a[axis]-plane)*sign>=0,B=(b[axis]-plane)*sign>=0
  if(A)out.push(a)
  if(A!==B)out.push(a.map((x,k)=>x+(b[k]-x)*(plane-a[axis])/(b[axis]-a[axis])))
 }
 return out
}
for(const {name,wood} of JSON.parse(fs.readFileSync(dir+'geometry.json'))){
 const b=fs.readFileSync(dir+name+'.bin'),off=8+16*b.readUInt32LE()
 for(let i=0;i<wood;i++){
  const vs=[0,1,2].map(j=>{
   const v=8+16*b.readUInt16LE(off+6*i+2*j)
   return [0,2,4].map(k=>b.readInt16LE(v+k)/2850)
  })
  if(vs.every(v=>v[1]>5))continue
  const xx=vs.map(v=>Math.floor(v[0]/step)),zz=vs.map(v=>Math.floor(v[2]/step))
  for(let x=Math.min(...xx);x<=Math.max(...xx);x++)for(let z=Math.min(...zz);z<=Math.max(...zz);z++){
   let poly=vs
   for(const [k,i] of [[0,x],[2,z]])poly=clip(clip(poly,k,i*step,1),k,(i+1)*step,-1)
   if(!poly.length)continue
   const y=poly.map(v=>v[1]),key=x+','+z,spans=cells.get(key)??[]
   spans.push([Math.floor(Math.min(...y)*50),Math.ceil(Math.max(...y)*50)])
   cells.set(key,spans)
  }
 }
}
const boxes=[]
for(const [key,spans] of cells){
 const [x,z]=key.split(',').map(Number)
 let prev
 for(const [l,h] of spans.sort((a,b)=>a[0]-b[0])){
  if(!prev||l>prev[3]+2){prev=[x,z,l,h];boxes.push(prev)}
  else prev[3]=Math.max(prev[3],h)
 }
}
fs.writeFileSync('tools/warcamp-maple-fit.json',JSON.stringify(boxes))
console.log(boxes.length)
