import {afterEach,beforeEach,expect,test} from 'vitest';
import {Match} from '../src/sim/Match';
import {nightBattle} from '../src/sim/ZombieSurvival';
import {world,run,sane,seed} from './harness';

let m:Match;
const random=Math.random;
beforeEach(()=>{
  const w=world('mourning');
  seed(373);
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:'normal'},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
});
afterEach(()=>{m.disposeBattleObjects();Math.random=random;});

function clearWave() {
  const n=m.zombies!;
  n.timer=0;
  m.update(.05);
  expect(n.phase).toBe('wave');
  for (let i=0;i<1200 && n.phase==='wave';i++) {
    for (const s of m.teams[1]) if (s.state==='alive') m.damage(s,1000,m.player);
    m.update(.05);
  }
  expect(n.cleared).toBe(n.wave);
}

test('the party deploys together, then the infected close in without firing or using tickets',()=>{
  const ticket=[...m.tickets],n=m.zombies!;
  expect(m.squad).toHaveLength(4);
  expect(m.squad.every(s=>s.state==='alive' && !s.zombie && s.dist2(m.player)<80)).toBe(true);
  expect(m.vehicles).toHaveLength(0);
  expect(m.objectives).toHaveLength(0);
  expect(m.teams[1].every(s=>s.zombie && s.state==='dead')).toBe(true);
  const attacks:string[]=[];
  m.ev.on('shot',({s})=>{if(s.zombie) attacks.push(s.name);});
  run(m,5.1);
  const first=m.teams[1].find(s=>s.state==='alive')!;
  const d=m.player.dist2(first);
  expect(d).toBeGreaterThan(16**2);
  expect(n.left).toBe(15);
  run(m,2);
  expect(m.player.dist2(first)).toBeLessThan(d);
  run(m,9);
  expect(attacks).toEqual([]);
  expect(m.tickets).toEqual(ticket);
  expect(sane(m)).toBe('');
});

test('a telegraphed swipe can be dodged, and only a completed howl triggers frenzy',()=>{
  const n=m.zombies!,p=m.player;
  run(m,5.6);
  const s=m.teams[1].find(q=>q.state==='alive')!;
  s.pos.copy(p.pos);s.pos.z-=1.2;
  n.pursue(s,.05);
  expect(s.windup).toBeGreaterThan(0);
  expect(p.hp).toBe(100);
  s.pos.z-=3;
  n.pursue(s,1);
  expect(p.hp).toBe(100);
  s.pos.z+=3;s.cooldown=0;
  n.pursue(s,.05);n.pursue(s,1);
  expect(p.hp).toBeLessThan(100);
  s.zombie='howler';
  m.time+=2;
  n.pursue(s,.05);
  expect(s.howling).toBeGreaterThan(1);
  expect(n.frenzy).toBe(0);
  n.pursue(s,2);
  expect(n.frenzy).toBe(6);
  m.damage(s,999,p);
  expect(s.state).toBe('dead');
  expect(s.respawnT).toBe(Infinity);
});

test('allied AI can rescue the player without a medic, simultaneous incapacitation loses',()=>{
  for (const s of m.squad) if(s.cls==='medic')m.kill(s);
  m.damage(m.player,1000,null);
  expect(m.player.state).toBe('down');
  run(m,4.9);
  expect(m.player.state).toBe('alive');
  expect(m.squad.some(s=>s.revives===1)).toBe(true);
  run(m,2);
  for (const s of m.squad) m.damage(s,1000,null);
  m.update(.05);
  expect(m.winner).toBe(1);
  expect(m.endReason).toBe('Squad overrun');
});

test('streak, supplies and the one-of-two blessing choice are local to this wave',()=>{
  const n=m.zombies!,p=m.player;
  let pulses=0;
  m.ev.on('nightPulse',()=>pulses++);
  p.slot.ammo=1;p.slot.reserve=0;p.hp=12;
  clearWave();
  expect(pulses).toBeGreaterThan(0);
  expect(n.best).toBeGreaterThanOrEqual(5);
  expect(n.phase).toBe('break');
  expect(p.hp).toBe(100);
  expect(p.slot.reserve).toBe(p.slot.def.reserve);
  expect(n.gifts).toHaveLength(2);
  const [ward,flare]=n.gifts;
  p.pos.copy(ward.pos);m.update(.05);
  p.pos.copy(flare.pos);m.update(.05);
  expect(n.shield).toBe(50);
  expect(n.flare).toBe(false);
  m.damage(p,60,null);
  expect([n.shield,p.hp]).toEqual([0,90]);
  clearWave();
  expect(n.shield).toBe(0);
  expect(n.gifts.length).toBeGreaterThan(0);
});

test.each([true,false])('five waves open a reachable gate, continuous hold required (escape %s)',escape=>{
  const n=m.zombies!,p=m.player;
  const seen=new Set<string>();
  m.ev.on('nightRise',s=>seen.add(s.zombie));
  for(let i=0;i<n.waves;i++)clearWave();
  expect([...seen].sort()).toEqual(['brute','howler','husk','runner']);
  expect(n.phase).toBe('escape');
  expect(m.over).toBe(false);
  expect(n.exit.distanceTo(p.pos)).toBeGreaterThan(30);
  expect(m.nav.findPath(p.pos.x,p.pos.z,n.exit.x,n.exit.z).length).toBeGreaterThan(0);
  expect(m.nav.lastPartial).toBe(false);
  p.pos.copy(n.exit);
  run(m,2);
  expect(n.progress).toBeCloseTo(.5);
  p.pos.z+=9;m.update(.05);
  expect(n.progress).toBe(0);
  if(escape)p.pos.copy(n.exit);
  else n.timer=.1;
  run(m,4.2);
  expect(m.winner).toBe(escape?0:1);
  const time=m.time;
  run(m,2);
  expect(m.time).toBe(time);
});
