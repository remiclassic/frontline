import {Vector3 as V} from 'three/webgpu'
import {hash2,TAU} from '../core/math'
import {PaintedMesh} from './Crownpine'
import {oakVertex} from './OakSpray'
import type {OakDesign} from './BotanicalProfiles'

const {sin,cos}=Math
const spring=[0x123f36,0x164c37,0x256536,0x428331,0x65a632,0x94c832,0xbedd39,0xe1e957]
const copper=[0x73322a,0x87382a,0xa94327,0xc35621,0xdb792b,0xf49b26,0xffbc36,0xffdf75]
export type OakBud={p:V,r:number,a:number,id:number}
export type OakStudy={paint?:boolean,family?:number,volume?:boolean,composition?:boolean,shading?:boolean,groups?:boolean,allModules?:boolean,noCore?:boolean,noLeaves?:boolean,allFaces?:boolean,allShoots?:boolean,rectangle?:boolean,crossed?:boolean}

// Ten primary shoulders and a small set of interlocking secondary forks.
// Every sector paints its own cascade into the surface itself. Only the
// scalloped hem and raised margin blades need holes in the texture.
export function oakCrown(mesh:PaintedMesh,buds:OakBud[],design:OakDesign,lod:number,seed:number,autumn:boolean,study:OakStudy={}){
 const rich=design==='B',lean=design==='C',pal=autumn?copper:spring
 const forms=buds.filter(({id})=>id<10||[10,11,12,15,16,17].includes(id)||!lean&&[14,18].includes(id))
 const patches=forms.map(({p,a,id,r})=>{
  const center=p.clone()
  const size=r*(lean?1.206:rich?1.218:1.266)*(id===9?.94:id>=10?.92:1)
  if(id===0||id===4)center.y-=rich?.51:.49
  if(id===2||id===6)center.y-=.34
  if(id===3||id===7)center.y-=.21
  if(id===0)center.y+=rich?.32:.16
  if(rich&&id===3)center.add(new V(-.25,.29,.11))
  if(rich&&id===6)center.add(new V(.24,-.15,.21))
  if(id===9)center.x+=rich?.31:.06
  if(id===4)center.y-=.06
  if(id===11)center.add(new V(.27,-.42,.35))
  if(id===14)center.add(new V(.36,.31,.15))
  if(id===7)center.x-=rich?-.12:.24
  if(id===9)center.y-=.12
  return {center,a,id,size}
 })
 for(const patch of patches){
  const {center,a,id,size}=patch
  const rand=(j:number)=>hash2(j+id*231,seed,4554)
  const primary=id<10
  const height=(design==='A'?1.09:rich?.98:.99)*(.91+.21*rand(10))
  const n=lod?primary?12:8:primary?lean?16:20:12
  const hue=rand(22),bright=(.85+.19*hue)*(rich?1.02-.058*center.x:1)
  const shape=(b:number)=>.124*sin(3*b+id)+.085*cos(5*b-a)+.07*sin(b*2+a)
  function at(b:number,t:number,h:number){
   const wave=shape(b)
   return center.clone().add(new V(cos(b)*t*(1+wave),height*h+t*(.16*sin(b-a)+wave*.79),sin(b)*t*(.89+wave)).multiplyScalar(size))
  }
  const inside=(q:V)=>!study.allFaces&&patches.some(other=>{
   if(other===patch)return false
   const dx=q.x-other.center.x,dz=q.z-other.center.z,dy=(q.y-other.center.y-.08*other.size)*1.65
   return dx*dx+dy*dy+dz*dz<other.size*other.size*.595
  })
  const steps=lod?[[.035,.76,.02,6],[.67,.47,.49,4],[1.03,-.38,.96,2]]:
   [[.025,.76,.02,6],[.42,.65,.29,5],[.76,.39,.56,4],[.916,.04,.69,3],[1.025,-.415,.97,2]]
  const rings=steps.map(([t,h],i)=>Array.from({length:n},(_,j)=>{
   const b=a+j*TAU/n
   const bottom=i===steps.length-1
   return at(b,t*(bottom?1+.044*sin(7*b+id):1),h+(bottom?.073*cos(9*b+id):0))
  }))
  const upper=oakVertex(mesh,at(a,0,.76),10,.5,.06,pal[6],bright)
  const belly=Array.from({length:n},(_,j)=>{
   const b=a+TAU*j/n
   return at(b,.77,-.29+.09*sin(4*b))
  })
  const panels=n/4
  for(let panel=0;panel<panels;panel++){
   const tile=10+(id+panel)%4
   const under=oakVertex(mesh,at(a,0,-.4),tile,.5,.18,pal[0],1.13)
   const inner=Array.from({length:5},(_,i)=>{
    const j=(panel*4+i)%n,b=a+TAU*j/n
    const idx=oakVertex(mesh,belly[j],tile,i/4,.51,pal[2],.97)
    mesh.leafNormals.push(idx,cos(b),-.36,sin(b))
    return idx
   })
   const rows=steps.map(([t,,v,k],layer)=>Array.from({length:5},(_,i)=>{
    const j=(panel*4+i)%n,b=a+TAU*j/n
    const edge=layer===steps.length-1
    const level=k+(sin(b+id)>.69&&k>2?1:0)-(rich&&id===4&&k>2?1:0)
    const index=oakVertex(mesh,rings[layer][j],tile,i/4,v,pal[level],bright*(1+.08*sin(3*b-id)),edge?.25:.055)
    mesh.leafNormals.push(index,cos(b)*t,1.11-t*1.31,sin(b)*t)
    return index
   }))
   for(let i=0;i<4;i++){
    const j=(4*panel+i)%n,next=(j+1)%n
    const rim=rows[rows.length-2]
    mesh.index.push(upper,rows[0][i+1],rows[0][i])
    for(let layer=1;layer<rows.length;layer++){
     const verts=[rings[layer][j],rings[layer][next],rings[layer-1][j],rings[layer-1][next]]
     if(inside(verts[0].clone().add(verts[1]).add(verts[2]).add(verts[3]).multiplyScalar(.25)))continue
     const prev=rows[layer-1],row=rows[layer]
     mesh.index.push(prev[i],prev[i+1],row[i],prev[i+1],row[i+1],row[i])
    }
    if(!inside(belly[j]))mesh.index.push(rim[i],rim[i+1],inner[i],rim[i+1],inner[i+1],inner[i],under,inner[i],inner[i+1])
   }
  }
  if(study.noLeaves)continue
  const count=lod?rich&&primary?3:0:primary?rich?21:lean?8:14:lean?2:6
  for(let j=0;j<count;j++){
   const group=Math.floor(j/3)
   const b=rich&&!lod?a+TAU*(group+.19*rand(400+group))/Math.ceil(count/3)+(j%3-1)*.241:a+TAU*(j+.32*rand(j))/count
   const high=j%3===0,offset=high?.12:.42
   const base=at(b,offset,high?.79:.686)
   const bend=(rand(60+j)-.5)*.26
   const length=size*(high?.77:rich?.81:.715)*(.88+.24*rand(31+j))
   const width=length*(.393+.09*rand(88+j))
   const drop=(high?.48:rich?1.05:.99)*(.78+.42*rand(135+j))
   const tip=base.clone().add(new V(length*cos(b),-length*drop,length*sin(b)))
   if(inside(tip)||inside(base.clone().lerp(tip,.72)))continue
   let last:number[]=[]
   for(const t of lod?[0,.54,1]:[0,.31,.65,.855,1]){
    const arc=sin(t*Math.PI),angle=b+bend*t
    const q=base.clone().add(new V(length*t*cos(angle),length*(.125*arc-drop*t*t),length*t*sin(angle)))
    const span=study.rectangle?1:t===0?.51:t===1?.17:t>.8?.69:.99
    const row=(lod?[-1,1]:[-1,0,1]).map(s=>{
     const p=q.clone().add(new V(-sin(angle)*s,(bend*s-.27*Math.abs(s)),cos(angle)*s).multiplyScalar(span*width))
     const color=high?t<.4?5:t<1?6:7:t<.4?4:t<1?5:3
     const idx=oakVertex(mesh,p,(id+3*j)%10,.5+.49*s*span,.02+.96*t,pal[color],bright*(.86+.23*rand(j+151)),.32*t)
     mesh.leafNormals.push(idx,cos(angle+s*.44)*(.48+t),1.18-t,sin(angle+s*.44)*(.48+t))
     return idx
    })
    if(last.length)mesh.join(last,row,false)
    last=row
   }
  }
 }
}
