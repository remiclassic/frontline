import { expect, test } from 'vitest';
import { InstancedMesh, Mesh, Raycaster, Scene, Vector3 } from 'three/webgpu';
import { TOURNEY_SEATS, TourneyGrounds } from '../src/render/TourneyGrounds';
import { characterMid } from '../src/render/creatures/Species';
import { sharedMat } from '../src/world/Geo';

test('each gallery seat has a bench and both cameras can see the arena',()=>{
  const venue = new TourneyGrounds();
  const scene = new Scene();
  scene.add(venue.root);
  scene.updateMatrixWorld(true);
  const ray = new Raycaster();
  const sightline = (start:Vector3,end:Vector3) => {
    ray.set(start,end.clone().sub(start).normalize());
    ray.far = start.distanceTo(end);
    return ray.intersectObject(venue.root,true)[0];
  };
  for (const {x,y,z} of TOURNEY_SEATS) {
    const seat=sightline(new Vector3(x-.1,y+1,z),new Vector3(x-.1,y,z));
    expect(Math.abs(seat!.point.y-(y+.4))).toBeLessThan(.03);
    for (const eye of [new Vector3(x+.16,y+1.25,z),new Vector3(x+1.27,y+1.97+Math.max(0,-z)*.036,z-(.63-.091*z))]) {
      for (const p of [new Vector3(0,1,0),new Vector3(10,1,8),new Vector3(-10,1,-8),new Vector3(-10,1,8),new Vector3(10,1,-8)]) {
        const hit = sightline(eye,p);
        expect.soft(hit?.point,`Sightline ${eye.toArray()} to ${p.toArray()}`).toBeUndefined();
      }
    }
  }
  const crowd = venue.root.children.filter(o=>o instanceof InstancedMesh);
  expect(crowd.length).toBeGreaterThan(0);
  const still = crowd[0].instanceMatrix.array.slice();
  venue.update(.72,1);
  expect(crowd[0].instanceMatrix.array).not.toEqual(still);
  venue.update(0,0);
  expect(crowd[0].instanceMatrix.array).toEqual(still);
  let disposed=0, buffers=0, shared=0;
  const meshes=venue.root.children.filter(o=>o instanceof Mesh);
  for (const mesh of meshes) mesh.geometry.addEventListener('dispose',()=>++disposed);
  for (const mesh of crowd) mesh.instanceMatrix.addEventListener('dispose',()=>++buffers);
  const kit = characterMid('fox').torso;
  const unexpected = () => ++shared;
  kit.addEventListener('dispose',unexpected);
  sharedMat.addEventListener('dispose',unexpected);
  venue.dispose();
  kit.removeEventListener('dispose',unexpected);
  sharedMat.removeEventListener('dispose',unexpected);
  expect(scene.children).toHaveLength(0);
  expect(disposed).toBe(meshes.length);
  expect(buffers).toBe(crowd.length);
  expect(shared).toBe(0);
});
