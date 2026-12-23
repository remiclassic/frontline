import { describe, test, expect } from 'vitest';
import { world, match, seed } from './harness';
import { EditorDoc } from '../src/editor/EditorData';
import { blankMap, normalizeMap } from '../src/world/MapStore';
import { validateMap } from '../src/world/Validate';
import { MAPS, MAP_IDS } from '../src/world/maps';
import { heightFn, setActiveMap } from '../src/world/Layout';

describe('editor document', () => {
  test('a blank battlefield is valid and playable as it stands', () => {
    const def = blankMap('Blank Test', 321);
    const w = world('ed-blank', def);
    const r = validateMap(def, w.terrain, w.nav);
    expect(r.errors).toEqual([]);
    seed(5);
    const m = match(w, { teamSize: 6 });
    for (let i = 0; i < 20 * 60; i++) m.update(0.05);
    expect(m.soldiers.filter((s) => s.spawnCount > 0).length).toBeGreaterThan(8);
    expect(m.objectives.some((o) => o.owner >= 0)).toBe(true);
  });

  test('placing, moving, rotating, scaling and deleting all work and can be undone', () => {
    const d = new EditorDoc(blankMap());
    const start = JSON.stringify(d.def);
    expect(d.place('house', 50, 60)).toBe(true);
    expect(d.def.props.length).toBe(1);
    expect(d.sel).toEqual({ kind: 'prop', i: 0 });
    d.rotate(d.sel!, Math.PI / 2);
    expect(d.def.props[0].yaw).toBeCloseTo(Math.PI / 2);
    const w0 = d.def.props[0].w!;
    d.scale({ kind: 'prop', i: 0 }, 1.5);
    expect(d.def.props[0].w).toBeCloseTo(w0 * 1.5);
    d.moveTo({ kind: 'prop', i: 0 }, 9999, -9999);
    expect(Math.abs(d.def.props[0].x)).toBeLessThan(300);
    expect(Math.abs(d.def.props[0].z)).toBeLessThan(300);
    d.place('wall', 0, 0);
    expect(d.def.props[1].x2).toBeDefined();
    d.rotate({ kind: 'prop', i: 1 }, Math.PI / 2);
    expect(d.def.props[1].x2).toBeCloseTo(0, 3);
    expect(d.def.props[1].z2).toBeCloseTo(14, 3);
    d.remove({ kind: 'prop', i: 0 });
    expect(d.def.props.length).toBe(1);
    while (d.undo()) { /* all the way back */ }
    expect(JSON.stringify(d.def)).toBe(start);
    while (d.redo()) { /* and forward again */ }
    expect(d.def.props.length).toBe(1);
    expect(d.def.props[0].k).toBe('wall');
  });

  test('capture points are lettered in order, capped at seven, and re-lettered on delete', () => {
    const d = new EditorDoc(blankMap());
    for (let i = 0; i < 6; i++) d.place('obj', -100 + i * 40, 120);
    expect(d.def.objectives.length).toBe(7);
    expect(d.place('obj', 0, 0)).toBe(false);
    d.def.koth = 6;
    d.remove({ kind: 'obj', i: 1 });
    expect(d.def.objectives.map((o) => o.id).join('')).toBe('ABCDEF');
    expect(d.def.koth).toBe(5);
    expect(d.remove({ kind: 'hq', i: 0 })).toBe(false);
    expect(d.def.hq.length).toBe(2);
  });

  test('sculpting raises and lowers the generated terrain', () => {
    const d = new EditorDoc(blankMap('Sculpt', 77));
    setActiveMap(d.def);
    const before = heightFn(60, 150);
    d.sculpt(60, 150, 1, 40, 8);
    d.sculpt(60, 150, 1, 40, 8);
    expect(d.def.terrain.hills!.length).toBe(1);
    setActiveMap(d.def);
    expect(heightFn(60, 150)).toBeGreaterThan(before + 10);
    d.sculpt(-60, 150, -1, 40, 6);
    setActiveMap(d.def);
    expect(d.def.terrain.hills!.length).toBe(2);
  });

  test('roads, ponds, paint, groves, fields and vehicle spawns are stored in the map definition', () => {
    const d = new EditorDoc(blankMap());
    expect(d.addRoad([[0, 0]])).toBe(false);
    expect(d.addRoad([[0, 100], [50, 120], [90, 160]])).toBe(true);
    d.addPond(-40, 180, 20); d.addPaint(10, 10, 30, 'sand'); d.addGrove(100, 100, 40, false); d.addGrove(-100, 100, 40, true);
    d.place('field', 0, 200); d.place('v:tank', -150, 100); d.place('v:atv', 150, 100);
    expect(d.def.roads.length).toBe(2);
    expect(d.def.spawns!.map((s) => s.team)).toEqual([0, 1]);
    const kinds = new Set(d.items().map((i) => i.kind));
    for (const k of ['hq', 'obj', 'road', 'pond', 'paint', 'grove', 'field', 'spawn']) expect(kinds.has(k as never), k).toBe(true);
    d.remove({ kind: 'road', i: 1, j: 0 }); d.remove({ kind: 'road', i: 1, j: 0 });
    expect(d.def.roads.length).toBe(1);
  });

  test('edits change the built world: groves add trees, clearings remove them, placed spawns add vehicles', () => {
    const base = blankMap('Veg', 55);
    base.vegetation.forest = 0.9; base.vegetation.lone = 0;
    const bare = world('ed-veg0', JSON.parse(JSON.stringify(base)));
    const n0 = bare.col.all.length, v0 = bare.builder.vehicleSpawns.length;
    const d = new EditorDoc(base);
    d.addGrove(0, 150, 60, false);
    d.place('v:tank', -120, -120);
    const grown = world('ed-veg1', d.def);
    expect(grown.col.all.length).toBeGreaterThan(n0 + 20);
    expect(grown.builder.vehicleSpawns.length).toBe(v0 + 1);
    seed(2);
    const m = match(grown, { teamSize: 4 });
    expect(m.vehicles.some((v) => v.type === 'tank' && Math.hypot(v.pos.x + 120, v.pos.z + 120) < 2)).toBe(true);
  });
});

