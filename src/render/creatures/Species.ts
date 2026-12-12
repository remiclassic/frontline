import * as THREE from 'three/webgpu';
import { cosmetic, type Look } from '../../core/Career';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, arc, fin, plate, tri, quad, transformSince, shade, LOD, fine, type V3, type Paint } from './Sculpt';
import { cloth, CULTURE } from './Culture';
import type { FactionId } from '../../sim/Factions';
import type { ClassId } from '../../config';
import {
  FOX, KIT, BODY, once, mat4, both, withPack, socket, ruff, inlay, eyeOutline, withCharacter, type CharacterId, type Look7,
  foxTorso, foxHead, foxUpperArm, foxForeArm, foxThigh, foxShin, leaderCarbine, foxEar, foxLids, foxTail, foxCape, foxMid,
  EAR_POS, EYE_Y, TAIL_LEN, CAPE_POS, CAPE_JOINT, CLOAK_POS, CLOAK_JOINT,
} from './Fox';

/**
 * The six signature characters of the master reference (docs/art/concepts/character_master_reference.webp,
 * docs/ART_DIRECTION.md): one shared body construction (Fox.ts) in each character's signature colour and fur, plus a
 * species head, ears, eyes, tail and class equipment built here. Every part keeps the soldier rig's spaces (see Fox.ts),
 * so the IK skeleton, hitboxes and animation are shared by all.
 */

type Ring5 = [number, number, number, number, number];
interface EyeSpec { x: number; y: number; z: number; w: number; h: number; round: boolean; ry: number; iris: number; slit?: boolean }
interface EarSpec { pos: V3; w: number; d: number; h: number; pointed: boolean; rest: V3; scale?: V3; inner: number; tip: number; tipFrom: number; outer?: number }
interface TailSpec {
  segs: [number, number][][]; len: number[]; flat?: number; paint: (seg: number, c: THREE.Vector3, n: THREE.Vector3) => number;
  /** added to each segment's pitch at rest: negative curls the tail up (squirrel), positive lets it hang (beaver) */
  bias?: V3;
  /** the mid-range model's tail, around the tail root, when the generic down-and-back one does not fit */
  low?: (a: GeoAcc) => void;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  species: string;
  role: string;
  cls: ClassId;
  look: Look7;
  head: { rings: Ring5[]; capStart: V3; capEnd: V3; paint: (c: THREE.Vector3, n: THREE.Vector3, at: (z: number) => number[]) => number; nose: { y: number; z: number; w: number; h: number; c: number }; extras?: (a: GeoAcc) => void; noseTip?: boolean };
  eye: EyeSpec;
  ears: EarSpec | null;
  tail: TailSpec;
  /** neck pivot height in spine space */
  headY: number;
  /** torso width scale */
  width: number;
  /** head scale (the reference gives the stockier species bigger heads); cosmetic, outside the hitbox */
  headScale: number;
}

const sectionAt = (rings: Ring5[], z: number) => {
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    if (z <= A[0] && z >= B[0]) { const t = (A[0] - z) / (A[0] - B[0]); return A.map((v, k) => v + (B[k] - v) * t); }
  }
  return z > rings[0][0] ? rings[0] : rings[rings.length - 1];
};
const circle = (r: number, h = r): [number, number][] => Array.from({ length: 8 }, (_, k) => [Math.cos((k / 8) * Math.PI * 2) * r, Math.sin((k / 8) * Math.PI * 2) * h]);

/** A tube through `pts` with an arbitrary direction per segment (antlers, tools). */
function tube(a: GeoAcc, pts: V3[], radii: number[], sides: number, color: Paint | number, capEnd = true) {
  const rings: V3[][] = [];
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    const p = new THREE.Vector3(...pts[i]), q = new THREE.Vector3(...pts[Math.min(i + 1, pts.length - 1)]), o = new THREE.Vector3(...pts[Math.max(i - 1, 0)]);
    d.subVectors(q, o).normalize();
    u.crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    v.crossVectors(d, u).normalize();
    const r: V3[] = [];
    for (let k = 0; k < sides; k++) { const t = (k / sides) * Math.PI * 2; r.push([p.x + (u.x * Math.cos(t) + v.x * Math.sin(t)) * radii[i], p.y + (u.y * Math.cos(t) + v.y * Math.sin(t)) * radii[i], p.z + (u.z * Math.cos(t) + v.z * Math.sin(t)) * radii[i]]); }
    rings.push(r);
  }
  loft(a, rings, color as Paint, { capStart: true, capEnd });
}

// ------------------------------------------------------------------------------------------------ generic species parts

function buildHead(def: CharacterDef) {
  return once('head', (a) => {
    const H = def.head, n = 12;
    loft(a, H.rings.map(([z, cy, hw, top, bot]) => ring('z', [0, cy, z], hw, top, n, { below: bot })), (c, nn) => H.paint(c as THREE.Vector3, nn as THREE.Vector3, (z) => sectionAt(H.rings, z)), { capStart: H.capStart, capEnd: H.capEnd });
    // neck, sunk into the collar
    loft(a, [ring('y', [0, -0.03, 0.03], 0.075, 0.07, 8), ring('y', [0, 0.05, 0.025], 0.072, 0.072, 8), ring('y', [0, 0.12, 0.03], 0.078, 0.082, 8)], (c, nn) => (nn.z < -0.75 && c.y > 0.02 ? FOX.whiteD : FOX.fur), {});
    const N = H.nose;
    if (H.noseTip !== false) loft(a, [ring('z', [0, N.y, N.z], N.w, N.h, 6, { below: N.h * 0.8 }), ring('z', [0, N.y + 0.002, N.z - 0.016], N.w * 0.65, N.h * 0.6, 6, { below: N.h * 0.5 })], N.c, { capStart: true, capEnd: true });
    eyes(a, def.eye);
    H.extras?.(a);
    if (fine()) both(a, () => {
      if (def.id === 'owl') {
        for (let i=0;i<4;i++) {
          const x=0.018+i*0.018, y=0.128+i*0.006, z=-0.105+i*0.007;
          fin(a,[x-0.014,y,z],[x+0.019,y+0.009,z],[x+0.018,y-0.044,z+0.012],0.01,i%2?FOX.white:FOX.whiteD);
        }
        fin(a,[0.015,0.225,-0.105],[0.058,0.244,-0.095],[0.097,0.243,-0.075],0.01,FOX.white);
        return;
      }
      // Shape each muzzle around its nose. Whiskers are short tapered ribbons.
      const broad=def.id==='beaver'||def.id==='otter', long=def.id==='stag'||def.id==='badger';
      const y=N.y-0.017, z=N.z, w=broad?0.052:long?0.028:0.029;
      loft(a,[ring('z',[w*0.58,y,z+0.04],w*0.89,0.029,6),ring('z',[w*0.54,y,z-0.003],w*0.48,0.016,6)],
        (_,n)=>n.y < -0.55?FOX.whiteD:FOX.white,{capEnd:[w*0.47,y,z-0.01]});
      fin(a,[0,y-0.014,z-0.003],[w*0.54,y-0.021,z-0.002],[w*1.48,y-0.009,z+0.038],0.003,FOX.dark);
      if(!long) for(const s of [-1,1]){
        const u=y+s*0.005;
        fin(a,[w*0.93,u-0.002,z-0.004],[w*0.93,u+0.002,z-0.004],[w*1.71,u+s*0.018,z+0.021],0.001,0xf7deba);
      }
      if(def.id==='badger'||def.id==='squirrel'){
        fin(a,[0.104,0.157,-0.064],[0.121,0.172,0.018],[0.152,0.148,0.076],0.013,FOX.fur);
        fin(a,[0.016,0.255,-0.025],[0.051,0.249,0.04],[0.038,0.286,0.071],0.019,def.id==='badger'?FOX.white:FOX.furL);
      }
    });
    if (def.id === 'owl') return;
    both(a, () => {
      const w = sectionAt(H.rings, 0)[2];
      ruff(a, w, def.id === 'badger' ? 1.26 : def.id === 'otter' ? 1.1 : 1.18);
    });
  });
}

