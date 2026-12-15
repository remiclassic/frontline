import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { WEAPONS } from '../src/config';
import { scene } from './movementScene';

function phone() {
  const game=scene();
  const input=Object.assign(game.input,{touchMode:true,btnPressed:[false,false,false]});
  game.settings.data.reducedMotion=true;
  game.pc.switchT=0;
  function tap(button:number) {
    input.btnPressed[button]=true;
    game.step();
    input.btnPressed[button]=false;
  }
  return {...game,input,tap};
}

it.each([true,false])('steps into a centred 3× touch scope and restores the chosen camera (third person %s)', third=>{
  const {pc,s,m,input,tap,step,settings,box}=phone();
  const cam=pc.camera;
  pc.thirdPerson=third;
  box(0,-140,20,.1,0,70,100);
  expect(pc.touchZoom).toBe(0);
  tap(2);step(50);
  expect(pc.touchZoom).toBe(3);
  expect(s.showBody).toBe(third);
  const near=cam.fov;
  function turn() {
    const yaw=pc.yaw;
    input.mouseDX=20;step();input.mouseDX=0;
    return Math.abs(pc.yaw-yaw);
  }
  const normal=turn();
  pc.cycleTouchZoom();step();
  expect(cam.fov).toBeLessThan(near);
  expect(cam.fov).toBeGreaterThan(settings.data.fov/3);
  step(50);
  expect(pc.scoped).toBe(true);
  expect(s.showBody).toBe(false);
  expect(pc.touchZoom).toBe(s.slot.def.zoom);
  expect(cam.fov).toBeCloseTo(settings.data.fov/3,1);
  expect(turn()/normal).toBeCloseTo(s.slot.def.zoom/3,3);
  const shots:Vector3[]=[];
  m.ev.on('shot',e=>{if(e.s===s)shots.push(new Vector3(e.ex,e.ey,e.ez));});
  tap(0);cam.updateMatrixWorld();
  expect(shots).toHaveLength(1);
  const hit=shots[0].project(cam);
  expect(Math.hypot(hit.x,hit.y)).toBeLessThan(1e-6);
  pc.cycleTouchZoom();step(50);
  expect(pc.scoped).toBe(false);
  expect(cam.fov).toBeCloseTo(near,1);
  expect(s.showBody).toBe(third);
  expect(pc.thirdPerson).toBe(third);
});

it('offers 6× on a native scope and clears the extra zoom on aim exit, swap and respawn',()=>{
  const {pc,s,tap,step,settings,m}=phone();
  s.slot.def=WEAPONS.dmr;
  tap(2);step(50);
  expect(pc.scoped).toBe(true);
  expect(pc.touchZoom).toBe(6);
  pc.cycleTouchZoom();step(50);
  expect(pc.camera.fov).toBeCloseTo(settings.data.fov/6,1);
  tap(2);step(30);
  expect(pc.touchZoom).toBe(0);
  tap(2);step(30);
  expect(pc.touchZoom).toBe(6);
  pc.cycleTouchZoom();step(30);
  step(1,'Digit2');
  expect(pc.touchZoom).toBe(0);
  expect(pc.scoped).toBe(false);
  step(50);
  expect(pc.touchZoom).toBe(3);
  pc.cycleTouchZoom();step(30);
  m.spawn(s,'hq');
  expect(pc.touchZoom).toBe(0);
  expect(pc.scoped).toBe(false);
});

it.each([568/320,844/390,1024/768])('frames the pack between the pads when aiming at aspect %f',aspect=>{
  const {pc,s,tap,step}=phone();
  const camera=pc.camera;
  camera.aspect=aspect;
  pc.thirdPerson=true;
  for(const shoulder of [1,-1]) {
    pc.shoulder=shoulder;
    if(!pc.aimOn)tap(2);
    step(60);
    camera.updateMatrixWorld();
    const outside=s.pos.clone().add(new Vector3(-shoulder*.54,1,0)).project(camera);
    expect(s.showBody).toBe(true);
    expect(Math.abs(outside.x)).toBeLessThan(.36);
  }
});

it('lets Aim and quick Fire taps interrupt automatic sprint while the stick stays forward',()=>{
  const {pc,s,keys,input,tap,step}=phone();
  input.moveY=1;keys.add('ShiftLeft');
  step(30);
  expect(s.sprinting).toBe(true);
  const ammo=s.slot.ammo;
  tap(0);
  expect(s.slot.ammo).toBe(ammo-1);
  expect(s.sprinting).toBe(false);
  step(5);
  expect(s.sprinting).toBe(true);
  tap(2);step(30);
  expect(pc.ads).toBeGreaterThan(.97);
  expect(s.sprinting).toBe(false);
  tap(2);step(15);
  expect(s.sprinting).toBe(true);
});

it('drops touch magnification when reloading or knocked down and requires a fresh tap',()=>{
  const {pc,s,tap,step}=phone();
  for (const key of ['reloadT','knockdownT'] as const) {
    tap(2);step(25);
    pc.cycleTouchZoom();step(25);
    expect(pc.scoped).toBe(true);
    s[key]=.5;step(10);
    expect(pc.touchZoom).toBe(0);
    expect(pc.scoped || pc.aimOn).toBe(false);
    s[key]=0;step(10);
    expect(pc.touchZoom).toBe(0);
  }
});

it('keeps the field optic on its own zoom control and desktop aim on its usual magnification',()=>{
  const {pc,s,input,tap,step,settings}=phone();
  s.slot.def=WEAPONS.optic;
  tap(2);step(30);
  expect(pc.touchZoom).toBe(0);
  step(1,'KeyR');
  expect(pc.opticZoom).toBe(6);
  input.touchMode=false;
  s.slot.def=WEAPONS.rifle;
  input.buttons[2]=true;
  step(50);
  pc.cycleTouchZoom();step(30);
  expect(pc.touchZoom).toBe(0);
  expect(pc.scoped).toBe(false);
  expect(pc.camera.fov).toBeCloseTo(settings.data.fov/WEAPONS.rifle.zoom,1);
});
