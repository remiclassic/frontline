import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { cleanup, match, world } from './harness';

const cases=[30,60,120].flatMap(hz=>CLASS_IDS.map((cls,i)=>({hz,cls,side:i%2?1:-1})));

function scene(hz:number,cls:ClassId,side:number,radius=0) {
  const w=world('valley'),m=match(w,{teamSize:4,vehicles:false,events:false},{cls});
  const s=m.player,dt=1/hz;
  const floor=m.col.addBox(0,0,40,40,0,79.9,80);
  const keys=new Set(['KeyW','ShiftLeft']);
  let edge='';
  const input={active:true,buttons:[false,false,false],btnPressed:[],mouseDX:0,mouseDY:0,moveX:0,moveY:0,
    down:(k:string)=>keys.has(k),hit:(k:string)=>edge===k};
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  m.spawn(s,'hq');
  const g=s.gait;
  s.pos.set(0,80,0);pc.yaw=0;
  const rig=new CharacterRig(s,null);
  const {hips,head,legL,paws}=rig.joints;
  const landmarks=[hips,head,...rig.boot,...legL,...paws.map(p=>p.mesh)];
  const previous=landmarks.map(()=>new Vector3()),p=new Vector3();
  const frame={dt,t:0,move:1,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:(_x:number,z:number)=>z<lip&&!side?82.44:80};
  let lip=-30;
  // Measure the solved joints relative to the actor. The wall kick itself
  // may translate the world root faster than a short limb can move.
  const peak={pelvis:0,joint:0};
  function step(count=1,key?:string) {
    if(key)edge=key;
    for(let i=0;i<count;i++){
      pc.update(dt);edge='';
      frame.t=m.time+=dt;
      rig.update(s,frame);rig.root.updateMatrixWorld(true);
      landmarks.forEach((node,j)=>{
        node.getWorldPosition(p);
        if(frame.t>.55){
          const d=p.distanceTo(previous[j]);
          peak.joint=Math.max(peak.joint,d);
          if(!j)peak.pelvis=Math.max(peak.pelvis,d);
        }
        previous[j].copy(p);
      });
    }
  }
  step(hz/2);
  lip=s.pos.z-2.2;
  const obstacle=radius?m.col.addCyl(side*(radius+.43),s.pos.z-.6,radius,80,85):
    side?m.col.addBox(side*1.43,0,1,32,0,80,85):m.col.addBox(0,lip-4,6,4,0,80,82.44);
  onTestFinished(()=>{rig.disposeCape();m.col.remove(obstacle);m.col.remove(floor);cleanup(w,m);});
  keys.add('Space');edge='Space';
  return {g,s,pc,step,keys,rig,previous,peak,lip};
}

test.each(cases)('$cls alternates soles on the wall before a kick at $hz Hz',({hz,cls,side})=>{
  const {g,step,keys,rig,previous,peak}=scene(hz,cls,side);
  const sole=[0,0];
  let bank=0;
  for(let i=0;i<Math.round(hz*.58);i++) {
    step();
    if(g.wallRun<.99)continue;
    bank=Math.max(bank,side*(previous[0].x-previous[1].x));
    for(let j=0;j<2;j++)sole[j]=Math.max(sole[j],side*previous[j+2].x);
  }
  expect(g.mode).toBe('wallRun');
  expect(rig.support.every(q=>!q.planted)).toBe(true);
  keys.delete('Space');step(Math.round(.1*hz));
  expect(g.wallKick).toBeGreaterThan(.8);
  step(Math.round(.67*hz));
  expect(bank).toBeGreaterThan(.15);
  expect(Math.min(...sole)).toBeGreaterThan(.34);
  expect(peak.joint).toBeLessThan(13/hz+.035);
  expect(peak.pelvis).toBeLessThan(7/hz+.025);
});

test.each([-1,1])('the rig follows a tight bend past a half turn on side %i',side=>{
  const {g,step,peak,keys}=scene(120,'scout',side,1.3);
  step(100);
  expect(g.mode).toBe('wallRun');
  expect(g.wallSide*side).toBeLessThan(0);
  expect(g.wallForward).toBeGreaterThan(0);
  keys.delete('Space');step(30);
  expect(peak.joint).toBeLessThan(.15);
  expect(peak.pelvis).toBeLessThan(.09);
});

test('a direct kick holds the pushing leg when looking across the wall normal',()=>{
  const {g,pc,s,step,keys,previous,lip,peak}=scene(120,'leader',0);
  keys.delete('Space');
  for(let i=0;i<50&&s.pos.z-lip>.74;i++)step();
  pc.yaw=-.04;
  step(11,'Backslash');
  expect(g.wallKick).toBeGreaterThan(.9);
  const leg=previous[2].y<previous[3].y?2:3;
  pc.yaw=.04;
  step(4);
  expect(previous[leg].y).toBeLessThan(previous[5-leg].y);
  expect(peak.joint).toBeLessThan(.15);
});

test.each(cases)('$cls grips the lip with both paws and steps onto the top at $hz Hz',({hz,cls})=>{
  const {g,s,step,peak,previous,lip}=scene(hz,cls,0);
  let contact=0;
  for(let i=0;i<hz;i++) {
    step();
    if(g.scramble>.95 && g.scramblePhase<.43) {
      const gap=previous.slice(6).map(v=>Math.hypot(v.z+s.pos.z-lip+.08,v.y+s.pos.y-82.486));
      if(Math.max(...gap)<.09)contact+=1/hz;
    }
  }
  expect(s.pos.y).toBeCloseTo(82.44);
  expect(contact).toBeGreaterThan(.055);
  expect(peak.joint).toBeLessThan(13/hz+.035);
  expect(peak.pelvis).toBeLessThan(7/hz+.025);
});
