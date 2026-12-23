import { expect, it, onTestFinished } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { Preview } from '../src/dev/ViewmodelPreview';

function swimmer(id:'fox'|'squirrel'|'beaver'='fox',speed=2,quiet=false) {
  const d=new Preview(),vm=d.model;
  onTestFinished(()=>vm.dispose());
  d.options.data.reducedMotion=quiet;
  d.select(id,'medkit','swim');
  const g=d.player.gait;
  g.active=true;g.speed=speed;g.forward=1;
  const step=(cycle:number)=>{
    g.strokePhase=cycle*Math.PI*2;
    d.tick(1/60);
  };
  for(let i=0;i<90;i++)step(0);
  return {d,vm,step};
}

it.each(['squirrel','fox','beaver'] as const)('keeps %s wrists attached and alternating through the catch and recovery',id=>{
  const {vm,step}=swimmer(id),[left,right]=vm.arms;
  const v=new Vector3(),w=new Vector3();
  const old=vm.arms.map(a=>({w:a.wrist.clone(),q:a.hand.quaternion.clone()}));
  const path:Vector3[]=[];
  let gap=0,jump=0,rotation=0,asymmetry=0;
  for(let frame=0;frame<=100;frame++){
    step(frame/100);
    path.push(left.hand.position.clone());
    if(frame>=50){
      v.copy(path[frame-50]);v.x*=-1;
      asymmetry=Math.max(asymmetry,v.distanceTo(right.hand.position));
    }
    vm.arms.forEach((a,i)=>{
      gap=Math.max(gap,v.copy(a.pose.wrist).applyMatrix4(a.hand.matrixWorld).distanceTo(a.forearm.position),
        w.set(0,0,.375).applyMatrix4(a.forearm.matrixWorld).distanceTo(a.upper.position));
      jump=Math.max(jump,old[i].w.distanceTo(a.wrist));
      rotation=Math.max(rotation,old[i].q.angleTo(a.hand.quaternion));
      old[i].w.copy(a.wrist);old[i].q.copy(a.hand.quaternion);
    });
  }
  expect(gap).toBeLessThan(1e-6);
  expect(jump).toBeLessThan(.03);
  expect(rotation).toBeLessThan(.09);
  expect(asymmetry).toBeLessThan(.0001);
  expect(path[0].distanceTo(path[100])).toBeLessThan(.0001);
  expect(path[0].z).toBeLessThan(-.77);
  expect(path[44].z).toBeGreaterThan(-.31);
  expect(path[63].x).toBeLessThan(-.45);
  expect(path[78].y).toBeGreaterThan(-.1);
});

it('pitches the fingers down before the pull and relaxes the outer fingertips on the way back',()=>{
  const {vm,step}=swimmer();
  const left=vm.arms[0],v=new Vector3();
  const height=()=>left.joint(4,v).applyMatrix4(left.hand.matrixWorld).y-left.hand.position.y;
  const entry=height();
  step(.12);
  expect(height()).toBeLessThan(entry-.025);
  step(.25);
  const index=left.joint(4,v).x,little=left.joint(19,v).x;
  expect(height()).toBeLessThan(-.067);
  step(.63);
  const elbow=left.elbow.y;
  expect(index-left.joint(4,v).x).toBeGreaterThan(.01);
  expect(little-left.joint(19,v).x).toBeGreaterThan(.02);
  step(.44);
  expect(elbow-left.elbow.y).toBeGreaterThan(.23);
});

it('sculls at rest and holds a steady low reach with reduced motion',()=>{
  for(const quiet of [false,true]){
    const {vm,step}=swimmer('fox',0,quiet);
    const hand=vm.arms[0].hand,origin=hand.position.clone(),rotation=new Quaternion().copy(hand.quaternion);
    step(.5);
    if(quiet){
      expect(hand.position.distanceTo(origin)).toBeLessThan(1e-6);
      expect(hand.quaternion.angleTo(rotation)).toBeLessThan(1e-6);
    }else{
      expect(hand.position.distanceTo(origin)).toBeGreaterThan(.13);
      expect(hand.position.y).toBeLessThan(-.16);
    }
  }
});

it('blends a forward pull into sculling on a change of direction without resetting the stroke',()=>{
  const {d,vm,step}=swimmer();
  const {gait}=d.player;
  gait.forward=-1;
  step(.11);
  expect(vm.motion.swimDrive).toBeGreaterThan(.8);
  for(let i=0;i<60;i++)step(.11+i/100);
  expect(vm.motion.swimDrive).toBeLessThan(.002);
  expect(vm.motion.stroke).toBeCloseTo(gait.strokePhase+d.player.id);
});

it('releases the water pose on a direct transfer to a ladder',()=>{
  const {d,vm,step}=swimmer();
  step(.78);
  const left=vm.arms[0],from=left.hand.position.clone(),q=left.hand.quaternion.clone();
  d.clip='climb';d.tick(1/60);
  expect(left.hand.position.distanceTo(from)).toBeLessThan(.04);
  expect(q.angleTo(left.hand.quaternion)).toBeLessThan(.12);
  for(let i=0;i<18;i++)d.tick(1/60);
  expect(left.hand.morphTargetInfluences!.slice(-2)).toEqual([0,0]);
});
