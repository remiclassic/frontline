import {expect,it} from 'vitest';
import {Quaternion,Vector3} from 'three/webgpu';
import {CLASS_IDS,type ClassId} from '../src/config';
import {ContactMeter} from '../src/dev/MotionMonitor';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {Soldier} from '../src/sim/Soldier';
import {CampRig} from '../src/warcamp/CampActor';

function actor(cls:ClassId){
  const s=new Soldier(0,'',0,cls);
  s.state='alive';
  s.isPlayer=true;
  const input={dt:1/60,t:0,lie:0,prone:0,crouch:0,move:0,kick:0,reviving:false,
    poise:1,aim:0,ground:()=>0};
  return {s,input};
}

it.each(CLASS_IDS)('%s looks and reaches in the wardrobe without snapping an elbow or sliding a boot',cls=>{
  const {s,input}=actor(cls);
  const rig=new CampRig(s,null,false,true);
  const {armU,paws,spine,head}=rig.joints;
  const elbows=armU.map(()=>new Quaternion());
  const wrists=paws.map(()=>new Vector3()),feet=rig.boot.map(()=>new Vector3());
  const v=new Vector3(), start=new Quaternion(),q=new Quaternion();
  let reach=0,turn=0,slip=0,arc=0;
  for(let n=0;n<=210;n++){
    input.t=n*input.dt;
    rig.update(s,input);
    rig.preview(input.t,input.dt,false);
    rig.root.updateMatrixWorld(true);
    head.getWorldQuaternion(q);
    if(!n)start.copy(q);
    turn=Math.max(turn,start.angleTo(q));
    for(let i=0;i<2;i++){
      rig.boot[i].getWorldPosition(v);
      if(!n)feet[i].copy(v);
      slip=Math.max(slip,feet[i].distanceTo(v));
      // Measure the actual glove relative to the coat, excluding whole-body lean.
      spine.worldToLocal(paws[i].mesh.getWorldPosition(v));
      if(!n)wrists[i].copy(v);
      reach=Math.max(reach,wrists[i].distanceTo(v));
      if(n)arc=Math.max(arc,elbows[i].angleTo(armU[i].quaternion));
      elbows[i].copy(armU[i].quaternion);
    }
  }
  rig.dispose();
  expect(reach).toBeGreaterThan(.14);
  expect(turn).toBeGreaterThan(.12);
  expect(arc).toBeLessThan(.36);
  expect(slip).toBeLessThan(.001);
});

it('opposes shoulders and hips before settling into a constrained field pose at different update rates',()=>{
  for(const hz of [30,60,120]){
    const {s,input}=actor('leader');
    const rig=new CharacterRig(s,null),meter=new ContactMeter();
    const {hips,spine}=rig.joints;
    input.dt=1/hz;
    let left=0,right=0,opposition=0;
    for(let n=0;n<=hz*3;n++){
      input.t=n*input.dt;
      input.aim=Number(n>=2*hz);
      rig.update(s,input);
      meter.sample(rig,s,input.dt,input);
      const x=hips.position.x;
      left=Math.min(x,left);
      right=Math.max(x,right);
      if(hips.rotation.z*(hips.rotation.z+spine.rotation.z)<0)
        opposition=Math.max(opposition,Math.abs(spine.rotation.z));
    }
    expect(right-left).toBeGreaterThan(.105);
    expect(opposition).toBeGreaterThan(.12);
    expect(Math.abs(hips.position.x)).toBeLessThan(.012);
    expect(meter.gripPeak).toBeLessThan(3);
    rig.disposeCape();
  }
});