function eyeShape(e: EyeSpec, s: number) { return e.round ? circle(e.w * s, e.h * s) : eyeOutline(e.w * s, e.h * s); }

function eyes(a: GeoAcc, e: EyeSpec) {
  both(a, () => {
    const from = a.pos.length / 3;
    if (fine()) socket(a, eyeShape(e, 1.22));
    transformSince(a, from, mat4(e.x, e.y, e.z, 0.38, e.ry, 0.05));
    const f2 = a.pos.length / 3;
    inlay(a, eyeShape(e, 1), -0.002, e.iris);
    if (fine()) {
      const p = e.slit ? [[-0.005, -0.016], [0.005, -0.016], [0.007, 0], [0.005, 0.016], [-0.005, 0.016], [-0.007, 0]] : circle(Math.min(e.w, e.h) * (e.round ? 0.68 : 0.78));
      inlay(a, p as [number, number][], -0.004, FOX.nose);
      const hs = Math.min(e.w, e.h) * 0.35, x = e.w * 0.12, y = e.h * 0.15;
      quad(a,[x,y,-0.006],[x,y+hs,-0.006],[x+hs,y+hs,-0.006],[x+hs,y,-0.006],0xfff6e0);
      tri(a,[-x-hs,-y,-0.006],[-x,-y,-0.006],[-x-hs*0.5,-y-hs*0.45,-0.006],0xffd796);
    }
    transformSince(a, f2, mat4(e.x, e.y, e.z, 0.38, e.ry, 0.05));
  });
}

function buildLids(def: CharacterDef) {
  const e = def.eye;
  return once('lids', (a) => {
    both(a, () => {
      const from = a.pos.length / 3;
      inlay(a, eyeShape(e, 1.3), -0.009, FOX.fur);
      transformSince(a, from, mat4(e.x, 0, e.z, 0.38, e.ry, 0.05));
    });
  });
}

function buildEar(def: CharacterDef, side: 1 | -1) {
  const E = def.ears!;
  return once('ear' + side, (a) => {
    const k1 = E.pointed ? 0.66 : 0.85, k2 = E.pointed ? 0.32 : 0.6;
    const r = (y: number, k: number): V3[] => [[0, y, -E.d * k], [E.w * k, y, 0], [0, y, E.d * k], [-E.w * k, y, 0]];
    const out = E.outer ?? FOX.fur;
    loft(a, [r(0, 1), r(E.h * 0.55, k1), r(E.h, k2)], (c, n) => (c.y > E.h * E.tipFrom ? E.tip : n.z < -0.2 ? E.inner : out), { capEnd: [0, E.h * (E.pointed ? 1.28 : 1.1), E.d * 0.2], capStart: true });
    if (def.id === 'rabbit') {
      const root: V3 = [0, 0.018, -0.022], top: V3 = [0, 0.251, -0.015];
      for (const side of [-1, 1]) {
        const edge: V3 = [side * 0.028, 0.147, -0.009];
        const mid: V3 = [0, 0.147, -0.019];
        if (side > 0) quad(a, root, mid, top, edge, 0xb56953);
        else quad(a, root, edge, top, mid, 0xc98167);
      }
    }
    if (side < 0) transformSince(a, 0, new THREE.Matrix4().makeScale(-1, 1, 1));
  });
}

function buildTail(def: CharacterDef, seg: number) {
  const T = def.tail;
  return once('tail' + seg, (a) => {
    const prof = T.segs[seg], last = seg === T.segs.length - 1;
    const rings = prof.map(([z, r], i) => ring('z', [0, 0, z], r, r * (T.flat ?? 0.92), 8, { jitter: 0.1, seed: seg * 7 + i, rot: (seg + i) * 0.3 }));
    const end = prof[prof.length - 1];
    loft(a, rings, (c, n) => T.paint(seg, c as THREE.Vector3, n as THREE.Vector3), { capStart: seg === 0, capEnd: last ? [0, 0, end[0] + end[1] * 0.6] : false });
  });
}

/** low-detail head for the mid-range model: every other section, six sides, ears as two triangles */
function lowHead(def: CharacterDef) {
  return (a: GeoAcc) => {
    const from = a.pos.length / 3;
    const R = def.head.rings, pick = R.filter((_r, i) => i % 2 === 0 || i === R.length - 1);
    loft(a, pick.map(([z, cy, hw, top]) => ring('z', [0, cy, z], hw, top, 6)), (c, n) => def.head.paint(c as THREE.Vector3, n as THREE.Vector3, (z) => sectionAt(R, z)), { capStart: true, capEnd: true });
    const E = def.ears;
    if (E) for (const sx of [1, -1]) {
      const m = mat4(E.pos[0] * sx, E.pos[1], E.pos[2], E.rest[0], E.rest[1] * sx, E.rest[2] * sx), sc = E.scale ?? [1, 1, 1];
      const p = (x: number, y: number): V3 => { const v = new THREE.Vector3(x * sx * sc[0], y * sc[1], 0).applyMatrix4(m); return [v.x, v.y, v.z]; };
      tri(a, p(-E.w, 0), p(E.w, 0), p(0, E.h * 1.2), FOX.fur);
      tri(a, p(-E.w, 0), p(0, E.h * 1.2), p(E.w, 0), E.inner);
    }
    if (def.id === 'stag') antlers(a, true);
    if (def.id === 'owl') hood(a, true);
    if (def.headScale !== 1) transformSince(a, from, new THREE.Matrix4().makeScale(def.headScale, def.headScale, def.headScale));
  };
}
function lowTail(def: CharacterDef) {
  if (def.tail.low) return def.tail.low;
  return (a: GeoAcc) => {
    const p = def.tail.segs[0], end = p[p.length - 1];
    loft(a, [ring('z', [0, 0, 0], p[0][1], p[0][1], 5), ring('z', [0, -end[0] * 0.5, end[0] * 0.8], end[1], end[1], 5)], (c, n) => def.tail.paint(def.tail.segs.length - 1, c as THREE.Vector3, n as THREE.Vector3), { capEnd: true, capStart: true });
  };
}

