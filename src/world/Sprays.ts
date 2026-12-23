import type {BranchOptions,PaintedMesh} from './Crownpine'
import {hash2} from '../core/math'
type Point=[number,number,number]
export type SprayDesign='A'|'B'|'C'
const {sin,cos}=Math
const colors=[0x294e32,0x3e703b,0x5c9145,0x79ab4e,0xa1c962,0xb9d879] as const

/** Local x follows the shoot. z spreads to either side. UVs above 2 address the cutout sheet. */
export function sprayBranch(g:PaintedMesh,origin:Point,angle:number,lod:number,o:BranchOptions,design:SprayDesign){
 const {length:L,width:W,droop:D,seed,tint=1,palette=colors,snow=false,wind=1,curvature=.068,fullness=1}=o
 const rich=o.v4===true
 const rand=(i:number)=>hash2(i,seed,791)
 const dx=cos(angle),dz=sin(angle),turn=(rand(9)-.5)*.28
 function point(x:number,z:number,h:number,c:number,u:number,v:number,edge=0){
   const y=h+L*curvature*sin(x*3.14)-D*(.22*x+.78*x*x)
   const w=z+turn*x*x*L
   const flex=lod<2?wind*(.75+.25*rand(6))*x*x:0
   const a=angle+(rich?1.08:.73)*z/W
   const ao=rich?(.39+.61*x)*(.81+.19*edge):.46+.58*x
   const i=g.vertex([origin[0]+L*x*dx-w*dz,origin[1]+y,origin[2]+L*x*dz+w*dx],
     c<0?0x765139:snow&&c>1?0xd8e3e8:palette[c],tint*ao,u,v,flex*.3,flex*(.3+edge*.63))
   if(c>=0){
     const side=rich?.63+.16*edge:.55
     g.leafNormals.push(i,side*cos(a),rich?.96-.63*edge+.42*h/W:.94-.44*edge,side*sin(a))
   }
   return i
 }
 function tri(a:number,b:number,c:number){g.index.push(a,b,c,c,b,a)}
 // A woody rachis with a small triangular cross-section.
 if(design!=='B'&&lod<2){
   let last:number[]=[]
   for(const t of lod===0&&!rich?[0,.34,.67,.92]:[0,.52,.91]){
     const r=L*.023*(1.05-t)
     const row=[-1,0,1].map(s=>point(t,r*s,s===0?r:-r,-1,.5+s*.3,.54+.41*t))
     if(last.length)g.join(last,row)
     last=row
   }
   g.cap(last)
 }
 if(design==='A'){
   for(const side of [-1,1])for(let i=0;i<6;i++){
     const t=.055+i*.135,span=W*(.82-.52*t)*(.81+.27*rand(i+side+8))
     const at=(p:number,s:number,c:number)=>point(t+.24*p-.07*s,side*(p*span+s*.14*W),-span*.3*p*p,c,.45+.24*s,.04+.38*p,p)
     let prev=at(0,0,1)
     for(let k=0;k<3;k++){
       const mid=at((k+1)*.29,0,2)
       for(const s of [-1,1]){
         const tip=at(.45+.27*k,s*(.73+.24*rand(k*14+i))*(1-.22*k),3)
         const heel=at(.25+.29*k,s*.31,2)
         tri(prev,heel,tip)
         tri(prev,mid,tip)
       }
       prev=mid
     }
   }
   return
 }
 // Curved sheets are folded across the stem and pitched down at the margins.
 function card(t:number,end:number,offset:number,width:number,roll:number,tile:number,steps:number){
   let last:number[]=[]
   // Cut back the buried heels without rescaling the exposed feather UVs.
   // Keep the first row behind the fold even on four-segment sprays.
   const heel=offset!==0 ? .42 : t>0 ? .38 : lod===0 ? .19 : .33
   const start=rich ? Math.min(heel,.8/steps) : 0
   const rootWidth=lod>0 ? .30 : .40
   for(let j=0;j<=steps;j++){
     const f=j===0?start:j/steps
     const limit=rich ? (j===0 ? rootWidth : j===steps ? .48 : .86)
       : lod>0&&steps===2 ? (j===0 ? .52 : j===2 ? .45 : 1) : 1
     const row=[-limit,0,limit].map(s=>{
       const x=t+(end-t)*f-s*offset*.18/L
       const y=s*width*sin(roll)-Math.abs(s)*width*(rich?.48:.32)-Math.abs(offset)*f*f*.32
       return point(x,offset*f+s*width*cos(roll),y+(rich?.12:.065)*W, j===0?1:f===1?4:3,
         2+(tile%4+.008+.984*f)/4,(Math.floor(tile/4)+.5+.49*s)/2,Math.abs(s)*.62+.38*f)
     })
     if(j)for(let k=0;k<2;k++){
       tri(last[k],last[k+1],row[k])
       tri(last[k+1],row[k+1],row[k])
     }
     last=row
   }
 }
 const tile=snow?7:rich?[0,3,4,5][Math.floor(rand(42)*4)]:Math.floor(rand(42)*6)
 if(design==='B'){
   // Vary the pitch to fill gaps without stacking another fan on every limb.
   const span=rich ? (lod===2 ? 1.10 : 1.06) : (lod===2 ? 1.11 : 1)
   card(0,1,0,W*span,rich?.72*(rand(19)-.5):.16,lod===2&&!snow?5:tile,lod===0?4:2)
   // Keep a stable subset of crossing sprays, independent of camera or frame.
   if(lod<2&&o.pairs!==1&&(!rich||rand(32)<.22))card(.04,.96,0,W*(rich?.69:.71),rich?(rand(13)>.5?.86:-.86):-.83,snow?7:1,lod===0?3:2)
 }else{
   card(0,1,0,W*(rich?.71:.55),turn,tile,2)
   const pairs=Math.max(1,Math.round(o.pairs??3))
   for(const side of [-1,1])for(let k=0;k<pairs;k++){
     const slot=3*(k/pairs)**(o.spacing??1)
     const t=.06+slot*.22+(o.irregularity??.066)*rand(k+side+13)
     const lateral=W*side*(.98-(o.taper??.19)*slot)
     card(t,t+.38+.055*rand(7+k),lateral,W*(rich?.38:.315)*fullness,-side*(rich?.26+.42*rand(k+side+26):.53),snow?7:k===2?2:6,1)
   }
 }
}
