import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { world } from './harness';
import { HQ, sideSign } from '../src/world/Layout';
import { standard } from '../src/world/CampDetails';
import { CULTURE } from '../src/render/creatures/Culture';
import { GeoAcc } from '../src/world/Geo';
import { DynProps } from '../src/render/DynProps';

test('mirrored camp entrances and aisles admit a standing player and stop at the back wall',()=>{
  const {terrain,col}=world('valley');
  for(const [team,hq] of HQ.entries())for(const offset of [7,15]) {
    const sg=sideSign(team),z=hq.z+offset;
    for(let u=13;u<=19.35;u+=.15) {
      const x=hq.x-sg*u;
      expect(col.resolveCircle({x,z},.392,terrain.heightAt(x,z),1.82)).toBe(false);
    }
    const x=hq.x-22.34*sg;
    expect(col.resolveCircle({x,z},.392,terrain.heightAt(x,z),1.82)).toBe(true);
  }
});

test.each(['iron','reactor','capital'])('%s station posts flank the west loading bay without blocking the approach',id=>{
  const {def,terrain,col}=world(id);
  for(const o of def.objectives.filter(o=>o.site==='depot')) {
    const y=terrain.heightAt(o.x-24,o.z-6)+.06;
    const station=o.name==='Central Station'||o.name.startsWith('Rail');
    for(const s of [-1,1]) {
      const post={x:o.x-15+3.53,z:o.z-6+s*5.78};
      expect(col.resolveCircle(post,.2,y,1.82)).toBe(station);
    }
    for(let u=-16;u<=-11;u+=.4)for(const v of [-2,0,2]) {
      expect(col.resolveCircle({x:o.x+u,z:o.z-6+v},.393,y,1.82)).toBe(false);
    }
  }
});

test('all six standards carry distinct embroidered devices and fit between their uprights',()=>{
  const patterns=new Set<string>();
  for(const culture of Object.values(CULTURE)){
    const a=new GeoAcc();
    standard(a,0,0,0,0,2,culture.primary);
    const g=a.build();
    expect(g.boundingBox!.max.x).toBeLessThan(1.51);
    expect(g.boundingBox!.min.y).toBeGreaterThan(-2.84);
    expect(a.nor.every(Number.isFinite)).toBe(true);
    patterns.add(a.pos.join(','));
    g.dispose();
  }
  expect(patterns.size).toBe(6);
});

test('windmill and water wheel rotate on local axles and objective flags have pinned hoists',()=>{
  const {builder}=world('valley');
  const mills=builder.scenery.children.filter(o=>o.userData.spinSpeed);
  expect(mills.map(o=>o.name).sort()).toEqual(['Flax sails','Millrace wheel']);
  for(const mill of mills)expect(mill.rotation.order).toBe('YXZ');
  for(const flag of builder.flags) {
    expect(flag.mat.positionNode).toBeTruthy();
    expect(flag.mesh.geometry.attributes.position.getX(0)).toBeCloseTo(0);
  }
});

test('gate planks, cross beams and ironwork animate as a single deck around the hinge',()=>{
  const {builder}=world('oakheart');
  const scene=new THREE.Scene(),props=new DynProps(scene,builder.dyn);
  const deck=builder.dyn.bridges[0];
  let mesh:THREE.InstancedMesh | undefined;
  scene.traverse(o=>{
    if(o instanceof THREE.InstancedMesh && o.count===builder.dyn.bridges.length && o.geometry.boundingBox?.min.z < -7)mesh=o;
  });
  const m=new THREE.Matrix4();
  mesh!.getMatrixAt(0,m);
  const p=new THREE.Vector3().applyMatrix4(m);
  const raised=new THREE.Vector3(0,0,-7).applyMatrix4(m);
  const initial=deck.down;
  deck.down=!initial;
  props.update(1);
  mesh!.getMatrixAt(0,m);
  expect(new THREE.Vector3().applyMatrix4(m).distanceTo(p)).toBeLessThan(.001);
  expect(Math.abs(new THREE.Vector3(0,0,-7).applyMatrix4(m).y-raised.y)).toBeCloseTo(7);
  deck.down=initial;
  props.dispose();
});

test('stone facing comes away with a damaged bay and returns on reset',()=>{
  const {builder}=world('oakheart');
  const scene=new THREE.Scene(),props=new DynProps(scene,builder.dyn);
  const walls=builder.dyn.sections.filter(s=>s.kind==='rampart');
  const k=walls.findIndex(b=>!b.stage);
  expect(k).toBeGreaterThanOrEqual(0);
  const mesh=scene.getObjectByName('Rampart stonework') as THREE.InstancedMesh;
  const m=new THREE.Matrix4(), b=walls[k];
  const scale=()=>{mesh.getMatrixAt(k,m);return m.determinant()};
  expect(scale()).toBeGreaterThan(1);
  b.stage=3;
  props.section(b);
  expect(scale()).toBe(0);
  b.stage=0;
  props.section(b);
  expect(scale()).toBeGreaterThan(1);
  props.dispose();
});
