import { expect, it } from 'vitest';
import { Frustum, Matrix4, PerspectiveCamera } from 'three/webgpu';
import { world } from './harness';

it('releases all shared tree buffers across a valley, winter, valley round trip',()=>{
  let original='';
  for(const id of ['valley','frost','valley']){
    const {builder,terrain}=world(id,undefined,true);
    const veg=builder.veg;
    const geometries=new Set(veg.groups.flatMap(g=>g.levels.geos));
    const released=new Set();
    const meshes=veg.groups.flatMap(g=>g.meshes);
    const disposed=new Set();
    for(const geo of geometries)geo.addEventListener('dispose',()=>released.add(geo));
    for(const m of meshes)m.addEventListener('dispose',()=>disposed.add(m));
    const cam=new PerspectiveCamera(62,1280/720,.1,520);
    cam.rotation.set(.25,-2.31,0,'YXZ');
    cam.position.set(-143,terrain.heightAt(-143,118)+2,118);
    cam.updateMatrixWorld();
    const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    veg.setProjection(cam,720);
    veg.update(0,cam.position,true);
    const lod=[0,0,0,0,0];
    let draws=0,triangles=0,shadows=0;
    for(const m of meshes)if(m.intersectsFrustum(frustum)){
      lod[m.userData.vegLevel]+=m.count;
      draws++;
      triangles+=m.geometry.attributes.position.count*m.count/3;
      if(m.castShadow)shadows+=m.geometry.attributes.position.count*m.count/3;
    }
    const signature=JSON.stringify({lod,draws,triangles,shadows,geometries:geometries.size});
    if(id==='valley'){
      expect(triangles).toBeGreaterThan(0);
      expect(triangles).toBeLessThan(750000);
      if(original)expect(signature).toBe(original);
      original=signature;
    }
    if(process.env.TREE_PROFILE){
      // Exclude streamed ground cover to isolate just the tree sort.
      const fields=veg.cover;
      veg.cover=[];
      const samples=[];
      for(let i=0;i<110;i++){
        cam.position.x=-143+(i%2)*5;
        const start=performance.now();
        veg.update(.016,cam.position,true);
        if(i>=10)samples.push(performance.now()-start);
      }
      veg.cover=fields;
      samples.sort((a,b)=>a-b);
      process.stdout.write(JSON.stringify({id,signature,median:samples[49],p95:samples[94]})+'\n');
    }
    builder.dispose();
    expect(released.size).toBe(geometries.size);
    expect(disposed.size).toBe(meshes.length);
  }
});
