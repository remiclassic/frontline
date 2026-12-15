import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { characterKit, characterLabel } from '../src/render/creatures/Species';
import { tailSections } from '../src/render/creatures/Tails';
import { Soldier } from '../src/sim/Soldier';

function swimmer(cls:ClassId,hz:number){
  const s=new Soldier(3,'Swimmer',0,cls);
  s.state='alive';
  const rig=new CharacterRig(s,null);
  const dt=1/hz,input={dt,t:0,move:0,prone:0,crouch:0,lie:0,reviving:false,kick:0,ground:()=>0};
  function advance(speed:number,wet=true,side=0){
    s.gait.begin(s);
    s.swimming=wet;
    s.pos.z-=speed*dt;
    s.pos.x+=side*dt;
    s.gait.finish(s,dt);
    s.speed=s.gait.speed;
    input.t+=dt;
    input.move=Math.min(1,s.speed/3.4);
    // Measure in actor space, independent of horizontal translation.
    rig.update(s,input);
    rig.root.updateMatrixWorld(true);
  }
  return {s,rig,advance};
}

it('holds the shoulder line at the surface and rolls toward the recovering arm',()=>{
  for(const cls of CLASS_IDS){
    const {rig,advance,s}=swimmer(cls,60);
    const {hips,head,armU}=rig.joints;
    const left=new Vector3(),right=new Vector3(),axis=new Vector3();
    let low=Infinity,high=-Infinity,roll=0,depth=0,forward=-Infinity;
    for(let i=0;i<170;i++){
      advance(2.9);
      if(i<60)continue;
      armU[0].getWorldPosition(left);
      armU[1].getWorldPosition(right);
      const level=(left.y+right.y)*.5;
      low=Math.min(low,level);
      high=Math.max(high,level);
      roll+=(left.y-right.y)*-Math.sin(s.gait.strokePhase+s.id+.62);
      depth=Math.max(depth,level-hips.position.y);
      forward=Math.max(forward,axis.set(0,0,-1).transformDirection(head.matrixWorld).z);
    }
    expect(low,cls).toBeGreaterThan(1.105);
    expect(high,cls).toBeLessThan(1.175);
    expect(roll/110,cls).toBeGreaterThan(.055);
    expect(depth,cls).toBeLessThan(.19);
    expect(forward,cls).toBeLessThan(-.77);
    rig.disposeCape();
  }
});

it('trails the ankle behind the thigh through six alternating kicks per arm cycle',()=>{
  for(const cls of CLASS_IDS){
    const {rig,advance,s}=swimmer(cls,60);
    const {legU,legL}=rig.joints;
    for(let i=0;i<72;i++)advance(2.9);
    const start=s.gait.strokePhase;
    const knee=new Vector3(),ankle=new Vector3(),hip=new Vector3(),toe=new Vector3();
    let low=Infinity,high=-Infinity,gap=Infinity,trail=Infinity;
    let thighDepth=-Infinity,footDepth=-Infinity,kneeBeat=0,footBeat=0;
    let crossings=0,last=0;
    while(s.gait.strokePhase-start<Math.PI*2){
      advance(2.9);
      let difference=0;
      for(let i=0;i<2;i++){
        legU[i].getWorldPosition(hip);
        legL[i].getWorldPosition(knee);
        ankle.set(0,.072,0).applyMatrix4(rig.boot[i].matrixWorld);
        toe.set(0,0,-1).transformDirection(rig.boot[i].matrixWorld);
        low=Math.min(low,-legL[i].rotation.x);
        high=Math.max(high,-legL[i].rotation.x);
        trail=Math.min(trail,toe.z);
        gap=Math.min(gap,ankle.z-hip.z);
        if(!i && hip.y-knee.y>thighDepth){
          thighDepth=hip.y-knee.y;
          kneeBeat=s.gait.strokePhase;
        }
        if(!i && hip.y-ankle.y>footDepth){
          footDepth=hip.y-ankle.y;
          footBeat=s.gait.strokePhase;
        }
        difference+=(i?-1:1)*ankle.y;
      }
      if(last*difference<0)crossings++;
      last=difference;
    }
    expect(crossings,cls).toBe(6);
    expect(low,cls).toBeGreaterThan(.055);
    expect(high,cls).toBeGreaterThan(.4);
    expect(high,cls).toBeLessThan(.57);
    expect(trail,cls).toBeGreaterThan(.48);
    expect(gap,cls).toBeGreaterThan(.53);
    // Three downbeats per leg. Compare cyclic phase so a peak on either
    // side of the loop still records a positive lag.
    const lag=3*(footBeat-kneeBeat);
    expect(Math.atan2(Math.sin(lag),Math.cos(lag)),cls).toBeGreaterThan(.12);
    rig.disposeCape();
  }
});