// ------------------------------------------------------------------------------------------------ species extras

const ANTLER = 0x7a5a3a, ANTLER_TIP = 0xc79256;
function antlers(a: GeoAcc, low = false) {
  const paint: Paint = (c) => (c.y > 0.58 ? ANTLER_TIP : ANTLER);
  both(a, () => {
    if (low) {
      // mid-range model: the main beam and one fork, three-sided
      tube(a, [[0.05, 0.25, 0.05], [0.16, 0.42, 0.08], [0.28, 0.64, -0.04]], [0.02, 0.015, 0.006], 3, paint);
      tube(a, [[0.2, 0.52, 0.06], [0.37, 0.636, 0.05]], [0.01, 0.004], 3, paint);
      return;
    }
    const near = !fine(); // LOD1: fewer sides, no second tine
    tube(a, [[0.05, 0.25, 0.05], [0.12, 0.36, 0.09], [0.19, 0.48, 0.07], [0.235, 0.6, 0.01], [0.28, 0.64, -0.04]], [0.031, 0.025, 0.022, 0.015, 0.004], near ? 3 : 5, paint);
    // brow tine forward, a second tine back and up, the top fork
    tube(a, [[0.1, 0.33, 0.085], [0.12, 0.37, 0.0], [0.13, 0.38, -0.06]], [0.012, 0.009, 0.004], near ? 3 : 4, paint);
    if (!near) tube(a, [[0.18, 0.46, 0.075], [0.145, 0.54, 0.096], [0.12, 0.606, 0.073]], [0.015, 0.011, 0.004], 4, paint);
    tube(a, [[0.23, 0.58, 0.015], [0.312, 0.595, 0.04], [0.37, 0.636, 0.05]], [0.015, 0.01, 0.004], near ? 3 : 4, paint);
  });
}

/** the owl's hood, in the signature colour, open at the face and peaked over the brow */
function hood(a: GeoAcc, low = false) {
  const lv: [number, number, number, number, number][] = [
    // y, half width, half depth, centre z, opening half-angle at the front
    [0.03, 0.155, 0.145, 0.02, 0.95], [0.14, 0.17, 0.165, 0.02, 0.92], [0.24, 0.165, 0.16, 0.03, 0.82], [0.303, 0.125, 0.164, 0.025, 0.35], [0.355, 0.06, 0.07, 0.06, 0.2],
  ];
  const use = low ? [lv[0], lv[2], lv[4]] : lv, n = low ? 6 : 12;
  const outer = use.map(([y, w, d, z, o]) => arc([0, y, z], w, d, n, o, Math.PI * 2 - o));
  loft(a, outer, (_c, nn) => (nn.y > 0.5 ? KIT.crimsonL : KIT.crimson), { open: true });
  if (!low) {
    const crown = outer[outer.length - 1];
    for (let i = 0; i < crown.length - 1; i++) tri(a, crown[i+1], crown[i], [0,0.377,0.069], KIT.crimson);
    const last = crown.length - 1;
    quad(a, outer[3][0], outer[3][last], crown[last], crown[0], KIT.crimson);
    tri(a, crown[0], crown[last], [0,0.377,0.069], KIT.crimson);
    both(a, () => {
      for (let i = 0; i < 3; i++) {
        const p = outer[i][0], q = outer[i+1][0];
        quad(a, p, [p[0]-0.012,p[1],p[2]-0.008], [q[0]-0.012,q[1],q[2]-0.008], q, KIT.crimsonL);
      }
    });
    const inner = use.map(([y, w, d, z, o]) => arc([0, y, z], w * 0.93, d * 0.93, n, o, Math.PI * 2 - o)).map((r) => r.slice().reverse());
    // loft orients faces outwards, so explicitly face the lining towards the eyes.
    for(let row=1;row<inner.length;row++) for(let i=0;i<inner[row].length-1;i++){
      quad(a,inner[row-1][i],inner[row-1][i+1],inner[row][i+1],inner[row][i],KIT.crimsonD);
    }
    // The folded lining stays dark even between the peak and the crown of the head.
    both(a,()=>{
      quad(a,[0,0.231,0.01],[0,0.351,0.01],[0.108,0.305,0.014],[0.133,0.221,0.014],KIT.crimsonD);
    });
    const top=inner[3];
    for(let i=0;i<top.length-1;i++) tri(a,top[i+1],top[i],[0,0.34,0.022],KIT.crimsonD);
    // pointed peak at the back of the hood
    fin(a, [-0.04, 0.33, 0.1], [0.04, 0.33, 0.1], [0, 0.4, 0.14], 0.02, KIT.crimson);
  }
}

const BEAK = 0xd9962e, TEETH = 0xf5d7a8, GLASS = 0x416578;

/** Timber's pilot goggles, pushed up on the brow: a leather band round the head and two brass-rimmed lenses. */
function goggles(a: GeoAcc) {
  loft(a, [ring('y', [0, 0.226, 0.012], 0.133, 0.13, fine() ? 12 : 6), ring('y', [0, 0.252, 0.012], 0.119, 0.124, fine() ? 12 : 6)], KIT.leatherD, {});
  both(a, () => {
    const ls = fine() ? 8 : 5;
    if(fine()) loft(a,[
      ring('z',[0.046,0.251,-0.127],0.032,0.03,ls),
      ring('z',[0.046,0.251,-0.13],0.025,0.023,ls)
    ],(_,n)=>n.y>0 ? KIT.gold:KIT.brass);
    if (fine()) tri(a, [0.029,0.249,-0.129], [0.041,0.269,-0.129], [0.056,0.268,-0.129], 0xabcad3);
    loft(a, [ring('z', [0.046, 0.245, -0.071], 0.036, 0.031, ls), ring('z', [0.046, 0.251, -0.128], 0.027, 0.025, ls)], (_c, n) => (n.z < -0.8 ? GLASS : KIT.brass), { capEnd: true });
  });
  if (fine()) a.box(0, 0.246, -0.122, 0.046, 0.012, 0.012, KIT.brass);
}

