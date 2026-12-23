import {Carver} from './Fortifications'
import {Surface} from './TimberFinish'
import {finishes,socket} from './WorldStandard'
import {quad,tri,shade,type V3} from '../render/creatures/Sculpt'

// The two cached four-trunk casts share sockets, but not blade angles or grain.
export function sampleBay(variant:0|1|2,near=true,seed=183){
 const c=new Carver(near,seed),a=c.a
 for(let i=0;i<4;i++){
  const r=(k:number)=>c.rand(i+19,k)
  const x=(i-1.5)*.75,h=4.19+r(1)*.36,rotation=.29*(r(2)-.5)
  const reach=.62+.48*r(3),radius=.447+.061*r(4),width=.367+.017*r(5)
  const peak:V3=[x+.33*(r(6)-.5),h+reach,.29*(r(7)-.5)]
  const row=1+Math.floor(7*r(8)),reverse=r(9)>.5
  const bark=finishes.logs[Math.floor(r(10)*finishes.logs.length)]
  const cleave=Math.floor(10*r(11))
  const grain=(u:number,y:number,z:number):[number,number]=>{
   const along=.052+.88*(y+.24)/(peak[1]+.24)
   return [reverse?1-along:along,(row+.5+.67*(u-x)+.29*z)/8]
  }
  function ring(t:number){
   return Array.from({length:10},(_,j):V3=>{
    const angle=Math.PI*(j+.5)/5+rotation
    const rad=.943+.074*r(20+j)+.025*r(50+j*5+t)
    const u=width*Math.cos(angle)*rad,z=radius*Math.sin(angle)*rad
    const shoulder=h+.22*Math.sin(angle+rotation*16)+.17*(r(90+j)-.5)
    const slice=.38+.32*r(110+j)
    const k=t===4?(j===cleave?.13:1-slice+.13*(r(130+j)-.5)):1
    const y=[-.23,.54,2.44,shoulder,shoulder+(peak[1]-shoulder)*slice][t]
    return [Math.max(-1.5,Math.min(1.5,x+u*k+(peak[0]-x)*(1-k))),y,z*k+peak[2]*(1-k)]
   })
  }
  const rings=[0,1,2,3,4].map(ring)
  for(let j=0;j<10;j++){
   const next=(j+1)%10,start=a.vertexCount
   for(let t=0;t<3;t+=near?1:3){
    const l=rings[t],u=rings[near?t+1:3]
    quad(a,l[j],u[j],u[next],l[next],shade(bark,.91+.15*r(150+j)))
   }
   c.paint(start,grain)
   const cut=a.vertexCount,b=rings[3],d=rings[4]
   const exposed=shade(finishes.axe,.86+.17*r(170+j))
   // Keep torn remnants of bark on some lower facets. The ridge and
   // shoulder are part of the same trunk, including at the distant tier.
   tri(a,b[j],d[j],b[next],j===cleave?bark:shade(exposed,.77))
   tri(a,d[j],d[next],b[next],shade(exposed,.94))
   tri(a,d[j],peak,d[next],exposed)
   c.finish.cover(cut,Surface.Axe)
   c.paint(cut,grain)
   for(let v=start;v<a.vertexCount;v++){
    const y=a.pos[3*v+1]
    const foot=Math.max(0,1-Math.max(0,y)/.58)
    const lift=v<cut?1:.63+.37*Math.min(1,Math.max(0,(y-h+.15)/reach))
    for(let k=0;k<3;k++)a.col[v*3+k]*=lift*(1-foot*(k===1?.42:.56))
   }
   if(near&&j===cleave){
    const mid=(q:number,dy:number):V3=>b[j].map((p,k)=>p+(b[next][k]-p)*q+(k===1?dy:.009*(k===0?p-x:p))) as V3
    tri(a,mid(.35,0),mid(.53,0),mid(.64,-.19-.46*r(12)),0x382a29)
   }
  }
 }
 for(const side of [-1,1])c.face(side===1?0:Math.PI,0,0,()=>{
  for(const y of socket.rail){
   c.beam(-1.5,y,1.5,y,.539,.485,.361,0x836846)
   // One strap at the joint, a small pin at the other end.
   const end=side*1.32
   c.plate(end,y,.757,.35,.454)
   if(near)c.bolt(-side*1.12,y,.72,.056)
  }
  if(side<0||variant===1)c.beam(-1.14,1.14,1.14,3.34,.528,.326,.316,0x735e43)
  if(side>0&&variant===2)for(const s of [-1,1]){
   c.beam(s*1.18,1.13,s*.08,3.39,.529,.31,.32)
   if(near)c.bolt(s*1.04,1.41,.704)
  }
 })
 return c
}


