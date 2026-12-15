import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { DAY, daylight, shower, startHour } from '../src/render/Daylight';
import { bakeField, findLamps, lightField } from '../src/render/LightField';
import { adjustDetail, SceneryBatch } from '../src/render/SceneryBatch';
import { GeoAcc } from '../src/world/Geo';
import { MAPS } from '../src/world/maps';
import { setActiveMap } from '../src/world/Layout';
import { ColliderWorld, MAT_WOOD } from '../src/world/Colliders';
import { Wildlife } from '../src/render/Wildlife';
import { Terrain } from '../src/world/Terrain';
import { VISTAS } from '../src/dev/LandscapeStudio';

test('a full sun and moon cycle stays continuous through midnight and twilight',()=>{
  expect(daylight(24)).toEqual(daylight(0));
  expect(daylight(-1)).toEqual(daylight(23));
  for(const {hour,sunI,night} of DAY){
    expect(daylight(hour).sunI).toBeCloseTo(sunI);
    expect(daylight(hour).night).toBeCloseTo(night);
  }
  for(let minute=0; minute<1440; minute++){
    const t=daylight(minute/60);
    expect(Math.hypot(...t.dir)).toBeGreaterThan(.35);
    expect(Math.abs(daylight((minute+1)/60).night-t.night)).toBeLessThan(.015);
  }
  expect(daylight(startHour.night).sunI).toBeLessThan(daylight(startHour.afternoon).sunI);
});

test('showers vary, with lightning restricted to liquid rain',()=>{
  const bands=Array.from({length:300},(_,i)=>shower(i,true));
  expect(bands.some(b=>b.strength<.25)).toBe(true);
  expect(bands.some(b=>b.strength>.94)).toBe(true);
  expect(bands.some(b=>b.flash>.5)).toBe(true);
  expect(bands.every((_,i)=>shower(i,false).flash===0)).toBe(true);
});

test('distance ranges preserve complete fixtures and keep light inserts at the coarsest level',()=>{
  const a=new SceneryBatch();
  const b=new GeoAcc();
  for(const acc of [a,b]){
    for(let i=0;i<12;i++){
      acc.box(i,0,0,.1,.1,.1,0x909090);
      acc.box(i,0,0,.5,.8,.7,0xb38764);
      acc.box(i,0,0,.3,7,.2,0x556633);
    }
    acc.box(4,5,0,.2,.2,.2,new THREE.Color(2.8,1.5,.4));
  }
  const g=a.build(), eye=new THREE.Vector3();
  expect(g.getAttribute('position').count).toBe(b.vertexCount);
  for(const [x,count] of [[0,37],[180,25],[350,13]]){
    adjustDetail(g,eye.set(x,0,0),100);
    expect(g.drawRange.count).toBe(count*36);
  }
  const group=new THREE.Group().add(new THREE.Mesh(g));
  expect(findLamps(group)).toEqual([{x:4,y:5,z:0}]);
});

test('contact shade and warm light are localized and cleared on map change',()=>{
  setActiveMap(MAPS.valley);
  const col=new ColliderWorld();
  col.addBox(0,0,1,2,0,0,3,MAT_WOOD);
  bakeField(400,col.all,[{x:0,y:2,z:0,fire:true}],()=>0);
  const pixels=lightField.image.data!;
  const k=(512*1024+512)*4;
  expect(pixels[k]).toBeGreaterThan(150);
  expect(pixels[k+1]).toBeGreaterThan(150);
  expect(pixels[k+3]).toBe(255);
  expect(pixels[0]).toBe(0);
  bakeField(400,[],[],()=>0);
  expect(pixels[k]+pixels[k+1]).toBe(0);
});

test('ambient actors advance on their own clock, respect the wildlife switch, and release with the map',()=>{
  setActiveMap(MAPS.valley);
  const terrain=new Terrain();
  terrain.generate();
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(),wheel=new THREE.Group();
  camera.position.set(-265,9,3);
  wheel.userData.spinSpeed=1;
  const life=new Wildlife(scene,new THREE.Group().add(wheel),terrain,[]);
  life.update(.05,camera,true,1);
  const carrier=scene.getObjectByName('Camp · portage')!;
  const z=carrier.position.z;
  const instances=scene.children[0].children.filter((x):x is THREE.InstancedMesh=>x instanceof THREE.InstancedMesh);
  expect(instances.some(m=>m.count>0)).toBe(true);
  life.update(.05,camera,true,1,false);
  expect(instances.every(m=>m.count===0)).toBe(true);
  expect(carrier.position.z).not.toBe(z);
  expect(wheel.rotation.z).toBeCloseTo(.1);
  expect(life.skyRayPosition).toBeUndefined();
  life.update(.05,camera,true,1,false,12,false,true);
  expect(life.skyRayPosition).toBeDefined();
  expect(instances.every(m=>m.count===0)).toBe(true);
  life.update(.05,camera,true,1,false,12,true,true);
  expect(life.skyRayPosition).toBeUndefined();
  life.dispose();
  expect(scene.children).toHaveLength(0);
});

test('review cameras belong to real maps and can be restored from numeric URLs',()=>{
  for(const [id,pose] of Object.values(VISTAS)){
    expect(MAPS[id]).toBeDefined();
    expect(pose.join(',').split(',').map(Number)).toEqual(pose);
  }
});

test('the dial tracks the visible hour and a suspended lamp swings without detaching',()=>{
  setActiveMap(MAPS.valley);
  const terrain=new Terrain();
  terrain.generate();
  const camera=new THREE.PerspectiveCamera(), scene=new THREE.Scene(), hand=new THREE.Group();
  hand.userData.clockPeriod=12;
  const lamp={x:3,y:2,z:3,yaw:0,drop:.62};
  const life=new Wildlife(scene,new THREE.Group().add(hand),terrain,[lamp]);
  const poses=new Set<number>();
  for(let frame=0;frame<24;frame++){
    life.update(.08,camera,true,1,false,16.5);
    const chain=scene.children[0].children.find(m=>m instanceof THREE.InstancedMesh&&m.geometry.getAttribute('position').count===36) as THREE.InstancedMesh;
    const local=new THREE.Matrix4();
    chain.getMatrixAt(0,local);
    const tip=new THREE.Vector3(0,.5,0).applyMatrix4(local);
    poses.add(local.elements[12]);
    expect(tip.distanceTo(new THREE.Vector3(3,2.62,3))).toBeLessThan(.0001);
    expect(hand.rotation.z).toBeCloseTo(2.75*Math.PI);
  }
  expect(poses.size).toBeGreaterThan(1);
  life.dispose();
});
