import {it,expect} from 'vitest';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {Soldier} from '../src/sim/Soldier';
import {CLASS_IDS} from '../src/config';

class Pose extends CharacterRig {
  get side(){return this.lateral;}
  get impact(){return this.landing;}
  get height(){return this.foot[0].y;}
  get width(){return this.foot[1].x-this.foot[0].x;}
}
for(const cls of CLASS_IDS) it(cls+' uses resolved travel and settles after a vault',()=>{
  const s=new Soldier(1,'Test',0,cls);s.state='alive';
  const rig=new Pose(s,null);
  const frame={dt:1/60,t:0,lie:0,prone:0,crouch:0,move:1,kick:0,reviving:false,ground:()=>0};
  const advance=(n:number)=>{
    for(let j=0;j<n;j++){
      frame.t+=frame.dt;s.pos.x+=0.035;
      rig.update(s,frame);
      expect(rig.width).toBeGreaterThan(0.1);
    }
  };
  advance(30);expect(rig.side).toBeGreaterThan(0.9);
  s.vaulting=s.airborne=true;advance(20);expect(rig.height).toBeGreaterThan(0.4);
  rig.setLod(1);s.vaulting=s.airborne=false;advance(1);
  expect(rig.impact).toBeGreaterThan(0.5);advance(50);
  expect(rig.impact).toBeLessThan(0.01);
  rig.root.updateMatrixWorld(true);
  let finite=true;rig.root.traverse(q=>{finite&&=q.matrixWorld.elements.every(Number.isFinite);});
  expect(finite).toBe(true);expect(s.pos.y).toBe(0);
});
