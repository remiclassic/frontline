import * as THREE from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';
import { loft, ring, tri, hash, shade, type V3 } from './Sculpt';

/**
 * Woodland set dressing for the Phase 7 environment slice (docs/ART_DIRECTION.md §11): pines as stacked faceted
 * tiers with a visible trunk, low-poly boulders with flat planes, grass clumps with warm tips. Each adds into a
 * GeoAcc so a whole clearing merges into one draw call.
 */

export const WOOD = { needle: 0x4c6038, needleD: 0x303f2e, needleL: 0x727c3c, needleTip: 0x979544, bark: 0x5a3e28, barkD: 0x3f2b1c, rock: 0x8e8676, rockL: 0xb9b1a2, rockD: 0x5f594e, moss: 0x6d7d3a, grass: 0x6a8b3c, grassD: 0x4e6e2e, grassTip: 0xb3a75a };

/** A pine: trunk plus drooping tiers, each a jagged star skirt, tilted a little at random. `lean` = fewer facets (world instances). */
export function pine(a: GeoAcc, x: number, z: number, h: number, seed: number, lean = false) {
  const r0 = h * 0.24, tiers = lean ? 4 : 4 + (seed % 3);
  loft(a, [ring('y', [x, 0, z], h * 0.035, h * 0.035, 6, { rot: seed }), ring('y', [x, h * 0.45, z], h * 0.022, h * 0.022, 6, { rot: seed })], (_c, n) => (n.x + n.z > 0.3 ? WOOD.bark : WOOD.barkD));
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, y0 = h * (0.2 + k * 0.68), rad = r0 * (1 - k * 0.78) * (0.9 + hash(seed * 7 + i) * 0.25), drop = rad * 0.55;
    const n = lean ? 6 : 7, rot = hash(seed + i * 3) * 6.28, tilt = (hash(seed * 3 + i) - 0.5) * 0.12;
    const apex: V3 = [x, y0 + h * (i === tiers-1 ? 0.27 : 0.235), z];
    const rim: V3[] = [], inner: V3[] = [];
    for (let j = 0; j < n * 2; j++) {
      const ang = rot + (j / (n * 2)) * Math.PI * 2, out = j % 2 === 0 ? 1 : 0.72;
      const rr = rad * out * (0.92 + hash(seed * 11 + i * 5 + j) * 0.16);
      const yy = y0 - drop * out + Math.cos(ang) * tilt * rad;
      rim.push([x + Math.cos(ang) * rr, yy, z + Math.sin(ang) * rr]);
      inner.push([x + Math.cos(ang) * rr * 0.4, yy + drop * 0.55, z + Math.sin(ang) * rr * 0.4]);
    }
    const col = (c: THREE.Vector3, nn: THREE.Vector3) => {
      const lit = nn.y * 0.5 + (nn.x * -0.5 + nn.z * 0.5) * 0.35;
      const tip = lean ? i === tiers - 1 : Math.hypot(c.x - x, c.z - z) > rad * 0.8;
      return tip && lit > 0.25 ? WOOD.needleTip : lit > 0.3 ? WOOD.needleL : lit > -0.05 ? WOOD.needle : WOOD.needleD;
    };
    for (let j = 0; j < rim.length; j++) {
      const q = (j + 1) % rim.length;
      if (lean) tri(a, apex, rim[q], rim[j], col);
      else {
        tri(a, apex, inner[q], inner[j], col);
        tri(a, inner[j], inner[q], rim[q], col); tri(a, inner[j], rim[q], rim[j], col);
      }
      // underside, darker, so tiers read from below
      tri(a, [x, yy(rim[j]) + drop * 0.25, z], rim[j], rim[q], WOOD.needleD);
    }
  }
}
const yy = (p: V3) => p[1];

/**
 * Lower levels of detail for the pine, matched to the same height and tier layout so the switch is hard to see:
 *  - level 1 (mid range): four jagged tiers on a square trunk;
 *  - level 2 (distance): three five-sided tiers and a narrow trunk.
 * A textured billboard would cost about the same here and break the flat-shaded look, so the far tree stays geometry.
 */
