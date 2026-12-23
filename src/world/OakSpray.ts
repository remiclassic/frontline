import {Vector3 as V} from 'three/webgpu'
import {hash2,TAU} from '../core/math'
import {PaintedMesh} from './Crownpine'

export type SprayMode='A'|'B'|'C'|'D'|'fitted'|'rectangle'|'core'|'master'|'shell'
const {sin,cos}=Math
const forest=[0x105943,0x337f45,0x7daf38,0xd4dc43]
const gold=[0x94372a,0xd36925,0xef9627,0xffc437]
export function oakVertex(g:PaintedMesh,p:V,tile:number,u:number,v:number,color:number,shade:number,flutter=0){
 return g.vertex([p.x,p.y,p.z],color,shade,(tile%4+.025+.95*u)/4,
  1-(Math.floor(tile/4)+.025+.95*v)/4,Math.max(0,p.y/10-.23)**2*.67,flutter)
}

// A spray has a local growth direction, camber and roll. The fitting profile
// follows the painted silhouette from the petiole to the terminal lobe.
export function oakSpray(g:PaintedMesh,mode:SprayMode,p:V,r:number,a:number,id:number,light=1,autumn=false,lod=0){
 const pal=autumn?gold:forest,rnd=(i:number)=>hash2(id,i,725)
 const vec=(b:number,d:number,h:number)=>new V(cos(b)*d,h,sin(b)*d).multiplyScalar(r)
 function blade(base:V,b:number,length:number,w:number,lift:number,roll:number,tile:number,tone:number,reverse=false){
  const cluster=tile>=10
  const section=(mode==='master'||mode==='shell')&&lod===0&&cluster?[[.06,.4],[.48,.98],[.8,.92],[.99,.33]]:mode==='rectangle'?[[0,1],[.53,1],[1,1]]:
   lod>=2?[[.085,.56],[.61,1],[.98,.7]]:lod===1?[[.09,.5],[.58,1],[.97,.69]]:
   cluster?[[.05,.29],[.36,.79],[.61,1],[.81,.92],[.99,.34]]:[[.02,.42],[.28,.99],[.69,.99],[.97,.18]]
  let prev:number[]=[]
  for(const [t,span] of section){
   const arc=sin(t*Math.PI)
   const axis=base.clone().add(vec(b,length*t,length*(lift*t+((mode==='master'||mode==='shell')?.266:.165)*arc)))
   const row=(lod||(mode==='master'||mode==='shell')&&cluster?[-1,1]:[-1,0,1]).map(s=>{
    const q=axis.clone().add(vec(b+Math.PI/2,s*w*span,w*span*(s*roll-.26*Math.abs(s))))
    const v=oakVertex(g,q,tile,.5+.5*s*span,t,pal[t<.25?0:tone],light*(.81+.34*t),.48*t)
    g.leafNormals.push(v,cos(b+s*.57)*.86,.98+lift-.49*t+roll*s,sin(b+s*.57)*.86)
    return v
   })
   if(prev.length)reverse?g.join(row,prev,false):g.join(prev,row,false)
   prev=row
  }
 }
 function twig(b:number){
  let prev:number[]=[]
  for(let i=0;i<4;i++){
   const t=i/3,q=p.clone().add(vec(b,.68*t,.24*sin(t*2.7)-.14))
   const row=Array.from({length:4},(_,j)=>{
    const v=j*TAU/4,w=.036-.029*t
    return oakVertex(g,q.clone().add(vec(b+Math.PI/2,w*cos(v),w*sin(v))),14,j/4,t,0xffffff,.8)
   })
   if(i)g.join(prev,row)
   prev=row
  }
 }
 if(mode==='shell'){
  // Keep the outer half of each satellite. Understory sprays turn out
  // and down so a camera below the crown still sees a leaf face.
  const slot=id%8
  const center=slot===0
  const count=lod===2?center?5:3:center?6:lod===0?4:3
  for(let j=0;j<count;j++){
   const under=j===count-1||slot===5&&j%2===1
   const b=a+(center?j*2.4:(j-(count-1)*.5)*1.18)+.28*(rnd(j)-.5)
   const slope=under?.39:j===0?-.94:-.68+.42*rnd(j+8)
   const base=p.clone().add(vec(b,under?-.31:-.17,under?-.43:slot===5?-.04:.18))
   blade(base,b,1.15+.16*rnd(j+31),.75+.14*rnd(j+61),slope,.38*sin(j+id),10+(j+id)%4,under||slot===5||j===0?1:j%2+2,under)
  }
  if(!lod&&slot!==5)for(let j=0;j<3;j++){
   const b=a+1.86*j
   blade(p.clone().add(vec(b,.28,.15)),b+.19,.57,.25,.21-.28*j,.31*sin(id+j),(id+j)%10,j===1?3:2)
  }
  return
 }
 if(mode==='A'||mode==='C'){
  for(const b of [a-1.71,a+.18,a+2.13]){
   twig(b)
   for(let j=0;j<(mode==='A'?7:3);j++){
    const k=j+Math.round(b*61),f=.12+.54*rnd(k)
    blade(p.clone().add(vec(b,f,.24*sin(f*4)-.14)),b+(j%2?1:-1)*(.18+.93*rnd(k+41)),.51+.31*rnd(k+7),.27,-.54+.83*rnd(k+22),rnd(k+15)-.5,Math.floor(rnd(k+11)*10),j%3+1)
   }
  }
 }
 if(mode==='C'||mode==='core'){
  const top=oakVertex(g,p.clone().add(vec(a,.08,.24)),10,.5,.45,pal[1],.8)
  const bottom=oakVertex(g,p.clone().add(vec(a,0,-.24)),10,.5,.64,pal[0],.84)
  const row=Array.from({length:7},(_,i)=>oakVertex(g,p.clone().add(vec(a+i*TAU/7,.54+.13*rnd(i),.14*rnd(10+i)-.07)),10,.5+.14*cos(i),.56+.11*sin(i),pal[1],.82))
  row.forEach((v,i)=>g.index.push(top,row[(i+1)%7],v,bottom,v,row[(i+1)%7]))
 }
 if(mode==='D'){
  for(let j=0;j<21;j++){
   const b=a+j*2.4,low=j%3===0
   blade(p.clone().add(vec(b,.19*rnd(j),low?-.14:.14)),b,.82+.29*rnd(j+19),.36,low?-.4:.45*rnd(j+8)-.2,.73*sin(j),j%10,low?1:j%2+2)
  }
 }else if(mode!=='A'){
  if(mode==='master'&&!lod)for(let j=0;j<3;j++){
   const b=a+1.91*j
   blade(p.clone().add(vec(b,.27,.105)),b+.19,.55,.241,.26-.28*j,.31*sin(id+j),(id+j)%10,j===1?3:2)
  }
  const count=mode==='master'?[6,5,5][lod]:mode==='B'||mode==='rectangle'?6:mode==='C'?5:lod===0?5:lod===1?4:3
  for(let j=0;j<count;j++){
   const b=a+j*2.4+.45*rnd(j),low=j%3===0
   if(mode==='master'){
    blade(p.clone().add(vec(b,-.065,low?.02:.184)),b,.94+.28*rnd(j+31),.68+.17*rnd(j+61),low?-.79:-.66+.56*rnd(j+8),.56*sin(j+id),10+(j+id)%4,low?1:j%2+2)
    continue
   }
   blade(p.clone().add(vec(b,.035,low?.01:.24)),b,.86+.32*rnd(j+31),.54+.14*rnd(j+61),low?-.48:-.38+.46*rnd(j+8),.59*sin(j+id),10+(j+id)%4,low?1:j%2+2)
  }
 }
}
export function sprayStudy(mode:SprayMode){
 const g=new PaintedMesh()
 oakSpray(g,mode,new V(),1,.31,4)
 return g.build()
}
