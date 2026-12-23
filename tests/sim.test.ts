import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup } from './harness';
import { MAP_IDS } from '../src/world/maps';
import { HQ } from '../src/world/Layout';
import type { Match } from '../src/sim/Match';
import type { Soldier } from '../src/sim/Soldier';

const kills = (m: Match) => m.soldiers.reduce((a, s) => a + s.kills, 0);
const place = (m: Match, s: Soldier, x: number, z: number) => { if (s.state !== 'alive') m.spawn(s, 'hq'); if (s.vehicle) m.exitVehicle(s); s.pos.set(x, m.terrain.heightAt(x, z), z); };
/** A quiet spot in the open 110 m in front of team 0's headquarters. */
const openSpot = (m: Match) => { let x = HQ[0].x + 110, z = HQ[0].z; for (let i = 0; i < 40 && (m.nav.isBlocked(x, z) || m.terrain.heightAt(x, z) < 1); i++) { z += 6; } return [x, z]; };

describe.each(MAP_IDS)('battle on %s', (id) => {
  test('five minutes of conquest stays sane and both sides fight', () => {
    const w = world(id);
    seed(1000 + id.length);
    const m = match(w);
    // Crews may dismount and abandoned vehicles can return to their bay
    // before the last sample. Measure actual travel throughout the match.
    let furthestFromBay = 0;
    // The front can move back to a home flag or a wave can respawn just
    // before the last sample. Look for a simultaneous advance by each team.
    const furthestWave = [0, 0];
    for (let t = 0; t < 300; t += 20) {
      run(m, 20);
      expect(sane(m)).toBe('');
      for (const side of [0, 1]) {
        const advanced = m.teams[side].filter(s => s.ai && s.state === 'alive' &&
          Math.hypot(s.pos.x - HQ[side].x, s.pos.z - HQ[side].z) > 90).length;
        furthestWave[side] = Math.max(furthestWave[side], advanced);
      }
      for (const v of m.vehicles) {
        furthestFromBay = Math.max(furthestFromBay, Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z));
      }
    }
    expect(kills(m)).toBeGreaterThan(8);
    expect(m.tickets[0]).toBeLessThan(250);
    expect(m.tickets[1]).toBeLessThan(250);
    // nobody is stranded in deep water or left standing at base
    const stuck = m.soldiers.filter((s) => s.ai && s.state === 'alive' && m.terrain.heightAt(s.pos.x, s.pos.z) < -1.3);
    expect(stuck.length).toBeLessThanOrEqual(4);
    for (const count of furthestWave) expect(count).toBeGreaterThan(2);
    expect(furthestFromBay, 'AI crews took vehicles out of the motor pool').toBeGreaterThan(40);
    cleanup(w, m);
  });
});

