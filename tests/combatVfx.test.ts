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
  const particles=scene.getObjectByName('World particles') as InstancedMesh;
  const tracers=scene.getObjectByName('Combat tracer ribbons') as InstancedMesh;
  return {effect,stars,rings,particles,tracers,step:(dt:number)=>effect.update(dt,camera,null)};
}

it('packs surviving particles in slot order and uploads just their transforms and colors',()=>{
  const {effect,particles,step}=preview();
  const spawn=(x:number,life:number,rgb:number)=>effect.spawn(x,0,0,0,0,0,life,1,1,rgb,rgb,0,0);
  expect(particles.count).toBe(0);
  expect(particles.instanceColor!.count).toBe(particles.instanceMatrix.count);
  spawn(1,1,0xff0000);
  spawn(2,.03,0x00ff00);
  spawn(3,1,0x0000ff);
  step(.02);
  expect(particles.count).toBe(3);
  step(.02);
  expect(particles.count).toBe(2);
  expect(particles.instanceMatrix.updateRanges).toEqual([{start:0,count:32}]);
  expect(particles.instanceColor!.updateRanges).toEqual([{start:0,count:6}]);
  expect([particles.instanceMatrix.array[12],particles.instanceMatrix.array[28]]).toEqual([1,3]);
  expect([...particles.instanceColor!.array.slice(0,6)]).toEqual([1,0,0,0,0,1]);
  const version=particles.instanceMatrix.version;
  step(1);
  expect(particles.count).toBe(0);
  expect(particles.instanceMatrix.version).toBe(version);
  expect(particles.instanceMatrix.updateRanges).toHaveLength(0);
});

it('moves each ribbon color with its transform and clears packed effects immediately on replay reset',()=>{
  const {effect,particles,tracers,step}=preview();
  effect.rangeShot(new Vector3(),new Vector3(0,0,-5),false);
  effect.rangeShot(new Vector3(2,0,0),new Vector3(2,0,-80),false,'starfall');
  step(.01);
  const colors=tracers.instanceColor!.array;
  const second=colors.slice(3,6);
  expect(tracers.count).toBe(2);
  expect(second).not.toEqual(colors.slice(0,3));
  step(.03);
  expect(tracers.count).toBe(1);
  expect(tracers.instanceMatrix.array[12]).toBe(2);
  expect(colors.slice(0,3)).toEqual(second);
  expect(particles.count).toBeGreaterThan(0);
  effect.clearFilm();
  for (const mesh of [particles,tracers]) {
    expect(mesh.visible).toBe(false);
    expect(mesh.count).toBe(0);
  }
  step(.01);
  expect([particles.count,tracers.count]).toEqual([0,0]);
});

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
