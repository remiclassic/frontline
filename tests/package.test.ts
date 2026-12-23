import { describe, it, expect } from 'vitest';
import { buildPackage, readPackage, applyPackage, mapsNeeded, MAX_PACKAGE_CHARS, MAX_PACKAGE_MAPS } from '../src/core/Package';
import { blankMap } from '../src/world/MapStore';
import { blankScenario, type Scenario } from '../src/sim/Scenario';
import { EXAMPLE_SCENARIOS } from '../src/core/Operations';
import type { MapDef } from '../src/world/MapDef';

const ridge = blankMap('Ridge Line', 202);
const onRidge: Scenario = { ...blankScenario(), id: 'ridgefight', name: 'Ridge Fight', map: 'custom:Ridge Line' };

describe('content packages', () => {
  it('round-trips battlefields and scenarios, unchanged', () => {
    const text = buildPackage({ name: 'My Pack', author: 'Me', description: 'Two things.' }, [ridge], [onRidge, EXAMPLE_SCENARIOS[5]]);
    const p = readPackage(text, { maps: {}, scenarios: [] });
    expect(p.ok).toBe(true);
    expect(p.errors).toEqual([]);
    expect(p.meta).toEqual({ name: 'My Pack', author: 'Me', description: 'Two things.' });
    expect(p.maps.map((m) => m.saveAs)).toEqual(['Ridge Line']);
    expect(p.maps[0].def.objectives).toEqual(ridge.objectives);
    expect(p.scenarios.map((s) => s.sc.id)).toEqual(['ridgefight', EXAMPLE_SCENARIOS[5].id]);
    expect(p.scenarios.every((s) => s.mapOk && !s.copy)).toBe(true);
    expect(p.scenarios[1].sc).toEqual(EXAMPLE_SCENARIOS[5]);
  });

  it('renames battlefields whose name is taken and points scenarios at the new name; scenarios with a taken id come in as copies', () => {
    const text = buildPackage({ name: 'Clash' }, [ridge], [onRidge]);
    const p = readPackage(text, { maps: { 'Ridge Line': ridge }, scenarios: [onRidge] });
    expect(p.maps[0].saveAs).toBe('Ridge Line (2)');
    expect(p.maps[0].renamed).toBe(true);
    expect(p.scenarios[0].sc.map).toBe('custom:Ridge Line (2)');
    expect(p.scenarios[0].copy).toBe(true);
    const saved: MapDef[] = [], added: Scenario[] = [];
    const r = applyPackage(p, { map: (d) => (saved.push(d), true), scenarios: (a) => (added.push(...a), true) });
    expect(r).toEqual({ maps: 1, scenarios: 1, failed: false });
    expect(saved[0].name).toBe('Ridge Line (2)');
  });

  it('reads a single battlefield or scenario file too, and says what is missing', () => {
    const m = readPackage(JSON.stringify({ format: 'frontline-map', version: 1, ...ridge }), { maps: {}, scenarios: [] });
    expect(m.ok && m.maps.length === 1 && m.scenarios.length === 0).toBe(true);
    const s = readPackage(JSON.stringify(onRidge), { maps: {}, scenarios: [] });
    expect(s.ok).toBe(true);
    expect(s.scenarios[0].mapOk).toBe(false);
    expect(s.scenarios[0].notes.join(' ')).toMatch(/Ridge Line/);
    expect(mapsNeeded([onRidge, EXAMPLE_SCENARIOS[0]])).toEqual(['Ridge Line']);
  });

  it('refuses what is not a package and never runs anything in it', () => {
    for (const bad of ['', 'not json', '[]', '42', '{"format":"something-else"}', JSON.stringify({ format: 'frontline-package', maps: [], scenarios: [] })]) expect(readPackage(bad, { maps: {}, scenarios: [] }).ok, bad).toBe(false);
    expect(readPackage('x'.repeat(MAX_PACKAGE_CHARS + 1), { maps: {}, scenarios: [] }).errors[0]).toMatch(/too large/);
    // markup, functions as strings, prototype keys: all inert, nothing reaches the page or the object model
    let ran = false;
    (globalThis as Record<string, unknown>).__pkgRan = () => { ran = true; };
    const evil = {
      format: 'frontline-package', version: 1, name: '<img src=x onerror="__pkgRan()">Pack', author: '"><script>__pkgRan()</script>', description: 'javascript:__pkgRan()',
      __proto__: { polluted: true }, constructor: { prototype: { polluted: true } },
      maps: [{ ...ridge, name: '<b onmouseover=__pkgRan()>Hill</b>', __proto__: { polluted: true }, extra: 'function(){__pkgRan()}' }, 'not a map', null],
      scenarios: [{ ...onRidge, name: '<script>__pkgRan()</script>Fight', desc: '<iframe src=javascript:__pkgRan()>', toString: '__pkgRan()', goals: [{ team: 0, kind: 'capture', obj: 'A', text: '<svg onload=__pkgRan()>' }] }, { goals: 'nope' }],
    };
    const text = JSON.stringify(evil).replace('"name"', '"__proto__":{"polluted":true},"name"');
    const p = readPackage(text, { maps: {}, scenarios: [] });
    expect(p.ok).toBe(true);
    expect(ran).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const all = JSON.stringify(p);
    expect(all).not.toMatch(/[<>]/);
    expect(p.maps.length).toBe(1);
    expect((p.maps[0].def as unknown as Record<string, unknown>).extra).toBeUndefined();
    expect(p.warnings.join(' ')).toMatch(/not a battlefield/);
    expect(p.scenarios.length).toBeGreaterThanOrEqual(1);
    delete (globalThis as Record<string, unknown>).__pkgRan;
  });

  it('caps how much one package can bring in, and warns about newer versions', () => {
    const many = { format: 'frontline-package', version: 2, name: 'Big', maps: Array.from({ length: MAX_PACKAGE_MAPS + 5 }, (_, i) => blankMap('Field ' + i)), scenarios: [] };
    const p = readPackage(JSON.stringify(many), { maps: {}, scenarios: [] });
    expect(p.maps.length).toBe(MAX_PACKAGE_MAPS);
    expect(p.warnings.join(' ')).toMatch(/newer version/);
    expect(p.warnings.join(' ')).toMatch(/first 20 battlefields/);
  });
});
