import {expect, test} from 'vitest';
import {fieldBattle} from '../src/core/Battlefields';
import type {Match} from '../src/sim/Match';
import {front, ironTarget} from '../src/sim/Modes';
import {cleanup, match, run, seed, world} from './harness';

/** Leave the reserves undeployed. Exercise the real match clock, capture
 * events and spawn code without a firefight changing the test formation. */
function battle(mode:'breakthrough'|'duel',size=12,team=0) {
  const w=world('titans-reach');
  seed(41);
  const m=match(w,{...fieldBattle(w.def.id,mode), teamSize:size},{team});
  for(const s of m.soldiers) if(s.ai) s.respawnT=Infinity;
  return {m, units:m.colossus!.units, done:()=>cleanup(w,m)};
}

function own(m:Match,idx:number,team:number) {
  const o=m.objectives[idx];
  o.owner=team;
  o.control=team===0?-1:team===1?1:0;
}

test('50 v 50 starts at the neutral encampment and preserves the full light infantry ticket allocation',()=>{
  const {m,units,done}=battle('breakthrough',50);
  try {
    expect(m.teams.map(t=>t.length)).toEqual([50,50]);
    expect(m.chain.map(i=>m.objectives[i].def.id).join('')).toBe('ABCDEFG');
    expect(m.objectives.map(o=>o.owner)).toEqual([-1,1,1,1,1,1,1]);
    expect([ironTarget(m,0),ironTarget(m,1)]).toEqual([0,1]);
    expect(units).toHaveLength(1);
    const tickets=[...m.tickets];
    expect(tickets[0]).toBeGreaterThan(m.ticketsStart);
    expect(m.spawn(m.player,'hq')).toBe(true);
    const a=m.objectives[0];
    expect(m.mode.canCapture(m,a,0)).toBe(false);
    expect(m.mode.canCapture(m,a,1)).toBe(false);
    const captures:string[]=[];
    m.ev.on('capture',({obj,team})=>{if(team===0) captures.push(obj.def.id);});
    m.player.pos.set(a.def.x,m.terrain.heightAt(a.def.x,a.def.z),a.def.z);
    run(m,60,.1);
    expect(captures).toEqual(['A']);
    expect(m.tickets).toEqual(tickets);
    expect([ironTarget(m,0),ironTarget(m,1)]).toEqual([1,1]);
    expect(m.mode.canCapture(m,a,1)).toBe(false);
    expect(m.spawnPoints(1).some(p=>p.obj===1)).toBe(false);
    expect(m.over).toBe(false);
    // A later capture can restore a company, but cannot exceed the opening pool.
    m.tickets[0]-=72;
    const b=m.objectives[1];
    m.player.pos.set(b.def.x,m.terrain.heightAt(b.def.x,b.def.z),b.def.z);
    run(m,110,.1);
    expect(captures).toEqual(['A','B']);
    expect(m.tickets[0]).toBe(tickets[0]-22);
  } finally {done();}
});

test('a flag needs its own escort operation, and reinforcements arrive on the near side',()=>{
  const {m,units:[u],done}=battle('breakthrough');
  try {
    u.active=true;
    own(m,0,0);own(m,1,0);
    for(const [idx,work,edge] of [
      [2,'bridge',-235],[3,'city',0],[4,'lift',205],[5,'gate',380],
    ] as const) {
      const o=m.objectives[idx];
      u.pos.set(o.def.x-30,m.terrain.heightAt(o.def.x,o.def.z),o.def.z);
      expect(front(m,0)).toBe(idx);
      expect(m.mode.canCapture(m,o,0)).toBe(false);
      expect(m.mode.canCapture(m,m.objectives[idx+1],0)).toBe(false);
      expect(m.spawnPoints(1).some(p=>p.obj===idx)).toBe(false);
      const reinforcements=m.spawnPoints(0)[0];
      expect(reinforcements.x).toBeLessThan(edge);
      expect(m.nav.isBlocked(reinforcements.x,reinforcements.z)).toBe(false);
      if(work==='lift') u.lifted=true;
      else m.dyn.reach!.open(work);
      expect(m.mode.canCapture(m,o,0)).toBe(true);
      own(m,idx,0);
      expect(m.mode.canCapture(m,o,1)).toBe(false);
    }
    expect(m.mode.verdict(m)).toBeNull();
    own(m,6,0);m.update(.05);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(0);
    expect(m.endReason).toMatch(/sanctuary/i);
  } finally {done();}
});

test.each(['clock','tickets'])('breakthrough gives defenders the win on %s exhaustion',condition=>{
  const {m,done}=battle('breakthrough',12,1);
  try {
    expect(m.unlimited).toEqual([false,true]);
    for(const team of [0,1]) {
      const s=m.teams[team][0], initial=m.tickets[team];
      expect(m.spawn(s,'hq')).toBe(true);
      expect(m.tickets[team]).toBe(initial);
      m.kill(s);
      expect(m.spawn(s,'hq')).toBe(true);
      expect(m.tickets[team]).toBe(initial-(team===0?1:0));
    }
    if(condition==='clock')m.time=m.duration;
    else m.tickets[0]=0;
    m.update(.05);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(1);
  } finally {done();}
});

test.each([0,1])('duel team %i can take the city, drain enemy tickets and push to the opposing base',team=>{
  const {m,units,done}=battle('duel',20,team);
  try {
    expect(units.map(u=>u.team)).toEqual([0,1]);
    expect(m.unlimited).toEqual([false,false]);
    expect(m.objectives.map(o=>o.owner)).toEqual([0,0,0,-1,1,1,1]);
    expect(m.spawnPoints(0)[0].x).toBeLessThan(0);
    expect(m.spawnPoints(1)[0].x).toBeGreaterThan(205);
    expect(m.spawn(m.player,'hq')).toBe(true);
    const before=m.tickets[team];
    m.kill(m.player);m.spawn(m.player,'hq');
    expect(m.tickets[team]).toBe(before-1);
    const initial=[...m.tickets], enemy=1-team;
    m.mode.tick(m,10);
    expect(m.tickets).toEqual(initial);
    const city=m.objectives[3];
    for(const u of units) {
      expect(ironTarget(m,u.team)).toBe(3);
      u.active=true;u.pos.set(city.def.x,32,city.def.z);
      expect(m.mode.canCapture(m,city,u.team)).toBe(false);
    }
    m.dyn.reach!.open('city');
    for(const u of units) expect(m.mode.canCapture(m,city,u.team)).toBe(true);
    own(m,3,team);
    expect(front(m,team)).toBe(team===0?4:2);
    expect(front(m,enemy)).toBe(3);
    expect(m.spawnPoints(team).some(p=>p.obj===3)).toBe(false);
    m.mode.tick(m,10);
    expect(m.tickets[team]).toBe(initial[team]);
    expect(m.tickets[enemy]).toBeLessThan(initial[enemy]);
    m.time=m.duration;
    m.tickets[team]=1;
    expect(m.mode.verdict(m)?.winner).toBe(team);
    m.time=5;m.tickets[team]=0;
    expect(m.mode.verdict(m)?.winner).toBe(enemy);
    m.tickets[team]=initial[team];
    for(const i of m.chain) own(m,i,team);
    m.update(.05);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(team);
  } finally {done();}
});
