import * as THREE from 'three/webgpu';
import type { CoverField } from './CoverField';

/**
 * Per-instance levels of detail for the woodland vegetation (Phase 7B §9).
 *
 * Each tree sector keeps its instances (matrix, colour, position) once, and one InstancedMesh per level.
 * As the camera moves, every instance is written into the mesh of the level its distance calls for:
 *  - trees: full model near, a simpler model at mid range, a silhouette in the distance; the distant level casts no
 *    shadow (it lies outside the shadow map's reach anyway, and skipping it keeps it out of the shadow pass's work);
 *  - ground cover: the full clump near, then only a share of the clumps (a fixed, random-looking subset, so nothing
 *    flickers) as a lighter clump, out to the culler's ground-cover range.
 * The sector's meshes share one bounding sphere, so the view culling and the distance culler (Culler.ts) treat them as
 * one unit. Re-sorting happens when the camera has moved 4 m, or when a sector the culler had hidden comes back.
 */
export interface VegLevels {
  /** geometry per level: trees 3 (near, mid, far), ground cover 2 (near, thinned) */
  geos: THREE.BufferGeometry[];
  shadow: boolean[];
  grass: boolean;
  /** Offset the switch distances per tree so a grove never changes as a unit. */
  stagger?: boolean;
  /** Large crowns occupy more screen space at the same distance. */
  rangeScale?: number;
}
interface Group {
  levels: VegLevels; n: number;
  mats: Float32Array; cols: Float32Array; xz: Float32Array; keep: Float32Array;
  meshes: THREE.InstancedMesh[];
  sphere: THREE.Sphere;
  /** the level every instance is in, -1 when mixed, -2 when not yet written */
  uniform: number;
  stale: boolean;
}

/** distances in metres; the quality preset sets them, touch devices take 70 % */
export interface VegRanges { near: number; mid: number; grassNear: number; grassKeep: number; sparse?: boolean }

/** A sector can have several empty detail levels. Exclude them before Three
 * sorts and prepares materials for each pass. Keep visible for the distance
 * culler and the next re-sort. Shader warm-up disables frustum culling. */
export class VegetationMesh extends THREE.InstancedMesh {
  override intersectsFrustum(frustum: Parameters<THREE.InstancedMesh['intersectsFrustum']>[0]) {
    return this.count > 0 && super.intersectsFrustum(frustum);
  }
}

export class VegLod {
  groups: Group[] = [];
  cover: CoverField[] = [];
  /** every mesh made here that holds ground cover (the quality's ground-cover switch and range apply to them) */
  grassMeshes: THREE.InstancedMesh[] = [];
  r: VegRanges = { near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 };
  private last = new THREE.Vector3(1e9, 0, 1e9);
  private t = 0;
  /** instances written at the last re-sort, for the stats */
  written = 0;

