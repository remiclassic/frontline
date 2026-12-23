import {test,expect} from 'vitest';
import {MotionStudy} from '../src/dev/MotionStudy';
import {LibraryPose,motionClips} from '../src/render/creatures/LibraryPose';

test('both libraries decode and give finite rig samples',()=>{
  const pose=new LibraryPose();
  for(const key of motionClips){
    pose.read(key,.23,1);
    expect(pose.chest.length(),key).toBeCloseTo(1);
    for(const side of pose.sides)expect(side.knee.length(),key).toBeCloseTo(1);
  }
});
test('field swords chain three hits and reset on a pause or equipment change',()=>{
  const s=new MotionStudy('fox','idle','melee','sabre').soldier;
  const hit=(time:number,id='sabre')=>{
    s.chainSword(id,time,.6);s.lastShotT=time;return s.swordStep;
  };
  expect([hit(0),hit(.61),hit(1.22),hit(2),hit(4),hit(4.61,'winterblade'),hit(5.22,'rifle')]).toEqual([1,2,3,1,1,1,0]);
});
test('a slide plays entry, coast and exit on the traversal clock',()=>{
  const m=new MotionStudy('fox','slide','none','rifle'),p=new LibraryPose();
  const seen=new Set<string>();
  for(let i=0;i<95;i++){
    m.step(1/60);
    p.locomotion(m.soldier,m.frame.t,1/60,m.frame.move,0,0);
    if(m.soldier.gait.mode==='slide')seen.add(p.key);
  }
  expect([...seen]).toEqual(['Slide_Start','Slide_Loop','Slide_Exit']);
});
