import { expect, it } from 'vitest';
import { PerspectiveCamera, Frustum, Matrix4 } from 'three/webgpu';
import { world } from './harness';

it('keeps close cover and restores distant trees after fog, camera and quality changes',()=>{
  const {terrain,builder}=world('valley');
  const veg=builder.veg;
  const camera=new PerspectiveCamera(62,844/390,.1,1500);
  camera.rotation.set(.25,-2.31,0,'YXZ');
  camera.position.set(-143,terrain.heightAt(-143,118)+2,118);
  camera.updateMatrixWorld();
  const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const ranges={near:20,mid:60,grassKeep:.22,grassNear:13};
  const measure=(far:number,touch=true)=>{
    veg.setRanges(ranges,touch);
    veg.setProjection(camera,390,far);
    veg.update(.01,camera.position);
    let calls=0,triangles=0,near=0,total=0;
    for(const g of veg.groups)for(const m of g.meshes){
      total+=m.count;
      if(m.userData.vegLevel<3)near+=m.count;
      if(!m.intersectsFrustum(frustum))continue;
      calls++;
      triangles+=m.count*m.geometry.attributes.position.count/3;
    }
    return {calls,triangles,near,total};
  };
  try{
    const full=measure(Infinity);
    const normal=measure(320);
    expect(normal.near).toBeGreaterThan(0);
    expect(normal.near).toBe(full.near);
    expect(normal.calls).toBeLessThanOrEqual(40);
    expect(normal.triangles).toBeLessThan(200000);
    expect(normal.total).toBeLessThan(full.total);
    const fog=measure(120);
    expect(fog.total).toBeLessThan(normal.total);
    expect(fog.near).toBe(full.near);
    camera.position.x+=230;
    veg.update(.01,camera.position);
    camera.position.x-=230;
    expect(measure(320)).toEqual(normal);
    expect(measure(320,false).total).toBe(full.total);
    expect(measure(320)).toEqual(normal);
  }finally{
    builder.dispose();
  }
});
