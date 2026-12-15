import { describe, it, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { treeModel, speciesAt, landmarkTrees, type Species } from '../src/world/Forest';
import { floorModel, flowerMeadow, meadow, onPath, type PathBed } from '../src/world/ForestFloor';
import { setActiveMap } from '../src/world/Layout';
import { CoverField } from '../src/render/CoverField';
import { VegLod } from '../src/render/VegLod';
import { Wildlife } from '../src/render/Wildlife';
import { MAPS } from '../src/world/maps';
import { world } from './harness';

const species:Species[]=['pine','cedar','snowpine','fir','broad','maple','oak','birch','cypress','olive','jungle','palm','cactus','dead','wisteria','elderFig'];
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
  it('leaves room between old crowns and excludes structures and winter sites',()=>{
    const choose=landmarkTrees(MAPS.hollowlands,(x,z)=>Math.hypot(x,z)<45);
    const snow=landmarkTrees(MAPS.frost,()=>false);
    const sites:{x:number;z:number;r:number}[]=[];
    const types=new Set<string>();
    for(let x=-130;x<130;x+=6.5)for(let z=-130;z<130;z+=6.5){
      const type=choose('broad',x,z,6);
      expect(snow('jungle',x,z,6)).toBeUndefined();
      if(!type)continue;
      expect(Math.hypot(x,z)).toBeGreaterThanOrEqual(45);
      const r=type==='elderFig'?29:12;
      for(const p of sites)expect(Math.hypot(x-p.x,z-p.z)).toBeGreaterThanOrEqual(r+p.r);
      sites.push({x,z,r});
      types.add(type);
    }
    expect(types).toEqual(new Set(['elderFig','wisteria']));
  });
  it('batches the flowering trees and emits nearby petals within the existing pool',()=>{
    const {terrain,builder}=world('valley');
    const flowering=builder.veg.groups.filter(g=>g.meshes[0].userData.veg==='wisteria');
    expect(flowering).toHaveLength(1);
    const {mats,n}=flowering[0];
    expect(n).toBeGreaterThan(1);
    const eye=new THREE.PerspectiveCamera(), scene=new THREE.Scene();
    eye.position.fromArray(mats,12);
    const life=new Wildlife(scene,new THREE.Group(),terrain,[],builder.veg);
    const petals=life['flutter'];
    life.update(.05,eye,true,1,false);
    expect(petals.count).toBeGreaterThan(0);
    expect(petals.count).toBeLessThanOrEqual(petals.instanceMatrix.count);
    life.update(.05,eye,true,1,false,12,true);
    expect(petals.count).toBe(0);
    life.update(.05,eye,false,1,false);
    expect(petals.count).toBe(0);
    life.dispose();
  });
  it('sheds windblown leaves at nearby hardwoods with no separate particle pool',()=>{
    const {terrain,builder}=world('valley');
    const woods=new VegLod();
    woods.groups=builder.veg.groups.filter(g=>g.meshes[0].userData.veg==='broad');
    const group=woods.groups.find(g=>g.keep.some(k=>k<.36))!;
    const eye=new THREE.PerspectiveCamera();
    eye.position.fromArray(group.mats,16*group.keep.findIndex(k=>k<.36)+12);
    const life=new Wildlife(new THREE.Scene(),new THREE.Group(),terrain,[],woods);
    const leaves=life['flutter'];
    life.update(.05,eye,true,1,false);
    expect(leaves.count).toBeGreaterThan(0);
    expect(leaves.count).toBeLessThanOrEqual(32);
    const first=leaves.instanceMatrix.array.slice(12,15);
    life.update(.5,eye,true,1,false);
    expect(leaves.instanceMatrix.array.slice(12,15)).not.toEqual(first);
    life.update(.05,eye,true,1,false,12,true);
    expect(leaves.count).toBe(0);
    eye.position.y+=80;
    life.update(.05,eye,true,1,false);
    expect(leaves.count).toBe(0);
    life.dispose();
  });
});

describe('ground cover stream',()=>{
  it('grows taller jungle fronds and paints the mushroom gills for evening light',()=>{
    setActiveMap(MAPS.valley);
    const fern=floorModel('fern',false,false);
    try {
      setActiveMap(MAPS.jungle);
      const giant=floorModel('fern',false,false);
      const caps=floorModel('mushroom',false,false);
      expect(giant.boundingBox!.max.y).toBeGreaterThan(1.6*fern.boundingBox!.max.y);
      expect(giant.attributes.position.count/3).toBeLessThanOrEqual(160);
      expect(caps.attributes.color.array.some((v,i)=>i%3===2 && v>2)).toBe(true);
      for(const g of [giant,caps]) {
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
        g.dispose();
      }
    } finally {
      setActiveMap(MAPS.valley);
      fern.dispose();
    }
  });
  it('repeats flowering patches on open land, leaving paths and winter clear',()=>{
    const {terrain,nav}=world('valley');
    const paths:PathBed[]=[[-143,118,1.5,8]];
    const sample=()=>{
      const records:number[]=[];
      flowerMeadow(terrain,nav,paths)(-168,96,48,records);
      return records;
    };
    const records=sample();
    expect(records.length).toBeGreaterThan(0);
    expect(records.every(Number.isFinite)).toBe(true);
    expect(sample()).toEqual(records);
    for(let i=0;i<records.length;i+=9){
      const x=records[i], z=records[i+2];
      expect(onPath(paths,x,z)||nav.isBlocked(x,z)).toBe(false);
      expect(records[i+1]).toBeCloseTo(terrain.heightAt(x,z)-.023);
    }
    try {
      setActiveMap({...MAPS.valley,season:'Winter'});
      expect(sample()).toEqual([]);
    } finally { setActiveMap(MAPS.valley); }
  });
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
    const flowers=builder.veg.cover.find(f=>f.meshes[0].userData.veg==='flower')!;
    expect(grass.meshes.map(m=>m.instanceMatrix.count)).toEqual([8192,8192]);
    expect(flowers.meshes.map(m=>m.instanceMatrix.count)).toEqual([2048,2048]);
    for(const x of [-208,-143,-68,156]) {
      builder.veg.update(0,new THREE.Vector3(x,terrain.heightAt(x,118)+2,118),true);
      for(const m of [...grass.meshes,...flowers.meshes]) {
        expect(m.count).toBeGreaterThan(0);
        expect(m.count).toBeLessThan(m.instanceMatrix.count);
        expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
    }
  });
});
