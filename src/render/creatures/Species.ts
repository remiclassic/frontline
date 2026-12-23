import type { Appearance } from '../../core/Captain';
import { sweepTail, tailLengths, type LongTail } from './Tails';
import { sculptHead, sculptLids, sculptEar, eyePivot } from './Faces';
import * as THREE from 'three/webgpu';
import { cosmetic, type Look } from '../../core/Career';
import type { ArtisanOutfit } from '../../core/ArtisanLook';
import { artisanHelm } from './ArtisanArmor';
import { ashen, ashFur, circlet } from './Dawnwoken';
import { charred, crown, porcelain } from './GraveSovereign';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, plate, tri, transformSince, LOD, type V3 } from './Sculpt';
import { cloth } from './Culture';
import { capeDrop } from './Tailoring';
import { trainLength } from './stitches/Cloak';
import { partStyle } from './stitches/Cache';
import { stitchStyle } from '../../core/Stitches';
import type { FactionId } from '../../sim/Factions';
import type { ClassId } from '../../config';
import {
  FOX, KIT, BODY, once, mat4, both, withPack, withCharacter, type CharacterId, type Look7,
  foxTorso, foxHead, foxUpperArm, foxForeArm, foxThigh, foxShin, foxBoot, leaderCarbine, foxEar, foxLids, foxTail, foxCapes, foxMid,
  EAR_POS, EYE_Y, TAIL_LEN, CAPE_POS, CAPE_JOINT, LEADER_JOINT, CLOAK_POS, CLOAK_JOINT,
} from './Fox';

/** The eight signature characters share the gameplay skeleton. Portraits,
 * tail segments and costume pieces are authored in the rig's local spaces. */

interface EarSpec { pos: V3; w: number; h: number; rest: V3; scale?: V3; inner: number }
type TailSpec = {
  profile: [number,number][];
  flat?: number;
  paint: (c:THREE.Vector3, n:THREE.Vector3)=>number;
} | {
  sweep: LongTail;
  bias: V3;
  low: (a:GeoAcc)=>void;
};

export interface CharacterDef {
  id: CharacterId;
  name: string;
  species: string;
  role: string;
  cls: ClassId;
  look: Look7;
  eye: { y: number; h: number };
  ears: EarSpec | null;
  tail: TailSpec;
  /** neck pivot height in spine space */
  headY: number;
  /** torso width scale */
  width: number;
  /** head scale (the reference gives the stockier species bigger heads); cosmetic, outside the hitbox */
  headScale: number;
}

const buildHead = (def: CharacterDef) => once('head', a => sculptHead(a,def.id,FOX,both));
const buildLids = (def: CharacterDef) => once('lids', a => sculptLids(a,def.id,FOX,both));
const buildEar = (def: CharacterDef, side: 1 | -1) => once('ear' + side, a => sculptEar(a,def.id,FOX,side));

function buildTail(def: CharacterDef, seg: number) {
  const T = def.tail;
  return once('tail' + seg, (a) => {
    if ('sweep' in T) return sweepTail(a,T.sweep,seg,FOX);
    const rows=T.profile.map(([z,r])=>ring('z',[0,0,z],r,r*(T.flat ?? .92),8));
    const [z,r]=T.profile[T.profile.length-1];
    loft(a,rows,T.paint,{capStart:true,capEnd:[0,0,z+r*.6]});
  });
}

// Caps lift the roots more than open bands. Keep the ears in the same
// sockets when the distance model replaces the articulated character.
function earPosition(id:CharacterId,rest:V3,cut?:string):V3{
  const p:V3=[...rest];
  if(!cut||id==='owl'||id==='rabbit')return p;
  if(id==='fox'||id==='squirrel'||id==='stag'){
    const high=cut==='plume'||cut==='cap'||cut==='hood'||cut==='halo';
    p[0]+=.023;
    p[1]+=high?.058:cut==='band'||cut==='crown'?.006:.024;
  }else{
    p[0]=.151;
    p[1]=id==='otter'?.254:.273;
  }
  return p;
}

