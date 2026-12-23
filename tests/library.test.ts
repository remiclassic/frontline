import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { libraryItems, queryLibrary, pickRandom, loadFavs, toggleFav, loadRecent, noteRecent, DEFAULT_QUERY, type LibQuery } from '../src/core/Library';
import { MAPS, MAP_IDS } from '../src/world/maps';
import { mapSize } from '../src/world/Layout';
import { EXAMPLE_SCENARIOS } from '../src/core/Operations';
import { CAMPAIGNS } from '../src/core/Campaigns';
import { blankScenario } from '../src/sim/Scenario';

const mem = new Map<string, string>();
beforeEach(() => { mem.clear(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; });
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

const mine = { ...blankScenario(), map: 'valley', id: 'myown', name: 'My Own Fight', desc: 'A test of my own.' };
const items = () => libraryItems({
  maps: Object.fromEntries(MAP_IDS.map((id) => [id, { ...MAPS[id], size: mapSize(MAPS[id]) }])),
  custom: { Ridge: { name: 'Ridge', description: '', biome: 'Hills', size: 600, objectives: [1, 2, 3] } },
  examples: EXAMPLE_SCENARIOS, mine: [mine], campaigns: CAMPAIGNS, mapName: (id) => MAPS[id]?.name ?? id,
});
const q = (p: Partial<LibQuery>) => ({ ...DEFAULT_QUERY, ...p });

describe('content library', () => {
  it('lists every battlefield, example, saved scenario and campaign once', () => {
    const all = items();
    expect(all.filter((i) => i.kind === 'battlefield').length).toBe(MAP_IDS.length + 1);
    expect(all.filter((i) => i.kind === 'scenario').length).toBe(EXAMPLE_SCENARIOS.length);
    expect(all.filter((i) => i.kind === 'mine').length).toBe(1);
    expect(all.filter((i) => i.kind === 'campaign').length).toBe(CAMPAIGNS.length);
    expect(new Set(all.map((i) => i.key)).size).toBe(all.length);
  });

  it('searches every word across names, descriptions, battlefields and factions', () => {
    const all = items();
    expect(queryLibrary(all, q({ text: 'embassy' }), new Set(), []).map((i) => i.id)).toContain('embassy');
    // all words must match: a scenario on Capital District with the Karst in it
    const r = queryLibrary(all, q({ text: 'capital karst', kind: 'scenario' }), new Set(), []);
    expect(r.length).toBeGreaterThan(0);
    for (const it of r) expect(it.map).toBe('capital');
    expect(queryLibrary(all, q({ text: 'zzqx nothing' }), new Set(), [])).toEqual([]);
    expect(queryLibrary(all, q({ text: 'MY OWN' }), new Set(), []).map((i) => i.id)).toEqual(['myown']);
  });

  it('filters by kind, battlefield, mode and difficulty, and sorts', () => {
    const all = items();
    const night = queryLibrary(all, q({ map: 'reactor' }), new Set(), []);
    expect(night.length).toBeGreaterThan(2);
    for (const it of night) expect(it.map).toBe('reactor');
    for (const it of queryLibrary(all, q({ mode: 'koth' }), new Set(), [])) expect(it.mode).toBe('koth');
    for (const it of queryLibrary(all, q({ maxRating: 2 }), new Set(), [])) expect(it.rating ?? 0).toBeLessThanOrEqual(2);
    const byLen = queryLibrary(all, q({ kind: 'scenario', sort: 'length' }), new Set(), []);
    for (let i = 1; i < byLen.length; i++) expect(byLen[i].minutes!).toBeGreaterThanOrEqual(byLen[i - 1].minutes!);
    const byName = queryLibrary(all, q({ kind: 'campaign' }), new Set(), []).map((i) => i.name);
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b)));
  });

  it('keeps favourites and recently played, newest first, without duplicates', () => {
    expect(loadFavs().size).toBe(0);
    expect(toggleFav('scenario:embassy:')).toBe(true);
    expect(toggleFav('campaign:highpass')).toBe(true);
    expect(toggleFav('campaign:highpass')).toBe(false);
    expect([...loadFavs()]).toEqual(['scenario:embassy:']);
    const all = items();
    expect(queryLibrary(all, q({ kind: 'fav' }), loadFavs(), []).map((i) => i.id)).toEqual(['embassy']);
    noteRecent('battlefield:dust', 1); noteRecent('campaign:canopy', 2); noteRecent('battlefield:dust', 3);
    expect(loadRecent().map((r) => r.key)).toEqual(['battlefield:dust', 'campaign:canopy']);
    expect(queryLibrary(all, q({ kind: 'recent' }), new Set(), loadRecent()).map((i) => i.id)).toEqual(['dust', 'canopy']);
    for (let i = 0; i < 30; i++) noteRecent('x' + i, 10 + i);
    expect(loadRecent().length).toBe(12);
    // damaged storage reads as empty
    mem.set('frontline.favourites', '{oops'); mem.set('frontline.recent', '[{"key":5}]');
    expect(loadFavs().size).toBe(0);
    expect(loadRecent()).toEqual([]);
  });

  it('a random pick comes from what the filters show', () => {
    const r = queryLibrary(items(), q({ kind: 'campaign' }), new Set(), []);
    expect(pickRandom(r, () => 0)).toBe(r[0]);
    expect(pickRandom(r, () => 0.999)).toBe(r[r.length - 1]);
    expect(pickRandom([], () => 0.5)).toBeNull();
  });
});
