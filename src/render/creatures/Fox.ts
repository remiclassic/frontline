import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import { loft, ring, arc, fin, plate, tri, quad, transformSince, shade, LOD, fine, type V3, type Paint } from './Sculpt';
import { cloth, CULTURE } from './Culture';
import type { FactionId } from '../../sim/Factions';

/**
 * Hawthorn, the red fox Squad Leader: the Phase 7 benchmark character (docs/ART_DIRECTION.md §2–7, §17).
 *
 * Every part is built in the same space as the 0.6 soldier rig parts it replaces, so the existing IK skeleton poses
 * it unchanged: head from the neck pivot (face towards -Z), torso in spine space, arms hanging down -Y from the
 * shoulder, legs down -Y from the hip, weapon with the grip at the origin and the barrel along -Z.
 */

// fur (§7)
export const FOX = { fur: 0xc8642a, furD: 0xa24e1f, furL: 0xdc7a3a, white: 0xf1e6d2, whiteD: 0xd9cbb2, dark: 0x2a1d16, nose: 0x1a1210, iris: 0xe8a33a, inner: 0x6b3a22 };
// Golden Crown (§8) and materials (§7)
export const KIT = {
  crimson: 0x9c2a22, crimsonD: 0x6e1c17, crimsonL: 0xb8372c, gold: 0xd9a531, goldD: 0xa87a22,
  leather: 0x6b4226, leatherL: 0x8a5a36, leatherD: 0x46291a, canvas: 0x8f7f57, canvasL: 0xb7a47a, canvasD: 0x5e5338,
  shirt: 0xb8a37c, trousers: 0x3c3d2a, trousersD: 0x2c2d1f, trousersL: 0x4a4b34,
  olive: 0x4d4a30, oliveD: 0x3a3824, oliveL: 0x625e3c, kilt: 0x4b4c2e, kiltD: 0x393a23, kiltL: 0x5a5b37,
  ochre: 0xa8743a, ochreD: 0x7e5428, ochreL: 0xc48c48, boot: 0x4a2e1e, bootD: 0x33201a, bootL: 0x5e3c26, glove: 0x3a261b,
  plate: 0x67635a, plateD: 0x4a463f, plateL: 0x837e72, pack: 0x5e5a3a, packD: 0x4a4630, packL: 0x736e48, steel: 0x3a4038, steelD: 0x262a25, bare: 0x5f6366, wood: 0x7d5634, woodL: 0xa97a4a, brass: 0xb8892d,
};

// ------------------------------------------------------------------------------------------------ character context
//
// Every signature character (docs/ART_DIRECTION.md, top table) wears Hawthorn's construction: the body builders below
// read their colours from KIT and FOX at build time, and `withCharacter` swaps the signature colour into the crimson
// family, the species' fur into the fur family (and, for characters without steel pauldrons, the signature colour into
// the plate family) while one character's parts are built. Cache keys carry the character id.

export type CharacterId = 'fox' | 'badger' | 'rabbit' | 'otter' | 'stag' | 'owl' | 'squirrel' | 'beaver';
export interface Look7 {
  /** signature colour: mid, light, dark */
  sig: [number, number, number];
  fur: { fur: number; furD: number; furL: number; white: number; whiteD: number };
  pauldrons: boolean;
  /** a full two-shoulder cloak instead of the one-shoulder cape */
  cloak: boolean;
  /** class equipment added to the torso */
  extras?: (a: GeoAcc) => void;
  /** low-detail head and tail for the mid-range model, built around the neck pivot / tail root */
  lowHead?: (a: GeoAcc) => void;
  lowTail?: (a: GeoAcc) => void;
  /** length of the lower cape panel as a share of Hawthorn's ankle-length one (a short cape is a shoulder cape) */
  capeLen?: number;
  /** backpack size (the scout carries a small one) */
  packScale?: number;
  /** other kit colours: e.g. a leather vest instead of the olive one, heavy work gloves */
  kit?: Partial<typeof KIT>;
}
export const BODY: { id: CharacterId; look: Look7 | null } = { id: 'fox', look: null };
const FOX0 = { ...FOX }, KIT0 = { ...KIT };
export function withCharacter<T>(id: CharacterId, look: Look7 | null, build: () => T): T {
  const prevId = BODY.id, prevLook = BODY.look;
  BODY.id = id; BODY.look = look;
  Object.assign(KIT, KIT0); Object.assign(FOX, FOX0);
  if (look) {
    Object.assign(KIT, { crimson: look.sig[0], crimsonL: look.sig[1], crimsonD: look.sig[2] });
    if (!look.pauldrons) Object.assign(KIT, { plate: look.sig[0], plateL: look.sig[1], plateD: look.sig[2] });
    Object.assign(FOX, look.fur);
    if (look.kit) Object.assign(KIT, look.kit);
  }
  try { return build(); } finally {
    BODY.id = prevId; BODY.look = prevLook;
    Object.assign(KIT, KIT0); Object.assign(FOX, FOX0);
    if (prevLook) withCharacterColours(prevLook);
  }
}
function withCharacterColours(look: Look7) {
  Object.assign(KIT, { crimson: look.sig[0], crimsonL: look.sig[1], crimsonD: look.sig[2] });
  if (!look.pauldrons) Object.assign(KIT, { plate: look.sig[0], plateL: look.sig[1], plateD: look.sig[2] });
  Object.assign(FOX, look.fur);
  if (look.kit) Object.assign(KIT, look.kit);
}

const geo = new Map<string, THREE.BufferGeometry>();
let packStyle = 'standard';
export function withPack<T>(style: string, build: () => T): T {
  const previous = packStyle;
  packStyle = style;
  try { return build(); } finally { packStyle = previous; }
}
export const once = (key: string, make: (a: GeoAcc) => void) => {
  if (key.startsWith('fox:torso:')) key += ':' + packStyle;
  key += ':' + BODY.id + ':' + LOD.level;
  let g = geo.get(key);
  if (!g) {
    const a = new GeoAcc();
    make(a);
    // Painted light falloff on undyed parts only. Preserve exact swatches for uniform remapping.
    const head = key.startsWith('head:') || key.startsWith('fox:head:');
    if (head || key.startsWith('fox:shin:') || key.startsWith('ear') || key.startsWith('fox:ear')) {
      for (let i=0; i<a.pos.length; i+=3) {
        const y=a.pos[i+1], z=a.pos[i+2];
        // Compress the long snout from the bridge outwards, keeping the orbital pivots fixed.
        if (head && z < -0.119 && (BODY.id==='fox'||BODY.id==='stag'||BODY.id==='badger')) {
          const depth=BODY.id==='fox'?0.66:BODY.id==='stag'?0.81:0.85;
          a.pos[i+2]=-0.119+(z+0.119)*depth;
          a.nor[i+2]/=depth;
          const length=Math.hypot(a.nor[i],a.nor[i+1],a.nor[i+2])||1;
          a.nor[i]/=length; a.nor[i+1]/=length; a.nor[i+2]/=length;
        }
        const gain = head ? 0.63 + Math.min(0.54, Math.max(0, y*2-z*0.7))
          : key.startsWith('fox:shin:') ? 0.72 + 0.28*Math.abs(Math.sin((y+0.07)*10))
          : 0.69 + Math.min(0.47, y*6);
        a.col[i]*=gain; a.col[i+1]*=gain; a.col[i+2]*=gain;
      }
    }
    g = a.build();
    // Shape surfaces once, keeping parent bone scales uniform for the limb solver.
    if (/^fox:(uarm|farm|thigh|shin):/.test(key)) {
      const girth=BODY.id==='beaver'||BODY.id==='badger'?1.22:BODY.id==='stag'?1.15:
        BODY.id==='squirrel'||BODY.id==='rabbit'?0.97:1.085;
      g.scale(girth,1,girth);
    } else if (key.startsWith('fox:tail')) g.scale(1.27,1.27,1);
    geo.set(key, g);
  }
  return g;
};
export const mat4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
const mirrorX = new THREE.Matrix4().makeScale(-1, 1, 1);
/** build one side at +x, then the mirrored copy */
export function both(a: GeoAcc, build: () => void) {
  const from = a.pos.length / 3;
  build();
  const to = a.pos.length / 3;
  const copy = new GeoAcc();
  copy.pos = a.pos.slice(from * 3, to * 3); copy.nor = a.nor.slice(from * 3, to * 3); copy.col = a.col.slice(from * 3, to * 3);
  transformSince(copy, 0, mirrorX);
  a.pos.push(...copy.pos); a.nor.push(...copy.nor); a.col.push(...copy.col);
}

// ------------------------------------------------------------------------------------------------ head

