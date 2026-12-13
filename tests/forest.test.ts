import { describe, it, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { treeModel, speciesAt, type Species } from '../src/world/Forest';
import { floorModel, meadow, onPath, type PathBed } from '../src/world/ForestFloor';
import { CoverField } from '../src/render/CoverField';
import { MAPS } from '../src/world/maps';
import { world } from './harness';

const species:Species[]=['pine','cedar','snowpine','fir','broad','maple','oak','birch','cypress','olive','jungle','palm','cactus','dead'];
const material=new THREE.MeshBasicMaterial();
const medium={near:30,mid:90,grassNear:20,grassKeep:0.3};
const ultra={near:55,mid:160,grassNear:38,grassKeep:0.5};

describe('woodland silhouettes',()=>{
  it.each(species)('%s keeps its scale and sheds detail across all three levels',type=>{
    const models=([0,1,2] as const).map(l=>treeModel(type,l,false,66));
    const [near,mid,far]=models.map(g=>g.attributes.position.count/3);
    expect(near).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(far);
    expect(far).toBeLessThanOrEqual(64);
    for (const g of models) {
      expect(g.boundingBox!.min.y).toBeLessThanOrEqual(0);
      const ratio=g.boundingBox!.max.y/models[0].boundingBox!.max.y;
      expect(ratio).toBeGreaterThan(0.82);
      expect(ratio).toBeLessThan(1.18);
      for(const attr of Object.values(g.attributes)) expect(attr.array.every(Number.isFinite)).toBe(true);
    }
  });
  it('grows regional variations without moving the authored tree',()=>{
    const map=MAPS.oakheart;
    const choices=()=>Array.from({length:240},(_,i)=>speciesAt(map,'broad',Math.sin(i)*177,i-111,3));
    const first=choices();
    expect(choices()).toEqual(first);
    expect(new Set(first)).toEqual(new Set(['oak','broad','birch','maple']));
    const a=treeModel('oak',0,true,6), b=treeModel('oak',0,false,6);
    expect(a.attributes.position.array).toEqual(b.attributes.position.array);
    expect(a.attributes.color.array).not.toEqual(b.attributes.color.array);
  });
});

describe('ground cover stream',()=>{
  it('reuses cells in view, evicts them on departure, and repopulates the same positions on return',()=>{
    let calls=0;
    const g=floorModel('grass',true,false);
    const field=new CoverField('grass',[g,g],material,[],700,(x,z,size,out)=>{
      calls++;
      for(let u=0;u<size;u+=4) for(let v=0;v<size;v+=4) out.push(x+u,0,z+v,1.3,0.84,0.32,1,1,1);
    });
    const eye=new THREE.Vector3(0,2,0);
    const sample=()=>field.meshes.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
    expect(field.update(eye,medium,true)).toBeGreaterThan(20);
    const first=sample(),initial=calls;
    expect(initial).toBeLessThan(49);
    expect(field.update(eye,medium,false)).toBe(0);
    field.update(eye,medium,true);
    expect(calls).toBe(initial);
    field.update(new THREE.Vector3(-460,2,-460),medium,true);
    const before=calls;
    field.update(eye,medium,true);
    expect(calls-before).toBe(initial);
    expect(sample()).toEqual(first);
    field.update(new THREE.Vector3(0,80,0),medium,true);
    expect(field.meshes.map(m=>m.count)).toEqual([0,0]);
  });
  it('keeps the planted path beds clear and bounds dense Ultra meadow buffers',()=>{
    const {terrain,nav,builder}=world('valley');
    const paths:PathBed[]=[[-143,118,1.5,8]];
    const sample=meadow(terrain,nav,paths), records:number[]=[];
    sample(-155,106,24,records);
    expect(records.length).toBeGreaterThan(0);
    for(let i=0;i<records.length;i+=9) expect(onPath(paths,records[i],records[i+2])).toBe(false);
    builder.veg.setRanges(ultra,false);
    const grass=builder.veg.cover.find(f=>f.meshes[0].userData.veg==='grass')!;
    for(const x of [-208,-143,-68,156]) {
      builder.veg.update(0,new THREE.Vector3(x,terrain.heightAt(x,118)+2,118),true);
      for(const m of grass.meshes) {
        expect(m.count).toBeGreaterThan(0);
        expect(m.count).toBeLessThan(m.instanceMatrix.count);
        expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
    }
  });
});