// ------------------------------------------------------------------------------------------------ class equipment

const egg = (a: GeoAcc, x: number, y: number, z: number, c: number) => loft(a, [ring('y', [x, y - 0.03, z], 0.018, 0.018, 6), ring('y', [x, y, z], 0.026, 0.026, 6), ring('y', [x, y + 0.03, z], 0.02, 0.02, 6)], c, { capStart: true, capEnd: true });

const EXTRAS: Partial<Record<CharacterId, (a: GeoAcc) => void>> = {
  // Assault: two grenades on the belt
  badger: (a) => { egg(a, -0.09, -0.03, -0.13, KIT.olive); if (fine()) egg(a, -0.15, -0.03, -0.1, KIT.olive); },
  // Medic: a cream satchel on the left hip with a green cross (not the protected red cross)
  rabbit: (a) => {
    a.box(0.117, -0.068, -0.158, 0.208, 0.161, 0.078, KIT.leatherD);
    a.box(0.117, -0.054, -0.2, 0.194, 0.132, 0.014, 0xe9dfc8);
    a.box(0.117, -0.054, -0.21, 0.032, 0.095, 0.009, 0x28724a)
      .box(0.117, -0.054, -0.21, 0.095, 0.032, 0.008, 0x28724a);
    if (fine()) for (const x of [0.04,0.194]) {
      a.box(x, -0.04, -0.213, 0.018, 0.155, 0.012, KIT.leatherD);
      a.box(x, -0.086, -0.221, 0.023, 0.018, 0.006, KIT.gold);
    }
  },
  // Engineer: a big wrench on the right hip, a screwdriver in the vest
  otter: (a) => {
    tube(a, [[0.21, -0.14, 0.04], [0.21, 0.08, 0.06]], [0.012, 0.012], 4, KIT.bare, true);
    a.box(0.21, 0.11, 0.06, 0.06, 0.035, 0.016, KIT.bare).box(0.21, 0.13, 0.06, 0.02, 0.03, 0.018, 0xdfe2e4);
    if (fine()) {
      for (const z of [-0.157, -0.18]) {
        const loop: V3[] = Array.from({ length: 9 }, (_, i) => {
          const t = i * Math.PI / 4;
          return [0.154 + 0.058 * Math.sin(t), -0.072 + 0.101 * Math.cos(t), z];
        });
        tube(a, loop, loop.map(() => 0.013), 4, 0xca8b42, false);
      }
    }
    if (fine()) tube(a, [[-0.08, 0.36, -0.14], [-0.08, 0.46, -0.145]], [0.008, 0.006], 4, 0xc9b03a);
  },
  // Support: an ammunition can on the left hip and a brass-studded bandolier across the chest
  stag: (a) => {
    a.box(-0.21, -0.07, -0.01, 0.07, 0.12, 0.16, KIT.olive);
    if (fine()) a.box(-0.21, 0.0, -0.01, 0.02, 0.02, 0.08, KIT.steelD);
    a.box(0.0, 0.3, -0.145, 0.045, 0.52, 0.016, KIT.leatherD, 0, 0, -0.62);
    if (fine()) for (let k = -2; k <= 2; k++) a.box(k * 0.058, 0.3 + k * 0.04, -0.156, 0.016, 0.026, 0.012, KIT.brass, 0, 0, -0.62);
  },
  // Scout: light leather kit, a knife sheathed across the chest, a map case on the left hip (asymmetric, §3)
  squirrel: (a) => {
    a.box(-0.08, 0.32, -0.15, 0.026, 0.15, 0.016, KIT.leatherD, 0, 0, 0.55);
    a.box(-0.115, 0.39, -0.152, 0.018, 0.05, 0.02, KIT.wood, 0, 0, 0.55);
    a.box(-0.215, -0.04, 0.03, 0.045, 0.12, 0.13, KIT.leatherL, 0, 0.12, 0);
    if (fine()) a.box(-0.215, 0.025, 0.03, 0.05, 0.03, 0.135, KIT.leatherD, 0, 0.12, 0).box(-0.24, -0.03, 0.03, 0.006, 0.024, 0.018, KIT.gold, 0, 0.12, 0);
  },
  // Vehicle crew: a mechanic's vest with two chest pockets, a hammer on the right hip, an oil can on the left
  beaver: (a) => {
    // near detail: two pockets with flaps; further out one panel across the chest
    if (fine()) for (const x of [-0.075, 0.075]) a.box(x, 0.3, -0.152, 0.075, 0.085, 0.03, KIT.canvasD).box(x, 0.335, -0.156, 0.08, 0.022, 0.032, shade(KIT.canvasD, 0.85));
    else a.box(0, 0.3, -0.152, 0.225, 0.085, 0.03, KIT.canvasD);
    tube(a, [[0.215, -0.16, 0.02], [0.215, 0.05, 0.03]], [0.011, 0.011], 4, KIT.wood);
    a.box(0.215, 0.07, 0.03, 0.035, 0.04, 0.1, KIT.steelD);
    if (fine()) loft(a, [ring('y', [-0.21, -0.12, 0.04], 0.04, 0.04, 6), ring('y', [-0.21, -0.03, 0.04], 0.04, 0.04, 6), ring('y', [-0.21, 0.0, 0.04], 0.015, 0.015, 6)], (c) => (c.y > -0.035 ? KIT.brass : 0xa8452a), { capStart: true, capEnd: true });
  },
  // Recon: binoculars on the chest
  owl: (a) => {
    a.box(-0.03, 0.28, -0.155, 0.034, 0.07, 0.04, KIT.steelD).box(0.012, 0.28, -0.155, 0.034, 0.07, 0.04, KIT.steelD);
    if (fine()) a.box(-0.009, 0.31, -0.155, 0.08, 0.018, 0.03, KIT.steel);
  },
};

