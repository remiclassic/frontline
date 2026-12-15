import { expect, it, onTestFinished } from 'vitest';
import { Box3, Mesh, Scene, Vector3 } from 'three/webgpu';
import type { Game } from '../src/Game';
import { CLASS_IDS } from '../src/config';
import { signaturesFor } from '../src/core/Celebrations';
import { DEFAULT_LOOK } from '../src/core/Career';
import { HonorActors } from '../src/render/HonorActors';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { CampActor } from '../src/warcamp/CampActor';
import { SocialPose } from '../src/warcamp/Emotes';

const clips=CLASS_IDS.flatMap(cls=>signaturesFor(CLASS_CHARACTER[cls]).map(move=>({cls,move})));

it.each(clips)('$move.label moves the whole character without breaking foot contact or the portrait frame',({cls,move})=>{
  const player=new Soldier(7,'You',0,cls);
  const stage=new HonorActors({player} as Match,[player],null,{...DEFAULT_LOOK,celebration:move.id});
  onTestFinished(()=>stage.dispose());
  const actor=stage.actors[0],{rig}=stage['cast'][0];
  const bounds=new Box3(),part=new Box3(),sole=new Vector3(),arm=new Box3();
  let footHeight=0,slip=0,air=0,jaw=0;
  for(let n=0;n<Math.ceil(30*move.duration);n++){
    stage.update(1/30,false);
    actor.updateMatrixWorld(true);
    actor.traverseVisible(node=>{
      if(!(node instanceof Mesh))return;
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      bounds.union(part.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
    });
    const feet=rig.contacts;
    if(!feet.some(f=>f.planted))air++;
    rig.boot.forEach((boot,i)=>{
      sole.setFromMatrixPosition(boot.matrixWorld);
      footHeight=Math.max(sole.y,footHeight);
      if(feet[i].planted)slip=Math.max(slip,Math.abs(sole.y));
    });
    arm.expandByPoint(rig.joints.hands[1]);
    jaw=Math.max(jaw,rig.joints.head.morphTargetInfluences![0]);
  }
  expect(bounds.max.y).toBeLessThan(2.3);
  expect(slip).toBeLessThan(.003);
  expect(footHeight).toBeGreaterThan(.055);
  expect(air>0).toBe(['rabbit-heart','squirrel-spring'].includes(move.id));
  expect(arm.getSize(sole).length()).toBeGreaterThan(.25);
  expect(jaw).toBeGreaterThan(.25);
});

it('times the confetti to the finish and clears it when motion is reduced',()=>{
  const player=new Soldier(7,'You',0,'medic');
  const stage=new HonorActors({player} as Match,[player],null,{...DEFAULT_LOOK,celebration:'rabbit-heart'});
  onTestFinished(()=>stage.dispose());
  const rig=stage['cast'][0].rig;
  expect(rig['flourish']?.visible).toBe(false);
  for(let n=0;n<78;n++)stage.update(1/30,false);
  expect(rig['flourish']?.visible).toBe(true);
  stage.update(0,true);
  expect(rig['flourish']?.visible).toBe(false);
});

it('holds a distinct finish for every move and removes steps and hops with reduced motion',()=>{
  const finishes=new Set<string>();
  for(const {move} of clips){
    const pose=new SocialPose();
    for(let i=1;i<=60;i++)pose.update(move.character,move.id,i/60,1/60,true);
    const left=pose.left.clone(),right=pose.right.clone();
    for(let n=0;n<30;n++){
      pose.update(move.character,move.id,1+n/30,1/30,true);
      expect(pose.step).toBe(0);
      expect(pose.lift).toBe(0);
      expect(pose.left).toEqual(left);
      expect(pose.right).toEqual(right);
    }
    const motion=new SocialPose();
    motion.update(move.character,move.id,.79*move.duration,.05,false);
    expect(motion.left).toEqual(left);
    expect(motion.right).toEqual(right);
    finishes.add([move.character,...left.toArray(),...right.toArray()].join('/'));
  }
  expect(finishes.size).toBe(24);
});

it('expires signatures on their own beat and hands control back to movement',()=>{
  const game={gr:{scene:new Scene(),camera:{position:new Vector3()}},terrain:{heightAt:()=>0},
    col:{groundTop:()=>0},settings:{data:{reducedMotion:false}}} as unknown as Game;
  const actor=new CampActor(game,1,'medic',null,true);
  onTestFinished(()=>actor.dispose());
  for(const {id,duration} of signaturesFor('rabbit')){
    actor.emote(id);
    actor.tick(duration-.04,8,0,0);
    expect(actor.emoteName).toBe(id);
    actor.tick(.06,8,0,0);
    expect(actor.emoteName).toBe('idle');
    actor.emote(id);
    actor.tick(.04,8,0,0,2);
    expect(actor.emoteName).toBe('idle');
  }
});
