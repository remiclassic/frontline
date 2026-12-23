import { expect, test } from 'vitest';
import { storyPhases } from '../src/core/StoryChapters';
import { AIState } from '../src/sim/AI';
import { Match } from '../src/sim/Match';
import { match, seed, world } from './harness';

// Isolate movement from targets, capture timers and commander reassignment.
function tick(m:Match, seconds:number) {
  for (let i=0;i<seconds*20;i++) { m.time+=.05; m.ai.update(.05); }
}

function advance(m:Match, team:number, slot:number, goal:number, x:number, z:number) {
  const s=m.teams[team][slot], b=s.ai!;
  expect(m.spawn(s,'hq')).toBe(true);
  s.pos.set(x,m.terrain.heightAt(x,z),z);
  b.state=AIState.Move; b.thinkT=100;
  b.goal=goal; b.gx=m.objectives[goal].def.x; b.gz=m.objectives[goal].def.z;
  return s;
}

test('a siege crew must secure the preceding flag, then work together at the gate',()=>{
  seed(39);
  const m=match(world('oakheart'),{mode:'siege',vehicles:false,teamSize:6});
  try {
    const {gate}=m.curtains.lines[0];
    for (const s of m.soldiers) s.respawnT=Infinity;
    const first=advance(m,0,1,1,gate.x-3,gate.z+1);
    advance(m,0,2,1,gate.x-3,gate.z-1);
    advance(m,1,0,0,gate.x+3,gate.z);
    tick(m,4);
    expect(gate.stage).toBe(0);
    m.objectives[0].owner=0;
    tick(m,3);
    expect(gate.stage).toBe(1);
    tick(m,8);
    expect(gate.stage).toBe(3);
    expect(first.pos.x).toBeGreaterThan(gate.x);
  } finally { m.disposeBattleObjects(); }
});

test('a flank breach diverts approaching attackers and leaves the gate intact',()=>{
  seed(41);
  const m=match(world('oakheart'),{mode:'siege',vehicles:false,teamSize:6});
  try {
    const {gate,walls}=m.curtains.lines[0];
    for (const s of m.soldiers) s.respawnT=Infinity;
    m.objectives[0].owner=0;
    const runner=advance(m,0,1,1,gate.x-19,gate.z);
    tick(m,2);
    const gap=walls.find(w=>w.initial===2)!;
    m.damageSection(gap);
    tick(m,22);
    expect(gate.stage).toBe(0);
    expect(runner.pos.x).toBeGreaterThan(gate.x);
  } finally { m.disposeBattleObjects(); }
});

test('Survival fields a garrison at the courtyard and waves can lower a protected gate',()=>{
  seed(51);
  const m=match(world('frostwatch'),{mode:'survival',destruction:false,vehicles:false,teamSize:6});
  try {
    const {gate}=m.curtains.lines[2];
    for (const s of m.teams[0]) if (s.ai) s.respawnT=0;
    tick(m,2);
    expect(m.teams[0].filter(s=>s.ai).every(s=>s.pos.x>m.curtains.lines[1].gate.x && s.pos.x<gate.x)).toBe(true);
    const wave=advance(m,1,0,0,gate.x+23,gate.z);
    tick(m,13);
    expect(gate.raised).toBe(true);
    expect(wave.pos.x).toBeLessThan(gate.x);
  } finally { m.disposeBattleObjects(); }
});

test('Bell Patrol gathers outside the first wall and follows the player’s breach into B',()=>{
  seed(73);
  const {battle,scenario}=storyPhases('01',{},'normal')[0];
  const w=world('oakheart');
  const m=new Match(w.terrain,w.col,w.nav,{battle,scenario,training:false,playerTeam:0,playerClass:'leader'},
    w.builder.vehicleSpawns,w.builder.dyn);
  try {
    const {gate}=m.curtains.lines[0];
    for (const s of m.soldiers) s.respawnT=Infinity;
    m.objectives[0].owner=0;
    m.scenario!.goals[0].done=true;
    m.spawn(m.player,'o0');
    const patrol=m.teams[0].filter(s=>s.ai);
    for (const s of patrol) m.spawn(s,'o0');
    tick(m,30);
    expect(gate.stage).toBe(0);
    expect(patrol.some(s=>Math.hypot(s.pos.x-gate.x,s.pos.z-gate.z)<18)).toBe(true);
    const flank=m.curtains.lines[0].walls.find(w=>w.initial===2)!;
    m.player.pos.set(gate.x-3,w.terrain.heightAt(gate.x-3,flank.z),flank.z);
    tick(m,10);
    expect(patrol.some(s=>Math.hypot(s.pos.x-flank.x,s.pos.z-flank.z)<18)).toBe(true);
    m.damageSection(flank);
    tick(m,16);
    expect(patrol.some(s=>s.pos.x>gate.x)).toBe(true);
    expect(gate.stage).toBe(0);
  } finally { m.disposeBattleObjects(); }
});