// ------------------------------------------------------------------------------------------------ the roster

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  fox: null as unknown as CharacterDef, // Hawthorn is built by Fox.ts (characterKit special-cases him)
  badger: {
    id: 'badger', name: 'Bramble', species: 'badger', role: 'Assault', cls: 'rifleman', headY: 0.495, width: 1.16, headScale: 1.38,
    look: { sig: [0x5a2d78, 0x70409a, 0x3c1d52], fur: { fur: 0x3a3a3c, furD: 0x2a2a2c, furL: 0x4a4a4e, white: 0xe9e6df, whiteD: 0xc9c5bc }, pauldrons: false, cloak: false, capeLen: 0.48 },
    head: {
      rings: [[0.11, 0.16, 0.07, 0.06, 0.06], [0.07, 0.17, 0.12, 0.09, 0.09], [0.02, 0.168, 0.135, 0.095, 0.095], [-0.04, 0.16, 0.12, 0.08, 0.085], [-0.09, 0.145, 0.085, 0.058, 0.065], [-0.14, 0.13, 0.055, 0.04, 0.045], [-0.18, 0.12, 0.035, 0.028, 0.03], [-0.205, 0.117, 0.024, 0.02, 0.02]],
      capStart: [0, 0.16, 0.13], capEnd: [0, 0.115, -0.212],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot), ax = Math.abs(c.x);
        if (c.z < -0.195) return FOX.nose;
        if (n.y < -0.55 && c.z > -0.1) return FOX.furD; // dark throat
        if (r > 0.2 && ax < 0.026 + Math.max(0, c.z + 0.1) * 0.12) return FOX.white; // the white blaze
        if (r > -0.1 && c.z > -0.16) return FOX.fur; // the dark bands through the eyes
        return n.y > 0.4 ? FOX.white : FOX.whiteD; // white cheeks and muzzle
      },
      nose: { y: 0.118, z: -0.2, w: 0.026, h: 0.018, c: 0x151010 },
    },
    eye: { x: 0.081, y: 0.188, z: -0.077, w: 0.024, h: 0.018, round: false, ry: -0.68, iris: 0x995728 },
    ears: { pos: [0.087, 0.226, 0.044], w: 0.045, d: 0.021, h: 0.061, pointed: false, rest: [0, 0, -0.35], inner: 0x2a2a2c, tip: 0xe9e6df, tipFrom: 0.62 },
    tail: { segs: [[[0, 0.035], [0.06, 0.045], [0.12, 0.03]]], len: [], paint: (_s, c, n) => (c.z > 0.08 ? FOX.whiteD : n.y > 0.4 ? FOX.furL : FOX.fur) },
  },
  rabbit: {
    id: 'rabbit', name: 'Clover', species: 'rabbit', role: 'Medic', cls: 'medic', headY: 0.534, width: 0.93, headScale: 1.28,
    look: { sig: [0xe6dcc4, 0xf3ecda, 0xc4b89c], fur: { fur: 0xb48a5e, furD: 0x96704a, furL: 0xc89e70, white: 0xefe2cc, whiteD: 0xd6c6aa }, pauldrons: false, cloak: false, capeLen: 0.71 },
    head: {
      rings: [[0.1, 0.17, 0.065, 0.06, 0.06], [0.06, 0.18, 0.11, 0.1, 0.09], [0.0, 0.18, 0.12, 0.1, 0.1], [-0.06, 0.168, 0.105, 0.085, 0.09], [-0.11, 0.15, 0.075, 0.06, 0.068], [-0.15, 0.138, 0.05, 0.042, 0.046], [-0.175, 0.133, 0.03, 0.026, 0.028]],
      capStart: [0, 0.17, 0.12], capEnd: [0, 0.132, -0.184],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot);
        if (c.z < -0.13 && r < 0.3) return FOX.white;
        if (r < -0.25) return n.y < -0.5 ? FOX.whiteD : FOX.white;
        if (c.z < -0.02 && r < 0.15 && Math.abs(n.x) > 0.6) return FOX.white;
        return n.y > 0.55 ? FOX.furL : FOX.fur;
      },
      nose: { y: 0.142, z: -0.178, w: 0.016, h: 0.011, c: 0xc98a8a },
      extras: (a) => { if (fine()) both(a, () => { a.box(0.012, 0.112, -0.172, 0.012, 0.016, 0.006, 0xf6f1e6); }); },
    },
    eye: { x: 0.087, y: 0.196, z: -0.073, w: 0.024, h: 0.023, round: true, ry: -0.8, iris: 0x995728 },
    ears: { pos: [0.042, 0.253, 0.03], w: 0.046, d: 0.02, h: 0.26, pointed: false, rest: [0.17, 0.05, -0.29], inner: 0xd9a58a, tip: 0x96704a, tipFrom: 0.93 },
    tail: { segs: [[[0, 0.035], [0.035, 0.06], [0.075, 0.05]]], len: [], paint: () => FOX.white },
  },
  otter: {
    id: 'otter', name: 'Rivet', species: 'otter', role: 'Engineer', cls: 'engineer', headY: 0.51, width: 1.0, headScale: 1.39,
    look: { sig: [0x3f6fa8, 0x5585c0, 0x2c4f7a], fur: { fur: 0x6e4a30, furD: 0x573a25, furL: 0x84593a, white: 0xc9ad8a, whiteD: 0xb0946e }, pauldrons: false, cloak: false, capeLen: 0.32 },
    head: {
      rings: [[0.1, 0.15, 0.07, 0.05, 0.05], [0.06, 0.16, 0.12, 0.075, 0.08], [0.0, 0.16, 0.13, 0.078, 0.085], [-0.06, 0.15, 0.12, 0.065, 0.078], [-0.11, 0.135, 0.095, 0.05, 0.062], [-0.15, 0.125, 0.07, 0.04, 0.048], [-0.175, 0.122, 0.05, 0.03, 0.035]],
      capStart: [0, 0.15, 0.12], capEnd: [0, 0.12, -0.185],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot);
        if (r < 0.0 && c.z < 0.07) return n.y < -0.5 ? FOX.whiteD : FOX.white;
        if (c.z < -0.13 && r < 0.45) return FOX.white;
        return n.y > 0.55 ? FOX.furL : FOX.fur;
      },
      nose: { y: 0.132, z: -0.178, w: 0.034, h: 0.018, c: 0x1a1210 },
      extras: goggles,
    },
    eye: { x: 0.091, y: 0.178, z: -0.091, w: 0.024, h: 0.018, round: false, ry: -0.72, iris: 0x995728 },
    ears: { pos: [0.11, 0.202, 0.03], w: 0.037, d: 0.022, h: 0.041, pointed: false, rest: [0, 0, -0.6], inner: 0x573a25, tip: 0x6e4a30, tipFrom: 2 },
    tail: {
      segs: [[[0, 0.07], [0.1, 0.066], [0.2, 0.056]], [[0, 0.056], [0.1, 0.045], [0.2, 0.034]], [[0, 0.034], [0.09, 0.022], [0.15, 0.01]]], len: [0.2, 0.2],
      paint: (_s, _c, n) => (n.y > 0.45 ? FOX.furL : n.y < -0.5 ? FOX.furD : FOX.fur),
    },
  },
  stag: {
    id: 'stag', name: 'Oak', species: 'stag', role: 'Support', cls: 'support', headY: 0.56, width: 1.15, headScale: 1.19,
    look: { sig: [0xd8a020, 0xe8b838, 0xa87a14], fur: { fur: 0x9a6a40, furD: 0x7e5532, furL: 0xb07c4c, white: 0xe2cfa9, whiteD: 0xc8b48c }, pauldrons: false, cloak: false, capeLen: 0.39, packScale: 1.18 },
    head: {
      rings: [[0.1, 0.17, 0.06, 0.06, 0.06], [0.06, 0.18, 0.095, 0.09, 0.085], [0.0, 0.178, 0.105, 0.092, 0.09], [-0.06, 0.165, 0.09, 0.075, 0.08], [-0.12, 0.145, 0.065, 0.055, 0.062], [-0.18, 0.128, 0.048, 0.042, 0.046], [-0.23, 0.118, 0.036, 0.032, 0.034], [-0.26, 0.114, 0.026, 0.024, 0.024]],
      capStart: [0, 0.17, 0.115], capEnd: [0, 0.112, -0.27],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot);
        // pale muzzle tip and chin, pale throat; decided by which way each face points so the edges stay clean
        if (c.z < -0.215 && n.y < 0.5) return FOX.white;
        if (n.y < -0.35) return c.z < 0.0 ? FOX.white : FOX.whiteD;
        void r;
        return n.y > 0.55 ? FOX.furL : n.y > 0.1 ? FOX.fur : FOX.furD;
      },
      nose: { y: 0.118, z: -0.262, w: 0.024, h: 0.016, c: 0x1a1210 },
      extras: (a) => antlers(a),
    },
    eye: { x: 0.082, y: 0.195, z: -0.071, w: 0.026, h: 0.018, round: false, ry: -1.02, iris: 0x995728 },
    ears: { pos: [0.085, 0.225, 0.06], w: 0.042, d: 0.014, h: 0.14, pointed: true, rest: [0.05, 0.2, -0.85], inner: 0xe2cfa9, tip: 0x7e5532, tipFrom: 0.9 },
    tail: { segs: [[[0, 0.028], [0.05, 0.048], [0.1, 0.038]]], len: [], paint: (_s, _c, n) => (n.y < 0.2 ? FOX.white : FOX.fur) },
  },
  owl: {
    id: 'owl', name: 'Wisp', species: 'owl', role: 'Recon', cls: 'marksman', headY: 0.53, width: 1.02, headScale: 1.28,
    look: { sig: [0x5a6a2c, 0x6e7f38, 0x3f4b1e], fur: { fur: 0x8c7a5c, furD: 0x6e5e44, furL: 0xa08e6c, white: 0xe8dcc0, whiteD: 0xccbf9f }, pauldrons: false, cloak: true },
    head: {
      rings: [[0.11, 0.17, 0.08, 0.07, 0.07], [0.07, 0.18, 0.12, 0.11, 0.1], [0.01, 0.18, 0.13, 0.115, 0.11], [-0.05, 0.175, 0.12, 0.1, 0.1], [-0.085, 0.17, 0.095, 0.08, 0.08]],
      capStart: [0, 0.17, 0.13], capEnd: [0, 0.17, -0.097],
      paint: (c, n) => {
        if (c.z < -0.075 && n.z < -0.6) return FOX.white; // the facial disc
        if (c.z < -0.03) return FOX.furD; // its dark rim
        return n.y > 0.5 ? FOX.furL : FOX.fur;
      },
      nose: { y: 0.15, z: -0.1, w: 0.02, h: 0.014, c: BEAK }, noseTip: false,
      extras: (a) => {
        // hooked beak, V-shaped brows, the hood
        loft(a, [ring('z', [0, 0.158, -0.094], 0.019, 0.017, 4, { rot: Math.PI / 4 }), ring('z', [0, 0.145, -0.115], 0.011, 0.01, 4, { rot: Math.PI / 4 })], BEAK, { capStart: true, capEnd: [0, 0.118, -0.13] });
        both(a, () => { fin(a, [0.005, 0.196, -0.1], [0.075, 0.24, -0.085], [0.035, 0.232, -0.108], 0.01, FOX.furD); });
        hood(a);
      },
    },
    eye: { x: 0.047, y: 0.198, z: -0.098, w: 0.03, h: 0.03, round: true, ry: -0.15, iris: 0xf2b134 },
    ears: null,
    tail: { segs: [[[0, 0.05], [0.07, 0.07], [0.13, 0.075]]], len: [], flat: 0.3, paint: (_s, c) => (c.z > 0.1 ? FOX.furD : FOX.fur) },
  },
  squirrel: {
    id: 'squirrel', name: 'Acorn', species: 'red squirrel', role: 'Scout', cls: 'scout', headY: 0.53, width: 0.92, headScale: 1.32,
    look: {
      sig: [0x2a7f78, 0x379a92, 0x1b5651], fur: { fur: 0xb35c2c, furD: 0x7a3218, furL: 0xe38c4a, white: 0xeadcc4, whiteD: 0xcfbea2 }, pauldrons: false, cloak: false,
      // a shoulder cape and a small pack, so nothing hides the tail; a light leather vest instead of the olive one
      capeLen: 0.42, packScale: 0.72, kit: { olive: 0x7a5434, oliveD: 0x5e3e24, oliveL: 0x926640 },
    },
    head: {
      rings: [[0.09, 0.17, 0.07, 0.065, 0.06], [0.05, 0.18, 0.115, 0.1, 0.09], [0.0, 0.178, 0.125, 0.1, 0.098], [-0.05, 0.166, 0.11, 0.082, 0.088], [-0.095, 0.15, 0.075, 0.056, 0.062], [-0.13, 0.14, 0.045, 0.036, 0.04], [-0.15, 0.137, 0.028, 0.022, 0.024]],
      capStart: [0, 0.17, 0.1], capEnd: [0, 0.136, -0.158],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot);
        // a brown face: cream only on the throat and chin, and a pale ring round each eye
        if (n.y < -0.5) return c.z < -0.06 ? FOX.white : FOX.whiteD;
        if (c.z < -0.03 && c.z > -0.075 && r > 0.12 && r < 0.5 && Math.abs(n.x) > 0.6) return FOX.white;
        return n.y > 0.55 ? FOX.furL : n.y > -0.1 ? FOX.fur : FOX.furD;
      },
      nose: { y: 0.142, z: -0.152, w: 0.016, h: 0.011, c: 0x3a2420 },
      extras: (a) => {
        // angular cheek tufts (§4) and two small front teeth
        both(a, () => { fin(a, [0.1, 0.16, -0.03], [0.1, 0.125, -0.01], [0.15, 0.135, 0.03], 0.008, FOX.whiteD); if (fine()) fin(a, [0.11, 0.19, 0.0], [0.1, 0.165, 0.02], [0.15, 0.18, 0.05], 0.008, FOX.fur); });
        if (fine()) a.box(0, 0.116, -0.146, 0.016, 0.014, 0.006, 0xf3ead8);
      },
    },
    eye: { x: 0.084, y: 0.194, z: -0.068, w: 0.027, h: 0.027, round: true, ry: -0.8, iris: 0x995728 },
    ears: { pos: [0.067, 0.238, 0.04], w: 0.038, d: 0.019, h: 0.107, pointed: true, rest: [0.08, 0.15, -0.2], scale: [1, 1.15, 1], inner: 0xd9a68a, tip: 0x5a2c16, tipFrom: 0.68 },
    tail: {
      // the huge tail curls up behind the head: three thick segments, the last turning forward over the crown
      segs: [[[0, 0.055], [0.15, 0.1], [0.3, 0.125]], [[0, 0.125], [0.25, 0.14], [0.5, 0.13]], [[0, 0.13], [0.14, 0.115], [0.28, 0.05]]], len: [0.3, 0.5],
      // root sweeps straight back clear of the pack, the middle rises behind the shoulders, the tip curls forward
      bias: [-1.1, -1.0, -0.9],
      // a darker core with a pale fringe round the sides: reads as fur, not as the canvas pack beside it
      paint: (seg, c, n) => (seg === 2 && c.z > 0.14 ? FOX.white : Math.abs(n.x) > 0.75 ? FOX.furL : n.y < -0.3 ? 0x4e3826 : FOX.furD),
      low: (a) => loft(a, [ring('z', [0, 0, 0], 0.055, 0.055, 5), ring('z', [0, 0.05, 0.3], 0.12, 0.12, 5), ring('z', [0, 0.45, 0.42], 0.13, 0.13, 5), ring('z', [0, 0.68, 0.3], 0.09, 0.09, 5)], (c) => (c.y > 0.6 ? FOX.furL : FOX.fur), { capStart: true, capEnd: [0, 0.72, 0.18] }),
    },
  },
  beaver: {
    id: 'beaver', name: 'Timber', species: 'beaver', role: 'Vehicle Crew', cls: 'crewman', headY: 0.49, width: 1.17, headScale: 1.42,
    look: {
      sig: [0xb4552a, 0xcc6c3a, 0x84391c], fur: { fur: 0x6a4128, furD: 0x52301c, furL: 0x80523a, white: 0xa88464, whiteD: 0x8e6c50 }, pauldrons: false, cloak: false,
      // a short work cape that stays clear of a vehicle seat; canvas mechanic's vest, heavy tan gloves, reinforced trousers
      capeLen: 0.5, kit: { olive: 0x5e5a3c, oliveD: 0x46432c, oliveL: 0x736e4a, glove: 0x9a6a3e, trousers: 0x4a3e2e, trousersD: 0x372d21, trousersL: 0x5a4c38, kilt: 0x5a3a24, kiltD: 0x44291a, kiltL: 0x6e4a2e },
    },
    head: {
      rings: [[0.1, 0.16, 0.075, 0.07, 0.065], [0.06, 0.17, 0.13, 0.1, 0.1], [0.0, 0.168, 0.14, 0.1, 0.105], [-0.05, 0.158, 0.125, 0.085, 0.095], [-0.1, 0.14, 0.095, 0.066, 0.078], [-0.14, 0.13, 0.07, 0.05, 0.058], [-0.165, 0.126, 0.05, 0.036, 0.04]],
      capStart: [0, 0.16, 0.11], capEnd: [0, 0.125, -0.172],
      paint: (c, n, at) => {
        const [, cy, , top, bot] = at(c.z), r = (c.y - cy) / (c.y > cy ? top : bot);
        if (c.z < -0.09 && r < 0.2) return n.y < -0.4 ? FOX.whiteD : FOX.white; // the lighter muzzle
        if (n.y < -0.55) return FOX.furD;
        return n.y > 0.55 ? FOX.furL : FOX.fur;
      },
      nose: { y: 0.142, z: -0.168, w: 0.034, h: 0.02, c: 0x1a1210 },
      extras: (a) => {
        // the big front teeth, then the goggles
        if (fine()) both(a, () => { a.box(0.0085, 0.102, -0.175, 0.015, 0.03, 0.011, TEETH); }); else a.box(0, 0.102, -0.175, 0.032, 0.03, 0.011, TEETH);
        goggles(a);
      },
    },
    eye: { x: 0.091, y: 0.189, z: -0.081, w: 0.024, h: 0.018, round: false, ry: -0.73, iris: 0x995728 },
    ears: { pos: [0.105, 0.214, 0.037], w: 0.043, d: 0.019, h: 0.049, pointed: false, rest: [0, 0, -0.5], inner: 0x52301c, tip: 0x6a4128, tipFrom: 2 },
    tail: {
      // the flat paddle: a short broad root hanging down behind, then the scaly paddle trailing back near the ground
      segs: [[[0, 0.05], [0.25, 0.065], [0.5, 0.075]], [[0, 0.075], [0.08, 0.11], [0.22, 0.12], [0.32, 0.085], [0.36, 0.03]]], len: [0.5], flat: 0.28,
      bias: [0.3, -0.75, 0],
      paint: (seg, c, n) => (seg === 0 ? (n.y > 0.4 ? FOX.furL : FOX.fur) : (Math.floor(c.z * 22) + Math.floor(c.x * 22)) % 2 ? 0x3a2c22 : 0x2c2119),
      low: (a) => {
        loft(a, [ring('z', [0, 0, 0], 0.05, 0.03, 5), ring('z', [0, -0.45, 0.2], 0.075, 0.02, 5)], FOX.fur, { capStart: true });
        plate(a, [[-0.08, -0.47, 0.22], [0.08, -0.47, 0.22], [0.12, -0.5, 0.42], [0.07, -0.52, 0.58], [-0.07, -0.52, 0.58], [-0.12, -0.5, 0.42]], [0, 1, 0], 0.03, 0x3a2c22);
      },
    },
  },
};
for (const id of Object.keys(CHARACTERS) as CharacterId[]) { const d = CHARACTERS[id]; if (d) { d.look.extras = EXTRAS[id]; d.look.lowHead = lowHead(d); d.look.lowTail = lowTail(d); } }

