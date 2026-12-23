import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { damp } from '../src/core/math';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { integrateStride } from '../src/sim/FootMotion';
import { MovementActions } from '../src/sim/MovementActions';
import { Soldier } from '../src/sim/Soldier';

class MovingRig extends CharacterRig {
  get knees() { return this.legL; }
  get thighs() { return this.legU; }
  reachError(i:number) {
    return this.hand[i].distanceTo(this.armU[i].position)-this.figure!.arm-this.figure!.fore;
  }
}

// Measure the solved meshes in character space, including the transition
// frames. A stable root or sensible IK targets alone can conceal a limb flip.
it.each([30,60,120])('keeps limbs continuous on a reversal, running landing and sprint exit at %i Hz',hz=>{
  const dt=1/hz;
  for(const cls of CLASS_IDS) {
    const s=new Soldier(1,'',0,cls);
    s.state='alive';
    s.isPlayer=true;
    const rig=new MovingRig(s,null);
    const input={dt,t:0,move:0,crouch:0,prone:0,kick:0,lie:0,reviving:false,ground:()=>0};
    const actions=new MovementActions(), velocity={velX:0,velZ:0,stepX:0,stepZ:0};
    const boot=[new Vector3(),new Vector3()], knee=[new Vector3(),new Vector3()];
    const thigh=[new Quaternion(),new Quaternion()];
    const v=new Vector3(), q=new Quaternion();
    let bootStep=0,kneeStep=0,hipAngle=0,ground=0,gap=1,reach=-1,landings=0;
    function segment(seconds:number,x:number,z:number,jump=false) {
      for(let n=1;n<=Math.round(hz*seconds);n++){
        const t=n*dt;
        integrateStride(velocity,x,z,18,dt);
        s.gait.begin(s);
        actions.blend(velocity,s.gait,s.yaw,dt);
        s.pos.x+=velocity.stepX;
        s.pos.z+=velocity.stepZ;
        s.pos.y=jump?Math.max(0,t*(5.5-8.5*t)):0;
        s.airborne=s.pos.y>0;
        s.gait.finish(s,dt);
        s.sprinting=s.gait.speed>5.5;
        input.t+=dt;
        input.move=damp(input.move,Math.min(1,s.gait.speed/3.4),15,dt);
        rig.update(s,input);
        rig.root.updateMatrixWorld(true);
        if(s.gait.landingTime===0)landings++;
        for(let i=0;i<2;i++){
          rig.boot[i].getWorldPosition(v);
          if(input.t>dt)bootStep=Math.max(bootStep,v.distanceTo(boot[i]));
          boot[i].copy(v);
          rig.knees[i].getWorldPosition(v);
          if(input.t>dt)kneeStep=Math.max(kneeStep,v.distanceTo(knee[i]));
          knee[i].copy(v);
          rig.thighs[i].getWorldQuaternion(q);
          if(input.t>dt)hipAngle=Math.max(hipAngle,q.angleTo(thigh[i]));
          thigh[i].copy(q);
          if(s.airborne)reach=Math.max(reach,rig.reachError(i));
          if(s.gait.mode==='land') {
            v.set(0,0,-.15).applyMatrix4(rig.boot[i].matrixWorld);
            ground=Math.max(ground,-v.y);
          }
        }
        gap=Math.min(gap,knee[0].distanceTo(knee[1]));
      }
    }
    segment(.2,0,0);
    segment(.8,4.6,0);
    segment(.7,-4.6,0);
    segment(.97,-4.6,0,true);
    segment(.6,0,-5.1);
    segment(1,0,-5.1,true);
    segment(.55,0,-7.7);
    actions.start(0,0,1);
    segment(.9,0,-7.7);
    segment(.4,0,0);
    expect(landings,cls).toBe(2);
    expect(reach,cls).toBeLessThan(0);
    expect(ground,cls).toBeLessThan(.01);
    expect(gap,cls).toBeGreaterThan(.115);
    expect(bootStep,cls).toBeLessThan(12*dt+.04);
    expect(kneeStep,cls).toBeLessThan(12*dt+.04);
    expect(hipAngle,cls).toBeLessThan(32*dt+.23);
  }
});
