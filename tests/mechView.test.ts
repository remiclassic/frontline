import * as T from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { DEFAULT_MECH, MECH_FRAMES, type MechFrame } from '../src/core/Mechs';
import { MechView } from '../src/render/MechView';
import { MechCockpit } from '../src/render/MechCockpit';

const point=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3());
function count(root:T.Group){
  let meshes=0,vertices=0;
  root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh))return;
    meshes++;
    vertices+=o.geometry.attributes.position.count;
    expect(o.geometry.boundingSphere!.radius).toBeGreaterThan(0);
  });
  return {meshes,vertices};
}

test('all four rigs stand on the floor, traverse independently and lighten at range',()=>{
  for(const frame of Object.keys(MECH_FRAMES) as MechFrame[]){
    const rig=new MechView({...DEFAULT_MECH,frame});
    const box=new T.Box3().setFromObject(rig.root,true);
    expect(box.min.y).toBeCloseTo(0,2);
    expect(box.max.y).toBeGreaterThan(MECH_FRAMES[frame].height);
    expect(box.max.y).toBeLessThan(6.42);
    const foot=rig.root.getObjectByName('Foot')!,rest=point(foot);
    const near=count(rig.root);
    expect(near.meshes).toBeLessThanOrEqual(15);
    rig.update(0,0,1.13,-.31,false,92);
    expect(rig.root.getObjectByName('Carriage')!.rotation.y).toBe(1.13);
    expect(point(foot).distanceTo(rest)).toBeLessThan(.001);
    expect(count(rig.root).vertices).toBeLessThan(near.vertices*.65);
    rig.update(0,0,0,0,false,48);
    expect(rig.root.getObjectByName('Mech foot contact')!.visible).toBe(false);
    rig.update(0,0,0,0,false,28);
    expect(count(rig.root)).toEqual(near);
    rig.dispose();
  }
});

test('hoist attachment points follow the carriage and split shoulders in world space',()=>{
  const rig=new MechView(DEFAULT_MECH);
  rig.root.rotation.y=Math.PI/2;
  rig.root.position.set(11,1,-5);
  const hook=()=>rig.shoulderAnchor(1,new T.Vector3());
  const built=hook();
  rig.assembly(0);
  const split=hook();
  expect(split.y-built.y).toBeCloseTo(1.35);
  expect(split.z-built.z).toBeCloseTo(-1.3);
  rig.assembly(1);
  expect(hook().distanceTo(built)).toBeLessThan(.0001);
  rig.dispose();
});

test('dropping frames extend their feet before impact and absorb the landing above planted soles',()=>{
  for(const frame of Object.keys(MECH_FRAMES) as MechFrame[]){
    const rig=new MechView({...DEFAULT_MECH,frame});
    const pose=(age:number)=>rig.update(0,0,0,0,false,12,age);
    const feet=rig.root.getObjectsByProperty('name','Foot'), rest=feet.map(point);
    const shadows=rig.root.getObjectByName('Mech foot contact')!;
    const hull=rig.root.getObjectByName('Carriage')!, height=point(hull).y;
    const jet=()=>rig.jetAnchor(1,new T.Vector3());
    const idle=jet();
    const planted=(age:number)=>{
      pose(age);
      expect(shadows.visible).toBe(true);
      feet.forEach((f,i)=>expect(point(f).distanceTo(rest[i])).toBeLessThan(.001));
    };
    rig.update(.1,8,0,0,false); // Seek backwards from a walk
    pose(-1);
    expect(feet.every(f=>point(f).y>.3)).toBe(true);
    expect(shadows.visible).toBe(false);
    pose(-.05);
    expect(shadows.visible).toBe(false);
    planted(0);
    planted(.14);
    expect(height-point(hull).y).toBeGreaterThan(.68);
    expect(idle.y-jet().y).toBeGreaterThan(.44);
    planted(.2);
    expect(hull.rotation.x).toBeLessThan(-.2);
    planted(.6);
    expect(point(hull).y).toBeGreaterThan(height);
    planted(.8);
    const settled=jet();
    pose(1);
    expect(jet().distanceTo(settled)).toBeLessThan(.001);
    rig.dispose();
  }
});

test('planted feet stay still during forward and reverse travel',()=>{
  const rig=new MechView(DEFAULT_MECH);
  const feet=rig.root.getObjectsByProperty('name','Foot');
  for(const speed of [4,-4]){
    let locked=0,lifted=0;
    for(let i=0;i<180;i++){
      const before=feet.map(point);
      rig.root.position.z-=speed/60;
      rig.update(1/60,speed,0,0,false);
      if(i<60)continue;
      if(feet.some((f,j)=>point(f).distanceTo(before[j])<.001))locked++;
      if(feet.some(f=>point(f).y>.24))lifted++;
    }
    expect(locked).toBeGreaterThan(105);
    expect(lifted).toBeGreaterThan(30);
  }
  rig.dispose();
});

test('shared castings survive until the last rig is retired',()=>{
  const a=new MechView(DEFAULT_MECH),b=new MechView({...DEFAULT_MECH,charm:'dice'});
  const geometry=(a.root.getObjectByName('Shin') as T.Mesh).geometry;
  const dispose=vi.fn();
  geometry.addEventListener('dispose',dispose);
  expect((b.root.getObjectByName('Shin') as T.Mesh).geometry).toBe(geometry);
  a.dispose();a.dispose();
  expect(dispose).not.toHaveBeenCalled();
  b.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
});

test('the pendant swings clear of the sight and live gauges stay inside the lens',()=>{
  for(const charm of ['fox','dice','owl','acorn','none'] as const){
    const cockpit=new MechCockpit({...DEFAULT_MECH,charm});
    const pendant=cockpit.root.getObjectByName('Pendant · '+charm)!;
    const speed=cockpit.root.getObjectByName('Speed needle')!;
    const hull=cockpit.root.getObjectByName('Hull needle')!;
    const start=pendant.rotation.z;
    for(const aspect of [16/9,4/3,21/9]){
      const cam=new T.PerspectiveCamera(60,aspect,.015,5);
      for(let i=0;i<90;i++){
        cockpit.update(1/60,9,i<45?1:-1,.18,i%17===0,aspect,cam.fov);
        const center=pendant.localToWorld(new T.Vector3(0,-.447,0)).project(cam);
        expect(center.x).toBeGreaterThan(.19);
        expect(center.x).toBeLessThan(.92);
        expect(center.y).toBeGreaterThan(.17);
        expect(center.y).toBeLessThan(.94);
      }
      expect(point(hull).project(cam).y).toBeGreaterThan(-.97);
    }
    expect(Math.abs(pendant.rotation.z-start)).toBeGreaterThan(.08);
    expect(speed.rotation.z).toBeLessThan(0);
    expect(hull.rotation.z).toBeGreaterThan(0);
    cockpit.dispose();
  }
});

test('reduced motion steadies the charm and dashboard without freezing either gauge',()=>{
  const cockpit=new MechCockpit(DEFAULT_MECH);
  const pendant=cockpit.root.getObjectByName('Pendant · fox')!;
  const rest=pendant.quaternion.clone();
  for(let i=0;i<45;i++)cockpit.update(.016,11,.8,.1,i%7===0,16/9,75,0);
  expect(pendant.quaternion.angleTo(rest)).toBeLessThan(.0001);
  expect(cockpit.root.getObjectByName('Speed needle')!.rotation.z).toBeLessThan(-2);
  expect(cockpit.root.getObjectByName('Hull needle')!.rotation.z).toBeGreaterThan(1);
  cockpit.dispose();
});
