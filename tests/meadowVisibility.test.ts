import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { WorldBuilder } from '../src/world/WorldBuilder';
import { Terrain } from '../src/world/Terrain';
import { NavGrid } from '../src/world/NavGrid';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { skyLight, solarArc, startHour } from '../src/render/Daylight';
import { QUALITY } from '../src/render/Renderer';

it('keeps every visible Green Valley meadow tree on mobile under 40 draws', () => {
  const map=MAPS.valley;
  setActiveMap(map);
  const terrain=new Terrain();
  terrain.generate();
  const world=new WorldBuilder(new THREE.Scene(),terrain,new ColliderWorld(),new NavGrid(),map.terrain.seed*7+1260,true);
  world.build();
  // Match tools/tree-review.mjs meadow on Low touch, clear morning.
  const camera=new THREE.PerspectiveCamera(62,844/390,.07,2600);
  camera.position.set(-83,terrain.heightAt(-83,205)+1.68,205);
  camera.rotation.set(.08,-1.12,0,'YXZ');
  camera.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse));
  const fog=QUALITY.low.fogFar*map.lighting.fog*skyLight(solarArc(startHour.morning,true)).fog;
  const veg=world.veg;
  veg.setRanges(QUALITY.low.veg,true);
  veg.setProjection(camera,390,fog);
  veg.update(0,camera.position,true);

  const pose=new THREE.Matrix4(), crown=new THREE.Sphere();
  const coverage=[0,0,0,0,0], visible=[0,0,0,0,0];
  const dropped:number[][]=[];
  let draws=0;
  for(const group of veg.groups) {
    if(group.levels.grass) continue;
    group.meshes.forEach((mesh,level)=>{
      const submitted=mesh.visible && mesh.intersectsFrustum(frustum);
      if(submitted)draws++;
      coverage[level]+=mesh.count;
      // Inspect rejected batches too. Each crown gets the full sway margin.
      for(let i=0;i<mesh.count;i++) {
        mesh.getMatrixAt(i,pose);
        crown.copy(mesh.geometry.boundingSphere!).applyMatrix4(pose);
        crown.radius+=.6;
        if(!frustum.intersectsSphere(crown))continue;
        visible[level]++;
        if(!submitted)dropped.push([level,...crown.center.toArray()]);
      }
    });
  }
  // Keep the pre-culling LOD distribution fixed. Skipping a whole level
  // or shortening the horizon must never satisfy the draw-call threshold.
  expect(coverage).toEqual([0,0,1,72,2983]);
  expect(visible).toEqual([0,0,0,1,895]);
  expect(dropped).toEqual([]);
  expect(draws).toBeLessThan(40);
});
