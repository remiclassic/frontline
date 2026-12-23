import { expect, it } from 'vitest';
import { Scene, Vector3, type Object3D } from 'three/webgpu';
import { CreatureRide } from '../src/dev/CreatureRide';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { CLASS_IDS } from '../src/config';
import { Soldier } from '../src/sim/Soldier';

it('holds the seat, grips and stirrups on the moving saddle for every playable body',()=>{
  for(const cls of CLASS_IDS) {
    const scene=new Scene(),ride=new CreatureRide(scene);
    const s=new Soldier(8,'',0,cls);
    s.state='alive';s.isPlayer=true;
    const rig=new CharacterRig(s,null),saddle=scene.getObjectByName('Pack saddle')!;
    scene.add(rig.root);
    const pose={dt:1/30,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
    let error=0,lowest=Infinity,highest=0;
    for(let i=0;i<100;i++) {
      pose.t+=pose.dt;
      ride.update(pose.dt,s,rig,pose);
      rig.update(s,pose);
      scene.updateMatrixWorld(true);
      const j=rig.joints;
      const hips=j.hips.getWorldPosition(new Vector3());
      lowest=Math.min(lowest,hips.y);
      highest=Math.max(highest,hips.y);
      error=Math.max(error,saddle.worldToLocal(hips).distanceTo(new Vector3(0,.5,0)));
      for(let k=0;k<2;k++) {
        const side=k?1:-1;
        const grip=new Vector3(0,-FIGURE[rig.character].fore,0).applyMatrix4(j.armL[k].matrixWorld);
        const sole=rig.boot[k].getWorldPosition(new Vector3());
        error=Math.max(error,saddle.worldToLocal(grip).distanceTo(new Vector3(side*.18,.83,-.42)),
          saddle.worldToLocal(sole).distanceTo(new Vector3(side*.42,.03,-.2)));
      }
    }
    expect(s.gait.mode).toBe('seated');
    expect(error,cls).toBeLessThan(.003);
    expect(highest-lowest).toBeGreaterThan(.05);
    expect(scene.getObjectByName('Hunt signals')).toBeUndefined();
    ride.dispose();
    expect(s.vehicle).toBeNull();
    expect(scene.children).toHaveLength(1);
    rig.disposeCape();
  }
});

it.each([20,60,120])('advances four paws against the travelled distance at %i Hz',hz=>{
  const scene=new Scene(),ride=new CreatureRide(scene);
  const s=new Soldier(8,'',0,'leader');
  s.state='alive';
  const rig=new CharacterRig(s,null);
  const pose={dt:1/hz,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
  const paws:Object3D[]=[];
  scene.traverse(o=>{if(o.name==='Foot')paws.push(o);});
  expect(paws).toHaveLength(4);
  const previous=paws.map(()=>new Vector3()),contacts=paws.map(()=>0);
  let maxSlip=0;
  for(let i=0;i<hz*4;i++){
    ride.update(pose.dt,s,rig,pose);
    for(let k=0;k<4;k++){
      const sole=paws[k].getWorldPosition(new Vector3());
      sole.z-=ride.distance;
      if(i>hz&&sole.y<1e-6&&previous[k].y<1e-6){
        maxSlip=Math.max(maxSlip,sole.distanceTo(previous[k]));
        contacts[k]++;
      }
      previous[k].copy(sole);
    }
  }
  expect(ride.distance).toBeCloseTo(1.58*4-.68*Math.sin(4),7);
  expect(Math.min(...contacts)).toBeGreaterThan(.75*hz);
  expect(maxSlip).toBeLessThan(.002);
  ride.dispose();rig.disposeCape();
});
