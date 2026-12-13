import { describe, it, expect, afterAll } from 'vitest';
import { EXAMPLE_SCENARIOS } from '../src/core/Operations';
import { CAMPAIGNS } from '../src/core/Campaigns';
import { MAP_IDS } from '../src/world/maps';
import { setFactions } from '../src/config';
import { DEFAULT_FACTIONS, FACTION_IDS } from '../src/sim/Factions';
import { scenarioProblems } from './scenariocheck';

afterAll(() => setFactions(DEFAULT_FACTIONS));

describe('example scenarios', () => {
  it('at least 25, on every battlefield, with every faction, many modes, described and rated', () => {
    const ex = EXAMPLE_SCENARIOS;
    expect(ex.length).toBeGreaterThanOrEqual(25);
    expect(new Set(ex.map((s) => s.id)).size).toBe(ex.length);
    // the three 0.5 examples keep their places
    expect(ex.slice(0, 3).map((s) => s.id)).toEqual(['crossing', 'breakout', 'nightraid']);
    for (const id of MAP_IDS) expect(ex.some((s) => s.map === id), id).toBe(true);
    const fac = new Set(ex.flatMap((s) => s.factions ?? DEFAULT_FACTIONS));
    for (const f of FACTION_IDS) expect(fac.has(f), f).toBe(true);
    expect(new Set(ex.map((s) => s.mode)).size).toBeGreaterThanOrEqual(6);
    for (const s of ex) {
      expect(s.desc.length, s.id).toBeGreaterThan(30);
      expect(s.rating, s.id).toBeGreaterThanOrEqual(1);
      expect(s.minutes).toBeGreaterThanOrEqual(5);
      expect(['invasion', 'convoy', 'survival']).not.toContain(s.mode);
    }
    // a spread of difficulty, from gentle to hard
    expect(new Set(ex.map((s) => s.rating)).size).toBeGreaterThanOrEqual(4);
  });

  it('every example passes the scenario checks and runs', () => {
    const bad = EXAMPLE_SCENARIOS.flatMap((s) => scenarioProblems(s));
    expect(bad).toEqual([]);
  });

  it('every campaign mission passes the same checks', () => {
    const bad = CAMPAIGNS.flatMap((c) => c.missions.flatMap((m) => scenarioProblems(m.scenario, 10)));
    expect(bad).toEqual([]);
  });
});

describe('simulated mission battles and rule presets', () => {
  it('the same mission and seed always give the same battle', async () => {
    const { playMission } = await import('../tools/missionrun');
    const sc = EXAMPLE_SCENARIOS.find((s) => s.id === 'valleyking')!;
    const short = { ...sc, minutes: 2 };
    const a = playMission(short, 77), b = playMission(short, 77), c = playMission(short, 78);
    expect(b).toEqual(a);
    expect(a.minutes).toBeGreaterThan(0);
    // a different seed is a different battle (tickets almost never match exactly)
    expect(JSON.stringify(c.tickets) === JSON.stringify(a.tickets) && c.reason === a.reason && c.minutes === a.minutes).toBe(false);
  });

  it('presets set only rules, are recognised, and anything else is Custom', async () => {
    const { PRESETS, PRESET_IDS, presetOf, applyPreset, DEFAULT_BATTLE } = await import('../src/config');
    expect(PRESET_IDS).toEqual(['arcade', 'tactical', 'simlite']);
    // the standard rules are the Tactical preset, so older saved battles read as Tactical
    expect(presetOf(DEFAULT_BATTLE)).toBe('tactical');
    expect(presetOf({})).toBe('tactical');
    for (const id of PRESET_IDS) {
      const b = applyPreset({ ...DEFAULT_BATTLE, map: 'dust', mode: 'aas', teamSize: 16, factions: ['karst', 'aurora'] }, id);
      expect(presetOf(b)).toBe(id);
      expect([b.map, b.mode, b.teamSize, b.factions]).toEqual(['dust', 'aas', 16, ['karst', 'aurora']]);
      expect(Object.keys(PRESETS[id].set).sort()).toEqual(['difficulty', 'events', 'friendlyFire', 'roleLimits', 'switching', 'tickets', 'vehicleRespawn', 'vehicleTickets']);
      expect(b.switching).toBe(id === 'simlite' ? 'off' : 'team');
    }
    expect(presetOf({ ...DEFAULT_BATTLE, friendlyFire: true })).toBe('custom');
    expect(presetOf({ ...DEFAULT_BATTLE, switching: 'squad' })).toBe('custom');
    expect(PRESETS.simlite.set.friendlyFire && PRESETS.simlite.set.roleLimits && PRESETS.simlite.set.vehicleTickets).toBe(true);
    expect(PRESETS.arcade.set.difficulty).toBe('casual');
  });
});
