import {expect, test} from 'vitest';
import {fieldBattle, flagshipBattle} from '../src/core/Battlefields';
import {ironTarget} from '../src/sim/Modes';
import {cleanup, match, run, seed, world} from './harness';

function assault() {
  const w = world('titans-reach');
  seed(31);
  const m = match(w, flagshipBattle(true));
  for (const s of m.soldiers) if (s.ai) s.respawnT = Infinity;
  m.spawn(m.player, 'hq');
  function enter(i:number) {
    const {x,z} = m.objectives[i].def;
    m.player.pos.set(x, m.terrain.heightAt(x,z), z);
  }
  function secure(i:number) {
    const obj = m.objectives[i];
    obj.owner = 0;
    obj.control = -1;
    m.ev.emit('capture', {team:0, obj});
  }
  return {m, enter, secure, unit:m.colossus!.units[0], done:()=>cleanup(w,m)};
}

test('the assault waits for the player at A and leaves custom Breakthrough unchanged', () => {
  const {m, enter, unit, done} = assault();
  try {
    expect(m.duration).toBe(900);
    expect(fieldBattle('titans-reach','breakthrough').minutes).toBe(30);
    run(m, 15, .1);
    expect(unit.active).toBe(false);
    expect(m.mode.status(m,0)).toContain('Enter the ring');
    enter(0);
    run(m, 45, .1);
    expect(unit.active).toBe(true);
    expect(ironTarget(m,0)).toBe(1);
    m.kill(m.player);
    expect(m.player.respawnT).toBe(5);
  } finally { done(); }
});

test('a rally respects the bridge lock and opens a forward post only after the crossing', () => {
  const {m, enter, secure, unit, done} = assault();
  try {
    secure(0); secure(1);
    unit.active = true;
    unit.target = 2;
    enter(2);
    unit.pos.copy(m.player.pos);
    m.time = 70;
    m.mode.tick(m,.1);
    expect(m.spawnPoints(0)[0].x).toBeLessThan(-235);
    expect(unit.pulseAt).toBe(-Infinity);
    m.dyn.reach!.open('bridge');
    const enemy = m.teams[1][0];
    m.spawn(enemy,'hq');
    enemy.pos.copy(m.player.pos);
    m.mode.tick(m,.1);
    expect(unit.pulseAt).toBe(m.time);
    expect(enemy.state).toBe('down');
    expect(m.spawnPoints(0)[0].x).toBeGreaterThan(-175);
    expect(m.objectives[2].owner).toBe(1);
    secure(2);
    expect(m.colossus!.assault!.post).toBeUndefined();
  } finally { done(); }
});

test('the final counterattack keeps G marked and counts only time spent in the ring', () => {
  const {m, enter, secure, done} = assault();
  try {
    m.objectives.forEach((_,i)=>secure(i));
    expect(ironTarget(m,0)).toBe(6);
    expect(ironTarget(m,1)).toBe(6);
    expect(m.mode.verdict(m)).toBeNull();
    enter(6);
    m.mode.tick(m,10);
    enter(5);
    m.mode.tick(m,20);
    expect(m.mode.status(m,0)).toContain('Enter G · 15s');
    m.time = m.duration;
    expect(m.mode.verdict(m)?.winner).toBe(1);
    m.time -= 30;
    enter(6);
    m.mode.tick(m,15);
    expect(m.mode.verdict(m)?.winner).toBe(0);
  } finally { done(); }
});
