import { it, expect } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { damp } from '../src/core/math';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { integrateStride, planFootMotion } from '../src/sim/FootMotion';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';

const slope=(x:number,z:number)=>.08*x-.06*z;
class TestRig extends CharacterRig {
  get height(){return this.hips.position.y;}
}

function runner(hz:number,cls:ClassId='rifleman',ground=slope) {
  const s=new Soldier(1,'Test',0,cls);
  s.state='alive';
  const rig=new TestRig(s,null);
  const dt=1/hz, q={velX:0,velZ:0,stepX:0,stepZ:0};
  const frame={dt,t:0,lie:0,prone:0,crouch:0,reviving:false,kick:0,ground,move:0};
  const last=[new Vector3(),new Vector3()], held=[false,false];
  const sole=new Vector3();
  let floating=0;
  const stats={slip:0,gap:0,float:0,pairs:0};
  function tick(x=0,z=0,yaw=0){
    s.gait.begin(s);
    s.yaw+=yaw;
    s.sprinting=Math.hypot(x,z)>5.5;
    integrateStride(q,x,z,x||z?17:27,dt);
    s.pos.x+=q.stepX;
    s.pos.z+=q.stepZ;
    s.pos.y=ground(s.pos.x,s.pos.z);
    s.gait.finish(s,dt);
    frame.move=damp(frame.move,Math.min(1,s.gait.speed/3.4),15,dt);
    frame.crouch=damp(frame.crouch,s.crouch?1:0,11,dt);
    frame.t+=dt;
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,frame);
    rig.root.updateMatrixWorld(true);
    for(let i=0;i<2;i++){
      const active=rig.support[i].planted;
      if(active) {
        sole.set(0,0,-.13).applyMatrix4(rig.boot[i].matrixWorld);
        if(held[i]){
          stats.slip=Math.max(stats.slip,last[i].distanceTo(sole));
          stats.pairs++;
        }
        stats.gap=Math.max(stats.gap,Math.abs(ground(sole.x,sole.z)-sole.y));
        last[i].copy(sole);
      }
      held[i]=active;
    }
    floating=held[0]||held[1]||s.gait.speed>2.4 ? 0 : floating+dt;
    stats.float=Math.max(stats.float,floating);
  }
  tick();
  return {s,rig,dt,tick,stats};
}

it.each([20,30,60,120])('transfers weight through interrupted sprint stops and crouched pivots at %i Hz',hz=>{
  const totals={slip:0,gap:0,float:0,pairs:0};
  for(const cls of CLASS_IDS){
    const {s,rig,dt,tick,stats}=runner(hz,cls);
    for(const side of [-1,1]){
      for(const duration of [.4,.51,.62,.76]) {
        for(let n=0;n<hz*duration;n++) tick(side*3,-6.9);
        for(let n=0;n<hz*.37;n++) tick();
      }
      s.crouch=true;
      for(let n=0;n<hz*.7;n++) tick(0,0,side*4.6*dt);
      for(let n=0;n<hz*.5;n++) tick();
      s.crouch=false;
      for(let n=0;n<hz;n++) tick(side*1.2,0);
    }
    totals.slip=Math.max(totals.slip,stats.slip);
    totals.gap=Math.max(totals.gap,stats.gap);
    totals.float=Math.max(totals.float,stats.float);
    totals.pairs+=stats.pairs;
    rig.disposeCape();
  }
  expect(totals.float).toBeLessThan(.075);
  expect(totals.slip).toBeLessThan(.003);
  expect(totals.gap).toBeLessThan(.003);
  expect(totals.pairs).toBeGreaterThan(hz*40);
});

it('keeps the same braking impulse and pelvis compression across refresh rates',()=>{
  const peaks:number[]=[],drop:number[]=[];
  for(const hz of [20,30,60,120]) {
    const {s,tick,rig}=runner(hz,'rifleman',()=>0);
    for(let i=0;i<hz;i++) tick(0,-7.6);
    let peak=0,min=Infinity;
    for(let i=0;i<hz*.45;i++) {
      tick();
      peak=Math.max(peak,-s.gait.accelForward);
      min=Math.min(min,rig.height);
    }
    peaks.push(peak);
    drop.push(rig.height-min);
    rig.disposeCape();
  }
  expect(Math.max(...peaks)-Math.min(...peaks)).toBeLessThan(6);
  expect(Math.min(...drop)).toBeGreaterThan(.08);
  expect(Math.max(...drop)-Math.min(...drop)).toBeLessThan(.04);
});

