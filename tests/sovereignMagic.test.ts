import { expect, test } from 'vitest';
import { InstancedMesh, Mesh, Vector3 } from 'three/webgpu';
import { SovereignMagic } from '../src/render/SovereignMagic';
import type { SovereignCast } from '../src/sim/SovereignFight';
import type { Terrain } from '../src/world/Terrain';

const terrain={heightAt:(x:number,z:number)=>.08*x-.16*z} as Terrain;
function cast(kind:SovereignCast['kind']):SovereignCast{
  const sites=Array.from({length:kind==='crown'?1:4},(_,i)=>{
    const x=3+i*12,z=-9;
    return new Vector3(x,terrain.heightAt(x,z),z);
  });
  return {kind,sites,radius:kind==='crown'?13:kind==='cinder'?4.3:1.75,inner:kind==='crown'?4.5:0,
    duration:2,remaining:2,breakHP:250,breakMax:250};
}

test('the dangerous annulus respects both edges and leaves a clear refuge on sloped streets',()=>{
  const magic=new SovereignMagic(),c=cast('crown'),center=c.sites[0];
  expect(magic.root.visible).toBe(false);
  magic.update(terrain,4,false,c);
  const mesh=magic.root.getObjectByName('Spell boundary') as Mesh;
  const {position,color}=mesh.geometry.attributes;
  let inner=Infinity,outer=0;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    expect(position.getY(i)).toBeGreaterThan(terrain.heightAt(x,z));
    if(color.getX(i)<=color.getZ(i))continue; // Mint marks the inside of the safe rim.
    const r=Math.hypot(x-center.x,z-center.z);
    inner=Math.min(inner,r);
    outer=Math.max(outer,r);
  }
  expect(inner).toBeCloseTo(c.inner);
  expect(outer).toBeCloseTo(c.radius);
});

test('all sites count down together, respect reduced motion and vanish on interrupt',()=>{
  const magic=new SovereignMagic(),c=cast('summon');
  const charge=magic.root.getObjectByName('Spell countdown') as Mesh;
  const sparks=magic.root.getObjectByName('Crown fire') as InstancedMesh;
  magic.update(terrain,1,true,c);
  const geometry=charge.geometry;
  expect(geometry.drawRange.count).toBe(0);
  c.remaining=1;
  magic.update(terrain,2,true,c);
  expect(charge.geometry).toBe(geometry);
  expect(geometry.drawRange.count).toBe(geometry.index!.count/2);
  expect(sparks.visible).toBe(false);
  expect(magic.root.visible).toBe(true);
  magic.update(terrain,2.1,false);
  expect(magic.root.visible).toBe(false);
  let disposed=false;
  geometry.addEventListener('dispose',()=>disposed=true);
  magic.update(terrain,5,false,cast('cinder'));
  expect(disposed).toBe(true);
});

test('each spell uses one bounded shard pool and impacts dissipate after the cast clears',()=>{
  const magic=new SovereignMagic();
  const sparks=magic.root.getObjectByName('Crown fire') as InstancedMesh;
  for(const kind of ['cinder','crown','summon'] as const){
    const c=cast(kind);
    magic.update(terrain,1,false,c);
    expect(sparks.count).toBeGreaterThan(0);
    expect(sparks.count).toBeLessThanOrEqual(sparks.instanceMatrix.count);
    expect(sparks.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    magic.impact(c,3);
    magic.update(terrain,3.1,false);
    expect(magic.root.visible).toBe(true);
    expect(sparks.count).toBeLessThanOrEqual(sparks.instanceMatrix.count);
    magic.update(terrain,3.7,false);
    expect(magic.root.visible).toBe(false);
  }
});
