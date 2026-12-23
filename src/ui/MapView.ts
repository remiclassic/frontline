import { Terrain } from '../world/Terrain';
import { drawTrail } from './Trail';
import { NavGrid } from '../world/NavGrid';
import { MAP, MAP_HALF, ROADS, HQ, BRIDGE, TRENCHES, survey } from '../world/Layout';
import { GRID_N, type Match, type SpawnPoint, type Mark, type Fob } from '../sim/Match';
import type { Vehicle } from '../sim/Vehicle';
import type { Soldier } from '../sim/Soldier';
import { SQUAD_KINDS, WARD, WEAPONS } from '../config';
import { fieldColor } from '../sim/FieldCaches';
import { cellCentre, canTake, ironTarget, TERR_CELL } from '../sim/Modes';
import { huntPin, valleyPins, mountainPins } from './HuntHUD';
import { frontierPins } from './FrontierHUD';
import { dawnGatePin, nightTrialPin } from './ZombieHUD';
import { ironPins } from './IronHUD';

export const COL = { friend: '#5aa9e6', enemy: '#f0604d', neutral: '#d9d8d0', squad: '#86e07f', amber: '#f2b33d' };
const BASE = 840;

/** An orange flame and an ice-blue bell read at minimap size. The tactical
 * map also names each pickup and counts down until the case reopens. */
