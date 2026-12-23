import { expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';
import { magicCatalog } from '../src/render/MagicPackFX';
import { magicRoutes } from '../src/render/MagicRoutes';
import { MagicShapes, magicForm } from '../src/render/MagicShapes';
import { PowerArt } from '../src/render/PowerArt';
import { EventBus } from '../src/core/Events';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';

it('routes every imported magic effect to exactly one gameplay context',()=>{
  expect(magicCatalog).toHaveLength(76);
  expect(Object.values(magicRoutes).flat().sort()).toEqual(magicCatalog.map(item=>item.name).sort());
});

it('renders spatial accents for every pack preset and samples them without frame history',()=>{
  const scene=new Scene(), camera=new PerspectiveCamera(), origin=new Vector3();
  const art=new PowerArt(scene,'Pack previews',300,32);
  const shapes=new MagicShapes(art);
  const mesh=scene.getObjectByName('Pack previews') as Mesh;
  const sample=(name:string,family:string,t:number)=>{
    art.begin(camera);
    shapes.draw(magicForm(name,family),origin,1,t,0x82dcff,1);
    art.finish();
    const vertices=mesh.geometry.drawRange.count/6*4;
    return Array.from(mesh.geometry.attributes.color.array.slice(0,vertices*4));
  };
  for(const {name,family} of magicCatalog){
    const onset=sample(name,family,.23);
    expect(onset.some((v,i)=>i%4===3&&v>0),name).toBe(true);
    expect(onset.every(Number.isFinite),name).toBe(true);
    expect(sample(name,family,1),name).toHaveLength(0);
    expect(sample(name,family,.23),name).toEqual(onset);
  }
  art.dispose();
});

function preview(reduced=false) {
  const scene=new Scene(), camera=new PerspectiveCamera();
  const gr={particleScale:1,ambientK:1} as GameRenderer;
  const effect=new Effects(scene,gr,[],()=>reduced);
  const stars=scene.getObjectByName('Combat star accents') as InstancedMesh;
  const rings=scene.getObjectByName('Combat ring accents') as InstancedMesh;
  const particles=scene.getObjectByName('World particles') as InstancedMesh;
  const tracers=scene.getObjectByName('Combat tracer ribbons') as InstancedMesh;
  return {effect,scene,stars,rings,particles,tracers,step:(dt:number)=>effect.update(dt,camera,null)};
}

it.each(['scorch','frost','shock'])('%s follows its target, refreshes without stacking and clears on respawn or expiry',element=>{
  setActiveMap(MAPS.valley);
  const {effect,scene}=preview();
  const camera=new PerspectiveCamera();
  const m={time:0,ev:new EventBus(),smokes:[],vehicles:[],terrain:{heightAt:()=>0}} as unknown as Match;
  const target=new Soldier(2,'Willow',1,'rifleman');
  target.state='alive';
  target.hp=90;
  target.pos.set(0,0,-7);
  effect.bind(m);
  const hit=()=>m.ev.emit('elementImpact',{element,target,pos:target.pos});
  const mesh=scene.getObjectByName('Elemental magic') as Mesh;
  const draw=(time:number)=>{
    m.time=time;
    effect.update(.016,camera,m);
    return mesh.geometry.drawRange.count;
  };
  hit();
  const count=draw(.6);
  expect(count).toBeGreaterThan(0);
  hit();
  target.pos.x=8;
  expect(draw(.8)).toBe(count);
  expect(mesh.geometry.attributes.position.getX(0)).toBeGreaterThan(6);
  const duration=element==='shock'?4:element==='scorch'?1.6:2.4;
  expect(draw(duration+.2)).toBeGreaterThan(0);
  expect(draw(duration+.7)).toBe(0);
  hit();
  target.spawnCount++;
  expect(draw(duration+.8)).toBe(0);
  effect.dispose();
});

it('draws the Ember shockwave only on a scorch bonus and clears it on reset',()=>{
  const origin=new Vector3(0,1.3,-1), target=new Vector3(0,1.4,-9);
  const full=preview(), reduced=preview(true);
  const layer=(run:typeof full)=>run.scene.getObjectByName('Helicopter hellfire') as Mesh;
  full.effect.rangeShot(origin,target,false,'rifle','ember');
  full.step(.016);
  expect(layer(full).geometry.drawRange.count).toBe(0);
  full.effect.rangeShot(origin,target,true,'rifle','ember');
  full.step(.016);
  const firstHit=layer(full).geometry.drawRange.count;
  expect(firstHit).toBeGreaterThan(0);
  full.effect.rangeShot(origin,target,true,'rifle','bonus');
  full.step(.016);
  expect(layer(full).geometry.drawRange.count).toBeGreaterThan(firstHit+32*6);
  full.effect.clearFilm();
  full.step(.016);
  expect(layer(full).geometry.drawRange.count).toBe(0);
  reduced.effect.rangeShot(origin,target,true,'rifle','bonus');
  reduced.step(.016);
  expect(layer(reduced).geometry.drawRange.count).toBe(0);
});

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
