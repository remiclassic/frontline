import { WORLD_HALF } from './Layout';

export const MAT_STONE = 0, MAT_WOOD = 1, MAT_METAL = 2, MAT_SAND = 3;

export interface Collider {
  kind: 0 | 1; // 0 box, 1 cylinder
  trunk?: boolean;
  surface?: import('./GunSurfaces').Surface;
  /** An independently fading training prop. Solid to the player and eye. */
  fadeForChase?: boolean;
  x: number; z: number;
  hx: number; hz: number;
  c: number; s: number;
  r: number;
  y0: number; y1: number;
  mat: number;
  stamp: number;
  bx0: number; bx1: number; bz0: number; bz1: number;
}

export interface RayHit { t: number; nx: number; ny: number; nz: number; mat: number; collider?: Collider; }

const CELL = 8;

/** Static + dynamic obstacle set in a uniform grid. Used for movement, bullets and line of sight. */
export class ColliderWorld {
  /** grid cells per side and half the side length; follow the active map's size at clear() */
  private N = Math.ceil((WORLD_HALF * 2) / CELL);
  private half = WORLD_HALF;
  private cells: (Collider[] | undefined)[] = new Array(this.N * this.N);
  private stamp = 1;
  count = 0;

  /** every static collider, for one-off bakes such as the vehicle nav grid */
  all: Collider[] = [];

  onChange?: (c: Collider) => void;
  clear() { this.onChange = undefined; this.half = WORLD_HALF; this.N = Math.ceil((WORLD_HALF * 2) / CELL); this.cells = new Array(this.N * this.N); this.all = []; this.count = 0; }

  private insert(c: Collider) {
    this.all.push(c);
    this.index(c);
    this.count++; this.onChange?.(c);
  }

  /** Reuse a removed building's exact footprint and material on match reset. */
  restore(c: Collider) {
    c.stamp = 0;
    this.insert(c);
  }

