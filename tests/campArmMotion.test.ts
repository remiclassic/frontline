import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { damp } from '../src/core/math';
import { FIGURE } from '../src/render/creatures/Figure';
import { MovementActions } from '../src/sim/MovementActions';
import { Soldier } from '../src/sim/Soldier';
import { CampRig } from '../src/warcamp/CampActor';

class ArmReview extends CampRig {
  readonly previous=[0,1].map(()=>({elbow:new Vector3(),wrist:new Vector3(),sleeve:new Quaternion()}));
  error=0; minClearance=Infinity; minBend=Infinity; maxBend=0;
  elbowSpeed=0; wristSpeed=0; turnSpeed=0;

  // Measure the solved meshes in shoulder space. Looking only at the target
  // would miss a flipping elbow or a wrist that cannot reach its target.
  sample(dt:number,first:boolean) {
    const f=FIGURE[this.character];
    for(let i=0;i<2;i++) {
      const upper=this.armU[i],lower=this.armL[i],last=this.previous[i];
      const elbow=lower.position.clone().applyQuaternion(upper.quaternion).add(upper.position);
      const wrist=new Vector3(0,-f.fore,0).applyQuaternion(lower.quaternion)
        .applyQuaternion(upper.quaternion).add(elbow);
      const side=i?1:-1;
      this.error=Math.max(this.error,wrist.distanceTo(this.hand[i]));
      this.minClearance=Math.min(this.minClearance,side*elbow.x-f.shoulder,side*wrist.x-f.shoulder);
      const bend=Math.abs(lower.rotation.x);
      this.minBend=Math.min(this.minBend,bend);
      this.maxBend=Math.max(this.maxBend,bend);
      if(!first) {
        this.elbowSpeed=Math.max(this.elbowSpeed,last.elbow.distanceTo(elbow)/dt);
        this.wristSpeed=Math.max(this.wristSpeed,last.wrist.distanceTo(wrist)/dt);
        this.turnSpeed=Math.max(this.turnSpeed,last.sleeve.angleTo(upper.quaternion)/dt);
      }
      last.elbow.copy(elbow);
      last.wrist.copy(wrist);
      last.sleeve.copy(upper.quaternion);
    }
  }
}

it.each([30,60,120])('keeps both camp elbows clear of the torso through bound, jump and sprint transitions at %i Hz',hz=>{
  for(const cls of CLASS_IDS) {
    const s=new Soldier(1,'',0,cls);
    s.state='alive';
    const rig=new ArmReview(s,null,false),dt=1/hz;
    const pose={dt,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
    const m=new MovementActions(), q={stepX:0,stepZ:0,velX:0,velZ:0};
    for(const [right,forward,speed] of [[0,1,0],[0,-1,0],[-1,0,4.6],[1,1,7.7]]) {
      m.reset(s.gait);
      for(let i=-hz/2;i<1.5*hz;i++) {
        const t=i*dt;
        s.gait.begin(s);
        if(i===0)m.start(s.yaw,right,forward);
        q.stepX=0;
        q.stepZ=speed*dt*(t<1.26?-1:1);
        m.blend(q,s.gait,s.yaw,dt);
        s.pos.x+=q.stepX;
        s.pos.z+=q.stepZ;
        s.pos.y=Math.max(0,(t-.49)*(5.5-8.5*(t-.49)));
        s.airborne=s.pos.y>0;
        s.gait.finish(s,dt);
        s.sprinting=s.gait.speed>5.5;
        pose.move=damp(pose.move,Math.min(1,s.gait.speed/3.4),15,dt);
        pose.t+=dt;
        rig.update(s,pose);
        rig.relax(s,pose.t,dt,pose.move,'idle',false,false,pose.ground);
        rig.sample(dt,pose.t===dt);
      }
    }
    expect(rig.error,cls).toBeLessThan(1e-6);
    expect(rig.minClearance,cls).toBeGreaterThan(.015);
    expect(rig.minBend,cls).toBeGreaterThan(.48);
    expect(rig.maxBend,cls).toBeLessThan(2.1);
    expect(rig.wristSpeed,cls).toBeLessThan(7);
    expect(rig.elbowSpeed,cls).toBeLessThan(8);
    expect(rig.turnSpeed,cls).toBeLessThan(32);
    rig.dispose();
  }
});