it('keeps matched controller positioning through repeated reversals at 20–120 Hz',()=>{
  function path(hz:number){
    const s=new Soldier(1,'Test',0,'rifleman');
    s.state='alive';
    s.pos.y=5;
    const fixture={pace:{response:1},terrain:{heightAt:()=>0}} as unknown as Match;
    const q={velX:0,velZ:0,stepX:0,stepZ:0};
    const points:Vector3[]=[];
    for(const [x,z] of [[-4.5,0],[4.5,0],[-3,2],[1,-7.3],[3,2],[-4,0]]) {
      s.sprinting=z < -6;
      for(let n=0;n<hz*.2;n++) {
        planFootMotion(fixture,s,q,x,z,1/hz);
        s.pos.x+=q.stepX;
        s.pos.z+=q.stepZ;
      }
      points.push(s.pos.clone());
    }
    return points;
  }
  const reference=path(120);
  for(const hz of [20,30,60]) {
    const pathError=Math.max(...path(hz).map((p,i)=>p.distanceTo(reference[i])));
    expect(pathError).toBeLessThan(.001);
  }
});

it('keeps the outside boot free on a fresh sidestep without inventing a step event',()=>{
  for(const side of [-1,1]){
    const {s,tick,rig}=runner(60);
    const free=side>0?1:0;
    tick(side*1.2);
    expect(s.gait.contact).toBe(-1);
    expect(rig.support[free].planted).toBe(false);
    expect(rig.support[1-free].planted).toBe(true);
    let contact=-1;
    for(let n=0;n<45 && contact<0;n++){
      tick(side*1.2);
      contact=s.gait.contact;
    }
    expect(contact).toBe(free);
    expect(rig.support[free].planted).toBe(true);
    rig.disposeCape();
  }
});

it('reaches sideways across tall stair treads',()=>{
  const stairs=(x:number,_z:number)=>Math.floor((x+.23)/.46)*.36;
  const p=new Vector3();
  for(const cls of CLASS_IDS)for(const side of [-1,1]) {
    const {tick,rig,stats}=runner(30,cls,stairs);
    let penetration=0,contacts=0,gap=0;
    for(let n=0;n<90;n++){
      tick(side*1.4);
      for(let i=0;i<2;i++) {
        const mesh=rig.boot[i], vertices=mesh.geometry.getAttribute('position');
        for(let j=0;j<vertices.count;j++) {
          p.fromBufferAttribute(vertices,j).applyMatrix4(mesh.matrixWorld);
          penetration=Math.max(penetration,stairs(p.x,p.z)-p.y);
        }
        if(!rig.support[i].planted)continue;
        contacts++;
        p.set(0,0,-.05).applyMatrix4(mesh.matrixWorld);
        gap=Math.max(gap,Math.abs(p.y-stairs(p.x,p.z)));
      }
    }
    expect(contacts,cls).toBeGreaterThan(70);
    expect(penetration,cls).toBeLessThan(.012);
    expect(gap,cls).toBeLessThan(.003);
    expect(stats.slip,cls).toBeLessThan(.003);
    rig.disposeCape();
  }
});

it('limits time off the ground around a tight walking circle and through rapid direction changes',()=>{
  for(const hz of [15,20,30,60,120])for(const cls of ['scout','support','medic'] as const) {
    const {s,rig,tick,dt,stats}=runner(hz,cls);
    for(let n=0;n<hz*2;n++) {
      const turn=Math.PI*dt;
      tick(-1.65*Math.sin(s.yaw+turn),-1.65*Math.cos(s.yaw+turn),turn);
    }
    for(let n=0;n<hz*2;n++) tick(Math.floor(n/(hz*.2))%2?1.5:-1.5);
    expect(stats.float,cls+' at '+hz).toBeLessThan(.075);
    expect(stats.slip).toBeLessThan(.003);
    expect(stats.gap).toBeLessThan(.003);
    expect(stats.pairs).toBeGreaterThan(hz*2);
    rig.disposeCape();
  }
});

it('releases support when a prop disappears beneath one foot',()=>{
  let prop=.24;
  const {rig,tick}=runner(60,'rifleman',x=>x<-.05?prop:0);
  expect(rig.support[0].world.y).toBeCloseTo(prop);
  prop=0;
  tick();
  expect(rig.support[0].planted).toBe(false);
  expect(rig.support[0].world.y).toBeGreaterThan(.17);
  for(let n=0;n<24;n++){
    tick();
    expect(rig.support[1].planted).toBe(true);
  }
  expect(rig.support[0].world.y).toBeCloseTo(0);
  expect(rig.support[0].planted).toBe(true);
  rig.disposeCape();
});
