import { afterEach, expect, test } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import { moves } from '../src/sim/BeastEncounter';
import { laneDistance } from '../src/sim/ThornbackGuide';
import { BIG_VALLEY } from '../src/world/BigValley';
import { run, seed, world } from './harness';

let match:Match;
function launch(){
  const w=world(BIG_VALLEY.id,BIG_VALLEY);
  seed(153);
  const m=match=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,
    playerClass:'rifleman',battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  const boss=m.hunt!,v=boss.valley!;
  // Isolate a single threat in the open trailhead clearing.
  for(const a of v.herd)a.hp=0;
  const spot=(dx:number,dz:number)=>{
    const pos=boss.camp.clone();
    pos.x+=dx;pos.z+=dz;pos.y=m.terrain.heightAt(pos.x,pos.z);
    return pos;
  };
  const allies=m.squad.filter(s=>s.ai);
  return {m,boss,v,spot,allies};
}
afterEach(()=>match.disposeBattleObjects());

test('Thornback holds behind the herd for one locked toss and then resumes lining up the charge',()=>{
  const {m,boss,v,spot,allies}=launch();
  const mini=v.herd.find(a=>!a.leader&&!a.cave&&!a.pack)!;
  const origin=spot(0,8);
  boss.pos.copy(origin);boss.yaw=0;
  mini.hp=mini.maxHp;mini.pos.copy(spot(0,1));mini.alert=true;
  m.player.pos.copy(spot(0,-8));
  m.update(.05);
  expect(v.clods).toHaveLength(1);
  const clod=v.clods[0],target=clod.target.clone();
  expect(clod.boss).toBe(true);
  expect(boss.liningUp).toBe(false);
  m.player.pos.copy(spot(-7,-7));
  run(m,.6);
  expect(clod.target.equals(target)).toBe(true);
  expect(boss.pos.distanceTo(origin)).toBeLessThan(.01);
  allies[0].pos.copy(target);
  expect(boss.guard!.evade(allies[0])).toBeGreaterThan(0);
  run(m,2);
  expect(v.clods).toHaveLength(0);
  expect(boss.liningUp).toBe(true);
});

test('the party engages a rushing mini on sight before Thornback is discovered',()=>{
  const {m,boss,v,spot,allies}=launch();
  const mini=v.herd.find(a=>!a.cave&&!a.leader&&!a.pack)!;
  mini.pos.copy(spot(7,0));
  mini.hp=mini.maxHp;
  const shooters=new Set<number>();
  m.ev.on('shot',({s,type})=>{
    if(!s.ai)return;
    expect(type).toBe('beast');
    expect(boss.guard!.aiming(s)).toBe(true);
    shooters.add(s.id);
  });
  run(m,3);
  expect(shooters.size).toBeGreaterThan(1);
  expect(allies.some(s=>s.slot.ammo<s.slot.def.mag)).toBe(true);
  expect(mini.hp).toBe(0);
  expect(boss.engaged).toBe(false);
  expect(m.player.lastShotT).toBeLessThan(0);
});

test('followers keep up in the forest while defending the moving player',()=>{
  const {m,v,spot,allies}=launch();
  const pigs=v.herd.filter(a=>!a.leader&&!a.cave&&!a.pack).slice(0,2);
  pigs.forEach((a,i)=>{
    a.hp=a.maxHp;
    a.pos.copy(spot(26+3*i,-4+i*4));
    a.patch.copy(a.pos);
    a.goal.copy(a.pos);
  });
  m.player.yaw=-Math.PI/2;
  for(let i=0;i<300;i++){
    m.player.pos.copy(spot(i*.2,0));
    m.update(.05);
  }
  run(m,2);
  expect(allies.every(s=>s.dist2(m.player)<14**2)).toBe(true);
  expect(allies.filter(s=>s.lastShotT>0)).toHaveLength(3);
  expect(pigs.every(a=>a.hp===0)).toBe(true);
});

