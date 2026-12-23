import { paintAtlas } from './WoodlandBark';
import {crownpine as previous} from './crownV2/Crownpine'
import {crownLayout,useCrownV4,type Growth} from './CrownGrowth'
import {sprayBranch} from './Sprays'
import * as T from 'three/webgpu'
import {hash2,TAU} from '../core/math'

export interface CrownpineOptions {
  v4?:boolean; habit?:Habit; skirt?:number; lean?:number; seed?:number; height?:number; girth?:number; spread?:number; density?:number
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
export type Habit=keyof typeof habits|Growth
type Colors=NonNullable<CrownpineOptions['palette']>
const greens:Colors=[0x294e32,0x3e703b,0x43794a,0x548c4b,0x80ad55,0xa6c967]

export interface BranchOptions {
  length:number; width:number; droop:number; seed:number
  v4?:boolean; curvature?:number; taper?:number; pairs?:number; spacing?:number; fullness?:number
  irregularity?:number; tint?:number; wind?:number; palette?:Colors; snow?:boolean
}

export function featherBranch(g:PaintedMesh,base:Point,angle:number,lod:number,o:BranchOptions){
  sprayBranch(g,base,angle,lod,o,lod===0?'C':'B')
}

export const useCrownV2=typeof location!=='undefined' && new URLSearchParams(location.search).has('crownV2')
export function crownpine(lod:number,o:CrownpineOptions={}){
  const v4=o.v4??useCrownV4
  const legacy={...o,habit:o.habit==='windswept'?'mountain' as const:o.habit==='hero'?'mature' as const:o.habit}
  if(useCrownV2&&!v4)return previous(lod,legacy)
  const layout=v4?crownLayout(o):undefined
  const {seed=66,height=11.2,girth=1,spread=1,density=1,volume=1,tiers=8,bend=1,
    asymmetry=1,roots=true,wind=1,palette=greens,skirt=.332,lean=0}= {...(layout?.profile??habits[legacy.habit??'mature']),...o}
  const snow=o.habit==='snow'
  if(!Number.isInteger(lod)||lod<0||lod>4)throw new RangeError('Crownpine LOD must be 0–4')
  const g=new PaintedMesh(),rand=(i:number)=>hash2(i,seed,719)
  const axis=(t:number):Point=>[.27*sin(t*8)*asymmetry+lean*t*t,11.2*t,.19*t*t*asymmetry]
  // Axial rings run clockwise as seen from above.
  function wood(path:Point[],r:number[],n:number,a?:number){
    let last:number[]=[]
    path.forEach(([x,y,z],k)=>{
      const row=Array.from({length:n+1},(_,i)=>{
        const u=i/n*TAU+.09*k, size=r[k]*(1+.14*sin(5*u)+.095*cos(3*u))
        const dx=size*cos(u), dz=-size*sin(u)
        const p:Point=a===undefined?[x+dx,y,z+dz]:[x-dx*sin(a),y+dz,z+dx*cos(a)]
        return g.vertex(p,y<.15?0x51412a:v4?0xa3653e:0x916044,(.77+(v4?.33:.23)*cos(u*5))*(k?1:.61),.01+.98*i/n,.515+.47*(a===undefined?Math.min(1,y/4.1):k/(path.length-1)),lod<2?.045*(y/11.2)**2*wind:0)
      })
      if(k)g.join(last,row,false)
      last=row
    })
    g.cap(last.slice(1))
  }
  const stem=v4&&lod>=2?(lod===4?[0,.12,.51]:[0,.1,.38,.91]):lod===4?[0,.51]:lod<2?[0,.045,.12,.26,.42,.68,.92]:[0,.32,.91]
  wood(stem.map(axis),stem.map(t=>girth*(.535*(1-t)+.34*Math.exp(-t*19))),[15,10,6,4,3][lod])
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
      const f=layout?(j%2===0?j/rows:(j-.6)/rows):j/rows
      const row=Array.from({length:n},(_,i)=>{
        const a=-i*TAU/n+(layout?Math.floor(j/2)*.96+(j%2)*.18:j*.68)
        const u=rand(53+i+13*j)
        const radius=layout?layout.reach(f,a)*(.96+.09*u)*(j%2?.73:i%2?.94:1.07):spread*(3.45-3.21*f)*(.91+.17*u)*(j%2?.69:1)*(1+.26*lean*cos(a))
        const [x,y,z]=axis(skirt-.144*bend+(1-skirt+.144*bend)*f)
        if(layout){
          const fringe=j%2===0
          const drop=fringe?(i%2?-.38:.26):.12
          const center=axis(skirt-.115*bend+(1-skirt+.115*bend)*f)
          const c=layout.palette[fringe?u>.46?4:3:2]
          const v=g.vertex([center[0]+radius*cos(a),center[1]+drop+.45*(u-.5),center[2]+radius*sin(a)],
            snow?0xc7d9e4:c,fringe?.87:.62,.4,.25)
          g.leafNormals.push(v,.79*cos(a),fringe?.85:.51,.79*sin(a))
          return v
        }
        return g.vertex([x+radius*cos(a),y+.89*(rand(i+72*j)-.5)+(j%2?.27:-.24),z+radius*sin(a)],
          snow?0xc7d9e4:palette[j%2?1:u>.45?3:2],.78+.2*f,.4,.25)
      })
      if(j)g.join(last,row)
      else g.cap(row,true)
      last=row
    }
    const point=g.vertex(axis(1),snow?0xffffff:(layout?.palette??palette)[4],1,.5,.38)
    last.forEach((v,i)=>g.index.push(v,last[(i+1)%n],point))
  }else{
    if(layout){
      for(const group of layout.groups)for(const branch of group){
        featherBranch(g,axis(branch.t),branch.a,lod,{...branch,v4:true,fullness:volume,snow})
      }
      // Fill behind the shoulders with shaded, steeply pitched inner sprays.
      const fills=lod===2?0:o.habit==='elder'?4:8
      for(let k=0;k<fills;k++){
        const f=(k+.4)/fills,a=k*2.399+rand(134)
        const l=layout.reach(f,a)*.59
        sprayBranch(g,axis(skirt+(.97-skirt)*f),a,1,
          {length:l,width:l*.78,droop:1.29-.42*f,seed:seed+457+k,tint:.68,wind:wind*.31,
           palette:layout.palette,snow,pairs:1,v4:true},'B')
      }
    }else{
    const count=Math.max(2,Math.round(tiers))
    for(let j=0;j<count;j++){
      const f=j/(count-1)
      const n=Math.max(3,Math.round((7-2.6*f)*density))
      const angle=j*2.4+.95*rand(102+j)
      for(let i=0;i<n;i++){
        const id=23*j+i
        const a=angle+(i+(rand(id)-.5)*.35*asymmetry)*TAU/n
        const t=skirt+(.943-skirt)*(1-(1-f)**1.12)+(.059-.032*f)*(rand(id+301)-.5)*asymmetry
        const p=axis(t)
        const l=(3.64-2.82*f)*spread*(.83+.31*rand(212+id))*(1+.29*lean*cos(a))
        const fall=(1.24-.47*f)*bend*(.83+.31*rand(424+id))
        featherBranch(g,p,a,lod,{length:l,width:l*3.18/n,droop:fall,seed:seed*353+id,
          curvature:.015+.064*rand(id+37),tint:.89+.19*rand(id+93),fullness:volume,
          wind:wind*(1-.35*f),palette,snow})
      }
    }
    // Shaded lateral growth in the spaces between neighbouring whorls.
    if(lod<2)for(let k=0;k<22;k++){
      const f=(k+.5)/22
      const p=axis(skirt+(.946-skirt)*f)
      const l=(1.95-1.17*f)*spread
      sprayBranch(g,p,k*2.4,1,{length:l,width:l*.63,droop:1.04-.26*f,
        seed:seed+803+k,tint:.74,wind:wind*.36,palette,snow,pairs:1},'B')
    }
    }
    for(let i=0;i<5;i++)featherBranch(g,axis(.977),i*TAU/5,lod,
      {v4,length:v4?.69:.62,width:v4?.46:.37,droop:.92,seed:seed+i,curvature:0,pairs:lod===0?(v4?2:3):1,wind:wind*.26,palette,snow})
    const peak=g.vertex(axis(1),snow?0xffffff:palette[5],1,.5,.47)
    const crown=Array.from({length:10},(_,i)=>{
      const a=i*TAU/10,r=i%2?.11:.21
      const [x,y,z]=axis(i%2?.948:.939)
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
