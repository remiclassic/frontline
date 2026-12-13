import { attribute, cameraPosition, float, floor, fract, length, max, mix, positionWorld, smoothstep, vec3 } from 'three/tsl';
import { clamp, lerp, smoothstep as ease } from '../core/math';
import { MAP, ROADS, SITES } from './Layout';

const PAVED_SITES = new Set(['village', 'court', 'blocks', 'compound', 'plaza', 'harbour', 'depot', 'plant']);

/** Sample the road network only in a narrow strip around each segment.
 * Render bends pass through all the points used for editor handles and
 * navigation, bowing at most a vehicle width away from the centre line. */
export function surveyRoads(n: number, half: number, step: number) {
  const data = new Int8Array(n * n * 4);
  const pavedSites = SITES.filter(site => PAVED_SITES.has(site.kind));
  const distance = new Float32Array(n * n).fill(7 * 7);
  const grid = (x: number) => clamp(Math.round((x + half) / step), 0, n - 1);
  function segment(ax: number, az: number, bx: number, bz: number, width: number) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return;
    const i0 = grid(Math.min(ax, bx) - 7), i1 = grid(Math.max(ax, bx) + 7);
    const j0 = grid(Math.min(az, bz) - 7), j1 = grid(Math.max(az, bz) + 7);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * step - half, z = j * step - half;
      const t = clamp(((x-ax)*dx + (z-az)*dz) / l2, 0, 1);
      const rx = x - ax - t * dx, rz = z - az - t * dz;
      const k = i + n * j, d2 = rx * rx + rz * rz;
      if (distance[k] <= d2) continue;
      distance[k] = d2;
      let paving = MAP.buildings.urban ? 0.67 : 0;
      for (const s of pavedSites) {
        const d = Math.hypot(x - s.x, z - s.z);
        paving = Math.max(paving, ease(s.r + 2, s.r * 0.65, d));
      }
      data[k*4] = Math.round(18 * rx);
      data[k*4+1] = Math.round(18 * rz);
      data[k*4+2] = Math.round(30 * lerp(width, 3.8, paving));
      data[k*4+3] = Math.round(127 * paving);
    }
  }
  for (let r = 0; r < ROADS.length; r++) {
    const road = ROADS[r];
    const width = MAP.buildings.urban ? 4.1 : r === 0 ? 3.45 : r === 1 ? 2.84 : MAP.terrain.ridge ? 2.14 : 2.35;
    for (let i = 1; i < road.length; i++) {
      const a = road[i-1], b = road[i], prev = road[i-2] ?? a, next = road[i+1] ?? b;
      let x = a[0], z = a[1];
      const steps = Math.ceil(Math.hypot(b[0] - x, b[1] - z) / 10);
      for (let j = 1; j <= steps; j++) {
        const u = j / steps;
        const value = (k: number) => {
          const m0 = (a[k]-prev[k]) - (b[k]-a[k]);
          const m1 = (b[k]-a[k]) - (next[k]-b[k]);
          const bend = MAP.buildings.urban ? 0 : clamp(lerp(m0, m1, u) * 0.2, -6, 6);
          return lerp(a[k], b[k], u) + bend * u * (1 - u);
        };
        const nx = value(0), nz = value(1);
        segment(x, z, nx, nz, width);
        x = nx; z = nz;
      }
    }
  }
  return data;
}

/**
 * xy is the vector from the road centre to this point. Interpolating that
 * vector before taking its length preserves both ruts even across a 2.5 m
 * triangle. z is half-width in metres, w is the local fraction of paving.
 */
export function roadSurface(col: any, detail: any, soil: any, aggregate: any) {
  const road: any = attribute('road', 'vec4');
  const d = length(road.xy).mul(127 / 18);
  const width = road.z.mul(127 / 30);
  const wear = smoothstep(0.2, 0.53, d.sub(width).add(soil.mul(3)).add(0.38)).oneMinus().mul(smoothstep(0.2, 1.5, width));
  const chips = aggregate.b.sub(.5);
  const rut = smoothstep(0.045, 0.26, d.sub(1.14).add(soil.mul(0.92)).add(chips.mul(.15)).abs()).oneMinus();
  const shoulder = smoothstep(1.85, 2.85, d);
  const grit = smoothstep(0.018, 0.065, soil);
  const track = vec3(1.12, 1.045, 0.99)
    .mul(float(1).sub(rut.mul(0.29)).sub(shoulder.mul(0.13)).add(grit.mul(0.14)));

  // Staggered paving blocks. Fade the joints before they alias at distance.
  const p: any = positionWorld.xz;
  const row = p.y.mul(2.9).add(soil.mul(0.55));
  const column = p.x.mul(1.86).add(floor(row).mul(0.5)).add(soil.mul(0.86));
  const edge = max(fract(row).sub(0.5).abs(), fract(column).sub(0.5).abs());
  const close = smoothstep(6, 28, length(positionWorld.sub(cameraPosition))).oneMinus();
  const joint = smoothstep(0.39, 0.49, edge).mul(close);
  const stone = vec3(0.89, 1.02, 1.22).mul(float(1.03).sub(joint.mul(0.38)).add(grit.mul(0.13)));
  const surface = col.mul(mix(vec3(1), mix(track, stone, road.w), wear.mul(detail)));
  // Two independent channels break up compacted soil at boot height. Their
  // mip levels fade the small facets without distant shimmer.
  const gravel = smoothstep(.27, .35, chips.add(soil));
  const pits = smoothstep(.13, .22, aggregate.g).oneMinus();
  const speckle = chips.mul(.24).add(gravel.mul(.27)).sub(pits.mul(.19));
  return surface.mul(float(1).add(speckle.mul(close).mul(detail)));
}
