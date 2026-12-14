import { expect, test } from 'vitest';
import { fieldBattle, flagshipBattle } from '../src/core/Battlefields';
import { activatePower } from '../src/sim/Powers';
import { activateSignature } from '../src/sim/Signatures';
import { cleanup, match, seed, world } from './harness';

function assault() {
  seed(97);
  const w = world('titans-reach'), m = match(w, flagshipBattle(true));
  const capture = (idx: number, team = 0) => m.ev.emit('capture', {obj: m.objectives[idx], team});
  return {m, capture, rewards: m.rewards!, p: m.player, done: () => cleanup(w, m)};
}

test('only flagship attackers earn one upgrade per intermediate sector, even between lives', () => {
  const {m, capture, rewards, p, done} = assault();
  try {
    capture(0, -1); capture(1, 1); capture(6);
    expect(rewards.pending).toBeUndefined();
    capture(0); capture(0); capture(1);
    expect(rewards.choose('Vanguard')).toBe(false);
    expect(m.spawn(p, 'hq')).toBe(true);
    p.hp = 40;
    expect(rewards.choose('Vanguard')).toBe(true);
    expect(p.hp).toBe(70);
    expect(rewards.pending.idx).toBe(1);
    expect(rewards.choose('Vanguard')).toBe(true);
    expect(rewards.choose('Vanguard')).toBe(false);
    m.damage(p, 10, null);
    expect(p.hp).toBeCloseTo(91.4);
  } finally { done(); }
  const w = world('titans-reach');
  for (const [battle, team] of [[fieldBattle(w.def.id, 'breakthrough'), 0], [flagshipBattle(), 1]] as const) {
    const regular = match(w, battle, {team});
    try { expect(regular.rewards).toBeUndefined(); } finally { cleanup(w, regular); }
  }
});

test('Commander recruits a nearby ally and heals only living squadmates in range', () => {
  const {m, capture, rewards, p, done} = assault();
  try {
    m.spawn(p, 'hq');
    const recruit = m.teams[0].find(s => s.squad !== p.squad)!;
    m.spawn(recruit, 'hq');
    recruit.pos.copy(p.pos);
    capture(0);
    rewards.choose('Commander');
    expect(m.squad).toContain(recruit);
    recruit.hp = p.hp = 60;
    rewards.tick(1);
    expect(recruit.hp).toBe(62);
    expect(p.hp).toBe(60);
    recruit.pos.x += 19;
    rewards.tick(1);
    expect(recruit.hp).toBe(62);
    recruit.pos.copy(p.pos);
    recruit.state = 'down';
    rewards.tick(1);
    expect(recruit.hp).toBe(62);
  } finally { done(); }
});

test('Scout refreshes stamina and accelerates both cooldowns without shortening active effects', () => {
  const {m, capture, rewards, p, done} = assault();
  try {
    m.spawn(p, 'hq');
    activateSignature(m);
    activatePower(m, 'spring');
    const signature = m.signature!, spring = m.powers.spring!;
    const a = signature.readyAt, b = spring.readyAt, until = spring.until;
    p.stamina = 0; p.winded = true;
    capture(0);
    rewards.choose('Scout');
    expect([p.stamina, p.winded]).toEqual([1, false]);
    m.update(.1);
    expect(signature.readyAt).toBeCloseTo(a - .025);
    expect(spring.readyAt).toBeCloseTo(b - .025);
    expect(spring.until).toBe(until);
  } finally { done(); }
});
