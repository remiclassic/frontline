import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

function stride(cls:ClassId,speed:number,hz:number,medium=false) {
  const s=new Soldier(1,'Walker',0,cls);
  s.state='alive';
  s.sprinting=speed>5.5;
  const rig=new CharacterRig(s,null);
  rig.setLod(medium?1:0);
  const dt=1/hz;
  const frame={dt,t:0,medium,move:Math.min(1,speed/3.4),prone:0,crouch:0,lie:0,reviving:false,kick:0,ground:()=>0};
  const sole=new Vector3(),toe=new Vector3(),last=new Vector3();
  let planted=false,stanceX=0,drift=0,pairs=0;
  let height=0,peak=0,relief=0,down=0,up=0,penetration=0;
  let passing=Infinity,travel=0,skim=0,previousZ=0,release=0;
  for(let n=0;n<3*hz;n++) {
    s.pos.z-=speed*dt;
    s.gait.step(s,dt,0,-speed*dt,0);
    frame.t+=dt;
    rig.root.position.copy(s.pos);
    rig.update(s,frame);
    rig.root.updateMatrixWorld(true);
    if(n<hz)continue;
    const boot=rig.boot[1],contact=rig.support[1];
    sole.set(0,0,0).applyMatrix4(boot.matrixWorld);
    toe.set(0,0,-.15).applyMatrix4(boot.matrixWorld);
    if(contact.planted){
      stanceX=sole.x;
      if(planted){
        drift=Math.max(drift,toe.distanceTo(last));
        pairs++;
      }
      last.copy(toe);
    } else if(stanceX) {
      relief=Math.max(relief,sole.x-stanceX);
      if(sole.y>height){height=sole.y;peak=contact.progress;}
      if(contact.progress<.45)down=Math.max(down,sole.y-toe.y);
      if(contact.progress>.55)up=Math.max(up,toe.y-sole.y);
      // A rising heel can still drag the toe. Check the whole outsole,
      // including the separate forefoot on the highest detail model.
      let low=Infinity;
      for(const mesh of [boot,rig.toes[1]])if(mesh.visible){
        const positions=mesh.geometry.getAttribute('position');
        for(let j=0;j<positions.count;j++){
          toe.fromBufferAttribute(positions,j).applyMatrix4(mesh.matrixWorld);
          low=Math.min(low,toe.y);
        }
      }
      penetration=Math.max(penetration,-low);
      if(contact.progress>=.3 && contact.progress<=.7)passing=Math.min(passing,low);
      const distance=Math.abs(sole.z-previousZ);
      if(planted)release=Math.max(release,distance);
      travel+=distance;
      if(low<.02)skim+=distance;
    }
    planted=contact.planted;
    previousZ=sole.z;
  }
  rig.disposeCape();
  return {height,peak,relief,down,up,penetration,drift,pairs,passing,release,skim:skim/travel,stride:s.gait.stride,rate:s.gait.rate};
}

it.each([30,60,120])('Clover gathers the heel before passing, then settles without toe scuff at %i Hz',hz=>{
  const q=stride('medic',1.6,hz);
  expect(q.height).toBeGreaterThan(.10);
  expect(q.height).toBeLessThan(.125);
  expect(q.peak).toBeGreaterThan(.25);
  expect(q.peak).toBeLessThan(.48);
  expect(q.relief).toBeGreaterThan(.012);
  expect(q.relief).toBeLessThan(.032);
  expect(q.down).toBeGreaterThan(.014);
  expect(q.up).toBeGreaterThan(.005);
  expect(q.penetration).toBeLessThan(.002);
  expect(q.drift).toBeLessThan(.001);
  expect(q.pairs).toBeGreaterThan(hz*.55);
});

it.each([false,true])('carries the whole boot clear of the ground during a walk (medium detail %s)',medium=>{
  for(const cls of CLASS_IDS){
    const q=stride(cls,1.55,60,medium);
    expect(q.passing,cls).toBeGreaterThan(.045);
    expect(q.skim,cls).toBeLessThan(.1);
    expect(q.drift,cls).toBeLessThan(.001);
  }
});

it.each([4.6,5.1,7.7])('lifts before advancing and holds the planted foot at %s m/s',speed=>{
  for(const cls of CLASS_IDS)for(const medium of [false,true]){
    const q=stride(cls,speed,60,medium);
    expect(q.pairs,cls).toBeGreaterThan(12);
    expect(q.drift,cls).toBeLessThan(.001);
    expect(q.release,cls).toBeLessThan(.025);
    expect(q.penetration,cls).toBeLessThan(.001);
    expect(q.passing,cls).toBeGreaterThan(speed>5.5?.10:.06);
    expect(q.skim,cls).toBeLessThan(.04);
  }
});

it('adapts reach to leg proportions while keeping the displacement clock synchronized',()=>{
  const clover=stride('medic',1.6,60), oak=stride('support',1.6,60);
  expect(clover.stride).toBeLessThan(.93*oak.stride);
  expect(clover.rate*clover.stride).toBeCloseTo(1.6);
  expect(oak.rate*oak.stride).toBeCloseTo(1.6);
  for(const cls of ['medic','crewman','support','scout'] as const) {
    const jog=stride(cls,4.6,60);
    expect(jog.rate*jog.stride).toBeCloseTo(4.6);
    expect(jog.height).toBeGreaterThan(.135);
    expect(jog.height).toBeLessThan(.18);
    expect(jog.drift).toBeLessThan(.001);
    expect(jog.penetration).toBeLessThan(.002);
  }
});
