import { expect, test } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import { cleanup, match, world } from './harness';
import { DynProps } from '../src/render/DynProps';
import { BRIDGE, FORD, MAP_HALF, riverX } from '../src/world/Layout';
import { surveyRoads } from '../src/world/Roads';
import { shoreMap } from '../src/world/Watershed';

test('the currents follow the channel and the shallow ford remains distinct', () => {
  const {terrain:t,builder} = world('valley');
  const map = shoreMap(t,[]);
  const water = (x:number,z:number)=>{
    const i=Math.floor((x+t.half)/t.step), j=Math.floor((z+t.half)/t.step);
    const k=4*(j*(t.N-1)+i);
    return map.image.data!.slice(k,k+4);
  };
  const river=water(riverX(0),0);
  expect(river[0]).toBeGreaterThan(95);
  expect(river[1]).toBeGreaterThan(135);
  expect(river[2]).toBeGreaterThan(225);
  expect(water(FORD.x,FORD.z)[0]).toBeLessThan(40);
  expect(water(BRIDGE.x-7.5,BRIDGE.z)[3]).toBeGreaterThan(100);
  expect(water(0,0)[2]).toBe(128);
  map.dispose();
  const falls=builder.scenery.getObjectByName('River headwaters')!;
  expect(falls.children).toHaveLength(2);
  for(const rock of falls.children) {
    const geom=(rock as Mesh).geometry;
    expect(geom.boundingBox!.max.z).toBeLessThan(-MAP_HALF);
    expect(geom.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  }
});

test('road survey distinguishes village paving and bare soil, including in patched geometry',()=>{
  const {terrain:t}=world('valley');
  const data=surveyRoads(t.N,t.half,t.step);
  const offset=(x:number,z:number)=>4*(((z+t.half)/t.step)*t.N+(x+t.half)/t.step);
  expect(data[offset(0,-10)+3]).toBe(127);
  expect(data[offset(-215,-20)+2]).toBeGreaterThan(60);
  expect(data[offset(-215,-20)+3]).toBe(0);
  expect(data[offset(205,190)+2]).toBe(0);
  const scene=new Scene();
  t.buildMeshes(scene);
  t.patch(scene,-10,-20,10,0);
  scene.traverse(o=>{
    if(!(o instanceof Mesh)) return;
    const g=o.geometry, pos=g.getAttribute('position'), road=g.getAttribute('road');
    expect(road.count).toBe(pos.count);
    expect(road.normalized).toBe(true);
    expect(road.itemSize).toBe(4);
  });
  t.dispose(scene);
  expect(scene.children.length).toBe(0);
});

test('crossing details leave with the collapsed span and return on reset',()=>{
  const w=world('valley'),scene=new Scene();
  let m=match(w,{destruction:true});
  const span=m.dyn.sections.find(o=>o.kind==='span')!;
  const parts=new DynProps(scene,m.dyn);
  const cover=scene.getObjectByName('Crossing timberwork')!;
  expect(cover.visible).toBe(true);
  m.damageSection(span,3);
  parts.section(span);
  expect(cover.visible).toBe(false);
  cleanup(w,m);
  m=match(w);
  parts.sync();
  expect(cover.visible).toBe(true);
  parts.dispose();
  expect(scene.children).toHaveLength(0);
  cleanup(w,m);
});
