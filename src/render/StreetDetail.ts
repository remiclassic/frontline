import type { GeoAcc } from '../world/Geo';
import { lab } from './LivingWorld';

// Sparse during construction, packed once in the same order as the LOD
// ranges. Unmarked blocks keep their original layout and material.
export const streetTags = new WeakMap<GeoAcc, number[]>();
export function markStreet(a: GeoAcc, start: number, kind:'flower'|'tree'|'cloth'|'stone', base: number, scale: number) {
  if (!lab || start === a.vertexCount) return;
  let tags = streetTags.get(a);
  if (!tags) streetTags.set(a, tags = []);
  // The integer part identifies one fabric panel, the fractional part
  // gives the drop below its support. Do not interpolate a different
  // displacement across the finer triangles of the embroidery.
  const panel = 1 + Math.abs(Math.round(a.pos[start*3] + .45*a.pos[start*3+2]));
  for (let i=start; i<a.vertexCount; i++) {
    const h = a.pos[3*i+1] - base;
    tags[i] = kind === 'stone' ? 5 + scale + Math.max(-.11, Math.min(.025,h*3)) :
      kind === 'tree' ? 2 + Math.max(0,h-2.35)*scale :
      kind === 'flower' ? Math.min(.24, Math.max(0,h)*scale) :
      Math.max(-.27, Math.min(0,h)*scale)-panel;
  }
}
