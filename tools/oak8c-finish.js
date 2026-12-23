import {Vector3} from 'three/webgpu'
const sat=x=>Math.max(0,Math.min(1,x))
function smooth(a,b,x){
 const t=sat((x-a)/(b-a))
 return t*t*(3-2*t)
}
// Splat triangle area into a local density field. Two smoothing passes
// keep shadows continuous across neighboring blades and module boundaries.
function canopyDensity(g){
 const {position:p,uv}=g.attributes,idx=g.index.array
 const n=72,layer=n*n,unit=.225
 const coord=x=>x/unit+36
 let field=new Float32Array(n**3),buffer=new Float32Array(n**3)
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),mid=new Vector3()
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2])
  mid.copy(a).add(b).add(c).multiplyScalar(1/3)
  const area=b.sub(a).cross(c.sub(a)).length()*.5
  const tile=Math.floor(uv.getX(idx[i])*4)+4*Math.floor((1-uv.getY(idx[i]))*4)
  const fill=tile>=14?.7:tile>=5?.61:1
  field[Math.round(coord(mid.x))+Math.round(coord(mid.y-5))*n+Math.round(coord(mid.z))*layer]+=area*fill/(unit*unit)
 }
 for(let k=0;k<2;k++)for(const stride of [1,n,layer]){
  for(let i=2*stride;i<field.length-2*stride;i++)
   buffer[i]=(field[i-2*stride]+4*field[i-stride]+6*field[i]+4*field[i+stride]+field[i+2*stride])/16
  ;[field,buffer]=[buffer,field]
  buffer.fill(0)
 }
 return (x,y,z)=>{
  const u=coord(x),v=coord(y-5),w=coord(z)
  if(Math.min(u,v,w)<1||Math.max(u,v,w)>=n-1)return 0
  const i=Math.floor(u)+n*Math.floor(v)+layer*Math.floor(w)
  const dx=u%1,dy=v%1,dz=w%1
  const row=j=>field[j]*(1-dx)+field[j+1]*dx
  const plane=j=>row(j)*(1-dy)+row(j+n)*dy
  return plane(i)*(1-dz)+plane(i+layer)*dz
 }
}
// Blend light at intersecting bark rings without pulling the limbs or
// changing the open spaces between them. Only the structural wood participates.
function collars(g){
 const {position:p,normal:n,color:c}=g.attributes
 const wood=new Set(g.index.array.slice(0,g.userData.stages.skeleton))
 const source=n.clone(),tint=c.clone(),dir=new Vector3(),other=new Vector3(),avg=new Vector3()
 const buckets=new Map(),key=(x,y,z)=>x+128*y+16384*z
 for(const i of wood){
  const id=key(Math.floor(p.getX(i)*3),Math.floor(p.getY(i)*3),Math.floor(p.getZ(i)*3))
  if(!buckets.has(id))buckets.set(id,[])
  buckets.get(id).push(i)
 }
 for(const i of wood){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  dir.fromBufferAttribute(source,i);avg.set(0,0,0)
  let weight=0,r=0,b=0,h=0
  for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++)for(let e=-1;e<=1;e++){
   const id=key(Math.floor(x*3)+a,Math.floor(y*3)+d,Math.floor(z*3)+e)
   for(const j of buckets.get(id)||[]){
    if(i===j)continue
    const dist=(x-p.getX(j))**2+(y-p.getY(j))**2+(z-p.getZ(j))**2
    if(dist>.11)continue
    other.fromBufferAttribute(source,j)
    const w=(1-dist/.11)**2*sat(dir.dot(other)+.45)
    avg.addScaledVector(other,w);weight+=w
    r+=w*tint.getX(j);h+=w*tint.getY(j);b+=w*tint.getZ(j)
   }
  }
  if(weight>.08){
   dir.lerp(avg.normalize(),.42*sat(weight)).normalize()
   n.setXYZ(i,dir.x,dir.y,dir.z)
   const f=.34*sat(weight)
   c.setXYZ(i,tint.getX(i)*(1-f)+r*f/weight,tint.getY(i)*(1-f)+h*f/weight,tint.getZ(i)*(1-f)+b*f/weight)
  }
 }
}
export function finishMaster(source){
 const g=source.clone(),density=canopyDensity(g)
 collars(g)
 const {position:p,normal:n,color:c,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const u=uv.getX(i)*4,v=(1-uv.getY(i))*4
  const tile=Math.floor(u)+4*Math.floor(v)
  const dx=n.getX(i),dy=n.getY(i),dz=n.getZ(i)
  const r=c.getX(i),green=c.getY(i),b=c.getZ(i)
  const shelter=density(x,y+.38,z)*.48+density(x-.38,y+.74,z+.17)*.34+density(x-.84,y+1.42,z+.31)*.18
  const shade=smooth(.045,1.03,shelter)
  const facing=sat(.49-.48*dx+.29*dy+.1*dz)
  if(tile>=14){
   const grain=.5+.5*Math.sin(8*x+3.2*y+4*z+Math.sin(7*y))
   const ridge=smooth(.53,.96,facing)*(.33+.67*grain)
   const occlusion=(1-.47*shade)*(1-.28*smooth(3,6,y))*(.72+.28*smooth(0,.72,y))
   const lit=occlusion*(.96+.36*ridge)
   c.setXYZ(i,sat(r*lit+.132*ridge*occlusion),sat(green*lit+.064*ridge*occlusion),sat(b*(.91+.22*shade)*lit+.008))
   continue
  }
  const height=smooth(4.2,9.2,y)
  const edge=smooth(.42,.96,v%1)
  const sun=smooth(.32,.96,.52*facing+.36*height+.26*edge-.049*x-.59*shade)
  const shadow=sat(.86*shade+.16*(1-height)+.1*(1-facing))
  // Keep reflected blue in occluded greens. Sun accents follow the tip
  // and the crown's exposed ridges, avoiding an all-yellow canopy.
  const gold=sun*sun*(.34+.66*edge)*smooth(.045,.38,green)
  c.setXYZ(i,sat(r*(1-.84*shadow)+gold*.32),
   sat(green*(1-.61*shadow)+gold*.13),
   sat(b*(1.01+.08*shadow)+shadow*.009+gold*.009))
 }
 return g
}
