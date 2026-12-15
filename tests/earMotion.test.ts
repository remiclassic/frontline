import { expect, it, onTestFinished } from 'vitest';
import { SoundCues } from '../src/audio/SoundCues';
import { MotionStudy } from '../src/dev/MotionStudy';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { characterKit } from '../src/render/creatures/Species';

function pair(id:'fox'|'rabbit'|'otter',hz=60) {
  const study=new MotionStudy(id,'idle','none','rifle');
  const {soldier:s,frame}=study;
  const sounds=new SoundCues(()=>frame.t);
  const actors=[0,1].map(()=>{
    const rig=new CharacterRig(s,null,'nwc',false,id);
    const ears=characterKit(id,0).ears.map(g=>rig.root.getObjectByProperty('geometry',g)!);
    onTestFinished(()=>rig.disposeCape());
    return {rig,ears};
  });
  actors[0].rig.sounds=sounds;
  function tick(seconds:number,yaw=0,poise=1){
    for(let i=0;i<Math.round(seconds*hz);i++){
      study.step(1/hz);
      s.yaw=yaw;
      frame.poise=poise;
      for(const {rig} of actors)rig.update(s,frame);
    }
    return actors[0].ears.map((ear,i)=>ear.rotation.y-actors[1].ears[i].rotation.y);
  }
  function call(x:number,z=0){
    sounds.emit(s.pos.x+x,s.pos.y+1.7,s.pos.z+z,.85,24);
  }
  return {actors,tick,call};
}

it.each([30,60,120])('lets the closer ear lead and then releases the sound at %i Hz',hz=>{
  const {tick,call}=pair('fox',hz);
  tick(.4);
  call(5);
  const [right,left]=tick(.05);
  expect(right).toBeLessThan(-.15);
  expect(Math.abs(left)).toBeLessThan(.04);
  const listening=tick(.16);
  expect(listening[0]).toBeLessThan(-.44);
  expect(listening[1]).toBeLessThan(-.09);
  for(const angle of tick(1))expect(Math.abs(angle)).toBeLessThan(.008);
  call(-5);
  const other=tick(.18);
  expect(other[1]).toBeGreaterThan(.47);
  expect(other[1]).toBeGreaterThan(other[0]);
});

it('tracks a fixed world sound as the head turns past it',()=>{
  const {tick,call}=pair('rabbit');
  tick(.5,-.96);
  call(0,-6);
  expect(tick(.17,-.96)[1]).toBeGreaterThan(.26);
  expect(tick(.24,.96)[0]).toBeLessThan(-.26);
});

it('fans both ears back for a rear sound and leaves quiet poses alone',()=>{
  const {tick,call,actors}=pair('otter');
  tick(.4);
  call(0,4);
  const [a,b]=tick(.18);
  expect(a).toBeLessThan(-.25);
  expect(b).toBeGreaterThan(.25);
  expect(tick(.08,0,0)).toEqual([0,0]);
  for(const {rig} of actors)rig.force.ears=.7;
  call(-3);
  expect(tick(.18)).toEqual([0,0]);
});