/** head cross-sections, back of the skull to the nose: z, centre height, half width, height above / below centre */
const HEAD: [number, number, number, number, number][] = [
  [0.115, 0.165, 0.062, 0.058, 0.06],
  [0.075, 0.175, 0.108, 0.094, 0.09],
  [0.02, 0.172, 0.128, 0.104, 0.1],
  [-0.035, 0.168, 0.124, 0.092, 0.098],
  [-0.08, 0.152, 0.094, 0.066, 0.075],
  [-0.115, 0.138, 0.068, 0.048, 0.058],
  [-0.165, 0.124, 0.05, 0.036, 0.044],
  [-0.215, 0.114, 0.036, 0.027, 0.03],
  [-0.248, 0.112, 0.022, 0.019, 0.018],
];
const headAt = (z: number) => {
  for (let i = 0; i < HEAD.length - 1; i++) {
    const A = HEAD[i], B = HEAD[i + 1];
    if (z <= A[0] && z >= B[0]) { const t = (A[0] - z) / (A[0] - B[0]); return A.map((v, k) => v + (B[k] - v) * t); }
  }
  return z > HEAD[0][0] ? HEAD[0] : HEAD[HEAD.length - 1];
};
export const EYE_Y = 0.192, EYE_X = 0.091, EYE_Z = -0.084;

const headPaint: Paint = (c, n) => {
  const [, cy, , top, bot] = headAt(c.z);
  // The leather nose is a separate overhanging pad. Keep its underside ivory.
  if (c.z < -0.232) return c.y < 0.118 ? FOX.white : FOX.fur;
  const rel = (c.y - cy) / (c.y > cy ? top : bot);
  // white muzzle underside, jaw, cheeks and throat: the fox mask
  const face = c.z < 0.045;
  if (face && rel < -0.12) return c.z < -0.12 ? FOX.white : FOX.whiteD;
  if (c.z > -0.07 && c.z < 0.05 && Math.abs(c.x) > 0.085 && rel < 0.15) return FOX.white;
  if (face && rel < 0.12 && c.z < -0.09) return n.y < -0.2 ? FOX.whiteD : FOX.white;
  // the darker line from the eye down the muzzle side
  if (c.z < -0.06 && c.z > -0.2 && rel > 0.05 && rel < 0.45 && Math.abs(n.x) > 0.55) return FOX.furD;
  if (c.z > 0.06) return n.y > 0.3 ? FOX.furD : FOX.fur;
  return n.y > 0.55 ? FOX.furL : FOX.fur;
};

/** Front-facing inlays sit on the head. Omit hidden backs and rims. */
export function inlay(a: GeoAcc, outline: [number, number][], z: number, color: number) {
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i], q = outline[(i + 1) % outline.length];
    tri(a, [0, 0, z], [q[0], q[1], z], [p[0], p[1], z], color);
  }
}

/** A sloping rim bridges the eye to the skull even when viewed edge-on. */
export function socket(a: GeoAcc, outline: [number, number][]) {
  inlay(a, outline, 0, FOX.dark);
  loft(a, [outline.map(([x,y]): V3 => [x,y,0]),
    outline.map(([x,y]): V3 => [x * 1.55,y * 1.6,0.026])],
    (c) => c.y > 0 ? FOX.furD : FOX.fur);
  const w=Math.max(...outline.map(([x])=>x)), h=Math.max(...outline.map(([,y])=>y));
  // Soft animals have rounded orbital arches, the others a sweeping upper lid.
  const arch=h>w*0.85;
  fin(a,[-w*0.96,arch?h*0.68:h*0.31,-0.004],[w*0.24,h*0.99,-0.004],[w*1.36,h*(arch?0.56:0.99),0.003],0.007,FOX.dark);
  const strip=BODY.id==='badger'||BODY.id==='owl'||BODY.id==='stag';
  const tilt=arch?0.8:BODY.id==='fox'?1.5:1.25;
  fin(a,[-w*0.92,h*0.58,0.001],[w*0.14,h*1.3,0],[w*1.44,h*tilt,0.008],0.012,strip?FOX.white:FOX.furL);
  fin(a,[-w*0.8,-h*0.44,0],[w*0.43,-h*1.08,0],[w*1.25,-h*0.34,0.016],0.003,FOX.furD);
}

/** Overlapping locks rooted in the cheek, with a softer underside. */
export function ruff(a: GeoAcc, w: number, length: number) {
  const lock = (y: number, span: number, reach: number, color: number) => {
    const drop=BODY.id==='stag'?0.059:BODY.id==='fox'?0.011:0.028;
    const tip: V3 = [w * reach,y-drop+(y-0.13)*0.24,0.062+(y-0.13)*0.73];
    const base: V3[] = [[w*0.58,y+span,-0.056],[w*1.01,y+span*0.56,-0.015],
      [w*0.96,y-span*0.4,0.012],[w*0.58,y-span,0.016],[w*0.61,y,0.081]];
    for (let i = 0; i < base.length; i++) tri(a, base[(i+1)%base.length], base[i], tip, color);
  };
  lock(0.131,0.046,length,FOX.white);
  if (fine()) {
    lock(0.108,0.051,length*0.89,FOX.whiteD);
    lock(0.163,0.04,length*0.97,FOX.furL);
    const root:V3=[w*0.46,0.101,-0.047];
    fin(a,root,[w*0.89,0.091,-0.009],[w*0.94,0.042,0.044],0.022,FOX.whiteD);
    fin(a,[w*0.28,0.114,-0.084],[w*0.49,0.055,-0.041],[w*0.16,0.001,-0.047],0.018,FOX.white);
  }
}

export function foxHead() {
  return once('fox:head', (a) => {
    const n = 12;
    const rings = HEAD.map(([z, cy, hw, top, bot], i) => ring('z', [0, cy, z], hw, top, n, {
      below: bot,
      // cheeks flare out low on the sides; the muzzle is squarer on top
      shape: (_k, ang) => {
        const s = Math.sin(ang), c = Math.cos(ang);
        let k = 1;
        if (i >= 1 && i <= 3) k += 0.13 * Math.max(0, -c + 0.25) * Math.abs(s) * (i === 2 ? 1.2 : 1);
        if (i >= 4) k *= 1 / Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), 1 / 3);
        return k;
      },
      // brow ridge forward over the eyes, jaw a little shorter than the snout
      lift: (_k, ang) => { const c = Math.cos(ang); return (i === 3 ? -0.024 * Math.max(0, c) : 0) + (i >= 5 ? 0.012 * Math.max(0, -c) : 0) + (i === 1 ? -0.01 * Math.max(0, c) : 0); },
    }));
    loft(a, rings, headPaint, { capStart: [0, 0.16, 0.135], capEnd: [0, 0.108, -0.262] });
    // neck: fur, white at the throat, sunk into the collar
    loft(a, [ring('y', [0, -0.03, 0.03], 0.075, 0.07, 8), ring('y', [0, 0.05, 0.025], 0.072, 0.072, 8), ring('y', [0, 0.12, 0.03], 0.078, 0.082, 8)], (c, nn) => (nn.z < -0.75 && c.y > 0.02 ? FOX.whiteD : FOX.fur), {});
    // nose pad: overhangs the end of the snout
    const nose = ring('z', [0, 0.124, -0.234], 0.027, 0.017, 6, { below: 0.015 });
    const noseTip = ring('z', [0, 0.124, -0.273], 0.02, 0.013, 6, { below: 0.015 });
    loft(a, [nose, noseTip], FOX.nose, { capEnd: true, capStart: true });
    both(a, () => {
      // mouth crease along the side of the muzzle
      if (fine()) {
        // Pale bridged whisker cushion, tapered mouth crease and swept cheek.
        fin(a,[0.026,0.119,-0.231],[0.034,0.092,-0.204],[0.075,0.111,-0.108],0.013,FOX.white);
        fin(a,[0.054,0.109,-0.152],[0.053,0.1,-0.146],[0.021,0.098,-0.237],0.006,FOX.dark);
        fin(a,[0.053,0.1,-0.146],[0.054,0.108,-0.154],[0.079,0.118,-0.105],0.004,FOX.dark);
        fin(a,[0.044,0.137,-0.151],[0.123,0.194,-0.02],[0.16,0.158,0.066],0.023,FOX.fur);
      }
      // angular cheek fur, pointing back and out
      ruff(a, 0.125, 1.36);
      // eye socket: a dark almond the eye sits in
      const eye = eyeOutline(0.035, 0.019);
      const from = a.pos.length / 3;
      if (fine()) socket(a, eye);
      transformSince(a, from, mat4(EYE_X, EYE_Y, EYE_Z, 0.55, -0.78, 0.1));
      // eye: amber iris, slit pupil, a highlight
      const f2 = a.pos.length / 3;
      inlay(a, eyeOutline(0.028, 0.015), -0.003, fine() ? FOX.iris : 0x8a5a20);
      if (fine()) {
        inlay(a, [[-0.007,-0.014],[0.007,-0.014],[0.014,0],[0.007,0.014],[-0.007,0.014],[-0.014,0]], -0.005, FOX.nose);
        quad(a,[0.002,0.005,-0.007],[0.002,0.012,-0.007],[0.009,0.012,-0.007],[0.009,0.005,-0.007],0xfff6e0);
        tri(a,[-0.011,-0.004,-0.007],[-0.006,-0.004,-0.007],[-0.008,-0.008,-0.007],0xffcf86);
      }
      transformSince(a, f2, mat4(EYE_X, EYE_Y, EYE_Z, 0.55, -0.78, 0.1));
      // whisker spots
      if (fine()) for (const z of [-0.202,-0.186,-0.171]) {
        const x=0.042 + (z+0.202)*0.45, y=0.117+Math.sin(z*170)*0.003;
        tri(a,[x,y-0.002,z-0.004],[x,y+0.003,z],[x,y-0.002,z+0.004],FOX.furD);
      }
    });
    // chin and throat ruff
    fin(a, [-0.045, 0.09, -0.06], [0.045, 0.09, -0.06], [0, 0.05, -0.01], 0.035, FOX.white);
  });
}

