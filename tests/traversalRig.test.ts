import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import type { Input } from '../src/core/Input';
import { damp } from '../src/core/math';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { cleanup, match, world } from './harness';

class TestRig extends CharacterRig {
  get landmarks() { return [this.hips,this.head,...this.boot,...this.legL,...this.armL]; }
}

// Sample the solved joints relative to the actor so fast movement through
// the world doesn't hide a jump in the pose at a transition.
function run(cls:ClassId,hz:number,drop=false) {
  const w=world('valley'),m=match(w,{teamSize:4,vehicles:false,events:false},{cls});
  const s=m.player,dt=1/hz;
  const floor=m.col.addBox(0,0,drop?4:40,40,0,79.9,80);
  const lower=drop?m.col.addBox(0,0,40,40,0,78.9,79):null;
  const held=new Set(['ShiftLeft','KeyW']);
  let edge='';
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:(key:string)=>held.has(key),hit:(key:string)=>edge===key};
  const settings=new Settings();
  // Measure unassisted movement. Auto Spring changes the jump arc and landing time.
  settings.data.touchAutoAbilities=false;
  const pc=new PlayerController(m,input as unknown as Input,settings,new PerspectiveCamera());
  m.spawn(s,'hq');
  const g=s.gait;
  s.pos.set(0,80,0);
  pc.yaw=0;
  const rig=new TestRig(s,null),nodes=rig.landmarks;
  const frame={dt,t:0,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:(x:number)=>drop&&x>4?79:80};
  const last=nodes.map(()=>new Vector3()),point=new Vector3();
  const stats={step:0,hips:0,up:1,head:Infinity};
  function step(count=1,key='') {
    edge=key;
    for(let i=0;i<count;i++){
      pc.update(dt);edge='';
      frame.t=m.time+=dt;
      frame.move=damp(frame.move,Math.min(1,g.speed/(s.prone?1.2:3.4)),13,dt);
      frame.crouch=damp(frame.crouch,s.crouch?1:0,10,dt);
      frame.prone=g.mode==='combatDive'&&s.prone?1:damp(frame.prone,s.prone?1:0,6,dt);
      rig.update(s,frame);
      rig.root.updateMatrixWorld(true);
      nodes.forEach((node,j)=>{
        node.getWorldPosition(point);
        if(frame.t>.45){
          stats.step=Math.max(stats.step,point.distanceTo(last[j]));
          if(!j)stats.hips=Math.max(stats.hips,point.distanceTo(last[j]));
          if(j===1)stats.head=Math.min(stats.head,point.y);
        }
        last[j].copy(point);
      });
      stats.up=Math.min(stats.up,point.set(0,1,0).applyQuaternion(nodes[0].quaternion).y);
    }
  }
  onTestFinished(()=>{rig.disposeCape();m.col.remove(floor);if(lower)m.col.remove(lower);cleanup(w,m);});
  step(hz/2);
  return {s,g,step,held,stats,rig,pc};
}

test.each([30,60,120])('the whole body carries a slide through jump, landing slide and shoulder roll at %i Hz',hz=>{
  for(const cls of CLASS_IDS){
    const {g,pc,step,held,stats,rig}=run(cls,hz);
    step(Math.round(hz*.2),'KeyC');
    expect(g.slide).toBeGreaterThan(.95);
    step(Math.round(hz*.1),'Space');
    expect(g.chainJump).toBeGreaterThan(.95);
    for(let i=0;i<hz&&pc.velY>-3.5;i++)step();
    step(1,'ControlLeft');
    for(let i=0;i<hz&&g.mode!=='slide';i++)step();
    step(Math.round(hz*.15));
    expect(g.mode).toBe('slide');
    held.clear();held.add('KeyA');
    step(Math.round(hz*.24),'Backslash');
    expect(rig.support.some(f=>f.planted)).toBe(false);
    held.clear();
    step(Math.round(hz*.85));
    expect(rig.support.every(f=>f.planted)).toBe(true);
    expect(stats.step,cls).toBeLessThan(13/hz+.035);
    expect(stats.hips,cls).toBeLessThan(7/hz+.025);
    expect(stats.up,cls).toBeLessThan(-.4);
    expect(stats.head,cls).toBeGreaterThan(.1);
  }
});

test.each([30,60,120])('a lateral dive settles on its forearms without standing up at touchdown at %i Hz',hz=>{
  const {g,s,step,held,stats}=run('support',hz);
  held.clear();held.add('KeyD');
  step(Math.round(hz*.25),'KeyH');
  expect(s.airborne&&g.mode==='combatDive').toBe(true);
  held.clear();step(Math.round(hz*.6));
  expect(stats.step).toBeLessThan(12/hz+.03);
  expect(stats.hips).toBeLessThan(4/hz+.01);
  expect(s.prone).toBe(true);
  expect(stats.head).toBeLessThan(.39);
});

test.each([30,60,120])('a jumping dodge can turn into a hard landing roll at %i Hz',hz=>{
  const {g,step,held,stats,pc}=run('leader',hz,true);
  held.clear();held.add('KeyD');
  step(Math.ceil(hz*.22),'Backslash');
  step(Math.round(hz*.1),'Space');
  expect(g.chainJump).toBeGreaterThan(.9);
  for(let i=0;i<hz&&pc.velY>-5.5;i++)step();
  step(Math.round(hz*.2),'ControlLeft');
  expect(g.mode).toBe('roll');
  step(Math.round(hz*.6));
  expect(stats.step).toBeLessThan(13/hz+.035);
  expect(stats.hips).toBeLessThan(8/hz+.02);
  expect(stats.up).toBeLessThan(-.4);
});
