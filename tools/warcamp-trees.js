import * as T from 'three/webgpu'
import {library} from './maple-refined-runtime'
import {nightMaple} from './maple-night'
import spans from './warcamp-maple-fit.json'
let lib
export async function prepareReview(touch){
 if(new URLSearchParams(location.search).has('originalTrees'))return
 lib=await library(false,touch?'mobile':'desktop')
 nightMaple(lib,touch)
}
export function reviewMaple(touch,mats){
 const views=new Int8Array(mats.length/16).fill(-1)
 const yaw=Float32Array.from(views,(_,i)=>Math.atan2(mats[16*i+8],mats[16*i+10]))
 const geos=[0,1,2,3,4].map(i=>lib.geo(i,touch))
 const materials=geos.map((_,i)=>lib.material(i,touch))
 for(const g of geos.slice(0,2))g.setAttribute('shadowWeight',new T.InstancedBufferAttribute(new Float32Array(views.length).fill(1),1))
 for(const g of geos.slice(2))g.setAttribute('oakTile',new T.InstancedBufferAttribute(new Float32Array(2*views.length),2))
 return {
  rangeScale:1,fadeShadows,geos,materials,shadow:[true,!touch,false,false,false],grass:false,stagger:true,hysteresis:1.5,
  oakView(i,band,j,a){
   const angle=(Math.atan2(a[16*j+8],a[16*j+10])-yaw[i])*16/Math.PI
   const prev=views[i],delta=angle-prev
   const view=prev>=0&&Math.abs(delta-32*Math.round(delta/32))<.61?prev:(Math.round(angle)+32)%32
   views[i]=view
   geos[band].attributes.oakTile.setXY(j,view%8,3-Math.floor(view/8))
  }
 }
}

// Walking-only narrow phase. Keep the old central core for LOS and navigation.
// The grid limits work to a single cell per player position, even in dense woods.
const key=(x,z)=>Math.floor(x)*1024+Math.floor(z)
function createGrid(col){
 const grid=new Map()
 col.mapleGrid=grid
 function contact(p,y){
  const list=grid.get(key(p.x,p.z))
  if(!list)return
  let best=0,hit
  for(const b of list){
   if(b.top<=y+.395||b.bottom>=y+1.765)continue
   const x=p.x-b.x,z=p.z-b.z,d=b.r2-x*x-z*z
   if(d>best){best=d;hit=b}
  }
  return hit
 }
 col.mapleBlocked=(p,y)=>!!contact(p,y)
 col.mapleFit=(p,x,z,y)=>{
  let b=contact(p,y)
  if(!b)return false
  for(let n=0;n<8&&b;n++){
   const dx=p.x-b.x,dz=p.z-b.z,k=(Math.sqrt(b.r2)+.001)/(Math.hypot(dx,dz)||1)
   p.x=b.x+dx*k;p.z=b.z+dz*k
   b=contact(p,y)
  }
  if(b||Math.hypot(p.x-x,p.z-z)>.36||Math.max(Math.abs(p.x),Math.abs(p.z))>145||col.resolveCircle(p,.34,y,1.76,.4)){
   p.x=x;p.z=z
  }
  return true
 }
}
export function fitMaples(col,mats){
 if(!col.mapleGrid)createGrid(col)
 const grid=col.mapleGrid
 for(let j=0;j<mats.length;j+=16){
  const m=mats.subarray(j,j+16)
  if(Math.max(Math.abs(m[12]),Math.abs(m[14]))>155)continue
  for(const [i,k,lo,hi] of spans){
   const u=(i+.5)*.1,v=(k+.5)*.1,h=(lo+hi)*.01,dh=(hi-lo)*.01
   const x=m[0]*u+m[4]*h+m[8]*v+m[12],z=m[2]*u+m[6]*h+m[10]*v+m[14]
   const y=m[1]*u+m[5]*h+m[9]*v+m[13]
   const dy=(Math.abs(m[1])+Math.abs(m[9]))*.05+Math.abs(m[5])*dh
   const r=.343+.05*Math.hypot(m[0],m[1],m[2],m[8],m[9],m[10])+dh*Math.hypot(m[4],m[6])
   const box={x,z,r2:r*r,bottom:y-dy,top:y+dy}
   for(let a=Math.floor(x-r);a<=x+r;a++)for(let b=Math.floor(z-r);b<=z+r;b++){
    const id=key(a,b)
    if(!grid.has(id))grid.set(id,[])
    grid.get(id).push(box)
   }
  }
 }
}
function fadeShadows(g,cam,range){
 const last=g.levels.shadow[1]?1:0
 const limit=range*(last===0?.55:1.06)*g.levels.rangeScale
 const stop=limit-g.levels.hysteresis-1
 let a=0,b=0
 for(let i=0;i<g.n;i++){
  const band=g.membership[i]
  if(band<0||band>last)continue
  const slot=band===0?a++:b++
  const attr=g.meshes[band].geometry.attributes.shadowWeight
  const distance=Math.hypot(g.xz[2*i]-cam.x,g.xz[2*i+1]-cam.z,g.mats[16*i+13]+4-cam.y)*g.distanceFactor[i]
  const t=band===last?Math.max(0,Math.min(1,(stop-distance)/(.34*limit))):1
  const weight=Math.fround(t*t*(3-2*t))
  if(weight!==attr.getX(slot)){attr.setX(slot,weight);attr.needsUpdate=true}
 }
}

