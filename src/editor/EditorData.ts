import type { MapDef, Prop, PaletteKey } from '../world/MapDef';
import { MAP_HALF, SCULPT_N, sculptGrid, encodeSculpt } from '../world/Layout';

export type BrushMode = 'raise' | 'lower' | 'flatten' | 'smooth';
const DUP = new Set<string>(['prop', 'spawn', 'hill', 'pond', 'grove', 'paint', 'field']);

export type Kind = 'hq' | 'obj' | 'prop' | 'hill' | 'pond' | 'grove' | 'paint' | 'spawn' | 'road' | 'field';
export interface Sel { kind: Kind; i: number; j?: number; }
export interface Item extends Sel { x: number; z: number; label: string; }

export const LINE = new Set(['wall', 'fence', 'sandbags']);
export const BOX = new Set(['house', 'ruin']);
export const clampXZ = (v: number) => Math.round(Math.max(-MAP_HALF + 12, Math.min(MAP_HALF - 12, v)) * 10) / 10;

/**
 * The editable document behind the battlefield editor: a map definition plus undo / redo.
 * It has no DOM or rendering in it, so every editing operation can be tested headlessly.
 */
export class EditorDoc {
  undoStack: string[] = [];
  redoStack: string[] = [];
  sel: Sel | null = null;
  /** further selected items, after the primary one */
  multi: Sel[] = [];
  /** what each undo / redo step would revert, newest last */
  undoLabels: string[] = [];
  redoLabels: string[] = [];
  status = '';
  /** called after every change */
  onChange: () => void = () => {};

  constructor(public def: MapDef) {}

  /** Apply a change with undo support. `snap` is the state to return to, if it was captured earlier (drags). */
  commit(fn: () => void, snap?: string, label = 'change') {
    this.undoStack.push(snap ?? JSON.stringify(this.def));
    this.undoLabels.push(label);
    if (this.undoStack.length > 120) { this.undoStack.shift(); this.undoLabels.shift(); }
    this.redoStack.length = 0; this.redoLabels.length = 0;
    fn();
    this.onChange();
  }
  undo() {
    const s = this.undoStack.pop(); if (!s) return false;
    const l = this.undoLabels.pop() ?? 'change';
    this.redoStack.push(JSON.stringify(this.def)); this.redoLabels.push(l);
    this.def = JSON.parse(s); this.sel = null; this.multi = []; this.status = 'Undid: ' + l; this.onChange(); return true;
  }
  redo() {
    const s = this.redoStack.pop(); if (!s) return false;
    const l = this.redoLabels.pop() ?? 'change';
    this.undoStack.push(JSON.stringify(this.def)); this.undoLabels.push(l);
    this.def = JSON.parse(s); this.sel = null; this.multi = []; this.status = 'Redid: ' + l; this.onChange(); return true;
  }
  replace(def: MapDef) { this.undoStack.push(JSON.stringify(this.def)); this.undoLabels.push('open battlefield'); this.redoStack.length = 0; this.redoLabels.length = 0; this.def = def; this.sel = null; this.multi = []; this.onChange(); }