/** Which signature character plays each class (the defaults; customisation may later swap species per class). */
export const CLASS_CHARACTER: Partial<Record<ClassId, CharacterId>> = { leader: 'fox', rifleman: 'badger', medic: 'rabbit', engineer: 'otter', support: 'stag', marksman: 'owl', scout: 'squirrel', crewman: 'beaver' };
export const FOX_INFO = { id: 'fox' as CharacterId, name: 'Hawthorn', species: 'red fox', role: 'Squad Leader', cls: 'leader' as ClassId, sig: [0x9c2a22, 0xb8372c, 0x6e1c17] as [number, number, number] };
export const characterLabel = (id: CharacterId) => (id === 'fox' ? FOX_INFO : CHARACTERS[id]);

// Preserve the species palette on capes and fur. Career dyes affect the
// underlying cloth and leather only. Never mutate a shared source geometry.
const dyed = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
export function dyeUniform(g: THREE.BufferGeometry, style?: string) {
  if (!style || style === 'standard') return g;
  const palette = cosmetic('uniform', style).colors;
  if (!palette) return g;
  let variants = dyed.get(g);
  if (!variants) dyed.set(g, variants = new Map());
  const old = variants.get(style);
  if (old) return old;
  const out = g.clone(), c = out.getAttribute('color');
  const shades = [KIT.olive, KIT.oliveL, KIT.oliveD, KIT.kilt, KIT.trousers, KIT.leather, KIT.pack, KIT.packD]
    .map((hex,i) => [new THREE.Color(hex), new THREE.Color(palette[i >= 4 ? 1 : 0]).multiplyScalar(i === 1 ? 1.25 : i === 2 || i === 7 ? 0.75 : 1)]);
  const sample = new THREE.Color();
  for (let i = 0; i < c.count; i++) {
    sample.fromBufferAttribute(c, i);
    for (const [src, dest] of shades) {
      if (Math.abs(src.r-sample.r)+Math.abs(src.g-sample.g)+Math.abs(src.b-sample.b) < 0.0001) {
        c.setXYZ(i,dest.r,dest.g,dest.b);
        break;
      }
    }
  }
  variants.set(style,out);
  return out;
}

