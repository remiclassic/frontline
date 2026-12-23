import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3 as V,Color,BufferGeometry,Float32BufferAttribute} from 'three'
import assert from 'node:assert/strict'
const dir='docs/wisteria-v1/'
const src=readFileSync('docs/oak-v8-c/Ironwood-V8-Stage-C.glb')
const end=20+src.readUInt32LE(12),file=JSON.parse(src.subarray(20,end)),body=src.subarray(end+8)
const prim=file.meshes[0].primitives[0]
function field(id){
 const a=file.accessors[id],v=file.bufferViews[a.bufferView],Type=a.componentType===5123?Uint16Array:Float32Array
 return new Type(body.buffer,body.byteOffset+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
}
const {POSITION,NORMAL,COLOR_0,TEXCOORD_0}=prim.attributes
const p=field(POSITION),normal=field(NORMAL),tint=field(COLOR_0),uv=field(TEXCOORD_0),idx=field(prim.indices)
const sockets=JSON.parse(readFileSync('tools/wisteria-sockets.json'))
const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x))
let seed=19871
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const point=i=>new V().fromArray(p,3*i)
const grad=(a,b,t)=>new Color(a).lerp(new Color(b),clamp(t))
const leaf=i=>Math.floor(uv[2*i]*4)+4*Math.floor(uv[2*i+1]*4)<14
// Spread the upper forks and lift the low eastern and western limbs together.
for(let i=0;i<p.length/3;i++){
 const {x,y,z}=point(i),r=Math.hypot(x,z),rise=clamp((y-1.8)/2.7)
 const w=.82+.155*rise
 p[3*i]=w*x+.32*sin(y*1.17)*Math.exp(-.055*(y-2)**2)+.34*rise
 p[3*i+1]=y+rise*(1.43-.092*(y-4.5)+.033*x+.088*r+.26*sin(1.45*x+.55*z))
 p[3*i+2]=z*(w-.045)+.18*sin(.86*y)*rise
 const [red,g,b]=tint.subarray(3*i,3*i+3)
 if(!leaf(i)){
  tint.set([red*.91,g*.79,b*1.02+.008],i*3)
  continue
 }
 const light=clamp(Math.sqrt(g)*1.62+.22*red+.04)
 const c=light<.55?grad(0x4e125f,0xe72eaa,light**2/.3025):grad(0xe72eaa,0xff88eb,(light-.55)/.45)
 c.lerp(new Color(0xffb4ff),clamp((red-.24)*1.7)).multiplyScalar(1.32+.14*sin(2*x+z)+.1*cos(y*4-z))
 c.r=Math.min(1,c.r);c.g=Math.min(.48,c.g);c.b=Math.min(1,c.b*1.24);c.toArray(tint,i*3)
}
function bounds(pos){
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 pos.forEach((x,i)=>{const k=i%3;min[k]=Math.min(x,min[k]);max[k]=Math.max(x,max[k])})
 return {min,max}
}
Object.assign(file.accessors[POSITION],bounds(p))
file.nodes[0].name=file.meshes[0].name='Twisted trunk and rose crown'
file.materials[0].name='Rosewood and petals'
file.asset.generator='Ironwild flowering wisteria workshop'
const chunks=[body]
let length=body.length
function add(values,size,index=false){
 const a=index?new Uint32Array(values):new Float32Array(values)
 const bufferView=file.bufferViews.push({buffer:0,byteOffset:length,byteLength:a.byteLength})-1
 chunks.push(Buffer.from(a.buffer));length+=a.byteLength
 return file.accessors.push({bufferView,componentType:index?5125:5126,count:a.length/size,type:index?'SCALAR':'VEC3'})-1
}
file.materials.push({name:'Wisteria silk',doubleSided:true,pbrMetallicRoughness:{roughnessFactor:.88,metallicFactor:0}})
const stats={clusters:0,racemes:0,flowers:0}
function batch(name,build){
 const pos=[],col=[],faces=[]
 function vertex(v,c){v.toArray(pos,pos.length);c.toArray(col,col.length);return pos.length/3-1}
 // A cupped banner, two wings and a keel. Each petal folds around its spine.
 function flower(base,dir,size,phase,blush,open){
  stats.flowers++
  const u=new V().crossVectors(dir,new V(0,0,1)).normalize(),v=new V().crossVectors(dir,u)
  const core=blush.clone().multiplyScalar(.38),rim=blush.clone().lerp(new Color(0xffdef0),open?.34:.24)
  const n=open?5:4
  for(let j=0;j<n;j++){
   const a=phase+j*2*PI/n,q=size*(.91+.15*rand())*(open?1:j===0?1.24:.9)
   const ray=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
   const cross=new V().crossVectors(dir,ray)
   const mid=base.clone().addScaledVector(dir,q*(open?.29:.69)).addScaledVector(ray,q*(open?.63:.42))
   const tip=base.clone().addScaledVector(dir,q*(open?.23:1.07)).addScaledVector(ray,q*(open?1:.54))
   const k=vertex(base,core)
   vertex(mid.clone().addScaledVector(cross,-.45*q),blush)
   vertex(mid.clone().addScaledVector(dir,-.15*q),blush)
   vertex(mid.clone().addScaledVector(cross,.45*q),rim)
   vertex(tip.clone().addScaledVector(cross,-.26*q),rim)
   vertex(tip.clone().addScaledVector(cross,.26*q),rim)
   vertex(tip.clone().lerp(mid,.095),blush)
   faces.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+5,k+3,k+4,k+6,k+2,k+2,k+6,k+5)
  }
  if(open){
   const gold=new Color(0xffb658),k=vertex(base.clone().addScaledVector(dir,size*.29),new Color(0xffecd0))
   for(let j=0;j<5;j++){
    vertex(base.clone().addScaledVector(u,size*.185*cos(j*1.257)).addScaledVector(v,size*.185*sin(j*1.257)).addScaledVector(dir,size*.1),gold)
    faces.push(k,k+1+j,k+1+(j+1)%5)
   }
  }
 }
 function twig(a,b,width){
  const k=pos.length/3
  for(const pt of [a,b])for(let i=0;i<3;i++)vertex(pt.clone().add(new V(width*cos(2.094*i),0,width*sin(2.094*i))),new Color(0x692349))
  for(let i=0;i<3;i++){const j=(i+1)%3;faces.push(k+i,k+j,k+i+3,k+j,k+j+3,k+i+3)}
 }
 function spray(pt,size,angle,base){
  // Layered and folded bracts surround each hanging stem.
  for(let l=0;l<2;l++)for(let j=0;j<7;j++){
   const a=angle+j*PI*2/7+l*.37
   const r=size*(l?.64:1)*(.84+.27*rand())
   const v=new V(cos(a),0,sin(a)),u=new V(-v.z,0,v.x)
   const root=pt.clone().add(new V(0,l*.09,0))
   const light=clamp(.56-.34*cos(a)+.17*l)
   const mid=base.clone().lerp(new Color(0xff86bd),light*.68)
   const tip=mid.clone().lerp(new Color(0xffdaea),.18*light)
   const k=vertex(root,base.clone().multiplyScalar(.5))
   for(const [t,w,h] of [[.37,.29,.09],[.75,.32,-.06]]){
    const c=root.clone().addScaledVector(v,r*t);c.y+=r*(h+.18*l*t)
    for(const side of [-1,0,1]){
     const p=c.clone().addScaledVector(u,side*r*w);p.y-=Math.abs(side)*r*.12
     vertex(p,side===0?tip:side<0?mid:base)
    }
   }
   const end=root.clone().addScaledVector(v,r);end.y-=r*(.37-.21*l)
   vertex(end,mid)
   for(const [a,b,c] of [[0,1,2],[0,2,3],[1,4,2],[2,4,5],[2,5,3],[3,5,6],[4,7,5],[5,7,6]])faces.push(k+a,k+b,k+c)
  }
 }
 build(flower,twig,spray)
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(faces);g.computeVertexNormals()
 const id=add(pos,3);Object.assign(file.accessors[id],bounds(pos))
 const mesh=file.meshes.push({name,primitives:[{attributes:{POSITION:id,NORMAL:add(g.attributes.normal.array,3),COLOR_0:add(col,3)},indices:add(faces,1,true),material:1}]})-1
 file.scenes[0].nodes.push(file.nodes.push({name,mesh})-1)
 stats[name]=faces.length/3
}
const groups=new Map()
for(const {id,start,count} of sockets){
 const vs=[...new Set(idx.slice(start,start+count))].filter(leaf).map(point)
 groups.set(id,vs)
}
batch('Crown blossoms',(flower,twig)=>{
 const centers=[]
 for(const vs of groups.values()){
  const axis=vs.reduce((c,v)=>c.add(v),new V()).divideScalar(vs.length)
  for(let j=0;j<16;j++){
   const a=j*2.4+rand(),dir=new V(cos(a),rand()*1.55-.21,sin(a)).normalize()
   const pt=vs.reduce((best,v)=>v.dot(dir)>best.dot(dir)?v:best).clone().lerp(axis,.105)
   if(centers.some(q=>q.distanceTo(pt)<.49))continue
   centers.push(pt);stats.clusters++
   const outward=pt.clone().sub(axis).normalize().add(dir).normalize()
   const color=grad(0xe33786,0xff99b5,rand()*.69)
   twig(vs.reduce((best,v)=>v.distanceToSquared(pt)<best.distanceToSquared(pt)?v:best),pt,.013)
   flower(pt,outward,.16+rand()*.118,a,color,true)
  }
 }
})
// Hand-placed groups of unequal length leave an opening over the trunk.
const trains=[[0,2.26],[10,1.58],[20,1.12],[1,2.86],[21,1.43],[11,1.79],[2,2.43],[12,1.51],[3,1.42],[23,1.82],[4,2.45],[24,1.73],[14,1.05],[5,2.24],[25,1.25],[6,2.32],[26,1.85],[36,1.28],[7,2.23],[27,1.32],[8,1.65],[9,1.4],[19,.95]]
batch('Hanging racemes',(flower,twig)=>{
 const seen=[]
 for(const [id,len] of trains){
  const vs=groups.get(id)
  const axis=vs.reduce((c,v)=>c.add(v),new V()).divideScalar(vs.length)
  const side=new V(axis.z,0,-axis.x).normalize()
  for(let j=0;j<3;j++){
   const dir=new V(axis.x,0,axis.z).normalize().addScaledVector(side,[0,-.96,.88][j]);dir.y=-1.1
   const base=vs.reduce((best,v)=>v.dot(dir)>best.dot(dir)?v:best).clone().lerp(axis,.16)
   if(seen.some(p=>Math.hypot(p.x-base.x,p.z-base.z)<.42))continue
   seen.push(base);stats.racemes++
   const joint=vs.reduce((best,v)=>v.distanceToSquared(base)<best.distanceToSquared(base)?v:best)
   twig(joint,base,.026)
   const height=len*[1,.67,.48][j],n=Math.ceil(height*10),a=rand()*6.28
   let last=base,shade=rand()
   for(let i=0;i<n;i++){
    const t=(i+1)/n,r=a+i*2.4
    const center=base.clone().add(new V(.14*sin(t*5+a)*t,-height*t,.09*cos(t*5+a)*t))
    twig(last,center,.023-.014*t);last=center
    const direction=new V(cos(r),-.64-t*t*1.7,sin(r)).normalize()
    const color=grad(shade>.52?0x76109e:0xb91687,shade>.52?0xffabe7:0xffaccb,.01+.72*t*t+.14*rand())
    flower(center,direction,(.258-.162*t*t)*(.81+.23*rand()),r*.28,color,false)
   }
  }
 }
})
batch('Folded flower sprays',(flower,twig,spray)=>{
 const spots=[]
 for(const [id,vs] of groups){
  const axis=vs.reduce((c,v)=>c.add(v),new V()).divideScalar(vs.length)
  for(const offset of [0,1.3,-1.27]){
   const a=Math.atan2(axis.z,axis.x)+offset
   const dir=new V(cos(a),offset===0?.55:.24,sin(a))
   const anchor=vs.reduce((best,v)=>v.dot(dir)>best.dot(dir)?v:best)
   const pt=anchor.clone().lerp(axis,.21)
   if(spots.some(q=>q.distanceTo(pt)<.89))continue
   spots.push(pt)
   twig(anchor,pt,.024)
   const color=grad(0x961561,0xf5429b,clamp((pt.y-4.4)*.16+.15*rand()))
   spray(pt,.62+rand()*.32,a,color)
   flower(pt.clone().add(new V(0,.11,0)),new V(.38*cos(a),1,.38*sin(a)).normalize(),.17,a,color,true)
  }
 }
 stats.sprays=spots.length
})
file.buffers[0].byteLength=length
const raw=Buffer.from(JSON.stringify(file)),json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)])
const words=(...xs)=>Buffer.from(new Uint32Array(xs).buffer)
const bytes=Buffer.concat([words(0x46546c67,2,28+length+json.length,json.length,0x4e4f534a),json,words(length,0x004e4942),...chunks])
stats.triangles=file.meshes.reduce((s,m)=>s+file.accessors[m.primitives[0].indices].count/3,0)
assert.equal(bytes.length,28+length+json.length)
console.log(stats)
writeFileSync(dir+'Wisteria.glb',bytes)
writeFileSync(dir+'asset.js','window.masterData="'+bytes.toString('base64')+'"')
writeFileSync(dir+'stats.json',JSON.stringify(stats,null,2))

