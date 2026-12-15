import { expect, it, onTestFinished } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { ViewModel } from '../src/render/ViewModel';
import { lensRadius } from '../src/player/CameraSweep';
import { cleanup, match, world } from './harness';

function stage(hz:number,third=false,reduced=false) {
  const field=world('valley'),m=match(field,{teamSize:4,vehicles:false}),s=m.player;
  const dt=1/hz;
  const keys=new Set(['ShiftLeft','KeyW']),hits=new Set<string>();
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    hit:(k:string)=>hits.has(k),down:(k:string)=>keys.has(k)};
  const settings=new Settings();
  settings.data.thirdPerson=third;
  settings.data.reducedMotion=reduced;
  const cam=new PerspectiveCamera(settings.data.fov,16/9,.03,800);
  const pc=new PlayerController(m,input as unknown as Input,settings,cam);
  const vm=new ViewModel(cam,0,null,settings);
  vm.bind(m);
  function box(...args:Parameters<typeof m.col.addBox>){
    const b=m.col.addBox(...args);
    onTestFinished(()=>m.col.remove(b));
  }
  onTestFinished(()=>{vm.dispose();cleanup(field,m);});
  m.spawn(s,'hq');s.pos.set(0,80,0);
  pc.yaw=pc.pitch=pc.switchT=0;
  box(0,0,40,40,0,79.9,80);
  const prev=vm.arms.map(()=>new Vector3());
  const last=new Vector3();
  const stats={wrist:0,fov:0,roll:0,rollStep:0,side:0,back:0};
  const seen=new Set<string>();
  function step(n=1,jump=false){
    if(jump){keys.add('Space');hits.add('Space');}
    for(let i=0;i<n;i++){
      const fov=cam.fov,roll=cam.rotation.z;
      m.time+=dt;pc.update(dt);hits.clear();
      vm.update(dt,pc,m);
      if(m.time>.45){
        stats.wrist=Math.max(stats.wrist,...vm.arms.map((a,j)=>a.wrist.distanceTo(prev[j])));
        stats.fov=Math.max(stats.fov,Math.abs(fov-cam.fov));
        stats.roll=Math.max(stats.roll,Math.abs(cam.rotation.z));
        stats.rollStep=Math.max(stats.rollStep,Math.abs(cam.rotation.z-roll));
        stats.side=Math.max(stats.side,Math.abs(last.x-(cam.position.x-s.pos.x)));
        stats.back=Math.max(stats.back,Math.abs(last.z-(cam.position.z-s.pos.z)));
        expect(s.showBody).toBe(third);
        expect(vm.root.visible).toBe(!third);
      }
      last.subVectors(cam.position,s.pos);
      vm.arms.forEach((a,j)=>prev[j].copy(a.wrist));
      seen.add(s.gait.mode);
      if(s.gait.wallKick>.8)seen.add('kick');
    }
  }
  return {m,s,pc,vm,cam,box,step,seen,stats,keys};
}

it.each([false,true])('tracks a round wall while looking along the curve (chase camera %s)',third=>{
  const {m,s,pc,cam,step,stats,keys}=stage(60,third);
  step(30);
  const tank=m.col.addCyl(3.63,s.pos.z-.55,3.2,80,86);
  onTestFinished(()=>m.col.remove(tank));
  step(7,true);
  for(let i=0;i<28;i++){
    pc.yaw=Math.atan2(s.pos.z-tank.z,tank.x-s.pos.x);
    step();
    expect(s.gait.onWall).toBe(true);
    expect(s.gait.wallSide).toBeGreaterThan(.99);
    expect(Math.hypot(cam.position.x-tank.x,cam.position.z-tank.z)-tank.r).toBeGreaterThan(lensRadius(cam));
  }
  expect(pc.yaw).toBeLessThan(-.85);
  keys.delete('Space');step(7);
  expect(s.gait.wallKick).toBeGreaterThan(.9);
  expect(stats.rollStep).toBeLessThan(.015);
  expect(stats.wrist).toBeLessThan(.05);
});

