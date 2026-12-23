import { expect,it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { MeleeMotion } from '../src/render/MeleeMotion';
import { MeleeRig } from '../src/render/MeleeRig';
import { Fighter } from '../src/sim/Melee';

const dt=1/60;

it('shifts weight over planted boots while the arena countdown holds simulation progress at zero',()=>{
  const f=new Fighter(0,0,'longsword');
  for(const reduced of [false,true]){
    const rig=new MeleeRig(f);
    const feet=[new Vector3(),new Vector3()],v=new Vector3();
    let left=Infinity,right=-Infinity,drift=0;
    for(let i=0;i<=260;i++){
      rig.tick(f,dt,i*dt,false,reduced);
      rig.root.updateMatrixWorld(true);
      const x=rig.joints.hips.position.x;
      left=Math.min(left,x);
      right=Math.max(right,x);
      rig.boot.forEach((boot,k)=>{
        boot.getWorldPosition(v);
        if(i===0)feet[k].copy(v);
        drift=Math.max(drift,feet[k].distanceTo(v));
      });
    }
    rig.dispose();
    expect(drift).toBeLessThan(.002);
    if(reduced)expect(right-left).toBeLessThan(.025);
    else expect(right-left).toBeGreaterThan(.085);
  }
});

it('anticipates the release with the hips, then settles them ahead of the shoulders',()=>{
  for(const side of [-1,1] as const){
    const f=new Fighter(0,0,'maul'),pose=new MeleeMotion();
    f.side=side;
    pose.sample(f,0,false,true,true);
    f.phase='windup';
    pose.sample(f,.2,false,true,false,.42);
    const compression=pose.load;
    pose.sample(f,.5,false,true,false,.98);
    expect(pose.load).toBeLessThan(compression-.1);
    expect(side*pose.weight).toBeGreaterThan(.6);
    f.phase='release';
    pose.sample(f,.63,false,true,false,.44);
    expect(side*pose.weight).toBeLessThan(0);
    pose.sample(f,.79,false,true,false,.98);
    expect(side*pose.weight).toBeLessThan(-.6);
    f.phase='recover';
    pose.sample(f,1.23,false,true,false,.81);
    const weight=pose.weight,turn=pose.twist;
    pose.sample(f,1.35,false,true,false,1);
    expect(pose.weight).toBeCloseTo(weight);
    expect(Math.abs(pose.twist-turn)).toBeGreaterThan(.04);
  }
});

it('keeps a continuous return arc as the idle pose turns through the opposite orientation',()=>{
  const f=new Fighter(0,0,'longsword'),rig=new MeleeRig(f,'scout');
  let largest=0;
  const prior=rig.weapon.quaternion.clone();
  for(let i=0;i<=100;i++){
    f.advance(dt,i===20?{attack:'slash',side:-1}:{},[]);
    rig.tick(f,dt,i*dt);
    if(f.phase==='recover')largest=Math.max(largest,prior.angleTo(rig.weapon.quaternion));
    prior.copy(rig.weapon.quaternion);
  }
  rig.dispose();
  expect(largest).toBeGreaterThan(.07);
  expect(largest).toBeLessThan(.3);
});