describe('import and export', () => {
  test('a battlefield survives export and import unchanged', () => {
    const d = new EditorDoc(blankMap('Round Trip', 9));
    d.place('house', 40, 40); d.place('obj', 0, 150); d.sculpt(100, -100, 1, 50, 9); d.addPaint(0, 0, 30, 'rock');
    const back = normalizeMap(JSON.parse(d.exportText()))!;
    expect(back).toEqual(d.def);
  });
  test.each(MAP_IDS)('built-in battlefield %s can be opened as a template and still validates', (id) => {
    const def = normalizeMap(JSON.parse(JSON.stringify(MAPS[id])))!;
    expect(def).toBeTruthy();
    expect(def.objectives.length).toBe(MAPS[id].objectives.length);
    expect(def.props.length).toBe(MAPS[id].props.length);
    const w = world('tmpl-' + id, def);
    expect(validateMap(def, w.terrain, w.nav).errors).toEqual([]);
  });
  test('junk is rejected and hostile values are made safe', () => {
    expect(normalizeMap(null)).toBeNull();
    expect(normalizeMap('hello')).toBeNull();
    expect(normalizeMap({ name: 'x' })).toBeNull();
    const evil = { ...blankMap(), name: '<img src=x onerror=alert(1)>', hq: [{ x: 1e9, z: 'a' }, { x: NaN, z: -1e9 }], props: [{ k: 'nuke', x: 0, z: 0 }, { k: 'house', x: 5e5, z: 0, w: 9999 }], vehicles: ['rover', 'ufo'], modes: ['nope'],
      objectives: Array.from({ length: 30 }, (_, i) => ({ id: 'Z', name: '<b>' + i, x: i, z: 0, r: 1e6, site: 'castle' })), spawns: [{ team: 7, type: 'tank', x: 0, z: 0, yaw: 0 }, { team: 0, type: 'plane', x: 0, z: 0 }] };
    const def = normalizeMap(JSON.parse(JSON.stringify(evil)))!;
    expect(def.name).not.toMatch(/[<>]/);
    expect(def.objectives.length).toBe(7);
    expect(def.objectives.every((o) => !/[<>]/.test(o.name) && o.r <= 40 && o.site === 'outpost')).toBe(true);
    expect(def.objectives.map((o) => o.id).join('')).toBe('ABCDEFG');
    expect(def.hq.every((h) => Math.abs(h.x) <= 290 && Math.abs(h.z) <= 290)).toBe(true);
    expect(def.props.length).toBe(1);
    expect(def.props[0].w).toBeLessThanOrEqual(20);
    expect(def.vehicles).toEqual(['rover']);
    expect(def.modes).toEqual(['conquest']);
    expect(def.spawns).toEqual([{ team: 0, type: 'tank', x: 0, z: 0, yaw: 0 }]);
  });
  test('validation reports a broken layout instead of letting it be played', () => {
    const def = blankMap();
    def.hq[1].x = -200;
    def.objectives[0].x = def.hq[0].x + 10; def.objectives[0].z = def.hq[0].z;
    const w = world('ed-bad', def);
    const r = validateMap(def, w.terrain, w.nav);
    expect(r.errors.length).toBeGreaterThanOrEqual(2);
  });
});