  private index(c: Collider) {
    const x0 = Math.max(0, Math.floor((c.bx0 + this.half) / CELL)), x1 = Math.min(this.N - 1, Math.floor((c.bx1 + this.half) / CELL));
    const z0 = Math.max(0, Math.floor((c.bz0 + this.half) / CELL)), z1 = Math.min(this.N - 1, Math.floor((c.bz1 + this.half) / CELL));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const k = iz * this.N + ix;
      (this.cells[k] ??= []).push(c);
    }
  }

  addBox(x: number, z: number, hx: number, hz: number, yaw: number, y0: number, y1: number, mat = MAT_STONE): Collider {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const ex = Math.abs(hx * c) + Math.abs(hz * s), ez = Math.abs(hx * s) + Math.abs(hz * c);
    const col: Collider = { kind: 0, x, z, hx, hz, c, s, r: Math.hypot(hx, hz), y0, y1, mat, stamp: 0, bx0: x - ex, bx1: x + ex, bz0: z - ez, bz1: z + ez };
    this.insert(col);
    return col;
  }

  addCyl(x: number, z: number, r: number, y0: number, y1: number, mat = MAT_WOOD): Collider {
    const col: Collider = { kind: 1, x, z, hx: r, hz: r, c: 1, s: 0, r, y0, y1, mat, stamp: 0, bx0: x - r, bx1: x + r, bz0: z - r, bz1: z + r };
    this.insert(col);
    return col;
  }

  /** Restored doors and sections may have been reinserted in any order.
   * Resolve simultaneous contacts consistently across replays. */
  stabilizeContacts() {
    const compare = (a: Collider, b: Collider) => a.x-b.x || a.z-b.z || a.y0-b.y0 ||
      a.y1-b.y1 || a.hx-b.hx || a.hz-b.hz || a.c-b.c || a.s-b.s || a.r-b.r || a.mat-b.mat;
    for (const bin of this.cells) if (bin && bin.length>1) bin.sort(compare);
  }

  remove(c: Collider) {
    const ai = this.all.lastIndexOf(c);
    if (ai >= 0) this.all.splice(ai, 1);
    this.unindex(c);
    this.count--; this.onChange?.(c);
  }

  private unindex(c: Collider) {
    const x0 = Math.max(0, Math.floor((c.bx0 + this.half) / CELL)), x1 = Math.min(this.N - 1, Math.floor((c.bx1 + this.half) / CELL));
    const z0 = Math.max(0, Math.floor((c.bz0 + this.half) / CELL)), z1 = Math.min(this.N - 1, Math.floor((c.bz1 + this.half) / CELL));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const l = this.cells[iz * this.N + ix];
      if (!l) continue;
      const i = l.indexOf(c);
      if (i >= 0) l.splice(i, 1);
    }
  }

  /** Keep the same collider and its slot in all while a loose prop rolls.
   * Navigation needs both the vacated cells and the new footprint. */
  moveCylinder(c: Collider, x:number, z:number, r:number, y0:number, y1:number) {
    this.onChange?.(c);
    this.unindex(c);
    c.x=x; c.z=z; c.hx=c.hz=c.r=r; c.y0=y0; c.y1=y1;
    c.bx0=x-r; c.bx1=x+r; c.bz0=z-r; c.bz1=z+r;
    this.index(c);
    this.onChange?.(c);
  }

  /** Collect colliders whose bounds are within r of (x, z). */
  near(x: number, z: number, r: number, out: Collider[]) {
    out.length = 0;
    const st = ++this.stamp;
    const x0 = Math.max(0, Math.floor((x - r + this.half) / CELL)), x1 = Math.min(this.N - 1, Math.floor((x + r + this.half) / CELL));
    const z0 = Math.max(0, Math.floor((z - r + this.half) / CELL)), z1 = Math.min(this.N - 1, Math.floor((z + r + this.half) / CELL));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const l = this.cells[iz * this.N + ix];
      if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const c = l[i];
        if (c.stamp === st) continue;
        c.stamp = st;
        out.push(c);
      }
    }
    return out;
  }

  /** Push a circle out of obstacles overlapping the vertical span [feetY + step, feetY + height]. Mutates p. */
  resolveCircle(p: { x: number; z: number }, radius: number, feetY: number, height: number, step = 0.45, ignore?: Collider): boolean {
    let moved = false;
    const x0 = Math.max(0, Math.floor((p.x - radius + this.half) / CELL)), x1 = Math.min(this.N - 1, Math.floor((p.x + radius + this.half) / CELL));
    const z0 = Math.max(0, Math.floor((p.z - radius + this.half) / CELL)), z1 = Math.min(this.N - 1, Math.floor((p.z + radius + this.half) / CELL));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const l = this.cells[iz * this.N + ix];
      if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const c = l[i];
        if (c === ignore || c.y1 <= feetY + step || c.y0 >= feetY + height) continue;
        if (resolveCircleCollider(p,radius,c)) moved = true;
      }
    }
    return moved;
  }

  /** A second wall can project the character back into the first. Revisit
   * contacts in tight corners, keeping the common free-space path to one query. */
  resolveCharacter(p: { x: number; z: number }, radius: number, feetY: number, height: number) {
    for (let i = 0; i < 4; i++) {
      const x = p.x, z = p.z;
      if (!this.resolveCircle(p, radius, feetY, height) ||
          Math.abs(p.x-x) + Math.abs(p.z-z) < 1e-6) break;
    }
  }

  /** Sweep the top of a character's collision column against undersides.
   * Side walls merely touching the column do not obstruct a stance change. */
  ceiling(x: number, z: number, radius: number, from: number, to: number) {
    const x0 = Math.max(0, Math.floor((x-radius+this.half)/CELL)), x1 = Math.min(this.N-1, Math.floor((x+radius+this.half)/CELL));
    const z0 = Math.max(0, Math.floor((z-radius+this.half)/CELL)), z1 = Math.min(this.N-1, Math.floor((z+radius+this.half)/CELL));
    for (let iz=z0; iz<=z1; iz++) for (let ix=x0; ix<=x1; ix++) {
      const cell = this.cells[iz*this.N + ix];
      if (!cell) continue;
      for (const c of cell) {
        if (c.y0 < from-1e-5 || c.y0 >= to) continue;
        const dx = x-c.x, dz = z-c.z;
        if (c.kind === 1) {
          if (dx*dx + dz*dz < (radius+c.r)**2) to = c.y0;
        } else {
          const u = Math.max(0, Math.abs(dx*c.c-dz*c.s)-c.hx);
          const v = Math.max(0, Math.abs(dx*c.s+dz*c.c)-c.hz);
          if (u*u + v*v < radius*radius) to = c.y0;
        }
      }
    }
    return to;
  }

  /** Highest obstacle top under (x, z) that can be stood on from feetY (within step). */
  groundTop(x: number, z: number, feetY: number, step = 0.45): number {
    let best = -1e9;
    const ix = Math.floor((x + this.half) / CELL), iz = Math.floor((z + this.half) / CELL);
    if (ix < 0 || iz < 0 || ix >= this.N || iz >= this.N) return best;
    const l = this.cells[iz * this.N + ix];
    if (!l) return best;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c.y1 > feetY + step || c.y1 <= best) continue;
      const dx = x - c.x, dz = z - c.z;
      if (c.kind === 1) {
        if (dx * dx + dz * dz < c.r * c.r) best = c.y1;
      } else {
        const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
        // A rotated shared edge can round just outside both adjoining slabs.
        if (Math.abs(lx) <= c.hx + 1e-7 && Math.abs(lz) <= c.hz + 1e-7) best = c.y1;
      }
    }
    return best;
  }

  /** Ray vs all colliders (grid DDA). dir must be normalised. Returns true and fills hit when something is closer than maxDist. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, hit: RayHit): boolean {
    hit.collider = undefined;
    const st = ++this.stamp;
    let best = maxDist;
    let found = false;
    let cx = Math.floor((ox + this.half) / CELL), cz = Math.floor((oz + this.half) / CELL);
    const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
    const tDX = dx !== 0 ? Math.abs(CELL / dx) : 1e30, tDZ = dz !== 0 ? Math.abs(CELL / dz) : 1e30;
    let tMX = dx !== 0 ? ((cx + (dx > 0 ? 1 : 0)) * CELL - this.half - ox) / dx : 1e30;
    let tMZ = dz !== 0 ? ((cz + (dz > 0 ? 1 : 0)) * CELL - this.half - oz) / dz : 1e30;
    let t = 0;
    for (let guard = 0; guard < 400 && t <= best; guard++) {
      if (cx >= 0 && cz >= 0 && cx < this.N && cz < this.N) {
        const l = this.cells[cz * this.N + cx];
        if (l) {
          for (let i = 0; i < l.length; i++) {
            const c = l[i];
            if (c.stamp === st) continue;
            c.stamp = st;
            const th = c.kind === 0 ? rayBox(c, ox, oy, oz, dx, dy, dz, best, hit) : rayCyl(c, ox, oy, oz, dx, dy, dz, best, hit);
            if (th < best) { best = th; found = true; hit.mat = c.mat; hit.collider = c; }
          }
        }
      } else if ((cx < 0 && stepX < 0) || (cx >= this.N && stepX > 0) || (cz < 0 && stepZ < 0) || (cz >= this.N && stepZ > 0)) break;
      if (tMX < tMZ) { t = tMX; tMX += tDX; cx += stepX; } else { t = tMZ; tMZ += tDZ; cz += stepZ; }
    }
    if (found) hit.t = best;
    return found;
  }
}

/** Project out of one obstacle. The displacement gives the contact normal and depth. */
export function resolveCircleCollider(p:{x:number;z:number}, radius:number, c:Collider) {
  if (c.kind === 0) return resolveCircleBox(p,radius,c);
  const dx=p.x-c.x, dz=p.z-c.z, rr=radius+c.r;
  const d2=dx*dx+dz*dz;
  if (d2 >= rr*rr) return false;
  const d=Math.sqrt(d2);
  p.x=c.x+(d ? dx/d : 1)*rr;
  p.z=c.z+(d ? dz/d : 0)*rr;
  return true;
}