export function drawCaches(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Y:(z:number)=>number,u:number,mini=false) {
  if(!m.caches?.length)return;
  ctx.save();
  for(const c of m.caches){
    const wait=Math.ceil(c.readyAt-m.time);
    const px=X(c.x),py=Y(c.z);
    if((mini && wait>0) || px<0 || py<0 || px>ctx.canvas.width || py>ctx.canvas.height)continue;
    const hot=c.id==='emberwake', color=wait>0?'#b6bbb8':fieldColor[c.id];
    // At overview zoom the flag can be wider than the distance to its
    // supply case. Point back to the precise spot without hiding the flag.
    let x=px,y=py;
    for(const o of m.objectives){
      const dx=x-X(o.def.x),dy=y-Y(o.def.z),d=Math.hypot(dx,dy);
      if(d>u*(mini?17:52) || !m.known(o,m.player.team))continue;
      if(mini){
        if(d>0){x+=dx*(17*u/d-1);y+=dy*(17*u/d-1);}
      }else{
        x=X(o.def.x)+(dx>0?1:-1)*Math.max(Math.abs(dx),26*u);
        y=Math.min(py,Y(o.def.z)-15*u);
      }
      if(x===px && y===py)break;
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);
      ctx.lineWidth=u;ctx.strokeStyle=color;ctx.stroke();
      break;
    }
    ctx.save();ctx.translate(x,y);ctx.scale(u,u);
    ctx.lineWidth=1.4;ctx.strokeStyle=color;ctx.fillStyle='#1c1916';
    ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=color;ctx.beginPath();
    if(hot){
      ctx.moveTo(0,-6);ctx.bezierCurveTo(7,1,4,5,0,5);ctx.bezierCurveTo(-5,5,-5,1,-3,-2);
      ctx.lineTo(-2,0);ctx.closePath();
    }else{
      ctx.moveTo(-5,2);ctx.lineTo(-3,0);ctx.bezierCurveTo(-3,-7,3,-7,3,0);
      ctx.lineTo(5,2);ctx.closePath();ctx.fillRect(-1,3,2,2);
    }
    ctx.fill();
    if(!mini){
      const label=WEAPONS[c.id].name+(wait>0?' · '+wait+'s':'');
      ctx.font='700 10px Bahnschrift, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.strokeStyle='#151315';ctx.lineWidth=3;
      ctx.strokeText(label,0,-15);ctx.fillText(label,0,-15);
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Draw the actual remaining stone on both maps. A broken panel leaves
 * a gap in the line. Gold diamonds turn into green crossing bars. */
export function drawCurtains(ctx:CanvasRenderingContext2D,m:Match,X:(x:number)=>number,Z:(z:number)=>number,k:number,u=1,mini=false) {
  if(!m.curtains.lines.length)return;
  ctx.save();
  for (const {gate,walls} of m.curtains.lines) {
    const x=X(gate.x), w=Math.max(2.2*k,2*u);
    if (x < -w-8 || x>ctx.canvas.width+w+8) continue;
    ctx.fillStyle='#24212ae0';
    for (const b of walls) if(b.stage!==3) ctx.fillRect(x-w/2,Z(b.z-b.w/2),w,b.w*k+.4);
    const crossing=(z:number)=>{
      ctx.fillStyle='#162a20';
      ctx.fillRect(x-6*u,z-2.5*u,12*u,5*u);
      ctx.fillStyle='#92f1b5';
      ctx.fillRect(x-5*u,z-u,10*u,2*u);
    };
    for (const b of walls) {
      const y=Z(b.z);
      if (b.stage===3) crossing(y);
      if (b.stage!==2 || m.battle.destruction===false) continue;
      const r=5*u;
      ctx.fillStyle='#ffcc56';ctx.strokeStyle='#462519';ctx.lineWidth=1.6*u;
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    if(gate.stage===3) crossing(Z(gate.z));
    else if (mini) {
      ctx.fillStyle='#321b0e';ctx.fillRect(x-4*u,Z(gate.z)-4*u,8*u,8*u);
      ctx.fillStyle='#ffbc5a';ctx.fillRect(x-2*u,Z(gate.z)-3*u,4*u,6*u);
    }
  }
  ctx.restore();
}

/** Pre-render the static tactical map: terrain, roads, structures and grid. */
export function buildMapBase(terrain: Terrain, nav: NavGrid): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = BASE;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(terrain.renderMap(420), 0, 0, BASE, BASE);
  const k = BASE / (MAP_HALF * 2);
  const p = (v: number) => (v + MAP_HALF) * k;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? 'rgba(226,208,160,0.85)' : 'rgba(40,34,24,0.45)';
    ctx.lineWidth = pass ? 2.4 : 4.6;
    for (const r of ROADS) {
      ctx.beginPath();
      r.forEach((q, i) => (i ? ctx.lineTo(p(q[0]), p(q[1])) : ctx.moveTo(p(q[0]), p(q[1]))));
      ctx.stroke();
    }
  }
  if(survey) {
    for(const pit of survey.pits) {
      ctx.beginPath();ctx.arc(p(pit.x),p(pit.z),pit.r*k*.85,0,2*Math.PI);
      ctx.fillStyle='#24170d85';ctx.fill();ctx.strokeStyle='#b1885e';ctx.lineWidth=1.4;ctx.stroke();
    }
    for(const [width,color] of [[5.2,'#412313'],[3.2,'#a77648'],[1.6,'#ffda9b']] as const) {
      ctx.strokeStyle=color;ctx.lineWidth=width*k;
      ctx.setLineDash(width===1.6?[1.5*k,.85*k]:[]);
      for(const trench of TRENCHES){
        ctx.beginPath();
        trench.forEach(([x,z],i)=>i?ctx.lineTo(p(x),p(z)):ctx.moveTo(p(x),p(z)));
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#cfc8b4';
  if (BRIDGE.on) ctx.fillRect(p(BRIDGE.x - BRIDGE.half), p(BRIDGE.z - BRIDGE.halfW), BRIDGE.half * 2 * k, BRIDGE.halfW * 2 * k);
  for (const f of nav.footprints) {
    ctx.save();
    ctx.translate(p(f[0]), p(f[1]));
    ctx.rotate(-f[4]);
    ctx.fillStyle = 'rgba(28,31,34,0.9)';
    ctx.fillRect(-f[2] * k, -f[3] * k, f[2] * 2 * k, f[3] * 2 * k);
    ctx.strokeStyle = 'rgba(230,225,210,0.5)'; ctx.lineWidth = 0.8;
    ctx.strokeRect(-f[2] * k, -f[3] * k, f[2] * 2 * k, f[3] * 2 * k);
    ctx.restore();
  }
  // vignette
  const g = ctx.createRadialGradient(BASE / 2, BASE / 2, BASE * 0.35, BASE / 2, BASE / 2, BASE * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, BASE, BASE);
  return cv;
}

/**
 * Territory Control regions: a light wash in the owner's colour, hatched when cut off from headquarters, a bar for a
 * region changing hands and a dashed outline where your side can attack next.
 */
export function drawTerritory(ctx: CanvasRenderingContext2D, m: Match, pt: number, X: (x: number) => number, Y: (z: number) => number, cell: number, labels: boolean, u = 1) {
  const T = m.territory!;
  ctx.save();
  for (let c = 0; c < T.own.length; c++) {
    const [cx, cz] = cellCentre(c), x = X(cx) - cell / 2, y = Y(cz) - cell / 2, own = T.own[c];
    const col = own < 0 ? null : own === pt ? COL.friend : COL.enemy;
    if (col) { ctx.fillStyle = col + '2a'; ctx.fillRect(x, y, cell, cell); }
    if (own >= 0 && !(T.linked[c] & (1 << own))) {
      ctx.strokeStyle = (col ?? '#ffffff') + '66'; ctx.lineWidth = 1; ctx.beginPath();
      for (let k = -cell; k < cell; k += 8 * u) { ctx.moveTo(x + Math.max(0, k), y + Math.max(0, -k)); ctx.lineTo(x + Math.min(cell, cell + k), y + Math.min(cell, cell - k)); }
      ctx.stroke();
    }
    if (canTake(m, c, pt)) { ctx.strokeStyle = COL.amber; ctx.setLineDash([4 * u, 4 * u]); ctx.lineWidth = 1.2 * u; ctx.strokeRect(x + 2 * u, y + 2 * u, cell - 4 * u, cell - 4 * u); ctx.setLineDash([]); }
    const p = T.prog[c], full = own === 0 ? p <= -0.999 : own === 1 ? p >= 0.999 : Math.abs(p) < 0.001;
    if (!full) {
      const side = p < 0 ? 0 : 1, w = Math.abs(p) * (cell - 12 * u);
      ctx.fillStyle = 'rgba(8,11,13,0.7)'; ctx.fillRect(x + 6 * u, y + cell - 11 * u, cell - 12 * u, 5 * u);
      ctx.fillStyle = side === pt ? COL.friend : COL.enemy; ctx.fillRect(x + 6 * u, y + cell - 11 * u, w, 5 * u);
    }
    if (labels && own >= 0) { ctx.fillStyle = (col ?? '#fff') + 'aa'; ctx.font = `700 ${9 * u}px Bahnschrift, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(own === pt ? 'OURS' : 'THEIRS', x + 5 * u, y + 5 * u); }
  }
  ctx.restore();
}

/** One glyph per kind of report, used wherever marks are named in text. */
export const MARK_GLYPH: Record<string, string> = { infantry: '◆', vehicle: '■', outpost: '⌂', ping: '▼', order: '➤', note: '✎' };

/** Draw a team report on a map canvas: outlined shapes that differ by kind, fading as the report gets old. */
export function drawMark(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, u: number, col: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, alpha));
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6 * u;
  const r = 5.5 * u;
  ctx.beginPath();
  if (kind === 'infantry') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke(); ctx.fillRect(x - u, y - u, 2 * u, 2 * u); }
  else if (kind === 'vehicle') { ctx.rect(x - r, y - r * 0.75, r * 2, r * 1.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  else if (kind === 'outpost') { ctx.moveTo(x - r, y + r * 0.8); ctx.lineTo(x - r, y - r * 0.2); ctx.lineTo(x, y - r); ctx.lineTo(x + r, y - r * 0.2); ctx.lineTo(x + r, y + r * 0.8); ctx.closePath(); ctx.stroke(); }
  else if (kind === 'order') { ctx.arc(x, y, r, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x, y + r * 0.5); ctx.stroke(); }
  else if (kind === 'note') { ctx.rect(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r * 0.35, y - r * 0.2); ctx.lineTo(x + r * 0.35, y - r * 0.2); ctx.moveTo(x - r * 0.35, y + r * 0.2); ctx.lineTo(x + r * 0.2, y + r * 0.2); ctx.stroke(); }
  else { ctx.moveTo(x - r * 0.8, y - r); ctx.lineTo(x + r * 0.8, y - r); ctx.lineTo(x, y + r * 0.6); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

/** Height picture of the map: a light tint by altitude and a contour line every five metres. Built once per map, on demand. */
export function buildElevation(terrain: Terrain): HTMLCanvasElement {
  const N = 300, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const ctx = cv.getContext('2d')!, img = ctx.createImageData(N, N), h = new Float32Array(N * N);
  let lo = 1e9, hi = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = terrain.heightAt(-MAP_HALF + ((i + 0.5) / N) * MAP_HALF * 2, -MAP_HALF + ((j + 0.5) / N) * MAP_HALF * 2);
    h[j * N + i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
  }
  const span = Math.max(1, hi - Math.max(0, lo));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = h[j * N + i], k = (j * N + i) * 4;
    const c = Math.floor(v / 5), line = v > 0 && ((i + 1 < N && Math.floor(h[j * N + i + 1] / 5) !== c) || (j + 1 < N && Math.floor(h[(j + 1) * N + i] / 5) !== c));
    const bold = line && (c % 4 === 0 || (i + 1 < N && Math.floor(h[j * N + i + 1] / 5) % 4 === 0 && Math.floor(h[j * N + i + 1] / 5) !== c));
    const f = Math.max(0, Math.min(1, v / span));
    if (line) { img.data[k] = 30; img.data[k + 1] = 22; img.data[k + 2] = 12; img.data[k + 3] = bold ? 200 : 110; }
    else if (v > 0) { img.data[k] = 255; img.data[k + 1] = 236 - f * 90; img.data[k + 2] = 190 - f * 150; img.data[k + 3] = f * 95; }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** What the map shows. One set of switches is shared by the tactical map, the deployment map and the command post. */
export interface MapFilters { units: boolean; vehicles: boolean; objectives: boolean; supply: boolean; marks: boolean; grid: boolean; elevation: boolean; orders: boolean; }
export const MAP_FILTERS: MapFilters = { units: true, vehicles: true, objectives: true, supply: true, marks: true, grid: true, elevation: false, orders: true };
export const FILTER_NAMES: [keyof MapFilters, string][] = [['units', 'Soldiers'], ['vehicles', 'Vehicles'], ['objectives', 'Objectives'], ['supply', 'Supply'], ['marks', 'Reports'], ['orders', 'Orders'], ['grid', 'Grid'], ['elevation', 'Elevation']];
/** The legend: every symbol the map uses, with the shape described in words so that colour is never the only cue. */
export const LEGEND: [string, string, string][] = [
  ['◆', 'amber', 'Cracked wall · green bar marks an open passage'],
  ['●', 'friend', 'Friendly soldier (green: your squad)'], ['✚', 'friend', 'Friendly soldier down'], ['▮', 'friend', 'Friendly vehicle (pale: empty)'],
  ['◆', 'enemy', 'Enemy soldier, seen or reported'], ['■', 'enemy', 'Enemy vehicle, reported'], ['⌂', 'enemy', 'Enemy outpost, reported'],
  ['▼', 'amber', 'Marked position'], ['✎', 'amber', 'Note you placed'], ['◇', 'amber', 'Event or convoy'],
  ['OP', 'friend', 'Forward camp and its supplies'], ['◇', 'squad', 'Ward turret · ring shows guarding range'], ['R', 'squad', 'Squad rally point'], ['HQ', 'friend', 'Headquarters'],
  ['Ⓐ', 'neutral', 'Objective: ring colour is the owner, arc is capture progress'], ['┄', 'squad', 'Order: solid from you, dashed from the planner'],
];

export interface MapOpts { spawns?: SpawnPoint[]; selected?: string; /** command post: every squad is labelled and its orders are drawn */ command?: boolean; selSquad?: number; selVehicle?: Vehicle | null; }
export interface MapHit { x: number; z: number; obj: number; squad: number; vehicle: Vehicle | null; mark: Mark | null; fob: Fob | null; spawn: string; }

/** Interactive tactical map: the deployment screen, the in-game overlay and the command post all draw through this. */
export class MapView {
  trail?: number[];
  onPick: (kind: 'spawn' | 'obj', key: string, idx: number) => void = () => {};
  /** a click that was not on a spawn or (outside command mode) an objective, or any right click */
  onContext: (hit: MapHit, e: MouseEvent, right: boolean) => void = () => {};
  /** provides the elevation picture when the filter is on */
  elevation: (() => HTMLCanvasElement | null) | null = null;
  filters: MapFilters = MAP_FILTERS;
  zoom = 1; cx = 0; cz = 0;
  private size = 600;
  private m: Match | null = null;
  private opts: MapOpts = {};
  private hover = '';
  private drag: { x: number; y: number; cx: number; cz: number; moved: boolean } | null = null;

  private readonly columns?: HTMLElement;
  constructor(public canvas: HTMLCanvasElement, public base: HTMLCanvasElement, signal?:AbortSignal) {
    if(canvas.id==='depMap'){
      this.columns=document.getElementById('depColumns')??undefined;
      if(this.columns)for(let i=0;i<GRID_N;i++){
        const label=document.createElement('span');
        label.textContent='ABCDEF'[i];
        this.columns.append(label);
      }
    }
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      if (e.pointerType === 'touch') canvas.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, y: e.clientY, cx: this.cx, cz: this.cz, moved: false }; });
    canvas.addEventListener('pointercancel', () => { this.drag = null; });
    window.addEventListener('pointerup', (e) => {
      const drag = this.drag;
      if (e.isPrimary) setTimeout(() => { if (this.drag === drag) this.drag = null; }, 0);
    },{signal});
    canvas.addEventListener('pointermove', (e) => {
      if (!e.isPrimary) return;
      const d = this.drag;
      if (d && (e.buttons & 5)) {
        if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 5) d.moved = true;
        if (d.moved && this.zoom > 1) {
          const r = this.canvas.getBoundingClientRect(), w = (MAP_HALF * 2) / this.zoom;
          this.cx = d.cx - ((e.clientX - d.x) / r.width) * w; this.cz = d.cz - ((e.clientY - d.y) / r.height) * w;
          this.clampView(); canvas.style.cursor = 'grabbing';
          return;
        }
      }
      const h = this.hit(e);
      this.hover = h ? (h.spawn || (h.obj >= 0 ? 'o' + h.obj : h.squad >= 0 ? 's' + h.squad : '')) : '';
      canvas.style.cursor = this.hover ? 'pointer' : 'crosshair';
    });
    canvas.addEventListener('click', (e) => {
      if (this.drag?.moved) return;
      const h = this.hit(e);
      if (!h) return;
      if (h.spawn) this.onPick('spawn', h.spawn, h.obj);
      else if (h.obj >= 0 && !this.opts.command && !this.opts.spawns) this.onPick('obj', 'o' + h.obj, h.obj);
      else this.onContext(h, e, false);
    });
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); const h = this.hit(e); if (h) this.onContext(h, e, true); });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e); }, { passive: false });
    canvas.addEventListener('dblclick', () => this.resetView());
    canvas.addEventListener('mouseleave', () => { this.hover = ''; });
  }

  resetView() { this.zoom = MAP?.skyfall ? 2.4 : 1; this.cx = 0; this.cz = 0; }
  private clampView() { const lim = MAP_HALF - MAP_HALF / this.zoom; this.cx = Math.max(-lim, Math.min(lim, this.cx)); this.cz = Math.max(-lim, Math.min(lim, this.cz)); }
  /** Zoom by a factor, keeping the point under the cursor (or the centre) where it is. */
  zoomAt(f: number, e?: MouseEvent) {
    const z0 = this.zoom, z1 = Math.max(1, Math.min(6, z0 * f));
    if (z1 === z0) return;
    if (e) { const [wx, wz] = this.toWorld(e); this.cx = wx - (wx - this.cx) * (z0 / z1); this.cz = wz - (wz - this.cz) * (z0 / z1); }
    this.zoom = z1; if (z1 === 1) { this.cx = 0; this.cz = 0; }
    this.clampView();
  }
  /** Centre the view on a place (used by "show on map" links). */
  focus(x: number, z: number, zoom = Math.max(this.zoom, 2.5)) { this.zoom = zoom; this.cx = x; this.cz = z; this.clampView(); }
  toWorld(e: MouseEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect(), w = (MAP_HALF * 2) / this.zoom;
    return [this.cx + ((e.clientX - r.left) / r.width - 0.5) * w, this.cz + ((e.clientY - r.top) / r.height - 0.5) * w];
  }

  /** What is under the cursor. Distances are in screen terms, so small symbols stay easy to hit at any zoom. */
  hit(e: MouseEvent): MapHit | null {
    const m = this.m;
    if (!m) return null;
    const [x, z] = this.toWorld(e), r = this.canvas.getBoundingClientRect();
    const px = (MAP_HALF * 2) / this.zoom / r.width; // world metres per screen pixel
    const h: MapHit = { x, z, obj: -1, squad: -1, vehicle: null, mark: null, fob: null, spawn: '' };
    const pt = m.player.team;
    if (this.opts.spawns) { let bd = 26 * px; for (const s of this.opts.spawns) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; h.spawn = s.key; h.obj = s.obj; } } if (h.spawn) return h; h.obj = -1; }
    let bd = 13 * px;
    if (this.filters.marks) for (const q of m.marks) { if (q.team !== pt || q.kind === 'order') continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; h.mark = q; } }
    if (this.opts.command) {
      bd = 20 * px;
      for (const q of m.squads[pt]) { const s = m.squadSummary(pt, q.idx); if (!s.size) continue; const d = Math.hypot(s.x - x, s.z - 18 * px - z); if (d < bd) { bd = d; h.squad = q.idx; } }
      bd = 11 * px;
      for (const v of m.vehicles) { if (!v.alive || v.home.team !== pt) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d < bd) { bd = d; h.vehicle = v; } }
    }
    for (const f of m.fobs) if (f.team === pt && Math.hypot(f.x - x, f.z - z) < 14 * px) h.fob = f;
    bd = 1e9;
    for (const o of m.objectives) { if (!m.known(o, pt)) continue; const d = Math.hypot(o.def.x - x, o.def.z - z); if (d < Math.max(o.def.r, 16 * px) && d < bd) { bd = d; h.obj = o.idx; } }
    return h;
  }

  fit() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const s = Math.max(200, Math.round(Math.min(r.width, r.height) * dpr));
    if (this.canvas.width !== s) { this.canvas.width = this.canvas.height = s; }
    this.size = s;
  }

  draw(m: Match, opts: MapOpts = {}) {
    this.m = m; this.opts = opts;
    this.fit();
    const F = this.filters, Z = this.zoom;
    const ctx = this.canvas.getContext('2d')!, S = this.size, k = (S / (MAP_HALF * 2)) * Z, u = S / 600;
    const X = (x: number) => (x - this.cx) * k + S / 2, Y = (z: number) => (z - this.cz) * k + S / 2;
    const seen = (x: number, y: number, pad = 20 * u) => x > -pad && y > -pad && x < S + pad && y < S + pad;
    const pt = m.player.team, t = m.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0f12'; ctx.fillRect(0, 0, S, S);
    // the visible part of the pre-rendered ground
    const B = this.base.width, bw = B / Z, bx = ((this.cx + MAP_HALF) / (MAP_HALF * 2)) * B - bw / 2, by = ((this.cz + MAP_HALF) / (MAP_HALF * 2)) * B - bw / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.base, bx, by, bw, bw, 0, 0, S, S);
    if (F.elevation) { const el = this.elevation?.(); if (el) { const E = el.width, ew = E / Z; ctx.drawImage(el, ((this.cx + MAP_HALF) / (MAP_HALF * 2)) * E - ew / 2, ((this.cz + MAP_HALF) / (MAP_HALF * 2)) * E - ew / 2, ew, ew, 0, 0, S, S); } }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const font = (px: number, w = 700) => { ctx.font = `${w} ${px * u}px Bahnschrift, "Segoe UI", sans-serif`; };
    const tcol = (owner: number) => (owner < 0 ? COL.neutral : owner === pt ? COL.friend : COL.enemy);

    // coordinate grid: 100 m squares lettered west to east and numbered north to south, with a keypad inside each when zoomed in
    const outside = this.columns && this.columns.offsetHeight>0;
    if(this.columns)this.columns.style.visibility=F.grid?'visible':'hidden';
    if (F.grid) {
      const cell = (MAP_HALF * 2) / GRID_N;
      if (Z >= 2) {
        ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 1; i < GRID_N * 3; i++) { if (i % 3 === 0) continue; const q = Math.round(X(-MAP_HALF + (i * cell) / 3)) + 0.5, r = Math.round(Y(-MAP_HALF + (i * cell) / 3)) + 0.5; ctx.moveTo(q, 0); ctx.lineTo(q, S); ctx.moveTo(0, r); ctx.lineTo(S, r); }
        ctx.stroke();
        if (Z >= 3) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; font(9, 600); for (let i = 0; i < GRID_N * 3; i++) for (let j = 0; j < GRID_N * 3; j++) { const x = X(-MAP_HALF + ((i + 0.5) * cell) / 3), y = Y(-MAP_HALF + ((j + 0.5) * cell) / 3); if (seen(x, y)) ctx.fillText(String((2 - (j % 3)) * 3 + (i % 3) + 1), x, y); } }
      }
      ctx.strokeStyle = outside?'rgba(255,243,210,.46)':'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < GRID_N; i++) { const q = Math.round(X(-MAP_HALF + i * cell)) + 0.5, r = Math.round(Y(-MAP_HALF + i * cell)) + 0.5; ctx.moveTo(q, 0); ctx.lineTo(q, S); ctx.moveTo(0, r); ctx.lineTo(S, r); }
      ctx.stroke();
      font(11, 700);
      for (let i = 0; i < GRID_N; i++) {
        const x = X(-MAP_HALF + (i + 0.5) * cell), y = Y(-MAP_HALF + (i + 0.5) * cell);
        if(outside){
          const label=this.columns!.children[i] as HTMLElement;
          label.style.left=(100*x/S)+'%';
          label.hidden=x<=0||x>=S;
        }
        ctx.fillStyle = outside?'#11263be0':'rgba(8,11,13,0.6)'; if (!outside && x > 0 && x < S) ctx.fillRect(x - 9 * u, 2 * u, 18 * u, 15 * u); if (y > 0 && y < S) ctx.fillRect(2 * u, y - 8 * u, 16 * u, 16 * u);
        ctx.fillStyle = outside?'#ffeacd':'rgba(255,255,255,0.75)'; if (!outside && x > 0 && x < S) ctx.fillText('ABCDEF'[i], x, 10 * u); if (y > 0 && y < S) ctx.fillText(String(i + 1), 10 * u, y + 0.5 * u);
      }
    }

    if (F.objectives && MAP.skyfall && Z>=2) {
      ctx.save();
      font(12);
      ctx.lineJoin='round';
      ctx.lineWidth=3.6*u;
      ctx.strokeStyle='#19232de0';
      ctx.fillStyle='#fff0cc';
      for(const [name,x,z] of MAP.skyfall.callouts){
        ctx.strokeText(name,X(x),Y(z));
        ctx.fillText(name,X(x),Y(z));
      }
      ctx.restore();
    }
    if (m.territory) drawTerritory(ctx, m, pt, X, Y, k * TERR_CELL, true, u);
    // HQs
    if(!m.zombies)for (let i = 0; i < 2; i++) {
      const x = X(HQ[i].x), y = Y(HQ[i].z);
      if (!seen(x, y)) continue;
      ctx.fillStyle = 'rgba(10,14,18,0.8)'; ctx.strokeStyle = tcol(i); ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.rect(x - 13 * u, y - 9 * u, 26 * u, 18 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tcol(i); font(11);
      ctx.fillText('HQ', x, y + 0.5 * u);
    }
    if (BRIDGE.on && m.dyn.sections.some(b=>b.kind==='span' && b.stage===3)) {
      const x=X(BRIDGE.x), y=Y(BRIDGE.z);
      if(seen(x,y,18*u)) {
        ctx.fillStyle='#972f24'; ctx.fillRect(x-19*u,y+16*u,38*u,14*u);
        ctx.fillStyle='#fff'; font(9); ctx.fillText('CLOSED',x,y+23*u);
      }
    }
    drawCurtains(ctx,m,X,Y,k,u);
    // Local breach markers stay off the overview and refresh with each section.
    if(F.objectives && Z>=2)for(const part of m.dyn.sections){
      if(part.curtain || part.stage!==3 || (part.kind!=='house'&&part.kind!=='rampart'))continue;
      const x=X(part.x),y=Y(part.z);
      if(!seen(x,y))continue;
      ctx.save();
      ctx.translate(x,y);ctx.rotate(-part.yaw);
      ctx.fillStyle='#20251f';ctx.fillRect(-6*u,-3*u,12*u,6*u);
      ctx.fillStyle='#f8ce76';
      for(const side of [-1,1])ctx.fillRect((side*4-1)*u,-2*u,2*u,4*u);
      ctx.fillStyle='#b6f0bb';ctx.fillRect(-u,-4*u,2*u,8*u);
      ctx.restore();
    }
    if(F.objectives)for(const deck of m.dyn.bridges){
      const x=X(deck.x),y=Y(deck.z);
      if(!seen(x,y))continue;
      ctx.fillStyle='#1c1d1b';ctx.fillRect(x-16*u,y-7*u,32*u,14*u);
      ctx.fillStyle=deck.down?'#93e4a1':'#ffbf63';font(9);
      ctx.fillText(deck.down?'OPEN':'GATE',x,y);
    }
    for(const fire of m.smokes) if(fire.closure){
      const x=X(fire.x), y=Y(fire.z);
      if(!seen(x,y,10*u)) continue;
      ctx.fillStyle='#b34318'; ctx.beginPath(); ctx.arc(x,y,Math.max(6*u,fire.r*k),0,6.283); ctx.fill();
      ctx.fillStyle='#fff4c4'; font(11); ctx.fillText('!',x,y);
    }
    if(this.trail)drawTrail(ctx,this.trail,X,Y,u);
    const reach = m.battle.map==='titans-reach' ? m.colossus : undefined;
    const current = reach ? ironTarget(m,pt) : -1;
    const labelScale=Math.max(.83,u);
    const sectorNames:{x:number;y:number;name:string;active:boolean}[]=[];
    // objectives
    if (F.objectives) for (const o of m.objectives) {
      if (!m.known(o, pt)) continue;
      const x = X(o.def.x), y = Y(o.def.z), c = tcol(o.owner);
      if (!seen(x, y, o.def.r * k + 30 * u)) continue;
      ctx.beginPath(); ctx.arc(x, y, o.def.r * k, 0, 6.283);
      ctx.fillStyle = c + '2e'; ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 1.5 * u;
      if (o.contested) ctx.setLineDash([5 * u, 4 * u]);
      ctx.stroke(); ctx.setLineDash([]);
      const prog = Math.abs(o.control);
      if (prog > 0.02 && prog < 0.999) {
        ctx.beginPath(); ctx.arc(x, y, 15 * u, -Math.PI / 2, -Math.PI / 2 + prog * 6.283);
        ctx.strokeStyle = tcol(o.control < 0 ? 0 : 1); ctx.lineWidth = 3 * u; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x, y, 11 * u, 0, 6.283);
      ctx.fillStyle = 'rgba(10,14,18,0.88)'; ctx.fill();
      ctx.strokeStyle = this.hover === 'o' + o.idx ? '#ffffff' : c; ctx.lineWidth = (o.contested && Math.sin(t * 8) > 0 ? 3 : 1.6) * u; ctx.stroke();
      // the owner is also a shape inside the ring, not only a colour: ours a filled bar below, theirs a bar above
      if (o.owner >= 0) { ctx.fillStyle = c; ctx.fillRect(x - 6 * u, y + (o.owner === pt ? 7.5 : -9.5) * u, 12 * u, 2 * u); }
      ctx.fillStyle = c; font(13);
      ctx.fillText(o.def.id, x, y + 1 * u);
      if (reach) {
        // The entire operation occupies a thin east-west band. At overview
        // scale keep the letters and identify the live sector or pointed flag.
        if (seen(x,y,0) && (Z>=1.5 || o.idx===current || this.hover==='o'+o.idx)) {
          sectorNames.push({x,y,name:o.def.id+'  ·  '+o.def.name,active:o.idx===current});
        }
        continue;
      }
      const name=o.def.name.toUpperCase();
      ctx.save();
      ctx.font='700 '+Math.max(10,11*u)+'px "Segoe UI", sans-serif';
      ctx.lineJoin='round';
      ctx.lineWidth=Math.max(2,2.4*u);
      ctx.strokeStyle='rgba(5,18,32,.88)';
      ctx.strokeText(name,x,y+24*u);
      ctx.fillStyle='#fff6df';
      ctx.fillText(name,x,y+24*u);
      ctx.restore();
    }
    // the convoy and the current optional objective
    if (F.objectives) for (const q of m.points()) {
      const x = X(q.x), y = Y(q.z);
      if (!seen(x, y)) continue;
      ctx.strokeStyle = '#f2b33d'; ctx.fillStyle = 'rgba(10,14,18,0.88)'; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.moveTo(x, y - 9 * u); ctx.lineTo(x + 9 * u, y); ctx.lineTo(x, y + 9 * u); ctx.lineTo(x - 9 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2b33d'; font(8.5, 600); ctx.fillText(q.label.toUpperCase(), x, y + 18 * u);
    }
    // outposts, field structures and the squad rally point
    if (F.supply) {
      drawCaches(ctx,m,X,Y,u);
      for (const f of m.fobs) {
        if (f.team !== pt) continue;
        const x = X(f.x), y = Y(f.z);
        if (!seen(x, y)) continue;
        ctx.fillStyle = 'rgba(10,14,18,0.88)'; ctx.strokeStyle = COL.friend; ctx.lineWidth = 1.6 * u;
        ctx.beginPath(); ctx.rect(x - 10 * u, y - 8 * u, 20 * u, 16 * u); ctx.fill(); ctx.stroke();
        ctx.fillStyle = COL.friend; font(10); ctx.fillText('OP', x, y + 0.5 * u);
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; font(8.5, 600); ctx.fillText(m.supplyLabel(f), x, y + 17 * u);
      }
      for (const st of m.structures()) {
        if (st.team !== pt) continue;
        const x = X(st.x), y = Y(st.z);
        if (!seen(x, y)) continue;
        if (st.kind === 'turret') {
          const state = m.wardStatus(st);
          const color = state === 'Guarding' ? COL.squad : COL.amber;
          ctx.strokeStyle = color;
          if (state === 'Guarding') {
            ctx.lineWidth = u; ctx.setLineDash([4*u, 3*u]);
            ctx.beginPath(); ctx.arc(x, y, WARD.range * k, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.fillStyle = color; font(16); ctx.fillText('◇', x, y);
          if (Z >= 2) { font(8); ctx.fillText('WARD · ' + state.toUpperCase(), x, y + 12*u); }
          continue;
        }
        ctx.strokeStyle = st.done ? COL.friend : COL.amber; ctx.fillStyle = 'rgba(10,14,18,0.8)'; ctx.lineWidth = 1.3 * u;
        ctx.beginPath(); ctx.rect(x - 4.5 * u, y - 4.5 * u, 9 * u, 9 * u); ctx.fill(); ctx.stroke();
        if (Z >= 2) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; font(7.5, 600); ctx.fillText(st.label.toUpperCase(), x, y + 11 * u); }
      }
      if (m.rally && m.rally.team === pt) {
        const x = X(m.rally.x), y = Y(m.rally.z);
        ctx.fillStyle = COL.squad; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1.2 * u;
        ctx.beginPath(); ctx.moveTo(x, y - 9 * u); ctx.lineTo(x + 9 * u, y); ctx.lineTo(x, y + 9 * u); ctx.lineTo(x - 9 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0a0e12'; font(10); ctx.fillText('R', x, y + 0.5 * u);
      }
    }
    // orders: the player's own squad order, and in the command post every squad's line of march
    if (F.orders) {
      const ord = m.order;
      if (!opts.spawns && !opts.command && (ord.type === 'attack' || ord.type === 'defend' || ord.type === 'hold') && m.player.state === 'alive') {
        const ox = ord.obj >= 0 ? m.objectives[ord.obj].def.x : ord.x, oz = ord.obj >= 0 ? m.objectives[ord.obj].def.z : ord.z;
        ctx.strokeStyle = COL.squad; ctx.lineWidth = 1.5 * u; ctx.setLineDash([6 * u, 5 * u]);
        ctx.beginPath(); ctx.moveTo(X(m.player.pos.x), Y(m.player.pos.z)); ctx.lineTo(X(ox), Y(oz)); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(X(ox), Y(oz), 19 * u, 0, 6.283); ctx.stroke();
      }
      if (opts.command) {
        const cmd = m.commanders[pt];
        for (const q of m.squads[pt]) {
          const sum = m.squadSummary(pt, q.idx);
          if (!sum.size) continue;
          const mine = cmd.orders[q.idx], plan = cmd.plan[q.idx];
          if (!mine && plan && m.objectives[plan.obj] && !m.known(m.objectives[plan.obj],pt)) continue;
          const tx = mine ? mine.x : plan && m.objectives[plan.obj] ? m.objectives[plan.obj].def.x : null, tz = mine ? mine.z : plan && m.objectives[plan.obj] ? m.objectives[plan.obj].def.z : null;
          if (tx === null || tz === null) continue;
          const sel = opts.selSquad === q.idx;
          ctx.strokeStyle = sel ? '#ffffff' : mine ? COL.squad : 'rgba(200,220,235,0.45)'; ctx.lineWidth = (sel ? 2.2 : 1.4) * u;
          if (!mine) ctx.setLineDash([3 * u, 5 * u]);
          const ax = X(sum.x), ay = Y(sum.z), bx2 = X(tx), by2 = Y(tz), l = Math.hypot(bx2 - ax, by2 - ay) || 1, ex = bx2 - ((bx2 - ax) / l) * 14 * u, ey = by2 - ((by2 - ay) / l) * 14 * u;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
          // arrow head, and a ring for "stay here" orders
          const nx = (bx2 - ax) / l, ny = (by2 - ay) / l;
          ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - nx * 7 * u - ny * 4 * u, ey - ny * 7 * u + nx * 4 * u); ctx.lineTo(ex - nx * 7 * u + ny * 4 * u, ey - ny * 7 * u - nx * 4 * u); ctx.closePath(); ctx.fill();
          if (mine && mine.kind !== 'attack') { ctx.beginPath(); ctx.arc(bx2, by2, 17 * u, 0, 6.283); ctx.stroke(); }
          if (mine && sel && cmd.queues[q.idx]?.length) {
            const legs = [mine, ...cmd.queues[q.idx]];
            ctx.strokeStyle = COL.amber; ctx.lineWidth = 2 * u;
            ctx.beginPath(); ctx.moveTo(bx2,by2); ctx.setLineDash([7*u,4*u]);
            for (const leg of legs) ctx.lineTo(X(leg.x),Y(leg.z));
            ctx.stroke(); ctx.setLineDash([]);
            font(13,800);
            legs.forEach((leg,index) => {
              const x = X(leg.x) + (leg.obj >= 0 ? 16*u : 0), y = Y(leg.z) - (leg.obj >= 0 ? 16*u : 0);
              ctx.fillStyle = '#121916';
              ctx.beginPath(); ctx.arc(x,y,10*u,0,Math.PI*2); ctx.fill(); ctx.stroke();
              ctx.fillStyle = COL.amber;
              ctx.fillText(String(index+1),x,y);
            });
          }
        }
        for (const o of cmd.unitOrders) {
          if (!o.vehicle || !o.vehicle.alive) continue;
          ctx.strokeStyle = COL.amber; ctx.lineWidth = 1.3 * u; ctx.setLineDash([2 * u, 4 * u]);
          ctx.beginPath(); ctx.moveTo(X(o.vehicle.pos.x), Y(o.vehicle.pos.z)); ctx.lineTo(X(o.x), Y(o.z)); ctx.stroke(); ctx.setLineDash([]);
          drawMark(ctx, 'order', X(o.x), Y(o.z), u, COL.amber);
        }
      }
    }
    // vehicles
    if (F.vehicles) for (const v of m.vehicles) {
      if (v.team !== pt || !v.alive && !m.dyn.wrecks.has(v.id)) continue;
      const x = X(v.pos.x), y = Y(v.pos.z);
      if (!seen(x, y)) continue;
      if(!v.alive){ctx.fillStyle='#f5a46c';font(14,800);ctx.fillText('×',x,y);continue;}
      if(v.requested || m.tasks.owner(v) || v.tow){
        ctx.fillStyle='#ffdb85';font(9,700);
        ctx.fillText(v.tow?'TOW':m.tasks.owner(v)?'CREW':'SOS',x,y-12*u);
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(-v.yaw);
      ctx.fillStyle = v.occupied ? COL.friend : 'rgba(170,200,225,0.75)'; ctx.strokeStyle = opts.selVehicle === v ? '#ffffff' : 'rgba(10,14,18,0.9)'; ctx.lineWidth = (opts.selVehicle === v ? 2 : 1) * u;
      const w = (v.type === 'rover' ? 4 : 5) * u, l = (v.type === 'rover' ? 7 : v.type === 'truck' ? 10 : 9) * u;
      ctx.beginPath(); ctx.rect(-w / 2, -l / 2, w, l); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (F.supply && v.type === 'truck' && !v.convoy) {
        ctx.fillStyle = COL.amber; font(9); ctx.fillText('SUPPLY' + (Z >= 2 ? ' · ' + Math.floor(v.cargo) : ''), x, y + 11*u);
      } else if (opts.command && Z >= 1.8) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; font(7.5, 600); ctx.fillText(v.spec.name.split(' ')[0].toUpperCase(), x, y + 10 * u); }
    }
    // soldiers: friends always, enemies only while somebody on the team can see them
    if (F.units) for (const s of m.soldiers) {
      if (s.state === 'dead' || s.isPlayer || s.spawnCount === 0 || s.vehicle) continue;
      const x = X(s.pos.x), y = Y(s.pos.z);
      if (!seen(x, y)) continue;
      if (s.team !== pt) {
        if (s.state !== 'alive' || (t - s.spottedT > 4 && !(s.zombie&&m.player.dist2(s)<18*18))) continue;
        ctx.fillStyle = COL.enemy;
        ctx.beginPath(); ctx.moveTo(x, y - 4 * u); ctx.lineTo(x + 4 * u, y); ctx.lineTo(x, y + 4 * u); ctx.lineTo(x - 4 * u, y); ctx.fill();
        continue;
      }
      const sel = opts.command ? s.squad === opts.selSquad : s.squad === m.player.squad;
      const c = sel ? COL.squad : COL.friend;
      if (s.state === 'down') {
        ctx.strokeStyle = c; ctx.lineWidth = 1.6 * u;
        ctx.beginPath(); ctx.moveTo(x - 4 * u, y); ctx.lineTo(x + 4 * u, y); ctx.moveTo(x, y - 4 * u); ctx.lineTo(x, y + 4 * u); ctx.stroke();
      } else {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1 * u;
        ctx.beginPath(); ctx.arc(x, y, 3.2 * u, 0, 6.283); ctx.fill(); ctx.stroke();
        if (s.fireteam === 1 && sel) { ctx.fillStyle = 'rgba(10,14,18,0.9)'; ctx.fillRect(x - 1 * u, y - 1 * u, 2 * u, 2 * u); }
      }
    }
    // reports: contacts, positions and notes. They show where something was last reported, not where it is now.
    if (F.marks) for (const q of m.marks) {
      if (q.team !== pt || q.kind === 'order') continue;
      const x = X(q.x), y = Y(q.z);
      if (!seen(x, y)) continue;
      const hostile = q.kind === 'infantry' || q.kind === 'vehicle' || q.kind === 'outpost';
      drawMark(ctx, q.kind, x, y, u * 1.15, hostile ? COL.enemy : COL.amber, 1 - Math.max(0, (t - q.t0) / q.life - 0.7) / 0.3);
      if (q.kind === 'note' || Z >= 2) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; font(8.5, 600); ctx.fillText((q.kind === 'note' ? q.label : q.label.toUpperCase()).slice(0, 26), x, y - 12 * u); }
    }
    // squad tags in the command post
    if (opts.command) for (const q of m.squads[pt]) {
      const sum = m.squadSummary(pt, q.idx);
      if (!sum.size) continue;
      const x = X(sum.x), y = Y(sum.z) - 18 * u, sel = opts.selSquad === q.idx, hov = this.hover === 's' + q.idx;
      if (!seen(x, y)) continue;
      const label = `${SQUAD_KINDS[q.kind].icon} ${q.name.toUpperCase()} ${sum.alive}/${sum.size}`;
      font(9.5);
      const w = ctx.measureText(label).width + 10 * u;
      ctx.fillStyle = sel ? COL.squad : 'rgba(10,14,18,0.88)'; ctx.strokeStyle = sel || hov ? '#ffffff' : sum.alive ? COL.friend : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.rect(x - w / 2, y - 8 * u, w, 16 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sel ? '#0a0e12' : sum.alive ? '#ffffff' : 'rgba(255,255,255,0.5)'; ctx.fillText(label, x, y + 0.5 * u);
    }
    // spawn selection
    if(m.frontier)frontierPins(ctx,m,X,Y,u);
    if(m.zombies?.phase==='escape')dawnGatePin(ctx,X(m.zombies.exit.x),Y(m.zombies.exit.z),u);
    const trial=m.zombies?.target;
    if(trial)nightTrialPin(ctx,trial,X(trial.pos.x),Y(trial.pos.z),u);
    if(reach && F.objectives) {
      const scale=labelScale;
      // Measure on this canvas, since the fallback typeface and pixel ratio
      // vary. Reserve the best position for the active sector, then put any
      // overlapping names one line lower and connect them to their flags.
      const boxes:{x:number;y:number;w:number;title:string;color:string}[]=[];
      ctx.save();
      ctx.font=`700 ${11*scale}px Bahnschrift, "Segoe UI", sans-serif`;
      const lift=Z<2 ? 31*scale : 0;
      const label=(title:string,color:string,px:number,py:number,dir:number)=>{
        const w=ctx.measureText(title).width+14*scale;
        const x=Math.min(S-w/2-3,Math.max(w/2+3,px));
        let y=py+dir*(dir===1?37:28)*scale;
        while(boxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+4*scale&&Math.abs(b.y-y)<20*scale)) y+=dir*21*scale;
        boxes.push({x,y,w,title,color});
        ctx.strokeStyle=color;ctx.lineWidth=scale;
        ctx.beginPath();ctx.moveTo(px,py+dir*13*u);ctx.lineTo(px,y-dir*9*scale);ctx.stroke();
      };
      for(const q of sectorNames.sort((a,b)=>Number(b.active)-Number(a.active))){
        label(q.name,q.active?'#ffcf83':'#faf4df',q.x,q.y,1);
      }
      // Lift the beast tag above the infantry and HQ symbols at overview
      // scale. A stem preserves its exact location, including on deployment.
      for(const unit of reach.units) {
        const x=X(unit.pos.x),y=Y(unit.pos.z);
        const c=unit.team===pt?'#ffce7a':'#fe8068';
        ctx.strokeStyle=c;ctx.lineWidth=1.3*scale;
        if(unit.team===pt) {
          ctx.setLineDash([5*scale,4*scale]);
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X(unit.destination.x),Y(unit.destination.z));ctx.stroke();
          ctx.setLineDash([]);
        }
        if(!seen(x,y,0))continue;
        if(lift) {
          ctx.beginPath();ctx.moveTo(x,y-5*scale);ctx.lineTo(x,y-lift);ctx.stroke();
        }
        label(unit.state+'  ·  '+(m.objectives[unit.target]?.def.id??''),c,x,y-lift,-1);
      }
      for(const {x,y,w,title,color} of boxes) {
        ctx.fillStyle='#101920ed';ctx.fillRect(x-w/2,y-9*scale,w,18*scale);
        ctx.fillStyle=color;ctx.fillText(title,x,y);
      }
      ctx.scale(scale,scale);
      ironPins(ctx,m,x=>X(x)/scale,z=>(Y(z)-lift)/scale,scale,true);
      ctx.restore();
    } else if(m.colossus && F.objectives)ironPins(ctx,m,X,Y,u);
    if (opts.spawns) {
      for (const s of opts.spawns) {
        const x = X(s.x), y = Y(s.z), sel = s.key === opts.selected, hov = s.key === this.hover;
        ctx.strokeStyle = !s.ok ? 'rgba(240,96,77,0.9)' : sel ? '#ffffff' : hov ? COL.amber : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = (sel ? 3 : 2) * u;
        const r = (sel ? 22 + Math.sin(t * 5) * 2 : 20) * u;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
        if (sel) {
          if (reach) {
            const v=labelScale, ty=y-((Z<2?94:63)+(reach.units.length>1?22:0))*v;
            ctx.fillStyle='#101920ed';ctx.fillRect(x-34*v,ty-9*v,68*v,18*v);
            ctx.fillStyle='#ffffff';font(10*v/u);ctx.fillText('▼ DEPLOY',x,ty);
          } else { ctx.fillStyle = '#ffffff'; font(9.5); ctx.fillText('▼ DEPLOY', x, y - 31 * u); }
        }
        if (!s.ok) { ctx.beginPath(); ctx.moveTo(x - 14 * u, y - 14 * u); ctx.lineTo(x + 14 * u, y + 14 * u); ctx.stroke(); }
      }
    } else if (m.player.state !== 'dead') {
      const pl = m.player;
      ctx.save(); ctx.translate(X(pl.pos.x), Y(pl.pos.z)); ctx.rotate(-pl.yaw);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(0, -8 * u); ctx.lineTo(5.5 * u, 6 * u); ctx.lineTo(0, 3 * u); ctx.lineTo(-5.5 * u, 6 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if(m.hunt?.valley)valleyPins(ctx,m,X,Y,S,k);
    if(m.hunt?.mountain)mountainPins(ctx,m,X,Y,S,k);
    if(m.hunt&&(!m.hunt.guard||m.hunt.engaged||!m.hunt.hp))huntPin(ctx,X(m.hunt.pos.x),Y(m.hunt.pos.z),1.5*u,m.hunt.state==='fallen');
    // scale bar
    {
      const metres = [200, 100, 50, 25, 10].find((q) => q * k < S * 0.3) ?? 10, w = metres * k, x0 = S - w - 12 * u, y0 = 36 * u;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(x0, y0 - 4 * u); ctx.lineTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 - 4 * u); ctx.stroke();
      ctx.fillStyle = '#ffffff'; font(9, 600); ctx.fillText(metres + ' m', x0 + w / 2, y0 - 8 * u);
    }
  }
}