export function eyeOutline(w: number, h: number): [number, number][] {
  // almond: pointed at the inner corner, rounder at the outer
  return [[-w, -0.002], [-w * 0.55, -h * 0.75], [0, -h * 0.95], [w * 0.6, -h * 0.7], [w * 1.05, 0.002], [w * 0.55, h * 0.85], [0, h], [-w * 0.6, h * 0.65]];
}

/** Both eyelids in one piece, pivoting at eye height: scaled from 0 (open) to 1 (shut). */
export function foxLids() {
  return once('fox:lids', (a) => {
    both(a, () => {
      const from = a.pos.length / 3;
      inlay(a, eyeOutline(0.038, 0.026), -0.009, FOX.fur);
      transformSince(a, from, mat4(EYE_X, 0, EYE_Z, 0.55, -0.78, 0.1));
    });
  });
}

/** One ear (the right one; mirror for the left), pivoting at its base on the skull. */
export function foxEar(side: 1 | -1) {
  return once('fox:ear' + side, (a) => {
    const base: V3[] = [[0, 0, -0.024], [0.064, 0, 0.0], [0.0, 0, 0.034], [-0.064, 0, 0.0]];
    const mid: V3[] = [[0, 0.085, -0.014], [0.045, 0.085, 0.004], [0.0, 0.085, 0.026], [-0.045, 0.085, 0.004]];
    const hi: V3[] = [[0, 0.14, -0.004], [0.016, 0.14, 0.008], [0.0, 0.14, 0.018], [-0.016, 0.14, 0.008]];
    loft(a, [base, mid, hi], (c, n) => (c.y > 0.1 ? FOX.dark : n.z < -0.2 ? FOX.inner : c.y > 0.07 && n.z > 0.2 ? FOX.furD : FOX.fur), { capEnd: [0, 0.162, 0.018], capStart: true });
    // white fur filling the front of the ear
    if (fine()) fin(a, [-0.046, 0.008, -0.026], [0.046, 0.008, -0.026], [0, 0.122, -0.012], 0.008, FOX.white);
    if (fine()) {
      fin(a, [-0.02, 0.03, -0.03], [0.022, 0.025, -0.03], [-0.01, 0.075, -0.034], 0.004, FOX.whiteD);
      fin(a, [-0.032,0.016,-0.029],[0,0.014,-0.031],[-0.024,0.088,-0.029],0.006,FOX.furL);
      fin(a, [0.001,0.013,-0.027],[0.028,0.016,-0.026],[0.022,0.065,-0.025],0.005,FOX.inner);
    }
    if (side < 0) transformSince(a, 0, mirrorX);
  });
}
export const EAR_POS: V3 = [0.067, 0.232, 0.03];

/** Tail: three segments, each pivoting at its root and running back along +Z. */
export function foxTail(seg: 0 | 1 | 2) {
  return once('fox:tail' + seg, (a) => {
    const n = 9;
    const profs: [number, number][][] = [
      [[0, 0.034], [0.07, 0.05], [0.15, 0.068], [0.22, 0.078]],
      [[0, 0.078], [0.08, 0.092], [0.16, 0.094], [0.22, 0.086]],
      [[0, 0.086], [0.07, 0.078], [0.13, 0.06], [0.18, 0.036]],
    ];
    const prof = profs[seg];
    const rings = prof.map(([z, r], i) => ring('z', [0, 0, z], r, r * 0.92, n, { jitter: 0.12, seed: seg * 7 + i, rot: (seg + i) * 0.3 }));
    const paint: Paint = (c, nn) => (seg === 2 && c.z > 0.1 ? FOX.white : seg === 2 && c.z > 0.06 ? FOX.whiteD : nn.y > 0.45 ? FOX.furD : FOX.fur);
    loft(a, rings, paint, { capStart: seg === 0, capEnd: seg === 2 ? [0, 0.004, 0.235] : false });
    if (seg === 2 && fine()) for (let k = 0; k < 4; k++) { const ang = k * 1.6; fin(a, [Math.cos(ang) * 0.04, Math.sin(ang) * 0.04, 0.15], [Math.cos(ang + 0.8) * 0.04, Math.sin(ang + 0.8) * 0.04, 0.15], [Math.cos(ang + 0.4) * 0.03, Math.sin(ang + 0.4) * 0.03, 0.26], 0.01, FOX.white); }
    if (seg === 1 && fine()) for (let k = 0; k < 5; k++) { const ang = k * 1.3 + 0.4; fin(a, [Math.cos(ang) * 0.085, Math.sin(ang) * 0.085, 0.06], [Math.cos(ang + 0.5) * 0.085, Math.sin(ang + 0.5) * 0.085, 0.1], [Math.cos(ang + 0.25) * 0.11, Math.sin(ang + 0.25) * 0.11, 0.17], 0.01, k % 2 ? FOX.fur : FOX.furD); }
  });
}
export const TAIL_LEN = [0.22, 0.22];

// ------------------------------------------------------------------------------------------------ body and clothes
//
// Construction follows the master reference (docs/art/concepts/character_master_reference.webp): a red tunic with a
// defined waist, an open-fronted dark olive leather vest with straps, angular steel pauldrons, a red cowl over the
// white chest fur, a belt crowded with ochre pouches, an olive kilt, ochre knee plates and tall banded boots.

