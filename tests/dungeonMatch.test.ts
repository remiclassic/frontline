import { afterEach, describe, expect, test, vi } from 'vitest';
import { saveKit } from '../src/core/Kits';
import { newProfile } from '../src/loot/Store';
import { BlackwakeRun } from '../src/sim/Blackwake';
import { blankDepths } from '../src/sim/BlackwakeRooms';
import { createDungeonMatch, syncDungeonFloor } from '../src/sim/DungeonMatch';
import type { Match } from '../src/sim/Match';
import { activatePower } from '../src/sim/Powers';
import { Soldier } from '../src/sim/Soldier';

const options = { difficulty: 'normal', assist: false, medic: false } as const;
function start(r = new BlackwakeRun(options)) {
  const m = createDungeonMatch(r, 'rifleman', newProfile('dungeon'));
  return { r, m, p: m.player };
}
function tick(m: Match, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) m.updateExpedition(1 / 60);
}
function proxy(m: Match) {
  const s = new Soldier(999, 'Watch', 1, 'rifleman');
  s.pos.set(0, 0, 8);
  s.state = 'alive';
  m.teams[1].push(s);
  m.soldiers.push(s);
  return s;
}
afterEach(() => vi.unstubAllGlobals());

describe('Blackwake match simulation', () => {
  test('deploys the saved kit and spends reserves on a normal reload without creating battlefield bots', () => {
    const store = new Map();
    vi.stubGlobal('localStorage', { getItem: store.get.bind(store), setItem: store.set.bind(store) });
    expect(saveKit('rifleman', 'pioneer')).toBe(true);
    const { m, p, r } = start();
    expect(p.state).toBe('alive');
    expect(p.pos.toArray()).toEqual([r.hero.x, r.hero.y, r.hero.z]);
    expect(p.slots.slice(0, 2).map(s => s.def.id)).toEqual(['carbine', 'sandbag']);
    expect(m.soldiers).toEqual([p]);
    expect(m.teams[1]).toHaveLength(0);
    const reserve = p.slot.reserve;
    p.slot.ammo -= 4;
    p.reloadT = p.slot.def.reload;
    tick(m, 5);
    expect(p.slot.ammo).toBe(p.slot.def.mag);
    expect(p.slot.reserve).toBe(reserve - 4);
    expect(m.over).toBe(false);
  });

  test('gives the authored hit shape priority only for player shots and respects world cover', () => {
    const { m, p } = start();
    const target = proxy(m);
    const hit = m.expeditionHit = vi.fn(() => false);
    const trace = m.expeditionTrace = vi.fn();
    m.fireGun(p, 0, 1.2, 12, 0, 0, -1);
    expect(trace).toHaveBeenCalledOnce();
    expect(hit).not.toHaveBeenCalled();
    expect(m.trace(0, 0, 1.2, 12, 0, 0, -1, 10, null).soldier).toBe(target);
    m.expeditionTrace = result => {
      if (result.t > 4) Object.assign(result, { t: 4, type: 'soldier', soldier: target, head: true });
    };
    m.fireGun(p, 0, 1.2, 4, 0, 0, -1);
    expect(hit).not.toHaveBeenCalled();
    m.fireGun(p, 0, 1.2, 12, 0, 0, -1);
    expect(hit).toHaveBeenCalledWith(target, p.slot.def.dmg * 1.9, p, true, false, p.slot.def.name);
  });

  test('ticks native defensive powers, explosives and smoke on Veteran with assist off', () => {
    const { m, p } = start(new BlackwakeRun({ ...options, difficulty: 'veteran' }));
    const foe = proxy(m);
    const hit = m.expeditionHit = vi.fn(() => false);
    expect(activatePower(m, 'bramble')).toBe(true);
    const shield = m.powers.bramble!.shield;
    m.damage(p, 10, foe);
    expect(p.hp).toBe(100);
    expect(m.powers.bramble!.shield).toBe(shield - 10);
    m.throwGrenade(p, 0, 1, 8, 0, 0, 0, 0);
    m.throwGrenade(p, 0, 1, 8, 0, 0, 0, 0, true);
    tick(m, 3);
    expect(m.grenades).toHaveLength(0);
    expect(m.smokes).toHaveLength(1);
    expect(hit).toHaveBeenCalledWith(foe, expect.any(Number), p, false, true, 'Frag Grenade');
    tick(m, 24);
    expect(m.smokes).toHaveLength(0);
    expect(m.over).toBe(false);
  });

  test('opens shortcuts in place, blocks the perimeter and keeps the new floor on room changes', () => {
    const { m, r } = start();
    const shot = () => m.trace(0, 0, 1, 4, 0, 0, -1, 8, null, m.player).type;
    expect(shot()).toBe('world');
    const bridge = r.fixtures.find(f => f.kind === 'bridge')!;
    bridge.active = true;
    bridge.solid = false;
    const version = m.nav.version;
    syncDungeonFloor(m, r);
    expect(m.nav.version).toBeGreaterThan(version);
    expect(shot()).toBe('none');
    const edge = { x: r.width / 2 + .2, z: 7 };
    m.col.resolveCharacter(edge, .4, 0, 1.7);
    expect(edge.x).toBeLessThan(r.width / 2);
    const next = new BlackwakeRun(options, {
      ...r.snapshot(), room: 3, clues: 1, depths: { ...blankDepths(3), zone: 'spire' }
    });
    syncDungeonFloor(m, next);
    expect(m.terrain.heightAt(0, -28)).toBe(9);
    const count = m.col.count;
    syncDungeonFloor(m, next);
    expect(m.col.count).toBe(count);
  });
});
