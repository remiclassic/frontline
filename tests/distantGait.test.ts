import { expect, it, onTestFinished } from 'vitest';
import { Scene, Vector3 } from 'three/webgpu';
import type { Game } from '../src/Game';
import { TAU } from '../src/core/math';
import { CampActor } from '../src/warcamp/CampActor';

const strides=[1.5,4.6,7.7].flatMap(speed=>[[speed,0,-1],[speed,0,1],[speed,1,0]]);
it.each(strides)('lifts and plants the distant boot at %f m/s in direction (%i, %i)',(speed,dx,dz)=>{
  const game={
    gr:{scene:new Scene(),camera:{position:new Vector3(0,2,55)}},
    settings:{data:{reducedMotion:false}},
    terrain:{heightAt:()=>0},col:{groundTop:()=>0},
  } as unknown as Game;
  const actor=new CampActor(game,1,'medic'),s=actor.soldier;
  onTestFinished(()=>actor.dispose());
  const last=[new Vector3(),new Vector3()],planted=[false,false],clearance=[0,0];
  const step=speed/60;
  let slip=0,skim=0,contacts=0,lowest=0;
  for(let frame=0;frame<125;frame++){
    actor.tick(1/60,dx*frame*step,dz*frame*step,0,speed);
    actor.root.updateMatrixWorld(true);
    if(frame<10)continue;
    for(let i=0;i<2;i++){
      const leg=actor['legs'][i],box=leg.geometry.boundingBox!;
      const toe=new Vector3(0,box.min.y,box.min.z).applyMatrix4(leg.matrixWorld);
      const heel=new Vector3(0,box.min.y,box.max.z).applyMatrix4(leg.matrixWorld);
      const beat=(s.walkPhase/TAU+(i?0:.5))%1;
      lowest=Math.min(lowest,heel.y,toe.y);
      if(frame>10 && toe.y<.02 && last[i].y<.02)
        skim=Math.max(skim,Math.hypot(toe.x-last[i].x,toe.z-last[i].z));
      if(beat<s.gait.stance){
        expect(Math.max(Math.abs(heel.y),Math.abs(toe.y))).toBeLessThan(.001);
        if(planted[i]){slip=Math.max(slip,toe.distanceTo(last[i]));contacts++;}
      }else clearance[i]=Math.max(clearance[i],Math.min(toe.y,heel.y));
      last[i].copy(toe);
      planted[i]=beat<s.gait.stance;
    }
  }
  expect(contacts).toBeGreaterThan(speed>1.5?35:90);
  expect(slip).toBeLessThan(.001);
  expect(lowest).toBeGreaterThan(-.001);
  expect(Math.min(...clearance)).toBeGreaterThan(speed>1.5?.17:.11);
  if(speed>1.5)expect(skim).toBeLessThan(.008);

  // Stopping during a swing must restore both feet to the ground.
  for(let frame=0;frame<30;frame++)actor.tick(1/60,dx*124*step,dz*124*step,0);
  actor.root.updateMatrixWorld(true);
  for(const leg of actor['legs']){
    const corner=leg.geometry.boundingBox!.min.clone().applyMatrix4(leg.matrixWorld);
    expect(Math.abs(corner.y)).toBeLessThan(.001);
  }
});