/** torso cross-sections (spine space, along +Y): height, half width, half depth */
const TORSO: [number, number, number][] = [
  [-0.08, 0.158, 0.112], [0.05, 0.146, 0.104], [0.18, 0.17, 0.118], [0.32, 0.2, 0.128], [0.44, 0.212, 0.124], [0.52, 0.198, 0.11], [0.575, 0.125, 0.084], [0.62, 0.07, 0.06],
];
const torsoAt = (y: number) => {
  for (let i = 0; i < TORSO.length - 1; i++) {
    const A = TORSO[i], B = TORSO[i + 1];
    if (y >= A[0] && y <= B[0]) { const t = (y - A[0]) / (B[0] - A[0]); return [A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; }
  }
  return y < TORSO[0][0] ? [TORSO[0][1], TORSO[0][2]] : [TORSO[TORSO.length - 1][1], TORSO[TORSO.length - 1][2]];
};

// Lower coat, rib cage and front-to-back fullness. Keep the shoulder and
// neck sockets in place, and shape attached straps together with the coat.
const cut: Record<CharacterId, [number,number,number]> = {
  fox: [1,1,1], badger: [1.12,1.04,1.14], rabbit: [1.09,0.96,0.96],
  otter: [0.94,0.98,1], stag: [0.96,1.08,1.12], owl: [1.06,1.05,1.08],
  squirrel: [0.92,0.95,0.91], beaver: [1.24,1,1.21],
};

export function foxTorso(faction: FactionId = 'nwc') {
  return once('fox:torso:' + faction, (a) => {
    const cul = CULTURE[faction];
    const n = 12;
    // red tunic: chest wider than the waist, slightly barrel-fronted
    loft(a, TORSO.map(([y, hw, hd]) => ring('y', [0, y, 0], hw, hd, n, { shape: (_k, ang) => 1 + 0.05 * Math.max(0, Math.cos(ang)) })), (c, nn) => {
      if (c.y > 0.56) return FOX.fur;
      return nn.y > 0.5 ? KIT.crimsonL : nn.z > 0.5 ? KIT.crimsonD : KIT.crimson;
    }, { capStart: true, capEnd: true });
    // open-fronted leather vest: arcs a little proud of the tunic, cut away at the front and over the shoulders
    const vest = [0.07, 0.2, 0.33, 0.45, 0.52].map((y, i) => { const [hw, hd] = torsoAt(y); const open = i === 4 ? 0.62 : 0.42 - i * 0.03; return arc([0, y, 0], hw * 1.07, hd * 1.12, 12, open, Math.PI * 2 - open); });
    loft(a, vest, (c, nn) => (nn.y > 0.45 ? KIT.oliveL : nn.z > 0.5 ? KIT.oliveD : Math.abs(c.x) > 0.17 ? KIT.oliveD : KIT.olive), { open: true });
    // vest edge binding and two front buckle straps across the opening
    if (fine()) for (const y of [0.18, 0.3]) { a.box(0, y, -torsoAt(y)[1] * 1.12 - 0.006, 0.16, 0.026, 0.012, KIT.leatherD); a.box(0, y, -torsoAt(y)[1] * 1.12 - 0.013, 0.03, 0.034, 0.01, KIT.gold); }
    // white chest fur under the cowl
    fin(a, [-0.07, 0.6, -0.08], [0.07, 0.6, -0.08], [0, 0.42, -0.135], 0.02, FOX.white);
    // red cowl wrapped round the neck, one end hanging at the front
    loft(a, [ring('y', [0, 0.5, 0.005], 0.15, 0.115, 10, { jitter: 0.05, seed: 2 }), ring('y', [0, 0.56, 0.015], 0.112, 0.088, 10, { jitter: 0.06, seed: 3 }), ring('y', [0, 0.595, 0.025], 0.088, 0.072, 10)], (_c, nn) => (nn.y > 0.4 ? KIT.crimsonL : KIT.crimson), { capStart: true });
    if (fine()) fin(a, [-0.05, 0.53, -0.105], [0.04, 0.52, -0.11], [-0.03, 0.42, -0.125], 0.025, KIT.crimsonD);
    // harness: straps from the shoulders down the vest
    if (fine()) both(a, () => { a.box(0.1, 0.36, -0.128, 0.034, 0.3, 0.014, KIT.leatherD, 0.12, 0, 0.03).box(0.1, 0.38, -0.142, 0.024, 0.026, 0.008, KIT.gold); });
    // belt: wide dark band with a big gold buckle
    loft(a, [ring('y', [0, 0.0, 0], 0.166, 0.118, 12), ring('y', [0, 0.085, 0], 0.162, 0.115, 12)], KIT.leatherD, {});
    plate(a, [[-0.034, 0.008, -0.125], [0.034, 0.008, -0.125], [0.034, 0.078, -0.125], [-0.034, 0.078, -0.125]], [0, 0, -1], 0.014, KIT.gold, KIT.goldD);
    if (fine()) plate(a, [[-0.018, 0.024, -0.134], [0.018, 0.024, -0.134], [0.018, 0.062, -0.134], [-0.018, 0.062, -0.134]], [0, 0, -1], 0.006, KIT.leatherD);
    // ochre pouches all round the belt, a bigger canvas one on the right hip
    both(a, () => {
      pouch(a, 0.085, 0.02, -0.13, 0.06, 0.075, 0.045, KIT.ochre, 0.18);
      if (fine()) pouch(a, 0.155, 0.02, -0.075, 0.05, 0.08, 0.06, KIT.ochre, 0.9);
    });
    pouch(a, 0.2, -0.09, 0.0, 0.07, 0.13, 0.11, KIT.ochreL, 1.57);
    // angular pauldrons: two overlapping steel plates on each shoulder, faction patch on the left
    both(a, () => {
      const from = a.pos.length / 3;
      const sh = (x: number, w: number, h: number, d: number): V3[] => [[x, h, 0], [x, h * 0.55, -d], [x, -h * 0.35, -d * 0.95], [x, -h * 0.55, 0], [x, -h * 0.35, d * 0.95], [x, h * 0.55, d]];
      loft(a, [sh(-0.043, 0, 0.077, 0.104), sh(0.06, 0, 0.089, 0.121), sh(0.146, 0, 0.064, 0.105)], (_c, nn) => (nn.y > 0.55 ? KIT.plateL : nn.y < -0.2 ? KIT.plateD : KIT.plate), { capStart: true, capEnd: true });
      transformSince(a, from, mat4(0.179, 0.511, 0.0, 0, 0, -0.44));
      const f2 = a.pos.length / 3;
      if (fine()) loft(a, [sh(0.0, 0, 0.058, 0.11), sh(0.06, 0, 0.066, 0.114), sh(0.1, 0, 0.044, 0.091)], (_c, nn) => (nn.y > 0.55 ? KIT.plate : KIT.plateD), { capStart: true, capEnd: true });
      transformSince(a, f2, mat4(0.242, 0.462, 0.0, 0, 0, -0.81));
      if (fine()) for (const z of [-0.07,0.07]) fin(a,[0.227,0.53,z],[0.245,0.53,z],[0.235,0.545,z],0.01,KIT.gold);
    });
    // faction shoulder patch (heraldic shield) on the left arm side of the pauldron: identifies the side, not the character
    const ps = (s: number, dz: number): V3[] => [[-0.03 * s, 0.03 * s, 0], [0.03 * s, 0.03 * s, 0], [0.03 * s, -0.01 * s, 0], [0, -0.04 * s, 0], [-0.03 * s, -0.01 * s, 0]].map(([x, y]) => [x, y, dz] as V3);
    {
      const from = a.pos.length / 3;
      plate(a, ps(1, 0), [0, 0, -1], 0.008, cul.primary, cul.primaryD);
      if (fine()) plate(a, ps(0.55, -0.006), [0, 0, -1], 0.004, cul.trim);
      transformSince(a, from, mat4(-0.262, 0.43, -0.01, 0, -Math.PI / 2 + 0.2, 0.55));
    }
    // the cape's drape over the right shoulder (both, for a cloak), from the cowl back to where the hanging panels start
    const drape = () => {
      plate(a, [[0.05, 0.585, 0.02], [0.16, 0.565, -0.04], [0.25, 0.525, 0.02], [0.27, 0.49, 0.14], [0.17, 0.52, 0.2], [0.04, 0.57, 0.13]], [0, 1, 0.2], 0.02, (_c, nn) => (nn.y > 0.5 ? KIT.crimsonL : KIT.crimson), KIT.crimsonD);
      if (fine()) plate(a, [[0.13, 0.575, -0.075], [0.17, 0.575, -0.075], [0.17, 0.535, -0.07], [0.13, 0.535, -0.07]], [0, 0.3, -1], 0.012, KIT.gold, KIT.goldD);
    };
    if (BODY.look?.cloak) both(a, drape); else drape();
    mantle(a);
    // class equipment
    BODY.look?.extras?.(a);
    // canvas backpack and bedroll
    pack(a);
    if (BODY.id !== 'fox') {
      const [waist,chest,depth] = cut[BODY.id];
      for (let i=0;i<a.pos.length;i+=3) {
        const y = a.pos[i+1];
        const k = THREE.MathUtils.smoothstep(y,0.05,0.39);
        const neck = 1-THREE.MathUtils.smoothstep(y,0.4,0.54);
        const xScale = 1 + (waist+(chest-waist)*k-1)*neck;
        const zScale = 1 + (depth-1)*neck;
        a.pos[i] *= xScale;
        a.pos[i+2] *= zScale;
        const nx = a.nor[i]/xScale, ny = a.nor[i+1], nz = a.nor[i+2]/zScale;
        const len = Math.hypot(nx,ny,nz) || 1;
        a.nor[i] = nx/len; a.nor[i+1] = ny/len; a.nor[i+2] = nz/len;
      }
    }
  });
}

/** A folded shoulder wrap with an asymmetric V-shaped bib. */
function mantle(a: GeoAcc) {
  const id = BODY.id;
  const [base, light, dark] = id === 'badger' ? [0x635732, 0x93804a, 0x403925]
    : id === 'rabbit' ? [0x913b2e, 0xb9563d, 0x60281e]
    : id === 'otter' ? [0xb2752e, 0xd69b45, 0x77471d]
    : id === 'stag' ? [0x65452f, 0x966746, 0x402e24]
    : [KIT.crimson, KIT.crimsonL, KIT.crimsonD];
  const n = fine() ? 12 : 8;
  const wrap = (y: number, w: number, d: number, drop: number) =>
    ring('y', [0, y, 0], w, d, n, { lift: (_i, angle) =>
      -drop * Math.max(0, Math.cos(angle)) ** 5 + 0.019 * Math.sin(2 * angle) });
  const edge = wrap(0.495, 0.302, 0.178, id === 'fox' ? 0.143 : 0.096);
  loft(a, [edge, wrap(0.56, 0.216, 0.153, 0.048), wrap(0.611, 0.115, 0.105, 0.016)],
    (c, normal) => normal.y > 0.72 ? light : c.y < 0.445 ? dark : base);
  if (!fine()) return;
  loft(a, [edge.map(([x,y,z]): V3 => [x * 0.996, y - 0.014, z * 0.996]), edge], id === 'fox' ? KIT.gold : dark);
  // Raised overlapping scarf fold catches the light above the clasp.
  loft(a,[wrap(0.548,0.242,0.165,0.065),wrap(0.566,0.221,0.161,0.058)],
    (c,n) => n.y>0.62 ? light : c.x>0 ? base : dark);
  if (id !== 'fox' && id !== 'owl') {
    const x=id==='rabbit'?0.09:-0.09;
    const badge: V3[]=[[x-0.024,0.526,-0.164],[x,0.554,-0.163],[x+0.024,0.526,-0.164],[x,0.5,-0.177]];
    for (let i=0;i<4;i++) tri(a,badge[i],badge[(i+1)%4],[x,0.528,-0.186],i%2?KIT.goldD:KIT.gold);
  }
  if (id === 'fox') {
    // Enamel shield with a three-point crown.
    const badge: V3[] = [[-0.055,0.496,-0.174], [0,0.48,-0.18], [0.055,0.496,-0.174], [0.044,0.413,-0.186], [0,0.384,-0.19], [-0.044,0.413,-0.186]];
    plate(a, badge, [0,0,-1], 0.009, KIT.gold);
    const p = (x: number,y: number): V3 => [x,y,-0.197];
    for (const x of [-0.023,0,0.023]) tri(a, p(x-0.012,0.43), p(x, x ? 0.463 : 0.475), p(x+0.012,0.43), dark);
    quad(a,p(-0.034,0.43),p(0.034,0.43),p(0.029,0.418),p(-0.029,0.418),dark);
  }
  if (id === 'owl') both(a, () => {
    for (let i = 0; i < 5; i++) {
      const x = 0.045 + i * 0.047, z = -0.18 + 0.095 * (i / 4) ** 2;
      fin(a, [x-0.04,0.52,z], [x+0.04,0.54,z+0.014], [x+0.085,0.36+0.027*(i%2),z-0.03], 0.022, i%2 ? light : base);
    }
  });
}

function pouch(a: GeoAcc, x: number, y: number, z: number, w: number, h: number, d: number, c: number, ry = 0) {
  a.box(x, y, z, w, h, d, c, 0, ry, 0);
  if (!fine()) return;
  // Tapered flap and hanging strap over the bag. The back is sewn to the leather.
  const from = a.pos.length / 3;
  const zf = -d*0.55, flap = shade(c,0.78);
  quad(a,[-w*0.52,h*0.23,zf],[-w*0.52,h*0.53,zf],[w*0.52,h*0.53,zf],[w*0.52,h*0.23,zf],flap);
  tri(a,[-w*0.52,h*0.23,zf],[w*0.52,h*0.23,zf],[0,h*0.035,zf],flap);
  quad(a,[-0.01,-0.017,zf-0.001],[-0.01,h*0.52,zf-0.001],[0.01,h*0.52,zf-0.001],[0.01,-0.017,zf-0.001],KIT.leatherD);
  tri(a,[-0.01,0,zf-0.003],[0,0.015,zf-0.003],[0.01,0,zf-0.003],KIT.gold);
  transformSince(a,from,mat4(x,y,z,0,ry,0));
}

function pack(a: GeoAcc) {
  const z0 = 0.15, from = a.pos.length / 3;
  const body: V3[][] = [ring('y', [0, 0.12, z0 + 0.06], 0.15, 0.07, 8, { rot: Math.PI / 8 }), ring('y', [0, 0.3, z0 + 0.075], 0.16, 0.085, 8, { rot: Math.PI / 8 }), ring('y', [0, 0.46, z0 + 0.06], 0.15, 0.07, 8, { rot: Math.PI / 8 })];
  loft(a, body, (_c, nn) => (nn.y > 0.6 ? KIT.packL : nn.z > 0.6 ? KIT.pack : shade(KIT.pack, 0.85)), { capStart: true, capEnd: true });
  // flap with a gold buckle, side pockets
  plate(a, [[-0.15, 0.47, z0 + 0.02], [0.15, 0.47, z0 + 0.02], [0.15, 0.47, z0 + 0.16], [0.12, 0.3, z0 + 0.17], [-0.12, 0.3, z0 + 0.17], [-0.15, 0.47, z0 + 0.16]], [0, 0.3, 1], 0.014, KIT.packD);
  if (fine()) for (const x of [-0.067, 0.067]) {
    // Broad reinforcements follow the flap into the lower seam, with folded brass keepers.
    const edge=(s:number,y:number,z:number):V3=>[x+s*0.016,y,z0+z];
    quad(a,edge(-1,0.19,0.157),edge(1,0.19,0.157),edge(1,0.31,0.188),edge(-1,0.31,0.188),KIT.leather);
    quad(a,edge(-1,0.31,0.188),edge(1,0.31,0.188),edge(1,0.47,0.17),edge(-1,0.47,0.17),KIT.leatherD);
    quad(a,edge(-1,0.298,0.191),edge(1,0.298,0.191),edge(1,0.319,0.191),edge(-1,0.319,0.191),KIT.gold);
  }
  if (fine()) both(a, () => { a.box(0.165, 0.22, z0 + 0.07, 0.05, 0.14, 0.1, KIT.packD); if (fine()) a.box(0.165, 0.28, z0 + 0.07, 0.056, 0.035, 0.106, shade(KIT.packD, 0.85)); });
  const roll: V3[][] = [ring('x', [-0.18, 0.53, z0 + 0.07], 0.05, 0.05, 7), ring('x', [0.18, 0.53, z0 + 0.07], 0.05, 0.05, 7)];
  loft(a, roll, (c) => (Math.abs(c.x) > 0.11 && Math.abs(c.x) < 0.13 ? KIT.leatherD : 0x6e5a3e), { capStart: true, capEnd: true });
  if (packStyle === 'radio') a.box(0.12,0.63,z0+0.08,0.012,0.48,0.012,KIT.steelD);
  if (packStyle === 'aid') a.box(0,0.22,z0+0.17,0.13,0.13,0.025,0xe9dfc8)
    .box(0,0.22,z0+0.185,0.035,0.106,0.01,0x28724a).box(0,0.22,z0+0.185,0.106,0.035,0.012,0x28724a);
  if (packStyle === 'tools') a.prim(UNIT.cyl,0,0.18,z0+0.18,0.093,0.34,0.093,KIT.leatherL,0,0,Math.PI/2);
  const k = packStyle === 'light' ? 0.6 : packStyle === 'ruck' ? 1.24 : BODY.look?.packScale ?? 1;
  // smaller packs shrink towards the shoulder blades, where the straps hold them
  if (k !== 1) transformSince(a, from, new THREE.Matrix4().makeTranslation(0, 0.46, z0).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(0, -0.46, -z0)));
}

