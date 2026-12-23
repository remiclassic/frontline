import { expect, test } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three/webgpu';
import { GeoAcc } from '../src/world/Geo';
import { crownGate } from '../src/warcamp/CrownGate';

test('the outer gate keeps the full stair approach and camera clear of decorative triangles',()=>{
  const masonry=new GeoAcc();
  crownGate(masonry);
  const gate=new Mesh(masonry.build(),new MeshBasicMaterial({side:DoubleSide}));
  const probe=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,12);
  const hits=(x:number,y:number)=>{
    probe.ray.origin.set(x,y,-11);
    return probe.intersectObject(gate,false);
  };
  // The original doors and their narrower passage are one bay further in.
  // Probe the actual scene geometry since this outer gate is decorative.
  for(let x=-3.875;x<=3.875;x+=.25)for(let y=7.8;y<=10.85;y+=.25){
    expect(hits(x,y),`obstructed at ${x}, ${y}`).toHaveLength(0);
  }
  for(const side of [-1,1]){
    expect(hits(4.49*side,9.4)).not.toHaveLength(0);
    expect(hits(6.03*side,14.25)[0].point.z).toBeGreaterThan(-15);
  }
  expect(hits(0,14)).not.toHaveLength(0);
  expect(masonry.vertexCount/3).toBeLessThan(9000);
  gate.geometry.dispose();
  gate.material.dispose();
});
