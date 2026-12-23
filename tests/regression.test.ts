import { describe, it, expect, beforeEach, afterEach, afterAll } from 'vitest';
import { world, seed, cleanup, run, sane } from './harness';
import { validateScenario, scenarioBattle } from '../src/sim/Scenario';
import { OPERATIONS, EXAMPLE_SCENARIOS, opProgress, recordMission, missionScenario } from '../src/core/Operations';
import { normalizeMap } from '../src/world/MapStore';
import { mapSize } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { Match } from '../src/sim/Match';
import { DEFAULT_BATTLE, presetOf, setFactions, TEAMS } from '../src/config';
import { DEFAULT_FACTIONS, factionPair } from '../src/sim/Factions';
import { exportSaves, listSaves } from '../src/core/SaveData';
import { readPackage } from '../src/core/Package';
import { VERSION } from '../src/version';

/**
 * 0.6 must keep everything players made or earned with 0.5: saved battles, campaigns in progress, scenarios and
 * editor battlefields. These are files and storage values written the 0.5 way.
 */
const mem = new Map<string, string>();
const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
beforeEach(() => { mem.clear(); (globalThis as { localStorage?: unknown }).localStorage = store; });
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });
afterAll(() => setFactions(DEFAULT_FACTIONS));

// a scenario file exported by 0.5.0-alpha: no factions, briefing, rating, owners or optional goals
const OLD_SCENARIO = {
  format: 'frontline-scenario', version: 1, id: 'oldfight', name: 'Old Fight', desc: 'Made with 0.5.', map: 'dust', layer: '', mode: 'conquest',
  playerTeam: 1, minutes: 10, difficulty: 'normal', weather: 'clear', time: 'morning', battlegroups: ['armored', 'light'], tickets: [150, 180], supplies: [0, 50],
  vehicles: null, teamSize: 8, squads: [[], []], goals: [{ team: 1, kind: 'capture', obj: 'C' }, { team: 0, kind: 'survive', seconds: 300 }],
  events: [{ at: 60, kind: 'message', team: 1, text: 'Go.' }], waves: [{ at: 120, team: 0, tickets: 40, text: 'More.' }],
  victory: [{ team: 1, when: 'goals' }, { team: 0, when: 'time' }],
};

describe('0.5 saves and files still work in 0.6', () => {
  it('a 0.5 scenario loads without warnings, keeps the original two factions and runs', () => {
    const r = validateScenario(JSON.parse(JSON.stringify(OLD_SCENARIO)));
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    const sc = r.sc!;
    expect(sc.factions).toBeUndefined();
    expect(sc.owners).toBeUndefined();
    expect(scenarioBattle(sc).factions).toEqual(DEFAULT_FACTIONS);
    seed(9);
    const w = world('dust', undefined, true);
    const m = new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: scenarioBattle(sc), scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn);
    expect([TEAMS[0].faction, TEAMS[1].faction]).toEqual(DEFAULT_FACTIONS);
    run(m, 30, 0.1);
    expect(sane(m)).toBe('');
    expect(m.scenario!.goalLines(1)[0]).toMatch(/C|Old Market|Take/);
    cleanup(w, m);
  });

  it('a 0.5 Custom Battle setup reads as the Tactical rules with the original factions', () => {
    const old = { map: 'coast', mode: 'aas', teamSize: 16, difficulty: 'normal', weather: 'clear', time: 'afternoon', minutes: 15, tickets: 250, vehicles: true, respawn: true, friendlyFire: false, roleLimits: false, squadSize: 0, vehicleRespawn: 1, vehicleTickets: false, events: true, seed: 0, layer: '', battlegroups: ['combined', 'armored'] };
    expect(presetOf(old as never)).toBe('tactical');
    expect(factionPair((old as { factions?: [string, string] }).factions)).toEqual(DEFAULT_FACTIONS);
    expect({ ...DEFAULT_BATTLE, ...old }.factions).toEqual(DEFAULT_FACTIONS);
  });

  it('an operation in progress from 0.5 carries on: same ids, same missions, older records without goal tallies', () => {
    for (const id of ['riverline', 'coldfront']) expect(OPERATIONS.some((o) => o.id === id), id).toBe(true);
    const old = { riverline: { cur: 1, history: [{ mission: 0, title: 'The River Crossing', outcome: 'win', score: 900, kills: 8, tickets: 120, reason: 'Mission goals complete' }], reserves: 30, supplies: 100, done: false } };
    mem.set('frontline.operations', JSON.stringify(old));
    const op = OPERATIONS.find((o) => o.id === 'riverline')!;
    const p = opProgress('riverline');
    expect(p.cur).toBe(1);
    const sc = missionScenario(op, p);
    expect(validateScenario(JSON.parse(JSON.stringify(sc))).errors).toEqual([]);
    const next = recordMission('riverline', 1, { outcome: 'loss', score: 300, kills: 2, tickets: 0, reason: 'Out of reinforcements', goals: [0, 1], optional: [0, 0] });
    expect(next.history.length).toBe(2);
    expect(next.history[0]).not.toHaveProperty('goals');
  });

  it('a 0.5 editor battlefield (no size, no layers) is still a 600 m battlefield', () => {
    const def = normalizeMap(JSON.parse(JSON.stringify({ ...MAPS.valley, size: undefined, layers: undefined })))!;
    expect(def).not.toBeNull();
    expect(mapSize(def)).toBe(600);
    expect(def.objectives.length).toBe(MAPS.valley.objectives.length);
    // and it can be wrapped into a package and read back
    const p = readPackage(JSON.stringify({ format: 'frontline-map', version: 1, ...def }), { maps: {}, scenarios: [] });
    expect(p.ok).toBe(true);
  });

  it('the three 0.5 examples are still first, and backups include everything new', () => {
    expect(EXAMPLE_SCENARIOS.slice(0, 3).map((s) => s.name)).toEqual(['Hold the Crossing', 'Armoured Breakout', 'Night Raid']);
    mem.set('frontline.favourites', '["campaign:highpass"]');
    mem.set('frontline.recent', '[{"key":"battlefield:dust","t":1}]');
    mem.set('frontline.operations', '{}');
    const saves = listSaves(store as unknown as Storage);
    expect(saves.map((s) => s.label)).toEqual(expect.arrayContaining(['Favourites in Browse', 'Recently played', 'Operation progress']));
    const backup = JSON.parse(exportSaves(store as unknown as Storage));
    expect(backup.version).toBe(VERSION);
    expect(Object.keys(backup.data)).toEqual(expect.arrayContaining(['frontline.favourites', 'frontline.recent']));
  });
});