function headwear(head: THREE.BufferGeometry, style?: string) {
  if (!style || style === 'standard') return head;
  return once('hat:' + style, (a) => {
    a.pos = Array.from(head.attributes.position.array);
    a.nor = Array.from(head.attributes.normal.array);
    a.col = Array.from(head.attributes.color.array);
    const y = BODY.id === 'owl' ? 0.313 : BODY.id === 'otter' ? 0.248 : 0.26;
    const beret = style === 'beret', wide = style === 'boonie';
    const rim = wide ? 0.192 : 0.136;
    loft(a, [ring('y',[0,y,0],rim,rim,10), ring('y',[0,y+0.012,0],0.129,0.126,10),
      ring('y',[beret ? 0.025 : 0,y+0.052,0],beret ? 0.146 : 0.099,0.106,10)],
      beret ? KIT.crimsonD : KIT.olive, {capStart:true,capEnd:[0,y+0.067,0]});
    if (!wide && !beret) a.box(0,y+0.003,-0.13,0.16,0.012,style === 'visor' ? 0.14 : 0.086,style === 'visor' ? KIT.steelD : KIT.oliveD,0.1);
    a.box(-0.042,y+0.031,-0.114,0.025,0.023,0.01,KIT.gold);
  });
}

/**
 * Every part of a character for one level of detail (0 hero, 1 near), cached, with how the rig mounts them. `faction`
 * only sets the shoulder patch; `uniform` is the optional full faction-uniform override.
 */
