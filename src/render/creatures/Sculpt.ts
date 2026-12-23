import * as THREE from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';

/**
 * Hand-placed faceted shapes for the woodland characters (see docs/ART_DIRECTION.md §4–5).
 *
 * A shape is a list of rings (cross-sections with the same number of points) joined into flat-shaded quads, with
 * colour chosen per face from its centre and normal, so fur masks and trims follow the form. Rings are built by
 * hand for each species: nothing here is a sphere, cube or cone.
 */

export type V3 = [number, number, number];

/**
 * Level of detail being built: 0 hero, 1 near (§16 LOD1). At 1, rings use about half their points and parts
 * built with `fine()` are skipped, so the same builder code makes both levels.
 */
export const LOD = { level: 0 };
export const fine = () => LOD.level === 0;
/** colour of one face from its centre and outward normal */
export type Paint = (c: THREE.Vector3, n: THREE.Vector3) => number;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Vector3(), _col = new THREE.Color();
const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();

/** One flat triangle, wound counter-clockwise seen from outside. */
export function tri(acc: GeoAcc, a: V3, b: V3, c: V3, paint: Paint | number, shade = 1) {
  _a.set(...a); _b.set(...b); _c.set(...c);
  _e1.subVectors(_b, _a); _e2.subVectors(_c, _a);
  _n.crossVectors(_e1, _e2);
  if (_n.lengthSq() < 1e-14) return;
  _n.normalize();
  _m.copy(_a).add(_b).add(_c).multiplyScalar(1 / 3);
  _col.set(typeof paint === 'number' ? paint : paint(_m, _n));
  const r = _col.r * shade, g = _col.g * shade, bb = _col.b * shade;
  for (const p of [_a, _b, _c]) { acc.pos.push(p.x, p.y, p.z); acc.nor.push(_n.x, _n.y, _n.z); acc.col.push(r, g, bb); }
}

/** Quad a-b-c-d (counter-clockwise from outside) as two triangles, split along the shorter diagonal. */
export function quad(acc: GeoAcc, a: V3, b: V3, c: V3, d: V3, paint: Paint | number) {
  const ac = (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2, bd = (b[0] - d[0]) ** 2 + (b[1] - d[1]) ** 2 + (b[2] - d[2]) ** 2;
  if (ac <= bd) { tri(acc, a, b, c, paint); tri(acc, a, c, d, paint); } else { tri(acc, a, b, d, paint); tri(acc, b, c, d, paint); }
}

/**
 * Join rings into a closed tube. Each ring is listed counter-clockwise when looking from the first ring towards the
 * last one... the winding is checked per ring pair, so either direction works as long as all rings agree.
 * `capStart` / `capEnd` close the ends with a fan to the ring centre (or to a given apex point).
 */
export function loft(acc: GeoAcc, rings: V3[][], paint: Paint | number, opt: { capStart?: boolean | V3; capEnd?: boolean | V3; open?: boolean } = {}) {
  const n = rings[0].length;
  // orientation: make faces point away from the tube axis
  const centre = (r: V3[]): V3 => { let x = 0, y = 0, z = 0; for (const p of r) { x += p[0]; y += p[1]; z += p[2]; } return [x / r.length, y / r.length, z / r.length]; };
  let flip = false;
  {
    const r0 = rings[0], r1 = rings[1], c0 = centre(r0);
    _a.set(...r0[0]); _b.set(...r0[1 % n]); _c.set(...r1[0]);
    _e1.subVectors(_b, _a); _e2.subVectors(_c, _a); _n.crossVectors(_e1, _e2);
    _m.set(...c0); _m.subVectors(_a, _m);
    flip = _n.dot(_m) < 0;
  }
  const last = opt.open ? n - 1 : n;
  for (let r = 0; r < rings.length - 1; r++) {
    const A = rings[r], B = rings[r + 1];
    for (let i = 0; i < last; i++) {
      const j = (i + 1) % n;
      if (flip) quad(acc, A[j], A[i], B[i], B[j], paint); else quad(acc, A[i], A[j], B[j], B[i], paint);
    }
  }
  const cap = (r: V3[], apex: boolean | V3 | undefined, end: boolean) => {
    if (!apex) return;
    const c = apex === true ? centre(r) : apex;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if ((flip !== end)) tri(acc, c, r[i], r[j], paint); else tri(acc, c, r[j], r[i], paint);
    }
  };
  cap(rings[0], opt.capStart, false);
  cap(rings[rings.length - 1], opt.capEnd, true);
}

/**
 * A cross-section in a plane facing along an axis. `axis` is 'z' (ring in XY, for heads and muzzles pointing -Z),
 * 'y' (ring in XZ, for bodies and limbs) or 'x'. Points start at the top (or front) and go round evenly; `shape`
 * can push individual points in or out (k = 0 … n-1) and `jitter` roughens the outline like fur.
 */
