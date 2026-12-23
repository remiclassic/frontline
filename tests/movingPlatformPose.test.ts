import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import type { RigInput } from '../src/render/SoldierRig';
import { Soldier } from '../src/sim/Soldier';

const up=new Vector3(0,1,0);
class RiderRig extends CharacterRig {
  get pelvis() { return this.hips.position.y; }
}

function actor(platform?:Vector3) {
  const s=new Soldier(3,'Rider',0,'rifleman');
  s.state='alive';
  const rig=new RiderRig(s,null);
  const input:RigInput={dt:1/60,t:0,move:0,lie:0,crouch:0,prone:0,reviving:false,kick:0,
    platform,ground:platform ? ()=>{throw Error('Probed terrain beneath a rider');} : ()=>0};
  const loc=new Vector3(2,0,3);
  function step(dz=0, yaw=0) {
    loc.z+=dz;
    input.platformYaw=yaw;
    s.yaw=yaw;
    s.pos.copy(loc).applyAxisAngle(up,yaw);
    if(input.platform) s.pos.add(input.platform);
    s.gait.step(s,input.dt,dz*Math.sin(yaw),dz*Math.cos(yaw),0);
    input.move=Math.min(1,s.gait.speed/4);
    input.t+=input.dt;
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=yaw;
    rig.update(s,input);
    rig.root.updateMatrixWorld(true);
  }
  const sole=(i:number)=>new Vector3(0,0,-.13).applyMatrix4(rig.boot[i].matrixWorld);
  return {rig,input,step,sole,loc};
}

describe('Colossus passenger foot placement',()=>{
  it('keeps both rendered soles fixed to an ascending and turning palm',()=>{
    const palm=new Vector3(-200,35,0), rider=actor(palm);
    rider.step();
    const start=[0,1].map(i=>rider.sole(i).sub(palm));
    for(let n=1;n<=120;n++) {
      palm.add(new Vector3(.12,.29,-.08));
      const yaw=n*.027;
      rider.step(0,yaw);
      for(let i=0;i<2;i++) {
        expect(rider.rig.support[i].planted).toBe(true);
        const boot=rider.sole(i).sub(palm).applyAxisAngle(up,-yaw);
        expect(boot.distanceTo(start[i])).toBeLessThan(.001);
      }
    }
  });

  it('matches the level-ground stride and pelvis through fast transport and stops',()=>{
    const deck=new Vector3(), rider=actor(deck), control=actor();
    let swings=0;
    for(let n=0;n<180;n++) {
      deck.set(100+.85*n,70+4*Math.sin(n*.055),20+.18*n);
      const dz=n>=15 && n<135 ? -.06 : 0;
      rider.step(dz);
      control.step(dz);
      expect(rider.rig.pelvis).toBeCloseTo(control.rig.pelvis,7);
      for(let i=0;i<2;i++) {
        const foot=rider.rig.support[i];
        if(!foot.planted) swings++;
        expect(foot.planted).toBe(control.rig.support[i].planted);
        expect(rider.sole(i).sub(deck).distanceTo(control.sole(i))).toBeLessThan(.001);
      }
    }
    expect(swings).toBeGreaterThan(70);
  });

  it('releases old contacts on a palm-to-deck transfer and a short step ashore',()=>{
    const rider=actor(new Vector3(0,.5,0));
    rider.step();
    rider.input.onDeck=true;
    rider.loc.x+=.6;
    rider.step();
    rider.input.onDeck=false;
    rider.input.platform=new Vector3(.1,.25,0);
    rider.step();
    expect(rider.sole(0).y).toBeCloseTo(.25,3);
    rider.input.platform=undefined;
    rider.input.ground=()=>0;
    rider.step();
    for(let i=0;i<2;i++) {
      expect(rider.rig.support[i].planted).toBe(true);
      expect(rider.sole(i).y).toBeCloseTo(0,3);
    }
  });
});
