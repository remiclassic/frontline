import {CatmullRomCurve3,Vector3 as V,BufferAttribute} from 'three/webgpu'
import {hash2,TAU} from '../core/math'
import {PaintedMesh} from './Crownpine'
import {habits,traits} from './BotanicalProfiles'
import type {Growth} from './CrownGrowth'

const {sin,cos}=Math
// Main leader stations, in metres. The long low left arm counterbalances
// the rising right fork. Each row names the parent station, elbow and tip.
const arms=[
 [3,-1.94,3.88,.34,-3.78,4.68,.85,1.59],
 [4,1.77,4.88,-.45,3.52,6.08,-1.08,1.77],
 [4,-.51,4.32,-2.2,-1.25,5.86,-3.48,1.92],
 [5,-1.78,5.45,.52,-3.06,6.71,.14,1.91],
 [5,.86,5.66,1.66,2.37,5.39,2.61,1.6],
 [6,1.22,6.17,-1.69,1.84,7.36,-2.47,1.83],
 [6,-1.32,6.48,1.76,-1.43,6.99,3.06,1.54],
 [7,1.82,7.09,.32,2.22,7.89,1.12,1.76],
 [7,-.77,7.37,-.31,-1.64,8.02,-.43,1.67],
 [8,.79,8.09,-.49,.36,8.86,-.5,1.61],
]
// Two orthogonal views baked from the same scaffold. Crop the empty
// foot and shoulder regions before rasterization. Both planes share a draw.
export function skyline(habit:Growth,autumn:boolean){
 const g=new PaintedMesh(),h=9.8*traits[habit][0]
 const slot=Math.max(0,habits.indexOf(habit))*2
 for(let i=0;i<2;i++){
  const column=(slot+i)%4+(autumn?4:0),row=Math.floor(slot/4)
  let prev:number[]=[]
  for(const [y,w] of [[-.015,.37],[.29,.38],[.39,.99],[.87,.99],[1.02,.65]]){
   const edge=[-w,w].map(x=>g.vertex(i?[0,h*y,-h*x]:[h*x,h*y,0],0xffffff,1,
    (column+.5+x/2.04)/8,1-(row+.5-(y-.5)/2.04)/4))
   if(prev.length)g.join(prev,edge,false)
   prev=edge
  }
 }
 return g.build()
}