export function characterKit(id: CharacterId, level: 0 | 1, faction: FactionId = 'nwc', uniform = false, look?: Look | null) {
  const def = id === 'fox' ? null : CHARACTERS[id];
  const was = LOD.level;
  LOD.level = level;
  const f = (g: THREE.BufferGeometry) => uniform ? cloth(g, faction) : dyeUniform(g, look?.uniform);
  try {
    return withCharacter(id, def?.look ?? null, () => {
      const body = { torso: f(withPack(look?.pack ?? 'standard', () => foxTorso(faction))), upperArm: f(foxUpperArm()), foreArm: f(foxForeArm()), thigh: f(foxThigh()), shin: foxShin(), gun: leaderCarbine(), cape: [f(foxCape(0)), f(foxCape(1))] };
      const cloak = !!def?.look.cloak;
      const mount = { capePos: cloak ? CLOAK_POS : CAPE_POS, capeJoint: cloak ? CLOAK_JOINT : CAPE_JOINT, capeRoll: cloak ? 0 : 0.06 };
      if (!def) return { ...body, ...mount, head: headwear(foxHead(), look?.helmet), ears: [foxEar(1), foxEar(-1)], lids: foxLids(), tail: [foxTail(0), foxTail(1), foxTail(2)], earPos: EAR_POS, earRest: [0, 0, 0] as V3, earScale: [1.18, 1.01, 1.15] as V3, eyeY: EYE_Y, eyeHeight: 0.026, tailLen: TAIL_LEN, tailBias: [0, 0, 0] as V3, headY: 0.521, width: 1.035, headScale: 1.31 };
      return {
        ...body, ...mount,
        head: headwear(buildHead(def), look?.helmet), lids: buildLids(def),
        ears: def.ears ? [buildEar(def, 1), buildEar(def, -1)] : [],
        tail: def.tail.segs.map((_s, i) => buildTail(def, i)),
        earPos: def.ears?.pos ?? ([0, 0, 0] as V3), earRest: def.ears?.rest ?? ([0, 0, 0] as V3), earScale: def.ears?.scale ?? ([1, 1, 1] as V3),
        eyeY: def.eye.y, eyeHeight: def.eye.h * 1.3, tailLen: def.tail.len, tailBias: def.tail.bias ?? ([0, 0, 0] as V3), headY: def.headY, width: def.width, headScale: def.headScale,
      };
    });
  } finally { LOD.level = was; }
}
export type CharacterKit = ReturnType<typeof characterKit>;

/** The mid-range swing-limb model for a character (see foxMid). */
export function characterMid(id: CharacterId, faction: FactionId = 'nwc') {
  const def = id === 'fox' ? null : CHARACTERS[id];
  return withCharacter(id, def?.look ?? null, () => foxMid(faction));
}

void quad; void shade; void CULTURE; void KIT; void BODY;