test('squad respects cover and ignores caves and unprovoked animals',()=>{
  const {m,boss,v,spot,allies}=launch();
  const s=allies[0],guard=boss.guard!,mini=v.herd.find(a=>!a.cave&&!a.leader)!;
  mini.hp=mini.maxHp;
  mini.pos.copy(spot(7,0));
  s.pos.copy(spot(0,0));
  expect(guard.assist(s,.2)).toBe(false);
  mini.alert=true;
  m.time+=.3;
  const center=spot(3,0);
  const wall=m.col.addBox(center.x,center.z,.6,2,0,center.y-1,center.y+7);
  try{expect(guard.assist(s,.2)).toBe(false);}
  finally{m.col.remove(wall);}
  m.time+=.3;
  expect(guard.assist(s,.2)).toBe(true);
  m.startBleed(s);
  s.treatT=.4;
  expect(guard.assist(s,.2)).toBe(false);
  m.kitHeal(allies[1],s,14);
  expect(s.treatT).toBe(0);
  expect(guard.assist(s,.2)).toBe(true);
  s.ai!.assist=m.player;
  expect(guard.assist(s,.2)).toBe(false);
  s.ai!.assistDone=true;
  expect(guard.assist(s,.2)).toBe(true);
  s.ai!.assist=null;
  s.ai!.reviveTarget=m.player;
  expect(guard.assist(s,.2)).toBe(false);
  const cave=v.caves[0],leader=v.leaders[0];
  cave.hp=cave.maxHp;leader.hp=leader.maxHp;
  boss.hit(s,10000,-2-cave.id);
  boss.blast(s,cave.pos.x,cave.pos.y,cave.pos.z,6,10000);
  expect(cave.hp).toBe(cave.maxHp);
  // The party can finish a hostile leader without a player tag.
  boss.hit(s,leader.maxHp*3.6,-2-leader.id);
  expect(leader.hp).toBeGreaterThan(0);
  expect(leader.hp).toBeLessThan(leader.maxHp*.25);
  boss.hit(s,10000,-2-leader.id);
  expect(leader.hp).toBe(0);
});

test('guard waits out the shield and fires as soon as Thornback is stunned',()=>{
  const {m,boss,spot,allies}=launch();
  boss.pos.copy(spot(7,0));
  let blocks=0;
  m.ev.on('beastBlock',()=>blocks++);
  run(m,.5);
  expect(boss.liningUp).toBe(true);
  boss.hit(m.player,10,-1);
  expect(blocks).toBe(1);
  expect(boss.hp).toBe(boss.maxHp);
  expect(allies.every(s=>s.lastShotT<0)).toBe(true);
  boss.state='stagger';boss.progress=0;
  run(m,.8);
  expect(boss.hp).toBeLessThan(boss.maxHp);
  expect(allies.some(s=>s.lastShotT>0)).toBe(true);
  boss.hit(allies[0],1e5,0);
  expect(boss.canAssist).toBe(false);
  expect(boss.hp).toBeCloseTo(boss.maxHp*.72);
  boss.hit(m.player,300,-1);
  expect(boss.canAssist).toBe(true);
  const reopened=boss.hp;
  boss.hit(allies[0],1e5,0);
  expect(boss.hp).toBeCloseTo(reopened-100);
  boss.hit(m.player,boss.hp-180,-1);
  boss.hit(allies[0],1e5,-1);
  expect(boss.hp).toBeCloseTo(boss.maxHp*.05);
  expect(boss.canAssist).toBe(false);
  boss.hit(m.player,boss.hp,-1);
  expect(boss.hp).toBe(0);
});

test('a player can engage a roaming Thornback in mud without losing the opening',()=>{
  const {m,boss,v}=launch();
  const bog=v.bogs[0];
  boss.pos.copy(bog);
  boss.pos.z+=13.05;
  boss.pos.y=m.terrain.heightAt(boss.pos.x,boss.pos.z);
  boss.yaw=0;
  boss.target.copy(bog);
  boss.state='roam';
  run(m,.2);
  expect(boss.state).toBe('stagger');
  expect(boss.engaged).toBe(false);
  boss.hit(m.player,50,-1);
  expect(boss.engaged).toBe(true);
  expect(boss.deflecting).toBe(false);
  expect(boss.remaining).toBeGreaterThan(3.7);
  run(m,boss.remaining+.12);
  expect(boss.state).toBe('pursue');
  expect(boss.deflecting).toBe(true);
});

test('Thornback tracks during setup, allies evade the locked rush, and the boss skirts a wall after missing',()=>{
  const {m,boss,spot,allies}=launch();
  boss.pos.copy(spot(7,0));
  run(m,.5);
  m.player.pos.copy(spot(-5,2));
  run(m,1);
  expect(boss.state).toBe('windup');
  const yaw=boss.yaw;
  m.player.pos.copy(spot(-5,-3));
  run(m,1);
  expect(boss.yaw).toBe(yaw);
  expect(boss.remaining).toBeGreaterThan(0);
  const clear=allies.filter(s=>laneDistance(s.pos,boss.pos,yaw,moves.charge.length)>moves.charge.radius);
  expect(clear.length).toBeGreaterThanOrEqual(2);
  let misses=0;
  m.ev.on('beastMiss',()=>misses++);
  const center=spot(1,0);
  const wall=m.col.addBox(center.x,center.z,.5,1.5,0,center.y-1,center.y+8);
  try{
    run(m,1);
    expect(misses).toBe(1);
    const collision=boss.pos.clone();
    run(m,2.65);
    expect(boss.pos.distanceTo(collision)).toBeGreaterThan(3);
  }finally{m.col.remove(wall);}
});
