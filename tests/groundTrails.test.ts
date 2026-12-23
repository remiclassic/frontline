import { expect, it } from 'vitest';
import { Color, InstancedMesh, Matrix4, Scene, Vector3 } from 'three/webgpu';
import { GroundTrails } from '../src/render/GroundTrails';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { GREEN_VALLEY } from '../src/world/maps';
import { Terrain } from '../src/world/Terrain';

function sceneAt(height:number, scale=1) {
  const scene=new Scene(), terrain=new Terrain(), col=new ColliderWorld();
  terrain.heights.fill(height);
  const fx=new GroundTrails(scene,()=>scale);
  const mesh=(name:string)=>scene.getObjectByName(name) as InstancedMesh;
  const stamp=(index:number)=>{
    const matrix=new Matrix4();
    mesh('Fading bootprints').getMatrixAt(index,matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  };
  return {fx,terrain,col,mesh,stamp};
}

function traveller(height:number) {
  const s=new Soldier(1,'Hawthorn',0,'leader');
  s.state='alive';
  s.pos.set(16,height,1);
  Object.assign(s.gait,{speed:6,vz:-6,forward:1,stance:.4,stride:2,contact:0});
  return s;
}

it('places alternating footprints on grounded contacts and fades them independently of the particle setting',()=>{
  setActiveMap({...GREEN_VALLEY,roads:[],fields:[]});
  const {fx,terrain,col,mesh,stamp}=sceneAt(2,0);
  const actor=traveller(2), prints=mesh('Fading bootprints');
  actor.airborne=true;
  fx.track(actor,terrain,col);
  fx.update(.01);
  expect(prints.count).toBe(0);

  actor.airborne=false;
  fx.track(actor,terrain,col);
  actor.gait.contact=1;
  actor.pos.z-=1;
  fx.track(actor,terrain,col);
  fx.update(.01);
  expect(prints.count).toBe(2);
  expect(stamp(0).x).toBeLessThan(actor.pos.x);
  expect(stamp(1).x).toBeGreaterThan(actor.pos.x);
  expect(stamp(0).y).toBeCloseTo(2.012,4);
  expect(mesh('Terrain dust clouds').count).toBe(0);

  const alpha=prints.geometry.attributes.trailOpacity;
  const opaque=alpha.getX(0), original=stamp(0);
  fx.update(5);
  expect(alpha.getX(0)).toBeLessThan(opaque);
  expect(alpha.getX(0)).toBeGreaterThan(0);
  expect(stamp(0)).toEqual(original);
  fx.update(14);
  expect(prints.count).toBe(0);
});

it('uses splash rings in shallow water and distinct dry powders under fast sport wheels',()=>{
  setActiveMap({...GREEN_VALLEY,roads:[],fields:[]});
  const water=sceneAt(-.22);
  water.fx.track(traveller(-.22),water.terrain,water.col);
  water.fx.update(.01);
  expect(water.mesh('Fading bootprints').count).toBe(0);
  expect(water.mesh('Step splashes').count).toBe(1);
  expect(water.mesh('Terrain flakes and droplets').count).toBeGreaterThan(1);

  const land=sceneAt(2), ride=new Vehicle(1,{type:'atv',x:16,z:1,yaw:0,team:0});
  ride.pos.y=2;
  ride.speed=17;
  const powder=land.mesh('Terrain dust clouds'), color=new Color();
  land.fx.vehicle(ride,land.terrain,land.col);
  land.fx.update(.01);
  expect(powder.count).toBeGreaterThan(0);
  powder.getColorAt(0,color);
  const grass=color.clone();

  land.fx.clear();
  setActiveMap({...GREEN_VALLEY,roads:[],fields:[],weather:{...GREEN_VALLEY.weather,precip:'snow'}});
  land.fx.vehicle(ride,land.terrain,land.col);
  land.fx.update(.01);
  expect(powder.count).toBeGreaterThan(0);
  powder.getColorAt(0,color);
  expect(color.b).toBeGreaterThan(grass.b*1.5);
  land.fx.clear();
  expect(powder.count).toBe(0);
});

it('warms transparent dry footfalls and leaves live tracks alone',()=>{
  setActiveMap({...GREEN_VALLEY,roads:[],fields:[]});
  const {fx,terrain,col,mesh}=sceneAt(2);
  const layers=['Fading bootprints','Terrain dust clouds','Terrain flakes and droplets'].map(mesh);
  const restore=fx.prepareFootfall();
  for(const m of layers){
    expect(m.visible).toBe(true);
    expect(m.count).toBe(1);
    expect(m.geometry.getAttribute('trailOpacity').getX(0)).toBe(0);
  }
  expect(mesh('Step splashes').visible).toBe(false);
  restore();
  for(const m of layers){
    expect(m.visible).toBe(false);
    expect(m.count).toBe(0);
  }
  fx.track(traveller(2),terrain,col);
  fx.update(.01);
  fx.prepareFootfall()();
  expect(layers[0].visible).toBe(true);
  expect(layers[0].count).toBe(1);
  expect(layers[0].geometry.getAttribute('trailOpacity').getX(0)).toBeGreaterThan(0);
});
