import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { PerspectiveCamera, Scene } from 'three/webgpu';
import type { Game } from '../src/Game';
import { Career } from '../src/core/Career';
import { CampActor } from '../src/warcamp/CampActor';
import { Fitting } from '../src/warcamp/Fitting';
import { Residents } from '../src/warcamp/Residents';
import { Turntable } from '../src/warcamp/Turntable';
import type { Walker } from '../src/warcamp/Walker';

afterEach(()=>vi.unstubAllGlobals());

function camp(){
  const celebration=vi.fn(),walker={x:0,z:0} as Walker,visit={walker,roaming:true};
  const game={gr:{scene:new Scene(),camera:new PerspectiveCamera(),hour:12},camp:visit,
    audio:{celebration},terrain:{heightAt:()=>0},col:{groundTop:()=>0},
    settings:{data:{quality:'medium',reducedMotion:false}},choice:{cls:'medic'},career:new Career(),
  } as unknown as Game;
  return {game,walker,visit,celebration};
}

test('world cues follow a fresh performance clock and stop on movement, expiry and menus',()=>{
  const {game,visit,celebration}=camp();
  const actor=new CampActor(game,1,'medic',null,true);
  onTestFinished(()=>actor.dispose());
  actor.emote('rabbit-heart');
  actor.tick(0,0,1,0);
  actor.tick(.05,0,1,0);
  actor.tick(.05,0,1,0);
  expect(celebration).toHaveBeenLastCalledWith('rabbit-heart',.1,.05,actor.soldier.pos,1,1);
  actor.emote('rabbit-heart');
  actor.tick(.05,0,1,0);
  expect(celebration.mock.lastCall![1]).toBeCloseTo(.05);
  actor.tick(.05,0,1,0,1);
  actor.emote('clap');
  visit.roaming=false;
  actor.tick(.05,0,1,0);
  visit.roaming=true;
  actor.tick(3,0,1,0);
  expect(celebration).toHaveBeenCalledTimes(3);
  actor.emote('cheer');
  actor.tick(.05,0,1,0);
  expect(celebration.mock.lastCall![0]).toBe('cheer');
});

test('a nearby animal stays in sync across rig frame skips without amplifying the entire supper crowd',()=>{
  const {game,walker,celebration}=camp();
  const npc=new CampActor(game,103,'engineer'),residents=new Residents(game);
  onTestFinished(()=>{npc.dispose();residents.dispose();});
  residents.celebrate();
  residents.tick(.05,walker);
  npc.emote('cheer');
  npc.tick(.05,0,19,0);
  npc.emote('wave');
  npc.tick(.05,0,13,0);
  expect(celebration).not.toHaveBeenCalled();
  for(const action of ['clap','cheer','otter-shell'] as const){
    npc.emote(action);
    for(let i=0;i<4;i++)npc.tick(.01,0,13,0);
    expect(celebration).toHaveBeenLastCalledWith(action,expect.closeTo(.04),.01,npc.soldier.pos,.75,103);
  }
  expect(celebration).toHaveBeenCalledTimes(12);
});

test.each([false,true])('only the Celebrations page previews sound once per selection or replay, reduced motion %s',reduced=>{
  const {game,celebration}=camp();
  game.settings.data.reducedMotion=reduced;
  const fitting=new Fitting(game);
  fitting.panel('celebrations');
  const target={getBoundingClientRect:()=>({width:300,height:300})};
  vi.stubGlobal('document',{getElementById:()=>target});
  // Exercise the real display clock and controls without constructing a GPU layer.
  const stage:Turntable=Object.assign(Object.create(Turntable.prototype),{
    game,target,model:{rotation:{}},frame:()=>{},pose:()=>{},
  });
  fitting['stage']=stage;
  stage.replay('rabbit-thump');
  stage.tick(.05);
  expect(celebration).not.toHaveBeenCalled();
  fitting.tick(.05);
  expect(celebration).toHaveBeenCalledExactlyOnceWith('rabbit-thump',.05,.05,undefined,.85);
  for(let i=0;i<80;i++)fitting.tick(.05);
  celebration.mockClear();
  for(let i=0;i<80;i++)fitting.tick(.05);
  expect(celebration).not.toHaveBeenCalled();
  fitting.act('replay');
  fitting.tick(.04);
  expect(celebration).toHaveBeenCalledExactlyOnceWith('rabbit-thump',.04,.04,undefined,.85);
  fitting.act('move-rabbit-heart');
  fitting.panel('celebrations');
  fitting.tick(.05);
  expect(celebration).toHaveBeenLastCalledWith('rabbit-heart',.05,.05,undefined,.85);
});
