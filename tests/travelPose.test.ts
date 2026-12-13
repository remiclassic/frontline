import { expect, it } from 'vitest';
import { Group, Vector3 } from 'three/webgpu';
import { Gait } from '../src/sim/Gait';
import { Motion } from '../src/render/viewmodel/Motion';
import { presentation } from '../src/render/viewmodel/Poses';
import { Preview } from '../src/dev/ViewmodelPreview';

const normal={reducedMotion:false,headBob:1};

it('lags takeoff, floats into descent and catches the landing consistently across frame rates',()=>{
  const flight=(hz:number)=>{
    const motion=new Motion(),g=new Gait(),mount=new Group(),heights:number[]=[];
    for(let i=1;i<=hz;i++){
      const t=i/hz;
      if(t<=.6){
        g.airTime=t;
        g.vy=5-10*t/.6;
      }else{
        g.airTime=0;
        g.landingTime=t-.6;
        g.landing=.72*Math.exp(-10*g.landingTime);
      }
      mount.position.set(0,0,0);
      mount.rotation.set(0,0,0);
      motion.travel(1/hz,mount,g,normal,1);
      if(i%(hz/10)===0)heights.push(mount.position.y);
    }
    return heights;
  };
  const arc=flight(60);
  expect(arc[0]).toBeLessThan(-.018);
  expect(arc[2]).toBeGreaterThan(arc[0]);
  expect(arc[5]).toBeGreaterThan(.008);
  expect(arc[6]).toBeLessThan(0);
  expect(arc[5]-arc[6]).toBeGreaterThan(.016);
  expect(arc[7]).toBeGreaterThan(0);
  expect(Math.abs(arc[9])).toBeLessThan(.002);
  for(const hz of [30,120])flight(hz).forEach((y,i)=>expect(Math.abs(y-arc[i])).toBeLessThan(.003));
});

it('mirrors the evasive tuck, catches the braking step and keeps both palms attached',()=>{
  const d=new Preview(),vm=d.model,g=d.player.gait;
  d.select('fox','medkit','idle');
  const sample=(side:number,forward:number,phase:number)=>{
    g.mode='dodge';
    g.dodge=1;g.dodgePhase=phase;g.dodgeSide=side;g.dodgeForward=forward;
    d.tick(0);
    for(const a of vm.arms){
      const pose=presentation('medkit');
      const socket=a.side===1?pose.right:pose.left!;
      const grip=new Vector3(...socket.at).applyMatrix4(vm.mount.matrix);
      expect(grip.distanceTo(a.hand.position)).toBeLessThan(1e-6);
    }
    return vm.mount.position.clone();
  };
  const base=vm.mount.position.clone();
  expect(sample(1,0,.25).x).toBeLessThan(base.x);
  expect(sample(-1,0,.25).x).toBeGreaterThan(base.x);
  expect(sample(1,0,.82).x).toBeGreaterThan(base.x);
  expect(sample(0,1,.25).z).toBeGreaterThan(sample(0,-1,.25).z);
  expect(vm.mount.position.y).toBeLessThan(base.y);
  expect(d.camera.position.lengthSq()).toBe(0);
  vm.dispose();
});

it('releases a sideways tuck over several frames when a ledge interrupts the dodge',()=>{
  const motion=new Motion(),g=new Gait(),mount=new Group();
  g.dodge=1;g.dodgeSide=1;g.dodgePhase=.25;
  motion.travel(1/60,mount,g,normal,1);
  const braced=mount.position.x;
  g.dodge=g.dodgeSide=0;
  g.airTime=1/60;
  mount.position.set(0,0,0);
  motion.travel(1/60,mount,g,normal,1);
  expect(mount.position.x).toBeGreaterThan(braced);
  expect(mount.position.x).toBeLessThan(braced*.5);
});

it('respects reduced motion, independent impact control, cover and fully aligned aim',()=>{
  const g=new Gait(),mount=new Group();
  g.landing=.8;g.landingTime=.04;
  new Motion().travel(.05,mount,g,{...normal,landingMotion:0},1);
  expect(mount.position.lengthSq()).toBe(0);
  g.dodge=1;g.dodgeSide=1;
  for(const prefs of [{reducedMotion:true},{motionIntensity:0},{viewSway:0}]){
    new Motion().travel(.05,mount,g,{...normal,...prefs},1);
    expect(mount.position.lengthSq()).toBe(0);
    expect(mount.quaternion.w).toBe(1);
  }
  const d=new Preview(),vm=d.model;
  d.select('otter','carbine','wall');
  d.tick(2);
  const near=vm.mount.matrix.clone();
  Object.assign(d.player.gait,{dodge:1,dodgePhase:.25,dodgeSide:1,mode:'dodge'});
  d.tick(0);
  vm.mount.matrix.elements.forEach((n,i)=>expect(n).toBeCloseTo(near.elements[i],7));
  d.pc.ads=1;
  vm.update(1/60,d.pc,d.match);
  const centre=vm.models.carbine.sight.clone().applyMatrix4(vm.mount.matrix);
  expect(Math.hypot(centre.x,centre.y)).toBeLessThan(1e-7);
  vm.dispose();
});