export function ironwoodOak(lod:number,seed=66,autumn=false,habit:Growth='mature'){
 if(lod>=3)return skyline(habit,autumn)
 const mesh=new PaintedMesh(),rnd=(n:number)=>hash2(n,seed,821)
 const [height,width,,lean,fork,twist]=traits[habit]
 const young=habit==='young',old=habit==='elder'||habit==='hero'
 const thick=young?.54:old?1.29:habit==='slender'?.69:habit==='broad'?1.11:1
 const point=(x:number,y:number,z:number)=>new V(x,y,z)
 function vertex(p:V,tile:number,u:number,v:number,color:number,light:number,flutter=0){
  const idx=mesh.vertex([p.x,p.y,p.z],color,light,(tile%2+.025+.95*u)/2,(tile<2?1:0)*.5+.0125+.475*v,
   lod<2?Math.max(0,p.y/10-.23)**2*.67:0,lod<2?flutter:0)
  return idx
 }
 const rootCount=young?5:old?9:7
 function wood(nodes:V[],radii:number[],sides:number){
  const curve=new CatmullRomCurve3(nodes),n=(nodes.length-1)*(nodes.length>8&&lod<3?[4,3,2][lod]:lod===0&&sides>=6?2:1)
  let side=point(0,0,1),prev:number[]=[]
  for(let i=0;i<=n;i++){
   const t=i/n,axis=curve.getTangent(t),p=curve.getPoint(t)
   if(Math.abs(axis.dot(side))>.98)side=point(1,0,0)
   const across=axis.clone().cross(side).normalize()
   side=across.clone().cross(axis).normalize()
   const f=t*(nodes.length-1),j=Math.min(nodes.length-2,Math.floor(f))
   const radius=radii[j]+(radii[j+1]-radii[j])*(f-j)
   const base=nodes.length>8&&p.y<1.35
   const ring=[]
   for(let k=0;k<=sides;k++){
    const a=k*TAU/sides+t*1.42,rib=sin(5*a-5*t)+.36*cos(a*3+2*t)
    const r=radius*(1+.105*rib+.045*sin(2*a))
    const q=p.clone().addScaledVector(side,r*cos(a)).addScaledVector(across,r*sin(a))
    if(nodes.length>8&&p.y<2.12){
     // Continuous buttresses share every ring with the bole. Vary both
     // the heel length and the rate at which the flute rolls into soil.
     const u=Math.max(0,Math.min(1,(2.12-p.y)/2.5))
     const theta=k*TAU/sides
     const angle=theta+.39*u+.052*sin(3*theta)
     const flute=(.5+.5*cos(rootCount*theta))**1.35
     const reach=thick*(1.66+.57*sin(3*theta+seed))*Math.min(1,(u/.82)**2.25)*flute
     const size=r+reach
     const blend=Math.min(1,u*3.4)
     q.lerp(point(p.x+size*sin(angle),p.y+.125*u*flute,p.z+size*cos(angle)),blend)
    }
    
    ring.push(vertex(q,base?3:2,k/sides,base?.32+t*2.8:t,0xb46c40,(.89+.29*rib-.12*cos(a))*(base?.77:1)))
   }
   if(i){
    // Restart UVs on the same ring where the moss tile gives way to bark.
    if(nodes.length>8&&!base&&curve.getPoint((i-1)/n).y<1.35){
     prev=prev.map((v,j)=>mesh.vertex([mesh.p[3*v],mesh.p[3*v+1],mesh.p[3*v+2]],0xb46c40,.77,
      (.025+.95*j/sides)*.5,.0125+.475*(i-1)/n,mesh.motion[2*v],0))
    }
    mesh.join(prev,ring,false)
   }
   prev=ring
  }
  mesh.cap(prev.slice(0,-1))
 }
 const trunk=[point(0,-.38,0),point(-.25,.64,.05),point(.12,1.83,.19),point(.51,2.98,-.07),point(.33,3.92,-.19),point(-.32,4.96,.13),point(-.37,5.89,.31),point(.23,6.73,.12),point(.38,7.63,-.17),point(.23,8.85,-.44)]
 trunk.forEach((p,i)=>{p.x*=twist;p.z+=sin(i*1.11)*.32*(rnd(22)-.5)})
 wood(trunk,[1.26,.99,.77,.81,.72,.63,.54,.44,.29,.08].map(r=>r*thick),[rootCount*7,rootCount*4,rootCount*2,9,7][lod])
 
 const stem=mesh.index.length
 const buds:{p:V,r:number,a:number,id:number}[]=[]
 arms.forEach(([station,x,y,z,tx,ty,tz,size],i)=>{
  if(young&&[0,2,6].includes(i)||habit==='slender'&&i===4)return
  const base=trunk[station],a=(rnd(56+i)-.5)*.31,shift=(rnd(120+i)-.5)*.68+fork*(9-i)
  const sweep=habit==='windswept'?.48*ty:0
  const end=point(tx*cos(a)-tz*sin(a)+sweep*.36,ty+shift,tz*cos(a)+tx*sin(a))
  const mid=point(x+sweep*.19,y+shift*.52,z)
  const knee=base.clone().lerp(mid,.43);knee.y+=i===0?.37:i%2?.34:.09;knee.z+=i%2?.35:-.3
  const crook=mid.clone().lerp(end,.56);crook.y-=i===0?.54:.23;crook.z+=i%2?-.22:.24
  const branch=thick*(.47-.024*i)
  const bearing=Math.atan2(end.z-mid.z,end.x-mid.x)
  wood(lod===2?[base,mid,end]:[base,knee,mid,crook,end],
    (lod===2?[1.13,.61,.15]:[1.22,.92,.62,.51,.13]).map(v=>v*branch),[8,6,4,3,3][lod])
  const r=size*(habit==='dense'?1.18:old?1.05:1)
  buds.push({p:end,r,a:bearing,id:i})
  const side=bearing+(i%2?-1:1)*1.34
  const tip=mid.clone().add(point(cos(side)*1.16,1.07+rnd(i+170)*.78,sin(side)*1.16))
  if(i===4)tip.set(3.51,4.82,1.62)
  if(lod<3){
   const elbow=mid.clone().lerp(tip,.47);elbow.y+=.22
   wood([mid,elbow,tip],[branch*.67,branch*.44,.04],lod?4:6)
   if(!lod){
    const twig=crook.clone().lerp(end,.79).add(point(-sin(side)*.49,.53,cos(side)*.49))
    wood([crook,crook.clone().lerp(twig,.62).add(point(.07,.14,0)),twig],[branch*.42,.087,.022],4)
   }
  }
  if(lod<2||i%2===0)buds.push({p:tip,r:r*.74,a:side,id:i+13})
 })
 const skeleton=mesh.index.length
 const colors=autumn?[0x862e22,0xe76924,0xffb525,0xffdb53]:[0x194c36,0x267443,0x66a433,0xb6cd37]
 // A scalloped mantle with a recessed underside. Surface brushwork covers
 // the interior. Only exposed margins receive cutout leaves.
 for(const {p,r,a,id} of buds){
  const n=[14,10,8,7,6][lod],scale=r*(lod===2?1.10:1)
  const light=id===17?.51:.73+.48*rnd(202+id)
  const crown=(angle:number,t:number,h:number)=>p.clone().add(point(cos(angle)*scale*t,h*scale,sin(angle)*scale*t*.91))
  const top=vertex(crown(a,.13,.66),0,.5,.96,colors[3],light)
  const base=vertex(crown(a,.08,-.49),0,.5,.07,colors[0],.76)
  const ring=(t:number,h:number,k:number)=>Array.from({length:n+1},(_,j)=>{
   const b=a+j*TAU/n,lobe=.094*sin(3*b+id)+.065*cos(5*b-id)
   const q=crown(b,t*(1+lobe),h+.18*sin(b+a)+lobe*1.29)
   const ix=vertex(q,0,j/n,k===2?.68:.19,colors[k],light*(1+.18*sin(b+id)))
   mesh.leafNormals.push(ix,cos(b),k===2?.94:-.27,sin(b))
   return ix
  })
  const upper=ring(.68,.41,2),rim=ring(.87,-.14,1)
  mesh.join(upper,rim,false)
  for(let j=0;j<n;j++)mesh.index.push(top,upper[j+1],upper[j],base,rim[j],rim[j+1])
 }
 const mass=mesh.index.length
 for(const {p,r,a,id} of buds){
  const count=(id<12?[15,10,7,5,4]:[8,4,3,2,0])[lod]
  for(let j=0;j<count;j++){
   const b=a+TAU*j/count+.16*rnd(id*30+j),high=lod<2&&j%4===1,low=j%3===0&&!high
   const radial=point(cos(b),0,sin(b)),side=point(-sin(b),0,cos(b))
   const tilt=.26*sin(b*3+id),start=high?.08:low?.44:.38
   const center=p.clone().addScaledVector(radial,r*start)
   center.y+=r*((high?.69:low?.28:.53)+.16*sin(b+a))
   const w=r*(lod?.54:.39),len=r*(high?.83:.79)
   let prev:number[]=[]
   for(const t of lod>=2?[0,1]:[0,.45,1]){
    const row=(lod?[-1,1]:[-1,0,1]).map(s=>{
     const q=center.clone().addScaledVector(radial,len*t).addScaledVector(side,s*w*(.63+.37*t))
     q.y+=r*(tilt*s*.53-.12*Math.abs(s)-(.63+.31*rnd(j+id))*t*t)
     const index=vertex(q,1,.5+.49*s,1-t,colors[t===0?1:high?3:low?1:2],(.68+.57*rnd(313+id+j))*(t===0?.8:1.12),t*.44)
     mesh.leafNormals.push(index,cos(b+s*.46),1.23-t,sin(b+s*.46))
     return index
    })
    if(prev.length)mesh.join(prev,row,false)
    prev=row
   }
  }
 }
 return finishOak(mesh,stem,skeleton,mass,width,height,lean)
}

export function finishOak(mesh:PaintedMesh,stem:number,skeleton:number,mass:number,width:number,height:number,lean:number){
 const geo=mesh.build()
 geo.userData.stages={stem,skeleton,mass}
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)+lean*Math.max(0,pos.getY(i)-.5))
 geo.scale(width,9.8*height/geo.boundingBox!.max.y,width)
 for(const key of ['normal','color','treeMotion']){
  const attr=geo.attributes[key],signed=key==='normal'
  const values=signed?new Int8Array(attr.array.length):new Uint8Array(attr.array.length)
  for(let i=0;i<values.length;i++)values[i]=Math.round((signed?127:255)*Math.max(signed?-1:0,Math.min(1,attr.array[i])))
  geo.setAttribute(key,new BufferAttribute(values,attr.itemSize,true))
 }
 return geo
}
