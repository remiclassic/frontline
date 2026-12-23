import {expect,it} from 'vitest';
import {Mesh,Vector3} from 'three/webgpu';
import {characterKit} from '../src/render/creatures/Species';
import {MotionStudy,type Action} from '../src/dev/MotionStudy';
import {ContactMeter} from '../src/dev/MotionMonitor';
import {CharacterRig} from '../src/render/creatures/CharacterRig';
import {FIGURE} from '../src/render/creatures/Figure';
import type {CharacterId} from '../src/render/creatures/Fox';
import {WEAPONS} from '../src/config';
import {BattleClock} from '../src/sim/BattleClock';
import {refillDuration} from '../src/render/ReloadPhase';

function fixture(id:CharacterId,action:Action,item:string){
  const study=new MotionStudy(id,'forward left',action,item);
  const s=study.soldier, rig=new CharacterRig(s,null,'nwc',false,id);
  const meter=new ContactMeter();
  function update(){
    study.step(1/60);
    rig.root.position.copy(s.pos);
    rig.root.rotation.y=s.yaw;
    rig.update(s,study.frame);
    meter.sample(rig,s,1/60,study.frame);
  }
  return {s,rig,study,meter,update};
}

it('keeps the skinned wrists on the prop through directional travel across all eight skeletons',()=>{
  for(const id of Object.keys(FIGURE) as CharacterId[]){
    const {s,rig,study,meter,update}=fixture(id,'aim','dmr');
    for(let i=0;i<60;i++)update();
    expect(meter.held).toEqual([true,true]);
    expect(rig.joints.hands[1].z,id).toBeLessThan(-.12);
    for(const key of ['rifle','carbine','lmg','pistol','pdw','optic','repair','medkit','grenade','sandbag']){
      s.slot.def=WEAPONS[key];
      for(let i=0;i<9;i++)update();
      expect(meter.gripPeak,id+' '+key).toBeLessThan(3);
    }
    // A real wrist error must be visible to the instrument, even when
    // the requested IK position itself is still perfectly aligned.
    rig.joints.paws[1].mesh.position.x+=.024;
    meter.sample(rig,s,1/60,study.frame);
    expect(meter.gripPeak).toBeGreaterThan(20);
    rig.disposeCape();
  }
},20000);

it('normalizes skin weights, shares the cut and keeps fingers independent on promotion from mid detail',()=>{
  const a=fixture('fox','aim','rifle'),b=fixture('fox','none','bandage');
  a.update();b.update();
  const paw=a.rig.joints.paws[0],mesh=paw.mesh;
  expect(mesh.geometry).toBe(b.rig.joints.paws[0].mesh.geometry);
  expect(mesh.skeleton).not.toBe(b.rig.joints.paws[0].mesh.skeleton);
  expect(mesh.skeleton.bones.length).toBe(16);
  for(const finger of paw.fingers)expect(finger.children[0].children[0].name).toMatch(/tip$/);
  const {skinWeight,skinIndex}=mesh.geometry.attributes;
  let mixed=0;
  for(let i=0;i<skinWeight.count;i++){
    expect(skinWeight.getX(i)+skinWeight.getY(i)).toBeCloseTo(1,6);
    if(skinWeight.getX(i)*skinWeight.getY(i)>0)mixed++;
    expect(skinIndex.getY(i)).toBeLessThan(mesh.skeleton.bones.length);
  }
  expect(mixed).toBeGreaterThan(24);
  a.rig.setLod(1);a.update();
  expect(mesh.visible).toBe(false);
  a.rig.setLod(0);a.update();
  expect(mesh.visible).toBe(true);
  expect(paw.fingers[0].quaternion.angleTo(paw.fingers[3].quaternion)).toBeGreaterThan(.05);
  a.rig.disposeCape();b.rig.disposeCape();
});