// ------------------------------------------------------------------------------------------------ cape (two panels)

/**
 * The cape, as two hinged panels with real thickness, slung from the right shoulder as on the master reference: it
 * hangs down the right half of the back and flares out past the right hip, leaving the pack, the back pouches and the
 * tail visible on the left. Panel 0 runs from the shoulder to mid-back (tucked under the bedroll), panel 1 from there
 * to the ankles. Each panel is built from its own hinge: x across (+x outward, the fox's right), y down, +z away from
 * the body.
 */
export function foxCape(panel: 0 | 1) {
  return once('fox:cape' + panel, (a) => {
    const cloak = !!BODY.look?.cloak;
    const cols = fine() ? 7 : 5, len = panel ? 0.74 * (BODY.look?.capeLen ?? 1) : 0.4, rows = panel ? (fine() ? 3 : 2) : fine() ? 2 : 1, T = 0.018;
    const pt = (j: number, r: number): V3 => {
      const u = (j / (cols - 1)) * 2 - 1, v = r / rows;
      // Extend the lower panel under its hinge so that the two animated layers overlap.
      const overlap = panel && !r ? 0.06 : 0;
      if (cloak) {
        // a full cloak across both shoulders: symmetric, ragged pointed hem, both edges curling round the flanks
        const half = panel ? 0.3 + v * 0.07 : 0.25 + v * 0.05;
        const hem = panel && r === rows ? (j % 2 ? -0.07 : 0) : 0;
        const fold = (j % 2 ? 0.03 : -0.005) * (panel ? 1 : 0.6) + (1 - u * u) * 0.05 - u * u * (panel ? 0.1 + v * 0.05 : 0.06);
        return [u * half, -v * len + hem + overlap, fold];
      }
      // narrow at the shoulder, widening and drifting outward towards the hem
      const half = panel ? 0.17 + v * 0.08 : 0.13 + v * 0.04, centre = panel ? v * 0.07 : v * 0.03;
      // the hem rises towards the inner edge: the outer corner hangs lowest
      const hem = panel && r === rows ? (j % 2 ? -0.05 : 0) - u * 0.09 + 0.04 : 0;
      // angular folds; the outer edge curls forward round the flank
      const fold = (j % 2 ? 0.03 : -0.005) * (panel ? 1 : 0.6) + (1 - u * u) * (panel ? 0.06 : 0.04) - Math.max(0, u) ** 2 * (panel ? 0.1 + v * 0.06 : 0.05);
      return [u * half + centre, -v * len + hem + overlap, fold];
    };
    const outer = (j: number, r: number): V3 => { const p = pt(j, r); return [p[0], p[1], p[2] + T / 2]; };
    const inner = (j: number, r: number): V3 => { const p = pt(j, r); return [p[0], p[1], p[2] - T / 2]; };
    for (let r = 0; r < rows; r++) for (let j = 0; j < cols - 1; j++) {
      const lit = j % 2 ? KIT.crimson : shade(KIT.crimson, 0.86);
      quad(a, outer(j, r), outer(j, r + 1), outer(j + 1, r + 1), outer(j + 1, r), lit);
      quad(a, inner(j, r), inner(j + 1, r), inner(j + 1, r + 1), inner(j, r + 1), KIT.crimsonD);
    }
    // thickness along the side edges and the hem
    for (let r = 0; r < rows; r++) for (const j of [0, cols - 1]) {
      if (j === 0) quad(a, outer(j, r), inner(j, r), inner(j, r + 1), outer(j, r + 1), KIT.crimsonD);
      else quad(a, outer(j, r), outer(j, r + 1), inner(j, r + 1), inner(j, r), KIT.crimsonD);
    }
    if (panel) for (let j = 0; j < cols - 1; j++) quad(a, outer(j, rows), inner(j, rows), inner(j + 1, rows), outer(j + 1, rows), KIT.crimsonD);
    if (panel && fine()) for(let j=0;j<cols-1;j++){
      const trim = (k:number,d:number):V3=>{
        const [x,y,z]=outer(k,rows), p=outer(k,rows-1);
        return [x+(p[0]-x)*d,y+(p[1]-y)*d,z+(p[2]-z)*d+0.001];
      };
      quad(a,trim(j,0.18),trim(j,0.11),trim(j+1,0.11),trim(j+1,0.18),BODY.id==='fox'?KIT.goldD:KIT.crimsonL);
    }
  });
}
/** where panel 0 hangs from, in spine space (behind the right shoulder, under the bedroll), and panel 1 from panel 0 */
export const CAPE_POS: V3 = [0.15, 0.53, 0.19];
export const CAPE_JOINT: V3 = [0.03, -0.4, 0];
export const CLOAK_POS: V3 = [0, 0.53, 0.19];
export const CLOAK_JOINT: V3 = [0, -0.4, 0];

