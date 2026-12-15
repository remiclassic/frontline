import { describe, expect, it } from 'vitest';
import { BlackwakeRun, type WakeOptions } from '../src/sim/Blackwake';
import { bearing, range } from '../src/sim/DungeonFloor';
import { angleDiff } from '../src/core/math';

const idle={x:0,z:0,attack:false,dodge:false,use:false,skill:false};
const make=(options:Partial<WakeOptions>={})=>new BlackwakeRun({
  difficulty:'normal',assist:false,medic:false,route:'alongside',...options
});
const advance=(r:BlackwakeRun,seconds:number)=>{for(let i=0;i<60*seconds&&!r.dead;i++)r.step(1/60,idle)};

describe('Blackwake squad',()=>{
  for(const medic of [true,false])it((medic?'Rivet':'Clover')+' engages a guard at the landing before the Captain fires',()=>{
    const r=make({medic});
    const guard=r.foes.find(f=>f.kind==='watch'&&f.x<0)!;
    expect(range(guard,r.hero)).toBeGreaterThan(11);
    expect(range(guard,r.ally)).toBeGreaterThan(8);
    advance(r,1.5);
    expect(guard.hp).toBeLessThan(guard.max);
    expect(r.shotId).toBe(0);
    expect(r.allyStats.shots).toBeGreaterThanOrEqual(3);
    expect(r.allyStats.damage).toBeGreaterThan(0);
    expect(r.ally.z).toBeLessThan(r.hero.z);
  });

  it('a moving squadmate can finish a weakened foe, with a visible shot and the right facing',()=>{
    const r=make(),f=r.foes[0];
    r.foes=[f];
    Object.assign(f,{x:-16,z:17,hp:2});
    for(let i=0;i<60&&f.hp;i++)r.step(1/60,idle);
    expect(f.hp).toBe(0);
    expect(r.allyStats.kills).toBe(1);
    expect(r.allyStats.damage).toBe(2);
    expect(r.ally.attack).toBeGreaterThan(0);
    expect(Math.abs(angleDiff(r.ally.yaw,bearing(r.ally,f)))).toBeLessThan(.25);
    expect(r.effects.some(e=>e.kind==='support')).toBe(true);
  });

  it('obeys a hold point, covers the area on defend, and moves back on regroup',()=>{
    const r=make(),anchor={x:r.hero.x,z:r.hero.z};
    r.foes=[];
    expect(r.giveOrder('hold')).toBe(true);
    r.hero.z-=10;
    advance(r,2);
    expect(range(r.ally,anchor)).toBeLessThan(1.2);
    r.hero.z+=10;
    expect(r.giveOrder('defend')).toBe(true);
    r.hero.z-=10;
    advance(r,2);
    expect(range(r.ally,anchor)).toBeGreaterThan(2.5);
    expect(range(r.ally,anchor)).toBeLessThan(5);
    expect(r.giveOrder('regroup')).toBe(true);
    advance(r,3);
    expect(range(r.ally,r.hero)).toBeLessThan(3.2);
  });

  it('respects smoke and ignores invalid targets, even when marked',()=>{
    const r=make({difficulty:'veteran'}),f=r.foes[0];
    r.foes=[f];
    r.obscured=()=>true;
    r.markEnemy(f,8);
    advance(r,1);
    expect(r.allyStats.shots).toBe(0);
    f.invulnerable=2;
    r.obscured=undefined;
    advance(r,1);
    expect(r.allyStats.shots).toBe(0);
    f.invulnerable=0;
    advance(r,1);
    expect(r.allyStats.damage).toBeGreaterThan(0);
    r.ally.hp=0;
    const shots=r.allyStats.shots;
    advance(r,1.5);
    expect(r.allyStats.shots).toBe(shots);
    expect(r.giveOrder('attack')).toBe(false);
    expect(r.allyStatus).toBe('Down');
  });

  it('prioritises a visible spot beyond the nearer unmarked guard',()=>{
    const r=make(),[near,marked]=r.foes;
    Object.assign(near,{x:-10,z:17,stun:2});
    Object.assign(marked,{x:-17,z:10,stun:2});
    r.foes=[near,marked];
    r.markEnemy(marked,4);
    advance(r,1);
    expect(marked.hp).toBeLessThan(marked.max);
    expect(near.hp).toBe(near.max);
  });

  it('delivers one spare magazine and honours the medic cooldown',()=>{
    const r=make();
    r.foes=[];
    expect(r.giveOrder('ammo')).toBe(false);
    r.reserve=0;
    expect(r.giveOrder('ammo')).toBe(true);
    advance(r,.5);
    expect(r.reserve).toBe(r.capacity);
    expect(r.giveOrder('ammo')).toBe(false);
    advance(r,6);
    r.hero.hp-=14;
    expect(r.giveOrder('medic')).toBe(true);
    advance(r,2);
    expect(r.allyStats.healing).toBe(14);
    expect(r.hero.hp).toBe(r.hero.max);
    r.hero.hp-=10;
    expect(r.giveOrder('medic')).toBe(false);
  });
});