  add(levels: VegLevels, mats: Float32Array, cols: Float32Array, mat: THREE.Material, receive: boolean): THREE.InstancedMesh[] {
    const n = mats.length / 16, xz = new Float32Array(n * 2), keep = new Float32Array(n);
    const c = new THREE.Vector3(), box = new THREE.Box3();
    let maxS = 1, radius = 0;
    for (const g of levels.geos) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      radius=Math.max(radius,g.boundingSphere!.radius+g.boundingSphere!.center.length());
    }
    for (let i = 0; i < n; i++) {
      const x = mats[i * 16 + 12], y = mats[i * 16 + 13], z = mats[i * 16 + 14];
      xz[i * 2] = x; xz[i * 2 + 1] = z;
      box.expandByPoint(c.set(x, y, z));
      for(let j=i*16;j<i*16+12;j+=4) maxS=Math.max(maxS,Math.hypot(mats[j],mats[j+1],mats[j+2]));
      // a stable share for thinning: a hash of the position, not the order instances were placed in
      const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
      keep[i] = h - Math.floor(h);
    }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    sphere.radius += maxS * radius + 0.6; // include branch sway
    const meshes = levels.geos.map((g, l) => {
      const m = new VegetationMesh(g, mat, n);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      m.count = 0;
      m.castShadow = levels.shadow[l];
      m.receiveShadow = receive && l<2;
      m.matrixAutoUpdate = false;
      m.boundingSphere = sphere.clone();
      m.userData.vegLevel = l;
      if (levels.grass) this.grassMeshes.push(m);
      return m;
    });
    this.groups.push({ levels, n, mats, cols, xz, keep, meshes, sphere, uniform: -2, stale: true });
    return meshes;
  }

  setRanges(r: VegRanges, touch: boolean, scale = 1) {
    const k = touch ? 0.7 : 1;
    const nr = {
      near: r.near * k * scale, mid: r.mid * k * scale,
      grassNear: Math.min(60, r.grassNear * scale) * k,
      grassKeep: Math.min(1, r.grassKeep * scale) * (touch ? 0.6 : 1),
      sparse: r.sparse,
    };
    if (nr.near === this.r.near && nr.mid === this.r.mid && nr.grassNear === this.r.grassNear && nr.grassKeep === this.r.grassKeep && nr.sparse===this.r.sparse) return;
    this.r = nr;
    this.t = 0;
    for (const field of this.cover) field.invalidate();
    for (const g of this.groups) { g.uniform = -2; g.stale = true; }
  }

  private level(g: Group, i: number, cx: number, cz: number): number {
    const d = g.levels.stagger ?
      Math.hypot(g.xz[i * 2] - cx, g.xz[i * 2 + 1] - cz, g.mats[i*16+13]+4-this.last.y) * (0.93+g.keep[i]*0.14) :
      Math.hypot(g.xz[i * 2] - cx, g.xz[i * 2 + 1] - cz);
    if (g.levels.grass) return d < this.r.grassNear ? 0 : g.keep[i] < this.r.grassKeep ? 1 : -1;
    const scale=g.levels.rangeScale??1;
    return d < this.r.near*scale ? 0 : d < this.r.mid*scale ? 1 : 2;
  }

  /** Re-sort instances between levels. Cheap when the camera has not moved: only sectors that came back into view. */
  update(dt: number, cam: THREE.Vector3, force = false) {
    this.t -= dt;
    const moved = cam.distanceToSquared(this.last) > 16;
    if (!force && !moved && this.t > 0) return;
    this.t = 0.25;
    if (moved || force) this.last.copy(cam);
    const cx = this.last.x, cz = this.last.z;
    this.written = 0;
    for (const field of this.cover) this.written+=field.update(this.last,this.r,moved||force);
    for (const g of this.groups) {
      const shown = g.meshes[0].visible;
      if (!shown && !force) { g.stale = true; continue; }
      if (!moved && !g.stale && !force) continue;
      g.stale = false;
      // the whole sector at one level? (its nearest and farthest points fall in the same band)
      const dc = g.levels.stagger ? this.last.distanceTo(g.sphere.center) : Math.hypot(g.sphere.center.x - cx, g.sphere.center.z - cz);
      const lo = Math.max(0, dc - g.sphere.radius)*(g.levels.stagger?0.93:1), hi = (dc + g.sphere.radius)*(g.levels.stagger?1.07:1);
      const scale=g.levels.rangeScale??1;
      const band = (d: number) => (g.levels.grass ? (d < this.r.grassNear ? 0 : 1) : d < this.r.near*scale ? 0 : d < this.r.mid*scale ? 1 : 2);
      const uni = !g.levels.grass && band(lo) === band(hi) ? band(lo) : -1;
      if (uni >= 0 && g.uniform === uni) continue;
      g.uniform = uni;
      const counts = g.meshes.map(() => 0);
      for (let i = 0; i < g.n; i++) {
        const l = uni >= 0 ? uni : this.level(g, i, cx, cz);
        if (l < 0) continue;
        const m = g.meshes[l], j = counts[l]++;
        (m.instanceMatrix.array as Float32Array).set(g.mats.subarray(i * 16, i * 16 + 16), j * 16);
        (m.instanceColor!.array as Float32Array).set(g.cols.subarray(i * 3, i * 3 + 3), j * 3);
      }
      g.meshes.forEach((m, l) => {
        m.count = counts[l];
        if (counts[l]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
        this.written += counts[l];
      });
    }
  }
}
