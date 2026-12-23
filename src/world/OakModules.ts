import {Vector3} from 'three/webgpu'
import library from './oak5-branches.json'
import {PaintedMesh} from './Crownpine'
import {oakVertex} from './OakSpray'

const leaf=[0x124739,0x226445,0x38813d,0x5c9c32,0x8fbc32,0xb7d83e,0xe0e85a]
const woodland=[0x164d3c,0x20603f,0x28633d,0x4d873b,0x7ca83c,0xafc746,0xd4d84d]
const masterLeaf=[0x164c39,0x206041,0x32733c,0x548c3b,0x80ad3d,0xb0c747,0xd5d650]
const amber=[0x783b2c,0xa54820,0xc65622,0xd67620,0xe8a525,0xffc850,0xffe55e]
// V5 master leaves contain five stations of three vertices each. Reuse
// their authored tips and folds instead of dropping whole young leaves.
function refit([source]:typeof library[number],compact:boolean,seven=false){
 const stem=source.vertices.findIndex(v=>v[7]>=0)
 const vertices=source.vertices.slice(0,stem)
 const faces=compact?[]:source.faces.slice(0,(stem/4-1)*18)
 if(compact)for(let i=4;i<stem;i+=4)faces.push(i-4,i-3,i,i-3,i+1,i)
 for(let offset=stem;offset<source.vertices.length;offset+=15){
  // The first inner fan sits under the other blades at the stem collar.
  // Keep terminal flushes and the long lateral branch intact.
  if(seven&&source.vertices[offset][3]>=10){
   if(offset===stem&&stem!==24)continue
   if(compact&&offset===stem+15&&stem===24)continue
  }
  // Narrow the sides around each authored midrib. Leave the endpoints
  // in place so that the projected reach of a spray is unchanged.
  const blade=source.vertices.slice(offset,offset+15)
  if(seven&&stem!==16)for(let j=0;j<15;j+=3)for(const side of [j,j+2]){
   const edge=blade[side].slice()
   for(let k=0;k<3;k++)edge[k]=blade[j+1][k]+(edge[k]-blade[j+1][k])*(edge[3]>=10?.89:.95)
   blade[side]=edge
  }
  const base=vertices.length
  if(seven&&compact){
   for(const k of [1,6,7,8,13])vertices.push(blade[k])
   for(const i of [0,1,2,0,2,3,1,4,2,2,4,3])faces.push(base+i)
  }else if(compact){
   for(const k of [0,2,6,7,8,12,14])vertices.push(blade[k])
   for(const i of [0,2,3,0,3,1,1,3,4,2,5,3,3,5,6,3,6,4])faces.push(base+i)
  }else{
   for(const station of [0,1,2,4])vertices.push(...blade.slice(3*station,3*station+3))
   for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    const a=base+j*3+i
    if(seven&&j===2)faces.push(a,base+10,a+1)
    else faces.push(a,a+3,a+1,a+1,a+3,a+4)
   }
  }
 }
 return {vertices,faces}
}
let reduced:typeof library|undefined
let fitted:typeof library|undefined
export function placeBranch(g:PaintedMesh,kind:number,origin:Vector3,angle:number,pitch:number,scale:number,roll:number,tint:number,compact=false,autumn=false,master=false,group=-1,fit=master,seven=false,finish=true){
 if(fit&&!fitted)fitted=library.map(pair=>[refit(pair,false),refit(pair,true)])
 if(seven&&!reduced)reduced=library.map(pair=>[refit(pair,false,true),refit(pair,true,true)])
 const model=(seven?reduced!:fit?fitted!:library)[kind][Number(compact)],base=g.p.length/3,palette=autumn?amber:seven&&finish?woodland:master?masterLeaf:leaf
 const z=new Vector3(Math.cos(angle)*Math.cos(pitch),Math.sin(pitch),Math.sin(angle)*Math.cos(pitch))
 const x=new Vector3(z.z,0,-z.x).normalize().applyAxisAngle(z,roll)
 const y=z.clone().cross(x)
 const transform=(a:number,b:number,c:number)=>x.clone().multiplyScalar(a).addScaledVector(y,b).addScaledVector(z,c)
 for(const [a,b,c,tile,u,v,shade,light,nx,ny,nz] of model.vertices){
  const q=transform(a,seven?b*1.45:b,c).multiplyScalar(scale).add(origin)
  const n=transform(nx,ny,nz)
  if(master&&light>=0)n.lerp(new Vector3(.33*z.x,.91,.33*z.z),.57).normalize()
  if(seven&&finish&&light>=0)n.lerp(new Vector3(z.x*.54,.85,z.z*.54),.29).normalize()
  const depth=seven&&finish?.14*(q.y-origin.y)/scale+.07*(v-.5):0
  const tone=master?depth+.47+.62*(light-.47)+.095*n.y-.06:light
  const color=group>=0?[0xf7a455,0x5bd8c0,0x967cd3,0xe37688,0x6db9ee,0xffdc58][group]:palette[Math.max(0,Math.min(6,Math.floor((tone+tint)*6.5)))]
  const index=oakVertex(g,q,tile,u,v,light<0?0xba8a69:color,shade*(light<0?.78:master?.84+.18*v:.97),light<0?0:.32*v)
  g.leafNormals.push(index,n.x,n.y,n.z)
 }
 for(const i of model.faces)g.index.push(i+base)
}
export function branchSpecimen(kind:number,compact=false){
 const g=new PaintedMesh()
 placeBranch(g,kind,new Vector3(),Math.PI/2,0,1,0,0,compact)
 return g.build()
}
