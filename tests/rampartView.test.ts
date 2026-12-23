import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { DynProps } from '../src/render/DynProps';
import { cleanup, match, world } from './harness';

test('curtain damage swaps the facing for a two-sided seal and removes it on breach, replay and reset', () => {
  const w=world('oakheart',undefined,true), m=match(w,{mode:'siege',destruction:true,hazards:false});
  const scene=new THREE.Scene(), view=new DynProps(scene,m.dyn);
  try {
    const panels=m.dyn.sections.filter(b=>b.kind==='rampart' && b.curtain);
    const slope=panels.find(b=>b.rubbleY && Math.abs(b.rubbleY[0]-b.rubbleY[1])>.5)!;
    for(const [i,x] of [-2.2,2.2].entries()) {
      expect(slope.rubbleY![i]).toBeCloseTo(w.terrain.heightAt(
        slope.x+x*Math.cos(slope.yaw),slope.z-x*Math.sin(slope.yaw)));
    }
    const seals=scene.getObjectByName('Cracked seals') as THREE.InstancedMesh;
    const lanterns=scene.getObjectByName('Wall lanterns') as THREE.InstancedMesh;
    const matrix=new THREE.Matrix4();
    const volume=(mesh:THREE.InstancedMesh,i:number)=>{
      mesh.getMatrixAt(i,matrix);
      return matrix.determinant();
    };
    const n=panels.filter(b=>b.stage===2).length;
    expect(n).toBeGreaterThan(0);
    expect(seals.count).toBe(n);
    const weak=panels.find(b=>b.stage===2)!;
    expect(volume(seals,0)).toBeGreaterThan(0);
    const bounds=seals.geometry.boundingBox!.clone().applyMatrix4(matrix);
    expect(bounds.min.x).toBeLessThan(weak.x-weak.d/2);
    expect(bounds.max.x).toBeGreaterThan(weak.x+weak.d/2);
    expect(bounds.max.y).toBeCloseTo(weak.col!.y1,1);
    const previous=Uint8Array.from(m.dyn.sections,b=>b.stage);
    expect(volume(lanterns,0)).toBeGreaterThan(0);
    const point=new THREE.Vector3().setFromMatrixPosition(matrix);
    const intact=panels.find(b=>Math.hypot(b.x-point.x,b.z-point.z)<.01)!;
    m.damageSection(intact,2);view.section(intact);
    expect(volume(lanterns,0)).toBe(0);
    expect(volume(seals,n)).toBeGreaterThan(0);
    m.damageSection(weak);view.section(weak);
    expect(volume(seals,0)).toBe(0);
    view.replaySections(previous);
    expect(volume(seals,0)).toBeGreaterThan(0);
    expect(volume(lanterns,0)).toBeGreaterThan(0);
    expect(weak.stage).toBe(3);
    view.sync();
    expect(volume(seals,0)).toBe(0);
    m.dyn.reset(w.col);view.sync();
    expect(volume(seals,0)).toBeGreaterThan(0);
    expect(volume(seals,n)).toBe(0);
    expect(volume(lanterns,0)).toBeGreaterThan(0);
  } finally {
    view.dispose();cleanup(w,m);
  }
});