export function pineLow(a: GeoAcc, h: number, seed: number, level: 1 | 2) {
  // same tier heights as the full pine (4 tiers over 68 % of the height); the full tiers droop from an inner ring,
  // which reads narrower than a straight cone, so these are drawn at about 80 % of the full radius
  const r0 = h * 0.24, tiers = level === 1 ? 4 : 3, n = level === 1 ? 4 : 5;
  if (level === 1) loft(a, [ring('y', [0, 0, 0], h * 0.035, h * 0.035, 4, { rot: seed }), ring('y', [0, h * 0.4, 0], h * 0.024, h * 0.024, 4, { rot: seed })], (_c, nn) => (nn.x + nn.z > 0.3 ? WOOD.bark : WOOD.barkD));
  else loft(a, [ring('y', [0, 0, 0], h * 0.04, h * 0.04, 3, { rot: seed }), ring('y', [0, h * 0.3, 0], h * 0.03, h * 0.03, 3, { rot: seed })], WOOD.barkD);
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, y0 = h * (0.2 + k * 0.68), rad = r0 * (1 - k * 0.78) * 0.97, drop = rad * 0.5;
    const apex: V3 = [0, i === tiers-1 ? 0.98*h : y0+h*(0.68/tiers+0.085), 0], rot = hash(seed + i * 3) * 6.28;
    const rim: V3[] = [];
    const pts = level === 1 ? n * 2 : n;
    for (let j = 0; j < pts; j++) {
      const ang = rot + (j / pts) * Math.PI * 2, out = level === 1 && j % 2 ? 0.7 : 1;
      rim.push([Math.cos(ang) * rad * out, y0 - drop * out, Math.sin(ang) * rad * out]);
    }
    // the full tree shows a lot of dark underside and inner needles; the simpler shapes take darker tones to match
    const col = (_c: THREE.Vector3, nn: THREE.Vector3) => {
      const lit = nn.y * 0.5 + (nn.x * -0.5 + nn.z * 0.5) * 0.35;
      return lit > 0.42 ? WOOD.needleL : lit > 0.05 ? WOOD.needle : WOOD.needleD;
    };
    for (let j = 0; j < rim.length; j++) {
      const q = (j + 1) % rim.length;
      tri(a, apex, rim[q], rim[j], col);
      if (level === 1 && i === 0) tri(a, [0, y0 - drop * 0.3, 0], rim[j], rim[q], WOOD.needleD);
    }
  }
}

/** Grass seen past the near ring: one clump of three blades, so thinning the field also lightens each clump. */
export function grassThin(a: GeoAcc, seed: number) {
  const h = 0.3;
  for (let i = 0; i < 3; i++) {
    const ang = hash(seed * 3 + i) * Math.PI * 2 + i * 2.1, lean = 0.35, w = 0.045;
    const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz * w, pz = dx * w;
    const b1: V3 = [-px, 0, -pz], b2: V3 = [px, 0, pz], tip: V3 = [dx * h * lean, h, dz * h * lean];
    const c = i % 2 ? WOOD.grass : WOOD.grassD;
    tri(a, b1, b2, tip, c); tri(a, b1, tip, b2, shade(c, 0.85));
  }
}

/** A boulder: an irregular faceted lump, flat-topped, mossy on top. */
export function rock(a: GeoAcc, x: number, z: number, s: number, seed: number) {
  const n = 7, rings: V3[][] = [];
  const prof: [number, number][] = [[-0.1, 0.9], [0.25, 1.0], [0.6, 0.85], [0.85, 0.5]];
  prof.forEach(([y, r], i) => rings.push(ring('y', [x, y * s * 1.6, z], r * s * 1.5, r * s * 1.2, n, { jitter: 0.18, seed: seed * 5 + i, rot: seed })));
  loft(a, rings, (_c, nn) => (nn.y > 0.75 ? WOOD.moss : nn.y > 0.3 ? WOOD.rockL : nn.x - nn.z > 0.4 ? WOOD.rockD : WOOD.rock), { capEnd: true });
}

/** A grass clump: 5 tapering blades fanning out, two greens and a warm tip. */
export function grassTuft(a: GeoAcc, x: number, z: number, seed: number) {
  const h = 0.22 + hash(seed) * 0.2;
  for (let i = 0; i < 5; i++) {
    const ang = hash(seed * 3 + i) * Math.PI * 2, lean = 0.25 + hash(seed * 7 + i) * 0.35, w = 0.03;
    const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz * w, pz = dx * w;
    const base1: V3 = [x - px, 0, z - pz], base2: V3 = [x + px, 0, z + pz];
    const mid1: V3 = [x - px * 0.6 + dx * h * lean * 0.4, h * 0.55, z - pz * 0.6 + dz * h * lean * 0.4], mid2: V3 = [x + px * 0.6 + dx * h * lean * 0.4, h * 0.55, z + pz * 0.6 + dz * h * lean * 0.4];
    const tip: V3 = [x + dx * h * lean, h, z + dz * h * lean];
    const c = i % 2 ? WOOD.grass : WOOD.grassD;
    for (const [p, q, r] of [[base1, base2, mid2], [base1, mid2, mid1]] as V3[][]) { tri(a, p, q, r, c); tri(a, p, r, q, shade(c, 0.85)); }
    tri(a, mid1, mid2, tip, WOOD.grassTip); tri(a, mid1, tip, mid2, shade(WOOD.grassTip, 0.85));
  }
}
