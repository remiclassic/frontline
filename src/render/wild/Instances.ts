import * as T from 'three/webgpu';
import { sharedMat } from '../../world/Geo';

/** One draw per sculpt, independent of how many rigs are visible. Each batch
 * owns its geometry. Materials are managed by the view which shares them. */
export class Instances {
  private mesh:T.InstancedMesh;
  constructor(parent:T.Group, name:string, geometry:T.BufferGeometry, capacity:number,
              material:T.Material=sharedMat, shadows=false) {
    const mesh=this.mesh=new T.InstancedMesh(geometry,material,capacity);
    mesh.name=name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow=mesh.receiveShadow=shadows;
    mesh.count=0;
    mesh.visible=mesh.frustumCulled=false;
    parent.add(mesh);
  }

  reset(){this.mesh.count=0;}
  put(transform:T.Matrix4,color?:T.Color) {
    let m=this.mesh;
    if(m.count>=m.instanceMatrix.count){
      const next=new T.InstancedMesh(m.geometry,m.material,m.count*2);
      next.name=m.name;
      next.instanceMatrix.setUsage(T.DynamicDrawUsage);
      next.castShadow=m.castShadow;
      next.receiveShadow=m.receiveShadow;
      next.frustumCulled=false;
      next.instanceMatrix.array.set(m.instanceMatrix.array);
      if(color&&m.instanceColor){
        next.setColorAt(0,color);
        next.instanceColor!.array.set(m.instanceColor.array);
      }
      next.count=m.count;
      m.parent!.add(next);
      m.removeFromParent();
      m.dispose();
      m=this.mesh=next;
    }
    if(color)m.setColorAt(m.count,color);
    m.setMatrixAt(m.count++,transform);
  }
  finish(){
    const m=this.mesh;
    m.visible=m.count>0;
    if(!m.visible)return;
    m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true;
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
