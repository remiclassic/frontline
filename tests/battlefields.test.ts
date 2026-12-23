import { describe, it, expect } from 'vitest';
import { world, match, run, seed, cleanup, sane } from './harness';
import { MAPS, MAP_IDS } from '../src/world/maps';
import { validateMap } from '../src/world/Validate';
import { standardLayers, layersFor } from '../src/world/Layers';
import { normalizeMap } from '../src/world/MapStore';
import { mapSize, MAP_HALF } from '../src/world/Layout';

const NEW = ['alpine', 'reactor', 'medcoast', 'jungle', 'capital'];

describe('the 0.6 battlefields', () => {
  it('are listed with names, descriptions and their own look and sound', () => {
    expect(MAP_IDS).toEqual(['valley', 'dust', 'frost', 'iron', 'coast', ...NEW, 'oakheart', 'frostwatch', 'sunstone',
      'ironwood','shattered','twinfang','frostbite','kingsfall','ashwick','blackhammer','hollowlands','dreadmarsh','emberfall',
      'ravenspike','briarwood','greywatch','mourning','titans-reach']);
    const amb = new Set<string>(), trees = new Set<string>();
    for (const id of NEW) {
      const d = MAPS[id];
      expect(d.name.length).toBeGreaterThan(4); expect(d.description.length).toBeGreaterThan(60);
      amb.add(d.audio.ambience); trees.add(d.vegetation.treeA + '+' + d.vegetation.treeB);
      // each brings a site or landmark that no 0.5 map has
      const sites = d.objectives.map((o) => o.site), props = d.props.map((p) => p.k);
      expect(sites.some((s) => ['plant', 'harbour', 'temple', 'plaza', 'lodge'].includes(s!)) || props.some((k) => ['cooling', 'lighthouse', 'arch', 'hut'].includes(k))).toBe(true);
      // they survive the same clean-up a saved or imported map goes through
      expect(normalizeMap(JSON.parse(JSON.stringify(d)))!.objectives.length).toBe(d.objectives.length);
    }
    expect(amb.size).toBe(5); // a soundscape each
    expect(trees.size).toBe(5);
    expect(mapSize(MAPS.alpine)).toBe(800); expect(mapSize(MAPS.reactor)).toBe(800);
  });

  for (const id of NEW) {
    it(`${MAPS[id].name}: builds, passes validation, every objective is reachable, all six layers play`, () => {
      seed(7);
      const w = world(id);
      expect(MAP_HALF).toBe(mapSize(MAPS[id]) / 2);
      const v = validateMap(MAPS[id], w.terrain, w.nav);
      expect(v.errors).toEqual([]);
      expect(v.warnings.filter((x) => /reach|path|cut off|blocked/i.test(x))).toEqual([]);
      // headquarters can reach each other on foot and by vehicle
      for (const veh of [false, true]) {
        const p = w.nav.findPath(MAPS[id].hq[0].x, MAPS[id].hq[0].z, MAPS[id].hq[1].x, MAPS[id].hq[1].z, veh);
        expect(Math.hypot(p[p.length - 2] - MAPS[id].hq[1].x, p[p.length - 1] - MAPS[id].hq[1].z)).toBeLessThan(20);
      }
      const ls = layersFor(MAPS[id]);
      expect(ls.length).toBeGreaterThanOrEqual(6);
      expect(standardLayers(MAPS[id]).length).toBe(6);
      for (const l of ls) {
        const mode = l.modes?.[0] ?? 'conquest';
        const m = match(w, { layer: l.id, mode, teamSize: 8 });
        run(m, 40);
        expect(sane(m)).toBe('');
        expect(m.soldiers.filter((s) => s.state === 'alive').length).toBeGreaterThan(4);
        cleanup(w, m);
      }
    });
  }

  it('a two-minute conquest battle on each moves the front: soldiers leave headquarters and points change hands', () => {
    for (const id of NEW) {
      seed(11);
      const w = world(id), m = match(w, { mode: 'conquest', teamSize: 10 });
      run(m, 120);
      expect(sane(m)).toBe('');
      const out = m.soldiers.filter((s) => s.state === 'alive' && Math.min(...MAPS[id].hq.map((h) => Math.hypot(s.pos.x - h.x, s.pos.z - h.z))) > 80).length;
      expect(out, id).toBeGreaterThan(5);
      expect(m.objectives.some((o) => o.owner !== -1), id).toBe(true);
      cleanup(w, m);
    }
  });
});
