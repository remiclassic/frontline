import {afterEach,expect,it} from 'vitest';
import {FROSTFALL,frostHaven,frostRefuge,frostUndercroft} from '../src/world/Frostfall';
import {frostBattle,type FrostOrder} from '../src/sim/Frostfall';
import {Match} from '../src/sim/Match';
import {run,seed,world} from './harness';

const random=Math.random;
let m:Match;
afterEach(()=>{m?.disposeBattleObjects();Math.random=random;});
function deploy(opts:Partial<FrostOrder>={}){
  m?.disposeBattleObjects();
  const w=world('frostfall',FROSTFALL);
  seed(1727);
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'medic',training:false,
    battle:frostBattle(),frostfall:{entry:frostHaven,night:true,...opts}},
    w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  m.update(.05);
  return m.frostfall!.night;
}
const streets=[
  {district:'outer',x:-50,z:50},{district:'hollow',x:50,z:-150},{district:'mile',x:-200,z:0},
] as const;
function warn(q:typeof streets[number]){
  const night=deploy();
  m.player.pos.set(q.x,8,q.z);
  const soldiers=m.enemiesOf(m.player.team);
  const before=soldiers.map(s=>[s.spawnCount,s.pos.x,s.pos.y,s.pos.z]);
  m.time=4.2;night.tick();
  expect(soldiers.map(s=>[s.spawnCount,s.pos.x,s.pos.y,s.pos.z])).toEqual(before);
  expect(night.active).toMatchObject({district:q.district,stage:'warning'});
  expect(night.active!.members.length).toBeGreaterThanOrEqual(2);
  expect(night.active!.until-m.time).toBeCloseTo(q.district==='outer'?4:5);
  return night;
}

it.each(streets)('warns in $district, redirects existing actors, loses contact and returns to patrol',q=>{
  const night=warn(q),a=night.active!,hunter=a.members[0];
  expect(night.listening(hunter)).toBe(true);
  m.time=a.until+.01;night.tick();
  expect(a.stage).toBe('pursuit');
  expect(night.listening(hunter)).toBe(false);
  expect(night.pursuing(hunter)).toBe(true);
  const goal=m.frostfall!.destination(hunter)!;
  expect(Math.hypot(goal.x-q.x,goal.z-q.z)).toBeLessThanOrEqual(10);
  // The last contact remains at street level, even if the player changes
  // floor and crosses the block out of sight.
  m.player.pos.set(q.x+28,16,q.z+25);
  m.time+=5.5;night.tick();
  expect(a.stage).toBe('search');
  expect(night.destination(hunter)!.x).toBeCloseTo(q.x-6);
  m.time=a.until+.01;night.tick();
  expect(night.active).toBeUndefined();
  expect(night.survived).toEqual([q.district]);
  expect(night.last?.reason).toBe('survived');
  m.player.pos.set(q.x,8,q.z);
  m.time+=30;night.tick();
  expect(night.active).toBeUndefined();
  m.time+=44;night.tick();
  expect(night.active?.stage).toBe('warning');
});

it.each(streets)('allows the $district warning to be evaded without earning a bounty',q=>{
  const night=warn(q);
  if(q.district==='outer')m.player.crouch=true;
  else if(q.district==='mile')m.player.pos.x-=12;
  else m.player.pos.z+=18;
  m.time=night.active!.until+.1;night.tick();
  expect(night.active).toBeUndefined();
  expect(night.last?.reason).toBe('evaded');
  expect(night.survived).toHaveLength(0);
});

it('resumes the same patrol, stage, and clocks and never counts a shelter escape',()=>{
  const first=warn(streets[2]);
  const ids=first.active!.members.map(s=>s.id);
  const entry={x:-200,y:8,z:0};
  m.time+=2;
  let night=deploy({entry,resume:JSON.parse(JSON.stringify(m.frostfall!.snapshot()))});
  expect(night.active!.members.map(s=>s.id)).toEqual(ids);
  expect(night.active!.until).toBeCloseTo(3);
  m.time=3.1;night.tick();
  expect(night.active!.stage).toBe('pursuit');
  night=deploy({entry,resume:m.frostfall!.snapshot()});
  expect(night.active!.stage).toBe('pursuit');
  m.player.pos.set(0,8,115);night.tick();
  expect(night.last?.reason).toBe('shelter');
  expect(night.survived).toEqual([]);
  for(const q of [frostHaven,frostRefuge,frostUndercroft]){
    m.time+=90;
    m.player.pos.set(q.x,q.y,q.z);night.tick();
    expect(night.active).toBeUndefined();
  }
  m.frostfall!.city.home={...entry,r:7,name:'Home'};
  m.player.pos.set(entry.x,8,entry.z);night.tick();
  expect(night.active).toBeUndefined();
});

it('keeps hunters moving on the street grid and restores day behaviour on dawn',()=>{
  const night=deploy();
  const positions=night.packs.map(q=>q.members.map(s=>s.pos.clone()));
  run(m,3);
  for(const [i,q] of night.packs.entries()){
    expect(q.members.some((s,j)=>s.pos.distanceTo(positions[i][j])>1),q.name).toBe(true);
  }
  m.player.pos.set(-200,8,0);
  m.time=5;night.tick();
  expect(night.active?.district).toBe('mile');
  night.enabled=false;
  expect(night.active).toBeUndefined();
  expect(night.last?.reason).toBe('dawn');
  expect(night.survived).toHaveLength(0);
  m.time+=90;night.tick();
  expect(night.active).toBeUndefined();
  expect(night.destination(night.packs[0].members[0])).toBeUndefined();
});

it('keeps old daytime saves compatible and discards malformed ambush state',()=>{
  deploy({night:false});
  const resume=m.frostfall!.snapshot();
  delete resume.hunt;
  const day=deploy({night:false,resume});
  m.player.pos.set(50,8,-150);
  m.time+=90;day.tick();
  expect(day.active).toBeUndefined();
  const current=warn(streets[0]);
  expect(current.active).toBeDefined();
  const bad=m.frostfall!.snapshot();
  bad.hunt!.active!.members=[1000,2000];
  expect(deploy({resume:bad}).active).toBeUndefined();
});

it('counts a defeated patrol once, persists the cooldown and does not resurrect its members',()=>{
  const night=warn(streets[2]),a=night.active!;
  m.time=a.until+.1;night.tick();
  for(const s of a.members)m.kill(s);
  m.time+=.3;night.tick();
  expect(night.last?.reason).toBe('survived');
  const ids=a.members.map(s=>s.id);
  const saved=m.frostfall!.snapshot(),next=deploy({entry:{x:-200,y:8,z:0},resume:saved});
  expect(next.survived).toEqual(['mile']);
  expect(next.snapshot().cooldowns[2]).toBeCloseTo(72-.05);
  expect(m.enemiesOf(m.player.team).filter(s=>ids.includes(s.id)).every(s=>s.state!=='alive')).toBe(true);
});

it('picks up a fresh trail after losing sight and awards nothing for dying in pursuit',()=>{
  const night=warn(streets[0]),a=night.active!;
  m.time=a.until+.05;night.tick();
  m.player.pos.y=16;
  m.time+=6;night.tick();
  expect(a.stage).toBe('search');
  m.player.pos.set(-50,8,42);
  m.player.sprinting=true;
  m.time+=.3;night.tick();
  expect(a.stage).toBe('pursuit');
  expect(night.destination(a.members[0])?.z).toBe(42);
  m.kill(m.player);night.tick();
  expect(night.active).toBeUndefined();
  expect(night.last?.reason).toBe('lost');
  expect(night.survived).toHaveLength(0);
});
