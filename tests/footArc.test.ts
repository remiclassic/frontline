import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { ClassId } from '../src/config';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

function stride(cls:ClassId,speed:number,hz:number) {
  const s=new Soldier(1,'Walker',0,cls);
  s.state='alive';
  const rig=new CharacterRig(s,null);
  const dt=1/hz;
  const frame={dt,t:0,move:Math.min(1,speed/3.4),prone:0,crouch:0,lie:0,reviving:false,kick:0,ground:()=>0};
  const sole=new Vector3(),toe=new Vector3(),last=new Vector3();
  let planted=false,stanceX=0,drift=0,pairs=0;
  let height=0,peak=0,relief=0,down=0,up=0,penetration=0;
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
      const positions=boot.geometry.getAttribute('position');
      for(let j=0;j<positions.count;j++){
        toe.fromBufferAttribute(positions,j).applyMatrix4(boot.matrixWorld);
        penetration=Math.max(penetration,-toe.y);
      }
    }
    planted=contact.planted;
  }
  rig.disposeCape();
  return {height,peak,relief,down,up,penetration,drift,pairs,stride:s.gait.stride,rate:s.gait.rate};
}

it.each([30,60,120])('Clover gathers the heel before passing, then settles without toe scuff at %i Hz',hz=>{
  const q=stride('medic',1.6,hz);
  expect(q.height).toBeGreaterThan(.04);
  expect(q.height).toBeLessThan(.075);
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

it('adapts reach to leg proportions while keeping the displacement clock synchronized',()=>{
  const clover=stride('medic',1.6,60), oak=stride('support',1.6,60);
  expect(clover.stride).toBeLessThan(.93*oak.stride);
  expect(clover.rate*clover.stride).toBeCloseTo(1.6);
  expect(oak.rate*oak.stride).toBeCloseTo(1.6);
  for(const cls of ['medic','crewman','support','scout'] as const) {
    const jog=stride(cls,4.6,60);
    expect(jog.rate*jog.stride).toBeCloseTo(4.6);
    expect(jog.height).toBeLessThan(.135);
    expect(jog.drift).toBeLessThan(.001);
    expect(jog.penetration).toBeLessThan(.002);
  }
});
