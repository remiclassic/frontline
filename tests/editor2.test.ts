import { describe, test, expect } from 'vitest';
import { world } from './harness';
import { EditorDoc } from '../src/editor/EditorData';
import { blankMap, normalizeMap } from '../src/world/MapStore';
import { validateMap, placementIssue } from '../src/world/Validate';
import { MAPS, MAP_IDS } from '../src/world/maps';
import { heightFn, setActiveMap, sculptGrid, encodeSculpt, decodeSculpt, SCULPT_N } from '../src/world/Layout';

const doc = (name: string, seed = 77) => { const d = new EditorDoc(blankMap(name, seed)); setActiveMap(d.def); return d; };
/** hold the brush still for a number of frames, as the editor does while the mouse is down */
const hold = (d: EditorDoc, mode: 'raise' | 'lower' | 'flatten' | 'smooth', x: number, z: number, r: number, amount: number, frames: number, target = 0) => { for (let i = 0; i < frames; i++) d.brush(mode, x, z, r, amount, heightFn, target); };

describe('free-form terrain sculpting', () => {
  test('the sculpt layer survives encode and decode to within 2 cm', () => {
    const g = new Float32Array(SCULPT_N * SCULPT_N);
    for (let i = 0; i < g.length; i++) g[i] = Math.sin(i * 0.37) * 23.7;
    const back = decodeSculpt(encodeSculpt(g))!;
    for (let i = 0; i < g.length; i += 97) expect(Math.abs(back[i] - g[i])).toBeLessThan(0.011);
    expect(encodeSculpt(new Float32Array(SCULPT_N * SCULPT_N))).toBeUndefined();
    expect(decodeSculpt({ n: 50, d: 'AAAA' })).toBe(null);
    expect(decodeSculpt({ n: 97, d: 'not base64!!' })).toBe(null);
  });

  test('raise and lower strokes move the ground, and one undo reverts a whole stroke', () => {
    const d = doc('Stroke');
    const snap = JSON.stringify(d.def), before = heightFn(60, 150), far = heightFn(-150, -150);
    hold(d, 'raise', 60, 150, 40, 0.3, 30);
    expect(heightFn(60, 150)).toBeGreaterThan(before + 7); // live, before the stroke is stored
    expect(heightFn(-150, -150)).toBe(far);
    d.endStroke(snap, 'raise terrain');
    expect(d.def.terrain.sculpt!.d.length).toBe(25092);
    setActiveMap(d.def);
    expect(heightFn(60, 150)).toBeGreaterThan(before + 7);
    const snap2 = JSON.stringify(d.def);
    hold(d, 'lower', 60, 150, 40, 0.3, 60);
    d.endStroke(snap2, 'lower terrain');
    setActiveMap(d.def);
    expect(heightFn(60, 150)).toBeLessThan(before - 5);
    expect(d.undo()).toBe(true); setActiveMap(d.def);
    expect(d.status).toBe('Undid: lower terrain');
    expect(heightFn(60, 150)).toBeGreaterThan(before + 7);
    expect(d.undo()).toBe(true); setActiveMap(d.def);
    expect(heightFn(60, 150)).toBeCloseTo(before, 5);
    expect(d.def.terrain.sculpt).toBeUndefined();
    expect(d.redo()).toBe(true); setActiveMap(d.def);
    expect(heightFn(60, 150)).toBeGreaterThan(before + 7);
  });

  test('flatten levels a hillside to the starting height and smooth takes the edge off a spike', () => {
    const d = doc('Flat', 91);
    const range = (x: number, z: number, r: number) => { let lo = 1e9, hi = -1e9; for (let a = -r; a <= r; a += 6) for (let b = -r; b <= r; b += 6) { const h = heightFn(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; };
    hold(d, 'raise', 90, 140, 30, 0.5, 30);
    const rough = range(90, 140, 18), target = heightFn(90, 140);
    expect(rough).toBeGreaterThan(4);
    hold(d, 'flatten', 90, 140, 45, 0.5, 60, target);
    expect(range(90, 140, 18)).toBeLessThan(rough * 0.25);
    expect(Math.abs(heightFn(90, 140) - target)).toBeLessThan(0.6);
    // a sharp spike, then smoothing
    hold(d, 'raise', -100, 140, 10, 1, 14);
    const peak = heightFn(-100, 140) - heightFn(-100 + 12.5, 140);
    hold(d, 'smooth', -100, 140, 40, 1, 12);
    expect(heightFn(-100, 140) - heightFn(-100 + 12.5, 140)).toBeLessThan(peak * 0.6);
  });

  test('the map border and the edge of the grid are never moved', () => {
    const d = doc('Edge');
    hold(d, 'raise', 288, 288, 60, 1, 20);
    const g = sculptGrid()!;
    for (let i = 0; i < SCULPT_N; i++) { expect(g[i]).toBe(0); expect(g[(SCULPT_N - 1) * SCULPT_N + i]).toBe(0); expect(g[i * SCULPT_N]).toBe(0); expect(g[i * SCULPT_N + SCULPT_N - 1]).toBe(0); }
  });

  test('sculpted maps export and import intact; damaged sculpt data is dropped, not trusted', () => {
    const d = doc('Share');
    const snap = JSON.stringify(d.def);
    hold(d, 'raise', 0, 120, 50, 0.4, 25);
    d.endStroke(snap, 'raise terrain');
    const h = (setActiveMap(d.def), heightFn(0, 120));
    const back = normalizeMap(JSON.parse(d.exportText()))!;
    expect(back.terrain.sculpt).toEqual(d.def.terrain.sculpt);
    setActiveMap(back);
    expect(heightFn(0, 120)).toBeCloseTo(h, 5);
    const bad = JSON.parse(d.exportText());
    bad.terrain.sculpt.d = bad.terrain.sculpt.d.slice(0, 500) + '<script>';
    expect(normalizeMap(bad)!.terrain.sculpt).toBeUndefined();
  });

  test('battlefields made before sculpting existed load unchanged', () => {
    for (const id of MAP_IDS) {
      expect(MAPS[id].terrain.sculpt, id).toBeUndefined();
      const nd = normalizeMap(JSON.parse(JSON.stringify(MAPS[id])))!;
      expect(nd.terrain.sculpt).toBeUndefined();
    }
    // an old-format custom map: hills only
    const old = blankMap('Old', 5); old.terrain.hills = [{ x: 40, z: 40, h: 12, r: 50 }];
    const nd = normalizeMap(JSON.parse(JSON.stringify({ format: 'frontline-map', version: 1, ...old })))!;
    setActiveMap(old); const a = heightFn(40, 40);
    setActiveMap(nd);
    expect(heightFn(40, 40)).toBeCloseTo(a, 6);
    expect(sculptGrid()).toBe(null);
  });
});

describe('editor: strokes, multi-select, duplication, validation', () => {
  test('a paint or vegetation stroke is many marks and one undo step', () => {
    const d = doc('Paint');
    const snap = JSON.stringify(d.def);
    for (let x = -100; x <= 100; x += 20) expect(d.blob('paint', x, 50, 30, 'rock')).toBe(true);
    for (let x = -100; x <= 100; x += 25) d.blob('grove', x, -60, 30);
    d.commit(() => {}, snap, 'paint stroke');
    expect(d.def.paint!.length).toBe(11);
    expect(d.def.groves!.length).toBe(9);
    d.undo();
    expect(d.def.paint!.length).toBe(0);
    expect(d.def.groves!.length).toBe(0);
    // the cap is reported, not silently exceeded
    for (let i = 0; i < 300; i++) d.blob('paint', 0, 0, 10, 'dirt');
    expect(d.def.paint!.length).toBe(260);
    expect(d.status).toMatch(/at most 260/);
  });

  test('shift-select builds a group that is deleted and duplicated together', () => {
    const d = doc('Multi');
    d.place('house', 40, 40); d.place('tent', 60, 40); d.place('crates', 80, 40); d.place('v:rover', -200, 80);
    d.sel = { kind: 'prop', i: 0 }; d.multi = [];
    d.toggle({ kind: 'prop', i: 2 }); d.toggle({ kind: 'spawn', i: 0 });
    expect(d.all().length).toBe(3);
    d.toggle({ kind: 'prop', i: 2 });
    expect(d.all().length).toBe(2);
    d.toggle({ kind: 'prop', i: 2 });
    expect(d.duplicate(10, 10)).toBe(true);
    expect(d.def.props.length).toBe(5);
    expect(d.def.spawns!.length).toBe(2);
    expect(d.def.props[3]).toMatchObject({ k: 'house', x: 50, z: 50 });
    expect(d.all().length).toBe(3); // the copies are selected
    expect(d.removeMany()).toBe(true);
    expect(d.def.props.map((p) => p.k)).toEqual(['house', 'tent', 'crates']);
    expect(d.def.spawns!.length).toBe(1);
    d.undo();
    expect(d.def.props.length).toBe(5);
    d.undo();
    expect(d.def.props.length).toBe(3);
    // headquarters are never part of a group delete
    d.sel = { kind: 'hq', i: 0 }; d.multi = [{ kind: 'prop', i: 1 }, { kind: 'prop', i: 0 }];
    d.removeMany();
    expect(d.def.hq.length).toBe(2);
    expect(d.def.props.map((p) => p.k)).toEqual(['crates']);
  });

  test('placement check: water, slope, overlap and boats', () => {
    const def = blankMap('Fit', 12);
    def.terrain.ponds = [{ x: 0, z: 150, r: 40, depth: 4 }];
    def.props.push({ k: 'house', x: 100, z: 100, yaw: 0, w: 6.5, d: 5.5 });
    setActiveMap(def);
    expect(placementIssue(def, 'house', 0, 150, heightFn)).toMatch(/under water/);
    expect(placementIssue(def, 'v:boat', 0, 150, heightFn)).toBe('');
    expect(placementIssue(def, 'v:boat', 100, -100, heightFn)).toMatch(/open water/);
    expect(placementIssue(def, 'tent', 103, 101, heightFn)).toMatch(/Overlaps the house/);
    expect(placementIssue(def, 'tent', 130, 100, heightFn)).toBe('');
    expect(placementIssue(def, 'house', 100, 100, heightFn, { kind: 'prop', i: 0 })).toBe(''); // not with itself
    expect(placementIssue(def, 'wall', 100, 100, heightFn)).toBe(''); // lines and markers are free
  });

  test('validation pins vehicle spawns that are flooded or boxed in', () => {
    const def = blankMap('Spawns', 31);
    def.terrain.ponds = [{ x: 0, z: 160, r: 40, depth: 4 }];
    def.spawns = [{ team: 0, type: 'tank', x: 0, z: 160, yaw: 0 }, { team: 0, type: 'rover', x: -150, z: 120, yaw: 0 }, { team: 1, type: 'boat', x: 0, z: 160, yaw: 0 }, { team: 1, type: 'boat', x: 150, z: -120, yaw: 0 }];
    // wall the rover in with houses
    for (const [ox, oz] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) def.props.push({ k: 'house', x: -150 + ox, z: 120 + oz, yaw: 0, w: 7, d: 7 });
    const w = world('ed-spawns', def);
    const v = validateMap(def, w.terrain, w.nav);
    const msgs = v.marks!.map((m) => m.msg).join('\n');
    expect(msgs).toMatch(/Tank spawn for team 1 at \(0, 160\): That spot is under water/);
    expect(msgs).toMatch(/Rover spawn for team 1 at \(-150, 120\)/);
    expect(msgs).toMatch(/Boat spawn for team 2 at \(150, -120\): A boat needs open water/);
    expect(msgs).not.toMatch(/Boat spawn for team 2 at \(0, 160\)/);
    for (const m of v.marks!) expect(v.warnings).toContain(m.msg);
  });

  test('every built-in battlefield still validates cleanly', () => {
    for (const id of MAP_IDS) { const w = world(id); expect(validateMap(MAPS[id], w.terrain, w.nav).errors, id).toEqual([]); }
  });
});