it.each([30,60,120])('keeps wrists and lens continuous during a wall run, kick and touchdown at %i Hz',hz=>{
  const {s,pc,cam,box,step,seen,keys,stats}=stage(hz);
  box(1.08,0,.5,40,0,80,84);
  step(hz/2);
  step(Math.round(hz*.42),true);
  expect(cam.rotation.z).toBeGreaterThan(.047);
  expect(cam.rotation.y).toBe(pc.yaw);
  keys.delete('Space');
  step(hz);
  expect(seen.has('wallRun')&&seen.has('kick')&&!s.airborne).toBe(true);
  expect(stats.roll).toBeLessThan(.07);
  expect(stats.rollStep).toBeLessThan(.9/hz);
  expect(stats.wrist).toBeLessThan(2.65/hz);
  expect(stats.fov).toBeLessThan(44/hz);
});

it.each([-1,1])('keeps the chase camera clear of a wall by the chosen shoulder (%i)',side=>{
  const {s,pc,cam,box,step,keys,stats}=stage(60,true);
  pc.shoulder=side;
  box(1.06*side,0,.5,40,0,80,84);
  step(30);
  expect(cam.position.z-s.pos.z).toBeGreaterThan(2.8);
  step(26,true);
  expect(cam.position.x*side+lensRadius(cam)).toBeLessThan(.56);
  expect((cam.position.x-s.pos.x)*side).toBeLessThan(-.39);
  keys.delete('Space');step(58);
  expect(pc.shoulder).toBe(side);
  expect((cam.position.x-s.pos.x)*side).toBeGreaterThan(.54);
  expect(stats.side).toBeLessThan(.135);
  expect(stats.back).toBeLessThan(.15);
});

it('maintains boom clearance when a second wall blocks the open shoulder',()=>{
  const {s,cam,box,step,seen,stats}=stage(60,true);
  box(1.04,0,.5,40,0,80,84);
  box(-1.12,0,.5,40,0,80,84);
  step(30);
  step(26,true);
  expect(seen.has('wallRun')).toBe(true);
  expect(cam.position.x-lensRadius(cam)).toBeGreaterThan(-.62);
  expect(cam.position.z-s.pos.z).toBeGreaterThan(2.8);
  expect(stats.back).toBeLessThan(.15);
});

it.each([30,60,120])('plants both paws during the scramble and recovers the held item at %i Hz',hz=>{
  const {s,vm,box,step,stats,seen}=stage(hz);
  step(hz/2);
  box(0,s.pos.z-6.4,4,4,0,80,82.4);
  step(1,true);
  let planted=false;
  for(let i=0;i<hz;i++){
    step();
    if(vm.motion.reach>.96){
      planted=true;
      expect(vm.motion.action).toBe('scramble');
      expect(vm.models[vm.cur].mesh.visible).toBe(false);
      expect(vm.arms[0].hand.position.x).toBeLessThan(-.1);
      expect(vm.arms[1].hand.position.x).toBeGreaterThan(.1);
    }
  }
  expect(seen.has('scramble')&&planted).toBe(true);
  expect(vm.models[vm.cur].mesh.visible).toBe(true);
  expect(vm.motion.reach).toBeLessThan(.01);
  expect(stats.wrist).toBeLessThan(5/hz);
});

it('respects reduced motion through the run and push-off',()=>{
  const {vm,box,step,seen,keys,stats}=stage(60,false,true);
  box(1.08,0,.5,40,0,80,84);
  step(30);
  step(24,true);
  expect(vm.motion.support.wallSide).toBe(0);
  keys.delete('Space');step(52);
  expect(seen.has('wallRun')&&seen.has('kick')).toBe(true);
  expect(stats.roll+stats.fov).toBe(0);
});
