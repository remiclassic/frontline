import {Vector3 as V,QuadraticBezierCurve3,Color} from 'three'
import {writeFileSync} from 'node:fs'
import {masters,flushes} from './oak8-masters.mjs'
const rad=Math.PI/180,up=new V(0,1,0),clamp=t=>Math.max(0,Math.min(1,t))
const palette=[0x105049,0x176343,0x377d3f,0x71a936,0xb8ce36,0xe9db55].map(c=>new Color(c))
// The two sides of each station follow different lobe outlines.
const contours=[
 [[0,.08,.06],[.15,.72,.57],[.32,.99,.91],[.38,.69,.63],[.55,1,.91],[.53,.65,.71],[.77,.74,.6],[.73,.44,.42],[1,.01,.01]],
 [[0,.07,.05],[.2,.73,.68],[.42,.85,.98],[.38,.58,.61],[.7,.83,.78],[.67,.48,.49],[1,.01,.01]],
 [[0,.06,.08],[.14,.64,.67],[.34,.96,.88],[.31,.71,.59],[.61,.89,1],[.58,.53,.59],[.8,.53,.56],[.77,.3,.38],[1,.01,.01]],
 [[0,.08,.06],[.23,.86,.73],[.41,1,.89],[.36,.62,.71],[.63,.89,.94],[.56,.49,.57],[.78,.62,.68],[.76,.32,.28],[1,.01,.01]],
 [[0,.06,.05],[.24,.61,.78],[.48,.95,.9],[.44,.7,.55],[.71,.76,.8],[.65,.39,.49],[1,.01,.01]]
]
function compile([name,stations]){
 const nodes=[new V(),...stations.map(s=>new V(...s.slice(1,4)))]
 const top=Math.max(...nodes.map(p=>p.y)),vertices=[],faces=[],ranges=[]
 function add(p,tile,u,v,color,shade,n){
  vertices.push([...p.toArray(),tile,u,v,color,shade,...n.toArray()].map(x=>Math.round(x*10000)/10000))
  return vertices.length-1
 }
 function join(a,b){
  for(let i=1;i<a.length;i++)faces.push(a[i-1],b[i-1],a[i],a[i],b[i-1],b[i])
 }
 for(const [i,[parent,,,,dx,dy,dz]] of stations.entries()){
  const a=nodes[parent],b=nodes[i+1],q=a.clone().lerp(b,.48).add(new V(dx,dy,dz))
  const spine=new QuadraticBezierCurve3(a,q,b)
  const radius=parent===0?.094:stations.some(s=>s[0]===i+1)?.065:.038
  let last,side=spine.getTangent(.5).cross(new V(0,0,1)).normalize()
  for(const t of [0,.34,.71,1]){
   const dir=spine.getTangent(t),p=spine.getPoint(t),row=[]
   side.addScaledVector(dir,-side.dot(dir)).normalize()
   for(let k=0;k<=5;k++){
    const n=side.clone().applyAxisAngle(dir,-k*Math.PI*.4)
    row.push(add(p.clone().addScaledVector(n,radius*(1.15-.75*t)),14,k/5,t,0xaf7851,.82,n))
   }
   if(last)join(last,row)
   last=row
  }
 }
 const stem=faces.length
 function blade(i,angle,lift,length,width,roll,curl,tile,bias){
  const root=nodes[i],z=new V(Math.sin(angle*rad),0,Math.cos(angle*rad))
  const x=up.clone().cross(z),slope=Math.sin(lift*rad)
  const solid=tile<5
  const rows=solid?contours[tile]:[[0,.24,.24],[.28,.95,.95],[.62,1,1],[.84,.91,.91],[1,.44,.44]]
  let previous
  for(let j=0;j<rows.length;j++){
   const [t,l,r]=rows[j],line=[]
   for(const sign of [-1,0,1]){
    // The ridge progresses monotonically even where the margins cut back.
    const margin=solid&&j>0?Math.max(t,rows[j-1][0]+.034):t
    const u=sign===0&&solid?j/(rows.length-1):margin
    const w=sign<0?-l:sign*r
    const h=length*(slope*u+.16*Math.sin(Math.PI*u)-curl*u*u)
    const p=root.clone().addScaledVector(z,length*u*Math.cos(lift*rad)).addScaledVector(x,width*(w+.15*Math.sin(u*3+i)*u))
    p.y+=h+width*(Math.sin(roll*rad)*w-.31*Math.abs(w))
    const n=up.clone().addScaledVector(z,2*curl*u-slope-.48*Math.cos(Math.PI*u)).addScaledVector(x,.44*sign-Math.sin(roll*rad)).normalize()
    const out=new V(p.x,.98,p.z-.35).normalize()
    n.lerp(out,.43).normalize()
    let occlusion=0
    for(let k=1;k<nodes.length;k++)if(k!==i){
     const d=nodes[k].distanceTo(p)
     occlusion+=Math.max(0,1-d/.96)*clamp(.5+(nodes[k].y-p.y)*.9)
    }
    const light=clamp(.31+bias+.32*(root.y/top-.38)+.13*u+.18*(p.y-root.y)-.11*p.x-.13*n.x-.115*occlusion)
    const k=Math.min(4,Math.floor(light*5))
    const color=palette[k].clone().lerp(palette[k+1],light*5-k).getHex()
    const shade=(.68+.36*u)*(1-Math.min(.35,occlusion*.13))*(sign===1?.92:sign<0?1.045:1)
    line.push(add(p,tile,solid?.5+.5*sign:.5+.5*w,u,color,shade,n))
   }
   if(previous)join(previous,line)
   previous=line
  }
 }
 // Group solid and cutout triangles for independent inspection.
 for(const mode of ['solid','painted','fan']){
  const start=faces.length
  for(const [index,station] of stations.entries()){
   const [,,,,,,,flush,heading,scale,bias]=station
   for(const [angle,lift,length,width,roll,curl,tile] of flushes[flush]){
    if((tile<5?'solid':tile<10?'painted':'fan')!==mode)continue
    blade(index+1,heading+angle,lift,length*scale,width*scale,roll,curl,tile,bias)
   }
  }
  ranges.push({mode,start,count:faces.length-start})
 }
 return {name,stem,ranges,vertices,faces}
}
const models=masters.map(compile)
writeFileSync('src/world/oak8-masters.json',JSON.stringify(models))
console.table(models.map(m=>({name:m.name,tris:m.faces.length/3})))

