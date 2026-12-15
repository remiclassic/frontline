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
    m.player.pos.copy(unit.ladder);
    expect(m.colossus!.interaction(m.player)).toBe('');
    expect(m.colossus!.reason(m.player,'advance')).toContain('Enter the ring');
    enter(0);
    run(m, 6, .1);
    expect(unit.active).toBe(true);
    expect(m.mode.status(m,0)).toContain('Secure the encampment');
    run(m, 39, .1);
    expect(ironTarget(m,0)).toBe(1);
    m.kill(m.player);
    expect(m.player.respawnT).toBe(5);
  } finally { done(); }
});

test('the covered trenches carry the supply road in both directions and stay walkable underneath', () => {
  const {col,terrain} = world('titans-reach');
  const blocked:number[][]=[];
  for (const sign of [-1,1]) for (const z of [-4,-2,0]) {
    const start = sign>0 ? -502 : -345;
    let y=terrain.heightAt(start,z);
    for (let k=0;k<=628;k++) {
      const x=start+sign*k*.25;
      if (col.resolveCircle({x,z},.45,y,1.8)) blocked.push([x,z]);
      y=Math.max(terrain.heightAt(x,z),col.groundTop(x,z,y));
      if (x===-442 || x===-362) expect(y).toBeGreaterThan(33);
    }
  }
  for (const x of [-442,-362]) for (let z=-12;z<=12;z+=.25) {
    if (col.resolveCircle({x,z},.45,terrain.heightAt(x,z),1.8)) blocked.push([x,z]);
  }
  expect(blocked).toEqual([]);
});

test('a follower can leave the north trench junction at B and head for the Divide', () => {
  const {m, enter, done}=assault();
  try {
    enter(2);
    const mate=m.teams[0][1];
    m.spawn(mate,'hq');
    const x=-398.71, z=-26.46;
    mate.pos.set(x,m.terrain.heightAt(x,z),z);
    for(let k=0;k<200;k++) {
      m.time+=.05;
      m.ai.update(.05);
    }
    expect(mate.pos.x).toBeGreaterThan(-360);
  } finally {done();}
});

test('returning for stragglers keeps C and its camp open, with the ladder above the ravine', () => {
  const {m, enter, secure, unit, done} = assault();
  try {
    secure(0); secure(1);
    enter(2);
    const sim=m.colossus!, crossing=m.objectives[2];
    unit.active=true;
    unit.pos.set(-173,32,-15);
    m.dyn.reach!.open('bridge');
    const mate=m.teams[0][1];
    m.spawn(mate,'hq');
    mate.pos.set(-245,32,0);
    sim.update(.05);
    expect(unit.trip?.kind).toBe('pickup');
    const camp=m.spawnPoints(0)[0];
    let minX=Infinity, minY=Infinity, lostSupport=false;
    for(let k=0;k<800 && unit.trip;k++){
      m.time+=.05;
      sim.update(.05);
      minX=Math.min(minX,unit.pos.x);
      minY=Math.min(minY,unit.ladder.y);
      if(!m.mode.canCapture(m,crossing,0) || m.spawnPoints(0)[0].x!==camp.x) lostSupport=true;
    }
    expect(minX).toBeLessThan(-270);
    expect(minY).toBeGreaterThan(30);
    expect(unit.transported).toBe(1);
    expect(lostSupport).toBe(false);
    secure(2);
    sim.update(.05);
    expect(m.mode.canCapture(m,m.objectives[3],0)).toBe(false);
  } finally { done(); }
});

test('a rally respects the bridge lock and leaves the forward post and ward to the player', () => {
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
    expect(m.spawnPoints(0)[0].x).toBeLessThan(-235);
    expect(m.colossus!.wardReadyIn(unit)).toBe(0);
    expect(m.objectives[2].owner).toBe(1);
    secure(2);
    expect(m.colossus!.assault!.post).toBeUndefined();
  } finally { done(); }
});

test('the wheel waits for the Colossus and the player, then stops at the final lock until freed', () => {
  const {m, enter, secure, unit, done} = assault();
  try {
    m.objectives.forEach((_,i)=>secure(i));
    expect(ironTarget(m,0)).toBe(6);
    expect(ironTarget(m,1)).toBe(6);
    expect(m.mode.verdict(m)).toBeNull();
    enter(6);
    const a=m.colossus!.assault!;
    m.mode.tick(m,5);
    expect(a.holdProgress).toBe(0);
    unit.active=true;
    unit.target=6;
    unit.pos.set(582,59,-15);
    m.mode.tick(m,10);
    enter(5);
    m.mode.tick(m,20);
    expect(m.colossus!.assault!.holdProgress).toBeCloseTo(.4);
    expect(m.mode.status(m,0)).toContain('Enter G or board the deck · 15s');
    m.time = m.duration;
    expect(m.mode.verdict(m)?.winner).toBe(1);
    m.time -= 30;
    enter(6);
    m.mode.tick(m,15);
    expect(a.holdProgress).toBeCloseTo(.45);
    a.chains.tick(3);
    m.mode.tick(m,15);
    expect(a.holdProgress).toBeCloseTo(.45);
    expect(a.chains.release(1,'hit')).toBe(true);
    m.mode.tick(m,15);
    expect(m.colossus!.assault!.holdProgress).toBe(1);
    m.time=m.duration+1;
    expect(m.mode.verdict(m)).toBeNull();
    m.mode.tick(m,6);
    expect(m.mode.verdict(m)?.winner).toBe(0);
  } finally { done(); }
});