// ------------------------------------------------------------------------------------------------ limbs

export function foxUpperArm() {
  return once('fox:uarm', (a) => {
    // red tunic sleeve, a little puffed at the shoulder, with a dark cuff above the elbow
    const r = [ring('y', [0, 0.025, 0], 0.067, 0.068, 8), ring('y', [0, -0.104, 0], 0.078, 0.073, 8,
      {lift:(_i,ang)=>Math.sin(2*ang)*0.016}), ring('y', [0, -0.21, 0.004], 0.06, 0.062, 8)];
    loft(a, r, (c, nn) => c.y>0.03?KIT.plateD:nn.y > 0.25 ? KIT.crimsonL : nn.x > 0.6 || nn.z > 0.6 ? KIT.crimsonD : KIT.crimson, { capStart: [0,0.054,0] });
    loft(a, [ring('y', [0, -0.205, 0.004], 0.064, 0.066, 8), ring('y', [0, -0.235, 0.004], 0.062, 0.064, 8)], KIT.leatherD, {});
    // fur at the elbow, under the sleeve
    loft(a, [ring('y', [0, -0.23, 0.004], 0.054, 0.056, 8, { jitter: 0.1, seed: 2 }), ring('y', [0, -0.3, 0.004], 0.05, 0.052, 8, { jitter: 0.1, seed: 4 })], FOX.furD, { capEnd: true });
  });
}

export function foxForeArm() {
  return once('fox:farm', (a) => {
    // dark leather vambrace over the whole forearm, ochre bands at both ends, gold stud
    loft(a, [ring('y', [0, 0.02, 0], 0.056, 0.058, 8), ring('y', [0, -0.12, 0], 0.06, 0.06, 8), ring('y', [0, -0.235, 0], 0.05, 0.049, 8)], (_c, nn) => (nn.y > 0.4 ? KIT.bootL : nn.z > 0.5 ? KIT.bootD : KIT.boot), { capStart: true, capEnd: true });
    loft(a, [ring('y', [0, -0.005, 0], 0.062, 0.064, 8), ring('y', [0, -0.04, 0], 0.063, 0.065, 8)], KIT.ochre, {});
    loft(a, [ring('y', [0, -0.17, 0], 0.062, 0.062, 8), ring('y', [0, -0.215, 0], 0.058, 0.057, 8)], KIT.ochreL, {});
    if (fine()) {
      fin(a,[-0.02,-0.122,0.064],[0,-0.106,0.064],[0.02,-0.122,0.064],0.006,KIT.gold);
      fin(a,[-0.02,-0.122,0.064],[0.02,-0.122,0.064],[0,-0.14,0.064],0.006,KIT.goldD);
    }
    paw(a, -0.3, KIT.glove);
  });
}

/** A gloved paw: broad palm, three thick fingers and a thumb, at height y (hanging down -Y). */
function paw(a: GeoAcc, y: number, c: number) {
  loft(a, [ring('y', [0, y + 0.07, 0], 0.046, 0.042, 8), ring('y', [0, y + 0.02, -0.004], 0.054, 0.04, 8), ring('y', [0, y - 0.03, -0.006], 0.05, 0.035, 8)], (_c, nn) => (nn.y > 0.3 ? shade(c, 1.2) : c), { capStart: true, capEnd: true });
  for (const [x, l] of (fine() ? [[-0.03, 0.045], [0.0, 0.052], [0.03, 0.045]] : [[0, 0.05]]) as [number, number][]) {
    loft(a, [ring('y', [x, y - 0.025, -0.012], 0.015, 0.017, 6), ring('y', [x, y - 0.025 - l, -0.03], 0.012, 0.013, 6)], c, { capEnd: [x, y - 0.035 - l, -0.032] });
  }
  if (fine()) loft(a, [ring('x', [0.04, y + 0.03, -0.02], 0.017, 0.017, 6), ring('x', [0.075, y + 0.0, -0.04], 0.013, 0.014, 6)], c, { capStart: true, capEnd: [0.085, y - 0.01, -0.045] });
}

export function foxThigh() {
  return once('fox:thigh', (a) => {
    // dark olive trousers
    loft(a, [ring('y', [0, 0.04, 0], 0.092, 0.105, 8), ring('y', [0, -0.18, 0.005], 0.095, 0.106, 8), ring('y', [0, -0.42, 0.0], 0.068, 0.076, 8)], (_c, nn) => (nn.y > 0.5 ? KIT.trousersL : nn.z > 0.5 ? KIT.trousersD : KIT.trousers), { capStart: true, capEnd: true });
    const id = BODY.id;
    const hem = id === 'rabbit' ? 0.31 : id === 'owl' ? 0.245 : id === 'fox' ? 0.228 : 0.177;
    const dyed = id === 'rabbit' || id === 'fox' || id === 'owl' || id === 'otter';
    // Split tunic: each thigh carries its half, so it swings with the stride and never clips; angular hem
    const kilt = [ring('y', [0, 0.1, 0.0], 0.104, 0.118, 8), ring('y', [0, -hem*0.78, 0.0], 0.121, 0.144, 8), ring('y', [0, -hem, 0.0], 0.123, 0.146, 8, { lift: (k) => (k % 2 ? (id === 'owl' ? -0.088 : -0.025) : 0) })];
    loft(a, kilt, (c, nn) => {
      if (!dyed) return nn.y > 0.4 ? KIT.kiltL : c.y < -0.18 ? KIT.kiltD : KIT.kilt;
      if (id === 'fox' && c.y < -0.19) return 0xd4aa78;
      return nn.z > 0.35 ? KIT.crimsonD : Math.abs(nn.x) > 0.8 ? KIT.crimsonL : KIT.crimson;
    });
  });
}

