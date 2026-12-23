import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {existsSync} from 'node:fs';
import {pins,atlas} from '../src/ui/Atlas';
import {regions,neighbours} from '../src/core/Realm';
import {DynProps} from '../src/render/DynProps';
import {UNIT} from '../src/world/Geo';
import {cleanup,match,world} from './harness';
import {VEHICLE_SPECS} from '../src/sim/Vehicle';
import {CLASS_CHARACTER} from '../src/render/creatures/Species';

test('atlas follows the saved region order and draws each playable link',()=>{
  expect(pins).toHaveLength(regions.length);
  for (const [i,[x,y]] of pins.entries()){
    expect(x).toBeGreaterThan(84); expect(x).toBeLessThan(516);
    expect(y).toBeGreaterThan(45); expect(y).toBeLessThan(305);
    for (const j of neighbours(i).filter(j=>j>i)) {
      expect(atlas).toContain('M'+x+' '+y+' Q'+((x+pins[j][0])/2+(pins[j][1]-y)*.22));
    }
  }
});

test('all selection portraits have bundled assets',()=>{
  for(const id of Object.values(CLASS_CHARACTER))expect(existsSync('public/portraits/'+id+'.webp')).toBe(true);
  for(const id of [...Object.keys(VEHICLE_SPECS),'plane','train','airship','sidecar','recovery','amphibian'])
    expect(existsSync('public/fleet/'+id+'.webp')).toBe(true);
});

test('a rear breach drops the roof bay and restores its instance and collision on restart',()=>{
  const w=world('valley',undefined,true),scene=new THREE.Scene();
  let m=match(w,{destruction:true,vehicles:false,hazards:false});
  const wall=m.dyn.sections.find(b=>b.gable)!;
  const r=wall.gable!,initial=r.col!;
  const view=new DynProps(scene,m.dyn);
  let roofs:THREE.InstancedMesh|undefined;
  scene.traverse(o=>{if(o instanceof THREE.InstancedMesh&&o.geometry===UNIT.prism)roofs=o});
  const matrix=new THREE.Matrix4();
  const volume=()=>{roofs!.getMatrixAt(0,matrix);return matrix.determinant()};
  const original=volume();
  expect(original).toBeGreaterThan(0);
  m.damageSection(wall,2);view.section(wall);
  expect(r.col).toBe(initial);expect(volume()).toBe(original);
  m.damageSection(wall);view.section(wall);
  expect(r.col).toBeNull();expect(w.col.all).not.toContain(initial);expect(volume()).toBe(0);
  cleanup(w,m);m=match(w,{destruction:false,vehicles:false});
  view.sync();expect(r.col).toBeTruthy();expect(volume()).toBe(original);
  m.damageSection(wall,3);expect(wall.stage).toBe(0);
  view.dispose();expect(scene.children).toHaveLength(0);
  cleanup(w,m);
});
