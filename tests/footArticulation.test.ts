import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { Soldier } from '../src/sim/Soldier';

type Ground = (x:number,z:number)=>number;
function actor(cls:ClassId,hz:number,ground:Ground=()=>0,medium=false) {
  const s=new Soldier(3,'Review',0,cls);
  s.state='alive';
  const rig=new CharacterRig(s,null);
  rig.setLod(medium?1:0);
  const dt=1/hz,frame={dt,t:1,move:0,lie:0,crouch:0,prone:0,reviving:false,kick:0,ground,medium};
  function advance(vx:number,forward:number,turn=0) {
    s.gait.begin(s);
    s.yaw+=turn;
    s.pos.x+=vx*dt;s.pos.z-=forward*dt;
    s.pos.y=ground(s.pos.x,s.pos.z);
    s.speed=Math.hypot(vx,forward);
    s.sprinting=s.speed>5.5;
    s.gait.finish(s,dt);
    frame.move=Math.min(1,s.speed/3.4);
    frame.t+=dt;
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,frame);
    rig.root.updateMatrixWorld(true);
  }
  return {rig,advance};
}

// Visit both parts, including the farthest actual toe vertices. A stable
// ankle target would miss a folding toe below the tread or a sliding heel.
function measure(cls:ClassId,hz:number,side:number,forward:number,ground:Ground,medium=false) {
  const {rig,advance}=actor(cls,hz,ground,medium);
  const p=new Vector3(),last=[new Vector3(),new Vector3()],held=[false,false];
  let clip=0,gap=0,slip=0,rise=0,pairs=0;
  const previous=[0,0];
  for(let n=0;n<2*hz;n++) {
    advance(side,forward);
    for(let j=0;j<2;j++) {
      const boot=rig.boot[j],toe=rig.toes[j],locked=rig.support[j].planted;
      const h=boot.matrixWorld.elements[13];
      if(n>=hz*.4) {
        rise=Math.max(rise,Math.abs(h-previous[j]));
        for(const mesh of [boot,toe])if(mesh.visible) {
          const vertices=mesh.geometry.getAttribute('position');
          for(let i=0;i<vertices.count;i++){
            p.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
            clip=Math.max(clip,ground(p.x,p.z)-p.y);
          }
        }
        if(locked) {
          if(toe.visible)p.set(0,0,-.04).applyMatrix4(toe.matrixWorld);
          else p.set(0,0,-.15).applyMatrix4(boot.matrixWorld);
          gap=Math.max(gap,Math.abs(p.y-ground(p.x,p.z)));
          if(held[j]){
            pairs++;
            slip=Math.max(slip,p.distanceTo(last[j]));
          }
          last[j].copy(p);
        }
        held[j]=locked;
      }
      previous[j]=h;
    }
  }
  rig.disposeCape();
  return {rise,clip,gap,slip,pairs};
}

it.each([30,60,120])('clears low and tall risers without a one-frame height change at %i Hz',hz=>{
  for(const height of [.09,.36])for(const speed of [-1.4,1.4]){
    const stairs=(_:number,z:number)=>Math.floor((-z+.23)/.46)*height;
    for(const cls of hz===60?CLASS_IDS:['scout','crewman'] as const){
      const motion=measure(cls,hz,0,speed,stairs);
      expect(motion.rise,cls).toBeLessThan((height>.1?6.7:2.7)/hz+.014);
      expect(motion.clip,cls).toBeLessThan(.004);
      expect(motion.gap,cls).toBeLessThan(.003);
      expect(motion.slip,cls).toBeLessThan(.001);
      expect(motion.pairs,cls).toBeGreaterThan(hz);
    }
  }
});

it.each([4.6,7.7])('keeps heels and toes above sloping ground at %s m/s at both detail levels',speed=>{
  for(const cls of ['marksman','crewman','scout'] as const)for(const medium of [false,true]){
    for(const grade of [-.21,.21]){
      const m=measure(cls,60,0,speed,(x,z)=>x*.11+grade*z,medium);
      expect(m.pairs,cls).toBeGreaterThan(20);
      expect(m.slip,cls).toBeLessThan(.001);
      expect(m.gap,cls).toBeLessThan(.001);
      expect(m.clip,cls).toBeLessThan(.001);
    }
  }
});

it('anticipates the outside foot on a strafe and rolls with the cross slope',()=>{
  for(const cls of CLASS_IDS){
    const motion=measure(cls,60,1.6,0,()=>0);
    expect(motion.rise,cls).toBeLessThan(.026);
    expect(motion.slip,cls).toBeLessThan(.001);
  }
  const {rig,advance}=actor('scout',60,x=>x*.24);
  for(let i=0;i<24;i++)advance(0,0);
  expect(rig.joints.hips.rotation.z).toBeGreaterThan(.05);
  rig.disposeCape();
});

it.each([-1,1])('opens a pivot on the turning side, then transfers to the other foot (%i)',side=>{
  const {rig,advance}=actor('medic',60);
  advance(0,0);
  const lifted=new Set<number>();
  for(let i=0;i<45;i++){
    advance(0,0,side*.048);
    expect(rig.support.some(f=>f.planted)).toBe(true);
    rig.support.forEach((f,i)=>{if(!f.planted)lifted.add(i);});
  }
  expect([...lifted]).toEqual(side>0?[0,1]:[1,0]);
  rig.disposeCape();
});

it('shares the segmented outsole and reverses the sprint roll while preserving contact',()=>{
  for(const cls of CLASS_IDS){
    const {rig,advance}=actor(cls,60);
    const toe=rig.toes[0],boot=rig.boot[0];
    expect(toe.geometry).toBe(rig.toes[1].geometry);
    const original=toe.geometry;
    expect(original.getAttribute('finish').count).toBe(original.getAttribute('position').count);
    rig.setLod(1);expect(toe.visible).toBe(false);
    rig.setLod(0);expect(toe.visible).toBe(true);expect(toe.geometry).toBe(original);
    for(const direction of [1,-1]){
      let flex=0,gather=0,reach=0;
      const v=new Vector3();
      for(let i=0;i<80;i++){
        advance(0,direction*7.4);
        if(i<20)continue;
        const f=rig.support[0];
        if(f.planted) {
          expect(toe.rotation.x).toBe(0);
          continue;
        }
        const pitch=v.set(0,0,-1).transformDirection(boot.matrixWorld).y*direction;
        if(f.progress<.5)gather=Math.max(gather,-pitch);
        if(f.progress>.6)reach=Math.max(reach,pitch);
        flex=Math.max(flex,toe.rotation.x);
      }
      expect(gather,cls).toBeGreaterThan(.48);
      expect(reach,cls).toBeGreaterThan(.105);
      if(direction>0)expect(flex,cls).toBeGreaterThan(.23);
    }
    rig.disposeCape();
  }
});
