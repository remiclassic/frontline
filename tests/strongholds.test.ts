import { expect, test } from 'vitest';
import { FORD } from '../src/world/Layout';
import { cleanup, match, pathLength, seed, world } from './harness';

test('Three Bells opens one drawbridge per capture, with a walkable route around each closed gate', () => {
  const w = world('kingsfall');
  seed(31);
  const m = match(w, { mode: 'siege', layer: 'signature' });
  try {
    const decks = m.dyn.bridges;
    expect(decks).toHaveLength(3);
    for (const [i, deck] of decks.entries()) {
      const here = m.objectives[i], next = m.objectives[i + 1].def;
      expect(deck.down).toBe(false);
      expect(deck.x).toBeGreaterThan(here.def.x);
      expect(deck.x).toBeLessThan(next.x);
      const route = w.nav.findPath(here.def.x, here.def.z, next.x, next.z);
      expect(w.nav.lastPartial).toBe(false);
      expect(pathLength(route, here.def.x, here.def.z)).toBeLessThan(185);
      here.owner = 0;
      m.ev.emit('capture', { team: 0, obj: here, prev: 1 });
      expect(deck.down).toBe(true);
      expect(deck.gate?.raised).toBe(true);
    }
  } finally { cleanup(w, m); }
});

test('Ashwick keeps a shallow southern crossing when Mill Bridge collapses', () => {
  const w = world('ashwick');
  seed(32);
  const m = match(w, { mode: 'frontlines', layer: 'signature' });
  try {
    expect(m.chain.map(i => m.objectives[i].def.id)).toEqual(['A', 'C', 'E']);
    const span = m.dyn.sections.find(s => s.kind === 'span')!;
    m.damageSection(span, 3);
    m.update(0.05);
    expect(w.nav.isBlocked(span.x, span.z)).toBe(true);
    expect(FORD.z).toBeGreaterThan(span.z);
    for (let x = -10; x <= 10; x += 2) {
      expect(w.terrain.heightAt(x, FORD.z)).toBeGreaterThan(-0.6);
      expect(w.nav.isBlocked(x, FORD.z)).toBe(false);
    }
  } finally { cleanup(w, m); }
});

test.each(['ashwick', 'blackhammer'])('%s keeps both infantry starts screened and close to the action', id => {
  const w = world(id);
  seed(33);
  const m = match(w, { mode: 'tdm', layer: 'signature' });
  try {
    expect(m.vehicles).toHaveLength(0);
    const centre = w.def.objectives[w.def.koth];
    for (const h of w.def.hq) {
      const inward = -Math.sign(h.x), x = h.x + inward * 7;
      const height = w.terrain.heightAt(x, h.z) + 1.5;
      const hit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
      for (const offset of [-4, 0, 4]) {
        expect(w.col.raycast(x, height, h.z + offset, inward, 0, 0, 30, hit)).toBe(true);
      }
      const route = w.nav.findPath(x, h.z, centre.x, centre.z);
      expect(w.nav.lastPartial).toBe(false);
      expect(pathLength(route, x, h.z)).toBeLessThan(155);
    }
  } finally { cleanup(w, m); }
});
