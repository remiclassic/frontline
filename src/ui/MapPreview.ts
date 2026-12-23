import { MAP, MAP_HALF, SIDES_SWAPPED, heightFn, setActiveMap, ROADS, HQ, OBJ_DEFS } from '../world/Layout';
import type { MapDef } from '../world/MapDef';

const cache = new Map<string, string>();
const rgb = (hex: number) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

/** Small top-down picture of a map, drawn straight from its definition (no terrain build needed). */
export function mapPreview(def: MapDef, key = def.id, size = 132, markers = true): string {
  if (!markers) key = 'terrain|' + key;
  const hit = cache.get(key);
  if (hit) return hit;
  const prev = MAP, swapped = SIDES_SWAPPED;
  setActiveMap(def);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(size, size), d = img.data;
  const lo = rgb(def.palette.grassA ?? 0x6c8f3c), hi = rgb(def.palette.rock ?? 0x8b8474), wa = rgb(def.water.color), sand = rgb(def.palette.sand ?? 0xb8a878);
  const k = (MAP_HALF * 2) / size;
  // grass turns to rock towards the snow line and snow lies above it; maps without a high snow line keep the old 14 m start
  const pl = def.terrain.peakLine ?? 44, r0 = Math.max(14, pl - 30), pk = rgb(def.palette.peak ?? 0xf0f2f2);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = -MAP_HALF + (px + 0.5) * k, z = -MAP_HALF + (py + 0.5) * k;
    const h = heightFn(x, z), sh = 1 + (heightFn(x - 4, z - 4) - h) * 0.05;
    const t = Math.min(1, Math.max(0, (h - r0) / 26)), sn = Math.min(1, Math.max(0, (h - pl) / 6));
    const c = h < 0 ? wa : h < 1.2 ? sand : [0, 1, 2].map((i) => lo[i] + (hi[i] - lo[i]) * t + (pk[i] - (lo[i] + (hi[i] - lo[i]) * t)) * sn);
    const o = (py * size + px) * 4, m = h < 0 ? 0.8 : sh * 0.92;
    d[o] = c[0] * m; d[o + 1] = c[1] * m; d[o + 2] = c[2] * m; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const p = (v: number) => (v + MAP_HALF) / k;
  ctx.strokeStyle = 'rgba(30,26,20,0.55)'; ctx.lineWidth = 1.2;
  for (const r of ROADS) { ctx.beginPath(); r.forEach(([x, z], i) => (i ? ctx.lineTo(p(x), p(z)) : ctx.moveTo(p(x), p(z)))); ctx.stroke(); }
  ctx.strokeStyle='#422311'; ctx.lineWidth=1.6;
  for(const r of def.trenches) { ctx.beginPath(); r.forEach(([x,z],i)=>i?ctx.lineTo(p(x),p(z)):ctx.moveTo(p(x),p(z))); ctx.stroke(); }
  ctx.font = '700 9px Bahnschrift, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (markers) {
    for (const o of OBJ_DEFS) { ctx.fillStyle = 'rgba(12,16,19,0.85)'; ctx.beginPath(); ctx.arc(p(o.x), p(o.z), 6.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(o.id, p(o.x), p(o.z) + 0.5); }
    HQ.forEach((h, i) => { ctx.fillStyle = i ? '#f0604d' : '#5ab0f0'; ctx.fillRect(p(h.x) - 4, p(h.z) - 4, 8, 8); });
  }
  setActiveMap(prev, swapped);
  const url = cv.toDataURL('image/jpeg', 0.8);
  cache.set(key, url);
  return url;
}
export function clearPreview(key: string) { cache.delete(key); cache.delete('terrain|' + key); }
