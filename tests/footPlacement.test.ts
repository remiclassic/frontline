import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { CLASS_IDS, type ClassId } from '../src/config';
import { Soldier } from '../src/sim/Soldier';
import { damp } from '../src/core/math';

const flat = () => 0;
const slope = (x:number,z:number) => x*.14 - z*.21;
const stairs = (_:number,z:number) => Math.floor((-z+.23)/.46)*.36;

function actor(cls:ClassId, ground:(x:number,z:number)=>number=flat, dt=1/60) {
  const s = new Soldier(3,'Review',0,cls);
  s.state = 'alive';
  const rig = new CharacterRig(s,null);
  const frame = {dt,t:1,move:0,lie:0,crouch:0,prone:0,reviving:false,kick:0,ground};
  function advance(vx:number,vz:number,angle=0) {
    s.gait.begin(s);
    s.yaw += angle;
    s.pos.x += vx*dt; s.pos.z += vz*dt;
    s.pos.y = ground(s.pos.x,s.pos.z);
    s.speed = Math.hypot(vx,vz);
    s.sprinting = s.speed > 5.5;
    s.gait.finish(s,dt);
    frame.t+=dt;
    frame.move=damp(frame.move,Math.min(1,s.gait.speed/4),10,dt);
    frame.crouch=damp(frame.crouch,s.crouch?1:0,10,dt);
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,frame);
    rig.root.updateMatrixWorld(true);
  }
  return {s,rig,advance,frame};
}

describe('weight-bearing soles',()=>{
  for (const cls of CLASS_IDS) it(cls+' keeps the rendered toe stable through a change of pace and direction',()=>{
    const {s,rig,advance}=actor(cls,slope);
    const last=[new Vector3(),new Vector3()], p=new Vector3();
    const planted=[false,false];
    let maxSlip=0, maxGap=0, samples=0, contacts=0;
    for (const [vx,vz] of [[0,0],[0,-1.45],[0,-4.6],[0,-7.15],[0,0],[-3,0],[3,0],[0,2.2],[2,-2],[0,0]]) {
      for (let n=0;n<60;n++) {
        advance(vx,vz);
        if(s.gait.contact!==-1) contacts++;
        for(let i=0;i<2;i++) {
          const active=rig.support[i].planted;
          if(active) {
            p.set(0,0,-.13).applyMatrix4(rig.boot[i].matrixWorld);
            maxGap=Math.max(maxGap,Math.abs(p.y-slope(p.x,p.z)));
            if(planted[i]) {
              maxSlip=Math.max(maxSlip,p.distanceTo(last[i]));
              samples++;
            }
            last[i].copy(p);
          }
          planted[i]=active;
        }
      }
    }
    expect(samples).toBeGreaterThan(390);
    expect(contacts).toBeGreaterThan(20);
    expect(maxSlip).toBeLessThan(.003);
    expect(maxGap).toBeLessThan(.004);
  });

  it('replants after a pivot, leaves contacts for traversal and invalidates old anchors on warp',()=>{
    const {s,rig,advance}=actor('leader');
    advance(0,0);
    for(let n=0;n<8;n++) advance(0,0,.025);
    expect(rig.support.every(f=>f.planted)).toBe(true);
    let steps=0;
    for(let n=0;n<42;n++) {
      advance(0,0,.048);
      if (rig.support.some(f=>!f.planted)) steps++;
      expect(rig.support.some(f=>f.planted)).toBe(true);
    }
    expect(steps).toBeGreaterThan(12);
    for(let n=0;n<45;n++) advance(0,0);
    expect(rig.support.every(f=>f.planted)).toBe(true);
    s.pos.x+=42; advance(0,0);
    expect(rig.support.every(f=>Math.abs(f.world.x-s.pos.x)<.3)).toBe(true);
    for (const mode of ['airborne','climbing','swimming'] as const) {
      s[mode]=true;
      advance(0,-1);
      expect(rig.support.every(f=>!f.planted)).toBe(true);
      s[mode]=false;
      for(let n=0;n<45;n++) advance(0,0);
    }
  });

  it('finishes airborne, prone and swimming foot blends on the first plant',()=>{
    const p=new Vector3();
    for (const cls of CLASS_IDS) {
      const {s,rig,advance,frame}=actor(cls,flat,1/30);
      for (const mode of ['airborne','swimming','prone'] as const) {
        s[mode]=true;
        frame.prone=mode==='prone'?1:0;
        for(let i=0;i<24;i++)advance(0,0);
        s[mode]=false;
        let touches=0;
        for(let i=0;i<20;i++){
          frame.prone=damp(frame.prone,0,6,frame.dt);
          advance(0,0);
          for(let j=0;j<2;j++)if(rig.support[j].planted) {
            p.set(0,0,-.14).applyMatrix4(rig.boot[j].matrixWorld);
            expect(Math.abs(p.y)).toBeLessThan(.002);
            touches++;
          }
        }
        expect(touches).toBeGreaterThan(10);
      }
    }
  });

  it('reaches 36 cm castle steps in both directions, including the wide boots at 30 Hz',()=>{
    const p=new Vector3();
    for (const cls of CLASS_IDS) for (const speed of [-1.4,1.4]) {
      const {rig,advance}=actor(cls,stairs,1/30);
      let count=0, gap=0, penetration=0, bob=0, previous=0;
      for (let n=0;n<65;n++) {
        advance(0,speed);
        const y=rig.root.children[0].matrixWorld.elements[13];
        if (n) bob=Math.max(bob,Math.abs(y-previous));
        previous=y;
        for (let i=0;i<2;i++) {
          const mesh=rig.boot[i], vertices=mesh.geometry.getAttribute('position');
          // Test the full mesh against the riser, including during swing.
          for(let j=0;j<vertices.count;j++) {
            p.fromBufferAttribute(vertices,j).applyMatrix4(mesh.matrixWorld);
            penetration=Math.max(penetration,stairs(p.x,p.z)-p.y);
          }
          if (!rig.support[i].planted) continue;
          p.set(0,0,-.05).applyMatrix4(mesh.matrixWorld);
          gap=Math.max(gap, Math.abs(p.y-stairs(p.x,p.z)));
          count++;
        }
      }
      expect(count).toBeGreaterThan(55);
      expect(gap).toBeLessThan(.004);
      expect(penetration).toBeLessThan(.012);
      expect(bob).toBeLessThan(.11);
    }
  });
});
