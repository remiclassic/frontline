import { afterEach, expect, test } from 'vitest';
import { DEFAULT_BATTLE, MECH_MODE_IDS, MODE_IDS, mechMode, colossusMode, type GameMode } from '../src/config';
import { roundHonors } from '../src/core/RoundHonors';
import { Match, type MatchOpts } from '../src/sim/Match';
import { canTake, cellCentre } from '../src/sim/Modes';
import { blankScenario } from '../src/sim/Scenario';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { frostBattle } from '../src/sim/Frostfall';
import { nightBattle } from '../src/sim/ZombieSurvival';
import { FROSTFALL, frostHaven } from '../src/world/Frostfall';
import { world, seed } from './harness';

const random = Math.random;
let current: Match;
function start(mode: GameMode, opts: Partial<MatchOpts> = {}) {
  const map = mechMode(mode) ? 'brassworks' : colossusMode(mode) ? 'titans-reach' : 'valley';
  const battle = opts.battle ?? { ...DEFAULT_BATTLE, map, mode };
  const w = world(battle.map, opts.frostfall ? FROSTFALL : undefined);
  seed(3702);
  current = new Match(w.terrain, w.col, w.nav, {
    playerTeam: 0, playerClass: 'rifleman', training: false, battle, ...opts,
  }, w.builder.vehicleSpawns, w.builder.dyn);
  expect(current.deployPlayer('hq')).toBe(true);
  return current;
}
afterEach(() => { current?.disposeBattleObjects(); Math.random = random; });

test.each([...MODE_IDS, ...MECH_MODE_IDS])('%s selects its own objective over the same generic score', mode => {
  const m = start(mode);
  expect(m.battle.mode).toBe(mode);
  Object.assign(m.player, { score: 900, captures: 4, kills: 3, enemyWrecks: 2, regionsTaken: 6, objectiveSeconds: 12 });
  const stat = mode === 'mechclash' ? '2 mech wrecks' : mode === 'territory' ? '6 regions taken' :
    mode === 'convoy' ? '12s escorting' : mode === 'tdm' ? '3 kills' : mode === 'survival' ? '3 raiders stopped' :
    mode === 'crowns' ? '4 beacon captures' : ['koth', 'skyfall', 'skirmish'].includes(mode) ? '12s holding ground' :
    '4 captures';
  expect(roundHonors(m).map(h => h.stat)).toEqual([stat]);
});

test('objective leader, top remaining scorer and support are distinct on either team', () => {
  const m = start('siege'), [p, aid] = m.squad, rival = m.teams[1][0];
  m.spawn(rival, 'hq');
  Object.assign(p, { captures: 2, score: 450, revives: 3 });
  Object.assign(rival, { score: 910, kills: 8 });
  Object.assign(aid, { revives: 2, score: 150 });
  m.winner = 1;
  const rows = roundHonors(m);
  expect(rows.map(h => h.soldier.id)).toEqual([p.id, rival.id, aid.id]);
  expect(rows.map(h => h.stat)).toEqual(['2 captures', '910 points', '2 revives']);
  expect(rows[0].title).toBe('Banner Bearer');
});

test('ties on a draw are stable and an empty or partially active roster is never padded', () => {
  const m = start('tdm'), [p, ally] = m.squad;
  m.teams[1][0].score = 999; // never deployed
  expect(roundHonors(m)).toEqual([]);
  p.score = 100;
  p.kills = 1;
  expect(roundHonors(m)).toHaveLength(1);
  ally.score = 100;
  ally.kills = 1;
  m.soldiers.reverse();
  const order = [...m.soldiers];
  expect(roundHonors(m).map(h => h.soldier.id)).toEqual([p.id, ally.id]);
  expect(m.soldiers).toEqual(order);
});

test('control swaps keep the scoreboard identity of each actor, including the old captain', () => {
  const m = start('tdm'), [captain, mate] = m.squad;
  captain.kills = 5;
  mate.kills = 2;
  expect(m.control.take(mate)).toBe('');
  mate.kills++;
  mate.score = 300;
  expect(m.playerSummary().kills).toBe(6);
  const rows = roundHonors(m);
  expect(rows[0].soldier).toBe(captain);
  expect(rows[0].stat).toBe('5 kills');
  expect(rows[1].soldier).toBe(mate);
});

test('story milestones follow the operator who completed them, without assigning team goals', () => {
  const sc = blankScenario();
  sc.goals = [{ team: 0, kind: 'survey', obj: 'A' }, { team: 0, kind: 'survive', seconds: 1 }];
  const m = start('conquest', { scenario: sc }), [p, mate] = m.squad;
  m.spawn(mate, 'hq');
  const {x, z} = m.objectives.find(o => o.def.id === 'A')!.def;
  p.pos.set(x, 0, z);
  m.time = 2;
  m.scenario!.tick(.05);
  expect(m.control.take(mate)).toBe('');
  mate.captures = 4;
  const [lead] = roundHonors(m);
  expect(lead.soldier).toBe(p);
  expect(lead.stat).toBe('1 mission goal');
});

