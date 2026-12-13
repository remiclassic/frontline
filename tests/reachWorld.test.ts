import { expect, test } from 'vitest';
import { LOD, Mesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { layersFor, previewLayout } from '../src/world/Layers';
import { pathLength, world } from './harness';

test('Titan’s Reach has seven ordered sectors, clear landings and working bypasses',()=>{
  const {def,terrain,nav,col,builder}=world('titans-reach');
  expect(def.size).toBe(2000);
  const [layer]=layersFor(def);
  expect(layersFor(def)).toHaveLength(1);
  expect(previewLayout(def,layer,'breakthrough',0).owners).toEqual([-1,1,1,1,1,1,1]);
  expect(previewLayout(def,layer,'duel',0).owners).toEqual([0,0,0,-1,1,1,1]);
  expect(builder.flags).toHaveLength(7);
  for(const x of [-241,-167,188,227,346]) {
    const h=terrain.heightAt(x,0);
    expect(h).toBeCloseTo(x<205 ? 32:59);
    expect(nav.isBlocked(x,0),String(x)).toBe(false);
    expect(col.resolveCircle({x,z:0},.51,h,1.88),String(x)).toBe(false);
  }
  expect(terrain.heightAt(-205,0)).toBeLessThan(0);
  expect(terrain.heightAt(-205,88)).toBeGreaterThan(25);
  for (const x of [-230,-180])for (const z of [-11,11]) expect(terrain.isWild(x,z)).toBe(false);
  expect(terrain.isWild(-225,0)).toBe(false);
  expect(terrain.heightAt(0,-27)).toBeLessThan(29);
  expect(col.ceiling(0,-27,.44,30,37)).toBeCloseTo(31.53);
  for(const [x,z,r] of [[-205,0,46],[210,0,29],[380,0,33]]) {
    const path=nav.walkingRoute(x-r,z,x+r,z);
    expect(path.length,String(x)).toBeGreaterThan(2);
    expect(pathLength(path,x-r,z),String(x)).toBeGreaterThan(r*2+38);
  }
});

test('the camp has no stretched geometry',()=>{
  const {builder}=world('titans-reach');
  builder.scenery.updateMatrixWorld(true);
  builder.scenery.traverse(o=>{
    if(!(o instanceof Mesh) || o===builder.water)return;
    const pos=o.geometry.attributes.position;
    if (!pos || o.geometry.index) return;
    let longest=0;
    for(let i=0;i<pos.count;i+=3){
      if(Math.abs(pos.getX(i)+600)>100 || Math.abs(pos.getZ(i))>60) continue;
      for(const j of [i+1,i+2]) longest=Math.max(longest,Math.hypot(pos.getX(i)-pos.getX(j),pos.getY(i)-pos.getY(j),pos.getZ(i)-pos.getZ(j)));
    }
    expect(longest,o.name).toBeLessThan(50);
  });
});

test('the extending plates support infantry, rubble changes routes and reset restores the works',()=>{
  const {builder,nav,col}=world('titans-reach'), works=builder.dyn.reach!;
  // Seed door positions exactly as Match does on the first spawn.
  nav.clearDynamic();
  builder.dyn.reset(col);
  const initialCount=col.count, initialMask=nav.dynamicCount();
  const order=()=>nav.findPath(-650,0,700,0);
  const first=order();
  expect(first).toContain(88);
  works.progress('bridge',.5);
  works.progress('bridge',.2);
  expect(col.groundTop(-222,0,32)).toBeCloseTo(32.2);
  expect(col.groundTop(-205,0,32)).toBeLessThan(0);
  for(const [key,x,z,y] of [['bridge',-205,0,32],['city',0,24,32],['gate',380,0,59]] as const) {
    expect(nav.isBlocked(x,z)).toBe(true);
    if(key!=='bridge')expect(col.resolveCircle({x,z},.44,y,1.76)).toBe(true);
    const version=nav.version;
    works.open(key);
    expect(nav.version).toBeGreaterThan(version);
    expect(nav.isBlocked(x,z)).toBe(false);
    expect(col.resolveCircle({x,z},.44,y,1.76)).toBe(false);
    const currentCount=col.count;
    works.open(key);
    expect(col.count).toBe(currentCount);
    works.update(.55);works.update(9);
  }
  expect(pathLength(nav.walkingRoute(-241,0,-167,0),-241,0)).toBeLessThan(78);
  for(let x=-235;x<=-175;x++) expect(col.groundTop(x,0,32)).toBeCloseTo(32.2);
  expect(nav.isBlocked(388,11.5)).toBe(true);
  const fast=order();
  expect(fast).toContain(-205);
  expect(fast[fast.indexOf(-205)+1]).toBe(0);
  expect(pathLength(fast,-650,0)).toBeLessThan(pathLength(first,-650,0));
  for(let i=0;i<2;i++) {
    nav.clearDynamic();
    builder.dyn.reset(col);
    expect(nav.dynamicCount()).toBe(initialMask);
    expect(col.count).toBe(initialCount);
    expect(nav.isBlocked(-205,0)).toBe(true);
    expect(order()).toContain(88);
    expect(works.isOpen('city')).toBe(false);
    expect(works.isOpen('gate')).toBe(false);
    expect(col.groundTop(-205,0,32)).toBeLessThan(0);
  }
});

test('the 2 km map streams near terrain, evicts distant detail and can restore it',()=>{
  const {terrain}=world('titans-reach'), scene=new Scene(), eye=new PerspectiveCamera();
  terrain.buildMeshes(scene);
  const tile=terrain.meshes.find(t=>t.position.length()<150) as LOD;
  const fine=tile.levels[0].object as Mesh;
  expect(fine.geometry.getAttribute('position')).toBeUndefined();
  eye.position.copy(tile.position);
  eye.updateMatrixWorld(true);tile.update(eye);
  const n=fine.geometry.getAttribute('position').count;
  expect(n).toBeGreaterThan(5000);
  eye.position.x+=650;eye.updateMatrixWorld(true);tile.update(eye);
  expect(fine.geometry.getAttribute('position')).toBeUndefined();
  terrain.setDetailScale(Infinity);
  tile.update(eye);
  expect(fine.geometry.getAttribute('position').count).toBe(n);
  terrain.dispose(scene);
});
