import { Terrain } from '../world/Terrain';
import { NavGrid } from '../world/NavGrid';
import { MAP_HALF, ROADS, HQ, BRIDGE } from '../world/Layout';
import type { Match, SpawnPoint } from '../sim/Match';

export const COL = { friend: '#5aa9e6', enemy: '#f0604d', neutral: '#d9d8d0', squad: '#86e07f', amber: '#f2b33d' };
const BASE = 840;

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
  ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '600 11px Bahnschrift, "Segoe UI", sans-serif';
  for (let i = 1; i < 6; i++) {
    const q = Math.round((i * BASE) / 6) + 0.5;
    ctx.beginPath(); ctx.moveTo(q, 0); ctx.lineTo(q, BASE); ctx.moveTo(0, q); ctx.lineTo(BASE, q); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    ctx.fillText('ABCDEF'[i], (i * BASE) / 6 + 6, 14);
    ctx.fillText(String(i + 1), 5, (i * BASE) / 6 + 28);
  }
  // vignette
  const g = ctx.createRadialGradient(BASE / 2, BASE / 2, BASE * 0.35, BASE / 2, BASE / 2, BASE * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, BASE, BASE);
  return cv;
}

export interface MapOpts { spawns?: SpawnPoint[]; selected?: string; }

/** Interactive tactical map used by the deployment screen and the in-game overlay. */
export class MapView {
  onPick: (kind: 'spawn' | 'obj', key: string, idx: number) => void = () => {};
  private size = 600;
  private m: Match | null = null;
  private opts: MapOpts = {};
  private hover = '';

  constructor(public canvas: HTMLCanvasElement, public base: HTMLCanvasElement) {
    canvas.addEventListener('click', (e) => { const h = this.pick(e); if (h) this.onPick(h.kind, h.key, h.idx); });
    canvas.addEventListener('mousemove', (e) => { const h = this.pick(e); this.hover = h ? h.key : ''; canvas.style.cursor = h ? 'pointer' : 'crosshair'; });
    canvas.addEventListener('mouseleave', () => { this.hover = ''; });
  }

