import * as THREE from 'three/webgpu';
import type { FactionId } from '../../sim/Factions';

/**
 * Faction cultures for the woodland look (docs/ART_DIRECTION.md §8). Internal faction ids stay as they were in
 * 0.6, so saves, scenarios and campaigns are untouched; only names and cloth colours change.
 *
 * Signature characters keep their own colours (the fox's crimson, the badger's purple…) on every side; the faction
 * shows on shoulder patches and in the interface. `cloth()` is the optional full faction-uniform override: it swaps
 * the crimson and gold families for a faction's primary and trim, keeping each face's shading.
 */
export interface Culture { name: string; primary: number; primaryL: number; primaryD: number; trim: number; trimD: number }

export const CULTURE: Record<FactionId, Culture> = {
  nwc: { name: 'The Golden Crown', primary: 0x9c2a22, primaryL: 0xb8372c, primaryD: 0x6e1c17, trim: 0xd9a531, trimD: 0xa87a22 },
  mdp: { name: 'The Blackthorn Order', primary: 0x5a3270, primaryL: 0x6e4088, primaryD: 0x3c2050, trim: 0xc4c8cc, trimD: 0x8e9398 },
  aurora: { name: 'The Frostborn', primary: 0x7fa8cc, primaryL: 0x9cc0de, primaryD: 0x56789a, trim: 0x8a9298, trimD: 0x5e666c },
  karst: { name: 'The Sunstone League', primary: 0xc98a2e, primaryL: 0xdca043, primaryD: 0x9a6620, trim: 0xa8743e, trimD: 0x7a522a },
  tidewater: { name: 'The Tidewatch Alliance', primary: 0x1f7a78, primaryL: 0x2a9592, primaryD: 0x155654, trim: 0xd0a646, trimD: 0x9c7a2e },
  ironwood: { name: 'The Ironwood Pact', primary: 0x5c6a2e, primaryL: 0x70803a, primaryD: 0x404a20, trim: 0x7c8186, trimD: 0x54585c },
};

const base = CULTURE.nwc;
const _s = new THREE.Color(), _d = new THREE.Color();
const cache = new Map<THREE.BufferGeometry, Map<FactionId, THREE.BufferGeometry>>();

/** The same geometry with its Golden Crown cloth and trim recoloured for `faction` (cached; nwc returns it as is). */
export function cloth(geo: THREE.BufferGeometry, faction: FactionId): THREE.BufferGeometry {
  if (faction === 'nwc') return geo;
  let per = cache.get(geo);
  if (!per) { per = new Map(); cache.set(geo, per); }
  const hit = per.get(faction);
  if (hit) return hit;
  const c = CULTURE[faction];
  const pairs: [number, number][] = [[base.primary, c.primary], [base.primaryL, c.primaryL], [base.primaryD, c.primaryD], [base.trim, c.trim], [base.trimD, c.trimD]];
  const src = geo.attributes.color as THREE.BufferAttribute, out = new Float32Array(src.array as Float32Array);
  for (let i = 0; i < src.count; i++) {
    const r = out[i * 3], g = out[i * 3 + 1], b = out[i * 3 + 2];
    for (const [from, to] of pairs) {
      _s.set(from);
      // the face colour is the palette colour times a shading factor k (ambient occlusion in GeoAcc boxes)
      const k = (r * _s.r + g * _s.g + b * _s.b) / (_s.r * _s.r + _s.g * _s.g + _s.b * _s.b);
      if (k < 0.55 || k > 1.45 || Math.abs(r - _s.r * k) > 0.006 || Math.abs(g - _s.g * k) > 0.006 || Math.abs(b - _s.b * k) > 0.006) continue;
      _d.set(to);
      out[i * 3] = _d.r * k; out[i * 3 + 1] = _d.g * k; out[i * 3 + 2] = _d.b * k;
      break;
    }
  }
  const n = geo.clone();
  n.setAttribute('color', new THREE.BufferAttribute(out, 3));
  per.set(faction, n);
  return n;
}

/** Keep the previous soldier art available for comparison with ?classic. */
export const WOODLAND = typeof location === 'undefined' || !new URLSearchParams(location.search).has('classic');