// Grid obstacles and live vehicles share the same rounded corner and side contacts.
export type OrientedBox = Pick<Collider, 'x' | 'z' | 'hx' | 'hz' | 'c' | 's' | 'y0' | 'y1'>;
export function resolveCircleBox(p: { x: number; z: number }, radius: number, c: OrientedBox): boolean {
  const dx = p.x - c.x, dz = p.z - c.z;
  const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
  const qx = lx < -c.hx ? -c.hx : lx > c.hx ? c.hx : lx;
  const qz = lz < -c.hz ? -c.hz : lz > c.hz ? c.hz : lz;
  const ox = lx - qx, oz = lz - qz;
  const d2 = ox * ox + oz * oz;
  if (d2 >= radius * radius) return false;
  let nlx: number, nlz: number;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    nlx = qx + (ox / d) * radius;
    nlz = qz + (oz / d) * radius;
  } else {
    // centre is inside the box: exit through the nearest face
    const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
    if (px < pz) { nlx = (lx >= 0 ? 1 : -1) * (c.hx + radius); nlz = lz; }
    else { nlx = lx; nlz = (lz >= 0 ? 1 : -1) * (c.hz + radius); }
  }
  p.x = c.x + nlx * c.c + nlz * c.s;
  p.z = c.z - nlx * c.s + nlz * c.c;
  return true;
}

