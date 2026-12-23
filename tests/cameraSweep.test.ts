import { expect, it, onTestFinished } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { WEAPONS } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { Preview } from '../src/dev/ViewmodelPreview';
import { CameraSweep, lensRadius } from '../src/player/CameraSweep';
import { PlayerController } from '../src/player/PlayerController';
import { presentation } from '../src/render/viewmodel/Poses';
import { Soldier } from '../src/sim/Soldier';
import { cleanup, match, world } from './harness';

function stage(vehicles=false) {
  const w=world('valley'), m=match(w,{teamSize:6,vehicles}), p=m.player;
  const settings=new Settings(), camera=new PerspectiveCamera(78,16/9,.07);
  const keys=new Set<string>();
  const input={active:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,
    moveX:0,moveY:0,down:(k:string)=>keys.has(k),hit:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,settings,camera);
  m.spawn(p,'hq');
  p.pos.set(0,80,0);
  pc.yaw=pc.pitch=pc.switchT=0;
  const floor=m.col.addBox(0,0,30,30,0,79.9,80);
  onTestFinished(()=>{m.col.remove(floor);cleanup(w,m);});
  return {m,p,pc,input,keys,settings,camera};
}

it('sweeps the full lens over thin posts, caps and oblique faces without altering the shapes',()=>{
  const {m,camera}=stage();
  const sweep=new CameraSweep(), r=lensRadius(camera);
  const post=m.col.addCyl(.08,2,.018,81,82);
  const wall=m.col.addBox(0,3,2,.025,Math.PI/4,80,83);
  try {
    expect(sweep.distance(m,0,81.5,0,0,0,1,4,r)).toBeCloseTo(2-Math.sqrt((.018+r)**2-.08**2)-.015,5);
    expect(sweep.distance(m,0,80.5,2,0,1,0,2,r)).toBeCloseTo(.5-r-.015,5);
    expect(sweep.distance(m,0,82.5,2,0,-1,0,2,r)).toBeCloseTo(.5-r-.015,5);
    expect(sweep.distance(m,0,82.5,0,0,0,1,4,r)).toBeCloseTo(3-Math.SQRT2*(.025+r)-.015,5);
    camera.fov=108;camera.aspect=2.5;camera.updateProjectionMatrix();
    expect(lensRadius(camera)).toBeGreaterThan(r);
    expect([post.r,wall.hz,wall.y1]).toEqual([.018,.025,83]);
  } finally {m.col.remove(post);m.col.remove(wall);}
});

it('keeps the eye view through small doorway jitter and smoothly restores the preferred shoulder',()=>{
  const {m,pc,p,camera,settings}=stage();
  const sample=(z:number)=>{
    const wall=m.col.addBox(0,z,6,.04,0,80,85);
    try {pc.update(1/60);return p.showBody;}
    finally {m.col.remove(wall);}
  };
  pc.update(1/60);
  expect(p.showBody).toBe(true);
  expect(sample(.86)).toBe(false);
  for(const z of [1.15,.98,1.12,1.2,1.09])expect(sample(z)).toBe(false);
  expect(camera.position.z).toBe(0);
  expect(sample(1.55)).toBe(true);
  const first=camera.position.z;
  pc.update(1/60);
  expect(camera.position.z).toBeGreaterThan(first);
  expect(camera.position.z).toBeLessThan(settings.data.chaseDistance);
  expect(settings.data.thirdPerson).toBe(true);
});

it('checks residual lean after releasing the key and keeps a crouching eye beneath a new ceiling',()=>{
  const {m,pc,camera,keys}=stage();
  pc.thirdPerson=false;
  keys.add('KeyX');
  for(let i=0;i<35;i++)pc.update(1/60);
  expect(camera.position.x).toBeGreaterThan(.45);
  keys.clear();
  const wall=m.col.addBox(.55,0,.06,2,0,80,83);
  const roof=m.col.addBox(0,0,.45,1,0,81.22,81.4);
  try {
    keys.add('ControlLeft');
    pc.update(1/60);
    expect(camera.position.x).toBeLessThan(.2);
    expect(camera.position.y).toBeLessThan(roof.y0-.09);
  } finally {m.col.remove(roof);m.col.remove(wall);}
});

