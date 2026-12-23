import { describe, test, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';
import { WEAPONS, CLASSES, CLASS_IDS, STAMINA, SUPPRESS, SPOT_LIFE } from '../src/config';

const place = (m: ReturnType<typeof match>, s: (typeof m.soldiers)[number], x: number, z: number) => {
  if (s.state !== 'alive') m.spawn(s, 'hq');
  s.pos.set(x, m.terrain.heightAt(x, z), z); s.vehicle = null;
};
/** A stretch of the valley map with a clear, nearly level line of sight 60 m to the east; found once, by looking. */
const OPEN = { x: 0, z: -120 };
let found = false;
const setup = () => {
  const w = world('valley'); seed(5);
  const m = match(w, { teamSize: 6 });
  const me = m.teams[0][1], foe = m.teams[1][1];
  // freeze the AI so only the rules under test move anything
  for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
  if (!found) {
    search: for (let z = -220; z <= 220; z += 20) for (let x = -200; x <= 140; x += 20) {
      const y0 = m.terrain.heightAt(x, z), y1 = m.terrain.heightAt(x + 60, z);
      if (y0 < 1 || y1 < 1 || Math.abs(y0 - y1) > 1.5 || m.nav.isBlocked(x, z) || m.nav.isBlocked(x + 60, z)) continue;
      let clear = true;
      for (const side of [-9, -1.2, 0, 1.2, 9]) { const dy = y1 + 1.1 - (y0 + 1.6), n = Math.hypot(60, dy, side); if (m.trace(0, x, y0 + 1.6, z, 60 / n, dy / n, side / n, n + 6, null).type !== 'none') clear = false; }
      if (clear) { OPEN.x = x; OPEN.z = z; found = true; break search; }
    }
    if (!found) throw new Error('no open ground found for the test');
  }
  return { w, m, me, foe };
};

describe('suppression', () => {
  test('a near miss pins the target, a hit does not, and it wears off', () => {
    const { w, m, me, foe } = setup();
    place(m, me, OPEN.x, OPEN.z); place(m, foe, OPEN.x + 60, OPEN.z);
    const fire = (offZ: number) => { me.cooldown = 0; me.slot.ammo = 10; const dx = 60, dy = foe.pos.y + 1.1 - (me.pos.y + 1.6), dz = offZ, n = Math.hypot(dx, dy, dz); m.fireGun(me, me.pos.x, me.pos.y + 1.6, me.pos.z, dx / n, dy / n, dz / n); };
    fire(1.2); // passes 1.2 m to the side
    expect(foe.suppress).toBeGreaterThan(0.03);
    expect(foe.hp).toBe(100);
    const one = foe.suppress;
    for (let i = 0; i < 12; i++) fire(1.2);
    expect(foe.suppress).toBeGreaterThan(one);
    expect(foe.suppress).toBeLessThanOrEqual(1);
    foe.suppress = 0;
    fire(0); // a hit hurts instead
    expect(foe.hp).toBeLessThan(100);
    expect(foe.suppress).toBe(0);
    // far misses do nothing
    fire(9);
    expect(foe.suppress).toBe(0);
    // temporary: gone within a few seconds
    foe.suppress = 1; foe.suppressT = m.time;
    const upd = (m as unknown as { updateCondition(s: unknown, dt: number): void });
    for (let i = 0; i < 80; i++) { m.time += 0.05; upd.updateCondition(foe, 0.05); }
    expect(foe.suppress).toBe(0);
    expect(SUPPRESS.hold + 1 / SUPPRESS.decay).toBeLessThan(4);
    cleanup(w, m);
  });

  test('machine guns suppress harder than pistols, prone soldiers less, friends never', () => {
    expect(WEAPONS.lmg.suppress).toBeGreaterThan(WEAPONS.rifle.suppress);
    expect(WEAPONS.rifle.suppress).toBeGreaterThan(WEAPONS.pistol.suppress);
    const { w, m, me, foe } = setup();
    const mate = m.teams[0][2];
    place(m, me, OPEN.x, OPEN.z); place(m, foe, OPEN.x + 60, OPEN.z); place(m, mate, OPEN.x + 30, OPEN.z - 3);
    const fire = () => { me.cooldown = 0; me.slot.ammo = 10; const dy = foe.pos.y + 1.1 - (me.pos.y + 1.6), n = Math.hypot(60, dy, 1.2); m.fireGun(me, me.pos.x, me.pos.y + 1.6, me.pos.z, 60 / n, dy / n, 1.2 / n); };
    fire();
    const standing = foe.suppress;
    expect(mate.suppress).toBe(0);
    foe.suppress = 0; foe.prone = true; fire();
    expect(foe.suppress).toBeLessThan(standing);
    // an explosion nearby pins without hurting
    foe.prone = false; foe.suppress = 0; foe.hp = 100;
    m.explode(foe.pos.x + 14, foe.pos.y, foe.pos.z, 9, 150, me, 'test');
    expect(foe.hp).toBe(100);
    expect(foe.suppress).toBeGreaterThan(0.1);
    cleanup(w, m);
  });
});

describe('stamina', () => {
  test('sprinting drains it, resting restores it, and a winded soldier must recover before sprinting again', () => {
    const { w, m, me } = setup();
    place(m, me, OPEN.x, OPEN.z);
    const upd = (m as unknown as { updateCondition(s: unknown, dt: number): void });
    me.sprinting = true; me.speed = 7;
    let secs = 0;
    while (me.stamina > 0 && secs < 60) { m.time += 0.1; upd.updateCondition(me, 0.1); secs += 0.1; }
    expect(secs).toBeGreaterThan(STAMINA.sprint * 0.9 / CLASSES[me.cls].handling.stamina);
    expect(secs).toBeLessThan(STAMINA.sprint * 1.1 / CLASSES[me.cls].handling.stamina);
    expect(me.winded).toBe(true);
    me.sprinting = false; me.speed = 0;
    m.time += 0.5; upd.updateCondition(me, 0.5);
    expect(me.stamina).toBe(0); // short delay before recovery starts
    secs = 0;
    while (me.winded && secs < 30) { m.time += 0.1; upd.updateCondition(me, 0.1); secs += 0.1; }
    expect(me.stamina).toBeGreaterThanOrEqual(STAMINA.again);
    expect(secs).toBeLessThan(6);
    while (me.stamina < 1 && secs < 40) { m.time += 0.1; upd.updateCondition(me, 0.1); secs += 0.1; }
    expect(secs).toBeLessThan(STAMINA.recover + 2);
    m.exert(me, STAMINA.jump);
    expect(me.stamina).toBeCloseTo(1 - STAMINA.jump, 5);
    cleanup(w, m);
  });

  test('every class has a handling profile; the support gunner tires soonest', () => {
    for (const id of CLASS_IDS) { const h = CLASSES[id].handling; for (const v of [h.ads, h.sway, h.stamina, h.swap]) { expect(v).toBeGreaterThan(0.5); expect(v).toBeLessThan(1.8); } }
    expect(CLASSES.support.handling.stamina).toBeGreaterThan(CLASSES.rifleman.handling.stamina);
    expect(CLASSES.support.speed).toBeLessThan(CLASSES.rifleman.speed);
  });

  test('AI soldiers get tired too in a real battle, and nobody ends up with a broken value', () => {
    const w = world('valley'); seed(4);
    const m = match(w, { teamSize: 12 });
    let lowest = 1;
    for (let t = 0; t < 90; t += 5) { run(m, 5); for (const s of m.soldiers) { expect(s.stamina).toBeGreaterThanOrEqual(0); expect(s.stamina).toBeLessThanOrEqual(1); expect(s.suppress).toBeGreaterThanOrEqual(0); expect(s.suppress).toBeLessThanOrEqual(1); lowest = Math.min(lowest, s.stamina); } }
    expect(lowest).toBeLessThan(0.9);
    cleanup(w, m);
  });
});

describe('fire modes', () => {
  test('every gun offers at least one mode and starts on the first', () => {
    for (const d of Object.values(WEAPONS)) {
      expect(d.modes.length).toBeGreaterThan(0);
      if (d.kind === 'gun') { expect(d.modes[0]).toBe(d.auto ? 'auto' : 'semi'); }
    }
    expect(WEAPONS.rifle.modes).toEqual(['auto', 'semi']);
    expect(WEAPONS.smr.modes).toContain('burst');
    expect(WEAPONS.lmg.modes).toEqual(['auto']);
    expect(WEAPONS.pistol.modes).toEqual(['semi']);
  });
  test('the selector survives a respawn', () => {
    const { w, m, me } = setup();
    me.slots[0].mode = 1;
    expect(me.fireMode).toBe(me.slots[0].def.modes[1]);
    me.equip();
    expect(me.slots[0].mode).toBe(1);
    cleanup(w, m);
  });
});

describe('spotting', () => {
  test('looking at an enemy marks it for the team; the mark expires; nothing is revealed that is not in view', () => {
    const { w, m, me, foe } = setup();
    place(m, me, OPEN.x, OPEN.z); place(m, foe, OPEN.x + 60, OPEN.z);
    const eye = me.pos.y + 1.6, look = (dx: number, dy: number, dz: number) => { const n = Math.hypot(dx, dy, dz); return m.spot(me, me.pos.x, eye, me.pos.z, dx / n, dy / n, dz / n); };
    const mk = look(60, foe.pos.y + 1.1 - eye, 0)!;
    expect(mk.kind).toBe('infantry');
    expect(mk.team).toBe(0);
    expect(mk.soldier).toBe(foe);
    expect(m.time - foe.spottedT).toBeLessThan(0.01);
    // spotting again refreshes, it does not stack
    look(60, foe.pos.y + 1.1 - eye, 0);
    expect(m.marks.filter((q) => q.soldier === foe).length).toBe(1);
    // looking the other way marks the ground, not the enemy behind you
    const other = m.teams[1][2];
    place(m, other, OPEN.x - 50, OPEN.z);
    const ping = look(30, -3, 30);
    expect(ping === null || ping.kind === 'ping').toBe(true);
    expect(m.marks.some((q) => q.soldier === other)).toBe(false);
    // marks belong to the team that made them
    expect(m.marks.every((q) => q.team === 0)).toBe(true);
    // expiry
    const upd = (m as unknown as { updateMarks(): void });
    m.time += SPOT_LIFE.infantry * 2 + 1; upd.updateMarks(); // optics and leaders keep a report up for longer, never more than twice
    expect(m.marks.some((q) => q.soldier === foe)).toBe(false);
    // a dead contact loses its mark at once
    foe.spottedT = -99; look(60, foe.pos.y + 1.1 - eye, 0);
    m.kill(foe); upd.updateMarks();
    expect(m.marks.some((q) => q.soldier === foe)).toBe(false);
    cleanup(w, m);
  });

  test('a wall or a hill between you and the enemy blocks the report', () => {
    const { w, m, me, foe } = setup();
    place(m, me, OPEN.x, OPEN.z); place(m, foe, OPEN.x + 60, OPEN.z);
    const y = m.terrain.heightAt(OPEN.x + 30, OPEN.z);
    const c = m.col.addBox(OPEN.x + 30, OPEN.z, 0.5, 8, 0, y - 1, y + 6, 0);
    const eye = me.pos.y + 1.6, dy = foe.pos.y + 1.1 - eye, n = Math.hypot(60, dy);
    const mk = m.spot(me, me.pos.x, eye, me.pos.z, 60 / n, dy / n, 0);
    expect(mk === null || mk.kind === 'ping').toBe(true);
    m.col.remove(c);
    cleanup(w, m);
  });
});
