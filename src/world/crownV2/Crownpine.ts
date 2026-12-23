import { paintAtlas } from '../WoodlandBark';
import * as T from 'three/webgpu'
import {hash2,TAU} from '../../core/math'

export interface CrownpineOptions {
  habit?:Habit; skirt?:number; lean?:number; seed?:number; height?:number; girth?:number; spread?:number; density?:number
  volume?:number; tiers?:number; bend?:number; asymmetry?:number; roots?:boolean
  wind?:number; palette?:readonly [number,number,number,number,number,number]
}
type Point=[number,number,number]
const {sin,cos}=Math
export class PaintedMesh {
  p:number[]=[]; c:number[]=[]; uv:number[]=[]; motion:number[]=[]; index:number[]=[]
  leafNormals:number[]=[]
  vertex(p:Point,color:number,shade:number,u:number,v:number,bend=0,flutter=0){
    const tint=new T.Color(color).multiplyScalar(shade)
    this.p.push(...p); this.c.push(tint.r,tint.g,tint.b)
    this.uv.push(u,v); this.motion.push(bend,flutter)
    return this.p.length/3-1
  }
  join(a:number[],b:number[],closed=true){
    for(let i=0;i<a.length-(closed?0:1);i++){
      const j=(i+1)%a.length
      this.index.push(a[i],a[j],b[i],a[j],b[j],b[i])
    }
  }
  cap(a:number[],reverse=false){
    for(let k=1;k<a.length-1;k++)this.index.push(a[0],a[reverse?k+1:k],a[reverse?k:k+1])
  }
  build(){
    const g=new T.BufferGeometry()
    for(const [key,data,size] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2],['treeMotion',this.motion,2]] as const)
      g.setAttribute(key,new T.Float32BufferAttribute(data,size))
    g.setIndex(this.index);g.computeVertexNormals()
    const normal=new T.Vector3()
    for(let i=0;i<this.leafNormals.length;i+=4){
      const a=this.leafNormals
      normal.set(a[i+1],a[i+2],a[i+3]).normalize()
      g.attributes.normal.setXYZ(a[i],normal.x,normal.y,normal.z)
    }
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

export const habits = {
  young: {height:7.4, girth:.62, spread:.56, tiers:6, density:.91, skirt:.28},
  mature: {},
  slender: {height:14, girth:.8, spread:.74, tiers:10, skirt:.30, density:.86},
  broad: {height:10.6, girth:1.2, spread:1.17, tiers:7, bend:.86, density:1.14},
  mountain: {height:9, girth:.94, spread:.92, tiers:7, lean:1.74, skirt:.38, density:.91},
  dense: {height:12.4, girth:.93, spread:.88, tiers:10, density:1.16, skirt:.29},
  elder: {height:12, girth:1.28, spread:1.04, tiers:6, density:.82, skirt:.46, lean:.43},
  snow: {height:11, girth:1.08, spread:.93, tiers:8, density:1.07, bend:1.14, skirt:.37},
} as const
export type Habit=keyof typeof habits
type Colors=NonNullable<CrownpineOptions['palette']>
const greens:Colors=[0x34533a,0x426949,0x598449,0x87b157,0xb2ce69,0xb9d977]

export interface BranchOptions {
  length:number; width:number; droop:number; seed:number
  curvature?:number; taper?:number; pairs?:number; spacing?:number; fullness?:number
  irregularity?:number; tint?:number; wind?:number; palette?:Colors; snow?:boolean
}

