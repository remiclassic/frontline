import { expect, it } from 'vitest';
import { Group, Vector3 } from 'three/webgpu';
import { CLASS_IDS } from '../src/config';
import { Motion } from '../src/render/viewmodel/Motion';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { MovementActions } from '../src/sim/MovementActions';
import { integrateStride } from '../src/sim/FootMotion';
import { Soldier } from '../src/sim/Soldier';
import { CampRig } from '../src/warcamp/CampActor';

class FlightRig extends CampRig {
  get knees() { return this.legL; }
  get elbows() { return this.armL; }
  get hands() { return this.hand; }
  get pelvis() { return this.hips.position.y; }
}

// Relaunch once from a tucked pose and once with the leading boot already
// reaching for the ground. Measure the solved meshes relative to the root.
it.each([30,60,120])('preserves limb continuity across both arcs at %i Hz',hz=>{
  const dt=1/hz;
  for(const cls of CLASS_IDS)for(const timing of [.23,.6]) {
    const s=new Soldier(1,'',0,cls),g=s.gait;
    s.state='alive';
    s.walkPhase=timing<.5?0:Math.PI;
    const rig=new FlightRig(s,null,false);
    const frame={dt,t:0,move:1,crouch:0,prone:0,kick:0,lie:0,reviving:false,ground:()=>0};
    const limbs=[...rig.boot,...rig.knees,...rig.elbows], last=limbs.map(()=>new Vector3()), point=new Vector3();
    let step=0, gap=Infinity, hands=0, reach=0, landings=0, lift=0, slide=0, dive=0, kick=0;
    const actions=new MovementActions(),hero=CLASS_CHARACTER[cls];
    const q={velX:0,velZ:-4.6,stepX:0,stepZ:0,velY:0};
    const launch=Math.round(hz*timing);
    for(let i=0;i<hz*2.25;i++) {
      const extra=i>=launch;
      g.begin(s);
      const jump=actions.begin(dt,!s.airborne,i===0||i===launch,hero);
      if(jump) {
        if(jump==='air'){
          g.relaunch();
          actions.impulse(q,0,0,1);
        }
        q.velY=actions.jumpSpeed;
      }
      if(i===launch+Math.round(hz*.2))actions.airDodge(hero,q,0,1,0);
      integrateStride(q,0,-actions.pace(4.6,0,1),s.airborne?5.6:18,dt);
      actions.blend(q,g,0,dt);
      s.pos.y=Math.max(0,s.pos.y+actions.rise(q,dt));
      s.pos.x+=q.stepX;
      s.pos.z+=q.stepZ;
      if(!s.pos.y)q.velY=0;
      s.airborne=s.pos.y>0;
      g.finish(s,dt);
      frame.t+=dt;
      rig.update(s,frame);
      rig.relax(s,frame.t,dt,1,'idle',false,false,frame.ground);
      rig.root.updateMatrixWorld(true);
      if(g.landingTime===0)landings++;
      if(s.airborne) {
        expect(g.airLead).toBe(timing<.5?-1:1);
        expect(g.contact).toBe(-1);
        expect(g.airTime).toBeCloseTo(frame.t);
        expect(rig.support.some(sole=>sole.planted)).toBe(false);
      }
      limbs.forEach((joint,j)=>{
        joint.getWorldPosition(point);
        if(extra)step=Math.max(step,last[j].distanceTo(point));
        last[j].copy(point);
      });
      gap=Math.min(gap,last[2].distanceTo(last[3]));
      if(g.relaunchLift>.9)reach=Math.max(reach,Math.max(last[0].y,last[1].y));
      if(extra&&s.airborne&&g.vy<0)hands=Math.max(hands,rig.hands[1].x-rig.hands[0].x);
      if(g.mode==='slide') {
        expect(g.contact).toBe(-1);
        expect(Math.max(Math.abs(last[0].y),Math.abs(last[1].y))).toBeLessThan(.01);
        slide=Math.max(slide,g.slide);
      }
      lift=Math.max(lift,g.relaunchLift);
      dive=Math.max(dive,g.dive);
      kick=Math.max(kick,g.kick);
    }
    expect(step,cls).toBeLessThan(12*dt+.04);
    expect(gap,cls).toBeGreaterThan(.115);
    expect(lift,cls).toBeGreaterThan(.95);
    expect(reach,cls).toBeGreaterThan(.29);
    if(hero==='owl')expect(hands).toBeGreaterThan(1.25);
    if(hero==='badger')expect(dive).toBeGreaterThan(.95);
    if(hero==='beaver')expect(kick).toBeGreaterThan(.95);
    if(hero==='otter')expect(slide).toBeGreaterThan(.95);
    expect(landings).toBe(1);
    expect(g.relaunchTime).toBe(Infinity);
    expect(g.relaunchLift).toBe(0);
    rig.dispose();
  }
});

it('releases the otter slide on collision even if movement input stays held',()=>{
  const s=new Soldier(1,'',0,'engineer'),g=s.gait;
  s.state='alive';
  const rig=new FlightRig(s,null,false),dt=1/60;
  const frame={dt,t:0,move:0,crouch:0,prone:0,kick:0,lie:0,reviving:false,ground:()=>0};
  function advance(speed:number) {
    g.begin(s);
    s.pos.z-=speed*dt;
    g.finish(s,dt);
    frame.t+=dt;
    frame.move=Math.min(1,speed/4.6);
    rig.update(s,frame);
  }
  advance(0);
  const base=rig.pelvis;
  g.requestedZ=-8;
  g.slide=1;
  for(let i=0;i<9;i++)advance(8);
  expect(g.mode).toBe('slide');
  expect(rig.pelvis).toBeLessThan(base-.13);
  advance(0);
  expect(g.mode).toBe('idle');
  for(let i=0;i<30;i++)advance(0);
  expect(rig.pelvis).toBeCloseTo(base,2);
  expect(rig.support.every(foot=>foot.planted)).toBe(true);
  g.slide=0;
  for(let i=0;i<15;i++)advance(4.6);
  expect(g.rate).toBeGreaterThan(0);
  rig.dispose();
});

it('moves the first-person mount as one unit and respects reduced motion',()=>{
  const g=new Soldier(1,'',0,'medic').gait;
  g.airTime=.4;
  g.relaunchLift=1;
  const sample=(reducedMotion:boolean)=>{
    const mount=new Group();
    new Motion().travel(1/60,mount,g,{reducedMotion,headBob:1},1);
    return mount;
  };
  const second=sample(false);
  const still=sample(true);
  expect(still.position.lengthSq()).toBe(0);
  expect(still.quaternion.w).toBe(1);
  g.relaunchLift=0;
  const first=sample(false);
  expect(second.position.y).toBeLessThan(first.position.y);
  expect(second.position.z).toBeGreaterThan(first.position.z);
});
