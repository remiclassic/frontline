import {Color} from 'three/webgpu'
import {tri as draw} from '/src/render/creatures/Sculpt.ts'

// Only Botany's wood primitives use this wrapper. Keep the original RGB until
// skyline crown averaging and the motion mask have consumed it.
const palettes={
 woodland:[0x332a1d,0x55452f,0x786347,0xa28e73],
 weathered:[0x302e2b,0x504e48,0x726e65,0xaaa698],
 chestnut:[0x35281e,0x594333,0x845f43,0xb18c68],
 ancient:[0x2b2a22,0x484334,0x695e40,0x97917a]
}
const choice=new URLSearchParams(location.search).get('bark')
const ramp=Object.hasOwn(palettes,choice)&&palettes[choice].map(hex=>new Color(hex))
const patches=new WeakMap()
const skip=new Set([0xaa5933,0xcf8046,0xe8b780,0x335740,0x45966f,0xa76228,0xc88737,0x7c4828,0xb7cdda])
const moss=new Color(0x68703a), grey=new Color(0x969184)
const clamp=x=>Math.max(0,Math.min(1,x))
export function tri(g,a,b,c,paint,shade=1){
 const start=g.col.length
 draw(g,a,b,c,paint,shade)
 if(!ramp||start===g.col.length||skip.has(paint))return
 let list=patches.get(g)
 if(!list)patches.set(g,list=[])
 list.push(start,shade,paint)
}
export function bind(g,type,seed){
 const geo=g.build(),list=patches.get(g)
 if(list&&type!=='cactus')patches.set(geo,{list,type,seed})
 return geo
}
export function finish(g){
 const patch=patches.get(g)
 if(!patch)return
 patches.delete(g)
 const {list,type,seed}=patch
 const {position:p,color:c}=g.attributes
 const cool=['pine','cedar','cypress','larch','snowpine','fir'].includes(type)
 const variation=Math.sin(seed*2.4)
 const tint=new Color(1+.045*variation-(cool?.13:.04),1,.99+(cool?.21:0)-variation*.055)
 const pigment=new Color(),base=new Color()
 for(let j=0;j<list.length;j+=3){
   const i=list[j]/3,s=list[j+1],hex=list[j+2]
   const t=s<.72?clamp((s-.33)/.39):s<1?1+(s-.72)/.28:2+clamp((s-1)/.76)
   const k=Math.min(2,Math.floor(t))
   base.copy(ramp[k]).lerp(ramp[k+1],t-k).multiply(tint)
   if(type==='oak')base.lerp(grey,.14*clamp(s-.4))
   if(type==='birch')base.lerp(pigment.set(hex).multiplyScalar(s),.83)
   const nativeMoss=hex===0x928437||hex===0x778033||hex===0x628436||hex===0x607034
   for(let v=i;v<i+3;v++){
     const y=p.getY(v),ancient=choice==='ancient'
     const patchiness=.62+.36*Math.sin(3*p.getX(v)+seed+2*p.getZ(v)+y)
     const amount=nativeMoss?1:clamp(1-y/(ancient?2.85:1.12))*patchiness*(ancient?1.16:.36)
     pigment.copy(base).lerp(moss,amount).multiplyScalar(1+.06*variation)
     if(y<0) {pigment.r*=.4; pigment.g*=.44; pigment.b*=.52}
     c.setXYZ(v,pigment.r,pigment.g,pigment.b)
   }
 }
}

// Use the same UV boundaries as the tree materials. The paint remains
// multiplicative, retaining the atlas grain and root detailing.
export function atlas(g,type,seed){
 if(!ramp)return
 const {uv,color,position}=g.attributes
 const ink=new Color()
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  const pine=type==='pine'
  if(pine ? u>1||v<.5 : v>.25||(type==='oak'?u<.5:u<1/3||u>2/3))continue
  const shade=color.getX(i)/(pine?.36:.48)
  ink.copy(ramp[2]).multiplyScalar(.35+shade*.76)
  const y=position.getY(i)
  ink.lerp(moss,clamp(1-y/(choice==='ancient'?2.4:1.1))*(.55+.35*Math.sin(seed+position.getX(i)*3))*(choice==='ancient'?1:.43))
  color.setXYZ(i,ink.r*(pine?.83:1.4),ink.g*(pine?1:1.8),ink.b*(pine?1.12:2.15))
 }
}