/** Ray vs oriented box collider. Returns t (or >= best if no closer hit) and writes the normal into hit. */
export function rayBox(c: OrientedBox, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, best: number, hit: RayHit): number {
  const rx = ox - c.x, rz = oz - c.z;
  const lox = rx * c.c - rz * c.s, loz = rx * c.s + rz * c.c;
  const ldx = dx * c.c - dz * c.s, ldz = dx * c.s + dz * c.c;
  let tmin = 0, tmax = best, axis = -1, sign = 0;
  // x slab
  if (Math.abs(ldx) < 1e-9) { if (lox < -c.hx || lox > c.hx) return 1e30; }
  else {
    let t1 = (-c.hx - lox) / ldx, t2 = (c.hx - lox) / ldx, sg = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
    if (t1 > tmin) { tmin = t1; axis = 0; sign = sg; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return 1e30;
  }
  // y slab
  if (Math.abs(dy) < 1e-9) { if (oy < c.y0 || oy > c.y1) return 1e30; }
  else {
    let t1 = (c.y0 - oy) / dy, t2 = (c.y1 - oy) / dy, sg = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
    if (t1 > tmin) { tmin = t1; axis = 1; sign = sg; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return 1e30;
  }
  // z slab
  if (Math.abs(ldz) < 1e-9) { if (loz < -c.hz || loz > c.hz) return 1e30; }
  else {
    let t1 = (-c.hz - loz) / ldz, t2 = (c.hz - loz) / ldz, sg = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; sg = 1; }
    if (t1 > tmin) { tmin = t1; axis = 2; sign = sg; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return 1e30;
  }
  if (axis < 0) return 1e30; // origin inside the box: ignore
  if (axis === 0) { hit.nx = sign * c.c; hit.ny = 0; hit.nz = -sign * c.s; }
  else if (axis === 1) { hit.nx = 0; hit.ny = sign; hit.nz = 0; }
  else { hit.nx = sign * c.s; hit.ny = 0; hit.nz = sign * c.c; }
  return tmin;
}

function rayCyl(c: Collider, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, best: number, hit: RayHit): number {
  const rx = ox - c.x, rz = oz - c.z;
  const a = dx * dx + dz * dz;
  const cc = rx * rx + rz * rz - c.r * c.r;
  if (a > 1e-9) {
    const b = rx * dx + rz * dz;
    const disc = b * b - a * cc;
    if (disc < 0) return 1e30;
    const sq = Math.sqrt(disc);
    const t = (-b - sq) / a;
    if (t >= 0 && t < best) {
      const y = oy + dy * t;
      if (y >= c.y0 && y <= c.y1) {
        hit.nx = (rx + dx * t) / c.r; hit.ny = 0; hit.nz = (rz + dz * t) / c.r;
        return t;
      }
    }
    if (t > best) return 1e30;
  } else if (cc > 0) return 1e30;
  // top cap
  if (oy > c.y1 && dy < 0) {
    const t = (c.y1 - oy) / dy;
    if (t < best) {
      const px = rx + dx * t, pz = rz + dz * t;
      if (px * px + pz * pz <= c.r * c.r) { hit.nx = 0; hit.ny = 1; hit.nz = 0; return t; }
    }
  }
  return 1e30;
}

export function raySphere(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, cx: number, cy: number, cz: number, r: number): number {
  const mx = ox - cx, my = oy - cy, mz = oz - cz;
  const b = mx * dx + my * dy + mz * dz;
  const c = mx * mx + my * my + mz * mz - r * r;
  if (c > 0 && b > 0) return 1e30;
  const disc = b * b - c;
  if (disc < 0) return 1e30;
  const t = -b - Math.sqrt(disc);
  return t < 0 ? 0 : t;
}
