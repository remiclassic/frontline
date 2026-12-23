import { AMBIENCES } from '../audio/Audio';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { MapDef, PaletteKey } from '../world/MapDef';
import { MAP_HALF, heightFn, MAP_SIZES, mapSize } from '../world/Layout';
import { validateMap, placementIssue, FOOT, type Validation } from '../world/Validate';
import { mapPreview, clearPreview } from '../ui/MapPreview';
import { blankMap, normalizeMap, loadCustomMaps, saveCustomMap, deleteCustomMap, resizeMap } from '../world/MapStore';
import { MAP_IDS, MAPS } from '../world/maps';
import { MODES, MODE_IDS, TEAMS, type GameMode } from '../config';
import { standardLayers, layersFor, layerPreview, cleanLayer, type MapLayer } from '../world/Layers';
import { BATTLEGROUP_IDS, bgLabel } from '../sim/Battlegroups';
import { EditorDoc, LINE, BOX, clampXZ, type Kind, type Sel, type Item, type BrushMode } from './EditorData';

const SCULPT_TOOLS = new Set(['raise', 'lower', 'flatten', 'smooth']);
const STROKE_TOOLS = new Set(['raise', 'lower', 'flatten', 'smooth', 'paint', 'trees', 'clear']);

type Field = { label: string; get: () => number | string | boolean; set: (v: any) => void; type?: 'num' | 'text' | 'color' | 'select' | 'check'; opts?: string[]; step?: number; min?: number; max?: number; local?: boolean };

