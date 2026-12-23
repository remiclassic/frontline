import {expect,test} from 'vitest';
import {GraveAura} from '../src/render/creatures/GraveAura';

test('the eclipse flares with a kill, settles, and respects reduced motion',()=>{
  const aura=new GraveAura(3);
  aura.step(1,3,0,true);
  expect(aura.halo.material.color.r).toBe(1);
  const still=aura.motes.geometry.getAttribute('position').array.slice();
  aura.step(1.1,4,.3,true);
  aura.step(1.3,4,.5,true);
  expect(aura.halo.material.color.r).toBeGreaterThan(1.9);
  expect(aura.motes.geometry.getAttribute('position').array).not.toEqual(still);
  aura.step(2,4,0,true);
  expect(aura.halo.material.color.r).toBe(1);
  aura.step(2,4,0,true,true,1);
  expect(aura.halo.material.opacity).toBe(0);
  expect(aura.motes.material.opacity).toBe(0);
  aura.reduced=true;
  aura.step(3,5,1,true);
  aura.step(3.2,5,1,true);
  expect(aura.halo.rotation.z).toBe(0);
  expect(aura.halo.scale.x).toBe(1);
  expect(aura.motes.visible).toBe(false);
  aura.step(4,5,1,false);
  expect(aura.visible).toBe(false);
  aura.dispose();
});

test('the aura uses two finite indexed meshes and releases its buffers and materials',()=>{
  const aura=new GraveAura(0);
  aura.step(3.5,0,1,true);
  let disposed=0;
  expect(aura.children).toHaveLength(2);
  for(const part of [aura.halo,aura.motes]){
    const g=part.geometry,p=g.getAttribute('position');
    expect(g.getAttribute('color').count).toBe(p.count);
    expect(p.array.every(Number.isFinite)).toBe(true);
    expect(Math.max(...g.index!.array)).toBeLessThan(p.count);
    g.addEventListener('dispose',()=>disposed++);
    part.material.addEventListener('dispose',()=>disposed++);
  }
  aura.dispose();
  expect(disposed).toBe(4);
});
