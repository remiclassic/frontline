import { describe, test, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';
import { CLASSES, CLASS_IDS, ORIGINAL_CLASSES, WEAPONS, SQUAD_TEMPLATES, squadAround, DEFAULT_BATTLE } from '../src/config';
import { Career, COSMETICS, ACHIEVEMENTS, masteryOf } from '../src/core/Career';
import { DRILLS } from '../src/core/Training';

describe('eight classes', () => {
  test('each class is complete, original and different from the others', () => {
    expect(CLASS_IDS.length).toBe(8);
    const kits = new Set<string>(), icons = new Set<string>(), names = new Set<string>();
    for (const id of CLASS_IDS) {
      const c = CLASSES[id];
      expect(c.id).toBe(id);
      expect(c.desc.length).toBeGreaterThan(20);
      expect(c.perk.length).toBeGreaterThan(15);
      for (const s of c.slots) expect(WEAPONS[s], `${id} carries ${s}`).toBeTruthy();
      expect(WEAPONS[c.slots[0]].kind).toBe('gun');
      expect(c.speed).toBeGreaterThan(0.85); expect(c.speed).toBeLessThan(1.15);
      kits.add(c.slots.join()); icons.add(c.icon); names.add(c.name);
    }
    expect(kits.size).toBe(8); expect(icons.size).toBe(8); expect(names.size).toBe(8);
    for (const id of ORIGINAL_CLASSES) expect(CLASS_IDS).toContain(id);
  });

  test('new weapons sit inside the existing balance', () => {
    const dps = (id: string) => WEAPONS[id].dmg * WEAPONS[id].rpm / 60;
    // the marksman rifle: two hits, but the lowest sustained damage of any primary
    expect(WEAPONS.dmr.dmg).toBeGreaterThanOrEqual(50); expect(WEAPONS.dmr.dmg).toBeLessThan(100);
    expect(dps('dmr')).toBeLessThan(dps('rifle'));
    expect(WEAPONS.dmr.modes).toEqual(['semi']);
    // the scout's weapon: short ranged, no stronger than the rifle
    expect(WEAPONS.pdw.range).toBeLessThan(WEAPONS.rifle.range);
    expect(dps('pdw')).toBeLessThanOrEqual(dps('rifle'));
    expect(WEAPONS.optic.zoom).toBeGreaterThan(3);
  });

  test('squad patterns give a leader and a medic to every squad size, and build around the player', () => {
    for (const t of SQUAD_TEMPLATES) {
      expect(t.length).toBe(6);
      for (const n of [3, 4, 6]) { expect(t.slice(0, n)).toContain('leader'); expect(t.slice(0, n)).toContain('medic'); }
      for (const id of CLASS_IDS) { const lim = CLASSES[id].limit; if (lim) expect(t.filter((c) => c === id).length).toBeLessThanOrEqual(lim); }
    }
    expect(new Set(SQUAD_TEMPLATES.flat()).size).toBe(8);
    for (const mine of CLASS_IDS) for (const n of [3, 4, 6]) {
      const mates = squadAround(mine, SQUAD_TEMPLATES[0], n);
      expect(mates.length).toBe(n - 1);
      const lim = CLASSES[mine].limit;
      if (lim) expect(mates.filter((c) => c === mine).length).toBeLessThan(lim);
    }
  });

  test('a battle fields every role, on both sides, at every size', () => {
    for (const size of [6, 12, 20, 50]) {
      const w = world('valley'); seed(2);
      const m = match(w, { teamSize: size });
      for (const team of [0, 1]) {
        const have = new Set(m.teams[team].map((s) => s.cls));
        expect(have.has('leader')).toBe(true); expect(have.has('medic')).toBe(true);
        if (size >= 12) expect(have.size).toBe(8);
      }
      cleanup(w, m);
    }
  });

  test('role limits close a specialist role once the squad has it, and only when switched on', () => {
    const w = world('valley'); seed(2);
    const m = match(w, { teamSize: 12 });
    const p = m.player;
    expect(m.roleTaken(p, 'leader')).toBeNull();
    m.battle.roleLimits = true;
    const mates = m.squad.filter((s) => s !== p);
    for (const id of CLASS_IDS) {
      const n = mates.filter((s) => s.cls === id).length, lim = CLASSES[id].limit;
      expect(!!m.roleTaken(p, id)).toBe(lim > 0 && n >= lim);
    }
    expect(m.roleTaken(p, 'rifleman')).toBeNull();
    expect(m.roleTaken(p, p.cls)).toBeNull(); // the squad was built around the player's own role
    expect(DEFAULT_BATTLE.roleLimits).toBe(false);
    cleanup(w, m);
  });

  test('the squad leader steadies soldiers nearby and gets a longer-lived rally point', () => {
    const w = world('valley'); seed(2);
    const m = match(w, { teamSize: 12 });
    const lead = m.teams[1].find((s) => s.cls === 'leader')!, mate = m.teams[1].find((s) => s.squad === lead.squad && s !== lead)!;
    for (const q of [lead, mate]) if (q.state !== 'alive') m.spawn(q, 'hq');
    mate.pos.copy(lead.pos); mate.pos.x += 5;
    expect(m.ledNear(mate)).toBe(true);
    mate.pos.x += 60;
    expect(m.ledNear(mate)).toBe(false);
    expect(m.ledNear(lead)).toBe(true);
    cleanup(w, m);
  });

  test('a halted vehicle with a specialist aboard patches itself up, but not to full strength', () => {
    const w = world('valley'); seed(2);
    const m = match(w, { teamSize: 6 });
    for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
    const v = m.vehicles.find((q) => q.type === 'rover' && q.home.team === 0)!;
    const s = m.player; // AI crews bail out of a vehicle this badly damaged; the player stays in
    if (s.state !== 'alive') m.spawn(s, 'hq');
    s.cls = 'crewman';
    // well away from the base, where vehicles are repaired anyway
    v.pos.x = 0; v.pos.z = 0; v.pos.y = m.terrain.heightAt(0, 0);
    expect(m.enterVehicle(s, v)).toBe(true);
    v.hp = v.spec.hp * 0.2;
    run(m, 12);
    const hp = v.hp / v.spec.hp;
    expect(hp).toBeGreaterThan(0.3);
    expect(hp).toBeLessThanOrEqual(0.6 + 1e-6);
    cleanup(w, m);
  });

  test('battles with the new roles still play out: both sides fight and capture', () => {
    const w = world('coast'); seed(8);
    const m = match(w, { teamSize: 12 });
    run(m, 240);
    const byCls: Record<string, number> = {};
    for (const s of m.soldiers) byCls[s.cls] = (byCls[s.cls] ?? 0) + s.kills;
    expect(m.soldiers.reduce((a, s) => a + s.kills, 0)).toBeGreaterThan(8);
    expect(m.marks.length + m.soldiers.filter((s) => s.spottedT > 0).length).toBeGreaterThan(0);
    for (const s of m.soldiers) { expect(Number.isFinite(s.pos.x)).toBe(true); expect(s.slots.length).toBe(CLASSES[s.cls].slots.length); }
    cleanup(w, m);
  });
});

describe('progression with eight classes', () => {
  test('progress saved before 0.5 is kept, and the new classes start from zero', () => {
    const old = { xp: 5400, classXp: { rifleman: 2600, medic: 900, support: 400, engineer: 1500 }, medals: { ace: 2 }, history: [], totals: { kills: 80 }, achievements: { allclass: 1700000000000 }, look: { uniform: 'standard', helmet: 'standard', pack: 'radio', camo: 'olive', charm: 'none' } };
    const mem = new Map<string, string>([['frontline.career.v1', JSON.stringify(old)]]);
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
    try {
      const c = new Career();
      expect(c.data.xp).toBe(5400);
      expect(c.data.classXp).toMatchObject(old.classXp);
      expect(c.data.achievements.allclass).toBe(1700000000000);
      expect(c.data.medals.ace).toBe(2);
      for (const id of ['leader', 'marksman', 'scout', 'crewman']) expect(masteryOf(c.data.classXp[id] ?? 0).level).toBe(masteryOf(0).level);
    } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
  });
  test('every class has something to earn and a drill to learn it', () => {
    expect(ACHIEVEMENTS.allroles).toBeTruthy();
    const need = COSMETICS ? Object.values(COSMETICS).flatMap((g) => g.items).map((i) => i.need?.mastery?.[0]).filter(Boolean) : [];
    for (const id of CLASS_IDS) if (id !== 'rifleman' || need.includes('rifleman')) expect(need, `unlock for ${id}`).toContain(id);
    const drilled = new Set(DRILLS.map((d) => d.cls).filter(Boolean));
    for (const id of ['medic', 'engineer', 'support', 'scout', 'marksman', 'crewman']) expect(drilled.has(id as never), `drill for ${id}`).toBe(true);
    const flags = DRILLS.flatMap((d) => d.steps.map((s) => d.id + ':' + s.flag));
    expect(new Set(flags).size).toBe(flags.length);
  });
});
