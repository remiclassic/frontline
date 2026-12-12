import {test, expect} from 'vitest';
import {world, match} from './harness';
import {BRIDGE, riverX} from '../src/world/Layout';

test('river crossing floats infantry while a bridge supports dry feet', () => {
  const m = match(world('valley')), p = m.player;
  m.spawn(p,'hq');
  let found = false;
  for (let z=-200; z<200; z+=5) {
    p.pos.set(riverX(z),-1.14,z);
    const floor = m.infantryFloor(p);
    if (p.swimming) { expect(floor).toBeCloseTo(-1.14); found = true; break; }
  }
  expect(found).toBe(true);
  p.pos.set(BRIDGE.x,3,BRIDGE.z);
  expect(m.infantryFloor(p)).toBeGreaterThan(-1);
  expect(p.swimming).toBe(false);
});

test('pack sharing, dropping and pickup conserve supplies', () => {
  const m = match(world('valley')), p = m.player, t = m.teams[p.team].find(q=>q!==p)!;
  m.spawn(p,'hq'); m.spawn(t,'hq'); t.pos.copy(p.pos); t.bandages--;
  m.transfer(p,'bandage','share');
  expect(t.bandages).toBe(t.maxBandages);
  expect(p.bandages).toBe(p.maxBandages-1);
  m.transfer(p,'bandage','drop');
  m.update(0.05);
  expect(p.bandages).toBe(p.maxBandages-2);
  m.transfer(p,'bandage','take'); m.transfer(p,'bandage','take');
  expect(p.bandages).toBe(p.maxBandages-1);
});
