import * as T from 'three/webgpu';
import {sharedMat} from '../world/Geo';

// Only the display is stationary. Bake visible parts into root space, leaving
// the shared wheel templates and all selectable VehicleViews untouched.
export function batchDisplay(root:T.Group,material:T.Material){
  // Draw the opaque display before the detailed interior behind it.
  root.renderOrder=-1;
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  const local=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3();
  const batches=new Map<number,T.Mesh[]>();
  root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||o.material!==sharedMat)return;
    const key=Number(o.castShadow)+2*Number(o.receiveShadow);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key)!.push(o);
  });
  for(const parts of batches.values()){
    const p:number[]=[],n:number[]=[],c:number[]=[],ids:number[]=[];
    for(const part of parts){
      const g=part.geometry,{position,normal:norm,color}=g.attributes;
      local.multiplyMatrices(inverse,part.matrixWorld);
      normal.getNormalMatrix(local);
      const end=Math.min(g.index?.count??position.count,g.drawRange.start+g.drawRange.count);
      for(let i=g.drawRange.start;i<end;i++){
        const k=g.index?g.index.getX(i):i;
        v.fromBufferAttribute(position,k).applyMatrix4(local);
        // Share adjacent quad corners only when the paint and normal match.
        const x=v.x,y=v.y,z=v.z;
        v.fromBufferAttribute(norm,k).applyNormalMatrix(normal);
        const r=color.getX(k),green=color.getY(k),b=color.getZ(k);
        let j=p.length-3;
        const floor=Math.max(0,p.length-18);
        for(;j>=floor;j-=3){
          if(p[j]===x&&p[j+1]===y&&p[j+2]===z&&
            n[j]===v.x&&n[j+1]===v.y&&n[j+2]===v.z&&
            c[j]===r&&c[j+1]===green&&c[j+2]===b)break;
        }
        if(j<floor){
          j=p.length;
          p.push(x,y,z);n.push(v.x,v.y,v.z);c.push(r,green,b);
        }
        ids.push(j/3);
      }
      part.removeFromParent();
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setIndex(ids);
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=parts[0].castShadow;
    mesh.receiveShadow=parts[0].receiveShadow;
    root.add(mesh);
  }
}
