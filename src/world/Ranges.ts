import { GeoAcc } from './Geo';
import { MAP, WORLD_HALF, seaAt } from './Layout';
import { hash2, vnoise } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';

/** Two overlapping ridges outside the heightfield. One static mesh, no collision or shadow pass. */
export function mountainRanges() {
  const a = new GeoAcc(), count = 192;
  const { seed, border, dunes, peakLine = 55 } = MAP.terrain;
  const highland = peakLine <= 50 || MAP.weather.precip==='snow' || MAP.vegetation.treeA==='pine';
  for (const far of [false, true]) {
    const key = seed + (far ? 414 : 365);
    const height = Math.min(260, border * (far ? 3.55 : 1.96));
    const rows: V3[][] = [[], [], [], [], []];
    for (let i = 0; i < count; i++) {
      const theta = i * 2 * Math.PI / count;
      const x = Math.sin(theta), z = Math.cos(theta);
      const edge = WORLD_HALF / Math.max(Math.abs(x), Math.abs(z));
      const land = 1 - seaAt(x * edge, z * edge);
      const mass = vnoise(x * 6, z * 6, key);
      const spur = vnoise(x * 17, z * 17, key + 1);
      const peak = (0.23 + 0.68 * mass + 0.39 * spur + 0.08 * hash2(i, 0, key)) * height;
      const base = edge + (far ? 62 : -26);
      for (let j = 0; j < rows.length; j++) {
        const relief = hash2(i, j, key);
        const r = base + [0, 48, 97, 146, 204][j] + 32 * (spur - 0.5) + 16 * relief;
        const y = j === 0 || j === 4 ? -18 : (peak * [0, 0.24, 0.56, 1][j] + (relief - 0.5) * 18) * land - 5;
        // Offset the foot of each spur so the facets fan out below the crest.
        const drift = (3 - j) * (mass - 0.5) * 39 + (j % 2) * 9;
        rows[j].push([x * r + z * drift, y, z * r - x * drift]);
      }
    }
    for (let j = 0; j < 4; j++) for (let i = 0; i < count; i++) {
      const k = (i + 1) % count;
      const face = (p: V3, q: V3, r: V3) => {
        const h = (p[1] + q[1] + r[1]) / 3;
        const ridge = hash2(i, j, key);
        const snow = highland && h > height * (0.63+ridge*0.24);
        const warm = p[1] > r[1];
        const tone = dunes ? (far ? 0xc39079 : 0x9a5f49)
          : snow ? (warm ? 0xffdbb6 : 0xb7c9e6)
          : far ? (warm ? 0xc28e7d : 0x586499) : h > height * 0.5 ? 0x665d70 : 0x384f5c;
        tri(a, p, q, r, tone, 0.72 + hash2(i, j, key) * 0.54);
      };
      face(rows[j][i], rows[j+1][i], rows[j][k]);
      face(rows[j][k], rows[j+1][i], rows[j+1][k]);
    }
  }
  return a.build();
}
