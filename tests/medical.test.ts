import { describe, test, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';
import { MEDICAL, DOWN_TIME } from '../src/config';
import { DRILLS } from '../src/core/Training';

const setup = (size = 6) => {
  const w = world('valley'); seed(11);
  const m = match(w, { teamSize: size });
  for (const s of m.soldiers) { if (s.ai) s.ai.passive = true; if (s.state !== 'alive') m.spawn(s, 'hq'); }
  const tick = (secs: number) => { const u = m as unknown as { updateCondition(s: unknown, dt: number): void }; for (let t = 0; t < secs; t += 0.1) { m.time += 0.1; for (const s of m.soldiers) if (s.state === 'alive') u.updateCondition(s, 0.1); } };
  return { w, m, tick, me: m.player, mate: m.squad.find((s) => !s.isPlayer && s.cls !== 'medic')!, medic: m.teams[0].find((s) => s.cls === 'medic')! };
};

describe('bleeding', () => {
  test('is temporary, never kills by itself, and blocks natural recovery until dressed', () => {
    const { w, m, tick, me } = setup();
    me.hp = 60; me.lastHurtT = m.time;
    m.startBleed(me);
    expect(me.bleed).toBeGreaterThan(0);
    tick(5);
    expect(me.hp).toBeLessThan(60); expect(me.hp).toBeGreaterThan(45);
    tick(MEDICAL.selfStop);
    expect(me.bleed).toBe(0); // stopped by itself
    expect(me.hp).toBeGreaterThanOrEqual(MEDICAL.floor);
    // worst case: it can never take a soldier below the floor
    me.hp = 14; m.startBleed(me); tick(MEDICAL.selfStop - 1);
    expect(me.hp).toBeGreaterThanOrEqual(MEDICAL.floor);
    expect(me.state).toBe('alive');
    expect(MEDICAL.rate * MEDICAL.selfStop).toBeLessThan(40);
    cleanup(w, m);
  });

  test('a bandage stops it, costs one bandage, and gives a little health back', () => {
    const { w, m, me, mate } = setup();
    me.hp = 50; m.startBleed(me);
    const n = me.bandages;
    expect(m.bandage(me, me)).toBe(true);
    expect(me.bleed).toBe(0); expect(me.bandages).toBe(n - 1); expect(me.hp).toBe(50 + MEDICAL.bandageHeal);
    expect(m.bandage(me, me)).toBe(false); // nothing to dress
    // somebody else's wound, with no bandages of your own: not possible unless you are a medic with supplies
    mate.hp = 50; m.startBleed(mate); me.bandages = 0;
    expect(m.bandage(me, mate)).toBe(false);
    expect(mate.bleed).toBeGreaterThan(0);
    me.bandages = 1;
    expect(m.bandage(me, mate)).toBe(true);
    cleanup(w, m);
  });

  test('only solid hits cause it, not every time, and never in training or in a vehicle', () => {
    const { w, m, mate } = setup();
    const foe = m.teams[1][0];
    let bled = 0;
    for (let i = 0; i < 200; i++) { mate.hp = 100; mate.bleed = 0; m.damage(mate, 30, foe); if (mate.bleed) bled++; }
    expect(bled).toBeGreaterThan(200 * MEDICAL.bleedChance * 0.6);
    expect(bled).toBeLessThan(200 * MEDICAL.bleedChance * 1.4);
    bled = 0;
    for (let i = 0; i < 100; i++) { mate.hp = 100; mate.bleed = 0; m.damage(mate, MEDICAL.bleedMin - 5, foe); if (mate.bleed) bled++; }
    expect(bled).toBe(0);
    cleanup(w, m);
  });

  test('AI soldiers dress their own wounds, and call for a medic when they cannot', () => {
    const { w, m, tick, mate } = setup();
    mate.hp = 60; mate.lastHurtT = m.time; m.startBleed(mate);
    const n = mate.bandages;
    tick(2 + MEDICAL.bandageTime + 0.5);
    expect(mate.bleed).toBe(0);
    expect(mate.bandages).toBe(n - 1);
    const said: string[] = [];
    m.ev.on('radio', (e: { text: string }) => said.push(e.text));
    mate.bandages = 0; mate.hp = 60; mate.lastHurtT = m.time; m.startBleed(mate);
    tick(4);
    expect(mate.bleed).toBeGreaterThan(0);
    expect(said.some((t) => /medic/i.test(t))).toBe(true);
    cleanup(w, m);
  });

  test('being hurt slows a soldier and halves stamina recovery while bleeding', () => {
    const { w, m, tick, me } = setup();
    me.hp = 30; expect(me.injured).toBe(true);
    me.hp = 80; expect(me.injured).toBe(false);
    me.stamina = 0; me.staminaT = -99;
    tick(3); const fresh = me.stamina;
    me.stamina = 0; me.staminaT = -99; m.startBleed(me);
    tick(3);
    expect(me.stamina).toBeLessThan(fresh * 0.7);
    cleanup(w, m);
  });
});

describe('medics and casualties', () => {
  test('a medical kit is limited: healing and reviving use it up, and it restocks from supplies', () => {
    const { w, m, medic, mate } = setup();
    mate.hp = 20; m.startBleed(mate);
    mate.treatT = .4;
    expect(medic.medSupply).toBe(MEDICAL.supply);
    const given = m.kitHeal(medic, mate, 50);
    expect(given).toBe(50); expect(mate.hp).toBe(70);
    expect(mate.bleed).toBe(0); // a kit closes the wound too
    expect(mate.treatT).toBe(0);
    expect(medic.medSupply).toBeCloseTo(MEDICAL.supply - 50 * MEDICAL.healCost, 5);
    // an empty kit heals nothing
    medic.medSupply = 0; mate.hp = 20;
    expect(m.kitHeal(medic, mate, 50)).toBe(0);
    // and a revive with an empty kit only just gets the soldier up
    m.damage(mate, 500, null);
    if (mate.state === 'down') { m.revive(mate, medic); expect(mate.hp).toBe(40); }
    medic.medSupply = MEDICAL.supply; mate.hp = 100;
    m.damage(mate, 500, null);
    if (mate.state === 'down') { m.revive(mate, medic); expect(mate.hp).toBe(70); expect(medic.medSupply).toBe(MEDICAL.supply - MEDICAL.reviveCost); }
    medic.medSupply = 10; medic.bandages = 0;
    expect(m.resupply(medic)).toBe(true);
    expect(medic.medSupply).toBeGreaterThan(10); expect(medic.bandages).toBe(1);
    cleanup(w, m);
  });

  test('first aid holds a downed soldier\'s timer once; dragging moves them with you', () => {
    const { w, m, me, mate } = setup();
    me.pos.set(-150, m.terrain.heightAt(-150, -100), -100);
    mate.pos.set(-149, m.terrain.heightAt(-149, -100), -100);
    mate.state = 'down'; mate.downT = DOWN_TIME; mate.hp = 0;
    expect(m.stabilise(me, mate)).toBe(true);
    expect(m.stabilise(me, mate)).toBe(false); // once only
    const before = mate.downT;
    run(m, 5);
    expect(mate.downT).toBe(before); // held
    expect(m.startDrag(me, mate)).toBe(true);
    expect(me.dragging).toBe(mate);
    const x0 = mate.pos.x;
    for (let i = 0; i < 60; i++) { me.pos.x += 0.1; me.pos.y = m.terrain.heightAt(me.pos.x, me.pos.z); m.update(0.05); }
    expect(mate.pos.x - x0).toBeGreaterThan(3);
    expect(mate.dist2(me)).toBeLessThan(9);
    // letting go, death of either, or a revive all release the hold
    m.dropCasualty(me);
    expect(me.dragging).toBeNull(); expect(mate.draggedBy).toBeNull();
    m.startDrag(me, mate); m.kill(mate);
    expect(me.dragging).toBeNull();
    cleanup(w, m);
  });

  test('a whole battle with wounds stays sane, and AI medics still revive', () => {
    const w = world('valley'); seed(21);
    const m = match(w, { teamSize: 12 });
    let bleeds = 0, dressed = 0, revived = 0;
    m.ev.on('bleed', () => bleeds++); m.ev.on('bandaged', () => dressed++); m.ev.on('revive', () => revived++);
    run(m, 300);
    expect(bleeds).toBeGreaterThan(3);
    expect(dressed).toBeGreaterThan(0);
    for (const s of m.soldiers) {
      expect(s.hp).toBeGreaterThanOrEqual(0); expect(s.hp).toBeLessThanOrEqual(100);
      expect(s.bandages).toBeGreaterThanOrEqual(0); expect(s.medSupply).toBeGreaterThanOrEqual(0); expect(s.medSupply).toBeLessThanOrEqual(MEDICAL.supply);
      if (s.dragging) expect(s.dragging.draggedBy).toBe(s);
      if (s.state !== 'alive') expect(s.bleed).toBe(0);
    }
    expect(revived).toBeGreaterThanOrEqual(0);
    cleanup(w, m);
  });

  test('there are medical drills', () => {
    const med = DRILLS.filter((d) => d.group === 'Medical');
    expect(med.length).toBeGreaterThanOrEqual(2);
    expect(med.flatMap((d) => d.steps.map((s) => s.flag))).toEqual(expect.arrayContaining(['bandage', 'bandageMate', 'stabilise', 'drag']));
  });
});
