import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';
import { wrapOffset } from '../src/render/viewmodel/Controls';
import { controlHub } from '../src/render/SeatLayout';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { PlayerController } from '../src/player/PlayerController';
import { startCelebration } from '../src/sim/FieldCelebration';
import { cleanup, match, world } from './harness';

const dt=1/60;

it.each([false,true])('frames a celebration without changing facing or saved third person (%s)',third=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9,.03,800);
  settings.data.thirdPerson=third;
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:()=>false,hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,30,30,0,79.9,80);
  try {
    m.spawn(p,'hq');
    p.pos.set(0,80,0);pc.yaw=0;
    pc.update(dt);
    expect(startCelebration(p,m.time,'wave')).toBe(true);
    pc.update(dt);
    expect(p.showBody).toBe(true);
    expect(cam.position.z).toBeLessThan(-1);
    const start=cam.position.clone();
    input.mouseDX=160;
    pc.update(dt);
    expect(start.distanceTo(cam.position)).toBeGreaterThan(.1);
    expect(p.yaw).toBe(0);
    input.mouseDX=0;input.moveY=1;
    pc.update(dt);
    expect(p.celebration).toBe('');
    expect(p.showBody).toBe(third);
    expect(settings.data.thirdPerson).toBe(third);
  } finally { m.col.remove(floor);cleanup(w,m); }
});

it('keeps the chosen perspective while moving, jumping and using shoulder aim',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9,.03,800);
  settings.data.shoulderAim=true;
  const hits=new Set<string>();
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(k:string)=>k==='KeyW',hit:(k:string)=>hits.has(k)};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,30,30,0,79.9,80);
  const step=(n=1)=>{for(let i=0;i<n;i++){pc.update(dt);hits.clear();}};
  try {
    m.spawn(p,'hq');
    p.pos.set(0,80,0);pc.yaw=0;
    step(20);
    expect(pc.thirdPerson&&p.showBody).toBe(true);
    const wide=cam.position.distanceTo(p.pos);
    hits.add('KeyV');step();
    expect(p.showBody||settings.data.thirdPerson).toBe(false);
    expect(cam.position.z).toBeCloseTo(p.pos.z);
    hits.add('Space');step(9);
    hits.add('KeyV');step(6);
    expect(p.airborne&&p.showBody&&settings.data.thirdPerson).toBe(true);
    expect(p.pos.z).toBeLessThan(-1);
    hits.add('BracketRight');step(30);
    expect(cam.position.x).toBeLessThan(p.pos.x);
    input.buttons[2]=true;step(20);
    expect(pc.ads).toBeGreaterThan(.8);
    expect(p.showBody).toBe(true);
    expect(cam.position.distanceTo(p.pos)).toBeLessThan(wide);
    input.buttons[0]=true;
    for(let i=0;i<18;i++){
      step();
      expect(p.showBody).toBe(true);
      const focus=pc.projectFocus(new Vector3());
      expect(Number.isFinite(focus.x+focus.y)).toBe(true);
    }
    hits.add('KeyV');step();
    expect(p.showBody).toBe(false);
  } finally { m.col.remove(floor);cleanup(w,m); }
});

it('pulls the camera in against walls and restores third person without changing stance',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78);
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:()=>false,hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,20,20,0,79.9,80);
  const wall=m.col.addBox(0,.71,5,.06,0,80,85);
  try {
    m.spawn(p,'hq');
    p.pos.set(0,80,0);pc.yaw=0;
    pc.update(dt);
    expect(pc.thirdPerson).toBe(true);
    expect(p.showBody).toBe(false);
    expect(cam.position.z).toBeCloseTo(0);
    pc.yaw=Math.PI;
    for(let i=0;i<20;i++)pc.update(dt);
    expect(p.showBody).toBe(true);
    expect(cam.position.z).toBeLessThan(-2);
    expect(p.crouch).toBe(false);
  } finally {m.col.remove(wall);m.col.remove(floor);cleanup(w,m);}
});

it('keeps the same point on the wall in focus across both shoulders and first person',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9);
  settings.data.reducedMotion=true;
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:()=>false,hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,20,20,0,79.9,80);
  const wall=m.col.addBox(0,-5,5,.1,0,80,85);
  try {
    m.spawn(p,'hq');
    p.pos.set(0,80,0);pc.yaw=pc.pitch=0;
    for(const shoulder of [1,-1,0]) {
      pc.thirdPerson=!!shoulder;
      pc.shoulder=shoulder || 1;
      pc.update(dt);
      cam.updateMatrixWorld();
      const mark=pc.projectFocus(new Vector3());
      expect(p.showBody).toBe(!!shoulder);
      expect(mark.x*shoulder).toBeLessThanOrEqual(0);
      expect(mark.unproject(cam).distanceTo(new Vector3(0,80+pc.eyeH,-4.9))).toBeLessThan(1e-5);
    }
  } finally {m.col.remove(wall);m.col.remove(floor);cleanup(w,m);}
});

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

it('wraps both paws around the rover wheel and hides driver controls in the passenger seat',()=>{
  const d=new Preview(),vm=d.model;
  d.select('beaver','medkit','enter');
  d.player.seat=0;
  d.vehicle.steer=1;
  d.seek(.72);
  const wheel=d.wheel;
  expect(wheel.parent).toBe(vm.root);
  expect(wheel.visible&&vm.root.visible).toBe(true);
  expect(wheel.rotation.z).toBeGreaterThan(.2);
  for(const lock of [1,0,-1]){
    d.vehicle.steer=lock;
    d.tick(dt);
    expect(wheel.rotation.z).toBeCloseTo(lock*.33);
    for(const arm of vm.arms){
      expect(arm.group.visible).toBe(true);
      const point=new Vector3(controlHub.radius*arm.side,0,0).applyMatrix4(wheel.matrixWorld);
      const grip=new Vector3(-wrapOffset,0,0).applyMatrix4(arm.hand.matrixWorld);
      expect(point.distanceTo(grip)).toBeLessThan(.0001);
    }
  }
  d.player.seat=1;
  for(let i=0;i<40;i++)d.tick(dt);
  expect(wheel.visible).toBe(false);
  expect(vm.root.visible).toBe(false);
  expect(vm.mount.visible).toBe(false);
  d.clip='idle';d.tick(dt);
  expect(wheel.visible).toBe(false);
  expect(vm.root.visible).toBe(true);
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
    pc.thirdPerson=false;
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

it('orbits past the front in third person and returns by the shorter arc',()=>{
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false}),p=m.player;
  const settings=new Settings(),cam=new PerspectiveCamera(78,16/9,.03,800);
  settings.data.thirdPerson=true;
  let held=true;
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(key:string)=>held&&key==='AltLeft',hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const floor=m.col.addBox(0,0,30,30,0,79.9,80);
  try {
    m.spawn(p,'hq');
    p.pos.set(0,80,0);pc.yaw=0;
    pc.update(dt);
    input.mouseDX=Math.PI/(.0021*settings.data.sens);
    pc.update(dt);
    expect(cam.position.z).toBeLessThan(-1);
    input.mouseDX/=2;
    pc.update(dt);
    expect(pc.freeYaw).toBeCloseTo(Math.PI/2);
    expect(p.yaw).toBe(0);
    held=false;input.mouseDX=0;
    for(let i=0;i<40;i++)pc.update(dt);
    expect(pc.freeYaw).toBe(0);
    expect(cam.position.z).toBeGreaterThan(1);
  } finally { m.col.remove(floor);cleanup(w,m); }
});