it('shortens the vehicle chase arm against a wall and clears the owning hull as space returns',()=>{
  const {m,p,pc,camera}=stage(true);
  const v=m.vehicles.find(v=>v.type==='rover' && v.team===p.team)!;
  v.pos.set(0,80,0);v.yaw=0;
  m.enterVehicle(p,v);
  pc.yaw=pc.pitch=0;
  pc.update(1/60);
  const full=camera.position.z;
  const wall=m.col.addBox(0,full*.82,10,.05,0,79,95);
  try {
    pc.update(1/60);
    expect(camera.position.z).toBeLessThan(wall.z-.2);
    expect(camera.position.z).toBeGreaterThan(v.spec.hz);
  } finally {m.col.remove(wall);}
  pc.update(1/60);
  expect(camera.position.z).toBeLessThan(full);
  for(let i=0;i<60;i++)pc.update(1/60);
  expect(camera.position.z).toBeCloseTo(full,4);
});

it('preserves a one-second look input, hand inertia and impact phase between 20 and 120 Hz',()=>{
  const {m,input,settings}=stage();
  const sample=(hz:number)=>{
    const cam=new PerspectiveCamera(), pc=new PlayerController(m,input as unknown as Input,settings,cam);
    pc.thirdPerson=false;
    input.mouseDX=432/hz;input.mouseDY=-140/hz;
    for(let i=0;i<hz;i++){
      if(i===hz*.8)pc.shake=.7;
      pc.update(1/hz);
    }
    return [pc.yaw,pc.pitch,pc.swayX,pc.swayY,cam.rotation.x,cam.rotation.y];
  };
  const reference=sample(60);
  expect(reference[0]).toBeCloseTo(-.0021*432,7);
  expect(reference[2]).toBeGreaterThan(.008);
  for(const hz of [20,30,120])sample(hz).forEach((v,i)=>expect(v).toBeCloseTo(reference[i],7));
});

function demo(){
  const d=new Preview();
  onTestFinished(()=>d.model.dispose());
  return d;
}

it('weights the obstacle pose by model reach and preserves exact sight alignment',()=>{
  const d=demo(), vm=d.model;
  for (const id of ['pistol','lmg'] as const) {
    d.select('otter',id,'idle');
    d.distance=.96;
    vm.update(.2,d.pc,d.match);
    if(id==='pistol')expect(vm.motion.obstruction).toBe(0);
    else expect(vm.motion.obstruction).toBeGreaterThan(.4);
    d.pc.ads=1;
    vm.update(1/60,d.pc,d.match);
    const point=vm.models[id].sight.clone().applyMatrix4(vm.mount.matrix);
    expect(Math.hypot(point.x,point.y)).toBeLessThan(1e-7);
    expect(d.camera.position.lengthSq()).toBe(0);
  }
});

it('varies empty and tactical reloads and preserves the palm during an interrupted holster',()=>{
  const d=demo(), vm=d.model, model=vm.models.rifle;
  d.select('badger','rifle','reload');
  const sample=(ammo:number)=>{
    d.player.slot.ammo=ammo;
    d.seek(.4);
    expect(vm.motion.emptyReload).toBe(!ammo);
    expect(vm.motion.magHand).toBe(1);
    const point=model.magEdge.clone().applyMatrix4(model.mag!.matrixWorld);
    expect(point.distanceTo(vm.arms[0].hand.position)).toBeLessThan(1e-6);
    return model.mag!.position.clone();
  };
  const tactical=sample(4), empty=sample(0);
  expect(tactical.distanceTo(empty)).toBeGreaterThan(.05);
  d.player.slot.def=WEAPONS.pistol;
  d.player.reloadT=0;d.pc.switchT=.32;
  vm.update(1/60,d.pc,d.match);
  expect(vm.cur).toBe('rifle');
  expect(model.mag!.position.distanceTo(empty)).toBeLessThan(1e-6);
  expect(vm.motion.magHand).toBe(1);
  for(let i=0;i<7;i++)vm.update(1/60,d.pc,d.match);
  expect(vm.cur).toBe('pistol');
  expect(vm.motion.magHand).toBe(0);
  expect(vm.motion.emptyReload).toBe(false);
});

