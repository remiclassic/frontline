import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { damp, TAU } from '../src/core/math';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

const surface=1.14;

function fixture(cls:ClassId,hz:number){
  const s=new Soldier(3,'Swimmer',0,cls);
  s.state='alive';
  const rig=new CharacterRig(s,null),dt=1/hz;
  const input={dt,t:1,move:0,prone:0,crouch:0,lie:0,reviving:false,kick:0,ground:()=>0};
  function step(wet:boolean){
    s.gait.begin(s);
    s.swimming=wet;
    s.pos.z-=3.06*dt;
    s.gait.finish(s,dt);
    s.speed=s.gait.speed;
    input.move=damp(input.move,Math.min(1,s.speed/3.4),15,dt);
    input.t+=dt;
    // Leave the root at the origin so only the solved stroke is measured.
    rig.update(s,input);
    rig.root.updateMatrixWorld(true);
  }
  return {rig,s,step};
}

it('puts alternating palms on the water at the stroke event, then leads recovery with the elbow',()=>{
  const wrist=new Vector3(),elbow=new Vector3(),shoulder=new Vector3(),other=new Vector3();
  const palm=new Vector3(),fingers=new Vector3(),target=new Vector3();
  for(const cls of CLASS_IDS){
    const {rig,s,step}=fixture(cls,60);
    const {paws,armU,armL,hands,spine}=rig.joints;
    const entries:number[]=[];
    let flex=0,error=0,entryCurl=0,recoveryCurl=Infinity,pairs=0,depth=0;
    for(let frame=0;frame<240;frame++){
      step(true);
      if(frame<60)continue;
      for(let i=0;i<2;i++){
        const paw=paws[i],phase=((s.gait.strokePhase+s.id+i*Math.PI)/TAU)%1;
        paw.mesh.getWorldPosition(wrist);
        armL[i].getWorldPosition(elbow);
        armU[i].getWorldPosition(shoulder);
        const curl=Math.abs(paw.fingers[1].rotation.y);
        const fingerDirection=fingers.set(0,0,-1).transformDirection(paw.mesh.matrixWorld);
        flex=Math.max(flex,fingerDirection.angleTo(target.subVectors(wrist,elbow)));
        error=Math.max(error,target.copy(hands[i]).applyMatrix4(spine.matrixWorld).distanceTo(wrist));
        if(s.gait.stroke===i){
          entries.push(i);
          entryCurl=Math.max(entryCurl,curl);
          const normal=palm.set(i?-1:1,0,0).transformDirection(paw.mesh.matrixWorld);
          paws[1-i].mesh.getWorldPosition(other);
          expect(Math.abs(wrist.y-surface),cls).toBeLessThan(.035);
          expect(normal.y,cls).toBeLessThan(-.9);
          expect(shoulder.z-wrist.z,cls).toBeGreaterThan(.425);
          expect(other.z-wrist.z,cls).toBeGreaterThan(.78);
        }
        if(phase>.20&&phase<.32)depth=Math.max(depth,surface-wrist.y);
        if(phase>.63&&phase<.75){
          recoveryCurl=Math.min(recoveryCurl,curl);
          expect(wrist.y,cls).toBeGreaterThan(surface+.065);
          expect(elbow.y-wrist.y,cls).toBeGreaterThan(.08);
          pairs++;
        }
      }
    }
    expect(entries.length,cls).toBeGreaterThanOrEqual(4);
    expect(entries.every((side,i)=>!i||entries[i-1]!==side),cls).toBe(true);
    expect(pairs,cls).toBeGreaterThan(20);
    expect(recoveryCurl-entryCurl,cls).toBeGreaterThan(.15);
    expect(depth,cls).toBeGreaterThan(.36);
    expect(error,cls).toBeLessThan(.003);
    expect(flex,cls).toBeLessThan(.39);
    rig.disposeCape();
  }
});

it.each([30,60,120])('limits wrist turns and hand travel entering and leaving water at %i Hz',hz=>{
  for(const cls of ['scout','support','leader'] as const){
    const {rig,step}=fixture(cls,hz);
    const {paws}=rig.joints;
    const last=paws.map(()=>({position:new Vector3(),rotation:new Quaternion()}));
    const v=new Vector3(),q=new Quaternion();
    let entry=0,turn=0,speed=0;
    for(let n=-hz/2;n<5*hz;n++){
      step(n>=0 && n<4.4*hz);
      for(let i=0;i<2;i++){
        const hand=paws[i].mesh;
        hand.getWorldPosition(v);hand.getWorldQuaternion(q);
        if(n>=0){
          const travel=last[i].position.distanceTo(v);
          if(n===0)entry=Math.max(entry,travel);
          speed=Math.max(speed,travel*hz);
          turn=Math.max(turn,last[i].rotation.angleTo(q)*hz);
        }
        last[i].position.copy(v);last[i].rotation.copy(q);
      }
    }
    expect(entry*hz,cls).toBeLessThan(4);
    expect(speed,cls).toBeLessThan(7.5);
    expect(turn,cls).toBeLessThan(26);
    rig.disposeCape();
  }
});
