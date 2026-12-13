import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';
import { Controls } from '../src/render/viewmodel/Controls';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, world } from './harness';

const dt=1/60;

it('uses resolved acceleration without moving the world lens or losing either grip',()=>{
  const demo=new Preview(),vm=demo.model,p=demo.player;
  demo.select('fox','medkit','idle');
  const sample=(delta:number)=>{
    demo.seek(0);
    p.gait.active=true;
    p.gait.accelSide=delta;
    for(let i=0;i<12;i++)demo.tick(dt);
    expect(demo.camera.position.lengthSq()).toBe(0);
    for(const arm of vm.arms){
      const wrist=arm.pose.wrist.clone().applyMatrix4(arm.hand.matrixWorld);
      expect(wrist.distanceTo(arm.forearm.position)).toBeLessThan(1e-6);
    }
    return vm.mount.position.x;
  };
  expect(sample(24)).toBeLessThan(sample(-24)-.02);
  Object.assign(demo.options.data,{motionIntensity:0});
  expect(sample(24)).toEqual(sample(-24));
  vm.dispose();
});

it('maintains rung contact, then releases to the original item without switching to swimming',()=>{
  const d=new Preview(),vm=d.model;
  d.select('otter','repair','climb');
  d.seek(.084);
  const left=vm.arms[0];
  const height=left.hand.position.y+d.player.pos.y;
  d.tick(.036);
  expect(left.hand.position.y+d.player.pos.y).toBeCloseTo(height,5);
  d.clip='idle';d.tick(dt);
  expect(vm.motion.action).toBe('climb');
  for(let i=0;i<30;i++)d.tick(dt);
  expect(vm.motion.reach).toBe(0);
  expect(vm.models.repair.mesh.visible).toBe(true);
  expect(left.group.visible).toBe(false);
  vm.dispose();
});

it('moves both paws with the steering control and keeps the passenger rail fixed',()=>{
  const d=new Preview(),vm=d.model;
  d.select('beaver','medkit','enter');
  d.player.seat=0;
  d.vehicle.steer=1;
  d.seek(.72);
  const rail=vm.root.children.find(o=>o instanceof Controls)!;
  expect(rail.rotation.z).toBeGreaterThan(.2);
  for(const arm of vm.arms){
    const point=new Vector3(.194*arm.side,.036,0).applyMatrix4(rail.matrixWorld);
    expect(point.distanceTo(arm.hand.position)).toBeLessThan(1e-6);
  }
  d.player.seat=1;
  for(let i=0;i<40;i++)d.tick(dt);
  expect(rail.rotation.z).toBeCloseTo(0,4);
  expect(vm.mount.visible).toBe(false);
  d.clip='idle';d.tick(dt);
  expect(rail.visible).toBe(false);
  expect(vm.mount.visible).toBe(true);
  vm.dispose();
});

it('disables cosmetic movement independently of input, landing and shoulder state',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78);
  const input={
    active:true,buttons:[],btnPressed:[],mouseDX:61,mouseDY:-20,
    moveX:0,moveY:0,keys:new Set(['KeyW']),down:(k:string)=>k==='KeyW',hit:()=>false,
  };
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  try{
    m.spawn(p,'hq');
    settings.data.motionIntensity=0;
    pc.shake=1;pc.landDip=.13;pc.yaw=0;
    pc.update(dt);
    expect(pc.yaw).not.toBe(0);
    expect(cam.rotation.y).toBeCloseTo(pc.yaw,7);
    expect(cam.rotation.x).toBeCloseTo(pc.pitch,7);
    expect(cam.rotation.z).toBeCloseTo(0,7);
    expect(cam.position.y-p.pos.y).toBeCloseTo(pc.eyeH,5);
    pc.thirdPerson=true;pc.shoulder=-1;
    pc.update(dt);
    expect(cam.rotation.y).toBeCloseTo(pc.yaw,7);
    expect(cam.position.distanceTo(p.pos)).toBeGreaterThan(2);
  }finally{cleanup(w,m);}
});
