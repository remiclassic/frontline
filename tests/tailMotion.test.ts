import { expect, it, onTestFinished } from 'vitest';
import { Mesh, Vector3 } from 'three/webgpu';
import { MotionStudy } from '../src/dev/MotionStudy';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { characterKit } from '../src/render/creatures/Species';
import { rowan } from '../src/warcamp/Rowan';

function actor(id:MotionStudy['id'],travel:MotionStudy['travel']='idle') {
  const study=new MotionStudy(id,travel,'none','rifle');
  const {soldier:s,frame}=study;
  const rig=id==='rowan'?new CharacterRig(s,null,'nwc',false,rowan.frame,rowan.kit):new CharacterRig(s,null,'nwc',false,id);
  if(id==='rowan')rig.motionStyle='lion';
  onTestFinished(()=>rig.disposeCape());
  const kit=id==='rowan'?rowan.kit(0):characterKit(id,0);
  const parts=kit.tail.map(g=>rig.root.getObjectByProperty('geometry',g) as Mesh);
  function advance(dt:number,turn?:number) {
    study.step(dt);
    if(turn!==undefined){
      frame.poise=0;
      s.gait.turnRate=turn;
    }
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,frame);
  }
  return {rig,parts,advance};
}

it.each([20,30,60,120])('lets a turn travel from the socket to the tip and settle at %i Hz',hz=>{
  const {parts,advance,rig}=actor('fox');
  const dt=1/hz;
  for(let i=0;i<hz/2;i++)advance(dt,0);
  const rest=parts.map(m=>m.rotation.y);
  const yaw=(i:number)=>parts[i].rotation.y-rest[i];
  // Isolate the turn from voluntary idle movement. While the root swings
  // away, the last section still points back toward its starting heading.
  for(let i=0;i<hz/5;i++)advance(dt,4);
  expect(yaw(0)).toBeLessThan(-.24);
  expect(yaw(2)).toBeGreaterThan(.05);
  rig.setLod(1);
  for(let i=0;i<hz/5;i++)advance(dt,0);
  expect(Math.abs(yaw(0))).toBeLessThan(.04);
  expect(yaw(2)).toBeLessThan(-.2);
  for(let i=0;i<hz;i++)advance(dt,0);
  for(let j=0;j<3;j++)expect(Math.abs(yaw(j))).toBeLessThan(.01);
  for(let i=0;i<hz/5;i++)advance(dt,-4);
  expect(yaw(0)).toBeGreaterThan(.24);
  advance(.5,0); // replay seek
  for(let j=0;j<3;j++)expect(Math.abs(yaw(j))).toBeLessThan(.01);
});

it('bobs short tails at rest and settles them when idle movement is disabled',()=>{
  for(const id of ['badger','owl','rabbit','stag'] as const){
    const {parts:[root],advance}=actor(id);
    const angles:number[]=[];
    for(let i=0;i<240;i++){
      advance(1/30);
      angles.push(root.rotation.x);
    }
    expect(Math.max(...angles)-Math.min(...angles),id).toBeGreaterThan(.07);
    for(let i=0;i<30;i++)advance(1/30,0);
    const quiet=root.quaternion.clone();
    for(let i=0;i<30;i++)advance(1/30,0);
    expect(root.quaternion.angleTo(quiet),id).toBeLessThan(.001);
  }
});

it('bends the last joint in two axes while idle and keeps the paddle heavier than the brush',()=>{
  const sweep=new Map<string,number>();
  for(const id of ['fox','squirrel','otter','beaver','rowan'] as const){
    const {parts,advance}=actor(id);
    const tip=parts.at(-1)!;
    expect(parts.length,id).toBe(id==='beaver'?2:3);
    const pitch:number[]=[],yaw:number[]=[];
    for(let i=0;i<240;i++){
      advance(1/30);
      pitch.push(tip.rotation.x);
      yaw.push(tip.rotation.y);
    }
    expect(Math.max(...pitch)-Math.min(...pitch),id).toBeGreaterThan(.04);
    const range=Math.max(...yaw)-Math.min(...yaw);
    expect(range,id).toBeGreaterThan(.08);
    sweep.set(id,range);
  }
  expect(sweep.get('beaver')!).toBeLessThan(.6*sweep.get('fox')!);
});

it('keeps long tails above a flat floor through footfalls, braking, low stances and pivots',()=>{
  const p=new Vector3();
  for(const id of ['fox','squirrel','otter','beaver','rowan'] as const){
    for(const travel of ['sprint stop','pivot','crouch walk','dodge'] as const){
      const {rig,parts,advance}=actor(id,travel);
      let lowest=Infinity;
      for(let i=0;i<108;i++){
        if(i===54)rig.setLod(1);
        advance(1/30);
        rig.root.updateMatrixWorld(true);
        for(const mesh of parts){
          const pos=mesh.geometry.attributes.position;
          for(let j=0;j<pos.count;j++){
            const height=p.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).y;
            lowest=Math.min(lowest,height);
          }
        }
      }
      expect(lowest,id+' '+travel).toBeGreaterThan(-.005);
    }
  }
});