  // ---- multi-selection
  same(a: Sel, b: Sel) { return a.kind === b.kind && a.i === b.i && (a.j ?? -1) === (b.j ?? -1); }
  /** Everything selected, primary first. */
  all(): Sel[] { return this.sel ? [this.sel, ...this.multi] : []; }
  isSel(s: Sel) { return this.all().some((q) => this.same(q, s)); }
  /** Shift-click: add to or take out of the selection. */
  toggle(s: Sel) {
    if (!this.sel) { this.sel = s; return; }
    if (this.same(this.sel, s)) { this.sel = this.multi.shift() ?? null; return; }
    const k = this.multi.findIndex((q) => this.same(q, s));
    if (k >= 0) this.multi.splice(k, 1); else this.multi.push(s);
  }
  pos(s: Sel): [number, number] | null {
    const o = this.get(s);
    if (!o) return null;
    if (s.kind === 'road') return [o[s.j ?? 0][0], o[s.j ?? 0][1]];
    if (s.kind === 'field') return [(o[0] + o[1]) / 2, (o[2] + o[3]) / 2];
    return [o.x, o.z];
  }
  /** Delete every selected item in one undo step. Headquarters are skipped. */
  removeMany() {
    const sels = this.all().filter((s) => s.kind !== 'hq' && this.get(s));
    if (!sels.length) return false;
    if (sels.length === 1) return this.remove(sels[0]);
    // highest index first so earlier removals do not shift later ones
    sels.sort((a, b) => (a.kind === b.kind ? (b.i - a.i) || ((b.j ?? 0) - (a.j ?? 0)) : a.kind < b.kind ? -1 : 1));
    this.commit(() => {
      for (const s of sels) {
        if (s.kind === 'road') { const r = this.def.roads[s.i]; if (!r) continue; r.splice(s.j ?? 0, 1); }
        else this.list(s.kind).splice(s.i, 1);
      }
      this.def.roads = this.def.roads.filter((r) => r.length >= 2);
      this.def.objectives.forEach((o, i) => (o.id = 'ABCDEFG'[i]));
      this.def.koth = Math.min(this.def.koth, Math.max(0, this.def.objectives.length - 1));
      this.sel = null; this.multi = [];
    }, undefined, `delete ${sels.length} items`);
    return true;
  }
  /** Copy the selected assets, offset a little, and select the copies. */
  duplicate(dx = 8, dz = 8) {
    const src = this.all().filter((s) => DUP.has(s.kind) && this.get(s));
    if (!src.length) { this.status = 'Select assets, spawns or terrain marks to duplicate.'; return false; }
    if (this.def.props.length + src.filter((s) => s.kind === 'prop').length > 400) { this.status = 'A map supports at most 400 placed assets.'; return false; }
    if ((this.def.spawns?.length ?? 0) + src.filter((s) => s.kind === 'spawn').length > 24) { this.status = 'A map supports at most 24 placed vehicle spawns.'; return false; }
    this.commit(() => {
      const made: Sel[] = [];
      for (const s of src) {
        const list = this.list(s.kind), c = JSON.parse(JSON.stringify(list[s.i]));
        list.push(c);
        const ns: Sel = { kind: s.kind, i: list.length - 1 }, p = this.pos(ns)!;
        this.moveTo(ns, p[0] + dx, p[1] + dz);
        made.push(ns);
      }
      this.sel = made[0]; this.multi = made.slice(1);
    }, undefined, src.length === 1 ? 'duplicate' : `duplicate ${src.length} items`);
    return true;
  }

