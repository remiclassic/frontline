import {expect,it} from 'vitest';
import {Quaternion,Vector3} from 'three/webgpu';
import {CLASS_IDS,type ClassId} from '../src/config';
import {FIGURE} from '../src/render/creatures/Figure';
import {characterKit} from '../src/render/creatures/Species';
import {expressiveHead} from '../src/render/creatures/Faces';
import {IdleVariation} from '../src/render/creatures/MotionStyle';
import {Soldier} from '../src/sim/Soldier';
import {CampRig} from '../src/warcamp/CampActor';
import {SOCIAL_EMOTES,SocialPose,sampleFieldSignal,type Emote} from '../src/warcamp/Emotes';

function create(cls:ClassId,hz=60) {
  const s=new Soldier(5,'',0,cls);
  s.state='alive';
  const rig=new CampRig(s,null,false,true);
  rig.quiet=true;
  const I={dt:1/hz,t:9,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
  const step=(action:Emote,age:number)=>{
    I.t+=I.dt;
    s.gait.begin(s);s.gait.finish(s,I.dt);
    rig.update(s,I);
    rig.relax(s,I.t,I.dt,0,action,false,false,I.ground,age);
    rig.root.updateMatrixWorld(true);
  };
  const play=(action:Emote,seconds:number)=>{
    for(let i=1;i<=Math.round(seconds*hz);i++)step(action,i/hz);
  };
  play('idle',.4);
  return {rig,step,play};
}

it('retargets distinct thumbs-up, wave, salute and point shapes to each build',()=>{
  for(const cls of CLASS_IDS) {
    const {rig,play,step}=create(cls);
    const {paws,spine}=rig.joints;
    const right=paws[1];
    const tip=(i:number)=>spine.worldToLocal(right.fingers[i].children[0].localToWorld(new Vector3(0,0,-.036)));
    const wrist=()=>spine.worldToLocal(right.mesh.getWorldPosition(new Vector3()));
    play('approval',.86);
    expect(tip(4).y-tip(0).y,cls).toBeGreaterThan(.035);
    for(let frame=1;frame<=105;frame++){
      step('wave',frame/60);
      if(frame<36)continue;
      const local=spine.matrixWorld.clone().invert().multiply(right.mesh.matrixWorld);
      const palm=new Vector3(-1,0,0).transformDirection(local);
      expect(palm.z,cls).toBeLessThan(-.9);
      expect(tip(4).x,cls).toBeLessThan(wrist().x-.03);
      expect(tip(1).y-wrist().y,cls).toBeGreaterThan(.08);
    }
    play('point',.86);
    expect(tip(1).z-tip(0).z,cls).toBeGreaterThan(.055);
    play('salute',.86);
    expect(wrist().x-tip(1).x,cls).toBeGreaterThan(.067);
    play('shrug',.86);
    for(const [i,paw] of paws.entries()){
      const normal=new Vector3(i?-1:1,0,0).applyQuaternion(paw.mesh.getWorldQuaternion(new Quaternion()));
      expect(normal.y,cls).toBeGreaterThan(.83);
    }
    rig.dispose();
  }
});

it('keeps the glove tips close at clap contact across the roster',()=>{
  for(const cls of CLASS_IDS){
    const {rig,step}=create(cls);
    const {paws,spine}=rig.joints;
    const vertex=new Vector3();
    let min=Infinity;
    for(let i=1;i<84;i++){
      step('clap',i/60);
      if(i<24||Math.abs(rig.joints.hands[1].x)>.105)continue;
      for(const [index,{mesh:hand}] of paws.entries()){
        const local=spine.matrixWorld.clone().invert().multiply(hand.matrixWorld);
        for(let v=0;v<hand.geometry.attributes.position.count;v++){
          hand.getVertexPosition(v,vertex);
          min=Math.min(min,vertex.applyMatrix4(local).x*(index?1:-1));
        }
      }
    }
    expect.soft(min,cls).toBeGreaterThan(-.002);
    expect.soft(min,cls).toBeLessThan(.008);
    rig.dispose();
  }
});

it('hands off a cancelled gesture without an instant wrist or digit change',()=>{
  const {rig,play,step}=create('leader');
  const hand=rig.joints.paws[1];
  play('approval',.76);
  const before=hand.mesh.getWorldQuaternion(new Quaternion());
  const curl=hand.fingers[0].quaternion.clone();
  step('idle',0);
  expect(before.angleTo(hand.mesh.getWorldQuaternion(new Quaternion()))).toBeLessThan(.73);
  expect(curl.angleTo(hand.fingers[0].quaternion)).toBeLessThan(.5);
  play('idle',.5);
  expect(hand.fingers[0].rotation.y).toBeCloseTo(.261,2);
  rig.dispose();
});

it('preserves boot contact under the expressive load and releases each one-shot before it expires',()=>{
  const {rig,step}=create('medic');
  for(const {id,duration} of SOCIAL_EMOTES) {
    if(!Number.isFinite(duration))continue;
    let slip=0;
    for(let i=0;i<Math.ceil(duration*60);i++) {
      step(id,i/60);
      for(const [j,boot] of rig.boot.entries()) {
        slip=Math.max(slip,boot.getWorldPosition(new Vector3()).distanceTo(rig.support[j].world));
      }
    }
    expect(slip,id).toBeLessThan(.001);
    expect(rig.joints.hands[1].y,id).toBeLessThan(.1);
  }
  rig.dispose();
});

it('samples the same authored events at 30, 60 and 120 Hz, including reduced motion',()=>{
  for(const {id} of SOCIAL_EMOTES) {
    for(const reduced of [true,false]){
      const samples=[30,60,120].map(hz=>{
        const pose=new SocialPose();
        for(let i=1;i<=hz;i++)pose.update('fox',id,i/hz,1/hz,reduced);
        return pose;
      });
      expect(samples[0].right.distanceTo(samples[2].right),id).toBeLessThan(1e-6);
      expect(Math.abs(samples[0].lean-samples[2].lean),id).toBeLessThan(.035);
      expect(Math.abs(samples[0].tilt-samples[2].tilt),id).toBeLessThan(.02);
    }
  }
});

it('fits each signal to the free arm while preserving its reach budget',()=>{
  const out=new Vector3();
  for(const f of Object.values(FIGURE)){
    const shoulder=new Vector3(-f.shoulder,.47*f.torso,0);
    for(const action of ['wave','point','cheer','signal'] as const){
      for(let i=0;i<=120;i++){
        sampleFieldSignal(out,f,action,i/60);
        expect(out.distanceTo(shoulder)).toBeLessThan(f.arm+f.fore-.003);
      }
    }
  }
});

it('stages the ear perk before the head turns and lets the tail finish it',()=>{
  const scout=new IdleVariation(),heavy=new IdleVariation();
  for(let i=0;i<=15;i++)scout.step('rabbit',0,i/120,1/120,1);
  expect(scout.perk).toBeLessThan(-.05);
  expect(scout.tilt).toBe(0);
  for(let i=16;i<=100;i++){
    scout.step('rabbit',0,i/120,1/120,1);
    heavy.step('badger',0,i/120,1/120,1);
  }
  expect(scout.tilt).toBeLessThan(-.08);
  expect(heavy.tilt).toBeGreaterThan(0);
  expect(scout.swish).toBeLessThan(-.04);
  for(let i=101;i<=240;i++)scout.step('rabbit',0,i/120,1/120,0);
  expect(Math.abs(scout.swish)+Math.abs(scout.tilt)+Math.abs(scout.perk)).toBeLessThan(.001);
});

it('opens the jaw at a laugh without separating seams or animating the eyes, goggles or antlers',()=>{
  for(const cls of CLASS_IDS){
    const {rig,play}=create(cls);
    const {head}=rig.joints;
    const id=rig.character,actor=head.geometry;
    const neutral=expressiveHead(id,characterKit(id,0).head).skull;
    expect(actor.attributes.position).toBe(neutral.attributes.position);
    expect(neutral.morphAttributes.position).toBeUndefined();
    play('laugh',.62);
    expect(head.morphTargetInfluences![0]).toBeGreaterThan(.58);
    const marks=new Map<string,Vector3>();
    let distance=0,separation=0;
    const atRest=new Vector3(),atPeak=new Vector3();
    for(let i=0;i<actor.attributes.position.count;i++){
      atRest.fromBufferAttribute(actor.attributes.position,i);
      head.getVertexPosition(i,atPeak);
      const key=atRest.toArray().join(',');
      if(marks.has(key))separation=Math.max(separation,atPeak.distanceTo(marks.get(key)!));
      else marks.set(key,atPeak.clone());
      if(atRest.y>.16)separation=Math.max(separation,atPeak.distanceTo(atRest));
      distance=Math.max(distance,atPeak.distanceTo(atRest));
    }
    expect(separation,id).toBeLessThan(1e-6);
    expect(distance,id).toBeGreaterThan(id==='owl'?.006:.017);
    expect(distance,id).toBeLessThan(.033);
    rig.setLod(1);play('talk',.45);
    expect(head.geometry.morphAttributes.position).toBeUndefined();
    rig.setLod(0);play('talk',.4);
    expect(head.geometry).toBe(actor);
    expect(head.morphTargetInfluences![0]).toBeGreaterThan(.05);
    play('idle',.6);
    expect(head.morphTargetInfluences![0]).toBeLessThan(.001);
    rig.dispose();
  }
});