// A spray is a closed fan with a thin lenticular cross-section. The two hubs
// give it depth. Short vertices between terminal points cut the open notches.
export function featherBranch(g:PaintedMesh,base:Point,angle:number,lod:number,o:BranchOptions){
  const {length:L,width:W,droop,seed,curvature=.08,taper=.82,pairs=3,spacing=1,
    fullness=1,irregularity=.14,tint=1,wind=1,palette=greens,snow=false}=o
  const rand=(i:number)=>hash2(seed,i,847), turn=(rand(11)-.5)*.22
  const dx=cos(angle),dz=sin(angle)
  const curve=(t:number)=>curvature*L*sin(Math.PI*t)-droop*(.64*t+.36*t*t)
  const motion=lod<2?wind*(.71+rand(17)*.34):0
  function spray(start:number,end:number,side:number,span:number,half:number,tips:number,id:number){
    const phase=rand(id+40)
    const drop=(.29+.26*phase)*Math.abs(span)
    const hue=tint*(.85+.28*phase)
    function point(t:number,s:number,lift:number,shade:number,lower=false){
      const f=start+(end-start)*t
      const y=curve(f)+lift-drop*(.52*t+.48*t*t)-Math.abs(s)*half*.43
      const lateral=side*span*t+s*half+turn*f*f*L
      const a=angle+side*t*.67+s*.26
      const n=lower?-.28:.92-.45*t-.2*Math.abs(s)
      const flex=f*f*motion
      const v=g.vertex([base[0]+L*f*dx-lateral*dz,base[1]+y,base[2]+L*f*dz+lateral*dx],
        snow&&!lower&&shade>1?(shade>=4?0xf4f6f7:0xa6bfd1):palette[shade],hue*(.37+.73*f)*(lower?.8:1),
        .5+.41*s,.024+.44*t,flex*.34,flex*(.38+.58*t))
      g.leafNormals.push(v,cos(a)*(.48+.19*t),n,sin(a)*(.48+.19*t))
      return v
    }
    const top=point(.46,0,half*.53,2), low=point(.43,0,-half*.66,0,true)
    const rim=lod===2?[point(0,.47,-half*.21,1),point(0,-.47,-half*.21,1)]:[point(0,0,0,1)]
    for(let j=0;j<2*tips-1;j++){
      const s=j/(tips-1)-1
      const t=(j%2?.64:.99)-.17*Math.abs(s)+irregularity*(rand(id*19+j)-.5)
      rim.push(point(t,s*(j%2?.72:1),0,j%2?2:(j===tips-1?4:3)))
    }
    rim.forEach((v,i)=>{
      const next=rim[(i+1)%rim.length]
      g.index.push(top,next,v,low,v,next)
    })
  }
  if(lod===2){
    spray(0,1,0,0,W*.96,3,28)
    return
  }
  const count=lod===0?pairs:Math.max(1,pairs-1)
  for(let k=0;k<count;k++)for(const side of [-1,1]){
    const id=k*2+side+5
    const t=(k/count)**spacing
    const root=.018+t*.75+rand(id)*.046
    const reach=(.43+.07*rand(20+id))*(1-.12*t)
    spray(root,root+reach,side,W*(.96-t*taper*.68)*(.86+.26*rand(id+30)),
      W*(lod===0?.46:.54)*(1-.36*t)*fullness,lod===0?3:2,id)
  }
  // Curved shoot running through the branchlet sockets.
  const core=(f:number,s:number,h:number,c:number)=>{
    const w=turn*f*f*L+s*W*fullness
    const flex=f*f*motion
    const v=g.vertex([base[0]+L*f*dx-w*dz,base[1]+curve(f)+h*W,base[2]+L*f*dz+w*dx],
      snow&&c>=2?0xd2e1ea:palette[c],tint*(.51+.5*f),.5+s*.6,.03+f*.44,flex*.34,flex*(.38+.58*f))
    const a=angle+s*.88
    g.leafNormals.push(v,cos(a),h<0?.17:1.32,sin(a))
    return v
  }
  let prev:number[]=[]
  for(const t of lod===0?[0,.38,.72]:[0,.55]){
    const w=(.39-.18*t)*(lod===0?1:1.17)
    const row=[core(t,-w,-.13,1),core(t,0,.16,t===0?1:3),core(t,w,-.13,1)]
    if(prev.length)g.join(prev,row)
    else g.cap(row,true)
    prev=row
  }
  const point=core(1,0,-.03,4)
  prev.forEach((v,i)=>g.index.push(v,prev[(i+1)%prev.length],point))
}

