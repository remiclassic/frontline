import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { Soldier } from '../src/sim/Soldier';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import type { RigInput } from '../src/render/SoldierRig';
import { presentation } from '../src/render/viewmodel/Poses';

/** The knuckle landmark in Limbs.gauntlet is one forearm length down
 * the rendered mesh. Inspect that point, separately from the IK request. */
class Probe extends CharacterRig {
  get item() { return this.gun; }
  get hip() { return this.hips.position.y; }
  wrist(i:number) {
    return new Vector3(0,-FIGURE[this.character].fore,0).applyMatrix4(this.armL[i].matrixWorld);
  }
  target(i:number) { return this.hand[i].clone().applyMatrix4(this.spine.matrixWorld); }
  shoulder(i:number) { return new Vector3().setFromMatrixPosition(this.armU[i].matrixWorld); }
}

function actor(cls:ClassId) {
  const s=new Soldier(5,'Rig',0,cls);
  s.state='alive'; s.isPlayer=true;
  s.pos.set(7,2,-4); s.yaw=.83;
  const rig=new Probe(s,null);
  const frame:RigInput={t:10,dt:1/60,move:0,lie:0,crouch:0,prone:0,reviving:false,kick:0,ground:()=>2};
  function tick(n=1) {
    for(let j=0;j<n;j++) {
      const d=frame.move*4*frame.dt;
      s.gait.begin(s);
      s.pos.x-=Math.sin(s.yaw)*d;
      s.pos.z-=Math.cos(s.yaw)*d;
      s.gait.finish(s,frame.dt);
      frame.t+=frame.dt;
      rig.root.position.copy(s.pos);
      rig.root.rotation.y=s.yaw;
      rig.update(s,frame);
      rig.root.updateMatrixWorld(true);
    }
  }
  tick();
  return {s,rig,frame,tick};
}

describe('third-person interaction poses',()=>{
  for(const cls of CLASS_IDS) it(cls+' maintains both wrist targets through locomotion, switching and inspection',()=>{
    const {s,rig,frame,tick}=actor(cls);
    const standard=rig.item.geometry;
    frame.move=.75;
    let gap=0, socketError=0;
    for(let slot=0;slot<s.slots.length;slot++){
      s.cur=slot;
      const kind=s.slot.def.kind;
      const grips=kind==='gun'?null:presentation(kind);
      for(let j=0;j<40;j++){
        frame.using=j>=18;
        s.pitch=.35*Math.sin(j*.15);
        tick();
        for(let i=0;i<2;i++) {
          const wrist=rig.wrist(i);
          gap=Math.max(gap,wrist.distanceTo(rig.target(i)));
          const socket=i ? grips?.right : grips?.left;
          if(socket) {
            const world=new Vector3(...socket.at).applyMatrix4(rig.item.matrixWorld);
            socketError=Math.max(socketError,wrist.distanceTo(world));
          }
        }
      }
      if(grips) expect(rig.item.geometry).not.toBe(standard);
    }
    frame.using=false;
    s.cur=0;
    tick(30);
    expect(rig.item.geometry).toBe(standard);
    rig.interaction.inspect(frame.t);
    for(let j=0;j<150;j++){
      tick();
      for(let i=0;i<2;i++) gap=Math.max(gap,rig.wrist(i).distanceTo(rig.target(i)));
    }
    expect(gap).toBeLessThan(.003);
    expect(socketError).toBeLessThan(.003);
  });

  it('reaches a handle in world space and restores the current LOD after bandaging',()=>{
    const {s,rig,frame,tick}=actor('medic');
    const handle=new Vector3(-.21,1.06,-.25).applyMatrix4(rig.root.matrixWorld);
    rig.interaction.door(frame.t+frame.dt-.195,handle.x,handle.y,handle.z);
    tick();
    expect(rig.wrist(0).distanceTo(handle)).toBeLessThan(.003);
    tick(20);
    expect(rig.wrist(0).distanceTo(handle)).toBeGreaterThan(.06);
    rig.setLod(1);
    const normal=rig.item.geometry;
    rig.setLod(0);
    s.treatT=.75;
    tick(30);
    const dressing=rig.item.geometry, sockets=presentation('bandage');
    for(const [i,socket] of [sockets.left!,sockets.right].entries()) {
      const point=new Vector3(...socket.at).applyMatrix4(rig.item.matrixWorld);
      expect(rig.wrist(i).distanceTo(point)).toBeLessThan(.003);
    }
    rig.setLod(1);
    tick();
    expect(rig.item.geometry).toBe(dressing);
    s.treatT=0;
    tick();
    expect(rig.item.geometry).toBe(normal);
  });

  it('limits arm extension for a distant target without moving the player or the patient',()=>{
    const {s,rig,frame,tick}=actor('medic');
    const patient=new Soldier(3,'Companion',0,'support');
    patient.state='down';
    patient.pos.set(.15,0,-1.7).applyMatrix4(rig.root.matrixWorld);
    const before=[s.pos.clone(),patient.pos.clone()];
    frame.reviving=true;
    frame.patient=patient;
    tick(60);
    const {arm,fore}=FIGURE[rig.character];
    for(let i=0;i<2;i++) {
      const reach=rig.shoulder(i).distanceTo(rig.wrist(i));
      expect(reach).toBeLessThanOrEqual(arm+fore);
      expect(reach).toBeGreaterThan(arm+fore-.01);
    }
    expect([s.pos,patient.pos]).toEqual(before);
  });

  it('tracks a companion, transfers to carrying and releases both wrists after recovery',()=>{
    for (const cls of CLASS_IDS) {
      const {s,rig,frame,tick}=actor(cls);
      const patient=new Soldier(3,'Companion',0,'medic');
      patient.state='down';
      patient.pos.set(0,0,-.51).applyMatrix4(rig.root.matrixWorld);
      frame.reviving=true;
      frame.patient=patient;
      tick(60);
      let aid=0,carry=0,drag=0;
      for(let j=0;j<30;j++){
        patient.reviveProg=j/30;
        tick();
        for(let i=0;i<2;i++) {
          // Verify contact with the other actor's moving treatment anchor,
          // independent of the internally requested IK point.
          const press=.037*Math.sin(patient.reviveProg*Math.PI*6+i*.32);
          const point=new Vector3(i?.083:-.083,.32+press,-.42).applyMatrix4(rig.root.matrixWorld);
          aid=Math.max(aid,rig.wrist(i).distanceTo(point));
        }
      }
      expect(rig.item.visible).toBe(false);
      frame.reviving=false;
      frame.patient=undefined;
      s.dragging=patient;
      patient.pos.set(0,0,.8).applyMatrix4(rig.root.matrixWorld);
      tick(60);
      for(let i=0;i<2;i++) drag=Math.max(drag,rig.wrist(i).distanceTo(rig.target(i)));
      s.carrying=true;
      frame.move=.45;
      tick(60);
      for(let i=0;i<2;i++) {
        const point=new Vector3(i?.356:-.356,rig.hip+.45+i*.062,.068).applyMatrix4(rig.root.matrixWorld);
        carry=Math.max(carry,rig.wrist(i).distanceTo(point));
      }
      expect(aid,cls).toBeLessThan(.003);
      expect(drag,cls).toBeLessThan(.003);
      expect(carry,cls).toBeLessThan(.01);
      expect(rig.item.visible).toBe(false);
      s.dragging=null;
      s.carrying=false;
      tick(60);
      expect(rig.item.visible).toBe(true);
      for(let i=0;i<2;i++) expect(rig.wrist(i).distanceTo(rig.target(i))).toBeLessThan(.003);
    }
  });
});
