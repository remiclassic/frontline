import { expect, it, onTestFinished } from 'vitest';
import { Scene, Vector3 } from 'three/webgpu';
import { CLASS_IDS, type ClassId } from '../src/config';
import type { Game } from '../src/Game';
import { FIGURE } from '../src/render/creatures/Figure';
import { CampActor } from '../src/warcamp/CampActor';

function performer(cls:ClassId,hero=false){
  const camera={position:new Vector3(8,1,-2)}, settings={data:{reducedMotion:false}};
  const game={gr:{scene:new Scene(),camera},terrain:{heightAt:()=>0},col:{groundTop:()=>0},settings};
  const actor=new CampActor(game as unknown as Game,0,cls,null,hero);
  onTestFinished(()=>actor.dispose());
  const rig=actor['rig'], j=rig.joints, f=FIGURE[rig.character];
  const wrists=[new Vector3(),new Vector3()];
  let z=0;
  function frame(dt=1/30,speed=0){
    z-=dt*speed;
    actor.tick(dt,8,z,0,speed);
    // Measure the solved arms in chest space, including the shoulder arc.
    for(let i=0;i<2;i++)wrists[i].set(0,-f.fore,0)
      .applyQuaternion(j.armL[i].quaternion).add(j.armL[i].position)
      .applyQuaternion(j.armU[i].quaternion).add(j.armU[i].position);
  }
  return {actor,rig,j,frame,wrists,camera,settings,span:f.arm+f.fore};
}

it.each(CLASS_IDS)('%s changes the resting elbow with the weight-bearing hip, without sliding either boot',cls=>{
  const {frame,rig,j,wrists,span}=performer(cls);
  const planted=[new Vector3(),new Vector3()], sole=new Vector3();
  let left=0,right=0,slip=0;
  for(let n=0;n<360;n++){
    frame();
    const lift=(wrists[1].y-wrists[0].y)/span;
    if(j.hips.position.x>.035)right=Math.max(right,lift);
    if(j.hips.position.x<-.035)left=Math.max(left,-lift);
    for(let i=0;i<2;i++){
      rig.boot[i].getWorldPosition(sole);
      if(!n)planted[i].copy(sole);
      slip=Math.max(slip,sole.distanceTo(planted[i]));
    }
  }
  expect(Math.min(left,right)).toBeGreaterThan(.26);
  expect(slip).toBeLessThan(.001);
});

it('keeps the same free arm across the detail switch and settles both hands for reduced motion',()=>{
  const {actor,frame,wrists,camera,settings}=performer('leader',true);
  for(let n=0;n<40;n++)frame();
  expect(wrists[1].y-wrists[0].y).toBeGreaterThan(.13);
  camera.position.z=-45;
  frame();
  const arms=actor['farArms'];
  expect(arms[1].rotation.x-arms[0].rotation.x).toBeGreaterThan(.2);
  camera.position.z=-2;
  settings.data.reducedMotion=true;
  for(let n=0;n<60;n++)frame();
  expect(Math.abs(wrists[1].y-wrists[0].y)).toBeLessThan(.002);
});

it.each([30,60,120])('drives each sprint arm behind the hip and through to the chest at %i Hz',hz=>{
  const {frame,wrists,span,j}=performer('medic',true);
  const back=[0,0],front=[0,0];
  // Start with the hand up by the strap, then interrupt the hold and brake.
  for(let n=0;n<2*hz;n++)frame(1/hz);
  const prior=j.armU.map(arm=>arm.quaternion.clone());
  let spread=0,peak=0;
  for(let n=0;n<2*hz;n++){
    frame(1/hz,n<1.5*hz?7.7:0);
    j.armU.forEach((arm,i)=>{
      peak=Math.max(peak,prior[i].angleTo(arm.quaternion)*hz);
      prior[i].copy(arm.quaternion);
    });
    if(n<hz/2||n>=1.5*hz)continue;
    spread=Math.max(spread,Math.abs(j.armU[1].position.z-j.armU[0].position.z));
    wrists.forEach((p,i)=>{
      back[i]=Math.max(back[i],p.z/span);
      front[i]=Math.max(front[i],-p.z/span);
    });
  }
  expect(Math.min(...back)).toBeGreaterThan(.24);
  expect(Math.min(...front)).toBeGreaterThan(.5);
  expect(spread).toBeGreaterThan(.044);
  expect(peak).toBeLessThan(25);
});
