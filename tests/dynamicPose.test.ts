import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { damp } from '../src/core/math';
import { DODGE, MovementActions } from '../src/sim/MovementActions';
import { Soldier } from '../src/sim/Soldier';
import { CampRig } from '../src/warcamp/CampActor';

class Review extends CampRig {
  get pelvis() { return this.hips.position.y; }
  get bank() { return this.spine.rotation.z+this.hips.rotation.z; }
  get pumps() { return this.hand; }
  get soles() { return this.foot; }
}

function fixture(cls: ClassId, hz=60, floor=(x:number,z:number)=>0) {
  const s=new Soldier(1,'',0,cls);
  s.state='alive';
  const rig=new Review(s,null,false), dt=1/hz;
  const frame={dt,t:0,move:0,crouch:0,prone:0,kick:0,lie:0,reviving:false,ground:floor};
  function advance(dx=0,dz=0,height=0) {
    s.gait.begin(s);
    s.pos.x+=dx;
    s.pos.z+=dz;
    s.pos.y=floor(s.pos.x,s.pos.z)+height;
    s.airborne=height>0;
    s.gait.finish(s,dt);
    frame.t+=dt;
    frame.move=damp(frame.move,Math.min(1,s.gait.speed/3.4),15,dt);
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,frame);
    rig.relax(s,frame.t,dt,frame.move,'idle',false,false,floor);
    rig.root.updateMatrixWorld(true);
  }
  advance();
  return {s,rig,dt,advance};
}

describe('athletic poses',()=>{
  for(const cls of CLASS_IDS) it(cls+' drives the opposite arm, reaches before touchdown and then absorbs weight',()=>{
    for(const phase of [0,Math.PI]) {
      const {s,rig,dt,advance}=fixture(cls);
      const base=rig.pelvis;
      s.walkPhase=phase;
      const lead=phase===0 ? 0:1;
      for(let n=1;n<=38;n++) {
        const t=n*dt;
        advance(0,0,5.5*t-8.5*t*t);
        if(n===18) {
          expect(rig.soles[lead].y).toBeGreaterThan(base*.37);
          expect(rig.soles[1-lead].z-rig.soles[lead].z).toBeGreaterThan(.4);
          expect(rig.pumps[lead].z-rig.pumps[1-lead].z).toBeGreaterThan(.48);
        }
      }
      expect(Math.max(...rig.soles.map(f=>f.y))).toBeLessThan(.05);
      advance();
      const contact=rig.pelvis;
      for(let n=0;n<5;n++)advance();
      expect(contact-rig.pelvis).toBeGreaterThan(.045);
      for(let n=0;n<30;n++)advance();
      expect(rig.pelvis).toBeCloseTo(base,2);
      rig.dispose();
    }
  });

  it('banks in the travel direction and anchors the catch on uneven ground',()=>{
    const floor=(x:number,z:number)=>x*.08-z*.06;
    for(const hz of [30,60,120])for(const direction of [-1,1]) {
      const {s,rig,dt,advance}=fixture('leader',hz,floor);
      const actions=new MovementActions(), q={stepX:0,stepZ:0,velX:0,velZ:0};
      const lead=direction>0?1:0;
      let bank=0, held=0;
      const toe=new Vector3(),last=new Vector3();
      actions.start(0,direction,0);
      for(let n=0;n<Math.ceil(DODGE.duration/dt);n++) {
        q.stepX=q.stepZ=0;
        actions.blend(q,s.gait,s.yaw,dt);
        advance(q.stepX,q.stepZ);
        bank=Math.max(bank,-rig.bank*direction);
        if(s.gait.dodgePhase>.25&&s.gait.dodgePhase<.52) {
          expect(rig.support.some(foot=>foot.planted)).toBe(false);
          expect(Math.abs(rig.soles[lead].x-rig.soles[1-lead].x)).toBeGreaterThan(.5);
        }
        if(s.gait.dodgePhase>=.72&&rig.support[lead].planted) {
          toe.set(0,0,-.13).applyMatrix4(rig.boot[lead].matrixWorld);
          expect(Math.abs(toe.y-floor(toe.x,toe.z))).toBeLessThan(.003);
          if(held)expect(toe.distanceTo(last)).toBeLessThan(.003);
          last.copy(toe);
          held++;
        }
      }
      expect(held).toBeGreaterThan(1);
      expect(bank).toBeGreaterThan(.32);
      for(let n=0;n<hz;n++)advance();
      expect(rig.support.every(foot=>foot.planted)).toBe(true);
      rig.dispose();
    }
  });

  it('keeps separate foot lanes during a camera reversal mid-bound',()=>{
    const {s,rig,dt,advance}=fixture('medic');
    const actions=new MovementActions(), q={stepX:0,stepZ:0,velX:0,velZ:0};
    actions.start(0,1,0);
    for(let n=0;n<20;n++) {
      s.yaw=Math.PI*Math.min(1,n/13);
      q.stepX=q.stepZ=0;
      actions.blend(q,s.gait,s.yaw,dt);
      advance(q.stepX,q.stepZ);
      expect(rig.soles[1].x-rig.soles[0].x).toBeGreaterThan(.12);
    }
    rig.dispose();
  });

  it('releases the catch foot before accelerating back into a sprint',()=>{
    for(const hz of [30,60,120]) {
      const {s,rig,dt,advance}=fixture('scout',hz);
      const actions=new MovementActions(), q={stepX:0,stepZ:0,velX:0,velZ:-7.7};
      const toe=new Vector3(),last=[new Vector3(),new Vector3()];
      const planted=[false,false];
      s.sprinting=true;
      for(let n=0;n<hz;n++)advance(0,q.velZ*dt);
      actions.start(0,0,1);
      let maxSlip=0;
      for(let n=0;n<hz;n++) {
        q.stepZ=q.velZ*dt;
        actions.blend(q,s.gait,s.yaw,dt);
        advance(q.stepX,q.stepZ);
        for(let i=0;i<2;i++) {
          toe.set(0,0,-.13).applyMatrix4(rig.boot[i].matrixWorld);
          if(planted[i]&&rig.support[i].planted)maxSlip=Math.max(maxSlip,toe.distanceTo(last[i]));
          last[i].copy(toe);
          planted[i]=rig.support[i].planted;
        }
      }
      expect(maxSlip).toBeLessThan(.003);
      rig.dispose();
    }
  });
});
