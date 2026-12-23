import { expect, test } from 'vitest';
import { MAX_SQUAD_SIZE } from '../src/config';
import { flagshipBattle } from '../src/core/Battlefields';
import { AIState } from '../src/sim/AI';
import { cleanup, match, seed, world } from './harness';

function setup(flagship = true) {
  const w = world('titans-reach');
  seed(587);
  const m = match(w, { ...flagshipBattle(true), flagship });
  m.spawn(m.player, 'hq');
  const capture = (idx: number, team = 0) => {
    const obj = m.objectives[idx];
    const prev = obj.owner;
    obj.owner = team;
    m.ev.emit('capture', { obj, prev, team });
  };
  return { m, capture, done: () => cleanup(w, m) };
}

test('B and D bring volunteers once, preserving the company and the current order', () => {
  const { m, capture, done } = setup();
  try {
    expect(m.squad).toHaveLength(3);
    const roster = [...m.teams[0]];
    const volunteers = roster.slice(3, 5);
    for (const s of volunteers) expect(m.spawn(s, 'hq')).toBe(true);
    m.giveOrder('hold', -300, 5);
    capture(0);
    capture(1, -1);
    expect(m.squad).toHaveLength(3);
    capture(1);
    const mate = m.squad[3];
    expect(volunteers).toContain(mate);
    expect(mate.ai).toMatchObject({ order: 'hold', ox: -300, oz: 5 });
    expect(m.squads[0][1].leader).not.toBe(mate);
    m.time += 2;
    capture(1);
    expect(m.squad).toHaveLength(4);
    capture(3);
    expect(m.squad).toHaveLength(5);
    expect(m.teams[0]).toEqual(roster);
    expect(m.squad.some(s => s.fireteam === 1)).toBe(true);
  } finally { done(); }
});

test('a Commander volunteer waits for a free ally and queued picks respect squad capacity', () => {
  const { m, done } = setup();
  try {
    for (let i = m.squad.length; i < MAX_SQUAD_SIZE; ++i) expect(m.ai.recruitCompanion()).toBe(true);
    expect(m.ai.recruitCompanion()).toBe(false);
    expect(m.squad).toHaveLength(3);
    const ally = m.teams[0][4];
    expect(m.spawn(ally, 'hq')).toBe(true);
    m.time += 2;
    m.ai.update(.05);
    expect(m.squad).toContain(ally);
    expect(ally.ai?.order).toBe('follow');
  } finally { done(); }
});

test('custom Breakthrough keeps its existing squads', () => {
  const { m, capture, done } = setup(false);
  try {
    expect(m.spawn(m.teams[0][4], 'hq')).toBe(true);
    capture(1);
    expect(m.ai.recruitCompanion()).toBe(false);
    expect(m.squad).toHaveLength(3);
  } finally { done(); }
});

test('a separated follower rejoins instead of chasing a stale contact', () => {
  const { m, done } = setup();
  try {
    const mate = m.squad[1], foe = m.teams[1][0];
    expect(m.spawn(mate, 'hq')).toBe(true);
    expect(m.spawn(foe, 'hq')).toBe(true);
    m.time = 4;
    m.player.pos.x = mate.pos.x + 40;
    const ai = mate.ai!;
    ai.target = foe;
    ai.lastSeenT = m.time;
    ai.thinkT = 0;
    m.ai.update(.05);
    expect(ai.state).toBe(AIState.Follow);
    m.player.pos.x = mate.pos.x + 8;
    ai.thinkT = 0;
    m.ai.update(.05);
    expect(ai.state).toBe(AIState.Attack);
  } finally { done(); }
});
