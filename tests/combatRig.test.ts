import {expect,it} from 'vitest';
import {Matrix4,Mesh,Vector3} from 'three/webgpu';
import {CLASS_IDS,type ClassId,WEAPONS} from '../src/config';
import {damp} from '../src/core/math';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import type {RigInput} from '../src/render/SoldierRig';
import {FootShadows} from '../src/render/FootShadows';
import {Soldier} from '../src/sim/Soldier';

class CombatRig extends CharacterRig {
  get held(){return this.gun;}
  gripError(){
    const v=new Vector3(), p=new Vector3();
    return Math.max(...this.armL.map((o,i)=>{
      v.set(0,-this.figure!.fore,0).applyMatrix4(o.matrixWorld);
      return v.distanceTo(p.copy(this.hand[i]).applyMatrix4(this.spine.matrixWorld));
    }));
  }
}

function setup(cls:ClassId) {
  const s=new Soldier(1,'test',0,cls);
  s.state='alive';s.isPlayer=true;
  const rig=new CombatRig(s,null);
  const I:RigInput={dt:1/60,t:0,prone:0,crouch:0,lie:0,move:0,aim:1,kick:0,ground:()=>0,reviving:false};
  const step=()=>{
    I.t+=I.dt;
    rig.update(s,I);
    rig.root.updateMatrixWorld(true);
  };
  return {s,rig,I,step};
}

function lowest(mesh:Mesh){
  const a=mesh.geometry.getAttribute('position'),p=new Vector3();
  let y=Infinity;
  for(let i=0;i<a.count;i++)y=Math.min(y,p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).y);
  return y;
}

it('alternates the knees and elbows under a level, two-handed crawl across the cast',()=>{
  for(const cls of CLASS_IDS) {
    const {s,rig,I,step}=setup(cls);
    const j=rig.joints,p=new Vector3();
    s.prone=true;I.prone=I.move=1;
    const knees=[0,0],elbows=[0,0];
    let min=Infinity;
    for(let i=0;i<32;i++){
      s.walkPhase=i*Math.PI/16;
      step();
      if(i===0||i===16){
        const k=i/16;
        knees[k]=j.legL[1].getWorldPosition(p).z-j.legL[0].getWorldPosition(p).z;
        elbows[k]=j.armL[1].getWorldPosition(p).y;
      }
      const muzzle=p.set(0,0,-1).transformDirection(rig.held.matrixWorld);
      expect(muzzle.z,cls).toBeCloseTo(-1,5);
      expect(rig.gripError(),cls).toBeLessThan(.003);
      if(i%4===0)min=Math.min(min,...[...j.legU,...j.legL,...j.armU,...j.armL,...rig.boot,rig.held].map(lowest));
    }
    expect(knees[0],cls).toBeLessThan(-.05);
    expect(knees[1],cls).toBeGreaterThan(.05);
    expect(elbows[1]-elbows[0],cls).toBeGreaterThan(.025);
    expect(min,cls).toBeGreaterThan(-.025);
    expect(min,cls).toBeLessThan(.05);
    rig.disposeCape();
  }
});

it('keeps the support elbow low, follows a slope and pulls back from an obstruction',()=>{
  const {s,rig,I,step}=setup('leader');
  s.prone=true;I.prone=I.move=1;s.pitch=1.45;
  const p=new Vector3(),j=rig.joints;
  for(let i=0;i<36;i++){
    s.walkPhase=i*Math.PI/18;
    step();
    expect(j.armL[1].getWorldPosition(p).y).toBeLessThan(.115);
    expect(rig.gripError()).toBeLessThan(.003);
  }
  I.move=0;
  step();
  const z=j.head.getWorldPosition(p).z;
  s.proneReach-=.24;
  step();
  expect(j.head.getWorldPosition(p).z-z).toBeCloseTo(.24,2);
  s.proneReach+=.24;
  I.ground=(x,z)=>-.18*z+.07*x;
  const y=j.head.getWorldPosition(p).y;
  for(let i=0;i<28;i++)step();
  expect(j.head.getWorldPosition(p).y-y).toBeGreaterThan(.06);
  expect(p.set(0,0,-1).transformDirection(rig.held.matrixWorld).y).toBeCloseTo(Math.sin(s.pitch),5);
  rig.disposeCape();
});

