import { test, expect } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { Match } from '../src/sim/Match';
import { Soldier } from '../src/sim/Soldier';
import { SovereignFight, type SovereignCast } from '../src/sim/SovereignFight';
import { HollowNight } from '../src/core/HollowNight';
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

function finale(){
  const run=encounter(), {match,z,brute}=run;
  Object.assign(z,{phase:'boss',wave:5,cleared:5,difficulty:'nightmare'});
  const boss=z.boss=new SovereignFight(match,brute,()=>[],()=>{});
  const cast:SovereignCast={kind:'cinder',duration:2,remaining:1.25,sites:[new Vector3(0,0,-3)],
    inner:0,radius:4,breakHP:0,breakMax:0};
  boss.cast=cast;
  return {...run,boss,cast,p:match.player};
}

test('Cinderfall warns about any overlapping site and clears on another floor',()=>{
  const {p,cast,guide}=finale();
  expect(guide().tone).toBe('danger');
  p.pos.z=1;
  expect(guide().tone).toBe('safe');
  cast.sites.push(new Vector3(0,0,2));
  expect(guide().tone).toBe('danger');
  p.pos.y=4;
  expect(guide().tone).toBe('safe');
});

test('Hollow Crown points at the nearer exit from the blast and reports both safe zones',()=>{
  const {p,cast,guide}=finale();
  cast.kind='crown';
  cast.inner=4.5;
  cast.radius=13;
  const center=cast.sites[0];
  p.pos.z=center.z+4;
  expect(guide().tone).toBe('safe');
  p.pos.z=center.z+4.5;
  expect(guide().tone).toBe('danger');
  expect(guide().target).toBe(center);
  p.pos.z=center.z+12;
  expect(guide().target!.z).toBeGreaterThan(p.pos.z);
  p.pos.z=center.z+13;
  expect(guide().tone).toBe('safe');
});

test('Grave Call tracks interrupt damage, then vulnerability and the gate',()=>{
  const {guide,z,boss,cast}=finale();
  cast.kind='summon';
  cast.breakHP=175.7;
  expect(guide().text).toContain('176');
  expect(guide().target).toBe(boss.actor.pos);
  boss.cast=undefined;
  boss.exposed=2;
  expect(guide().text).toContain('+50%');
  z.phase='escape';
  expect(guide().target).toBe(z.exit);
  z.phase='boss';
  z.boss=undefined;
  expect(guide().text).toContain('Sovereign');
});

test('Nightmare results distinguish a lost fight, failed escape and earned crown',()=>{
  const {match,z,boss}=finale();
  const h=new HollowNight({getItem:()=>null,setItem:()=>{}});
  const report=()=>zombieReport(match,true,'4:05',s=>s,h);
  boss.actor.hp=boss.maxHp*.18;
  match.winner=1;
  expect(report()).toContain('18% HP');
  expect(report()).toContain('Defeat him and escape on Nightmare');
  z.bossDefeated=true;
  z.phase='escape';
  match.endReason='The Dawn Gate closed';
  expect(report()).toContain('The Grave Sovereign fell. The Dawn Gate closed');
  expect(report()).not.toContain('data-act="night-legend"');
  match.winner=match.player.team;
  expect(report()).toContain('You defeated the Grave Sovereign');
});