export function foxShin() {
  return once('fox:shin', (a) => {
    // tall boot almost to the knee
    loft(a, [ring('y', [0, -0.02, 0.0], 0.068, 0.074, 8), ring('y', [0, -0.14, 0.012], 0.077, 0.081, 8), ring('y', [0, -0.3, 0.018], 0.062, 0.068, 8), ring('y', [0, -0.4, 0.01], 0.068, 0.078, 8)], (_c, nn) => (nn.z > 0.6 ? KIT.bootD : nn.x > 0.5 ? shade(KIT.boot, 0.9) : KIT.boot), { capStart: true });
    // ochre boot cuff and big angular knee plate with a gold stud
    loft(a, [ring('y', [0, 0.0, 0.0], 0.078, 0.084, 8), ring('y', [0, -0.07, 0.004], 0.076, 0.082, 8)], KIT.ochre, { capStart: true });
    const kp: V3[] = [[-0.06, 0.07, 0], [0.06, 0.07, 0], [0.07, 0.0, 0], [0.05, -0.07, 0], [-0.05, -0.07, 0], [-0.07, 0.0, 0]];
    {
      const from = a.pos.length / 3;
      plate(a, kp, [0, 0, -1], 0.03, (c) => (c.y > 0.03 ? KIT.ochreL : KIT.ochre), KIT.ochreD);
      if (fine()) loft(a,[ring('z',[0,0,-0.013],0.022,0.022,4),ring('z',[0,0,-0.022],0.012,0.012,4)],KIT.goldD,{capEnd:[0,0,-0.027]});
      transformSince(a, from, mat4(0, 0.02, -0.085, -0.12, 0, 0));
    }
    // three gold bands down the boot
    if (fine()) for (const [y, z] of [[-0.23, 0.014], [-0.31, 0.017]]) loft(a, [ring('y', [0, y, z], 0.068, 0.074, 8), ring('y', [0, y - 0.021, z], 0.069, 0.075, 8)], KIT.ochreD, {});
    // foot: heel, long sole, ochre toe cap
    const foot: V3[][] = [ring('z', [0, -0.42, 0.06], 0.062, 0.042, 8), ring('z', [0, -0.42, -0.02], 0.075, 0.048, 8), ring('z', [0, -0.43, -0.12], 0.071, 0.044, 8), ring('z', [0, -0.43, -0.163], 0.061, 0.033, 8)];
    loft(a, foot, (c, nn) => (nn.y < -0.6 ? 0x1c1410 : c.z < -0.1 ? KIT.bootL : KIT.boot), { capStart: true, capEnd: true });
    a.box(0, -0.462, -0.04, 0.145, 0.014, 0.26, 0x1c1410);
  });
}

// ------------------------------------------------------------------------------------------------ weapon

/** Leader's carbine (§9): wooden stock, painted receiver with a brass plate, square framed sight, cooling shroud. */
/**
 * Hawthorn's rifle, as on the master reference: a long wooden full stock running almost to the muzzle, a dark steel
 * receiver with a bolt handle, a telescopic sight on two mounts, brass barrel bands and a leather sling. Grip at the
 * origin, barrel along -Z; the fore-end (left paw) and the muzzle sit where the 0.6 carbine's did, so posing,
 * muzzle flashes and IK targets are unchanged.
 */
export function leaderCarbine() {
  return once('kit:rifle:leader', (a) => {
    const wood: Paint = (_c, nn) => (nn.y > 0.45 ? KIT.woodL : nn.y < -0.45 ? shade(KIT.wood, 0.82) : KIT.wood);
    // butt stock: deep at the heel, narrowing to the wrist, with a dark butt plate
    loft(a, [ring('z', [0, 0.005, 0.03], 0.021, 0.03, 6), ring('z', [0, -0.012, 0.15], 0.023, 0.05, 6), ring('z', [0, -0.028, 0.33], 0.026, 0.07, 6)], (c, nn) => (c.z > 0.325 ? KIT.steelD : wood(c, nn)), { capStart: true, capEnd: true });
    // pistol grip in the same wood, a little darker
    a.box(0, -0.06, 0.03, 0.034, 0.1, 0.05, shade(KIT.wood, 0.86), 0.32, 0, 0);
    // stock body under the receiver and the long fore-end, tapering towards the muzzle
    loft(a, [ring('z', [0, 0.02, 0.02], 0.026, 0.034, 6), ring('z', [0, 0.02, -0.2], 0.027, 0.034, 6), ring('z', [0, 0.035, -0.45], 0.024, 0.028, 6), ring('z', [0, 0.045, -0.6], 0.019, 0.02, 6)], wood, { capEnd: true });
    // receiver, bolt and a short box magazine
    a.box(0, 0.062, -0.1, 0.04, 0.045, 0.24, KIT.steel);
    if (fine()) a.box(0, 0.086, -0.1, 0.03, 0.008, 0.2, KIT.steelD);
    a.box(0.034, 0.07, -0.02, 0.04, 0.012, 0.012, KIT.steelD, 0, 0, -0.35);
    if (fine()) a.box(0.058, 0.058, -0.02, 0.018, 0.018, 0.018, KIT.steel);
    a.box(0, -0.035, -0.13, 0.03, 0.06, 0.07, KIT.steelD, -0.12, 0, 0);
    if (fine()) a.box(0, -0.008, 0.0, 0.006, 0.03, 0.05, KIT.steelD);
    // barrel, standing proud of the wood for its last 18 cm, with a front sight
    loft(a, [ring('z', [0, 0.065, -0.2], 0.012, 0.012, 6), ring('z', [0, 0.065, -0.76], 0.011, 0.011, 6)], KIT.steel, { capEnd: true });
    if (fine()) a.box(0, 0.085, -0.73, 0.006, 0.026, 0.012, KIT.steelD);
    // brass bands round the fore-end and the barrel
    if (fine()) for (const [z, r] of [[-0.36, 0.031], [-0.56, 0.024]] as [number, number][]) loft(a, [ring('z', [0, 0.04, z], r, r * 1.15, 6), ring('z', [0, 0.04, z - 0.02], r, r * 1.15, 6)], KIT.gold, {});
    // telescopic sight: eyepiece bell, tube, objective bell; turret on top; two mounts; lenses
    const sy = 0.128;
    // lenses are the end caps: dark at the eyepiece, blue-grey at the objective
    loft(a, [ring('z', [0, sy, 0.03], 0.021, 0.021, 6), ring('z', [0, sy, -0.02], 0.015, 0.015, 6), ring('z', [0, sy, -0.2], 0.015, 0.015, 6), ring('z', [0, sy, -0.245], 0.025, 0.025, 6), ring('z', [0, sy, -0.29], 0.025, 0.025, 6)], (c, nn) => (nn.z > 0.9 ? 0x2a3a40 : nn.z < -0.9 ? 0x5b8a96 : c.z > -0.01 || c.z < -0.235 ? KIT.steelD : nn.y > 0.5 ? KIT.steel : shade(KIT.steel, 0.82)), { capStart: true, capEnd: true });
    if (fine()) loft(a, [ring('y', [0, sy + 0.012, -0.115], 0.01, 0.01, 6), ring('y', [0, sy + 0.03, -0.115], 0.01, 0.01, 6)], KIT.gold, { capEnd: true });
    for (const z of [-0.05, -0.17]) a.box(0, 0.1, z, 0.016, 0.04, 0.02, KIT.steelD);
    // leather sling from the butt to the front band
    if (fine()) a.box(-0.03, -0.045, -0.14, 0.006, 0.018, 0.46, KIT.leatherD, 0.12, 0, 0);
  });
}

// ------------------------------------------------------------------------------------------------ far model (LOD2)

/**
 * The whole fox as one static piece for distant soldiers (§16 LOD2, ≤ 300 triangles): it keeps what reads at range
 * (pointed ears, long snout, crimson cape and tabard, the white-tipped tail) and nothing else.
 */
