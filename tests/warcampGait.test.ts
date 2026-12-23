import {expect,it} from 'vitest';
import {Vector3} from 'three/webgpu';
import {CLASS_IDS,type ClassId} from '../src/config';
import {Soldier} from '../src/sim/Soldier';
import {CampRig} from '../src/warcamp/CampActor';

function walk(cls:ClassId,speed:number,hz:number,side=0){
  const s=new Soldier(1,'Walk',0,cls);
  s.state='alive';
  const rig=new CampRig(s,null,true);
  const dt=1/hz,frame={dt,t:0,move:Math.min(1,Math.hypot(speed,side)/3.4),crouch:0,prone:0,lie:0,kick:0,reviving:false,ground:()=>0};
  const height:number[]=[],shift:number[]=[],hand:number[]=[],gaze:number[]=[],ear:number[]=[];
  const j=rig.joints,dir=new Vector3();
  const ears=j.head.children.filter(o=>o.position.y>.09&&Math.abs(o.position.x)>.02);
  for(let n=0;n<3*hz;n++){
    s.gait.begin(s);
    s.pos.z-=speed*dt;s.pos.x+=side*dt;
    s.gait.finish(s,dt);
    frame.t+=dt;
    rig.root.position.copy(s.pos);
    rig.update(s,frame);
    rig.relax(s,frame.t,dt,frame.move,'idle',false,false,frame.ground);
    if(n<hz)continue;
    height.push(j.hips.position.y);
    shift.push(j.hips.position.x);
    hand.push(j.hands[1].z);
    j.head.getWorldDirection(dir);
    gaze.push(dir.x);
    if(ears.length>=2)ear.push(ears[0].rotation.x-ears[1].rotation.x);
  }
  rig.dispose();
  const span=(a:number[])=>Math.max(...a)-Math.min(...a);
  const diff=height.slice(1).map((y,i)=>y-height[i]);
  return {height:span(height),shift:span(shift),hand:span(hand),gaze:span(gaze),ear:span(ear),
    peak:Math.max(...diff.map(Math.abs)),jolt:Math.max(...diff.slice(1).map((d,i)=>Math.abs(d-diff[i])))};
}

it.each([30,60,120])('cushions both Fern’s walk and Clover’s regular forward pace at %i Hz',hz=>{
  for(const speed of [1.33,1.6,4.6]){
    const frame=walk('medic',speed,hz);
    expect(frame.peak*hz).toBeLessThan(speed<2?.39:.84);
    expect(frame.jolt*hz*hz).toBeLessThan(speed<2?12:24);
    expect(frame.height).toBeGreaterThan(.021);
    expect(frame.height).toBeLessThan(.054);
    expect(frame.shift).toBeGreaterThan(.019);
    expect(frame.gaze).toBeLessThan(.21);
    expect(frame.ear).toBeGreaterThan(.026);
  }
});

it('clears raised paving in one continuous arc without moving the loaded boot',()=>{
  const s=new Soldier(1,'Fern',0,'medic');
  s.state='alive';
  const rig=new CampRig(s,null,false);
  const ground=(_x:number,z:number)=>Math.cos(z*5.3)>.35?.091:0;
  const dt=1/60,frame={dt,t:0,move:.4,crouch:0,prone:0,lie:0,kick:0,reviving:false,ground,paving:true};
  const last=[new Vector3(),new Vector3()],held=[false,false],p=new Vector3();
  let rise=0,maxStep=0,slip=0,onStone=0,onSoil=0;
  for(let n=0;n<300;n++){
    s.gait.begin(s);s.pos.z-=1.33*dt;s.gait.finish(s,dt);
    frame.t+=dt;
    rig.root.position.copy(s.pos);
    rig.update(s,frame);
    rig.relax(s,frame.t,dt,frame.move,'idle',false,false,ground);
    for(let i=0;i<2;i++){
      rig.boot[i].localToWorld(p.set(0,0,-.05));
      const contact=rig.support[i].planted;
      if(n>60){
        rise=Math.max(rise,p.y);
        maxStep=Math.max(maxStep,Math.abs(p.y-last[i].y));
        if(contact&&held[i])slip=Math.max(slip,last[i].distanceTo(p));
        if(contact&&p.y>.085)onStone++;
        if(contact&&p.y<.005)onSoil++;
      }
      last[i].copy(p);held[i]=contact;
    }
  }
  rig.dispose();
  expect(rise).toBeGreaterThan(.12);
  expect(maxStep).toBeLessThan(.033);
  expect(slip).toBeLessThan(.001);
  expect(onStone).toBeGreaterThan(20);
  expect(onSoil).toBeGreaterThan(20);
});

it('lets the arms swing across a stride and open out for sideways steps',()=>{
  for(const cls of CLASS_IDS){
    const forward=walk(cls,1.6,60),strafe=walk(cls,0,60,1.6);
    expect(forward.hand,cls).toBeGreaterThan(.23);
    expect(strafe.hand,cls).toBeLessThan(forward.hand*.46);
    expect(forward.peak,cls).toBeLessThan(.008);
  }
});