it('aims up independently of the wall-side twist, with both feet planted and both grips attached',()=>{
  for(const side of [-1,1]) {
    const {s,rig,I,step}=setup('medic');
    s.slots[0].def=WEAPONS.lmg;
    s.lean=side;s.wallBrace=1;s.wallSide=-side;s.pitch=1.39;
    const p=new Vector3();
    for(let i=0;i<30;i++)step();
    const soles=rig.boot.map(o=>o.getWorldPosition(new Vector3()));
    expect(side*rig.joints.head.getWorldPosition(p).x).toBeGreaterThan(.29);
    for(const kick of [0,1,.62,.3,0]) {
      I.kick=kick;
      step();
      const pitch=s.pitch+.05*kick;
      p.set(0,0,-1).transformDirection(rig.held.matrixWorld);
      expect(p.distanceTo(new Vector3(0,Math.sin(pitch),-Math.cos(pitch)))).toBeLessThan(.001);
      expect(rig.gripError()).toBeLessThan(.003);
      rig.boot.forEach((o,i)=>expect(o.getWorldPosition(p).distanceTo(soles[i])).toBeLessThan(.001));
    }
    rig.disposeCape();
  }
});

it('lowers into prone and rises again without dropping the boots under the floor',()=>{
  const {s,rig,I,step}=setup('leader');
  let floor=0,maxStep=0;
  const prev=rig.boot.map(()=>new Vector3()),p=new Vector3();
  for(let i=0;i<150;i++) {
    s.prone=i>9&&i<80;
    I.prone=damp(I.prone,+s.prone,6,I.dt);
    step();
    rig.boot.forEach((o,j)=>{
      o.getWorldPosition(p);
      if(i)maxStep=Math.max(maxStep,p.distanceTo(prev[j]));
      prev[j].copy(p);
      floor=Math.min(floor,lowest(o));
    });
  }
  expect(maxStep).toBeLessThan(.15);
  expect(floor).toBeGreaterThan(-.02);
  expect(rig.support.every(q=>q.planted)).toBe(true);
  rig.disposeCape();
});

it('places the third-person firing effect on the held model as both the grip and pitch change',()=>{
  const {s,rig,I,step}=setup('rifleman');
  const out=new Vector3();
  rig.root.position.set(-4,2,7);
  rig.root.rotation.y=.69;
  for(const prone of [true,false]){
    s.prone=prone;
    I.prone=+prone;
    s.lean=s.wallBrace=prone?0:1;
    s.pitch=prone?.07:1.35;
    for(let n=0;n<20;n++)step();
    expect(rig.muzzleWorld(out)).toBe(true);
    rig.held.worldToLocal(out);
    expect(out.z).toBeCloseTo(rig.held.geometry.boundingBox!.min.z,2);
  }
  rig.held.visible=false;
  expect(rig.muzzleWorld(out)).toBe(false);
  rig.disposeCape();
});

it('transfers contact shadows from boots to the low joints and rejects unsupported edges',()=>{
  const {s,rig,I,step}=setup('rifleman');
  const shadows=new FootShadows(1);
  s.prone=true;I.prone=1;
  s.pos.set(2,3,1);rig.root.position.copy(s.pos);
  I.ground=()=>3;
  for(let i=0;i<30;i++)step();
  shadows.crawl(rig,s,I,5);
  expect(shadows.mesh.count).toBeGreaterThanOrEqual(3);
  const matrix=new Matrix4();
  for(let i=0;i<shadows.mesh.count;i++){
    shadows.mesh.getMatrixAt(i,matrix);
    expect(matrix.elements[13]).toBeCloseTo(3.009);
  }
  shadows.mesh.count=0;
  I.ground=()=>0;
  shadows.crawl(rig,s,I,5);
  expect(shadows.mesh.count).toBe(1);
  shadows.dispose();rig.disposeCape();
});