export function ring(axis: 'x' | 'y' | 'z', at: V3, rx: number, ry: number, n: number, opt: { below?: number; shape?: (k: number, a: number) => number; jitter?: number; seed?: number; rot?: number; lift?: (k: number, a: number) => number } = {}): V3[] {
  const out: V3[] = [];
  if (LOD.level > 0 && n > 4) n = Math.max(4, Math.ceil(n / 2));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + (opt.rot ?? 0);
    let s = opt.shape ? opt.shape(k, a) : 1;
    if (opt.jitter) s *= 1 + (hash(k + (opt.seed ?? 0) * 31) - 0.5) * 2 * opt.jitter;
    const u = Math.sin(a) * rx * s, c = Math.cos(a), v = c * (c < 0 && opt.below !== undefined ? opt.below : ry) * s;
    const l = opt.lift ? opt.lift(k, a) : 0;
    if (axis === 'z') out.push([at[0] + u, at[1] + v, at[2] + l]);
    else if (axis === 'y') out.push([at[0] + u, at[1] + l, at[2] - v]);
    else out.push([at[0] + l, at[1] + v, at[2] + u]);
  }
  return out;
}

/**
 * Like `ring` around Y but only the arc from angle a0 to a1 (0 = front, -Z), as an open strip: for garments open at
 * the front such as vests. Loft arcs with `{ open: true }`.
 */
export function arc(at: V3, rx: number, ry: number, n: number, a0: number, a1: number, opt: { jitter?: number; seed?: number; lift?: (k: number, a: number) => number } = {}): V3[] {
  if (LOD.level > 0 && n > 4) n = Math.max(4, Math.ceil(n / 2));
  const out: V3[] = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    let s = 1;
    if (opt.jitter) s *= 1 + (hash(k + (opt.seed ?? 0) * 31) - 0.5) * 2 * opt.jitter;
    out.push([at[0] + Math.sin(a) * rx * s, at[1] + (opt.lift ? opt.lift(k, a) : 0), at[2] - Math.cos(a) * ry * s]);
  }
  return out;
}

/** A pointed fin (fur tuft, cloth point): a thin wedge from a base edge a–b out to a tip, `t` thick. */
export function fin(acc: GeoAcc, a: V3, b: V3, tip: V3, t: number, paint: Paint | number) {
  // thickness along the normal of the fin plane
  _e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _e2.set(tip[0] - a[0], tip[1] - a[1], tip[2] - a[2]);
  _n.crossVectors(_e1, _e2).normalize().multiplyScalar(t / 2);
  const off = (p: V3, s: number): V3 => [p[0] + _n.x * s, p[1] + _n.y * s, p[2] + _n.z * s];
  const a1 = off(a, 1), b1 = off(b, 1), a2 = off(a, -1), b2 = off(b, -1);
  tri(acc, a1, b1, tip, paint); tri(acc, b2, a2, tip, paint);
  tri(acc, b1, a1, a2, paint); tri(acc, b1, a2, b2, paint);
}

/** Flat plate with thickness from an outline (counter-clockwise seen from the front, +normal side). */
export function plate(acc: GeoAcc, pts: V3[], normal: V3, t: number, front: Paint | number, back?: Paint | number, edge?: Paint | number) {
  const nx = normal[0] * t / 2, ny = normal[1] * t / 2, nz = normal[2] * t / 2;
  const F = pts.map((p): V3 => [p[0] + nx, p[1] + ny, p[2] + nz]), B = pts.map((p): V3 => [p[0] - nx, p[1] - ny, p[2] - nz]);
  // fan from the outline's centre on both faces
  let cx = 0, cy = 0, cz = 0; for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= pts.length; cy /= pts.length; cz /= pts.length;
  const cf: V3 = [cx + nx, cy + ny, cz + nz], cb: V3 = [cx - nx, cy - ny, cz - nz];
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    tri(acc, cf, F[i], F[j], front);
    tri(acc, cb, B[j], B[i], back ?? front);
    quad(acc, F[j], F[i], B[i], B[j], edge ?? back ?? front);
  }
}

/** Apply a transform to everything added since `from` (vertex index), e.g. to mirror or place a part. */
export function transformSince(acc: GeoAcc, from: number, m: THREE.Matrix4) {
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const flipWinding = m.determinant() < 0;
  for (let i = from; i < acc.pos.length / 3; i++) {
    _a.set(acc.pos[i * 3], acc.pos[i * 3 + 1], acc.pos[i * 3 + 2]).applyMatrix4(m);
    _n.set(acc.nor[i * 3], acc.nor[i * 3 + 1], acc.nor[i * 3 + 2]).applyMatrix3(nm).normalize();
    acc.pos[i * 3] = _a.x; acc.pos[i * 3 + 1] = _a.y; acc.pos[i * 3 + 2] = _a.z;
    acc.nor[i * 3] = _n.x; acc.nor[i * 3 + 1] = _n.y; acc.nor[i * 3 + 2] = _n.z;
  }
  if (flipWinding) for (let i = from; i < acc.pos.length / 3; i += 3) {
    for (const arr of [acc.pos, acc.nor, acc.col]) for (let k = 0; k < 3; k++) { const t = arr[(i + 1) * 3 + k]; arr[(i + 1) * 3 + k] = arr[(i + 2) * 3 + k]; arr[(i + 2) * 3 + k] = t; }
  }
}

export function hash(i: number) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export const mix = (a: number, b: number, t: number) => {
  const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), bl = (a & 255) + (((b & 255) - (a & 255)) * t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};
/** darker (k < 1) or lighter (k > 1) version of a colour */
export const shade = (c: number, k: number) => (k <= 1 ? mix(0, c, k) : mix(c, 0xffffff, Math.min(1, k - 1)));