it('follows through on a quick throw and never replays it after a perspective change',()=>{
  const d=demo(), vm=d.model, pose=presentation('rifle');
  d.select('rabbit','rifle','idle');
  vm.motion.toss=.38;
  d.tick(.16);
  const joint=(i:number)=>new Vector3(...(i?pose.right:pose.left!).at).applyMatrix4(vm.mount.matrix)
    .distanceTo(vm.arms[i].hand.position);
  expect(joint(0)).toBeLessThan(1e-6);
  expect(joint(1)).toBeGreaterThan(.1);
  d.player.showBody=true;
  vm.motion.slash=.39;vm.motion.release=.29;
  for(let i=0;i<30;i++)d.tick(1/60);
  d.player.showBody=false;
  d.tick(1/60);
  expect([vm.motion.toss,vm.motion.slash,vm.motion.release]).toEqual([0,0,0]);
  expect(joint(1)).toBeLessThan(1e-6);
});

it('can scrub the new equipment samples independently and repeatably',()=>{
  const d=demo(),vm=d.model;
  d.select('otter','bandage','treatment');
  expect(vm.cur).toBe('bandage');
  d.select('fox','pistol','idle');
  expect(vm.cur).toBe('pistol');
  expect(vm.models.bandage.mesh.visible).toBe(false);
  for(const clip of ['reload-empty','reload-moving','quick-throw','strafe-aim'] as const){
    d.select('squirrel','rifle',clip);
    d.seek(.48);
    if(clip==='reload-empty')expect(vm.motion.emptyReload).toBe(true);
    if(clip==='reload-moving')expect(d.player.speed>1 && vm.motion.magHand===1).toBe(true);
    if(clip==='quick-throw')expect(vm.motion.toss).toBeCloseTo(.2,6);
    if(clip==='strafe-aim')expect(d.player.gait.lateral && vm.aimDotVisible).toBe(true);
    const pose=vm.mount.matrix.clone();
    d.seek(.97);d.seek(.48);
    expect(vm.mount.matrix.equals(pose)).toBe(true);
  }
});

it('retargets both hands from drag to carry without a one-frame jump',()=>{
  const d=demo(),vm=d.model;
  d.select('fox','rifle','idle');
  d.player.dragging=new Soldier(1,'Ally',0,'medic');
  d.tick(1);
  const start=vm.arms.map(a=>a.hand.position.clone());
  d.player.carrying=true;
  const last=start.map(p=>p.clone());
  let largest=0;
  for(let i=0;i<15;i++){
    d.tick(1/60);
    for(const [j,arm] of vm.arms.entries()){
      largest=Math.max(largest,last[j].distanceTo(arm.hand.position));
      last[j].copy(arm.hand.position);
    }
  }
  expect(largest).toBeLessThan(.05);
  for(const [i,point] of last.entries()){
    expect(point.distanceTo(start[i])).toBeGreaterThan(.18);
    expect(point.z).toBeCloseTo(-.394,5);
  }
});

it('mirrors the torso response in the hands while keeping aim and reduced motion stable',()=>{
  const d=demo(),vm=d.model;
  const sample=(clip:'impact-left'|'impact-right'|'blast',calm=false,ads=0)=>{
    d.options.data.reducedMotion=calm;
    d.select('fox','rifle',clip);
    d.seek(.48);
    d.pc.ads=ads;
    vm.update(0,d.pc,d.match);
    expect(d.camera.position.lengthSq()).toBe(0);
    expect(d.camera.quaternion.w).toBe(1);
    const sight=vm.models.rifle.sight.clone().applyMatrix4(vm.mount.matrix);
    if(ads)expect(Math.hypot(sight.x,sight.y)).toBeLessThan(1e-7);
    return vm.mount.matrix.clone();
  };
  const left=sample('impact-left'),right=sample('impact-right');
  expect(left.elements[12]-right.elements[12]).toBeGreaterThan(.03);
  expect(sample('blast').elements[14]).toBeGreaterThan(right.elements[14]+.014);
  expect(sample('impact-left',true).equals(sample('impact-right',true))).toBe(true);
  expect(sample('impact-left',false,1).equals(sample('impact-right',false,1))).toBe(true);
});