it('splits the finished wardrobe at its seams and settles belt and pack independently',()=>{
  const {rig,s,study}=fixture('badger','none','rifle');
  const pack=rig.root.getObjectByName('Pack') as Mesh;
  const belt=rig.root.getObjectByName('Belt gear') as Mesh;
  const coat=pack.parent as Mesh, whole=characterKit('badger',0).torso;
  for(const key of ['position','normal','color','finish']){
    expect([coat,belt,pack].reduce((n,part)=>n+part.geometry.attributes[key].count,0)).toBe(whole.attributes[key].count);
  }
  // Isolate the forward acceleration impulse from the walking cycle.
  study.frame.t=4;study.frame.move=0;
  s.gait.accelForward=24;s.gait.accelSide=-8;
  study.frame.dt=.09;
  rig.update(s,study.frame);
  expect(pack.rotation.x*belt.rotation.x).toBeLessThan(0);
  expect(Math.abs(pack.rotation.x)).toBeLessThan(.13);
  const shared=coat.geometry;
  rig.setLod(1);
  expect(pack.visible||belt.visible).toBe(false);
  expect(coat.geometry).toBe(characterKit('badger',1).torso);
  rig.setLod(0);
  expect(coat.geometry).toBe(shared);
  expect(pack.visible&&belt.visible).toBe(true);
  rig.disposeCape();
});

it('keeps the field charge on the glove through the cache refill',()=>{
  for(const id of ['emberwake','shatterbell']){
    const {s,rig,update,meter}=fixture('squirrel','reload',id);
    update();
    const {insert}=rig.interaction,original=rig.joints.item.geometry;
    const edge=new Vector3();
    let contacts=0;
    for(let i=0;i<(refillDuration(id)+.65)*60;i++){
      update();
      const phase=rig.interaction.layers.reloadPhase;
      if(phase<.3||phase>.5)continue;
      expect(insert.visible,id).toBe(true);
      edge.set(-.045,-.11,0).applyMatrix4(insert.matrixWorld);
      expect(edge.distanceTo(meter.wrists[0]),id).toBeLessThan(.012);
      expect(s.reloadT).toBe(0);
      contacts++;
    }
    expect(contacts).toBeGreaterThan(12);
    expect(insert.visible).toBe(false);
    expect(rig.joints.item.geometry).toBe(original);
    rig.disposeCape();
  }
});

it('transfers the visible insert to the animated glove and rejoins the batched model on completion or interruption',()=>{
  for(const [action,item] of [['reload','rifle'],['empty reload','lmg'],['reload','pistol']] as const){
    const {s,rig,study,update,meter}=fixture('squirrel',action,item);
    update();
    const {insert}=rig.interaction,original=rig.joints.item.geometry;
    let samples=0;
    const extent=new Vector3(),v=new Vector3();
    for(let i=0;i<(s.slot.def.reload+.65)*60;i++){
      update();
      if(!insert.visible)continue;
      if(s.reloadT/s.slot.def.reload<.48||s.reloadT/s.slot.def.reload>.73)continue;
      if(!insert.geometry.boundingBox)insert.geometry.computeBoundingBox();
      extent.copy(insert.geometry.boundingBox!.min);
      v.set(extent.x,extent.y,0).applyMatrix4(insert.matrixWorld);
      expect(v.distanceTo(meter.wrists[0]),item).toBeLessThan(.012);
      expect(rig.joints.item.geometry).not.toBe(original);
      samples++;
    }
    expect(samples).toBeGreaterThan(8);
    expect(insert.visible).toBe(false);
    expect(rig.joints.item.geometry).toBe(original);
    expect(meter.gripPeak).toBeLessThan(3);
    s.reloadT=s.slot.def.reload*.65;
    rig.update(s,{...study.frame,t:10});
    expect(insert.visible).toBe(true);
    s.reloadT=0;
    rig.update(s,{...study.frame,t:10.016});
    expect(insert.visible).toBe(false);
    expect(rig.joints.item.geometry).toBe(original);
    rig.disposeCape();
  }
});

it('consumes every world tick once from 20 to 240 Hz and drops accumulated time between battles',()=>{
  for(const hz of [20,24,30,45,60,90,120,144,165,240]){
    const clock=new BattleClock();
    let count=0,time=0;
    const step=(dt:number)=>{count++;time+=dt;};
    for(let n=0;n<hz*3;n++)clock.advance(1/hz,step);
    expect(count).toBe(180);
    expect(time).toBeCloseTo(3,8);
    clock.advance(1/120,step);clock.reset();clock.advance(1/120,step);
    expect(count).toBe(180);
    clock.advance(16,step);
    expect(count).toBe(183);
  }
});