const TOOLS: [string, string, string][] = [
  ['select', 'Select', 'Click to select, Shift-click to add, drag to move. R rotates, [ ] scales, Ctrl+D duplicates, Delete removes.'],
  ['place', 'Place', 'Click the ground to place the asset chosen in the library. The outline turns red where it will not fit.'],
  ['raise', 'Raise', 'Hold and drag to raise the ground. [ and ] change the brush size; strength is in Map settings. Capture sites and headquarters stay level.'],
  ['lower', 'Lower', 'Hold and drag to lower the ground.'],
  ['flatten', 'Flatten', 'Hold and drag: levels the ground to the height where the stroke started.'],
  ['smooth', 'Smooth', 'Hold and drag to soften steep or jagged ground.'],
  ['pond', 'Water', 'Click to dig a pond. Rivers and the sea are in Map settings.'],
  ['paint', 'Paint', 'Hold and drag to paint the ground with the chosen surface.'],
  ['trees', 'Trees', 'Hold and drag to plant trees.'],
  ['clear', 'Clear', 'Hold and drag to keep an area free of trees.'],
  ['road', 'Road', 'Click to add points, double-click or Enter to finish, Esc to cancel.'],
];
const touchTips: Record<string,string> = {
  select:'Tap to select · Drag to move · Open Details to edit',
  place:'Choose an object in Objects, then tap clear ground.',
  raise:'Drag to raise terrain · Adjust the brush in Details',
  pond:'Tap to dig a pond.',
  road:'Tap the ground to mark the start of a road.',
};
const LIB: [string, string, string][] = [
  ['obj', 'Capture point', 'Gameplay'], ['v:rover', 'Rover spawn', 'Gameplay'], ['v:apc', 'APC spawn', 'Gameplay'], ['v:truck', 'Supply truck spawn', 'Gameplay'], ['v:tank', 'Tank spawn', 'Gameplay'], ['v:atv', 'ATV spawn', 'Gameplay'], ['v:medic', 'Medical transport spawn', 'Gameplay'], ['v:heli', 'Helicopter spawn', 'Gameplay'],
  ['bastion','Bastion','Castle'], ['gatehouse','Gatehouse','Castle'], ['rampart','Rampart','Castle'], ['drawbridge','Bridge deck','Castle'],
  ['aidpost','Medical post','Castle'], ['depotcrate','Supply chest','Castle'],
  ['house', 'House', 'Buildings'], ['ruin', 'Ruined house', 'Buildings'], ['tower', 'Watchtower', 'Buildings'], ['checkpoint', 'Checkpoint', 'Buildings'], ['tent', 'Tent', 'Buildings'], ['container', 'Container', 'Buildings'],
  ['chalet', 'Chalet', 'Buildings'], ['chapel', 'Chapel', 'Buildings'], ['hut', 'Stilt hut', 'Buildings'], ['bunker', 'Concrete bunker', 'Buildings'],
  ['cooling', 'Cooling tower', 'Landmarks'], ['pylon', 'Power pylon', 'Landmarks'], ['tank', 'Storage tank', 'Landmarks'], ['crane', 'Harbour crane', 'Landmarks'], ['lighthouse', 'Lighthouse', 'Landmarks'], ['statue', 'Statue', 'Landmarks'], ['fountain', 'Fountain', 'Landmarks'], ['arch', 'Monumental arch', 'Landmarks'], ['boat', 'Moored boat', 'Landmarks'],
  ['wall', 'Stone wall', 'Cover'], ['fence', 'Fence', 'Cover'], ['sandbags', 'Sandbags', 'Cover'], ['barrier', 'Barrier', 'Cover'], ['crates', 'Crates', 'Cover'], ['barrels', 'Barrels', 'Cover'], ['wreck', 'Wreck', 'Cover'], ['rocks', 'Rocks', 'Cover'],
  ['field', 'Crop field', 'Ground'],
];
const SURF: PaletteKey[] = ['dirt', 'sand', 'rock', 'grassB', 'dry', 'forest', 'peak', 'depot'];
const PAL_KEYS: [PaletteKey, string, number][] = [['grassA', 'Grass', 0x6c8f3c], ['grassB', 'Lush grass', 0x5c8236], ['dry', 'Dry grass', 0x9a9a52], ['forest', 'Forest floor', 0x4a6a30], ['dirt', 'Dirt / roads', 0x8a7350], ['rock', 'Rock', 0x8b8474], ['sand', 'Sand', 0xb8a878], ['peak', 'Peaks', 0xf0f2f2]];
const DRAFT = 'frontline.editor.draft';
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const hex = (n: number) => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const clean = (v: unknown, max: number) => String(v).replace(/[<>&"'`]/g, '').slice(0, max).trim();
const CSS = `#editor{position:fixed;inset:0;z-index:40;display:none;font:500 12px/1.35 var(--font);color:var(--text)}#editor.show{display:block}
#edCv{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
.ed-p{position:absolute;background:var(--surface-solid);border:1px solid var(--line)}
#edTop{left:0;right:0;top:0;height:44px;display:flex;align-items:center;gap:4px;padding:0 8px;overflow:hidden}
#edLeft{left:0;top:44px;bottom:26px;width:232px;overflow-y:auto;padding:8px}#edRight{right:0;top:44px;bottom:26px;width:272px;overflow-y:auto;padding:8px}
#edBar{left:0;right:0;bottom:0;height:26px;display:flex;align-items:center;gap:14px;padding:0 10px;color:var(--dim);white-space:nowrap;overflow:hidden}
#editor button{font:600 11px var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--text);background:rgba(255,255,255,.05);border:1px solid var(--line);padding:6px 8px;cursor:pointer;white-space:nowrap}
#editor button:hover{border-color:var(--line2)}#editor button.on{background:var(--amber);color:var(--ink);border-color:var(--amber)}#editor button:disabled{opacity:.35;cursor:default}
#editor h4{margin:10px 0 5px;font-size:10.5px;letter-spacing:.16em;color:var(--dim);text-transform:uppercase;font-weight:600}#editor h4:first-child{margin-top:0}
.ed-sep{width:1px;height:22px;background:var(--line);margin:0 4px;flex:none}.ed-grow{flex:1}
.ed-list button{display:block;width:100%;text-align:left;margin-bottom:2px;text-transform:none!important;letter-spacing:0!important;font-weight:500!important;padding:4px 7px!important}
.ed-row{display:flex;align-items:center;gap:6px;margin-bottom:4px}.ed-row label{flex:1;color:var(--dim)}.ed-row input,.ed-row select,#edTop select{width:118px;background:var(--field);border:1px solid var(--line);color:var(--text);font:inherit;padding:3px 5px}
.ed-row input[type=color]{padding:0;height:22px}.ed-row input[type=checkbox]{width:auto}.ed-row input[type=text]{width:150px}
.ed-go{cursor:pointer;text-decoration:underline dotted}.ed-go:hover{color:#fff}.ed-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin-bottom:6px}.ed-thumb{display:flex!important;flex-direction:column;gap:4px;padding:5px!important;text-transform:none!important;letter-spacing:0!important;align-items:stretch;white-space:normal!important}.ed-thumb img{width:100%;aspect-ratio:1;display:block;border:1px solid var(--line)}.ed-thumb span{display:flex;gap:4px;justify-content:space-between;align-items:center}
.ed-err{color:var(--enemy);margin-bottom:3px}.ed-warn{color:var(--amber);margin-bottom:3px}.ed-ok{color:var(--squad)}
#edModal{left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,90vw);max-height:84vh;overflow:auto;padding:16px;display:none}#edModal.show{display:block}
#edModal .ed-f{display:block;margin:4px 0;font-size:12px}#edModal .ed-f input:not([type=checkbox]),#edModal .ed-f select{margin-left:6px;background:var(--field);color:var(--text);border:1px solid var(--line);padding:2px 4px}#edModal textarea{width:100%;height:300px;background:var(--field);color:var(--text);border:1px solid var(--line);font:11px/1.4 Consolas,monospace;padding:8px}`;

/**
 * In-game battlefield editor. It edits a map definition — the same format the built-in battlefields use —
 * and rebuilds the live 3D world, navigation and validation after every change.
 */
export class Editor {
  doc = new EditorDoc(blankMap());
  open = false;
  tool = 'select';
  asset = 'house';
  surface: PaletteKey = 'dirt';
  brush = { r: 40, h: 6 };
  private get scene() { return this.g.gr.scene; }
  playMode = 'conquest';
  validation: Validation = { errors: [], warnings: [] };
  cam = { x: 0, z: 0, dist: 300, yaw: 0, pitch: 1.0 };
  buildMs = 0;
  private el: HTMLElement;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dirtyT = -1;
  private draft: number[][] | null = null;
  private mouse = { x: 0, z: 0, ok: false, sx: 0, sy: 0 };
  private touchCamera = '';
  private drag: { mode: 'move' | 'pan' | 'orbit'; sx: number; sy: number; moved: boolean; snap: string; ox: number; oz: number; group: { s: Sel; x: number; z: number }[] } | null = null;
  /** a brush stroke in progress: terrain, paint or vegetation */
  private stroke: { tool: string; snap: string; lx: number; lz: number; target: number; rect: [number, number, number, number] | null; t: number; n: number } | null = null;
  /** snap positions to a 5 m grid */
  snap = false;
  /** show where soldiers and vehicles cannot go */
  showNav = false;
  private sn(v: number) { return this.snap ? Math.round(v / 5) * 5 : v; }
  private keys = new Set<string>();
  private v = new THREE.Vector3();
  private modal: string | null = null;
  private cur: Field[] = [];
  private loaded = false;

  get def() { return this.doc.def; }
  get sel() { return this.doc.sel; }
  set sel(s: Sel | null) { this.doc.sel = s; }

  constructor(private g: Game) {
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    this.el = document.createElement('div');
    this.el.id = 'editor';
    this.el.innerHTML = `<canvas id="edCv"></canvas><div id="edTop" class="ed-p"></div><div id="edLeft" class="ed-p"></div><div id="edRight" class="ed-p"></div><div id="edBar" class="ed-p"></div><div id="edModal" class="ed-p"></div>`;
    document.body.appendChild(this.el);
    this.cv = this.el.querySelector('#edCv')!;
    this.ctx = this.cv.getContext('2d')!;
    this.doc.onChange = () => { this.dirtyT = 0.3; this.renderAll(); };
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('change', (e) => this.onChange(e));
    if (this.g.input.touchMode) {
      const nav = document.createElement('nav');
      nav.id = 'edTouch';
      for (const [action, text] of Object.entries({ left:'Objects', right:'Details', pan:'Pan', orbit:'Orbit', in:'＋', out:'−', exit:'Exit' })) {
        const button = document.createElement('button');
        button.textContent = text;
        button.dataset.ed = action === 'exit' ? action : 'touch-' + action;
        nav.append(button);
      }
      this.el.querySelector('#edModal')!.before(nav);
    }
    this.cv.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      if (e.isTrusted) this.cv.setPointerCapture(e.pointerId);
      this.onDown(e);
    });
    window.addEventListener('pointermove', (e) => { if (e.isPrimary) this.onMove(e); });
    for (const event of ['pointerup','pointercancel'] as const) {
      window.addEventListener(event, (e) => { if (e.isPrimary) this.onUp(); });
    }
    this.cv.addEventListener('dblclick', () => this.finishRoad());
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this.cam.dist = Math.max(30, Math.min(620, this.cam.dist * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: false });
    this.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  // ------------------------------------------------------------------ lifecycle

  show(def?: MapDef) {
    if (def) this.doc.def = def;
    else if (!this.loaded) {
      try { const raw = localStorage.getItem(DRAFT); const d = raw ? normalizeMap(JSON.parse(raw)) : null; if (d) this.doc.def = d; } catch { /* no draft */ }
    }
    this.loaded = true;
    this.open = true;
    this.el.classList.add('show');
    this.playMode = this.def.modes.includes(this.playMode) ? this.playMode : this.def.modes[0] ?? 'conquest';
    this.rebuild();
    this.renderAll();
  }
  hide() { this.endStroke(); this.open = false; this.el.classList.remove('show'); this.keys.clear(); this.drag = null; }

  /** Regenerate terrain, world and navigation from the definition, then validate against them. */
  rebuild() {
    this.dirtyT = -1;
    const t0 = performance.now();
    try { this.g.loadMap('editor', this.def); } catch (err) {
      console.warn(err);
      this.doc.status = 'That change could not be built, so it was undone.';
      if (this.doc.undo()) { this.dirtyT = -1; try { this.g.loadMap('editor', this.def); } catch { /* keep the previous world */ } }
    }
    this.buildMs = performance.now() - t0;
    this.validation = validateMap(this.def, this.g.terrain, this.g.nav);
    try { localStorage.setItem(DRAFT, JSON.stringify(this.def)); } catch { /* ignore */ }
    this.renderLeft();
  }
  finishRoad() {
    const dr = this.draft;
    this.draft = null;
    if (dr) { while (dr.length > 1 && Math.hypot(dr[dr.length - 1][0] - dr[dr.length - 2][0], dr[dr.length - 1][1] - dr[dr.length - 2][1]) < 1.5) dr.pop(); this.doc.addRoad(dr); }
  }
  /** What a left click on the ground does with the current tool. */
  clickGround(x: number, z: number) {
    const b = this.brush, t = this.tool, d = this.doc;
    if (t === 'raise' || t === 'lower') d.sculpt(x, z, t === 'raise' ? 1 : -1, b.r, b.h);
    else if (t === 'pond') d.addPond(x, z, b.r * 0.6);
    else if (t === 'paint') d.addPaint(x, z, b.r, this.surface);
    else if (t === 'trees' || t === 'clear') d.addGrove(x, z, b.r, t === 'clear');
    else if (t === 'place') d.place(this.asset, this.sn(x), this.sn(z));
    else if (t === 'road') (this.draft ??= []).push([clampXZ(this.sn(x)), clampXZ(this.sn(z))]);
  }

  // ------------------------------------------------------------------ brush strokes
  private beginStroke(x: number, z: number) {
    this.stroke = { tool: this.tool, snap: JSON.stringify(this.def), lx: 1e9, lz: 1e9, target: heightFn(x, z), rect: null, t: 0, n: 0 };
    this.dab(x, z, 1 / 30);
  }
  /** Apply the brush at the cursor. Terrain brushes work every frame; paint and vegetation drop a mark each time the cursor has moved on. */
  private dab(x: number, z: number, dt: number) {
    const st = this.stroke, b = this.brush, d = this.doc;
    if (!st) return;
    let rect: [number, number, number, number] | null = null;
    if (SCULPT_TOOLS.has(st.tool)) {
      const amount = st.tool === 'raise' || st.tool === 'lower' ? b.h * dt * 1.6 : Math.min(1, (b.h / 6) * dt * 5);
      rect = d.brush(st.tool as BrushMode, x, z, b.r, amount, heightFn, st.target);
      st.n++;
    } else if (Math.hypot(x - st.lx, z - st.lz) > b.r * 0.55) {
      const ok = st.tool === 'paint' ? d.blob('paint', x, z, b.r, this.surface) : d.blob('grove', x, z, b.r, 'dirt', st.tool === 'clear');
      st.lx = x; st.lz = z;
      if (ok) { st.n++; if (st.tool === 'paint') rect = [x - b.r - 4, z - b.r - 4, x + b.r + 4, z + b.r + 4]; }
    }
    if (rect) st.rect = st.rect ? [Math.min(st.rect[0], rect[0]), Math.min(st.rect[1], rect[1]), Math.max(st.rect[2], rect[2]), Math.max(st.rect[3], rect[3])] : rect;
  }
  /** Show the stroke so far: only the touched part of the terrain is rebuilt, which keeps the brush responsive. */
  private flushStroke() {
    const st = this.stroke;
    if (!st?.rect) return;
    const t0 = performance.now();
    try { this.g.terrain.patch(this.scene, st.rect[0], st.rect[1], st.rect[2], st.rect[3]); } catch (err) { console.warn(err); }
    st.rect = null;
    this.buildMs = performance.now() - t0;
  }
  private endStroke() {
    const st = this.stroke;
    this.stroke = null;
    if (!st || !st.n) return;
    const names: Record<string, string> = { raise: 'raise terrain', lower: 'lower terrain', flatten: 'flatten terrain', smooth: 'smooth terrain', paint: 'paint stroke', trees: 'plant trees', clear: 'clear trees' };
    if (SCULPT_TOOLS.has(st.tool)) { this.doc.endStroke(st.snap, names[st.tool]); this.g.drillFlag('editorSculpt'); }
    else this.doc.commit(() => {}, st.snap, names[st.tool]);
  }

  // ------------------------------------------------------------------ input

  private typing() { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); }
  private onKey(e: KeyboardEvent) {
    if (!this.open || this.typing()) return;
    if (this.modal) { if (e.code === 'Escape') this.setModal(null); return; }
    this.keys.add(e.code);
    const s = this.sel, d = this.doc;
    if (e.ctrlKey && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) d.redo(); else d.undo(); }
    else if (e.ctrlKey && e.code === 'KeyY') { e.preventDefault(); d.redo(); }
    else if (e.ctrlKey && e.code === 'KeyS') { e.preventDefault(); this.save(); }
    else if (e.ctrlKey && e.code === 'KeyD') { e.preventDefault(); d.duplicate(this.snap ? 10 : 8, this.snap ? 10 : 8); }
    else if (e.code === 'Delete' || e.code === 'Backspace') { if (s) d.removeMany(); }
    else if (e.code === 'KeyR' && s) d.rotate(s, (e.shiftKey ? -1 : 1) * Math.PI / 12);
    else if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
      const k = e.code === 'BracketRight' ? 1.1 : 1 / 1.1;
      if (s && this.tool === 'select') d.scale(s, k);
      else { this.brush.r = Math.max(8, Math.min(150, Math.round(this.brush.r * (k > 1 ? 1.15 : 1 / 1.15)))); if (!s) this.renderRight(); }
    }
    else if (e.code === 'KeyG' && !e.ctrlKey) { this.snap = !this.snap; d.status = this.snap ? 'Snapping to a 5 m grid.' : 'Snapping off.'; this.renderTop(); }
    else if (e.code === 'KeyN' && !e.ctrlKey) { this.showNav = !this.showNav; this.renderTop(); }
    else if (e.code === 'Enter') this.finishRoad();
    else if (e.code === 'Escape') { if (this.draft) this.draft = null; else if (s) { this.sel = null; d.multi = []; this.renderAll(); } }
  }
  private onDown(e: MouseEvent) {
    if (this.modal) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.doc.status = '';
    const base = { sx: e.clientX, sy: e.clientY, moved: false, snap: '', ox: 0, oz: 0, group: [] as { s: Sel; x: number; z: number }[] };
    if (e.button === 2 || this.touchCamera === 'pan') { this.drag = { ...base, mode: 'pan' }; return; }
    if (e.button === 1 || e.altKey || this.touchCamera === 'orbit') { e.preventDefault(); this.drag = { ...base, mode: 'orbit' }; return; }
    if (e.button !== 0) return;
    const p = this.pick(e.clientX, e.clientY);
    if (this.tool === 'select') {
      const hit = this.hit(e.clientX, e.clientY);
      const pure = (h: Item): Sel => ({ kind: h.kind, i: h.i, ...(h.j !== undefined ? { j: h.j } : {}) });
      if (e.shiftKey) { if (hit) this.doc.toggle(pure(hit)); this.renderAll(); return; }
      // clicking something already in a group keeps the group, so the whole group can be dragged
      if (!hit || !this.doc.isSel(hit)) { this.sel = hit ? pure(hit) : null; this.doc.multi = []; }
      else if (!this.doc.same(this.sel!, hit)) { this.doc.multi = this.doc.all().filter((q) => !this.doc.same(q, hit)); this.sel = pure(hit); }
      if (hit && p) {
        const group = this.doc.multi.map((q) => { const xy = this.doc.pos(q); return xy ? { s: q, x: xy[0], z: xy[1] } : null; }).filter(Boolean) as { s: Sel; x: number; z: number }[];
        this.drag = { ...base, mode: 'move', snap: JSON.stringify(this.def), ox: hit.x - p.x, oz: hit.z - p.z, group };
        (this.drag as any).hx = hit.x; (this.drag as any).hz = hit.z;
      }
      this.renderAll();
    } else if (p && STROKE_TOOLS.has(this.tool)) this.beginStroke(p.x, p.z);
    else if (p && this.tool === 'place') {
      const issue = placementIssue(this.def, this.asset, this.sn(p.x), this.sn(p.z), heightFn);
      if (issue && !e.shiftKey) { this.doc.status = issue + ' Hold Shift and click to place it anyway.'; return; }
      this.clickGround(p.x, p.z);
    } else if (p) this.clickGround(p.x, p.z);
  }
  private onMove(e: MouseEvent) {
    if (!this.open) return;
    this.mouse.sx = e.clientX; this.mouse.sy = e.clientY;
    const d = this.drag;
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (d.mode === 'pan') {
      const k = this.cam.dist / 700, c = Math.cos(this.cam.yaw), s = Math.sin(this.cam.yaw);
      this.cam.x -= (dx * c + dy * s) * k; this.cam.z -= (-dx * s + dy * c) * k;
      d.sx = e.clientX; d.sy = e.clientY;
    } else if (d.mode === 'orbit') {
      this.cam.yaw -= dx * 0.006; this.cam.pitch = Math.max(0.35, Math.min(1.5, this.cam.pitch + dy * 0.005));
      d.sx = e.clientX; d.sy = e.clientY;
    } else if (this.sel) {
      if (!d.moved && Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      const p = this.pick(e.clientX, e.clientY);
      if (p) {
        const nx = this.sn(p.x + d.ox), nz = this.sn(p.z + d.oz), hx = (d as any).hx as number, hz = (d as any).hz as number;
        this.doc.moveTo(this.sel, nx, nz);
        for (const q of d.group) this.doc.moveTo(q.s, q.x + nx - hx, q.z + nz - hz);
      }
    }
  }
  private onUp() {
    const d = this.drag;
    this.drag = null;
    this.endStroke();
    if (d?.mode === 'move' && d.moved) this.doc.commit(() => {}, d.snap, d.group.length ? `move ${d.group.length + 1} items` : 'move');
  }
  /** Nearest editable thing to a screen position. */
  hit(sx: number, sy: number): Item | null {
    let best: Item | null = null, bd = 16;
    for (const it of this.doc.items()) {
      const q = this.project(it.x, it.z);
      if (!q) continue;
      const dd = Math.hypot(q[0] - sx, q[1] - sy) - (it.kind === 'hq' || it.kind === 'obj' ? 6 : 0);
      if (dd < bd) { bd = dd; best = it; }
    }
    return best;
  }
  /** Ground position under a screen point (ray-marched against the terrain). */
  pick(sx: number, sy: number): { x: number; z: number } | null {
    const cam = this.g.gr.camera, w = window.innerWidth, h = window.innerHeight;
    const dir = this.v.set((sx / w) * 2 - 1, -(sy / h) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
    const o = cam.position, dx = dir.x, dy = dir.y, dz = dir.z;
    let prev = 0;
    for (let t = 2; t < 1600; t += 3) {
      if (o.y + dy * t <= Math.max(heightFn(o.x + dx * t, o.z + dz * t), 0)) {
        let a = prev, b = t;
        for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (o.y + dy * m <= Math.max(heightFn(o.x + dx * m, o.z + dz * m), 0)) b = m; else a = m; }
        const px = o.x + dx * b, pz = o.z + dz * b;
        return Math.abs(px) <= MAP_HALF + 40 && Math.abs(pz) <= MAP_HALF + 40 ? { x: px, z: pz } : null;
      }
      prev = t;
    }
    return null;
  }
  project(x: number, z: number, lift = 0.5): [number, number] | null {
    const v = this.v.set(x, Math.max(heightFn(x, z), 0) + lift, z).project(this.g.gr.camera);
    if (v.z > 1 || v.z < -1) return null;
    return [(v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight];
  }

  // ------------------------------------------------------------------ frame

  update(dt: number) {
    const c = this.cam, k = this.keys;
    if (!this.typing() && !this.modal) {
      const sp = c.dist * 0.9 * dt, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
      let fx = 0, fz = 0;
      if (k.has('KeyW') || k.has('ArrowUp')) fz -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) fz += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) fx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) fx += 1;
      c.x += (fx * cs + fz * sn) * sp; c.z += (-fx * sn + fz * cs) * sp;
      if (k.has('KeyQ')) c.yaw += dt * 1.2;
      if (k.has('KeyE')) c.yaw -= dt * 1.2;
    }
    c.x = Math.max(-MAP_HALF, Math.min(MAP_HALF, c.x)); c.z = Math.max(-MAP_HALF, Math.min(MAP_HALF, c.z));
    const cam = this.g.gr.camera, ty = Math.max(0, heightFn(c.x, c.z));
    const hd = Math.cos(c.pitch) * c.dist;
    cam.position.set(c.x + Math.sin(c.yaw) * hd, ty + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * hd);
    cam.rotation.order = 'YXZ';
    cam.lookAt(c.x, ty, c.z);
    if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    // the overview camera sits far above the ground: thin the distance haze so the whole battlefield stays readable
    const fog = this.g.gr.scene.fog as { near?: number; far?: number } | null;
    if (fog && fog.far !== undefined && fog.near !== undefined) { fog.near = Math.max(fog.near, c.dist * 1.2); fog.far = Math.max(fog.far, c.dist * 2.6 + 600); }
    if (this.dirtyT > 0 && !this.drag && !this.stroke) { this.dirtyT -= dt; if (this.dirtyT <= 0) this.rebuild(); }
    const p = this.pick(this.mouse.sx, this.mouse.sy);
    this.mouse.ok = !!p;
    if (p) { this.mouse.x = p.x; this.mouse.z = p.z; }
    if (this.stroke) {
      if (p) this.dab(p.x, p.z, Math.min(dt, 0.05));
      this.stroke.t += dt;
      if (this.stroke.t > 0.07) { this.stroke.t = 0; this.flushStroke(); }
    }
    this.draw();
    const bar = this.el.querySelector('#edBar')!;
    const tip = this.g.input.touchMode && this.touchCamera
      ? 'Drag to '+this.touchCamera+' · Tap '+(this.touchCamera==='pan'?'Pan':'Orbit')+' again to edit'
      : (this.g.input.touchMode ? touchTips[this.tool] : undefined) ?? TOOLS.find((t) => t[0] === this.tool)?.[2] ?? '';
    if (this.g.input.touchMode && this.draft) {
      const count = this.draft.length;
      const controls = `<span>Road · ${count} ${count===1?'point':'points'}</span><button data-ed="road-finish" ${count<2?'disabled':''}>Finish road</button><button data-ed="road-cancel">Cancel</button>`;
      if (bar.getAttribute('data-points') !== String(count)) {
        bar.innerHTML = controls;
        bar.setAttribute('data-points',String(count));
      }
      return;
    }
    if (bar.hasAttribute('data-points')) bar.removeAttribute('data-points');
    const pos = p ? `X ${p.x.toFixed(0)}  Z ${p.z.toFixed(0)}  height ${heightFn(p.x, p.z).toFixed(1)} m` : '';
    const html = `<span style="color:var(--text)">${esc(this.doc.status || tip)}</span><span class="ed-grow"></span><span>${pos}</span><span>${this.doc.all().length > 1 ? this.doc.all().length + ' selected · ' : ''}Brush ${this.brush.r} m · Rebuild ${this.buildMs.toFixed(0)} ms</span><span>Right-drag pan · wheel zoom · Alt-drag or Q/E orbit · WASD move</span>`;
    if (bar.innerHTML !== html) bar.innerHTML = html;
  }

  private path(pts: number[][], col: string, lw: number, dash: number[] = []) {
    const ctx = this.ctx;
    ctx.beginPath();
    let ok = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[Math.min(pts.length - 1, i + 1)], n = i < pts.length - 1 ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25)) : 1;
      for (let k = 0; k < n; k++) {
        const q = this.project(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
        if (!q) { ok = false; continue; }
        if (ok) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
        ok = true;
      }
    }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  }
  private ring(x: number, z: number, r: number, col: string, w = 1.5, dash: number[] = []) {
    const pts: number[][] = [];
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    this.path(pts, col, w, dash);
  }
  /** Navigation overlay: red where nobody can walk, drawn only around the view so it stays cheap. */
  private drawNav() {
    const ctx = this.ctx, nav = this.g.nav, c = this.cam;
    const step = c.dist < 130 ? 4 : c.dist < 260 ? 8 : 12, span = Math.min(MAP_HALF, c.dist * 1.1);
    const x0 = Math.max(-MAP_HALF + 2, Math.floor((c.x - span) / step) * step), x1 = Math.min(MAP_HALF - 2, c.x + span);
    const z0 = Math.max(-MAP_HALF + 2, Math.floor((c.z - span) / step) * step), z1 = Math.min(MAP_HALF - 2, c.z + span);
    const sz = Math.max(2, Math.min(9, (step * 520) / c.dist));
    for (let z = z0; z <= z1; z += step) for (let x = x0; x <= x1; x += step) {
      const blocked = nav.isBlocked(x, z), wet = !blocked && heightFn(x, z) < -0.9;
      if (!blocked && !wet) continue;
      const q = this.project(x, z, 0.3);
      if (!q) continue;
      ctx.fillStyle = blocked ? 'rgba(240,96,77,0.55)' : 'rgba(90,169,230,0.45)';
      ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
    }
  }
  private draw() {
    const cv = this.cv, w = window.innerWidth, h = window.innerHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const ctx = this.ctx, d = this.def, s = this.sel, M = MAP_HALF;
    ctx.clearRect(0, 0, w, h);
    const allSel = this.doc.all();
    const isSel = (k: Kind, i: number, j?: number) => allSel.some((q) => q.kind === k && q.i === i && (j === undefined || q.j === j));
    if (this.showNav) this.drawNav();
    ctx.font = '600 11px Bahnschrift, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    this.path([[-M, -M], [M, -M], [M, M], [-M, M], [-M, -M]], 'rgba(255,255,255,0.35)', 1, [8, 6]);
    (d.terrain.hills ?? []).forEach((k, i) => this.ring(k.x, k.z, k.r, k.h >= 0 ? 'rgba(160,230,140,0.7)' : 'rgba(240,150,110,0.7)', isSel('hill', i) ? 3 : 1, [5, 4]));
    (d.terrain.ponds ?? []).forEach((k, i) => this.ring(k.x, k.z, k.r, 'rgba(110,190,240,0.9)', isSel('pond', i) ? 3 : 1.5));
    (d.groves ?? []).forEach((k, i) => this.ring(k.x, k.z, k.r, k.clear ? 'rgba(220,190,120,0.8)' : 'rgba(60,160,70,0.95)', isSel('grove', i) ? 3 : 1.5, k.clear ? [3, 4] : []));
    (d.paint ?? []).forEach((k, i) => this.ring(k.x, k.z, k.r, 'rgba(230,230,230,0.6)', isSel('paint', i) ? 3 : 1, [2, 4]));
    const showNodes = this.tool === 'road' || this.tool === 'select';
    d.roads.forEach((r, i) => {
      this.path(r, s?.kind === 'road' && s.i === i ? '#fff' : 'rgba(242,179,61,0.75)', 2, [7, 5]);
      if (showNodes) r.forEach((p, j) => { const q = this.project(p[0], p[1]); if (q) { ctx.fillStyle = isSel('road', i, j) ? '#fff' : '#f2b33d'; ctx.fillRect(q[0] - 3.5, q[1] - 3.5, 7, 7); } });
    });
    if (this.draft) this.path(this.mouse.ok ? [...this.draft, [this.mouse.x, this.mouse.z]] : this.draft, '#fff', 2);
    d.fields.forEach((f, i) => this.path([[f[0], f[2]], [f[1], f[2]], [f[1], f[3]], [f[0], f[3]], [f[0], f[2]]], isSel('field', i) ? '#fff' : 'rgba(210,200,110,0.8)', isSel('field', i) ? 2.5 : 1.2));
    const badge = (x: number, z: number, text: string, col: string, on: boolean, sq = false) => {
      const q = this.project(x, z, 2);
      if (!q) return;
      const tw = Math.max(18, ctx.measureText(text).width + 10);
      ctx.fillStyle = 'rgba(10,14,18,0.9)'; ctx.strokeStyle = on ? '#fff' : col; ctx.lineWidth = on ? 2.5 : 1.5;
      if (sq) { ctx.fillRect(q[0] - tw / 2, q[1] - 9, tw, 18); ctx.strokeRect(q[0] - tw / 2, q[1] - 9, tw, 18); }
      else { ctx.beginPath(); ctx.arc(q[0], q[1], 10, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = col; ctx.fillText(text, q[0], q[1] + 0.5);
    };
    const near = this.cam.dist < (d.props.length>40 ? 85 : 380);
    d.props.forEach((p, i) => {
      const on = isSel('prop', i);
      if (p.x2 !== undefined) this.path([[p.x, p.z], [p.x2, p.z2!]], on ? '#fff' : 'rgba(200,210,215,0.9)', on ? 3 : 2);
      const q = this.project(p.x, p.z, 1);
      if (!q) return;
      ctx.fillStyle = on ? '#fff' : 'rgba(200,210,215,0.95)';
      ctx.beginPath(); ctx.moveTo(q[0], q[1] - 5); ctx.lineTo(q[0] + 5, q[1]); ctx.lineTo(q[0], q[1] + 5); ctx.lineTo(q[0] - 5, q[1]); ctx.fill();
      if (p.yaw !== undefined && on) { const e = this.project(p.x - Math.sin(p.yaw) * 6, p.z - Math.cos(p.yaw) * 6, 1); if (e) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(e[0], e[1]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); } }
      if (near || on) { ctx.fillStyle = on ? '#fff' : 'rgba(220,225,228,0.85)'; ctx.fillText(p.k, q[0], q[1] - 13); }
    });
    (d.spawns ?? []).forEach((v, i) => badge(v.x, v.z, v.type.toUpperCase(), v.team ? '#f0604d' : '#5aa9e6', isSel('spawn', i), true));
    d.objectives.forEach((o, i) => { this.ring(o.x, o.z, o.r, isSel('obj', i) ? '#fff' : 'rgba(255,255,255,0.75)', isSel('obj', i) ? 2.5 : 1.5); badge(o.x, o.z, o.id, '#fff', isSel('obj', i)); });
    d.hq.forEach((q, i) => { this.ring(q.x, q.z, 36, i ? 'rgba(240,96,77,0.8)' : 'rgba(90,169,230,0.8)', isSel('hq', i) ? 3 : 1.5); badge(q.x, q.z, 'HQ ' + (i + 1), i ? '#f0604d' : '#5aa9e6', isSel('hq', i), true); });
    // problems found by validation, pinned where they are
    for (const mk of this.validation.marks ?? []) {
      const q = this.project(mk.x, mk.z, 3);
      if (!q) continue;
      ctx.fillStyle = mk.level === 'error' ? '#f0604d' : '#f2b33d';
      ctx.beginPath(); ctx.moveTo(q[0], q[1] - 22); ctx.lineTo(q[0] + 9, q[1] - 6); ctx.lineTo(q[0] - 9, q[1] - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#14181a'; ctx.fillText('!', q[0], q[1] - 12);
    }
    // outline of what a click would place, red where it does not fit
    if (this.mouse.ok && this.tool === 'place' && !this.drag) {
      const a = this.asset, gx = this.sn(this.mouse.x), gz = this.sn(this.mouse.z);
      const issue = placementIssue(d, a, gx, gz, heightFn), colr = issue ? '#f0604d' : '#86e07f';
      if (LINE.has(a)) this.path([[gx, gz], [gx + 14, gz]], colr, 3);
      else if (BOX.has(a)) this.path([[gx - 3.25, gz - 2.75], [gx + 3.25, gz - 2.75], [gx + 3.25, gz + 2.75], [gx - 3.25, gz + 2.75], [gx - 3.25, gz - 2.75]], colr, 2);
      else if (a === 'field') this.path([[gx - 22, gz - 18], [gx + 22, gz - 18], [gx + 22, gz + 18], [gx - 22, gz + 18], [gx - 22, gz - 18]], colr, 2);
      else this.ring(gx, gz, a === 'obj' ? 22 : FOOT[a] ?? 3, colr, 2);
      const q = this.project(gx, gz, 2);
      if (q) { ctx.fillStyle = colr; ctx.fillText(issue || (LIB.find((l) => l[0] === a)?.[1] ?? a), q[0], q[1] - 16); }
    }
    if (this.mouse.ok && ['raise', 'lower', 'flatten', 'smooth', 'pond', 'paint', 'trees', 'clear'].includes(this.tool)) this.ring(this.mouse.x, this.mouse.z, this.tool === 'pond' ? Math.max(10, this.brush.r * 0.6) : this.brush.r, '#fff', 1.5, [4, 4]);
  }

  // ------------------------------------------------------------------ panels

  renderAll() { this.renderTop(); this.renderLeft(); this.renderRight(); }
  private modeName(m: string) { return (MODES as Record<string, { name: string }>)[m]?.name ?? m; }
  private renderTop() {
    this.el.querySelector('#edTop')!.innerHTML = TOOLS.map(([id, name, tip]) => `<button data-ed="tool" data-v="${id}" class="${this.tool === id ? 'on' : ''}" title="${esc(tip)}">${name}</button>`).join('')
      + `<span class="ed-sep"></span><button data-ed="undo" ${this.doc.undoStack.length ? '' : 'disabled'} title="Undo ${esc(this.doc.undoLabels[this.doc.undoLabels.length - 1] ?? '')} (Ctrl+Z)">Undo</button><button data-ed="redo" ${this.doc.redoStack.length ? '' : 'disabled'} title="Redo ${esc(this.doc.redoLabels[this.doc.redoLabels.length - 1] ?? '')} (Ctrl+Y)">Redo</button><span class="ed-sep"></span><button data-ed="snap" class="${this.snap ? 'on' : ''}" title="Snap to a 5 m grid (G)">Snap</button><button data-ed="nav" class="${this.showNav ? 'on' : ''}" title="Show where soldiers cannot walk (red) and deep water (blue) (N)">Nav</button><span class="ed-grow"></span>`
      + `<select data-ed="playMode" title="Mode used for the playtest">${this.def.modes.map((m) => `<option value="${m}" ${m === this.playMode ? 'selected' : ''}>${esc(this.modeName(m))}</option>`).join('')}</select>`
      + `<button data-ed="play" class="on" title="Play this battlefield now">Playtest</button><span class="ed-sep"></span><button data-ed="save" title="Ctrl+S">Save</button><button data-ed="open">Open / New</button><button data-ed="layers" title="Ways to fight on this battlefield: objectives, owners, sides, tickets, vehicles, light">Layers</button><button data-ed="io">Import / Export</button><button data-ed="exit">Exit</button>`;
  }
  private renderLeft() {
    const v = this.validation, s = this.sel;
    const names: Record<Kind, string> = { hq: 'Headquarters', obj: 'Capture points', spawn: 'Vehicle spawns', prop: 'Assets', road: 'Roads', field: 'Fields', hill: 'Terrain sculpting', pond: 'Ponds', grove: 'Vegetation', paint: 'Ground paint' };
    const items = this.doc.items();
    let hier = '';
    for (const k of Object.keys(names) as Kind[]) {
      let its = items.filter((x) => x.kind === k);
      if (k === 'road') its = its.filter((x) => x.j === 0).map((x) => ({ ...x, label: `Road ${x.i + 1} (${this.def.roads[x.i].length} points)` }));
      if (!its.length) continue;
      hier += `<h4>${names[k]} <span style="opacity:.6">${its.length}</span></h4><div class="ed-list">${its.slice(0, 60).map((x) => `<button data-ed="sel" data-k="${x.kind}" data-i="${x.i}" ${x.j !== undefined ? `data-j="${x.j}"` : ''} class="${s && s.kind === x.kind && s.i === x.i ? 'on' : ''}">${esc(x.label)}</button>`).join('')}${its.length > 60 ? `<div style="color:var(--dim)">…and ${its.length - 60} more</div>` : ''}</div>`;
    }
    this.el.querySelector('#edLeft')!.innerHTML = `<h4>Validation</h4>${v.errors.map((e) => `<div class="ed-err">✕ ${esc(e)}</div>`).join('')}${v.warnings.map((e) => { const mk = (v.marks ?? []).find((q) => q.msg === e); return mk ? `<div class="ed-warn ed-go" data-ed="goto" data-x="${mk.x}" data-z="${mk.z}" title="Click to go there">! ${esc(e)}</div>` : `<div class="ed-warn">! ${esc(e)}</div>`; }).join('')}${!v.errors.length ? `<div class="ed-ok">✓ ${v.warnings.length ? 'Playable' : 'Ready to play'}</div>` : ''}`
      + `<h4>Asset library</h4>${['Gameplay','Castle', 'Buildings','Landmarks', 'Cover', 'Ground'].map((gname) => `<div style="color:var(--dim);margin:5px 0 3px">${gname}</div><div class="ed-list">${LIB.filter((l) => l[2] === gname).map(([id, name]) => `<button data-ed="asset" data-v="${id}" class="${this.tool === 'place' && this.asset === id ? 'on' : ''}">${name}</button>`).join('')}</div>`).join('')}`
      + `<h4 style="margin-top:14px">Hierarchy</h4>${hier}`;
  }
  private fields(): { title: string; f: Field[] }[] {
    const d = this.def, s = this.sel, t = d.terrain;
    const n = (label: string, o: any, k: string, step = 1, min = -1e9, max = 1e9): Field => ({ label, get: () => +(+o[k]).toFixed(4), set: (v) => { o[k] = Math.max(min, Math.min(max, +v || 0)); }, step, min, max });
    const col = (label: string, get: () => number, set: (v: number) => void): Field => ({ label, type: 'color', get: () => hex(get()), set: (v: string) => set(parseInt(v.slice(1), 16)) });
    const deg = (label: string, o: any): Field => ({ label, get: () => Math.round(((o.yaw ?? 0) * 180) / Math.PI), set: (v) => { o.yaw = ((+v || 0) * Math.PI) / 180; }, step: 15 });
    const pos = (o: any): Field[] => [n('X', o, 'x', 1, -288, 288), n('Z', o, 'z', 1, -288, 288)];
    const size = (label: string, o: number[], a: number): Field => ({ label, get: () => Math.round(o[a + 1] - o[a]), set: (v) => { const c = (o[a] + o[a + 1]) / 2, w = Math.max(10, Math.min(120, +v || 40)) / 2; o[a] = c - w; o[a + 1] = c + w; }, step: 2 });
    if (s) {
      const o = this.doc.get(s);
      if (!o) return [];
      switch (s.kind) {
        case 'hq': return [{ title: `Headquarters ${s.i + 1}`, f: pos(o) }];
        case 'obj': return [{ title: 'Capture point ' + o.id, f: [{ label: 'Name', type: 'text', get: () => o.name, set: (v) => { o.name = clean(v, 30) || o.id; } }, ...pos(o), n('Radius', o, 'r', 1, 12, 40),
          { label: 'Site', type: 'select', opts: ['court','outpost', 'farm', 'radio', 'village', 'bridge', 'depot', 'compound', 'blocks', 'ruins', 'plant', 'harbour', 'temple', 'plaza', 'lodge'], get: () => o.site ?? 'outpost', set: (v) => { o.site = v; } },
          { label: 'Raise (hilltop)', get: () => o.raise ?? 0, set: (v) => { const r = Math.max(0, Math.min(30, +v || 0)); if (r) o.raise = r; else delete o.raise; }, step: 1 },
          { label: 'King of the Hill point', type: 'check', get: () => d.koth === s.i, set: (v) => { if (v) d.koth = s.i; } }] }];
        case 'prop': {
          const f: Field[] = [{ label: 'Type', type: 'select', opts: LIB.filter((l) => !l[0].includes(':') && l[0] !== 'obj' && l[0] !== 'field' && LINE.has(l[0]) === LINE.has(o.k)).map((l) => l[0]), get: () => o.k, set: (v) => { o.k = v; } }, ...pos(o)];
          if (o.x2 !== undefined) f.push(n('End X', o, 'x2', 1, -288, 288), n('End Z', o, 'z2', 1, -288, 288)); else f.push(deg('Rotation (°)', o));
          if (o.w !== undefined) f.push(n('Width', o, 'w', 0.5, 3, 20), n('Depth', o, 'd', 0.5, 3, 20));
          else if (o.k==='gatehouse' || o.k==='rampart') {
            const states=['Intact','Damaged','Partial','Destroyed'];
            f.push({label:'Initial damage',type:'select',opts:states,get:()=>states[o.damage??0],set:v=>{o.damage=Math.max(0,states.indexOf(v));}});
          }
          else if (o.x2 === undefined && !['bastion','drawbridge','aidpost','depotcrate'].includes(o.k)) f.push({ label: 'Scale', get: () => o.s ?? 1, set: (v) => { o.s = Math.max(0.3, Math.min(6, +v || 1)); }, step: 0.1 });
          return [{ title: 'Asset', f }];
        }
        case 'spawn': return [{ title: 'Vehicle spawn', f: [{ label: 'Vehicle', type: 'select', opts: ['rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli', 'boat'], get: () => o.type, set: (v) => { o.type = v; } }, { label: 'Team', type: 'select', opts: ['1', '2'], get: () => String(o.team + 1), set: (v) => { o.team = v === '2' ? 1 : 0; } }, ...pos(o), deg('Facing (°)', o)] }];
        case 'hill': return [{ title: 'Terrain sculpt', f: [...pos(o), n('Height (− lowers)', o, 'h', 1, -30, 60), n('Radius', o, 'r', 5, 5, 200)] }];
        case 'pond': return [{ title: 'Pond', f: [...pos(o), n('Radius', o, 'r', 2, 5, 120), n('Depth', o, 'depth', 0.5, 0.5, 12)] }];
        case 'grove': return [{ title: o.clear ? 'Clearing' : 'Grove', f: [...pos(o), n('Radius', o, 'r', 5, 5, 150), { label: 'Clear trees instead', type: 'check', get: () => !!o.clear, set: (v) => { if (v) o.clear = true; else delete o.clear; } }] }];
        case 'paint': return [{ title: 'Ground paint', f: [...pos(o), n('Radius', o, 'r', 5, 5, 150), { label: 'Surface', type: 'select', opts: SURF, get: () => o.key, set: (v) => { o.key = v; } }] }];
        case 'road': { const p = o[s.j ?? 0]; return [{ title: `Road ${s.i + 1} · point ${(s.j ?? 0) + 1} of ${o.length}`, f: [{ label: 'X', get: () => Math.round(p[0]), set: (v) => { p[0] = clampXZ(+v || 0); } }, { label: 'Z', get: () => Math.round(p[1]), set: (v) => { p[1] = clampXZ(+v || 0); } }] }]; }
        case 'field': return [{ title: 'Crop field', f: [size('Width', o, 0), size('Depth', o, 2), { label: 'Crop', type: 'select', opts: ['0', '1', '2'], get: () => String(o[4]), set: (v) => { o[4] = +v; } }] }];
      }
    }
    const V = d.vegetation, L = d.lighting, W = d.weather;
    const trees = ['pine', 'broad', 'snowpine', 'palm', 'cactus', 'dead', 'fir', 'olive', 'cypress', 'jungle'];
    const count = (k: string): Field => ({ label: k[0].toUpperCase() + k.slice(1), get: () => d.vehicles.filter((x) => x === k).length, set: (v) => { const c = Math.max(0, Math.min(3, Math.round(+v || 0))); d.vehicles = [...d.vehicles.filter((x) => x !== k), ...Array(c).fill(k)].slice(0, 9) as never; }, step: 1, min: 0, max: 3 });
    return [
      { title: 'Battlefield', f: [{ label: 'Name', type: 'text', get: () => d.name, set: (v) => { d.name = clean(v, 40) || 'Untitled'; } }, { label: 'Biome label', type: 'text', get: () => d.biome, set: (v) => { d.biome = clean(v, 40); } }, { label: 'Description', type: 'text', get: () => d.description, set: (v) => { d.description = clean(v, 240); } },
        { label: 'Size (metres across)', type: 'select', opts: MAP_SIZES.map(String), get: () => String(mapSize(d)), set: (v) => { resizeMap(d, +v); this.cam.x = this.cam.z = 0; this.cam.dist = mapSize(d) / 2; } }] },
      { title: 'Brush', f: [{ label: 'Radius', local: true, get: () => this.brush.r, set: (v) => { this.brush.r = Math.max(8, Math.min(150, +v || 40)); }, step: 4 }, { label: 'Strength', local: true, get: () => this.brush.h, set: (v) => { this.brush.h = Math.max(1, Math.min(20, +v || 6)); }, step: 1 }, { label: 'Paint surface', local: true, type: 'select', opts: SURF, get: () => this.surface, set: (v) => { this.surface = v; } }] },
      { title: 'Terrain', f: [n('Seed', t, 'seed', 1, 0, 999999), n('Base height', t, 'base', 0.5, 0, 40), n('Hill height', t, 'amp', 1, 0, 60), n('Hill frequency', t, 'freq', 0.0005, 0.001, 0.03), n('Roughness', t, 'detail', 0.1, 0, 6), n('Border mountains', t, 'border', 5, 0, 120),
        { label: 'Mountain ridges', get: () => t.ridge?.amp ?? 0, set: (v) => { const a = Math.max(0, Math.min(60, +v || 0)); if (a) t.ridge = { amp: a, freq: t.ridge?.freq ?? 0.009 }; else delete t.ridge; }, step: 2 },
        { label: 'Dunes', get: () => t.dunes?.amp ?? 0, set: (v) => { const a = Math.max(0, Math.min(6, +v || 0)); if (a) t.dunes = { amp: a, len: t.dunes?.len ?? 16 }; else delete t.dunes; }, step: 0.2 }] },
      { title: 'Water', f: [{ label: 'River', type: 'check', get: () => !!t.river, set: (v) => { if (v) t.river = { x: 0, a1: 14, f1: 0.021, a2: 8, f2: 0.0083, p2: 1.3, ford: 120 }; else { delete t.river; d.objectives.forEach((o) => { if (o.site === 'bridge') o.site = 'outpost'; }); } } },
        ...(t.river ? [n('River position X', t.river, 'x', 5, -MAP_HALF * 0.66, MAP_HALF * 0.66), n('River meander', t.river, 'a1', 1, 0, 60), n('Ford at Z', t.river, 'ford', 5, -MAP_HALF + 20, MAP_HALF - 20)] : []),
        { label: 'Sea on the south side', type: 'check', get: () => !!t.coast, set: (v) => { if (v) t.coast = { z0: Math.round(MAP_HALF * 0.63), z1: Math.round(MAP_HALF * 0.63) + 60 }; else delete t.coast; } },
        ...(t.coast ? [{ label: 'Shoreline at Z', get: () => t.coast!.z0, set: (v: any) => { const z0 = Math.max(MAP_HALF * 0.2, Math.min(MAP_HALF - 20, +v || MAP_HALF * 0.63)); t.coast = { z0, z1: z0 + 60 }; }, step: 5 } as Field] : []),
        col('Water colour', () => d.water.color, (v) => { d.water.color = v; }), n('Water opacity', d.water, 'opacity', 0.05, 0.2, 1)] },
      { title: 'Ground colours', f: PAL_KEYS.map(([k, label, def]) => col(label, () => d.palette[k] ?? def, (v) => { d.palette[k] = v; })) },
      { title: 'Vegetation', f: [{ label: 'Main tree', type: 'select', opts: trees, get: () => V.treeA, set: (v) => { V.treeA = v; } }, { label: 'Second tree', type: 'select', opts: trees, get: () => V.treeB, set: (v) => { V.treeB = v; } },
        { label: 'Forest cover (%)', get: () => Math.round(((0.9 - V.forest) / 0.6) * 100), set: (v) => { V.forest = 0.9 - (Math.max(0, Math.min(100, +v || 0)) / 100) * 0.6; }, step: 5 }, n('Lone trees', V, 'lone', 0.002, 0, 0.08), n('Bushes', V, 'bushes', 50, 0, 2000), n('Grass tufts', V, 'grass', 250, 0, 8000), n('Rocks', V, 'rocks', 10, 0, 300), { label: 'Hay bales', type: 'check', get: () => V.hay, set: (v) => { V.hay = !!v; } }] },
      { title: 'Lighting and weather', f: [col('Sun tint', () => L.sun, (v) => { L.sun = v; }), col('Sky tint', () => L.sky, (v) => { L.sky = v; }), n('Fog amount', L, 'fog', 0.1, 0.2, 3), n('Exposure', L, 'exposure', 0.05, 0.5, 1.6),
        { label: 'Time of day', type: 'select', opts: ['morning', 'afternoon', 'sunset', 'night'], get: () => W.time, set: (v) => { W.time = v; } }, { label: 'Weather', type: 'select', opts: ['clear', 'overcast', 'fog', 'rain'], get: () => W.default, set: (v) => { W.default = v; } },
        { label: 'Precipitation', type: 'select', opts: ['rain', 'snow', 'dust'], get: () => W.precip, set: (v) => { W.precip = v; } }, { label: 'Ambience', type: 'select', opts: AMBIENCES, get: () => d.audio.ambience, set: (v) => { d.audio.ambience = v; } }] },
      { title: 'Vehicles parked at each headquarters', f: ['rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli', 'boat'].map(count) },
      { title: 'Game modes', f: MODE_IDS.map((m) => ({ label: this.modeName(m), type: 'check' as const, get: () => d.modes.includes(m), set: (v: any) => { d.modes = v ? [...d.modes.filter((x) => x !== m), m] : d.modes.filter((x) => x !== m); if (!d.modes.length) d.modes = ['conquest']; if (!d.modes.includes(this.playMode)) this.playMode = d.modes[0]; } })) },
    ];
  }
  private renderRight() {
    const groups = this.fields(), s = this.sel;
    this.cur = [];
    const nSel = this.doc.all().length;
    let html = s ? `<div class="ed-row"><button data-ed="desel">← Map settings</button><span class="ed-grow"></span>${s.kind !== 'hq' && s.kind !== 'obj' && s.kind !== 'road' ? '<button data-ed="dup" title="Ctrl+D">Duplicate</button>' : ''}${s.kind !== 'hq' || nSel > 1 ? `<button data-ed="del">Delete${nSel > 1 ? ' ' + nSel : ''}</button>` : ''}</div>` : '';
    if (nSel > 1) html += `<div class="ed-warn" style="margin:4px 0 8px">${nSel} items selected. Drag any of them to move the group; Shift-click adds or removes. The fields below edit the first one.</div>`;
    for (const gp of groups) {
      html += `<h4>${esc(gp.title)}</h4>`;
      for (const f of gp.f) {
        const i = this.cur.push(f) - 1, v = f.get();
        const inp = f.type === 'select' ? `<select data-f="${i}">${f.opts!.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
          : f.type === 'check' ? `<input type="checkbox" data-f="${i}" ${v ? 'checked' : ''}>`
            : f.type === 'color' ? `<input type="color" data-f="${i}" value="${v}">`
              : f.type === 'text' ? `<input type="text" data-f="${i}" value="${esc(v)}">`
                : `<input type="number" data-f="${i}" value="${v}" step="${f.step ?? 1}" ${f.min !== undefined && f.min > -1e8 ? `min="${f.min}"` : ''} ${f.max !== undefined && f.max < 1e8 ? `max="${f.max}"` : ''}>`;
        html += `<div class="ed-row"><label>${esc(f.label)}</label>${inp}</div>`;
      }
    }
    if (s && (s.kind === 'prop' || s.kind === 'spawn')) html += `<div class="ed-row" style="margin-top:8px"><button data-ed="rotL">⟲ 15°</button><button data-ed="rotR">⟳ 15°</button>${s.kind === 'prop' ? '<button data-ed="sDn">Smaller</button><button data-ed="sUp">Larger</button>' : ''}</div>`;
    this.el.querySelector('#edRight')!.innerHTML = html;
  }
  private onChange(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.dataset.ed === 'playMode') { this.playMode = t.value; return; }
    if (t.dataset.ly) {
      const k = t.dataset.ly, v = t.type === 'checkbox' ? t.checked : t.value;
      this.editLayer((l) => {
        const L = l as unknown as Record<string, unknown>;
        if (k === 'name' || k === 'desc') L[k] = String(v).replace(/[<>&"]/g, '').slice(0, k === 'name' ? 32 : 160);
        else if (k === 'tickets') L.tickets = Number(v);
        else if (k === 'swap' || k === 'events') { if (v) L[k] = k === 'swap' ? true : undefined; else L[k] = k === 'swap' ? undefined : false; }
        else if (k === 'bg0' || k === 'bg1') { const bg = l.battlegroups ?? ['combined', 'combined']; bg[k === 'bg0' ? 0 : 1] = v as never; l.battlegroups = bg; }
        else if (k.startsWith('mode:')) { const md = k.slice(5) as GameMode, ms = new Set(l.modes ?? (this.def.modes as GameMode[])); if (v) ms.add(md); else ms.delete(md); l.modes = [...ms]; }
        else L[k] = v === '' ? undefined : v;
      }, k === 'name' || k === 'desc');
      return;
    }
    if (t.id === 'edFile') { const f = t.files?.[0]; if (f) void f.text().then((s) => this.importText(s)); return; }
    if (t.dataset.f === undefined) return;
    const f = this.cur[Number(t.dataset.f)];
    if (!f) return;
    const v = f.type === 'check' ? t.checked : t.value;
    if (f.local) { f.set(v); this.renderRight(); } else this.doc.commit(() => f.set(v));
  }
  private onClick(e: Event) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ed]');
    if (!b || b.tagName === 'SELECT') return;
    const a = b.dataset.ed!, s = this.sel, d = this.doc;
    d.status = '';
    switch (a) {
      case 'road-finish': this.finishRoad(); return;
      case 'road-cancel': this.draft = null; return;
      case 'touch-left': case 'touch-right': {
        const panel = a.slice(6);
        this.el.dataset.panel = this.el.dataset.panel === panel ? '' : panel;
        return;
      }
      case 'touch-in': case 'touch-out':
        this.cam.dist = Math.max(30, Math.min(620, this.cam.dist * (a === 'touch-in' ? 0.75 : 1.33)));
        return;
      case 'touch-pan': case 'touch-orbit':
        this.touchCamera = this.touchCamera === a.slice(6) ? '' : a.slice(6);
        this.el.dataset.camera = this.touchCamera;
        return;
      case 'tool': this.el.dataset.camera = this.touchCamera = ''; this.tool = b.dataset.v!; this.draft = null; this.renderAll(); break;
      case 'asset': this.draft = null; this.el.dataset.camera = this.touchCamera = ''; this.tool = 'place'; this.asset = b.dataset.v!; this.renderAll(); break;
      case 'undo': d.undo(); break;
      case 'redo': d.redo(); break;
      case 'sel': {
        const ns: Sel = { kind: b.dataset.k as Kind, i: +b.dataset.i!, j: b.dataset.j !== undefined ? +b.dataset.j : undefined };
        const it = d.items().find((x) => x.kind === ns.kind && x.i === ns.i && x.j === ns.j);
        this.sel = ns; d.multi = []; this.tool = 'select';
        if (it) { this.cam.x = it.x; this.cam.z = it.z; }
        this.renderAll();
        break;
      }
      case 'desel': this.sel = null; d.multi = []; this.renderAll(); break;
      case 'del': if (s) d.removeMany(); break;
      case 'dup': d.duplicate(this.snap ? 10 : 8, this.snap ? 10 : 8); break;
      case 'snap': this.snap = !this.snap; this.renderTop(); break;
      case 'nav': this.showNav = !this.showNav; this.renderTop(); break;
      case 'goto': this.cam.x = +b.dataset.x!; this.cam.z = +b.dataset.z!; this.cam.dist = Math.min(this.cam.dist, 140); break;
      case 'rotL': if (s) d.rotate(s, Math.PI / 12); break;
      case 'rotR': if (s) d.rotate(s, -Math.PI / 12); break;
      case 'sUp': if (s) d.scale(s, 1.15); break;
      case 'sDn': if (s) d.scale(s, 1 / 1.15); break;
      case 'save': this.save(); break;
      case 'play': this.playtest(); break;
      case 'open': this.setModal('open'); break;
      case 'io': this.setModal('io'); break;
      case 'layers': this.setModal('layers'); break;
      case 'ly-pick': this.layerSel = b.dataset.v!; this.setModal('layers'); break;
      case 'ly-new': case 'ly-copy': {
        const src = b.dataset.ed === 'ly-copy' ? layersFor(this.def).find((l) => l.id === this.layerSel) : null;
        const taken = new Set(layersFor(this.def).map((l) => l.id));
        let id = 'layer1'; for (let i = 1; taken.has(id); i++) id = 'layer' + i;
        const l: MapLayer = src ? JSON.parse(JSON.stringify({ ...src, id, name: src.name + ' (copy)' })) : { id, name: 'New layer', desc: '', objectives: this.def.objectives.map((_, i) => i), owners: this.def.objectives.map(() => -1) };
        if (!l.objectives) l.objectives = this.def.objectives.map((_, i) => i);
        if (!l.owners || l.owners.length !== l.objectives.length) l.owners = l.objectives.map(() => -1);
        this.layerEdit(() => { (this.def.layers ??= []).push(l); });
        this.layerSel = id; this.setModal('layers'); break;
      }
      case 'ly-del': this.layerEdit(() => { this.def.layers = (this.def.layers ?? []).filter((l) => l.id !== this.layerSel); }); this.layerSel = 'standard'; this.setModal('layers'); break;
      case 'ly-own': { const i = Number(b.dataset.v); this.editLayer((l) => { const k = l.objectives!.indexOf(i); l.owners![k] = l.owners![k] === -1 ? 0 : l.owners![k] === 0 ? 1 : -1; }); break; }
      case 'ly-obj': { const i = Number(b.dataset.v); this.editLayer((l) => { const k = l.objectives!.indexOf(i); if (k >= 0) { if (l.objectives!.length > 1) { l.objectives!.splice(k, 1); l.owners!.splice(k, 1); } } else { l.objectives!.push(i); l.owners!.push(-1); } l.order = [...l.objectives!]; }); break; }
      case 'ly-up': { const i = Number(b.dataset.v); this.editLayer((l) => { const k = l.objectives!.indexOf(i); if (k > 0) { [l.objectives![k - 1], l.objectives![k]] = [l.objectives![k], l.objectives![k - 1]]; [l.owners![k - 1], l.owners![k]] = [l.owners![k], l.owners![k - 1]]; } l.order = [...l.objectives!]; }); break; }
      case 'ly-play': this.playtest(this.layerSel); break;
      case 'exit': this.hide(); this.g.closeEditor(); break;
      case 'mclose': this.setModal(null); break;
      case 'new': this.load(blankMap('New Battlefield', 100 + Math.floor(Math.random() * 900))); break;
      case 'tmpl': { const src = MAPS[b.dataset.v!]; const nd = src ? normalizeMap(JSON.parse(JSON.stringify(src))) : null; if (nd) { nd.name = src.name + ' (edited)'; this.load(nd); } break; }
      case 'loadc': { const nd = normalizeMap(loadCustomMaps()[b.dataset.v!]); if (nd) this.load(nd); break; }
      case 'delc': deleteCustomMap(b.dataset.v!); this.g.ui.mapChanged(); this.setModal('open'); break;
      case 'imp': this.importText((this.el.querySelector('#edJson') as HTMLTextAreaElement).value); break;
      case 'copy': {
        const done = (ok: boolean) => { d.status = ok ? 'Copied to the clipboard.' : 'Clipboard is not available here — select the text and copy it.'; const m = this.el.querySelector('#edMsg'); if (m) { m.textContent = d.status; (m as HTMLElement).className = ok ? 'ed-ok' : 'ed-err'; } };
        if (navigator.clipboard) navigator.clipboard.writeText(d.exportText()).then(() => done(true), () => done(false)); else done(false);
        break;
      }
      case 'down': { const u = URL.createObjectURL(new Blob([d.exportText()], { type: 'application/json' })); const l = document.createElement('a'); l.href = u; l.download = (this.def.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'battlefield') + '.frontline.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); break; }
      case 'file': (this.el.querySelector('#edFile') as HTMLInputElement).click(); break;
    }
  }

  // ------------------------------------------------------------------ files

  importText(text: string): boolean {
    let nd: MapDef | null = null;
    try { nd = normalizeMap(JSON.parse(text)); } catch { nd = null; }
    if (!nd) { this.doc.status = 'That is not a Frontline battlefield file.'; const m = this.el.querySelector('#edMsg'); if (m) { m.textContent = this.doc.status; (m as HTMLElement).className = 'ed-err'; } return false; }
    this.load(nd);
    this.doc.status = `Imported “${nd.name}”.`;
    return true;
  }
  load(nd: MapDef) {
    this.doc.replace(nd);
    this.draft = null;
    this.playMode = nd.modes.includes(this.playMode) ? this.playMode : nd.modes[0];
    this.setModal(null);
    this.rebuild();
    this.renderAll();
  }
  save() {
    if (this.dirtyT > 0) this.rebuild();
    if (this.validation.errors.length) { this.doc.status = 'Fix the validation errors before saving.'; return false; }
    const ok = saveCustomMap(this.def);
    this.doc.status = ok ? `Saved “${this.def.name}”. It is now listed in Custom Battle.` : 'Could not save — browser storage is unavailable or full.';
    if (ok) this.g.ui.mapChanged();
    return ok;
  }
  playtest(layer = '') {
    if (this.dirtyT > 0) this.rebuild();
    if (this.validation.errors.length) { this.doc.status = 'Fix the validation errors before playing.'; return false; }
    this.hide();
    this.setModal(null);
    this.g.playtest(this.def, this.playMode, layer);
    return true;
  }
  /** layer selected in the layer panel */
  private layerSel = 'standard';
  /** A layer change: kept in the undo history but without rebuilding the battlefield, which a layer does not touch. */
  private layerEdit(fn: () => void) {
    this.doc.undoStack.push(JSON.stringify(this.def)); this.doc.undoLabels.push('layer');
    this.doc.redoStack.length = 0; this.doc.redoLabels.length = 0;
    fn();
    this.renderTop();
  }
  private editLayer(fn: (l: MapLayer) => void, quiet = false) {
    const l = this.def.layers?.find((q) => q.id === this.layerSel);
    if (!l) return;
    this.layerEdit(() => {
      fn(l);
      const c = cleanLayer(l, this.def.objectives.length);
      if (c) Object.assign(l, c);
    });
    if (!quiet) this.setModal('layers');
  }
  private layersHTML() {
    const d = this.def, all = layersFor(d), own = new Set((d.layers ?? []).map((l) => l.id)), std = new Set(standardLayers(d).map((l) => l.id));
    const l = all.find((q) => q.id === this.layerSel) ?? all[0];
    this.layerSel = l.id;
    const editable = own.has(l.id), dis = editable ? '' : 'disabled';
    const objs = l.objectives ?? d.objectives.map((_, i) => i);
    const opt = (v: string, cur: string | undefined, label: string) => `<option value="${v}" ${v === (cur ?? '') ? 'selected' : ''}>${label}</option>`;
    const sideName = (o: number) => (o === 0 ? 'West holds' : o === 1 ? 'East holds' : 'Neutral');
    return `<div class="ed-row"><b style="font-size:15px;letter-spacing:.14em">LAYERS</b><span class="ed-grow"></span><button data-ed="mclose">Close</button></div>
      <p style="color:var(--dim)">A layer is one way to fight on this battlefield. Every map has the standard six, worked out from where its objectives are; layers you add here are saved with the map. The terrain is never touched.</p>
      <div class="ed-row" style="flex-wrap:wrap;gap:4px">${all.map((q) => `<button data-ed="ly-pick" data-v="${q.id}" class="${q.id === l.id ? 'on' : ''}">${own.has(q.id) ? '✎ ' : ''}${q.name.replace(/</g, '')}${std.has(q.id) && own.has(q.id) ? ' (changed)' : ''}</button>`).join('')}</div>
      <div class="ed-row" style="margin:8px 0"><button data-ed="ly-new">＋ New layer</button><button data-ed="ly-copy">Copy this layer to edit</button>${editable ? '<button data-ed="ly-del">Delete</button>' : ''}<span class="ed-grow"></span><button data-ed="ly-play" class="on" title="Playtest with this layer and the mode chosen in the top bar">Playtest this layer</button></div>
      <div class="ed-row" style="align-items:flex-start;gap:12px"><img alt="" style="width:170px;height:170px;border:1px solid var(--line)" src="${layerPreview(null, d, l, 170)}">
      <div class="ed-layer-options">${editable ? '' : '<p style="color:var(--amber)">A standard layer: copy it to make changes.</p>'}
        <label class="ed-f">Name <input data-ly="name" value="${l.name.replace(/"/g, '')}" ${dis} maxlength="32"></label>
        <label class="ed-f">Description <input data-ly="desc" value="${l.desc.replace(/"/g, '')}" ${dis} maxlength="160"></label>
        <label class="ed-f">Tickets <select data-ly="tickets" ${dis}>${[0.5, 0.75, 1, 1.25, 1.5, 2].map((t) => `<option value="${t}" ${(l.tickets ?? 1) === t ? 'selected' : ''}>× ${t}</option>`).join('')}</select></label>
        <label class="ed-f">Vehicles <select data-ly="vehicles" ${dis}>${opt('', l.vehicles, 'As the battle settings')}${opt('none', l.vehicles, 'None')}${opt('light', l.vehicles, 'Light (no armour)')}${opt('standard', l.vehicles, 'Standard')}${opt('heavy', l.vehicles, 'Heavy')}</select></label>
        <label class="ed-f">Time <select data-ly="time" ${dis}>${opt('', l.time, 'As chosen')}${['morning', 'afternoon', 'sunset', 'night'].map((t) => opt(t, l.time, t)).join('')}</select></label>
        <label class="ed-f">Weather <select data-ly="weather" ${dis}>${opt('', l.weather, 'As chosen')}${d.weather.allowed.map((t) => opt(t, l.weather, t)).join('')}</select></label>
        <label class="ed-f">Suggested battlegroups <select data-ly="bg0" ${dis}>${BATTLEGROUP_IDS.map((b) => opt(b, l.battlegroups?.[0] ?? 'combined', (['West', 'East'][0]) + ': ' + bgLabel(b))).join('')}</select><select data-ly="bg1" ${dis}>${BATTLEGROUP_IDS.map((b) => opt(b, l.battlegroups?.[1] ?? 'combined', (['West', 'East'][1]) + ': ' + bgLabel(b))).join('')}</select></label>
        <label class="ed-f"><input type="checkbox" data-ly="swap" ${l.swap ? 'checked' : ''} ${dis}> Sides start at each other's headquarters</label>
        <label class="ed-f"><input type="checkbox" data-ly="events" ${l.events === false ? '' : 'checked'} ${dis}> Battle events</label>
        <div class="ed-f">Modes ${d.modes.map((md) => `<label style="margin-right:8px"><input type="checkbox" data-ly="mode:${md}" ${!l.modes || l.modes.includes(md as GameMode) ? 'checked' : ''} ${dis}> ${MODES[md as GameMode]?.name ?? md}</label>`).join('')}</div>
      </div></div>
      <h4>Objectives <span style="color:var(--dim);font-weight:400">in capture order · click the owner to change who holds it at the start</span></h4>
      ${objs.map((i, k) => `<div class="ed-row"><b style="width:22px">${d.objectives[i]?.id ?? '?'}</b><span class="ed-grow">${(d.objectives[i]?.name ?? '').replace(/</g, '')}</span><button data-ed="ly-own" data-v="${i}" ${dis}>${sideName(l.owners?.[k] ?? -1)}</button><button data-ed="ly-up" data-v="${i}" ${dis || (k === 0 ? 'disabled' : '')}>↑</button><button data-ed="ly-obj" data-v="${i}" ${dis}>Leave out</button></div>`).join('')}
      ${d.objectives.map((o, i) => (objs.includes(i) ? '' : `<div class="ed-row" style="opacity:.6"><b style="width:22px">${o.id}</b><span class="ed-grow">${o.name.replace(/</g, '')} · not in play</span><button data-ed="ly-obj" data-v="${i}" ${dis}>Add</button></div>`)).join('')}`;
  }

  private setModal(kind: string | null) {
    const changed = this.modal !== kind;
    this.modal = kind;
    const m = this.el.querySelector('#edModal')!;
    if (changed) m.scrollTop = 0;
    m.classList.toggle('show', !!kind);
    if (kind === 'open') {
      const saved = loadCustomMaps(), customs = Object.keys(saved);
      // small rendered picture of each battlefield, drawn from its definition
      const thumb = (def: MapDef | undefined, key: string) => { try { clearPreview(key); const nd = def ? normalizeMap(JSON.parse(JSON.stringify(def))) : null; return nd ? mapPreview(nd, key, 118) : ''; } catch { return ''; } };
      m.innerHTML = `<div class="ed-row"><b style="font-size:15px;letter-spacing:.14em">OPEN / NEW</b><span class="ed-grow"></span><button data-ed="mclose">Close</button></div><h4>Start fresh</h4><button data-ed="new">New blank battlefield</button>
        <h4>Start from a built-in battlefield</h4><div class="ed-thumbs">${MAP_IDS.map(id=>MAPS[id]).map((x) => `<button class="ed-thumb" data-ed="tmpl" data-v="${x.id}"><img alt="" src="${mapPreview(x, x.id, 132)}">${esc(x.name)}</button>`).join('')}</div>
        <h4>Saved in this browser</h4>${customs.length ? `<div class="ed-thumbs">${customs.map((c) => `<div class="ed-thumb ed-p" style="position:static"><img alt="" src="${thumb(saved[c], 'ed:' + c)}"><b>${esc(c)}</b><span><button data-ed="loadc" data-v="${esc(c)}">Open</button><button data-ed="delc" data-v="${esc(c)}">Delete</button></span></div>`).join('')}</div>` : '<div style="color:var(--dim)">Nothing saved yet.</div>'}
        <p style="color:var(--dim)">Opening another battlefield can be undone with Ctrl+Z.</p>`;
    } else if (kind === 'layers') {
      m.innerHTML = this.layersHTML();
    } else if (kind === 'io') {
      m.innerHTML = `<div class="ed-row"><b style="font-size:15px;letter-spacing:.14em">IMPORT / EXPORT</b><span class="ed-grow"></span><button data-ed="mclose">Close</button></div>
        <p style="color:var(--dim)">This is the whole battlefield as JSON. Copy or download it to share. To import, paste a battlefield here or choose a file.</p>
        <textarea id="edJson" spellcheck="false">${esc(this.doc.exportText())}</textarea><input type="file" id="edFile" accept=".json,application/json" style="display:none">
        <div class="ed-row" style="margin-top:8px"><button data-ed="copy">Copy</button><button data-ed="down">Download file</button><span class="ed-grow"></span><button data-ed="file">Choose file…</button><button data-ed="imp" class="on">Import text</button></div><div id="edMsg" class="ed-err"></div>`;
    }
  }
}