  private pick(e: MouseEvent): { kind: 'spawn' | 'obj'; key: string; idx: number } | null {
    if (!this.m) return null;
    const r = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * MAP_HALF * 2 - MAP_HALF, z = ((e.clientY - r.top) / r.height) * MAP_HALF * 2 - MAP_HALF;
    let best: { kind: 'spawn' | 'obj'; key: string; idx: number } | null = null, bd = 30;
    if (this.opts.spawns) {
      for (const s of this.opts.spawns) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = { kind: 'spawn', key: s.key, idx: s.obj }; } }
    } else {
      for (const o of this.m.objectives) { const d = Math.hypot(o.def.x - x, o.def.z - z); if (d < bd) { bd = d; best = { kind: 'obj', key: 'o' + o.idx, idx: o.idx }; } }
    }
    return best;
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
    const ctx = this.canvas.getContext('2d')!, S = this.size, k = S / (MAP_HALF * 2), u = S / 600;
    const p = (v: number) => (v + MAP_HALF) * k;
    const pt = m.player.team, t = m.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.base, 0, 0, S, S);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tcol = (owner: number) => (owner < 0 ? COL.neutral : owner === pt ? COL.friend : COL.enemy);

    // HQs
    for (let i = 0; i < 2; i++) {
      const x = p(HQ[i].x), y = p(HQ[i].z);
      ctx.fillStyle = 'rgba(10,14,18,0.8)'; ctx.strokeStyle = tcol(i); ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.rect(x - 13 * u, y - 9 * u, 26 * u, 18 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tcol(i); ctx.font = `700 ${11 * u}px Bahnschrift, "Segoe UI", sans-serif`;
      ctx.fillText('HQ', x, y + 0.5 * u);
    }
    // objectives
    for (const o of m.objectives) {
      const x = p(o.def.x), y = p(o.def.z), c = tcol(o.owner);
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
      ctx.strokeStyle = c; ctx.lineWidth = (o.contested && Math.sin(t * 8) > 0 ? 3 : 1.6) * u; ctx.stroke();
      ctx.fillStyle = c; ctx.font = `700 ${13 * u}px Bahnschrift, "Segoe UI", sans-serif`;
      ctx.fillText(o.def.id, x, y + 1 * u);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = `600 ${9.5 * u}px Bahnschrift, "Segoe UI", sans-serif`;
      ctx.fillText(o.def.name.toUpperCase(), x, y + 24 * u);
    }
    // the convoy and the current optional objective
    for (const q of m.points()) {
      const x = p(q.x), y = p(q.z);
      ctx.strokeStyle = '#f2b33d'; ctx.fillStyle = 'rgba(10,14,18,0.88)'; ctx.lineWidth = 1.8 * u;
      ctx.beginPath(); ctx.moveTo(x, y - 9 * u); ctx.lineTo(x + 9 * u, y); ctx.lineTo(x, y + 9 * u); ctx.lineTo(x - 9 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2b33d'; ctx.font = `600 ${8.5 * u}px Bahnschrift, "Segoe UI", sans-serif`; ctx.fillText(q.label.toUpperCase(), x, y + 18 * u);
    }
    // outposts and the squad rally point
    for (const f of m.fobs) {
      if (f.team !== pt) continue;
      const x = p(f.x), y = p(f.z);
      ctx.fillStyle = 'rgba(10,14,18,0.88)'; ctx.strokeStyle = COL.friend; ctx.lineWidth = 1.6 * u;
      ctx.beginPath(); ctx.rect(x - 10 * u, y - 8 * u, 20 * u, 16 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.friend; ctx.font = `700 ${10 * u}px Bahnschrift, "Segoe UI", sans-serif`; ctx.fillText('OP', x, y + 0.5 * u);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = `600 ${8.5 * u}px Bahnschrift, "Segoe UI", sans-serif`; ctx.fillText(Math.round(f.supplies) + ' SUPPLIES', x, y + 17 * u);
    }
    if (m.rally && m.rally.team === pt) {
      const x = p(m.rally.x), y = p(m.rally.z);
      ctx.fillStyle = COL.squad; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(x, y - 9 * u); ctx.lineTo(x + 9 * u, y); ctx.lineTo(x, y + 9 * u); ctx.lineTo(x - 9 * u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0a0e12'; ctx.font = `700 ${10 * u}px Bahnschrift, "Segoe UI", sans-serif`; ctx.fillText('R', x, y + 0.5 * u);
    }
    // squad order
    const ord = m.order;
    if (!opts.spawns && (ord.type === 'attack' || ord.type === 'defend' || ord.type === 'hold') && m.player.state === 'alive') {
      const ox = ord.obj >= 0 ? m.objectives[ord.obj].def.x : ord.x, oz = ord.obj >= 0 ? m.objectives[ord.obj].def.z : ord.z;
      ctx.strokeStyle = COL.squad; ctx.lineWidth = 1.5 * u; ctx.setLineDash([6 * u, 5 * u]);
      ctx.beginPath(); ctx.moveTo(p(m.player.pos.x), p(m.player.pos.z)); ctx.lineTo(p(ox), p(oz)); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(p(ox), p(oz), 19 * u, 0, 6.283); ctx.stroke();
    }
    // vehicles
    for (const v of m.vehicles) {
      if (!v.alive || v.team !== pt) continue;
      ctx.save(); ctx.translate(p(v.pos.x), p(v.pos.z)); ctx.rotate(-v.yaw);
      ctx.fillStyle = v.occupied ? COL.friend : 'rgba(170,200,225,0.75)'; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1 * u;
      const w = (v.type === 'rover' ? 4 : 5) * u, l = (v.type === 'rover' ? 7 : v.type === 'truck' ? 10 : 9) * u;
      ctx.beginPath(); ctx.rect(-w / 2, -l / 2, w, l); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // soldiers
    for (const s of m.soldiers) {
      if (s.state === 'dead' || s.isPlayer || s.spawnCount === 0 || s.vehicle) continue;
      const x = p(s.pos.x), y = p(s.pos.z);
      if (s.team !== pt) {
        if (t - s.spottedT > 4 || s.state !== 'alive') continue;
        ctx.fillStyle = COL.enemy;
        ctx.beginPath(); ctx.moveTo(x, y - 4 * u); ctx.lineTo(x + 4 * u, y); ctx.lineTo(x, y + 4 * u); ctx.lineTo(x - 4 * u, y); ctx.fill();
        continue;
      }
      const c = s.squad === m.player.squad ? COL.squad : COL.friend;
      if (s.state === 'down') {
        ctx.strokeStyle = c; ctx.lineWidth = 1.6 * u;
        ctx.beginPath(); ctx.moveTo(x - 4 * u, y); ctx.lineTo(x + 4 * u, y); ctx.moveTo(x, y - 4 * u); ctx.lineTo(x, y + 4 * u); ctx.stroke();
      } else {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1 * u;
        ctx.beginPath(); ctx.arc(x, y, 3.2 * u, 0, 6.283); ctx.fill(); ctx.stroke();
      }
    }
    // spawn selection
    if (opts.spawns) {
      for (const s of opts.spawns) {
        const x = p(s.x), y = p(s.z), sel = s.key === opts.selected, hov = s.key === this.hover;
        ctx.strokeStyle = !s.ok ? 'rgba(240,96,77,0.9)' : sel ? '#ffffff' : hov ? COL.amber : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = (sel ? 3 : 2) * u;
        const r = (sel ? 22 + Math.sin(t * 5) * 2 : 20) * u;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
        if (sel) {
          ctx.fillStyle = '#ffffff'; ctx.font = `700 ${9.5 * u}px Bahnschrift, "Segoe UI", sans-serif`;
          ctx.fillText('▼ DEPLOY', x, y - 31 * u);
        }
        if (!s.ok) { ctx.beginPath(); ctx.moveTo(x - 14 * u, y - 14 * u); ctx.lineTo(x + 14 * u, y + 14 * u); ctx.stroke(); }
      }
    } else if (m.player.state !== 'dead') {
      // player arrow
      const pl = m.player;
      ctx.save(); ctx.translate(p(pl.pos.x), p(pl.pos.z)); ctx.rotate(-pl.yaw);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(10,14,18,0.9)'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(0, -8 * u); ctx.lineTo(5.5 * u, 6 * u); ctx.lineTo(0, 3 * u); ctx.lineTo(-5.5 * u, 6 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
}
