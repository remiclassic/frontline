import { afterEach,expect,test } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import type { Animal } from '../src/sim/Valley';
import { BIG_VALLEY } from '../src/world/BigValley';
import { world } from './harness';

let match:Match;
afterEach(()=>match?.disposeBattleObjects());

function setup(){
  const w=world(BIG_VALLEY.id,BIG_VALLEY);
  const m=match=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  m.deployPlayer('hq');
  const v=m.hunt!.valley!,p=m.player,mini=v.herd.find(a=>!a.cave&&!a.leader&&!a.pack)!;
  // Isolate the animals' decisions. Squad firing and movement are exercised separately.
  const allies=m.soldiers.filter(s=>s.ai);
  for(const s of allies)s.pos.copy(p.pos).setX(p.pos.x-12);
  const tick=(n:number)=>{
    for(let i=0;i<n;i++){m.time+=.05;v.update(.05);}
  };
  return {m,v,p,allies,mini,tick};
}

test('a committed lunge can be sidestepped, and a second hunter can draw the next one',()=>{
  const {p,mini,allies,tick}=setup();
  mini.pos.copy(p.pos).z+=3;
  tick(1);
  expect(mini.phase).toBe('windup');
  expect(mini.target).toBe(p);
  const yaw=mini.yaw;
  p.pos.x+=4;
  tick(15);
  expect(mini.yaw).toBe(yaw);
  tick(9);
  expect(mini.phase).toBe('recover');
  expect(p.hp).toBe(100);
  const mate=allies[0];
  mate.pos.copy(mini.pos).z-=2;
  mate.knockdownT=.45;
  tick(22);
  expect(mate.knockdownT).toBe(0);
  expect(mini.target).toBe(mate);
  expect(mini.phase).toBe('windup');
  tick(22);
  expect(mate.hp).toBe(93);
  expect(mini.phase).toBe('recover');
  expect(p.hp).toBe(100);
});

test('a grazing mini can be hit broadside on its lowered head and stops blocking shots on death',()=>{
  const {m,p,v,mini}=setup();
  mini.pos.copy(p.pos).z+=3;
  mini.yaw=0;
  const q=mini.pos;
  const ray=()=>m.trace(p.team,q.x+3,q.y+.6,q.z-.95,-1,0,0,5,null);
  expect(ray().part).toBe(-2-mini.id);
  v.hit(p,mini.hp,ray().part);
  expect(mini.phase).toBe('fallen');
  expect(ray().part).not.toBe(-2-mini.id);
});

test('killing a leader cancels the pack attack, preserves an untargetable death pose and pays once',()=>{
  const {m,v,p,tick}=setup();
  const leader=v.leaders[0],pack=v.herd.filter(a=>a.pack===leader);
  const deaths:Animal[]=[];
  m.ev.on('herdDown',(a:Animal)=>deaths.push(a));
  // A leader returning from patrol should attack immediately, not wait for the next route.
  leader.ready=m.time+21;
  leader.pos.copy(p.pos).z+=5;
  pack[0].pos.copy(p.pos).x+=3;
  tick(1);
  expect(leader.phase).toBe('windup');
  expect(pack[0].phase).not.toBe('windup');
  const credits=m.shop.credits;
  const id=-2-leader.id;
  v.hit(p,30,id);
  expect(leader.hurtAt).toBe(m.time);
  v.hit(p,500,id);
  v.hit(p,500,id);
  expect(deaths).toEqual([leader]);
  expect(leader.phase).toBe('fallen');
  expect(leader.diedAt).toBe(m.time);
  expect(m.shop.credits-credits).toBe(75);
  const q=leader.pos;
  expect(m.trace(p.team,q.x,q.y+1.55,q.z+2,0,0,-1,5,null).part).not.toBe(id);
  tick(20);
  expect(leader.progress).toBeCloseTo(.25);
  expect(pack.every(a=>a.phase==='flee'&&!a.alert)).toBe(true);
  expect(p.hp).toBe(100);
});

test('a den warns before emergence, sealing it interrupts the next wave, and the herd scatters after boss defeat',()=>{
  const {m,v,p,mini,tick}=setup();
  const cave=v.caves[0];
  p.pos.copy(cave.pos).z+=8;
  cave.ready=0;
  tick(1);
  expect(cave.phase).toBe('windup');
  tick(22);
  expect(v.herd.some(a=>a.home===cave)).toBe(false);
  tick(10);
  const child=v.herd.find(a=>a.home===cave)!;
  expect(child.phase).toBe('emerge');
  tick(16);
  expect(child.alert).toBe(true);
  cave.ready=0;
  tick(1);
  expect(cave.phase).toBe('windup');
  v.hit(p,200,-2-cave.id);
  tick(36);
  expect(child.phase).toBe('flee');
  expect(v.herd.filter(a=>a.home===cave)).toHaveLength(1);
  m.hunt!.hp=0;
  tick(1);
  expect(mini.phase).toBe('flee');
  expect(v.herd.every(a=>!a.hp||a.cave||!a.alert)).toBe(true);
});