/** low-detail head for the mid-range model: every other section, six sides, ears as two triangles */
function lowHead(def: CharacterDef) {
  return (a: GeoAcc, cut?:string) => {
    const from = a.pos.length / 3;
    sculptHead(a,def.id,FOX,both,true);
    const E = def.ears;
    if (E) for (const sx of [1, -1]) {
      const [x,y,z]=earPosition(def.id,E.pos,cut);
      const m = mat4(x*sx,y,z, E.rest[0], E.rest[1] * sx, E.rest[2] * sx), sc = E.scale ?? [1, 1, 1];
      const style=FOX.style;
      if(style&&(style.notch!=='none'||style.earring!=='none'||def.id==='rabbit'&&style.earTips!=='classic'||def.id==='squirrel'&&style.tassels!=='classic')){
        const start=a.vertexCount;
        sculptEar(a,def.id,FOX,sx===1?1:-1);
        transformSince(a,start,m.scale(new THREE.Vector3(...sc)));
        continue;
      }
      const p = (x: number, y: number): V3 => { const v = new THREE.Vector3(x * sx * sc[0], y * sc[1], 0).applyMatrix4(m); return [v.x, v.y, v.z]; };
      tri(a, p(-E.w, 0), p(E.w, 0), p(0, E.h * 1.2), FOX.fur);
      tri(a, p(-E.w, 0), p(0, E.h * 1.2), p(E.w, 0), E.inner);
    }
    if (def.headScale !== 1) transformSince(a, from, new THREE.Matrix4().makeScale(def.headScale, def.headScale, def.headScale));
  };
}
function lowTail(def: CharacterDef) {
  const spec=def.tail;
  if ('sweep' in spec) return spec.low;
  return (a:GeoAcc)=>{
    const r=spec.profile[0][1], [z,w]=spec.profile[spec.profile.length-1];
    loft(a,[ring('z',[0,0,0],r,r,5),ring('z',[0,-z*.5,z*.8],w,w,5)],spec.paint,{capStart:true,capEnd:true});
  };
}

