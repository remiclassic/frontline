import fs from 'node:fs'
const dir='docs/maple-night/'
const rows=JSON.parse(fs.readFileSync(dir+'probes.json'))
const strides=JSON.parse(fs.readFileSync('docs/warcamp-trees/strides.json'))
const assets='docs/maple-refined/'
const geometries=JSON.parse(fs.readFileSync(assets+'geometry.json')).map(({name,wood})=>{
 const b=fs.readFileSync(assets+name+'.bin'),off=8+16*b.readUInt32LE()
 const vertices=Array.from({length:wood*3},(_,i)=>{
  const o=8+16*b.readUInt16LE(off+i*2)
  return [0,2,4].map(k=>b.readInt16LE(o+k)/2850)
 })
 return {name,vertices}
})
function clip(poly,y,sign){
 const out=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  const A=(a[1]-y)*sign>=0,B=(b[1]-y)*sign>=0
  if(A)out.push(a)
  if(A!==B)out.push(a.map((v,k)=>v+(b[k]-v)*(y-a[1])/(b[1]-a[1])))
 }
 return out
}
// Clip each bark triangle to the walker's blocking height, then test its
// horizontal projection against the 34 cm player disc.
function hit(tris,x,y,z,low=.4,high=1.76){
 for(const t of tris){
  if(x<t.l||x>t.r||z<t.b||z>t.f||y+low>t.max||y+high<t.min)continue
  const poly=clip(clip(t.v,y+low,1),y+high,-1)
  let pos=false,neg=false
  for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length]
   const u=b[0]-a[0],v=b[2]-a[2],dx=x-a[0],dz=z-a[2]
   const d=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v||1)))
   if((dx-u*d)**2+(dz-v*d)**2<.34**2)return true
   const side=u*dz-v*dx
   pos||=side>0;neg||=side<0
  }
  if(poly.length>=3&&pos!==neg)return true
 }
 return false
}
const mask=JSON.parse(fs.readFileSync('docs/warcamp-trees/mask.json'))
const results=rows.map(({mat:m,r,inside,paths},id)=>{
 const x=m[12],z=m[14],res={id,x,z,r,inside}
 if(!paths.length)return res
 const samples=paths.flat().filter(p=>p[1]>=-.32).filter((_,j)=>mask[id][j]==='1')
 res.samples=samples.length
 for(const {name,vertices} of geometries){
  const tris=[]
  for(let i=0;i<vertices.length;i+=3){
   const v=vertices.slice(i,i+3).map(([x,y,z])=>[0,1,2].map(k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]))
   const [X,Y,Z]=[0,1,2].map(k=>v.map(a=>a[k]))
   tris.push({v,l:Math.min(...X)-.34,r:Math.max(...X)+.34,b:Math.min(...Z)-.34,f:Math.max(...Z)+.34,min:Math.min(...Y),max:Math.max(...Y)})
  }
  let hits=0,max=0,witness
  for(const p of samples)if(hit(tris,...p)){
   hits++
   const d=Math.hypot(p[0]-x,p[2]-z)
   if(d>max){max=d;witness=p}
  }
  let contact=0,torso=0,example
  for(const path of strides[id]){
   if(path.some(p=>hit(tris,...p)))contact++
   const at=path.findIndex(p=>hit(tris,...p,1.05,1.35))
   if(at>=0){
    torso++
    example??={from:path[0],step:at+1,at:path[at]}
   }
  }
  res[name]={hits,max,witness,contact,torso,example}
  res.walks=strides[id].length
 }
 return res
})
const summary={trees:rows.length,inside:rows.filter(t=>t.inside).length,matched:rows.filter(t=>t.r).length,sampled:results.filter(t=>t.samples).length,samples:results.reduce((n,t)=>n+(t.samples||0),0)}
for(const {name} of geometries)summary[name]={staticTrees:results.filter(t=>t[name]?.hits).length,walks:strides.flat().length,contactTrees:results.filter(t=>t[name]?.contact).length,torsoTrees:results.filter(t=>t[name]?.torso).length,torsoWalks:results.reduce((sum,t)=>sum+(t[name]?.torso||0),0)}
console.log(summary,results.find(t=>t.play?.hits||t.play?.contact))
const audit=JSON.parse(fs.readFileSync('docs/warcamp-trees/audit.json'))
summary.positions=strides.flat(2).length
summary.roads=audit.roads.reduce((s,r)=>s+r.points,0)
summary.newObstructions=audit.roads.reduce((s,r)=>s+r.added,0)
if(summary.newObstructions||summary.sampled!==39||geometries.some(({name})=>summary[name].staticTrees||summary[name].contactTrees))process.exitCode=1
fs.writeFileSync('docs/warcamp-trees/clearance.json',JSON.stringify({summary,results},null,2))
