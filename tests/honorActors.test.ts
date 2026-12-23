import { expect, it, onTestFinished } from 'vitest';
import { Box3, Group, Mesh, Vector3 } from 'three/webgpu';
import { CLASS_IDS, TEAMS } from '../src/config';
import { DEFAULT_LOOK } from '../src/core/Career';
import { HonorActors } from '../src/render/HonorActors';
import { tournamentKit } from '../src/render/MeleeArt';
import type { EntityViews } from '../src/render/Views';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';

it('reserves the player pose, keeps faction and field cosmetics, and leaves fallen soldiers untouched',()=>{
  const player=new Soldier(3,'You',0,'leader'),other=new Soldier(4,'Rival',1,'leader');
  const squad=new Soldier(5,'Friend',0,'leader'),roster=[other,squad,player];
  const before=JSON.stringify(roster);
  const m={player} as Match;
  const outfit={...DEFAULT_LOOK,helmet:'graveking'};
  const views={actor:(s:Soldier)=>({look:s===player?outfit:null})} as EntityViews;
  const result=new HonorActors(m,roster,views,{...DEFAULT_LOOK,celebration:'salute'});
  const scene=new Group().add(...result.actors);
  expect(result.moves[2]).toBe('Salute');
  expect(new Set(result.moves).size).toBe(3);
  expect(result.actors[2].getObjectByName('Grave Sovereign · eclipse')).toBeDefined();
  expect(result['cast'][0].rig['faction']).toBe(TEAMS[1].faction);
  const {rig}=result['cast'][2];
  const start=rig.joints.hands[1].clone();
  for(let i=0;i<60;i++)result.update(1/60,false);
  expect(rig.joints.hands[1].distanceTo(start)).toBeGreaterThan(.4);
  expect(rig.joints.item.visible).toBe(false);
  expect(JSON.stringify(roster)).toBe(before);
  result.dispose();
  expect(scene.children).toHaveLength(0);
  expect(rig.aura?.parent).toBeNull();
});

it('preserves arena colours and holds an expressive key pose for reduced motion',()=>{
  const player=new Soldier(0,'You',0,'leader'),other=new Soldier(5,'Oak',1,'support');
  player.isPlayer=true;
  const result=new HonorActors(null,[other,player],null,{...DEFAULT_LOOK,celebration:'wave'});
  onTestFinished(()=>result.dispose());
  const [rival,hero]=result['cast'];
  expect(result.moves[1]).toBe('Royal wave');
  expect(rival.rig.joints.armU[0].geometry).toBe(tournamentKit('stag',1)(0).upperArm);
  result.update(0,true);
  const arm=hero.rig.joints.armL[1],held=arm.getWorldPosition(new Vector3());
  expect(held.y).toBeGreaterThan(1.2);
  for(let i=0;i<10;i++)result.update(.05,true);
  expect(arm.getWorldPosition(new Vector3())).toEqual(held);
  for(let i=0;i<10;i++)result.update(.05,false);
  expect(arm.getWorldPosition(new Vector3()).distanceTo(held)).toBeGreaterThan(.01);
});

it.each(CLASS_IDS)('%s stays inside the stage with planted boots throughout its signature',cls=>{
  const s=new Soldier(15,'Guest',1,cls);
  const result=new HonorActors({} as Match,[s],null,DEFAULT_LOOK);
  onTestFinished(()=>result.dispose());
  const actor=result.actors[0];
  const box=new Box3(),part=new Box3();
  let lift=0;
  for(let i=0;i<120;i++){
    result.update(1/30,false);
    actor.updateMatrixWorld(true);
    actor.traverseVisible(node=>{
      if(!(node instanceof Mesh))return;
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      box.union(part.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
    });
    const soles=result['cast'][0].rig.boot.map(boot=>boot.getWorldPosition(new Vector3()).y);
    lift=Math.max(lift,Math.min(...soles));
  }
  expect(box.max.y).toBeGreaterThan(1.8);
  expect(box.max.y).toBeLessThan(2.3);
  expect(lift).toBeLessThan(.03);
});