// ------------------------------------------------------------------------------------------------ the roster

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  fox: null as unknown as CharacterDef, // Hawthorn is built by Fox.ts (characterKit special-cases him)
  badger: {
    id: 'badger', name: 'Bramble', species: 'badger', role: 'Assault', cls: 'rifleman', headY: 0.495, width: 1.16, headScale: 1.38,
    look: { sig: [0x5a2d78, 0x70409a, 0x3c1d52], fur: { fur: 0x3a3a3c, furD: 0x2a2a2c, furL: 0x4a4a4e, white: 0xe9e6df, whiteD: 0xc9c5bc }, pauldrons: false, cloak: false, capeLen: 0.48 },
    eye: eyePivot('badger'),
    ears: { pos: [0.087, 0.226, 0.044], w: 0.045, h: 0.061, rest: [0, 0, -0.35], inner: 0x2a2a2c },
    tail: { profile: [[0, 0.035], [0.06, 0.045], [0.12, 0.03]], paint: (c, n) => (c.z > 0.08 ? FOX.whiteD : n.y > 0.4 ? FOX.furL : FOX.fur) },
  },
  rabbit: {
    id: 'rabbit', name: 'Clover', species: 'rabbit', role: 'Medic', cls: 'medic', headY: 0.534, width: 0.93, headScale: 1.28,
    look: { sig: [0xe6dcc4, 0xf3ecda, 0xc4b89c], fur: { fur: 0xb48a5e, furD: 0x96704a, furL: 0xc89e70, white: 0xefe2cc, whiteD: 0xd6c6aa }, pauldrons: false, cloak: false, capeLen: 0.53 },
    eye: eyePivot('rabbit'),
    ears: { pos: [0.042, 0.253, 0.03], w: 0.046, h: 0.26, rest: [0.25, -0.07, -0.19], inner: 0xd9a58a },
    tail: { profile: [[0, 0.035], [0.035, 0.06], [0.075, 0.05]], paint: () => FOX.white },
  },
  otter: {
    id: 'otter', name: 'Rivet', species: 'otter', role: 'Engineer', cls: 'engineer', headY: 0.51, width: 1.0, headScale: 1.39,
    look: { sig: [0x3f6fa8, 0x5585c0, 0x2c4f7a], fur: { fur: 0x6e4a30, furD: 0x573a25, furL: 0x84593a, white: 0xc9ad8a, whiteD: 0xb0946e }, pauldrons: false, cloak: false, capeLen: 0.17 },
    eye: eyePivot('otter'),
    ears: { pos: [0.11, 0.202, 0.03], w: 0.037, h: 0.041, rest: [0, 0, -0.6], inner: 0x573a25 },
    tail: {
      sweep: 'otter', bias: [0,0,0],
      low: a => loft(a,[ring('z',[0,0,0],.078,.07,4),ring('z',[0,-.36,.2],.06,.064,4),
        ring('z',[0,-.56,.41],.04,.04,4)],FOX.fur,{capStart:true,capEnd:[0,-.48,.63]}),
    },
  },
  stag: {
    id: 'stag', name: 'Oak', species: 'stag', role: 'Support', cls: 'support', headY: 0.56, width: 1.15, headScale: 1.19,
    look: { sig: [0xd8a020, 0xe8b838, 0xa87a14], fur: { fur: 0x9a6a40, furD: 0x7e5532, furL: 0xb07c4c, white: 0xe2cfa9, whiteD: 0xc8b48c }, pauldrons: false, cloak: false, capeLen: 0.86 },
    eye: eyePivot('stag'),
    ears: { pos: [0.085, 0.225, 0.06], w: 0.042, h: 0.14, rest: [0.05, 0.2, -0.85], inner: 0xe2cfa9 },
    tail: { profile: [[0, 0.028], [0.05, 0.048], [0.1, 0.038]], paint: (_c, n) => (n.y < 0.2 ? FOX.white : FOX.fur) },
  },
  owl: {
    id: 'owl', name: 'Wisp', species: 'owl', role: 'Recon', cls: 'marksman', headY: 0.53, width: 1.02, headScale: 1.28,
    look: { sig: [0x5a6a2c, 0x6e7f38, 0x3f4b1e], fur: { fur: 0x8c7a5c, furD: 0x6e5e44, furL: 0xa08e6c, white: 0xe8dcc0, whiteD: 0xccbf9f }, pauldrons: false, cloak: true },
    eye: eyePivot('owl'),
    ears: null,
    tail: { profile: [[0, 0.05], [0.07, 0.07], [0.13, 0.075]], flat: 0.3, paint: (c) => (c.z > 0.1 ? FOX.furD : FOX.fur) },
  },
  squirrel: {
    id: 'squirrel', name: 'Acorn', species: 'red squirrel', role: 'Scout', cls: 'scout', headY: 0.53, width: 0.92, headScale: 1.32,
    look: {
      sig: [0x2a7f78, 0x379a92, 0x1b5651], fur: { fur: 0xb35c2c, furD: 0x7a3218, furL: 0xe38c4a, white: 0xeadcc4, whiteD: 0xcfbea2 }, pauldrons: false, cloak: false,
      // A short shoulder cape leaves the curl of the tail exposed.
      capeLen: 0.35, kit: { olive: 0x7a5434, oliveD: 0x5e3e24, oliveL: 0x926640 },
    },
    eye: eyePivot('squirrel'),
    ears: { pos: [0.067, 0.238, 0.04], w: 0.038, h: 0.107, rest: [0.08, 0.15, -0.2], scale: [1, 1.15, 1], inner: 0xd9a68a },
    tail: {
      sweep: 'squirrel', bias: [-1.1,-1,-.9],
        low: a => {
          // Keep the curl open in profile. Each ring follows the changing tangent.
          const section = (y:number,z:number,r:number,pitch:number):V3[] => {
            const dy=Math.cos(pitch)*r, dz=-Math.sin(pitch)*r;
            return [[0,y+dy,z+dz],[r,y,z],[0,y-dy,z-dz],[-r,y,z]];
          };
          loft(a,[section(0,0,.096,0),section(.09,.35,.145,.94),section(.53,.4,.18,1.66),
            section(.779,.53,.185,.39),section(.673,.784,.144,-.96)],
            c=>c.y>.6?FOX.furL:FOX.fur,{capStart:true,capEnd:[0,.5,.69]});
        },
    },
  },
  beaver: {
    id: 'beaver', name: 'Timber', species: 'beaver', role: 'Vehicle Crew', cls: 'crewman', headY: 0.49, width: 1.17, headScale: 1.42,
    look: {
      sig: [0xb4552a, 0xcc6c3a, 0x84391c], fur: { fur: 0x6a4128, furD: 0x52301c, furL: 0x80523a, white: 0xa88464, whiteD: 0x8e6c50 }, pauldrons: false, cloak: false,
      // a short work cape that stays clear of a vehicle seat; canvas mechanic's vest, heavy tan gloves, reinforced trousers
      capeLen: 0.18, kit: { olive: 0x5e5a3c, oliveD: 0x46432c, oliveL: 0x736e4a, glove: 0x9a6a3e, trousers: 0x4a3e2e, trousersD: 0x372d21, trousersL: 0x5a4c38, kilt: 0x5a3a24, kiltD: 0x44291a, kiltL: 0x6e4a2e },
    },
    eye: eyePivot('beaver'),
    ears: { pos: [0.105, 0.214, 0.037], w: 0.043, h: 0.049, rest: [0, 0, -0.5], inner: 0x52301c },
    tail: {
      sweep: 'beaver', bias: [.3,-.75,0],
      low: (a) => {
        loft(a, [ring('z', [0, 0, 0], 0.05, 0.03, 5), ring('z', [0, -0.45, 0.2], 0.075, 0.02, 5)], FOX.fur, { capStart: true });
        const shape=FOX.style?.paddle;
        const [w,t]=shape==='broad'?[.17,.13]:shape==='diamond'?[.18,.026]:shape==='tapered'?[.095,.035]:[.12,.07];
        plate(a, [[-0.08, -0.47, 0.22], [0.08, -0.47, 0.22], [w, -0.5, 0.42], [t, -0.52, 0.58], [-t, -0.52, 0.58], [-w, -0.5, 0.42]], [0, 1, 0], 0.03, 0x3a2c22);
      },
    },
  },
};
for (const id of Object.keys(CHARACTERS) as CharacterId[]) { const d = CHARACTERS[id]; if (d) { d.look.lowHead = lowHead(d); d.look.lowTail = lowTail(d); } }

