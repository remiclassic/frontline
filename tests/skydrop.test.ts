import { expect, test } from 'vitest';
import { fieldBattle } from '../src/core/Battlefields';
import { AIBrain } from '../src/sim/AI';
import { MAP_HALF } from '../src/world/Layout';
import { MAP_IDS } from '../src/world/maps';
import { cleanup, match, run, sane, seed, world } from './harness';

test.each(MAP_IDS)('Skyfall clears roofs, water and terrain with twelve per side on %s', id=>{
  const w=world(id);
  seed(321);
  const m=match(w,{mode:'skyfall',teamSize:12,vehicles:false,events:false});
  const d=m.drop!;
  try {
    m.spawn(m.player,'hq');
    d.launch();
    let closest=Infinity, n=0;
    const goal=m.objectives[0].def;
    while(d.active && n++<265) {
      d.steer(1,0,d.yaw(0));
      m.update(.05);
      for (const s of m.soldiers) {
        const {x,y,z}=s.pos;
        if (w.col.resolveCircle({x,z},.42,y,1.8,0)) throw new Error('collision '+s.id+' at '+x+' '+y+' '+z);
        if (y<w.terrain.heightAt(x,z)-.01) throw new Error('below ground '+s.id);
      }
    }
    expect(d.phase).toBe('landed');
    expect(m.time).toBe(0);
    expect(d.riders).toHaveLength(24);
    expect(d.riders.every(r=>r.landed && !r.s.airborne && r.canopy===0)).toBe(true);
    let far=0;
    for (const s of m.soldiers) {
      const {x,y,z}=s.pos;
      far=Math.max(far,Math.hypot(x-goal.x,z-goal.z));
      expect(y).toBeGreaterThan(.15);
      expect(y).toBeCloseTo(w.terrain.heightAt(x,z));
      expect(w.nav.isBlocked(x,z)).toBe(false);
      expect(w.nav.walkingRoute(x,z,goal.x,goal.z).length).toBeGreaterThan(0);
      expect(Math.max(Math.abs(x),Math.abs(z))).toBeLessThan(MAP_HALF-1);
      for(const q of m.soldiers) if(q!==s) closest=Math.min(closest,Math.sqrt(s.dist2(q)));
    }
    expect(closest).toBeGreaterThan(3);
    expect(far).toBeLessThan(75);
  } finally {cleanup(w,m);}
});

test.each([0,1])('Skyfall team %i can board, jump early, bank and return on foot', team=>{
  const w=world('valley');
  seed(17);
  const m=match(w,fieldBattle('valley','skyfall'),{team}), d=m.drop!;
  try {
    const tickets=m.tickets.slice();
    run(m,8);
    expect(d.phase).toBe('waiting');
    expect(m.time).toBe(0);
    expect(m.deployPlayer('hq')).toBe(true);
    run(m,.5);
    expect(d.phase).toBe('aboard');
    expect(d.ships).toHaveLength(2);
    expect(d.riders).toHaveLength(8);
    expect(m.vehicles).toHaveLength(0);
    for (const r of d.riders) {
      expect(r.s.state).toBe('alive');
      expect(r.s.spawnCount).toBe(1);
      expect(r.s.pos.y).toBe(d.ships[r.team].pos.y);
      expect(r.s.pos.distanceTo(d.ships[r.team].pos)).toBeLessThan(5);
    }
    const start=d.player.target.clone();
    expect(d.jump()).toBe(true);
    expect(d.jump()).toBe(false);
    d.steer(-1,0,d.yaw(team));
    run(m,2);
    expect(d.player.canopy).toBe(1);
    expect(d.player.bank).toBeGreaterThan(.1);
    expect(d.player.target.distanceTo(start)).toBeGreaterThan(5);
    d.steer(0,0,d.yaw(team));
    run(m,6.5);
    expect(d.active).toBe(false);
    expect(d.player.landed).toBe(true);
    expect(m.player.pos.distanceTo(d.player.target)).toBeLessThan(.01);
    expect(m.tickets).toEqual(tickets);
    const base=d.base(team);
    const candidate=d.spawn(m.player);
    expect(d.spawn(m.player)).toEqual(candidate);
    const obstacle=w.col.addBox(candidate.x,candidate.z,2,2,0,candidate.y,candidate.y+5);
    m.player.state='dead';
    try {
      expect(m.deployPlayer('hq')).toBe(true);
      expect(m.player.pos.distanceTo(candidate)).toBeGreaterThan(2);
      expect(m.player.pos.distanceTo(base)).toBeLessThan(32);
      expect(m.player.spawnCount).toBe(2);
      expect(d.phase).toBe('landed');
      expect(m.tickets[team]).toBeLessThan(tickets[team]);
    } finally {w.col.remove(obstacle);}
  } finally {cleanup(w,m);}
});

test.each(['valley','ravenspike','blackhammer'])('Skyfall bot squads deploy and contest the objective on %s', id=>{
  const w=world(id);
  seed(88);
  const m=match(w,fieldBattle(id,'skyfall'));
  try {
    m.player.isPlayer=false;
    m.player.ai=new AIBrain();
    let caps=0;
    m.ev.on('capture',()=>{caps++;});
    run(m,135);
    expect(sane(m)).toBe('');
    expect(m.drop?.active).toBe(false);
    expect(m.time).toBeGreaterThan(15);
    expect(m.objectives).toHaveLength(1);
    for(const team of m.teams) expect(team.some(s=>s.kills>0)).toBe(true);
    expect(caps).toBeGreaterThan(0);
    expect(m.soldiers.some(s=>s.spawnCount>1)).toBe(true);
  } finally { cleanup(w,m); }
});