  // ---- free-form terrain brush
  /**
   * One dab of the terrain brush into the live sculpt grid. `total` is the current finished terrain height.
   * Returns the world rectangle that changed. Nothing is recorded for undo until endStroke().
   */
  brush(mode: BrushMode, x: number, z: number, r: number, amount: number, total: (x: number, z: number) => number, target = 0): [number, number, number, number] {
    const g = sculptGrid(true)!, n = SCULPT_N, c = (MAP_HALF * 2) / (n - 1);
    const i0 = Math.max(1, Math.floor((x - r + MAP_HALF) / c)), i1 = Math.min(n - 2, Math.ceil((x + r + MAP_HALF) / c));
    const j0 = Math.max(1, Math.floor((z - r + MAP_HALF) / c)), j1 = Math.min(n - 2, Math.ceil((z + r + MAP_HALF) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const wx = -MAP_HALF + i * c, wz = -MAP_HALF + j * c, d = Math.hypot(wx - x, wz - z);
      if (d >= r) continue;
      const q = 1 - (d / r) * (d / r), f = q * q * amount, k = j * n + i;
      let v = g[k];
      if (mode === 'raise') v += f;
      else if (mode === 'lower') v -= f;
      else if (mode === 'flatten') v += (target - total(wx, wz)) * Math.min(1, f);
      else v += ((total(wx - c, wz) + total(wx + c, wz) + total(wx, wz - c) + total(wx, wz + c)) / 4 - total(wx, wz)) * Math.min(1, f);
      g[k] = Math.max(-60, Math.min(80, v));
    }
    return [x - r - c, z - r - c, x + r + c, z + r + c];
  }
  /** Finish a brush stroke: store the grid in the map definition as one undo step. `snap` is the definition from before the stroke. */
  endStroke(snap: string, label: string) {
    this.commit(() => { const e = encodeSculpt(sculptGrid()); if (e) this.def.terrain.sculpt = e; else delete this.def.terrain.sculpt; }, snap, label);
  }
  /** One blob of a paint or vegetation stroke, without an undo entry of its own (the stroke commits once at the end). */
  blob(kind: 'paint' | 'grove', x: number, z: number, r: number, key: PaletteKey = 'dirt', clear = false) {
    const list: any[] = kind === 'paint' ? (this.def.paint ??= []) : (this.def.groves ??= []);
    if (list.length >= 260) { this.status = kind === 'paint' ? 'A map holds at most 260 paint marks: select and delete some to keep painting.' : 'A map holds at most 260 vegetation marks.'; return false; }
    x = clampXZ(x); z = clampXZ(z);
    list.push(kind === 'paint' ? { x, z, r, key } : clear ? { x, z, r, clear: true } : { x, z, r });
    return true;
  }

  items(): Item[] {
    const d = this.def, out: Item[] = [];
    d.hq.forEach((h, i) => out.push({ kind: 'hq', i, x: h.x, z: h.z, label: `Headquarters ${i + 1} (${i ? 'east' : 'west'})` }));
    d.objectives.forEach((o, i) => out.push({ kind: 'obj', i, x: o.x, z: o.z, label: `${o.id} · ${o.name}` }));
    (d.spawns ?? []).forEach((s, i) => out.push({ kind: 'spawn', i, x: s.x, z: s.z, label: `${s.type} spawn (team ${s.team + 1})` }));
    d.props.forEach((p, i) => out.push({ kind: 'prop', i, x: p.x, z: p.z, label: p.k }));
    d.roads.forEach((r, i) => r.forEach((p, j) => out.push({ kind: 'road', i, j, x: p[0], z: p[1], label: `Road ${i + 1} · point ${j + 1}` })));
    d.fields.forEach((f, i) => out.push({ kind: 'field', i, x: (f[0] + f[1]) / 2, z: (f[2] + f[3]) / 2, label: 'Crop field' }));
    (d.terrain.hills ?? []).forEach((h, i) => out.push({ kind: 'hill', i, x: h.x, z: h.z, label: h.h >= 0 ? `Raise ${h.h.toFixed(0)} m` : `Lower ${(-h.h).toFixed(0)} m` }));
    (d.terrain.ponds ?? []).forEach((p, i) => out.push({ kind: 'pond', i, x: p.x, z: p.z, label: 'Pond' }));
    (d.groves ?? []).forEach((p, i) => out.push({ kind: 'grove', i, x: p.x, z: p.z, label: p.clear ? 'Clearing' : 'Grove' }));
    (d.paint ?? []).forEach((p, i) => out.push({ kind: 'paint', i, x: p.x, z: p.z, label: 'Paint · ' + p.key }));
    return out;
  }
  list(kind: Kind): any[] {
    const d = this.def;
    return kind === 'hq' ? d.hq : kind === 'obj' ? d.objectives : kind === 'prop' ? d.props : kind === 'hill' ? (d.terrain.hills ??= []) : kind === 'pond' ? (d.terrain.ponds ??= [])
      : kind === 'grove' ? (d.groves ??= []) : kind === 'paint' ? (d.paint ??= []) : kind === 'spawn' ? (d.spawns ??= []) : kind === 'road' ? d.roads : d.fields;
  }
  get(s: Sel) { return this.list(s.kind)[s.i]; }

  /** Move without recording undo (used while dragging; the drag commits once at the end). */
  moveTo(s: Sel, x: number, z: number) {
    x = Math.round(clampXZ(x) * 10) / 10; z = Math.round(clampXZ(z) * 10) / 10;
    const o = this.get(s);
    if (!o) return;
    if (s.kind === 'road') { o[s.j!][0] = x; o[s.j!][1] = z; }
    else if (s.kind === 'field') { const w = (o[1] - o[0]) / 2, dd = (o[3] - o[2]) / 2; o[0] = x - w; o[1] = x + w; o[2] = z - dd; o[3] = z + dd; }
    else {
      if (s.kind === 'prop' && o.x2 !== undefined) { o.x2 += x - o.x; o.z2 += z - o.z; }
      o.x = x; o.z = z;
    }
  }
  remove(s: Sel) {
    if (s.kind === 'hq') { this.status = 'Headquarters cannot be removed — drag them instead.'; return false; }
    if (!this.get(s)) return false;
    this.commit(() => {
      if (s.kind === 'road') { const r = this.def.roads[s.i]; r.splice(s.j ?? 0, 1); if (r.length < 2) this.def.roads.splice(s.i, 1); }
      else this.list(s.kind).splice(s.i, 1);
      if (s.kind === 'obj') { this.def.objectives.forEach((o, i) => (o.id = 'ABCDEFG'[i])); this.def.koth = Math.min(this.def.koth, Math.max(0, this.def.objectives.length - 1)); }
      this.sel = null;
    }, undefined, 'delete ' + s.kind);
    return true;
  }
  sculpt(x: number, z: number, sign: 1 | -1, r: number, h: number) {
    x = clampXZ(x); z = clampXZ(z);
    const hs = (this.def.terrain.hills ??= []);
    const near = hs.findIndex((k) => Math.sign(k.h) === sign && Math.hypot(k.x - x, k.z - z) < r * 0.35 && Math.abs(k.r - r) < 1);
    this.commit(() => { if (near >= 0) hs[near].h = Math.max(-30, Math.min(60, hs[near].h + sign * h)); else hs.push({ x, z, h: sign * h, r }); });
  }
  addPond(x: number, z: number, r: number) { this.commit(() => { (this.def.terrain.ponds ??= []).push({ x: clampXZ(x), z: clampXZ(z), r: Math.max(10, r), depth: 3 }); }); }
  addPaint(x: number, z: number, r: number, key: PaletteKey) { this.commit(() => { (this.def.paint ??= []).push({ x: clampXZ(x), z: clampXZ(z), r, key }); }); }
  addGrove(x: number, z: number, r: number, clear: boolean) { this.commit(() => { (this.def.groves ??= []).push(clear ? { x: clampXZ(x), z: clampXZ(z), r, clear: true } : { x: clampXZ(x), z: clampXZ(z), r }); }); }
  addRoad(points: number[][]) { if (points.length < 2) return false; this.commit(() => { this.def.roads.push(points.map((p) => [clampXZ(p[0]), clampXZ(p[1])])); }); return true; }
  /** Place a library asset: 'obj', 'field', 'v:<vehicle>' or a prop kind. */
  place(asset: string, x: number, z: number): boolean {
    x = clampXZ(x); z = clampXZ(z);
    const d = this.def;
    if (asset === 'obj') {
      if (d.objectives.length >= 7) { this.status = 'A map supports at most seven capture points.'; return false; }
      this.commit(() => { const id = 'ABCDEFG'[d.objectives.length]; d.objectives.push({ id, name: 'Objective ' + id, x, z, r: 22, site: 'outpost' }); this.sel = { kind: 'obj', i: d.objectives.length - 1 }; });
    } else if (asset.startsWith('v:')) {
      if ((d.spawns?.length ?? 0) >= 24) { this.status = 'A map supports at most 24 placed vehicle spawns.'; return false; }
      this.commit(() => { (d.spawns ??= []).push({ team: x < 0 ? 0 : 1, type: asset.slice(2) as never, x, z, yaw: x < 0 ? -Math.PI / 2 : Math.PI / 2 }); this.sel = { kind: 'spawn', i: d.spawns!.length - 1 }; });
    } else if (asset === 'field') this.commit(() => { d.fields.push([x - 22, x + 22, z - 18, z + 18, d.fields.length % 2]); this.sel = { kind: 'field', i: d.fields.length - 1 }; });
    else {
      if (d.props.length >= 400) { this.status = 'A map supports at most 400 placed assets.'; return false; }
      this.commit(() => {
        const p: Prop = { k: asset as Prop['k'], x, z, yaw: 0 };
        if (LINE.has(asset)) { delete p.yaw; p.x2 = clampXZ(x + 14); p.z2 = z; }
        if (BOX.has(asset)) { p.w = 6.5; p.d = 5.5; }
        d.props.push(p);
        this.sel = { kind: 'prop', i: d.props.length - 1 };
      });
    }
    return true;
  }
  rotate(s: Sel, da: number) {
    const o = this.get(s);
    if (!o || (s.kind !== 'prop' && s.kind !== 'spawn')) return false;
    this.commit(() => {
      if (o.x2 !== undefined) { const dx = o.x2 - o.x, dz = o.z2 - o.z, c = Math.cos(da), sn = Math.sin(da); o.x2 = clampXZ(o.x + dx * c - dz * sn); o.z2 = clampXZ(o.z + dx * sn + dz * c); }
      else o.yaw = (((o.yaw ?? 0) + da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    });
    return true;
  }
  scale(s: Sel, k: number) {
    const o = this.get(s);
    if (!o || s.kind === 'hq' || s.kind === 'spawn' || s.kind === 'road') return false;
    this.commit(() => {
      if (s.kind === 'prop') {
        if (o.x2 !== undefined) { o.x2 = clampXZ(o.x + (o.x2 - o.x) * k); o.z2 = clampXZ(o.z + (o.z2 - o.z) * k); }
        else if (o.w !== undefined) { o.w = Math.max(3, Math.min(20, o.w * k)); o.d = Math.max(3, Math.min(20, o.d * k)); }
        else o.s = Math.max(0.3, Math.min(6, (o.s ?? 1) * k));
      } else if (s.kind === 'field') { const cx = (o[0] + o[1]) / 2, cz = (o[2] + o[3]) / 2, w = ((o[1] - o[0]) / 2) * k, dd = ((o[3] - o[2]) / 2) * k; o[0] = cx - w; o[1] = cx + w; o[2] = cz - dd; o[3] = cz + dd; }
      else o.r = Math.max(s.kind === 'obj' ? 12 : 5, Math.min(s.kind === 'obj' ? 40 : 200, o.r * k));
    });
    return true;
  }
  exportText() { return JSON.stringify({ format: 'frontline-map', version: 1, ...this.def }, null, 1); }
}