export { CLASS_CHARACTER } from '../../sim/CreatureMovement';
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
  if(style==='dawnwoken'||style==='graveking')return once('head:'+style,a=>{
    const y=BODY.id==='owl'?.301:BODY.id==='otter'?.258:BODY.id==='badger'?.261:.277;
    sculptHead(a,BODY.id,style==='graveking'?porcelain:ashFur,both,false,style);
    if(style==='graveking')crown(a,y,BODY.id==='stag');
    else circlet(a,y);
  });
  return once('hat:' + partStyle(style), (a) => {
    a.pos = Array.from(head.attributes.position.array);
    a.nor = Array.from(head.attributes.normal.array);
    a.col = Array.from(head.attributes.color.array);
    const y = BODY.id === 'owl' ? 0.313 : BODY.id === 'otter' ? 0.248 : 0.26;
    if (artisanHelm(a,y,style,BODY.id)) return;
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
export function characterKit(id: CharacterId, level: 0 | 1, faction: FactionId = 'nwc', uniform = false, look?: ArtisanOutfit | null, appearance?:Appearance) {
  const def = id === 'fox' ? null : CHARACTERS[id];
  const was = LOD.level;
  LOD.level = level;
  // Stitch fabrics are coloured during construction. Remapping the entire
  // mesh again can tint the badge or a different piece with the same colour.
  const sewn=stitchStyle(look?.uniform);
  const f = (g: THREE.BufferGeometry) => uniform ? cloth(g, faction) : sewn ? g : dyeUniform(g, look?.uniform);
  try {
    return withCharacter(id, def?.look ?? null, () => {
      const lengths = def && 'sweep' in def.tail ? tailLengths(def.tail.sweep) : [];
      const coat=look?.helmet==='graveking'?charred:look?.helmet==='dawnwoken'?ashen:(g:THREE.BufferGeometry)=>g;
      const body = {
        torso:f(withPack(look?.pack??'standard',()=>foxTorso(faction,look))),
        upperArm:coat(f(foxUpperArm(look?.uniform))),foreArm:f(foxForeArm(look?.gloves)),thigh:f(foxThigh(look?.leggings)),
        shin:foxShin(look?.boots),boot:foxBoot(look?.boots),gun:leaderCarbine(),
        cape:stitchStyle(look?.cape)?foxCapes(look?.cape):foxCapes(look?.cape).map(f),
        capeDrop:capeDrop(id,trainLength(def?.look.capeLen??1,look?.cape)),
      };
      const cloak = !!def?.look.cloak;
      const earPos=earPosition(id,def?def.ears?.pos??[0,0,0]:EAR_POS,stitchStyle(look?.helmet)?.style[0]);
      // Heavier loads leave the broad drape over the outside shoulder.
      const sideMount: V3 = [id === 'stag' || id === 'beaver' || id === 'badger' ? .233 : .176, .529, .098];
      const mount = cloak ? { capePos: CLOAK_POS, capeJoint: CLOAK_JOINT, capeRoll: 0 }
        : id === 'fox' ? { capePos: CAPE_POS, capeJoint: LEADER_JOINT, capeRoll: -.06 }
        : { capePos: sideMount, capeJoint: CAPE_JOINT, capeRoll: .06 };
      if (!def) return { ...body, ...mount, head: headwear(foxHead(), look?.helmet), ears: [foxEar(1), foxEar(-1)].map(coat), lids: coat(foxLids()), tail: [foxTail(0), foxTail(1), foxTail(2)].map(coat), earPos, earRest: [0, 0, 0] as V3, earScale: [1.18, 1.01, 1.15] as V3, eyeY: EYE_Y, eyeHeight: eyePivot('fox').h * 1.3, tailLen: TAIL_LEN, tailBias: [0, 0, 0] as V3, headY: 0.521, width: 1.035, headScale: 1.31 };
      return {
        ...body, ...mount,
        head: headwear(buildHead(def), look?.helmet), lids: coat(buildLids(def)),
        ears: def.ears ? [coat(buildEar(def, 1)), coat(buildEar(def, -1))] : [],
        tail: Array.from({length:lengths.length+1},(_,i)=>coat(buildTail(def,i))),
        earPos, earRest: def.ears?.rest ?? ([0, 0, 0] as V3), earScale: def.ears?.scale ?? ([1, 1, 1] as V3),
        eyeY: def.eye.y, eyeHeight: def.eye.h * 1.3, tailLen: lengths, tailBias: 'sweep' in def.tail ? def.tail.bias : ([0, 0, 0] as V3), headY: def.headY, width: def.width, headScale: def.headScale,
      };
    },appearance);
  } finally { LOD.level = was; }
}
export type CharacterKit = ReturnType<typeof characterKit>;

/** The mid-range swing-limb model for a character (see foxMid). */
export function characterMid(id: CharacterId, faction: FactionId = 'nwc', look?:ArtisanOutfit|null,appearance?:Appearance) {
  const def = id === 'fox' ? null : CHARACTERS[id];
  return withCharacter(id, def?.look ?? null, () => foxMid(faction,def?.headY,look,def?.headScale),appearance);
}
