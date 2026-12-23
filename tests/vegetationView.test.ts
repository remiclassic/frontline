import {VegetationView} from '../src/render/VegetationView';
import {it,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {VegLod} from '../src/render/VegLod';
import {CoverField} from '../src/render/CoverField';

it('retains LOD, colors and shadow casters through turns and rollback',()=>{
  const veg=new VegLod(true), camera=new THREE.PerspectiveCamera(70,1);
  const geometry=new THREE.BoxGeometry(), material=new THREE.MeshBasicMaterial();
  const matrices=new Float32Array(48);
  [22,160,-160].forEach((z,i)=>new THREE.Matrix4().makeTranslation(0,0,z).toArray(matrices,i*16));
  const meshes=veg.add({geos:[geometry,geometry,geometry],shadow:[true,true,false],grass:false},
    matrices,new Float32Array([1,0,0,0,1,0,0,0,1]),material,true);
  const cover=new CoverField('grass',[geometry],material,
    [0,0,20,1,1,0,1,0,0,0,0,-20,1,1,0,0,0,1],200);
  veg.cover.push(cover);
  const update=()=>veg.update(.01,camera.position,false,camera);
  update();
  expect(meshes.map(m=>m.count)).toEqual([1,0,1]);
  expect(meshes[2].instanceColor!.getZ(0)).toBe(1);
  expect(cover.meshes[0].count).toBe(1);
  const caster=veg.groups[0].meshes[0], scene=new THREE.Scene();
  caster.onBeforeRender(null,scene,camera);
  expect(caster.count).toBe(0);
  caster.onAfterRender();
  caster.onBeforeRender(null,scene,new THREE.OrthographicCamera());
  expect(caster.count).toBe(1);
  caster.onAfterRender();
  camera.rotation.y=Math.PI;
  update();
  expect(meshes[2].instanceColor!.getY(0)).toBe(1);
  expect(cover.meshes[0].instanceColor!.getX(0)).toBe(1);
  expect([...veg.groups[0].membership]).toEqual([0,2,2]);
  veg.viewCulling=false;
  update();
  expect(meshes[2].count).toBe(2);
  expect(cover.meshes[0].count).toBe(2);
});

it('pads the side planes for motion, wind and a wider peripheral view',()=>{
  const view=new VegetationView(), camera=new THREE.PerspectiveCamera(20,1);
  view.changed(camera,70);
  expect(view.outside(0,0,12,1)).toBe(false);
  expect(view.outside(0,0,22,1)).toBe(true);
  expect(view.outside(62,0,-100,1)).toBe(false);
  camera.rotation.y=.08;
  expect(view.changed(camera,70)).toBe(false);
  expect(view.changed()).toBe(true);
  expect(view.outside(0,0,22,1)).toBe(false);
});

it('stages incoming meadow cells without changing slots on walks, reversals or teleports',()=>{
  const geo=new THREE.BoxGeometry(), material=new THREE.MeshBasicMaterial();
  let calls=0;
  const make=()=>new CoverField('grass',[geo,geo],material,[],500,(x,z,size,out)=>{
    calls++;
    for(let i=0;i<size;i+=3)out.push(x+i,0,z+i,1,1,i,.3,.5,.7);
  });
  const reference=make(), staged=make();
  const ranges={near:40,mid:120,grassNear:25,grassKeep:.5};
  const origin=new THREE.Vector3();
  let prepared=0;
  for(const x of [0,4.1,8.2,12.3,8.2,4.1,0,300,-300,0]){
    const eye=new THREE.Vector3(x,0,0);
    for(let i=0;i<8;i++){
      const before=calls;
      staged.prepare(eye,origin);
      expect(calls-before).toBeLessThanOrEqual(1);
      prepared+=calls-before;
    }
    origin.copy(eye);
    reference.update(eye,ranges,true);
    staged.update(eye,ranges,true,undefined,true);
    for(const [index,m] of staged.meshes.entries()){
      const r=reference.meshes[index];
      expect(m.count).toBe(r.count);
      expect(m.instanceMatrix.array.slice(0,m.count*16)).toEqual(r.instanceMatrix.array.slice(0,r.count*16));
      expect(m.instanceColor!.array.slice(0,m.count*3)).toEqual(r.instanceColor!.array.slice(0,r.count*3));
    }
  }
  expect(prepared).toBeGreaterThan(0);
});
