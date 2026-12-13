import { expect, it } from 'vitest';
import { InstancedMesh, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';

function preview(reduced=false) {
  const scene=new Scene(), camera=new PerspectiveCamera();
  const gr={particleScale:1,ambientK:1} as GameRenderer;
  const effect=new Effects(scene,gr,[],()=>reduced);
  const stars=scene.getObjectByName('Combat star accents') as InstancedMesh;
  const rings=scene.getObjectByName('Combat ring accents') as InstancedMesh;
  return {effect,stars,rings,step:(dt:number)=>effect.update(dt,camera,null)};
}

it('draws a range muzzle star and anchors its hit accent to the confirmed endpoint',()=>{
  const {effect,stars,rings,step}=preview();
  const origin=new Vector3(0,1.3,-1), target=new Vector3(0,1.4,-9);
  const matrix=new Matrix4();
  effect.rangeShot(origin,target,true);
  step(1/60);
  expect(stars.count).toBe(2);
  stars.getMatrixAt(0,matrix);
  expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(origin)).toBeLessThan(1e-5);
  stars.getMatrixAt(1,matrix);
  expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(target)).toBeLessThan(1e-5);
  expect(rings.count).toBe(2);
  effect.clearFilm();
  step(1/60);
  expect(stars.visible).toBe(false);
  expect(rings.visible).toBe(false);
  effect.rangeShot(origin,target,false);
  step(1/60);
  expect(stars.count).toBe(1);
});

it('keeps effect instances bounded and short-lived, with smaller reduced-motion cues',()=>{
  const full=preview(), reduced=preview(true);
  const matrix=new Matrix4(), scale=new Vector3();
  for(const run of [full,reduced]) {
    for(let i=0;i<200;i++)run.effect.accent('star',0,1,-5,1,0xffdda3);
    run.step(1/60);
    expect(run.stars.count).toBeLessThan(200);
    expect(run.stars.count).toBeGreaterThan(0);
  }
  full.stars.getMatrixAt(0,matrix);
  const size=scale.setFromMatrixScale(matrix).x;
  reduced.stars.getMatrixAt(0,matrix);
  expect(scale.setFromMatrixScale(matrix).x).toBeLessThan(size*.8);
  for(let i=0;i<30;i++)full.step(1/60);
  expect(full.stars.count).toBe(0);
});