export function crownpine(lod:number,o:CrownpineOptions={}){
  const {seed=66,height=11.2,girth=1,spread=1,density=1,volume=1,tiers=8,bend=1,
    asymmetry=1,roots=true,wind=1,palette=greens,skirt=.38,lean=0}= {...habits[o.habit??'mature'],...o}
  const snow=o.habit==='snow'
  if(!Number.isInteger(lod)||lod<0||lod>4)throw new RangeError('Crownpine LOD must be 0–4')
  const g=new PaintedMesh(),rand=(i:number)=>hash2(i,seed,719)
  const axis=(t:number):Point=>[.24*sin(t*8)*asymmetry+lean*t*t,11.2*t,.19*t*t*asymmetry]
  // Axial rings run clockwise as seen from above.
  function wood(path:Point[],r:number[],n:number,a?:number){
    let last:number[]=[]
    path.forEach(([x,y,z],k)=>{
      const row=Array.from({length:n+1},(_,i)=>{
        const u=i/n*TAU+.09*k, size=r[k]*(1+.12*sin(5*u)+.08*cos(3*u))
        const dx=size*cos(u), dz=-size*sin(u)
        const p:Point=a===undefined?[x+dx,y,z+dz]:[x-dx*sin(a),y+dz,z+dx*cos(a)]
        return g.vertex(p,y<.15?0x51412a:0x916044,(.77+.23*cos(u*5))*(k?1:.61),.01+.98*i/n,.515+.47*(a===undefined?Math.min(1,y/4.1):k/(path.length-1)),lod<2?.045*(y/11.2)**2*wind:0)
      })
      if(k)g.join(last,row,false)
      last=row
    })
    g.cap(last.slice(1))
  }
  const stem=lod===4?[0,.51]:lod<2?[0,.045,.12,.26,.42,.68,.92]:[0,.32,.91]
  wood(stem.map(axis),stem.map(t=>girth*(.56*(1-t)+.32*Math.exp(-t*19))),[15,10,6,4,3][lod])
  if(roots&&lod<2)for(let i=0;i<7;i++){
    const a=i*TAU/7+rand(i)*.34
    wood([.29,.62,1.18+rand(i+4)*.21].map((d,k)=>[d*cos(a),[.85,.32,-.035][k],d*sin(a)]),[.27,.26,.048].map(r=>r*girth),lod?4:7,a)
  }
  // A continuous, offset skyline at long range. Keep the leaned leader,
  // shoulder and low skirt at the same elevations as the near tree.
  if(lod>=3){
    const n=lod===3?8:6
    const rows=lod===3?8:4
    let last:number[]=[]
    for(let j=0;j<rows;j++){
      const f=j/rows
      const row=Array.from({length:n},(_,i)=>{
        const a=-i*TAU/n+j*.68
        const u=rand(53+i+13*j)
        const radius=spread*(3.45-3.21*f)*(.91+.17*u)*(j%2?.69:1)*(1+.26*lean*cos(a))
        const [x,y,z]=axis(skirt-.144*bend+(1-skirt+.144*bend)*f)
        return g.vertex([x+radius*cos(a),y+.89*(rand(i+72*j)-.5)+(j%2?.27:-.24),z+radius*sin(a)],
          snow?0xc7d9e4:palette[j%2?1:u>.45?3:2],.78+.2*f,.4,.25)
      })
      if(j)g.join(last,row)
      else g.cap(row,true)
      last=row
    }
    const point=g.vertex(axis(1),snow?0xffffff:palette[4],1,.5,.38)
    last.forEach((v,i)=>g.index.push(v,last[(i+1)%n],point))
  }else{
    const count=Math.max(2,Math.round(tiers))
    for(let j=0;j<count;j++){
      const f=j/(count-1)
      const n=Math.max(3,Math.round((7-2.6*f)*density))
      const angle=j*2.4+.95*rand(102+j)
      for(let i=0;i<n;i++){
        const id=23*j+i
        const a=angle+(i+(rand(id)-.5)*.35*asymmetry)*TAU/n
        const t=skirt+(.93-skirt)*(1-(1-f)**1.22)+(.061-.04*f)*(rand(id+301)-.5)*asymmetry
        const p=axis(t)
        const l=(3.4-2.57*f)*spread*(.83+.31*rand(212+id))*(1+.29*lean*cos(a))
        const fall=(1.69-.75*f)*bend*(.84+.27*rand(424+id))
        if(lod===0 && f<.65){
          const limb=(d:number,h:number):Point=>[p[0]+l*d*cos(a),p[1]-fall*h,p[2]+l*d*sin(a)]
          wood([limb(0,.055),limb(.29,.145),limb(.59,.43)],[.041*l,.028*l,.009*l],3,a)
        }
        featherBranch(g,p,a,lod,{length:l,width:l*2.64/n,droop:fall,seed:seed*353+id,
          curvature:.019+.054*rand(id+37),tint:.89+.19*rand(id+93),fullness:volume,
          wind:wind*(1-.35*f),palette,snow})
      }
    }
    for(let i=0;i<5;i++)featherBranch(g,axis(.951),i*TAU/5,lod,
      {length:.53,width:.32,droop:1.12,seed:seed+i,curvature:0,pairs:1,wind:wind*.26,palette,snow})
    const peak=g.vertex(axis(1),snow?0xffffff:palette[5],1,.5,.47)
    const crown=Array.from({length:10},(_,i)=>{
      const a=i*TAU/10,r=i%2?.15:.33
      const [x,y,z]=axis(i%2?.955:.914)
      return g.vertex([x+r*cos(a),y,z-r*sin(a)],snow?0xe8eef4:palette[i%2?2:4],.96,.5,.32)
    })
    crown.forEach((v,i)=>g.index.push(v,crown[(i+1)%10],peak))
  }
  const geo=g.build()
  geo.scale(1,height/geo.boundingBox!.max.y,1)
  // Compact the template after scaling normals. Keep shared positions exact.
  const pack=(key:string,signed=false)=>{
    const a=geo.attributes[key],values=signed?new Int8Array(a.array.length):new Uint8Array(a.array.length)
    for(let i=0;i<values.length;i++)values[i]=Math.round(Math.min(1,Math.max(signed?-1:0,a.array[i]))*(signed?127:255))
    geo.setAttribute(key,new T.BufferAttribute(values,a.itemSize,true))
  }
  pack('normal',true);pack('color');pack('treeMotion')
  return paintAtlas(geo,'crownpine',seed)
}

