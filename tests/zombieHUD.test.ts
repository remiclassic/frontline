import { test, expect } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { hollowGuide, zombieReport } from '../src/ui/ZombieHUD';

function encounter(){
  const player=new Soldier(0,'Player',0,'rifleman'), medic=new Soldier(1,'Reed',0,'medic');
  const howler=new Soldier(2,'Howler',1,'rifleman'), brute=new Soldier(3,'Brute',1,'rifleman');
  for(const s of [player,medic,howler,brute])s.state='alive';
  player.isPlayer=true;
  howler.zombie='howler';
  howler.pos.z=16;
  brute.zombie='brute';
  brute.pos.z=-2;
  const squad=[player,medic];
  const match={player,squad,teams:[squad,[howler,brute]],zombies:{
    phase:'wave',wave:3,waves:5,cleared:2,left:8,kills:21,best:6,difficulty:'normal',
    gifts:[],progress:0,radius:6,exit:new Vector3(0,0,20),
  }} as unknown as Match;
  return {match,medic,howler,brute,z:match.zombies!,guide:()=>hollowGuide(match,'Hold J to revive')};
}

test('a nearby swipe takes priority over a howl, then a rescue takes priority over a distant threat',()=>{
  const {medic,howler,brute,guide}=encounter();
  medic.state='down';
  howler.howling=1.5;
  brute.windup=.6;
  expect(guide().tone).toBe('danger');
  brute.windup=0;
  expect(guide().target).toBe(howler.pos);
  howler.state='dead';
  expect(guide().target).toBe(medic.pos);
  expect(guide().text).toContain('Hold J');
});

test('the gift prompt clears after selection, and the gate uses the same 3D radius as extraction',()=>{
  const {z,guide}=encounter();
  z.phase='break';
  z.gifts.push({kind:'ward',pos:new Vector3()});
  expect(guide().text).toContain('blessing');
  z.gifts=[];
  expect(guide().text).not.toContain('blessing');
  z.phase='escape';
  z.exit.set(1,7,0);
  expect(guide().target).toBe(z.exit);
  z.exit.y=0;
  z.progress=.5;
  expect(guide().text).toContain('50%');
  expect(guide().target).toBeUndefined();
});

test('the debrief displays the party only, completed waves, retry and the correct return destination',()=>{
  const {match}=encounter();
  match.winner=1;
  match.endReason='Squad overrun';
  const html=zombieReport(match,true,'2:13',s=>s);
  expect(html).toContain('Reed');
  expect(html).not.toContain('Howler');
  expect(html).toContain('2 / 5');
  expect(html).toContain('data-act="again"');
  expect(html).toContain('Warcamp');
  expect(zombieReport(match,false,'2:13',s=>s)).toContain('Main menu');
});
