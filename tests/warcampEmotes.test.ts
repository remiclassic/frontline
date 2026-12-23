import { expect, it } from 'vitest';
import { Scene, Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import type { Game } from '../src/Game';
import { FIGURE } from '../src/render/creatures/Figure';
import { CUT } from '../src/render/creatures/Limbs';
import { Soldier } from '../src/sim/Soldier';
import { CampActor, CampRig } from '../src/warcamp/CampActor';
import { SOCIAL_EMOTES, type Emote } from '../src/warcamp/Emotes';

function performer(cls:ClassId) {
  const s=new Soldier(1,'',0,cls);
  s.state='alive';
  const rig=new CampRig(s,null,false);
  const frame={dt:1/60,t:0,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
  function step(action:Emote,age:number,reduced=false) {
    frame.t+=frame.dt;
    s.gait.begin(s);
    s.gait.finish(s,frame.dt);
    rig.update(s,frame);
    rig.relax(s,frame.t,frame.dt,0,action,reduced,false,frame.ground,age);
  }
  for(let i=0;i<30;i++)step('idle',0);
  function paw(i:number) {
    return rig.joints.armL[i].localToWorld(new Vector3(0,-FIGURE[rig.character].fore,0));
  }
  return {rig,step,paw};
}

it('expires one-shot gestures on the actor clock and interrupts loops on movement',()=>{
  const game={gr:{scene:new Scene(),camera:{position:new Vector3()}},terrain:{heightAt:()=>0},
    col:{groundTop:()=>0},settings:{data:{reducedMotion:false}}} as unknown as Game;
  const actor=new CampActor(game,1,'leader');
  for(const {id,duration} of SOCIAL_EMOTES){
    actor.emote(id);
    if(id==='dance'||id==='sit'){
      actor.tick(12,100,0,0);
      expect(actor.emoteName).toBe(id);
      actor.tick(.05,0,0,0,2);
    }else{
      actor.tick(duration-.02,100,0,0);
      expect(actor.emoteName).toBe(id);
      actor.tick(.04,100,0,0);
    }
    expect(actor.emoteName).toBe('idle');
  }
  actor.dispose();
});

it.each(CLASS_IDS)('%s claps at chest height, bringing the gloves together without crossing',cls=>{
  const {rig,step,paw}=performer(cls);
  let min=Infinity,max=0;
  for(let i=1;i<=120;i++){
    step('clap',i/60);
    if(i<30)continue;
    const gap=paw(0).distanceTo(paw(1));
    min=Math.min(min,gap);
    max=Math.max(max,gap);
  }
  const touch=2*CUT[rig.character].glove[2];
  expect(min).toBeGreaterThanOrEqual(touch-.001);
  expect(min).toBeLessThan(touch+.02);
  expect(max-min).toBeGreaterThan(.3);
  rig.dispose();
});

it.each(CLASS_IDS)('%s alternates dance steps, keeping the supporting boot on its anchor',cls=>{
  const {rig,step}=performer(cls);
  const heights=[0,0];
  let slip=0;
  for(let i=1;i<=140;i++) {
    step('dance',i/60);
    const contacts=rig.contacts;
    expect(contacts.some(c=>c.planted)).toBe(true);
    for(let j=0;j<2;j++) {
      const boot=rig.boot[j].getWorldPosition(new Vector3());
      heights[j]=Math.max(heights[j],boot.y);
      if(contacts[j].planted)slip=Math.max(slip,boot.distanceTo(rig.support[j].world));
    }
  }
  expect(Math.min(...heights)).toBeGreaterThan(.1);
  expect(slip).toBeLessThan(.001);
  for(let i=0;i<45;i++)step('idle',0);
  expect(rig.contacts).toBe(rig.support);
  rig.dispose();
});

it('differentiates the one-paw wave from the two-paw cheer and quiets repetitive motion',()=>{
  const {rig,step}=performer('leader');
  const [left,right]=rig.joints.hands;
  for(let i=1;i<=60;i++)step('wave',i/60);
  expect(right.y-left.y).toBeGreaterThan(.7);
  for(let i=1;i<=26;i++)step('cheer',i/60);
  expect(Math.min(right.y,left.y)).toBeGreaterThan(.8);
  for(const action of ['dance','cheer','clap','wave'] as const){
    for(let i=1;i<=60;i++)step(action,i/60,true);
    const rest=right.clone();
    for(let i=61;i<=90;i++)step(action,i/60,true);
    expect(rest.distanceTo(right)).toBeLessThan(.001);
    expect(rig.contacts).toBe(rig.support);
  }
  rig.dispose();
});

it('keeps both paws continuous when switching or interrupting emotes',()=>{
  for(const cls of CLASS_IDS) {
    const {rig,step,paw}=performer(cls);
    const previous=[paw(0),paw(1)];
    let peak=0;
    for(const action of [...SOCIAL_EMOTES.map(e=>e.id),'idle'] as Emote[]) {
      for(let i=1;i<=46;i++) {
        step(action,i/60);
        for(let j=0;j<2;j++) {
          const wrist=paw(j);
          peak=Math.max(peak,previous[j].distanceTo(wrist));
          previous[j].copy(wrist);
        }
      }
    }
    expect(peak,cls).toBeLessThan(.145);
    rig.dispose();
  }
});
