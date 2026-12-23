import {afterEach,expect,test} from 'vitest';
import {HollowNight} from '../src/core/HollowNight';
import {Match} from '../src/sim/Match';
import {sovereignDanger} from '../src/sim/SovereignFight';
import {nightBattle} from '../src/sim/ZombieSurvival';
import {world,run,sane,seed} from './harness';

const random=Math.random;
let m:Match;
afterEach(()=>{m?.disposeBattleObjects();Math.random=random;});

function battle(difficulty:'nightmare'|'normal'|'story'='nightmare',full=false) {
  const w=world('mourning');
  seed(373);
  m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:difficulty},w.builder.vehicleSpawns,w.builder.dyn);
  let data:string|null=null;
  const store={getItem:()=>data,setItem:(_key:string,value:string)=>{data=value;}};
  const campaign=new HollowNight(store);
  campaign.bind(m);
  expect(m.deployPlayer('hq')).toBe(true);
  const n=m.zombies!,p=m.player;
  if(!full){n.wave=4;n.completed=n.powers=3;}
  for(let wave=n.wave;wave<5;wave++){
    n.timer=0;
    m.update(.05);
    for(let i=0;i<1600 && n.phase==='wave';i++){
      if(n.target && n.target.kind!=='thief')p.pos.copy(n.target.pos);
      for(const e of m.teams[1])if(e.state==='alive')m.damage(e,1000,p);
      m.update(.05);
    }
  }
  return {n,p,b:n.boss!,campaign,store};
}

test.each(['story','normal'] as const)('%s keeps the original fifth wave and Dawn Gate',level=>{
  const {n}=battle(level);
  expect(n.phase).toBe('escape');
  expect(n.boss).toBeUndefined();
});

test.each([true,false])('Nightmare needs the boss and a living gate escape (escaped %s)',escape=>{
  const {n,p,b,campaign,store}=battle('nightmare',true);
  expect([n.completed,n.cleared,n.phase,n.bossDefeated]).toEqual([3,5,'boss',false]);
  expect(b.actor.name).toBe('Grave Sovereign');
  expect(n.verdict()).toBeNull();
  expect(b.actor.hp).toBe(b.maxHp);
  expect(b.actor.pos.distanceTo(p.pos)).toBeGreaterThan(5);
  expect(m.teams[1].filter(s=>s.state==='alive')).toEqual([b.actor]);
  m.damage(b.actor,99999,m.squad[1]);
  expect([b.actor.hp,b.engaged,n.bossDefeated]).toEqual([1,false,false]);
  m.damage(b.actor,1,p);
  m.update(.05);
  expect(n.bossDefeated).toBe(true);
  expect(n.phase).toBe('escape');
  expect(n.timer).toBe(35);
  expect(campaign.unlocked).toBe(false);
  if(escape)p.pos.copy(n.exit);
  else n.timer=.1;
  run(m,4.2);
  expect(m.winner).toBe(escape?0:1);
  expect(new HollowNight(store).owns('graveking')).toBe(escape);
  expect(n.legendaryEarned).toBe(escape);
  expect(b.actor.state).toBe('dead');
  expect(sane(m)).toBe('');
});

test('losing the actor cannot award a crown, and a squadmate can finish a wounded boss',()=>{
  const {b,n,p}=battle();
  m.damage(b.actor,400,p);
  const hp=b.actor.hp;
  m.kill(b.actor);
  m.update(.05);
  expect([b.actor.state,b.actor.hp,n.phase,n.bossDefeated]).toEqual(['alive',hp,'boss',false]);
  expect(n.verdict()).toBeNull();
  m.damage(b.actor,50000,m.squad[1]);
  m.update(.05);
  expect([n.bossDefeated,n.phase]).toEqual([true,'escape']);
});

test('Cinderfall locks onto the ground. The Crown leaves a safe center and outer edge',()=>{
  const {b,p}=battle();
  b.tick(2);
  const c=b.cast!;
  expect(c.kind).toBe('cinder');
  expect(sovereignDanger(c,p.pos)).toBe(true);
  p.pos.x+=12;
  expect(sovereignDanger(c,p.pos)).toBe(false);
  b.tick(2);
  expect(p.hp).toBe(100);
  b.tick(3);
  const crown=b.cast!;
  expect(crown.kind).toBe('crown');
  p.pos.copy(crown.sites[0]);
  expect(sovereignDanger(crown,p.pos)).toBe(false);
  p.pos.x+=crown.radius;
  expect(sovereignDanger(crown,p.pos)).toBe(false);
  p.pos.x-=3;
  expect(sovereignDanger(crown,p.pos)).toBe(true);
  b.tick(2.6);
  expect(p.hp).toBe(51);
});

