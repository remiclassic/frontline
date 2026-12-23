// Isolated asset review entry. No imports from the live world builder.
import {Vector3} from 'three/webgpu'
import library from './oak8-masters.json'
import {PaintedMesh} from './Crownpine'
import {oakVertex} from './OakSpray'

export function addMaster(g:PaintedMesh,kind:number,origin:Vector3,yaw=0,scale=1){
 const module=library[kind],base=g.p.length/3
 const axis=new Vector3(0,1,0)
 for(const [x,y,z,tile,u,v,color,shade,nx,ny,nz] of module.vertices){
  const p=new Vector3(x,y,z).applyAxisAngle(axis,yaw).multiplyScalar(scale).add(origin)
  const n=new Vector3(nx,ny,nz).applyAxisAngle(axis,yaw)
  const id=oakVertex(g,p,tile,u,v,color,shade,tile<14?.22*v:0)
  g.leafNormals.push(id,n.x,n.y,n.z)
 }
 for(const index of module.faces)g.index.push(base+index)
}
export function masterSpecimen(kind:number){
 const mesh=new PaintedMesh()
 addMaster(mesh,kind,new Vector3())
 const g=mesh.build()
 const {name,stem,ranges}=library[kind]
 g.name=name
 g.userData={stem,ranges}
 return g
}
