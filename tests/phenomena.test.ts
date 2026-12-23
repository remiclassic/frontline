import { afterEach, expect, it, vi } from 'vitest';
import { Mesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { AncientHorizon } from '../src/render/AncientHorizon';
import { FloatingIsles } from '../src/render/FloatingIsles';
import { bakeField, lightField } from '../src/render/LightField';
import { LOOK } from '../src/render/Look';
import { Phenomena } from '../src/render/Phenomena';
import { SkyRays } from '../src/render/SkyRays';
import type { Terrain } from '../src/world/Terrain';
import { MAPS } from '../src/world/maps';

const night=LOOK.night.value, fog=LOOK.fogHeight.value;
afterEach(()=>{
  LOOK.night.value=night;
  LOOK.fogHeight.value=fog;
});

function setup(){
  const scene=new Scene(),camera=new PerspectiveCamera();
  const isles=new FloatingIsles(), events=new Phenomena(), skyline=new AncientHorizon();
  const heightAt=vi.fn(()=>1);
  const reset=(map=MAPS.valley)=>{
    isles.setMap(scene,map);
    skyline.setMap(scene,map,isles);
    events.setMap(scene,map,{heightAt} as unknown as Terrain,isles);
  };
  const tick=(dt=1/60,enabled=true,wildlife=true,inside=false)=>
    events.update(dt,camera,enabled,wildlife,inside,isles);
  const visible=()=>scene.children.filter(m=>m.visible&&
    ['Spirit procession','Rising stone','Starfall and island lightning'].includes(m.name));
  reset();
  return {scene,camera,isles,events,skyline,reset,tick,visible,heightAt};
}

it('reuses one optional effect draw and never adds a light or a shadow caster',()=>{
  const {scene,events,tick,visible,heightAt}=setup();
  expect(events.request('bad')).toBe(false);
  expect(events.request('bloom',NaN)).toBe(false);
  for(const kind of ['bloom','spirits','storm','starfall','fracture','migration']){
    expect(events.request(kind,.42)).toBe(true);
    tick();
    expect(events.kind).toBe(kind);
    expect(visible().length).toBe(kind==='migration'?0:1);
    const draws=heightAt.mock.calls.length;
    tick(.08);
    expect(heightAt).toHaveBeenCalledTimes(draws);
    expect(LOOK.crossing.value).toBe(kind==='migration'?1:0);
    expect(LOOK.bloomWave.value.w).toBe(kind==='bloom'?1:0);
    expect(events.light).toBeLessThan(.2);
    for(const obj of visible()){
      expect(obj.castShadow).toBe(false);
      const g=(obj as Mesh).geometry;
      expect((g.index?.count??g.attributes.position.count)/3).toBeLessThan(4000);
      for(const a of Object.values(g.attributes))expect(a.array.every(Number.isFinite)).toBe(true);
    }
  }
  expect(scene.children.every(m=>m instanceof Mesh)).toBe(true);
  tick(30);
  expect(visible()).toEqual([]);
  expect(LOOK.crossing.value).toBe(0);
});

it('freezes a wave on pause, clears on reduced detail, and respects shelter and wildlife',()=>{
  const {events,tick,visible}=setup();
  for(let i=0;i<100;i++)tick(1,true,true,true);
  expect(events.kind).toBeNull();
  events.request('bloom',.38);
  tick();
  const ring=LOOK.bloomWave.value.clone(), breeze=LOOK.breeze.value;
  tick(0);
  expect(LOOK.bloomWave.value).toEqual(ring);
  expect(LOOK.breeze.value).toBe(breeze);
  tick(1,false);
  expect(LOOK.bloomWave.value.w).toBe(0);
  expect(visible()).toEqual([]);
  events.request('migration',.5);
  tick(1,true,false);
  expect(LOOK.crossing.value).toBe(0);
  expect(events.kind).toBeNull();
});

it('cycles only eligible events without repeating and resets cleanly between regions',()=>{
  const {scene,isles,events,reset,tick,skyline,visible}=setup();
  const old=skyline.mesh.geometry, dispose=vi.spyOn(old,'dispose');
  const n=scene.children.length;
  const cycle=()=>{
    const seen:string[]=[];
    for(let i=0;i<460;i++){
      const before=events.kind;
      tick(1);
      if(!before&&events.kind)seen.push(events.kind);
    }
    return seen;
  };
  LOOK.night.value=1;
  LOOK.fogHeight.value=1;
  const first=cycle();
  expect(new Set(first.slice(0,6)).size).toBe(6);
  expect(first.every((kind,i)=>kind!==first[i-1])).toBe(true);
  events.request('storm',.28);
  tick();
  reset(MAPS.frost);
  expect(dispose).toHaveBeenCalledOnce();
  expect(visible()).toEqual([]);
  expect(events.light).toBe(0);
  expect(scene.children).toHaveLength(n);
  skyline.update(isles.offset,false);
  expect(skyline.mesh.geometry.drawRange.count).toBeLessThan(skyline.mesh.geometry.attributes.position.count);
  reset();
  expect(cycle()).toEqual(first);
  LOOK.night.value=0;
  reset();
  expect(cycle()).not.toContain('starfall');
});

it('keeps the flyby moving forward through fade-out without disturbing the orbit',()=>{
  const {camera,tick,events}=setup();
  const rays=new SkyRays(MAPS.valley);
  events.request('migration',.5);
  tick(0);
  rays.update(0,camera.position,true);
  expect(rays.flyby.position.z).toBeCloseTo(-147);
  expect(rays.flyby.position.y).toBeCloseTo(84);
  expect(LOOK.rayShadow.value.z).toBeCloseTo(1);
  const orbit=rays.mesh.position.clone();
  let x=rays.flyby.position.x;
  for(let i=0;i<134;i++){
    tick(.1);
    rays.update(.1,camera.position,true);
    expect(rays.flyby.visible).toBe(true);
    expect(rays.flyby.position.x).toBeGreaterThan(x);
    expect(rays.mesh.position.distanceTo(orbit)).toBeLessThan(3);
    orbit.copy(rays.mesh.position);
    x=rays.flyby.position.x;
  }
  tick(.2);
  rays.update(.2,camera.position,true);
  expect(rays.flyby.visible).toBe(false);
  expect(rays.mesh.position.distanceTo(orbit)).toBeLessThan(6);
  expect(rays.mesh.scale.x).toBe(29);
  rays.dispose();
});

it('bakes the botanical pools in the existing texture and keeps overlapping lamps warm',()=>{
  const pixels=lightField.image.data!, k=4*(512+512*1024);
  bakeField(400,[],[],()=>0,[0,0,2]);
  expect(pixels[k+1]).toBeGreaterThan(0);
  expect(pixels[k+3]).toBe(0);
  bakeField(400,[],[{x:0,y:1,z:0,fire:true}],()=>0,[0,0,2]);
  expect(pixels[k+3]).toBe(255);
  bakeField(400,[],[],()=>0);
  expect(pixels[k+1]).toBe(0);
});