export function foxFar() {
  return once('fox:far', (a) => {
    // body: 6-sided rings hips → shoulders, tabard front
    loft(a, [ring('y', [0, 0.82, 0], 0.17, 0.12, 6), ring('y', [0, 1.1, 0], 0.18, 0.12, 6), ring('y', [0, 1.36, -0.01], 0.22, 0.13, 6), ring('y', [0, 1.5, 0], 0.12, 0.08, 6)], (c, n) => (c.y < 0.92 ? KIT.kilt : c.y > 1.42 ? (n.z < -0.3 ? FOX.white : KIT.crimson) : Math.abs(c.x) < 0.09 && n.z < -0.5 ? KIT.crimson : KIT.olive), { capStart: true, capEnd: true });
    // head: 5 rings back to nose, 6 sides
    const H: [number, number, number, number][] = [[0.1, 1.67, 0.07, 0.06], [0.03, 1.68, 0.12, 0.1], [-0.07, 1.65, 0.09, 0.07], [-0.17, 1.61, 0.05, 0.04], [-0.25, 1.6, 0.02, 0.02]];
    loft(a, H.map(([z, y, w, h]) => ring('z', [0, y, z], w, h, 6)), (c, n) => (c.z < -0.23 ? FOX.nose : n.y < -0.4 ? FOX.white : FOX.fur), { capStart: true, capEnd: true });
    for (const sx of [1, -1]) {
      tri(a, [sx * 0.03, 1.74, 0.03], [sx * 0.12, 1.72, 0.04], [sx * 0.08, 1.9, 0.05], FOX.fur);
      tri(a, [sx * 0.03, 1.74, 0.03], [sx * 0.08, 1.9, 0.05], [sx * 0.12, 1.72, 0.04], FOX.dark);
      // legs and arms as 4-sided tubes
      loft(a, [ring('y', [sx * 0.1, 0.84, 0], 0.075, 0.08, 4, { rot: Math.PI / 4 }), ring('y', [sx * 0.11, 0.42, 0], 0.065, 0.07, 4, { rot: Math.PI / 4 }), ring('y', [sx * 0.11, 0.05, 0.0], 0.07, 0.07, 4, { rot: Math.PI / 4 })], (c) => (c.y < 0.36 ? KIT.boot : c.y < 0.5 ? KIT.ochre : KIT.trousers), { capEnd: true });
      a.box(sx * 0.11, 0.03, -0.07, 0.12, 0.06, 0.22, KIT.boot);
      loft(a, [ring('y', [sx * 0.24, 1.42, 0], 0.06, 0.06, 4, { rot: Math.PI / 4 }), ring('y', [sx * 0.22, 1.16, -0.12], 0.055, 0.055, 4, { rot: Math.PI / 4 }), ring('y', [sx * 0.12, 1.12, -0.36], 0.045, 0.045, 4, { rot: Math.PI / 4 })], (c) => (c.y > 1.34 ? KIT.plate : c.y > 1.2 ? KIT.crimson : KIT.boot), { capEnd: true });
    }
    // cape: one bent plate down the back
    plate(a, [[0.0, 1.48, 0.2], [0.3, 1.46, 0.2], [0.46, 0.5, 0.3], [0.2, 0.56, 0.32], [-0.02, 0.8, 0.3]], [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
    // tail: three rings sweeping back and down, white tip
    loft(a, [ring('z', [0, 0.85, 0.15], 0.04, 0.04, 5), ring('z', [0, 0.62, 0.38], 0.09, 0.08, 5), ring('z', [0, 0.42, 0.55], 0.08, 0.07, 5)], (c) => (c.z > 0.48 ? FOX.white : FOX.fur), { capEnd: [0, 0.3, 0.62] });
    // carbine
    a.box(0.12, 1.2, -0.42, 0.05, 0.08, 0.7, KIT.steel);
  });
}

/**
 * Every part of the fox for one level of detail (0 hero, 1 near), cached. The crimson is Hawthorn's own signature
 * colour and stays whatever side he fights for; `faction` sets the shoulder patch. `uniform` is the optional
 * full faction-uniform override (cloth and trim recoloured).
 */
export function foxKit(level: 0 | 1, faction: FactionId = 'nwc', uniform = false) {
  const was = LOD.level;
  LOD.level = level;
  const f = (g: THREE.BufferGeometry) => (uniform ? cloth(g, faction) : g);
  try {
    return {
      torso: f(foxTorso(faction)), head: foxHead(), upperArm: f(foxUpperArm()), foreArm: f(foxForeArm()), thigh: foxThigh(), shin: foxShin(), gun: leaderCarbine(),
      ears: [foxEar(1), foxEar(-1)], lids: foxLids(), tail: [foxTail(0), foxTail(1), foxTail(2)], cape: [f(foxCape(0)), f(foxCape(1))],
    };
  } finally { LOD.level = was; }
}

/**
 * The fox for the mid-range swing-limb model (§16 LOD2), split the way that model is posed: torso with head, cape and
 * tail (origin at the hips, 0.86 m), one leg hanging from the hip, and both arms with the weapon (origin at the
 * shoulders, 0.52 m above the hips).
 */
export function foxMid(faction: FactionId = 'nwc') {
  const torso = once('fox:mid:torso', (a) => {
    loft(a, [ring('y', [0, -0.04, 0], 0.17, 0.12, 6), ring('y', [0, 0.24, 0], 0.18, 0.12, 6), ring('y', [0, 0.5, -0.01], 0.22, 0.13, 6), ring('y', [0, 0.64, 0], 0.12, 0.08, 6)], (c, n) => (c.y < 0.06 ? KIT.kilt : c.y > 0.56 ? (n.z < -0.3 ? FOX.white : KIT.crimson) : Math.abs(c.x) < 0.09 && n.z < -0.5 ? KIT.crimson : KIT.olive), { capStart: true, capEnd: true });
    // head round the neck pivot (0.64 above the hips) and tail from its root, per character
    const h0 = a.pos.length / 3;
    if (BODY.look?.lowHead) BODY.look.lowHead(a); else foxLowHead(a);
    transformSince(a, h0, mat4(0, 0.64, 0));
    const t0 = a.pos.length / 3;
    if (BODY.look?.lowTail) BODY.look.lowTail(a); else loft(a, [ring('z', [0, 0, 0], 0.04, 0.04, 5), ring('z', [0, -0.23, 0.23], 0.09, 0.08, 5), ring('z', [0, -0.43, 0.4], 0.08, 0.07, 5)], (c) => (c.z > 0.33 ? FOX.white : FOX.fur), { capEnd: [0, -0.55, 0.47] });
    transformSince(a, t0, mat4(0, -0.01, 0.15));
    // a short cape ends higher: everything below the shoulder line is pulled up in proportion
    const ck = 0.35 + 0.65 * (BODY.look?.capeLen ?? 1), cy = (p: V3[]): V3[] => p.map(([x, y, z]) => [x, y < 0.6 ? 0.62 - (0.62 - y) * ck : y, z]);
    if (BODY.look?.cloak) plate(a, cy([[-0.26, 0.62, 0.2], [0.26, 0.62, 0.2], [0.36, -0.36, 0.3], [0, -0.42, 0.34], [-0.36, -0.36, 0.3]]), [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
    else plate(a, cy([[0.0, 0.62, 0.2], [0.3, 0.6, 0.2], [0.46, -0.36, 0.3], [0.2, -0.3, 0.32], [-0.02, -0.06, 0.3]]), [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
  });
  const leg = once('fox:mid:leg', (a) => {
    loft(a, [ring('y', [0, 0.02, 0], 0.08, 0.085, 4, { rot: Math.PI / 4 }), ring('y', [0, -0.44, 0], 0.068, 0.072, 4, { rot: Math.PI / 4 }), ring('y', [0, -0.82, 0.0], 0.072, 0.072, 4, { rot: Math.PI / 4 })], (c) => (c.y < -0.5 ? KIT.boot : c.y < -0.36 ? KIT.ochre : KIT.trousers), { capEnd: true });
    a.box(0, -0.83, -0.07, 0.12, 0.06, 0.22, KIT.boot);
  });
  const arms = once('fox:mid:arms', (a) => {
    // right arm forward to the grip, left arm reaching for the fore-end, both in fur below the sleeve
    loft(a, [ring('y', [0.24, 0.02, 0], 0.06, 0.06, 4, { rot: Math.PI / 4 }), ring('y', [0.25, -0.24, -0.08], 0.055, 0.055, 4, { rot: Math.PI / 4 }), ring('y', [0.14, -0.16, -0.38], 0.045, 0.045, 4, { rot: Math.PI / 4 })], (c) => (c.y > -0.06 ? KIT.plate : c.y > -0.18 ? KIT.crimson : KIT.boot), { capEnd: true });
    loft(a, [ring('y', [-0.24, 0.02, 0], 0.06, 0.06, 4, { rot: Math.PI / 4 }), ring('y', [-0.22, -0.22, -0.16], 0.055, 0.055, 4, { rot: Math.PI / 4 }), ring('y', [-0.02, -0.14, -0.58], 0.045, 0.045, 4, { rot: Math.PI / 4 })], (c) => (c.y > -0.06 ? KIT.plate : c.y > -0.16 ? KIT.crimson : KIT.boot), { capEnd: true });
    a.box(0.1, -0.1, -0.45, 0.06, 0.1, 0.6, KIT.steel).box(0.1, -0.1, -0.08, 0.05, 0.1, 0.22, KIT.wood).box(0.1, -0.07, -0.88, 0.03, 0.03, 0.3, KIT.steelD);
  });
  void faction;
  return { torso, leg, arms };
}

/** The fox's head for the mid-range model, around the neck pivot. */
function foxLowHead(a: GeoAcc) {
  const H: [number, number, number, number][] = [[0.1, 0.17, 0.07, 0.06], [0.03, 0.18, 0.12, 0.1], [-0.07, 0.15, 0.09, 0.07], [-0.17, 0.11, 0.05, 0.04], [-0.25, 0.1, 0.02, 0.02]];
  loft(a, H.map(([z, y, w, h]) => ring('z', [0, y, z], w, h, 6)), (c, n) => (c.z < -0.23 ? FOX.nose : n.y < -0.4 ? FOX.white : FOX.fur), { capStart: true, capEnd: true });
  for (const sx of [1, -1]) {
    tri(a, [sx * 0.03, 0.24, 0.03], [sx * 0.12, 0.22, 0.04], [sx * 0.08, 0.4, 0.05], FOX.fur);
    tri(a, [sx * 0.03, 0.24, 0.03], [sx * 0.08, 0.4, 0.05], [sx * 0.12, 0.22, 0.04], FOX.dark);
  }
}
export type FoxKit = ReturnType<typeof foxKit>;