test('an escort assignment tracks the driver only with passengers and excludes jumps', () => {
  const sc = blankScenario();
  sc.goals = [{ team: 0, kind: 'transport', count: 80 }];
  const m = start('conquest', { scenario: sc }), [p, rider] = m.squad;
  const van = m.vehicles.find(v => v.team === 0 && v.seats.length > 1)!;
  m.spawn(rider, 'hq');
  expect(m.enterVehicle(p, van)).toBe(true);
  const drive = (dx: number) => { van.pos.x += dx; m.scenario!.tick(1); };
  drive(2);
  drive(2);
  expect(roundHonors(m)).toEqual([]);
  expect(m.enterVehicle(rider, van)).toBe(true);
  drive(0);
  drive(4);
  drive(200);
  expect(roundHonors(m)[0].stat).toBe('4 m with riders');
});

test('allied healing is credited by applied amount without giving AI service credit to the player', () => {
  const m = start('conquest'), [p, mate] = m.squad;
  let rewards = 0;
  m.ev.on('fieldSupport', () => rewards++);
  p.hp = 72;
  m.kitHeal(mate, p, 50);
  m.kitHeal(mate, p, 50);
  expect(roundHonors(m)[0].stat).toBe('28 HP healed');
  expect(rewards).toBe(0);
});

test('time on an owned hill counts only on the point and follows no score multiplier', () => {
  const m = start('koth'), p = m.player, o = m.objectives[0];
  p.pos.set(o.def.x, 0, o.def.z);
  o.owner = p.team;
  o.control = -1;
  m['updateObjectives'](8);
  p.pos.x += o.def.r + 1;
  m['updateObjectives'](10);
  expect(roundHonors(m)[0].stat).toBe('8s holding ground');
  expect(p.score).toBe(0);
});

test('convoy shows escort and blocker roles based on time inside each range', () => {
  const m = start('convoy'), p = m.player, blocker = m.teams[1][0], c = m.convoy!;
  m.spawn(blocker, 'hq');
  p.pos.set(c.path[0], 0, c.path[1]);
  m.mode.tick(m, 2);
  expect(roundHonors(m)[0].stat).toBe('2s escorting');
  blocker.pos.copy(c.truck!.pos);
  p.pos.x += 100;
  m.mode.tick(m, 3);
  expect(roundHonors(m).map(h => h.stat)).toEqual(['3s blocking', '2s escorting']);
});

test('territory credits the soldiers actually in the newly taken region without affecting captures', () => {
  const m = start('territory'), p = m.player, t = m.territory!;
  const cell = t.own.findIndex((_, c) => canTake(m, c, p.team));
  const [x, z] = cellCentre(cell);
  p.pos.set(x, 0, z);
  t.prog[cell] = -.999;
  m.mode.tick(m, .5);
  expect(roundHonors(m)[0].stat).toBe('1 region taken');
  expect(p.captures).toBe(0);
});

test('mech clash credits enemy wrecks and skips friendly ones', () => {
  const m = start('mechclash'), p = m.player, foe = m.teams[1][0];
  m.spawn(foe, 'hq');
  m.damageVehicle(foe.vehicle!, 9999, p);
  m.damageVehicle(p.vehicle!, 9999, p);
  expect(roundHonors(m)[0].stat).toBe('1 mech wreck');
});

test('hunts count allied hits after scaling, excluding overkill and unused squad seats', () => {
  const m = start('tdm', { hunt: 'thornback' }), beast = m.hunt!, [p, ally] = m.squad;
  beast.hit(p, 100, 0); // 55 through armor
  beast.hit(ally, 100, -1); // 24 after assist scaling
  beast.hit(p, 99999, -1);
  expect(roundHonors(m).map(h => h.stat)).toEqual(['2,976 beast damage', '24 beast damage']);
  expect(p.score).toBe(0);
});

test('frontier counts delivered value only, including premiums and excluding carried cargo', () => {
  const order = { ...defaultFrontier, mode: 'crystal' as const };
  const m = start('tdm', { frontier: order, battle: frontierBattle(order) }), f = m.frontier!;
  const p = m.player;
  p.pos.copy(f.exits[0].pos);
  f.cargo(p).amber = 1;
  expect(roundHonors(m)).toEqual([]);
  f['deliver'](p, 10);
  f.cargo(p).amber = 5;
  expect(roundHonors(m)[0].stat).toBe('165 value banked');
});

test('Hollow Night never honors the infected, even after a defeat', () => {
  const m = start('tdm', { zombies: 'normal', battle: nightBattle() });
  Object.assign(m.teams[1][0], { spawnCount: 2, score: 1200, kills: 12 });
  m.player.kills = 3;
  m.winner = 1;
  expect(roundHonors(m).map(h => h.stat)).toEqual(['3 undead slain']);
});

test('Frostfall uses the settled expedition report and excludes locals from solo honors', () => {
  const m = start('tdm', { frostfall: { entry: frostHaven }, battle: frostBattle() });
  Object.assign(m.teams[0][1], { spawnCount: 1, score: 1000, kills: 10 });
  m.winner = 0;
  const report = { value: 730, result: 'extracted' as const, mission: 'watch', completed: true,
    time: 250, distance: 120, kills: 2, secured: [], lost: [], xp: 15, credits: 50, rep: 1 };
  expect(roundHonors(m, report).map(h => h.stat)).toEqual(['730 value secured']);
  expect(roundHonors(m).map(h => h.stat)).toEqual(['1 extraction']);
});