it('sculls when moving backward or sideways, blending into the crawl on a diagonal',()=>{
  const {rig,advance}=swimmer('scout',60);
  const {head,hips}=rig.joints;
  const v=new Vector3();
  function reach(forward:number,side:number){
    for(let i=0;i<85;i++)advance(forward,true,side);
    return hips.position.z-head.getWorldPosition(v).z;
  }
  const back=reach(-2,0),side=reach(0,2),diagonal=reach(2,2),forward=reach(2,0);
  expect(Math.max(back,side)).toBeLessThan(.13);
  expect(diagonal).toBeGreaterThan(.3);
  expect(forward).toBeGreaterThan(diagonal+.02);
  rig.disposeCape();
});

it.each([30,60,120])('trails the tail and cape in the wake without lifting the brush above the swimmer at %i Hz',hz=>{
  for(const id of ['fox','squirrel','beaver','otter'] as const){
    const {rig,advance}=swimmer(characterLabel(id).cls,hz);
    const kit=characterKit(id,0),last=kit.tail.length-1;
    const base=rig.root.getObjectByProperty('geometry',kit.tail[0])!;
    const tip=rig.root.getObjectByProperty('geometry',kit.tail[last])!;
    const panel=rig.root.getObjectByName('Flowing train')!;
    const anchor=rig.root.getObjectByProperty('geometry',kit.cape[0])!;
    const [y,z]=tailSections(id,last).at(-1)!;
    const edge=new Vector3(),root=new Vector3();
    let pitch=0,drop=0,length=Infinity,reach=Infinity;
    for(let n=0;n<175*hz/60;n++){
      advance(2.3);
      if(n<75*hz/60)continue;
      edge.set(0,y,z).applyMatrix4(tip.matrixWorld).sub(base.getWorldPosition(root));
      length=Math.min(length,edge.z);
      pitch=Math.max(pitch,Math.abs(edge.y));
      edge.set(0,-kit.capeDrop,0).applyMatrix4(panel.matrixWorld).sub(anchor.getWorldPosition(root));
      drop=Math.max(drop,Math.abs(edge.y));
      reach=Math.min(reach,edge.z);
    }
    expect(length,id).toBeGreaterThan(.7);
    expect(pitch,id).toBeLessThan(.22);
    expect(drop,id).toBeLessThan(.21);
    expect(reach,id).toBeGreaterThan(.46);
    rig.disposeCape();
  }
});

it.each([30,60,120])('blends the shore stride, treading and forward swim at %i Hz',hz=>{
  for(const cls of ['scout','support'] as const){
    const {rig,advance}=swimmer(cls,hz);
    const {hips,legL,armU}=rig.joints;
    const joints=[hips,...legL,...rig.boot];
    const last=joints.map(()=>new Vector3());
    const v=new Vector3(),r=new Vector3();
    let frames=0,travel=0,vertical=Infinity,contacts=0;
    for(const [seconds,speed,wet] of [[.5,1.5,false],[1,3,true],[1.4,0,true],[1,2.5,true],[.8,1.5,false]] as const){
      for(let n=0;n<seconds*hz;n++){
        advance(speed,wet);
        for(let i=0;i<joints.length;i++){
          joints[i].getWorldPosition(v);
          if(frames)travel=Math.max(travel,last[i].distanceTo(v));
          last[i].copy(v);
        }
        if(!speed&&n>hz){
          const level=(armU[0].getWorldPosition(v).y+armU[1].getWorldPosition(r).y)*.5;
          vertical=Math.min(vertical,level-hips.position.y);
        }
        if(wet&&rig.support.some(f=>f.planted))contacts++;
        frames++;
      }
    }
    expect(contacts,cls).toBe(0);
    expect(vertical,cls).toBeGreaterThan(.365);
    expect(travel*hz,cls).toBeLessThan(11);
    expect(rig.support.some(f=>f.planted),cls).toBe(true);
    rig.disposeCape();
  }
});