describe('rules', () => {
  test('a seeded match replays identically', () => {
    const w = world('valley');
    const go = () => { seed(42); const m = match(w); run(m, 120); cleanup(w, m); return [m.tickets[0], m.tickets[1], kills(m), m.soldiers.map((s) => Math.round(s.pos.x * 10)).join(',')].join('|'); };
    expect(go()).toBe(go());
  });

  test('conquest ends on tickets and reports a winner', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { tickets: 100, minutes: 30 });
    run(m, 1500);
    expect(m.over).toBe(true);
    expect(Math.min(m.tickets[0], m.tickets[1])).toBeLessThanOrEqual(0);
    expect(m.winner).toBe(m.tickets[0] > m.tickets[1] ? 0 : 1);
    cleanup(w, m);
  });

  test('a match ends on the clock', () => {
    const w = world('valley'); seed(8);
    const m = match(w, { tickets: 600, minutes: 5 });
    run(m, 400);
    expect(m.over).toBe(true);
    expect(m.time).toBeGreaterThanOrEqual(300);
    cleanup(w, m);
  });

  test('king of the hill has one objective, deathmatch none', () => {
    const w = world('valley'); seed(9);
    const k = match(w, { mode: 'koth', minutes: 5 }); run(k, 60); expect(k.objectives.length).toBe(1); expect(sane(k)).toBe(''); cleanup(w, k);
    const t = match(w, { mode: 'tdm', minutes: 5 }); run(t, 120); expect(t.objectives.length).toBe(0); expect(kills(t)).toBeGreaterThan(0); expect(sane(t)).toBe(''); cleanup(w, t);
  });

  test('without respawns the dead stay dead and tickets count survivors', () => {
    const w = world('valley'); seed(10);
    const m = match(w, { respawn: false, minutes: 10 });
    run(m, 240);
    const alive = [0, 1].map((t) => m.teams[t].filter((s) => s.state !== 'dead').length);
    expect(m.soldiers.filter((s) => s.state === 'dead').every((s) => !Number.isFinite(s.respawnT) || s.spawnCount === 0 || s.isPlayer)).toBe(true);
    if (!m.over) { expect(Math.abs(m.tickets[0] - alive[0])).toBeLessThanOrEqual(1); expect(Math.abs(m.tickets[1] - alive[1])).toBeLessThanOrEqual(1); }
    cleanup(w, m);
  });

  test('friendly fire only hurts teammates when enabled', () => {
    const w = world('valley');
    for (const ff of [false, true]) {
      seed(11);
      const m = match(w, { friendlyFire: ff });
      run(m, 3);
      const [x, z] = openSpot(m);
      const a = m.teams[0][1], b = m.teams[0][2];
      place(m, a, x, z); place(m, b, x + 6, z);
      a.ai!.passive = true; b.ai!.passive = true;
      // bullet
      m.fireGun(a, a.pos.x, a.pos.y + 1.2, a.pos.z, 1, 0, 0);
      const bulletHit = b.hp < 100;
      // grenade
      b.hp = 100;
      m.explode(b.pos.x + 1, b.pos.y + 0.3, b.pos.z, 8, 120, a, 'Frag');
      const blastHit = b.hp < 100 || b.state !== 'alive';
      expect(bulletHit, `bullet ff=${ff}`).toBe(ff);
      expect(blastHit, `blast ff=${ff}`).toBe(ff);
      cleanup(w, m);
    }
  });

  test('bullets and blasts hurt enemies', () => {
    const w = world('valley'); seed(12);
    const m = match(w);
    run(m, 3);
    const [x, z] = openSpot(m);
    const a = m.teams[0][1], e = m.teams[1][1];
    place(m, a, x, z); place(m, e, x + 6, z);
    m.fireGun(a, a.pos.x, a.pos.y + 1.2, a.pos.z, 1, 0, 0);
    expect(e.hp).toBeLessThan(100);
    m.explode(e.pos.x, e.pos.y + 0.3, e.pos.z, 8, 200, a, 'Frag');
    expect(e.state).not.toBe('alive');
    cleanup(w, m);
  });

  test('a rally point is placed with a squadmate nearby, used as a spawn, and lost when overrun', () => {
    const w = world('valley'); seed(13);
    const m = match(w);
    run(m, 2);
    const p = m.player, mate = m.squad.find((s) => s !== p)!;
    const [x, z] = openSpot(m);
    place(m, p, x, z);
    for (const s of m.squad) if (s !== p) { place(m, s, x + 60, z + 60); s.ai!.passive = true; }
    expect(m.placeRally(p)).not.toBe('');
    place(m, mate, x + 3, z);
    expect(m.placeRally(p)).toBe('');
    expect(m.spawnPoints(p.team).some((q) => q.kind === 'rally' && q.ok)).toBe(true);
    const foe = m.teams[1][0];
    place(m, foe, m.rally!.x + 2, m.rally!.z); foe.ai!.passive = true;
    m.update(0.05); m.update(0.05);
    expect(m.rally).toBeNull();
    cleanup(w, m);
  });

  test('an outpost is built from a supply truck, serves as a spawn, and is dug out by the enemy', () => {
    const w = world('valley'); seed(14);
    const m = match(w);
    run(m, 2);
    const p = m.player, truck = m.vehicles.find((v) => v.type === 'truck' && v.team === p.team)!;
    const [x, z] = openSpot(m);
    expect(m.buildFob(p)).not.toBe('');
    truck.pos.set(x, m.terrain.heightAt(x, z + 8), z + 8);
    place(m, p, x, z);
    const before = w.col.all.length, cargo = truck.cargo;
    expect(m.buildFob(p)).toBe('');
    expect(m.fobs.length).toBe(1);
    expect(truck.cargo).toBe(cargo - 150);
    expect(w.col.all.length).toBeGreaterThan(before);
    expect(m.spawnPoints(p.team).some((q) => q.kind === 'fob' && q.ok)).toBe(true);
    const tk = m.tickets[p.team];
    for (const s of m.teams[0]) if (s.ai) { place(m, s, HQ[0].x, HQ[0].z + 20); s.ai.passive = true; }
    place(m, p, HQ[0].x, HQ[0].z);
    const foe = m.teams[1][0];
    foe.ai!.passive = true;
    for (let i = 0; i < 200 && m.fobs.length; i++) { place(m, foe, x + 2, z + 1); m.update(0.05); }
    expect(m.fobs.length).toBe(0);
    expect(m.tickets[p.team]).toBeLessThan(tk - 5);
    expect(w.col.all.length).toBe(before);
  });

  test('matches leave no colliders behind', () => {
    const w = world('valley');
    // an open door has no collider, so doors are counted with the colliders
    const open = () => w.builder.dyn.doors.filter((d) => d.open).length;
    const n = w.col.all.length + open();
    for (let i = 0; i < 3; i++) { seed(20 + i); const m = match(w); run(m, 90); cleanup(w, m); }
    // fences and barrels smashed in the last match, and doors left open, stay that way until the next one starts and resets them
    expect(w.col.all.length + open() + w.builder.dyn.breakables.filter((b) => !b.alive).length
      + w.builder.dyn.shells.reduce((total,b)=>total+(b.stage===3 ? b.solids.length : 0),0)
      + w.builder.dyn.sections.reduce((n,b)=>n+(b.stage===3 ? b.kind==='span'?3:b.gable?2:1 : 0),0)).toBe(n);
    const fresh = match(w);
    expect(w.col.all.length + open()).toBe(n);
    expect(w.builder.dyn.sections.every(b => b.stage === 0 && b.col)).toBe(true);
    cleanup(w, fresh);
  });

  test('destroyed vehicles come back at their bay', () => {
    const w = world('valley'); seed(15);
    const m = match(w);
    run(m, 1);
    const v = m.vehicles.find((q) => q.type === 'rover' && !q.occupied)!;
    m.damageVehicle(v, 99999, null);
    expect(v.alive).toBe(false);
    for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
    run(m, 90);
    expect(v.alive).toBe(true);
    expect(Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z)).toBeLessThan(2);
    cleanup(w, m);
  });
});
