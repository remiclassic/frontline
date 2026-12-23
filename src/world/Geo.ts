import * as THREE from 'three/webgpu';

function flat(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g;
  n.computeVertexNormals();
  return n;
}

function prismGeo() {
  // gable prism: triangle cross-section in XY, extruded along Z. Fits a unit box with its base at y = -0.5.
  const A = [-0.5, -0.5], B = [0.5, -0.5], T = [0, 0.5];
  const p: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const f = 0.5, k = -0.5;
  quad([A[0], A[1], f], [T[0], T[1], f], [T[0], T[1], k], [A[0], A[1], k]);
  quad([T[0], T[1], f], [B[0], B[1], f], [B[0], B[1], k], [T[0], T[1], k]);
  // Close the underside as well, including overhanging eaves and removable roof bays.
  quad([A[0], A[1], k], [B[0], B[1], k], [B[0], B[1], f], [A[0], A[1], f]);
  p.push(A[0], A[1], f, B[0], B[1], f, T[0], T[1], f);
  p.push(B[0], B[1], k, A[0], A[1], k, T[0], T[1], k);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

export const UNIT = {
  box: flat(new THREE.BoxGeometry(1, 1, 1)),
  cyl: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 8)),
  cyl6: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 6)),
  cone: flat(new THREE.ConeGeometry(0.5, 1, 6)),
  cone4: flat(new THREE.ConeGeometry(0.5, 1, 4)),
  ico: flat(new THREE.IcosahedronGeometry(0.5, 0)),
  ico1: flat(new THREE.IcosahedronGeometry(0.5, 1)),
  prism: prismGeo(),
  /** smoother round shapes for big landmarks: 16-sided cylinder, a half sphere on its flat face, and a cooling-tower shell */
  cyl16: flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 16)),
  dome: flat(new THREE.SphereGeometry(0.5, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
  cooling: coolingGeo(),
};

/** Hyperbolic cooling-tower shell, unit height (y -0.5..0.5) and unit base diameter, with its inside face so it reads from above. */
function coolingGeo() {
  const out: THREE.Vector2[] = [], inn: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, r = 0.34 + 0.16 * ((t - 0.75) / 0.75) ** 2; out.push(new THREE.Vector2(r, t - 0.5)); }
  for (let i = 10; i >= 0; i--) inn.push(new THREE.Vector2(out[i].x - 0.012, out[i].y));
  const g = mergeFlat([new THREE.LatheGeometry(out, 24), new THREE.LatheGeometry(inn, 24)]);
  return g;
}
function mergeFlat(gs: THREE.BufferGeometry[]) {
  const p: number[] = [];
  for (const g of gs) { const n = g.index ? g.toNonIndexed() : g; p.push(...(n.attributes.position.array as Float32Array)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

/** Accumulates transformed, vertex-coloured primitives into one flat-shaded geometry. */
export class GeoAcc {
  // Server workers still run procedural placement and collision generation.
  static geometryEnabled=true;
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];

  add(geo: THREE.BufferGeometry, m: THREE.Matrix4, color: number | THREE.Color, ao = 0.22) {
    if(!GeoAcc.geometryEnabled)return this;
    const c = typeof color === 'number' ? _c.set(color) : color;
    const P = geo.attributes.position, Nn = geo.attributes.normal;
    _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      const ly = P.getY(i);
      _v.fromBufferAttribute(P, i).applyMatrix4(m);
      _n.fromBufferAttribute(Nn, i).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      const k = 1 - ao * (0.5 - ly);
      this.col.push(c.r * k, c.g * k, c.b * k);
    }
    return this;
  }

  /** Primitive centred at (x, y, z) with size (sx, sy, sz) and Euler rotation. */
  prim(geo: THREE.BufferGeometry, x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number | THREE.Color, rx = 0, ry = 0, rz = 0, ao = 0.22) {
    _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ'));
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    return this.add(geo, _m, color, ao);
  }
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number | THREE.Color, rx = 0, ry = 0, rz = 0) {
    return this.prim(UNIT.box, x, y, z, sx, sy, sz, color, rx, ry, rz);
  }

  get vertexCount() { return this.pos.length / 3; }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/**
 * Tell the renderer that everything under `root` is gone for good.
 *
 * The renderer keeps a record (and a GPU uniform buffer) for every mesh it has drawn, and only lets go of it when the
 * mesh itself announces `dispose`. Disposing the geometry is not enough, and the materials here are shared and never
 * disposed, so without this every mesh ever removed from the scene stays in memory. Call it wherever meshes are
 * removed and not reused.
 */
export function release(root: THREE.Object3D | null | undefined) {
  if (!root) return;
  root.traverse((o) => { (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); });
}

/** Shared material for all vertex-coloured static + character geometry. */
export { actorMat as sharedMat } from '../render/Look';

const _rc = new THREE.Color(), _rt = new THREE.Color();
/**
 * Repaint a vertex-coloured geometry box by box (cosmetic finishes). Returns a new geometry, or the original if nothing matched.
 * With `only`, just the boxes painted in that colour change and their baked shading is kept.
 */
export function recolor(geo: THREE.BufferGeometry, palette: number[], only?: number): THREE.BufferGeometry {
  const src = geo.attributes.color as THREE.BufferAttribute;
  const out = new Float32Array(src.array as Float32Array);
  if (only !== undefined) _rt.set(only);
  let hit = false;
  for (let i = 0; i < src.count; i++) {
    let k = 1;
    if (only !== undefined) {
      k = out[i * 3 + 1] / Math.max(1e-5, _rt.g);
      if (Math.abs(out[i * 3] - _rt.r * k) > 0.012 || Math.abs(out[i * 3 + 2] - _rt.b * k) > 0.012 || k < 0.5 || k > 1.5) continue;
    }
    hit = true;
    const box = Math.floor(i / 36);
    _rc.set(palette[(box * 7 + (box >> 2)) % palette.length]);
    out[i * 3] = _rc.r * k; out[i * 3 + 1] = _rc.g * k; out[i * 3 + 2] = _rc.b * k;
  }
  if (!hit) return geo;
  const n = geo.clone();
  n.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return n;
}