test.each([true,false])('interrupting a Grave Call opens a damage window, otherwise guards rise (interrupt %s)',interrupt=>{
  const {b,n,p}=battle();
  const lord=b.actor;
  m.damage(lord,b.maxHp*.5,p);
  expect(b.enraged).toBe(true);
  b.tick(2);b.tick(2);b.tick(2);b.tick(3);b.tick(2);
  const cast=b.cast!;
  expect(cast.kind).toBe('summon');
  expect(cast.sites.length).toBeGreaterThan(0);
  expect(cast.sites.length).toBeLessThanOrEqual(4);
  m.damage(lord,cast.breakMax-1,p);
  expect(cast.breakHP).toBeCloseTo(1);
  p.slot.ammo=0;
  p.reloadT=2;
  if(interrupt){
    m.damage(lord,1,p);
    expect(b.exposed).toBe(3);
    expect(n.pursue(lord,.1)).toBe(0);
    const hp=lord.hp;
    m.damage(lord,100,p);
    expect(lord.hp).toBeCloseTo(hp-150);
  }
  b.tick(3);
  expect(p.slot.ammo).toBe(interrupt?p.slot.def.mag:0);
  expect(p.reloadT).toBe(interrupt?0:2);
  expect(b.cast).toBeUndefined();
  const risen=m.teams[1].filter(s=>s.state==='alive'&&s!==lord);
  expect(risen.length).toBe(interrupt?0:cast.sites.length);
  m.damage(lord,10000,p);
  m.update(.05);
  expect(risen.every(s=>s.state==='dead')).toBe(true);
  expect(n.phase).toBe('escape');
});

test('the boss hit volumes follow the oversized floating skull and heart, never the halo',()=>{
  const {b}=battle();
  const s=b.actor;
  s.zombieRise=0;
  const {x,y,z}=s.pos;
  const hit=(h:number)=>m.trace(0,x,y+h,z+.92,0,0,-1,2,null);
  expect(hit(2.54).soldier).toBe(s);
  expect(hit(2.54).head).toBe(true);
  expect(hit(1.94).soldier).toBe(s);
  expect(hit(1.94).head).toBe(false);
  expect(hit(3.23).soldier).not.toBe(s);
});

test('a moving squad leader can beat the Sovereign with the starting loadout',()=>{
  const {n,p,b}=battle();
  const spells=new Set<string>();
  m.ev.on('sovereignCast',cast=>spells.add(cast.kind));
  const enemy=b.actor,origin=p.pos.clone();
  let reloads=0;
  for(let i=0;i<1800 && !m.over && n.phase==='boss';i++){
    m.update(.05);
    if(p.state!=='alive'||enemy.state!=='alive')continue;
    // Kite across the opening square, reversing at either end. Aim at
    // the chest with the actual starting kit and respect its cooldowns.
    const x=origin.x+Math.sin(i*.029)*8;
    if(!m.nav.isBlocked(x,origin.z))p.pos.set(x,m.terrain.heightAt(x,origin.z),origin.z);
    if(p.cooldown>0 || p.reloadT>0 || enemy.zombieRise>0)continue;
    if(!p.slot.ammo){
      if(!p.slot.reserve)break;
      p.reloadT=p.slot.def.reload;reloads++;
      continue;
    }
    const d=enemy.pos.clone().sub(p.pos);
    d.y+=1.94-p.eye;
    d.normalize();
    m.fireGun(p,p.pos.x,p.pos.y+p.eye,p.pos.z,d.x,d.y,d.z);
  }
  expect(reloads).toBeGreaterThan(0);
  expect([...spells]).toEqual(['cinder','crown','summon']);
  expect(n.bossDefeated).toBe(true);
  expect(n.phase).toBe('escape');
  expect(sane(m)).toBe('');
});
