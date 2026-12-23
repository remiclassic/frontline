import {Euler,Quaternion,Vector3} from 'three/webgpu'
import {addMaster} from '../src/world/OakMasterModules'

// Each row follows a V7 limb, from its main tip to the secondary fork,
// terminal twig and inner crook. Angles are yaw, pitch and bank in degrees.
// A small change in the placement of a socket never detaches its stem.
const layout=[
 [[1,17,16,-8,1.31],[0,-42,7,4,1.13],[3,69,-14,8,.88],null],
 [[0,96,10,-9,1.41],[0,51,-6,-12,1.31],[1,143,11,-6,.94],[2,25,-12,8,1.32]],
 [[0,148,-5,8,1.12],[1,-123,-3,-5,.95],[4,218,3,4,.88],[2,170,3,8,.86]],
 [[1,-2,3,-8,1.32],[0,-51,-2,-8,1],[4,26,0,0,.77],[2,-60,0,7,.86]],
 [[5,45,10,-8,1.14],[3,13,-8,4,.89],[4,93,5,-12,.78],null],
 [[1,205,-7,9,1.05],[2,135,-9,0,1.07],[3,100,-8,-7,.75],[2,-145,0,-3,.9]],
 [[1,25,4,5,1.09],[2,-19,0,-8,.9],[4,-12,6,8,.83],[5,12,4,6,.84]],
 [[0,35,11,3,1.35],[1,164,-9,-7,1.27],[4,46,8,2,.78],[5,40,8,-6,1.33]],
 [[0,-71,-8,-5,1.08],[1,-20,4,2,1.08],[3,-106,2,3,1.04],[2,-20,-5,4,.96]],
 [[0,-14,13,3,1.63],[1,33,0,-8,1.21],[0,84,9,7,1.14],[0,149,2,-5,1.28]]
]
export const sockets=[]
export function assembleOak(mesh,shoots){
 sockets.length=0
 // Arch the west limb while keeping its sockets and bark together.
 const arch=(x,y,z)=>Math.exp(-((y-3.48)**2)/1.48-((z-1)**2)/2.8)*Math.min(1,Math.max(0,-x*.96))
 for(let i=0;i<mesh.p.length;i+=3){
  const [x,y,z]=mesh.p.slice(i,i+3)
  mesh.p[i+1]+=arch(x,y,z)*(.83+.12*Math.sin(-x*2.15-2.2))
 }
 for(const {id,origin} of [...shoots,{id:40,origin:new Vector3(.42,7.59,-.32)}]){
  origin.y+=arch(origin.x,origin.y,origin.z)*(.83+.12*Math.sin(-origin.x*2.15-2.2))
  const limb=id%10
  const placement=id===40?[1,8,4,-8,1.08]:layout[limb][Math.floor(id/10)]
  if(!placement)continue
  const [kind,yaw,pitch,bank,size]=placement
  const base=mesh.p.length, normalBase=mesh.leafNormals.length,start=mesh.index.length
  const rotation=new Quaternion().setFromEuler(new Euler(...[pitch,yaw,bank].map(x=>x*Math.PI/180),'YXZ'))
  const p=new Vector3()
  addMaster(mesh,kind,origin,0,size)
  for(let j=base;j<mesh.p.length;j+=3)p.fromArray(mesh.p,j).sub(origin).applyQuaternion(rotation).add(origin).toArray(mesh.p,j)
  for(let j=normalBase;j<mesh.leafNormals.length;j+=4)p.fromArray(mesh.leafNormals,j+1).applyQuaternion(rotation).toArray(mesh.leafNormals,j+1)
  // Retain the painted veins and grade the exposed faces by position.
  for(let j=base;j<mesh.p.length;j+=3){
   if(mesh.uv[2*j/3+1]<.25&&mesh.uv[2*j/3]>=.5)continue
   const sun=Math.min(1,Math.max(0,(mesh.p[j+1]-5)*.14-mesh.p[j]*.077+.12))
   const rim=Math.max(0,mesh.p[j+1]-origin.y)
   mesh.c[j]*=.83+.6*sun+.12*rim
   mesh.c[j+1]*=.86+.19*sun
   mesh.c[j+2]*=1.28-.48*sun
  }
  sockets.push({id,kind,start,count:mesh.index.length-start,origin:origin.toArray(),size})
 }
 // Balance the crown span against the fixed 9.8 metre height.
 for(let j=0;j<mesh.p.length;j+=3){mesh.p[j]*=.93;mesh.p[j+2]*=.93}
}
