import {afterEach,beforeEach,expect,test} from 'vitest';
import {HollowNight} from '../src/core/HollowNight';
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

function beginWave() {
  const n=m.zombies!;
  n.timer=0;
  m.update(.05);
  expect(n.phase).toBe('wave');
}

function clearPack() {
  const n=m.zombies!;
  for (let i=0;i<1200 && n.phase==='wave' && n.left;i++) {
    for (const s of m.teams[1]) if (s.state==='alive') m.damage(s,1000,m.player);
    m.update(.05);
  }
  expect(n.left).toBe(0);
}

function clearWave() {
  const n=m.zombies!;
  beginWave();
  if(n.target)m.player.pos.copy(n.target.pos);
  clearPack();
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

test('an empty street waits for a living lantern bearer, then only personal kills siphon up to full health',()=>{
  const n=m.zombies!,p=m.player;
  const heals:number[]=[];
  m.ev.on('nightSiphon',amount=>heals.push(amount));
  beginWave();
  const lantern=n.target!;
  expect(lantern.kind).toBe('lantern');
  expect(lantern.pos.distanceTo(p.pos)).toBeGreaterThan(lantern.radius);
  p.hp=92;
  clearPack();
  expect([n.phase,n.cleared,n.powers]).toEqual(['wave',0,0]);
  expect(heals).toEqual([]);
  m.damage(p,1000,null);
  p.pos.copy(lantern.pos);
  m.update(.05);
  expect(n.completed).toBe(0);
  m.revive(p,m.squad[1]);
  m.update(.05);
  expect(n.target).toBeUndefined();
  expect([n.phase,n.completed,n.powers]).toEqual(['break',1,1]);
  beginWave();
  run(m,.95);
  const pack=m.teams[1].filter(s=>s.state==='alive');
  p.hp=92;
  m.damage(pack[0],1000,m.squad[1]);
  expect(p.hp).toBe(92);
  for(const enemy of pack.slice(1))m.damage(enemy,1000,p);
  expect(heals).toEqual([5,3]);
  expect(p.hp).toBe(100);
});

test('a stranded Bell Thief returns, enrages once and grants a local stun on a squad kill',()=>{
  const n=m.zombies!,p=m.player;
  let rages=0,knells=0;
  m.ev.on('nightRage',()=>rages++);
  m.ev.on('nightKnell',()=>knells++);
  clearWave();clearWave();beginWave();
  const findThief=()=>{
    for(let i=0;i<160&&!n.target;i++)m.update(.05);
    expect(n.target?.kind).toBe('thief');
    return m.teams[1].find(s=>s.pos===n.target?.pos)!;
  };
  const first=findThief();
  first.pos.x=p.pos.x+100;
  m.update(.05);
  expect(first.state).toBe('dead');
  expect([n.completed,n.powers,knells]).toEqual([1,1,0]);
  const boss=findThief();
  m.damage(boss,boss.hp*.55,p);
  m.update(.05);m.update(.05);
  expect(n.target?.progress).toBeGreaterThanOrEqual(.5);
  expect(rages).toBe(1);
  expect(n.frenzy).toBeGreaterThan(5);
  const [near,far]=m.teams[1].filter(s=>s!==boss&&s.state==='alive');
  near.pos.copy(boss.pos);near.pos.x+=2;near.windup=.4;
  far.pos.copy(boss.pos);far.pos.x+=14;
  m.damage(boss,2000,m.squad[1]);
  expect([n.completed,n.powers,knells]).toEqual([2,2,1]);
  expect(n.target).toBeUndefined();
  expect(n.stunned(near)).toBe(true);
  expect(near.windup).toBe(0);
  expect(n.stunned(far)).toBe(false);
});

test('the bell keeps partial credit across dodges and Second Heart is spent only on one lethal player hit',()=>{
  const n=m.zombies!,p=m.player;
  let hearts=0;
  m.ev.on('nightHeart',()=>hearts++);
  clearWave();clearWave();clearWave();beginWave();
  const bell=n.target!,outside=p.pos.clone();
  expect(bell.kind).toBe('bell');
  p.pos.copy(bell.pos);run(m,2);
  expect(bell.progress).toBeCloseTo(1/3);
  p.pos.copy(outside);clearPack();
  expect(bell.progress).toBeCloseTo(1/3);
  expect([n.phase,n.powers]).toEqual(['wave',2]);
  p.pos.copy(bell.pos);run(m,4.1);
  expect([n.phase,n.completed,n.powers]).toEqual(['break',3,3]);
  m.damage(m.squad[1],1000,null);
  expect(m.squad[1].state).toBe('down');
  n.shield=50;
  m.damage(p,100,null);
  expect([n.heartSpent,p.hp,hearts]).toEqual([false,50,0]);
  m.damage(p,50,null);
  expect([n.heartSpent,p.hp,p.state,hearts]).toEqual([true,50,'alive',1]);
  m.damage(p,1000,null);
  expect(p.hp).toBe(50);
  run(m,2.4);
  m.damage(p,1000,null);
  expect(p.state).toBe('down');
  expect(hearts).toBe(1);
});

test('a retry starts with the earned powers but must face each trial again without a second heart refill',()=>{
  const n=m.zombies!,p=m.player;
  let raw=JSON.stringify({powers:3,escapes:[],equipped:false});
  const campaign=new HollowNight({getItem:()=>raw,setItem:(_key,value)=>{raw=value;}});
  campaign.bind(m);
  expect([n.startPowers,n.powers,n.completed]).toEqual([3,3,0]);
  beginWave();
  expect(n.target?.kind).toBe('lantern');
  m.damage(p,1000,null);
  expect([p.state,p.hp,n.heartSpent]).toEqual(['alive',50,true]);
  const first=m.teams[1].find(s=>s.state==='alive')!;
  m.damage(first,1000,p);
  expect(p.hp).toBe(55);
  clearPack();
  expect(n.phase).toBe('wave');
  p.pos.copy(n.target!.pos);m.update(.05);
  expect(n.powers).toBe(3);
  clearWave();clearWave();clearWave();
  expect([n.completed,n.heartSpent]).toEqual([3,true]);
  m.damage(p,1000,null);
  expect(p.state).toBe('down');
  expect(campaign.unlocked).toBe(false);
});

test.each([true,false])('five waves open a reachable gate, continuous hold required (escape %s)',escape=>{
  const n=m.zombies!,p=m.player;
  let data:string|null=null;
  const store={getItem:()=>data,setItem:(_key:string,value:string)=>{data=value;}};
  const campaign=new HollowNight(store);
  campaign.bind(m);
  const seen=new Set<string>();
  m.ev.on('nightRise',s=>seen.add(s.zombie));
  for(const expected of [1,1,2,3,3]){
    clearWave();
    const progress=new HollowNight(store);
    expect(progress.powers).toBe(expected);
    expect(progress.unlocked).toBe(false);
  }
  expect([...seen].sort()).toEqual(['blight','brute','colossus','howler','husk','runner','skitter']);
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
  const restored=new HollowNight(store);
  expect(restored.unlocked).toBe(escape);
  expect(restored.escaped('normal')).toBe(escape);
  expect(n.skinEarned).toBe(escape);
  expect(restored.equipped).toBe(false);
  expect(restored.powers).toBe(3);
  const time=m.time;
  run(m,2);
  expect(m.time).toBe(time);
});
