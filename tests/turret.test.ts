import { afterEach, expect, it, vi } from 'vitest';
import { FOB_COST, STRUCTS, STRUCT_IDS, WARD } from '../src/config';
import type { Match } from '../src/sim/Match';
import type { Soldier } from '../src/sim/Soldier';
import { match, run, seed, world, valleyMeadowZ } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function camp() {
  seed(714);
  const m = active = match(world('valley'), { teamSize: 6, friendlyFire: true });
  m.deployPlayer('hq');
  const p = m.player;
  // The open meadow by the valley road has clear ground toward the east.
  const x = -120, z = valleyMeadowZ;
  const place = (s: Soldier, dx: number) => {
    s.pos.set(x + dx, m.terrain.heightAt(x + dx, z), z);
    s.vehicle = null;
    s.state = 'alive';
  };
  const f = { id: 500, team: p.team, x: x - 14, y: m.terrain.heightAt(x - 14, z), z,
    hp: 600, yaw: 0, capT: 0, cols: [], supplies: FOB_COST, ammo: 5 };
  m.fobs.push(f);
  place(p, -3);
  expect(m.placeStructure(p, 'turret', x, z, Math.PI)).toBe('');
  const st = m.built[0], [foe, other] = m.teams[1 - p.team];
  const pulse = vi.fn();
  m.ev.on('wardPulse', pulse);
  const finish = () => { st.progress = 1; m['updateStructures'](0.05); };
  const tick = () => m['structureTick']();
  return { m, p, f, st, foe, other, place, finish, tick, pulse };
}

it('builds one ward per outpost and credits its builder for guarding the camp', () => {
  const { m, p, f, st, foe, other, place, finish, tick, pulse } = camp();
  expect(STRUCT_IDS[7]).toBe('turret');
  expect(f.supplies).toBe(FOB_COST - STRUCTS.turret.cost);
  expect(m.canBuild(p.team, 'turret', st.x + 10, st.z)).toMatch(/already has one/);
  place(foe, 12);
  place(other, 4);
  expect(m.wardStatus(st)).toBe('Building');
  tick();
  expect(pulse).not.toHaveBeenCalled();
  finish();
  expect(m.wardStatus(st)).toBe('Guarding');
  other.hp = WARD.damage;
  tick();
  expect(pulse).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ st, x: other.pos.x, z: other.pos.z }));
  expect(other.state).toBe('down');
  expect([other.hurtX, other.hurtZ, other.lastAttacker]).toEqual([st.x, st.z, null]);
  expect([p.kills, p.hp, foe.hp, f.ammo]).toEqual([1, 100, 100, 4]);
  tick();
  expect([foe.hp, f.ammo]).toEqual([100 - WARD.damage, 3]);
});

it('starts guarding on its own when a nearby builder finishes work, then stops when removed', () => {
  const { m, p, f, st, foe, place, pulse } = camp();
  for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
  place(foe, 9);
  run(m, STRUCTS.turret.time - 1);
  expect([st.done, f.ammo]).toEqual([false, 5]);
  run(m, 3.5);
  expect([st.done, pulse.mock.calls.length, f.ammo]).toEqual([true, 3, 2]);
  expect(m.dismantle(p, st)).toBe('');
  run(m, 2);
  expect(pulse).toHaveBeenCalledTimes(3);
});

it('ignores occupants, distant enemies and foes hidden by cover or smoke without spending ammo', () => {
  const { m, f, st, foe, place, finish, tick, pulse } = camp();
  finish();
  place(foe, WARD.range + 1);
  tick();
  place(foe, 10);
  foe.vehicle = m.vehicles[0];
  tick();
  foe.vehicle = null;
  const wall = m.col.addBox(st.x + 5, st.z, .2, 2, 0, st.y - 3, st.y + 6);
  try { tick(); } finally { m.col.remove(wall); }
  m.smokes.push({ id: 501, x: st.x + 4, y: st.y + 1.5, z: st.z, r: 3, life: 5 });
  tick();
  expect([f.ammo, foe.hp, pulse.mock.calls.length]).toEqual([5, 100, 0]);
  m.smokes.length = 0;
  foe.crouch = true;
  tick();
  expect([f.ammo, foe.hp]).toEqual([4, 100 - WARD.damage]);
});

it('resumes after repair and resupply, and goes offline if the outpost is lost', () => {
  const { m, f, st, foe, place, finish, tick, pulse } = camp();
  finish();
  place(foe, 7);
  m.damageStructure(st, st.maxHp / 2 + 1, foe);
  expect(m.wardStatus(st)).toBe('Repair to 50%');
  tick();
  expect(pulse).not.toHaveBeenCalled();
  m.repairStructure(st, 1);
  f.ammo = 1;
  tick();
  expect(m.wardStatus(st)).toBe('Needs ammo');
  tick();
  expect(f.ammo).toBe(0);
  f.ammo = 10;
  tick();
  m.destroyFob(f, foe);
  expect(m.wardStatus(st)).toBe('Needs outpost');
  tick();
  expect(pulse).toHaveBeenCalledTimes(2);
  expect(foe.hp).toBe(100 - 2 * WARD.damage);
});

it('can still draw the last charges transferred into a crate at this camp only', () => {
  const { m, p, f, st, foe, place, finish, tick, pulse } = camp();
  expect(m.placeStructure(p, 'crate', st.x + 7, st.z + 4, 0)).toBe('');
  const crate = m.built[1];
  crate.progress = 1;
  finish();
  tick();
  expect([f.ammo, crate.ammo, m.wardStatus(st)]).toEqual([0, 5, 'Guarding']);
  place(foe, 12);
  tick();
  expect([f.ammo, crate.ammo, pulse.mock.calls.length]).toEqual([0, 4, 1]);
  m.destroyFob(f, null);
  tick();
  expect([m.wardStatus(st), crate.ammo]).toEqual(['Needs outpost', 4]);
  // The ward now belongs to a different camp. The original crate is outside its radius.
  m.fobs.push({ ...f, id: 502, x: st.x - 56, ammo: 0 });
  tick();
  expect([m.wardStatus(st), crate.ammo, pulse.mock.calls.length]).toEqual(['Needs ammo', 4, 1]);
});
