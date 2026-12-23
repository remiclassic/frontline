import { expect, it, onTestFinished } from 'vitest';
import { Mesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { PowerView } from '../src/render/PowerView';
import type { Match } from '../src/sim/Match';
import { POWERS, type PowerId } from '../src/sim/Powers';
import { Soldier } from '../src/sim/Soldier';

function preview(id:PowerId) {
  const scene=new Scene(), cam=new PerspectiveCamera(), view=new PowerView(scene);
  const player=new Soldier(1,'Hawthorn',0,'leader'), foe=new Soldier(2,'Willow',1,'rifleman');
  player.state=foe.state='alive';
  player.showBody=true;
  cam.position.set(.65,2.15,3.1);
  foe.pos.set(0,0,-8);
  const use={owner:player,spawn:player.spawnCount,pos:player.pos.clone(),start:0,shield:24,
    until:POWERS[id].duration,readyAt:POWERS[id].cooldown,targets:[{entity:foe,spawn:foe.spawnCount}]};
  const m={player,powers:{[id]:use},time:2,groundAt:()=>0,col:{raycast:()=>false}} as unknown as Match;
  const meshes=scene.children.slice() as Mesh[];
  const draw=(film=false,reduced=false)=>view.update(m,cam,.4,reduced,film);
  onTestFinished(()=>{
    view.dispose();
    expect(scene.children).toHaveLength(0);
  });
  return {m,meshes,draw,player,foe};
}

it.each(Object.keys(POWERS) as PowerId[])('%s stays visible on low after the cast pulse and clears in replay or on expiry',id=>{
  const {m,meshes,draw}=preview(id);
  expect(PowerView.inUse(m)).toBe(true);
  draw();
  for(const mesh of meshes) {
    expect(mesh.visible).toBe(true);
    expect(mesh.geometry.drawRange.count).toBeGreaterThan(0);
    expect(mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
  }
  draw(true);
  expect(meshes.every(mesh=>!mesh.visible)).toBe(true);
  draw(false,true);
  const frame=meshes[0].geometry.attributes.position.array.slice();
  m.time+=.2;
  draw(false,true);
  expect(meshes[0].geometry.attributes.position.array).toEqual(frame);
  m.time=POWERS[id].duration;
  draw();
  expect(meshes.every(mesh=>!mesh.visible)).toBe(true);
  expect(PowerView.inUse(m)).toBe(false);
});

it.each(['spring','veil','bramble'] as const)('%s travels with the body and stays clear of first-person aim',id=>{
  const {meshes,draw,player}=preview(id);
  player.pos.x=6;
  draw();
  const {attributes,drawRange}=meshes[0].geometry;
  let minX=Infinity;
  for(let i=0;i<drawRange.count*4/6;i++)minX=Math.min(minX,attributes.position.getX(i));
  expect(minX).toBeGreaterThan(4);
  expect(minX).toBeLessThan(5.5);
  player.showBody=false;
  draw();
  expect(meshes.every(mesh=>!mesh.visible)).toBe(true);
});

it.each(['echo','roots'] as const)('%s stops tracking a respawned target',id=>{
  const {meshes,draw,foe}=preview(id);
  draw();
  const mesh=meshes[0];
  const count=mesh.geometry.drawRange.count;
  foe.spawnCount++;
  draw();
  expect(mesh.geometry.drawRange.count).toBeLessThan(count);
});

it.each(Object.keys(POWERS) as PowerId[])('%s clears its detailed layer for reduced motion, replay and expiry',id=>{
  const {meshes,m,draw}=preview(id);
  draw();
  const mesh=meshes[0];
  const detailed=mesh.geometry.drawRange.count;
  const positions=mesh.geometry.attributes.position.array.slice(0,3*detailed);
  expect(mesh.visible).toBe(true);
  expect(mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
  draw(false,true);
  // The static wall has the same vertex count but different facets.
  if(id==='bulwark')expect(mesh.geometry.attributes.position.array.slice(0,3*detailed)).not.toEqual(positions);
  else expect(mesh.geometry.drawRange.count).toBeLessThan(detailed);
  draw();
  expect(mesh.visible).toBe(true);
  draw(true);
  expect(mesh.visible).toBe(false);
  m.time=POWERS[id].duration;
  draw();
  expect(mesh.visible).toBe(false);
});
