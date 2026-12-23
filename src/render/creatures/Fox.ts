import { accents, appearanceOf, coats, faceWidth, silks, traits, type Style, type Appearance } from '../../core/Captain';
import { sweepTail, tailLengths } from './Tails';
import { finish } from './Finish';
import { FIGURE } from './Figure';
import { CUT, sleeve, gauntlet, breeches, greave, boot } from './Limbs';
import { sculptHead, sculptLids, sculptEar, eyePivot } from './Faces';
import * as THREE from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, fin, plate, tri, quad, transformSince, shade, LOD, fine, type V3, type Paint } from './Sculpt';
import { tailor, drape, trainRows } from './Tailoring';
import { trainLength } from './stitches/Cloak';
import { distantCloak, distantHelm, distantPad } from './stitches/Distance';
import { partStyle, PatternCache } from './stitches/Cache';
import { stitchStyle } from '../../core/Stitches';
import { cloth, CULTURE } from './Culture';
import type { FactionId } from '../../sim/Factions';
import type { CharacterId } from '../../sim/CreatureMovement';
import { cosmetic, type Look } from '../../core/Career';
import { artisanCosmetic } from '../../core/ArtisanLook';

/**
 * Hawthorn, the red fox Squad Leader: the Phase 7 benchmark character (docs/ART_DIRECTION.md §2–7, §17).
 *
 * Every part is built in the same space as the 0.6 soldier rig parts it replaces, so the existing IK skeleton poses
 * it unchanged: head from the neck pivot (face towards -Z), torso in spine space, arms hanging down -Y from the
 * shoulder, legs down -Y from the hip, weapon with the grip at the origin and the barrel along -Z.
 */

// fur (§7)
export const FOX = { ...({} as {style?:Style}), fur: 0xc8642a, furD: 0xa24e1f, furL: 0xdc7a3a, white: 0xf1e6d2, whiteD: 0xd9cbb2, dark: 0x2a1d16, nose: 0x1a1210, iris: 0xe8a33a, inner: 0x6b3a22 };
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
// Each pattern uses a shared material palette. The character builders
// read their colours from KIT and FOX at build time, and `withCharacter` swaps the signature colour into the crimson
// family, the species' fur into the fur family (and, for characters without steel pauldrons, the signature colour into
// the plate family) while one character's parts are built. Cache keys carry the character id.

export type { CharacterId };
export interface Look7 {
  /** signature colour: mid, light, dark */
  sig: [number, number, number];
  fur: { fur: number; furD: number; furL: number; white: number; whiteD: number };
  pauldrons: boolean;
  /** a full two-shoulder cloak instead of the one-shoulder cape */
  cloak: boolean;
  /** low-detail head and tail for the mid-range model, built around the neck pivot / tail root */
  lowHead?: (a: GeoAcc, cut?:string) => void;
  lowTail?: (a: GeoAcc) => void;
  /** length of the lower cape panel as a share of Hawthorn's ankle-length one (a short cape is a shoulder cape) */
  capeLen?: number;
  /** other kit colours: e.g. a leather vest instead of the olive one, heavy work gloves */
  kit?: Partial<typeof KIT>;
}
export const BODY: { id: CharacterId; look: Look7 | null } = { id: 'fox', look: null };
const FOX0 = { ...FOX }, KIT0 = { ...KIT };
let palette:Appearance|undefined;
export function withCharacter<T>(id: CharacterId, look: Look7 | null, build: () => T, appearance?:Appearance): T {
  const previous=palette;
  palette=appearance;
  const prevId = BODY.id, prevLook = BODY.look;
  BODY.id = id; BODY.look = look;
  Object.assign(KIT, KIT0); Object.assign(FOX, FOX0);
  if (look) {
    Object.assign(KIT, { crimson: look.sig[0], crimsonL: look.sig[1], crimsonD: look.sig[2] });
    if (!look.pauldrons) Object.assign(KIT, { plate: look.sig[0], plateL: look.sig[1], plateD: look.sig[2] });
    Object.assign(FOX, look.fur);
    if (look.kit) Object.assign(KIT, look.kit);
  }
  applyPalette(appearance);
  try { return build(); } finally {
    palette=previous;
    BODY.id = prevId; BODY.look = prevLook;
    Object.assign(KIT, KIT0); Object.assign(FOX, FOX0);
    if (prevLook) withCharacterColours(prevLook);
    applyPalette(previous);
  }
}
function applyPalette(p?:Appearance) {
  FOX.style=undefined;
  if(!p)return;
  const style=FOX.style=appearanceOf(p);
  Object.assign(FOX,coats[p.coat]);
  const white=accents[style.secondary];
  if(white)Object.assign(FOX,{white,whiteD:shade(white,.84)});
  const [main,dark,light]=silks[p.silk];
  Object.assign(KIT,{crimson:main,crimsonD:dark,crimsonL:light});
}
function withCharacterColours(look: Look7) {
  Object.assign(KIT, { crimson: look.sig[0], crimsonL: look.sig[1], crimsonD: look.sig[2] });
  if (!look.pauldrons) Object.assign(KIT, { plate: look.sig[0], plateL: look.sig[1], plateD: look.sig[2] });
  Object.assign(FOX, look.fur);
  if (look.kit) Object.assign(KIT, look.kit);
}

const geo = new PatternCache();
let packStyle = 'standard';
export function withPack<T>(style: string, build: () => T): T {
  const previous = packStyle;
  packStyle = style;
  try { return build(); } finally { packStyle = previous; }
}
export const once = (key: string, make: (a: GeoAcc) => void) => {
  if (key.startsWith('fox:torso:')) key += ':' + packStyle;
  key += ':' + BODY.id + ':' + LOD.level;
  // Cache by visual choice only. No per-player geometry or recoloured companions.
  if(palette){
    const p=FOX.style!;
    const {face,antlers}=traits(p);
    const ears=p.species==='rabbit'?p.earTips:p.species==='squirrel'?p.tassels:'';
    const jewellery=p.earring==='none'?'':p.earring+p.earringSide;
    const cuts=p.notch==='none'?'':p.notch+p.notchSide;
    const paddle=p.species==='beaver'?p.paddle:'';
    const detail=p.species==='fox'?p.ruff:p.species==='badger'?p.blaze:p.species==='owl'?p.plumes:
      p.species==='otter'?p.whiskers:p.species==='beaver'?p.teeth:
      p.species==='stag'&&antlers!=='none'?p.antlerTone:'';
    if(/^(head|hat|fox:(head|mid:torso))/.test(key))key+=':captain:'+[
      p.coat,p.secondary,p.pattern,p.pigment,p.strength,p.marking,p.scar,p.scar==='none'?'':p.scarSide,p.left,p.right,p.cheeks,face,p.species==='stag'?antlers:'',
      detail,p.hood,p.hood==='hood'?p.silk:'',key.startsWith('fox:mid:')?ears+paddle+cuts+jewellery:'',p.eyewear,p.tuft,p.ornament,p.species==='owl'||p.hood==='hood'?jewellery:'',p.species==='stag'?p.ears:'',
      key.startsWith('fox:mid:')||key.startsWith('hat')?p.silk:''
    ].join('.');
    else if(/^(ear|fox:ear)/.test(key))key+=':captain:'+[p.coat,p.secondary,jewellery,p.ears,cuts,ears,p.hood].join('.');
    else if(/^(tail|lids|fox:(tail|lids))/.test(key))key+=':captain:'+[p.coat,p.secondary,p.tip,key.startsWith('tail1:')?paddle:''].join('.');
    else if(key.startsWith('fox:torso'))key+=':captain:'+[p.coat,p.secondary,p.silk,p.keepsake].join('.');
    else if(/^fox:(mid:|cape|uarm|farm|thigh|shin)/.test(key))key+=':'+palette.silk;
  }
  let g = geo.get(key);
  if (!g) {
    const a = new GeoAcc();
    make(a);
    const style=FOX.style;
    if(style&&style.tip!=='natural'&&/^(fox:)?tail\d/.test(key)){
      const part=Number(key.match(/tail(\d)/)![1]);
      const last=style.species==='beaver'?1:['fox','squirrel','otter'].includes(style.species)?2:0;
      const ink=new THREE.Color(style.tip==='snow'?0xfff0d8:0x392936);
      for(let i=0;i<a.pos.length;i+=9){
        const z=(a.pos[i+2]+a.pos[i+5]+a.pos[i+8])/3;
        if(style.tip==='rings'?(last?part===1:z<.04):part!==last||(!last&&z<.05))continue;
        for(let k=i;k<i+9;k+=3)ink.toArray(a.col,k);
      }
    }
    const surface=finish(a,key);
    // Painted light falloff on undyed parts only. Preserve exact swatches for uniform remapping.
    const head = key.startsWith('head:') || key.startsWith('fox:head:');
    if (head || key.startsWith('fox:shin:') || key.startsWith('ear') || key.startsWith('fox:ear')) {
      for (let i=0; i<a.pos.length; i+=3) {
        const y=a.pos[i+1], z=a.pos[i+2];
        const gain = head ? 0.63 + Math.min(0.54, Math.max(0, y*2-z*0.7))
          : key.startsWith('fox:shin:') ? 0.72 + 0.28*Math.abs(Math.sin((y+0.07)*10))
          : 0.69 + Math.min(0.47, y*6);
        a.col[i]*=gain; a.col[i+1]*=gain; a.col[i+2]*=gain;
      }
    }
    g = a.build().setAttribute('finish',surface);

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

export const EYE_Y = eyePivot('fox').y;
export const foxHead = () => once('fox:head', a => sculptHead(a,'fox',FOX,both));
export const foxLids = () => once('fox:lids', a => sculptLids(a,'fox',FOX,both));
export const foxEar = (side: 1 | -1) => once('fox:ear' + side, a => sculptEar(a,'fox',FOX,side));
export const EAR_POS: V3 = [0.067, 0.232, 0.03];

export const foxTail = (part: 0 | 1 | 2) => once('fox:tail'+part, a => sweepTail(a,'fox',part,FOX));
export const TAIL_LEN = tailLengths('fox');

// Torso and cape share the existing rig pivots and cached material.
export function foxTorso(faction: FactionId = 'nwc', look?:Look|null) {
  const style=look?[look.scarf,look.shoulders,look.badge,look.uniform].map(s=>partStyle(s??'standard')):[];
  const suffix=style.some(s=>s!=='standard')?':'+style.join('.'):'';
  let seams:ReturnType<typeof tailor>|undefined;
  const g=once('fox:torso:' + faction+suffix, a => {
    seams=tailor(a, BODY.id, KIT, FOX, CULTURE[faction], packStyle,look,palette?.silk);
  });
  if(seams&&fine())g.userData.seams=seams;
  return g;
}

const variation=(s?:string)=>s&&s!=='standard'?':'+partStyle(s):'';
export function foxCapes(style='standard') {
  const panels=Array.from({length:trainRows(BODY.id)+1},(_,i)=>i);
  return panels.map(panel=>once('fox:cape' + panel+(!panel&&style!=='standard'?':'+style:variation(style)), a => {
    drape(a, BODY.id, KIT, panel, trainLength(BODY.look?.capeLen ?? 1,style),style==='standard'&&palette?silks[palette.silk]:cosmetic('cape',style).colors,style);
    if (BODY.id === 'fox') transformSince(a, 0, mirrorX);
  }));
}
/** Anchors in spine space. The commander wears his cape opposite the sweep of his tail. */
export const CAPE_POS: V3 = [-0.155, 0.53, 0.112];
export const LEADER_JOINT: V3 = [-0.03, -0.4, 0];
export const CAPE_JOINT: V3 = [0.03, -0.4, 0];
export const CLOAK_POS: V3 = [0, 0.53, 0.118];
export const CLOAK_JOINT: V3 = [0, -0.4, 0];

// ------------------------------------------------------------------------------------------------ limbs

export function foxUpperArm(style?:string){
  const dye=stitchStyle(style)?.colors;
  return once('fox:uarm'+(dye?variation(style):''),a=>sleeve(a,BODY.id,KIT,dye));
}
export function foxForeArm(style='standard'){
  let wristStart:number|undefined;
  const geometry=once('fox:farm'+variation(style),a=>{
    wristStart=gauntlet(a,BODY.id,KIT,cosmetic('gloves',style).colors,style);
  });
  if(style==='standard'&&wristStart!==undefined&&wristStart>0)geometry.userData.wristStart=wristStart;
  return geometry;
}
export const foxThigh = (style='standard') => once('fox:thigh'+variation(style),
  a => breeches(a,BODY.id,KIT,artisanCosmetic('leggings',style)?.colors,style));
export const foxShin = (style='standard') => once('fox:shin'+variation(style), a => greave(a,BODY.id,KIT,cosmetic('boots',style).colors,style));
export const foxBoot = (style='standard') => once('fox:shin:boot'+variation(style), a => boot(a,BODY.id,cosmetic('boots',style).colors,style));
// ------------------------------------------------------------------------------------------------ weapon

/** Leader's carbine (§9): wooden stock, painted receiver with a brass plate, square framed sight, cooling shroud. */
/**
 * Hawthorn's rifle, as on the master reference: a long wooden full stock running almost to the muzzle, a dark steel
 * receiver with a bolt handle, a telescopic sight on two mounts, brass barrel bands and a leather sling. Grip at the
 * origin, barrel along -Z; the fore-end (left paw) and the muzzle sit where the 0.6 carbine's did, so posing,
 * muzzle flashes and IK targets are unchanged.
 */
export function woodlandInsert(){
  return once('kit:rifle:leader:insert',a=>a.box(0,-.03,0,.03,.06,.07,KIT.steelD,-.12,0,0));
}

/** A shallow fox seal on both cheeks. The raised setting, leather and mask
 * remain one shared batch in both poses. Omit the small eyes at distance. */
function sentinelSeal(a:GeoAcc){
  const rim=0xf0bc5d, oxblood=0x712532, bright=0xffe1aa;
  for(const s of [-1,1]){
    const at=(x:number,y:number,z:number):V3=>[s*x,.039+y,-.136+z];
    const bezel=(x:number,r:number)=>ring('x',at(x,0,0),r,r,8,{rot:Math.PI/8});
    loft(a,[bezel(.018,.039),bezel(.026,.036),bezel(.027,.031)],
      (_p,n)=>Math.abs(n.x)>.7?rim:0xae7138,{capEnd:at(.028,0,0)});
    for(const k of [-1,1]){
      const p=(u:number,v:number,x=.03)=>at(x,v,u*k);
      const face=(u:V3,v:V3,w:V3,c:number)=>s*k>0?tri(a,w,v,u,c):tri(a,u,v,w,c);
      // Split the enamel field along the centre under the mask.
      face(p(0,-.029,.0285),p(.028,-.01,.0285),p(.028,.01,.0285),oxblood);
      face(p(0,-.029,.0285),p(.028,.01,.0285),p(0,.029,.0285),oxblood);
      face(p(0,-.015),p(.021,.001),p(.017,.022),rim);
      face(p(0,-.015),p(.017,.022),p(0,.011),0xcb7f38);
      face(p(0,-.02,.031),p(.019,-.002,.031),p(.004,-.004,.031),bright);
      if(fine())face(p(.003,-.004,.032),p(.008,-.005,.032),p(.014,.003,.032),0x242331);
    }
  }
}

export function leaderCarbine(separate=false) {
  return once(separate?'kit:rifle:leader:open':'kit:rifle:leader', (a) => {
    const wood: Paint = (_c,n)=>n.y>.45?0xb46d43:n.y<-.45?0x512b26:0x8e4931;
    // Walnut arch, a bright gilt welt and a folded heel of red leather.
    const heel=(z:number,y:number,r:number,w:number)=>ring('z',[0,y,z],w,r,6);
    loft(a,[heel(.03,.005,.03,.021),heel(.125,.01,.035,.023),heel(.188,.009,.044,.024),
      heel(.28,-.019,.065,.026),heel(.293,-.021,.068,.027),heel(.33,-.028,.07,.026)],
      (c,n)=>c.z>.325?KIT.steelD:c.z>.293?0x712532:c.z>.28?0xf0bc5d:wood(c,n),{capStart:true,capEnd:true});
    sentinelSeal(a);
    // pistol grip in the same wood, a little darker
    a.box(0, -0.06, 0.03, 0.034, 0.1, 0.05, shade(KIT.wood, 0.86), 0.32, 0, 0);
    // stock body under the receiver and the long fore-end, tapering towards the muzzle
    loft(a, [ring('z', [0, 0.02, 0.02], 0.026, 0.034, 6), ring('z', [0, 0.02, -0.2], 0.027, 0.034, 6), ring('z', [0, 0.035, -0.45], 0.024, 0.028, 6), ring('z', [0, 0.045, -0.6], 0.019, 0.02, 6)], wood, { capEnd: true });
    // receiver, bolt and a short box magazine
    a.box(0, 0.062, -0.1, 0.04, 0.045, 0.24, KIT.steel);
    if (fine()) a.box(0, 0.086, -0.1, 0.03, 0.008, 0.2, KIT.steelD);
    a.box(0.034, 0.07, -0.02, 0.04, 0.012, 0.012, KIT.steelD, 0, 0, -0.35);
    if (fine()) a.box(0.058, 0.058, -0.02, 0.018, 0.018, 0.018, KIT.steel);
    if(!separate)a.box(0, -0.035, -0.13, 0.03, 0.06, 0.07, KIT.steelD, -0.12, 0, 0);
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
    const capeStart = a.pos.length / 3;
    plate(a, [[0.0, 1.48, 0.2], [0.3, 1.46, 0.2], [0.46, 0.5, 0.3], [0.2, 0.56, 0.32], [-0.02, 0.8, 0.3]], [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
    transformSince(a, capeStart, mirrorX);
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
      torso: f(foxTorso(faction)), head: foxHead(), upperArm: f(foxUpperArm()), foreArm: f(foxForeArm()), thigh: foxThigh(), shin: foxShin(), boot: foxBoot(), gun: leaderCarbine(),
      ears: [foxEar(1), foxEar(-1)], lids: foxLids(), tail: [foxTail(0), foxTail(1), foxTail(2)], cape: foxCapes().map(f),
    };
  } finally { LOD.level = was; }
}

/**
 * Four rigid parts beyond the IK range. The low-detail neck, sleeve and
 * boot still meet at the same joints when the animation switches models.
 */
export function foxMid(faction: FactionId = 'nwc', headY = .521, look?:Look|null, headScale=1.32) {
  const id=BODY.id, shape=FIGURE[id], cut=CUT[id];
  const {shoulder,thigh,shin}=shape, chest=.47*shape.torso;
  const neck=shape.torso*headY;
  const helm=stitchStyle(look?.helmet),pads=stitchStyle(look?.shoulders);
  const uniform=stitchStyle(look?.uniform),cloak=stitchStyle(look?.cape);
  // Each batch depends only on its visible pieces. Collector progress
  // changes the near embroidery without adding another distant variant.
  const suit=uniform&&partStyle(look?.uniform),plateDye=uniform?.colors;
  const bodyStyle=helm||plateDye||cloak?':'+[helm&&partStyle(look?.helmet),suit,cloak&&partStyle(look?.cape)].join('.'):'';
  const torso = once('fox:mid:torso'+bodyStyle, (a) => {
    const waist=shape.hip*1.76;
    const trim=cloak?.colors[0]??plateDye?.[1]??(id==='rabbit'?0x963537:id==='stag'?KIT.crimsonL:KIT.crimsonD);
    const jacket=plateDye?.[0]??(id==='owl'?FOX.whiteD:id==='stag'?KIT.leather:KIT.crimson);
    loft(a, [ring('y',[0,-.008,0],waist*1.22,.146,6),
      ...(helm?[]:[ring('y',[0,.103,0],waist,.133,6)]),
      ring('y',[0,chest,-.012],shoulder*1.22,shoulder*.716,6),
      ring('y',[0,neck+.142,0],.092,.093,6)],
      c=>c.y<.1?(plateDye?.[1]??KIT.leatherD):c.y>chest?trim:jacket,
      {capStart:true});
    if(plateDye){
      const left:V3=[-.042,.035,-.15],right:V3=[.064,chest,-shoulder*.73];
      tri(a,left,[-.064,chest,-shoulder*.73],right,plateDye[2]);
      tri(a,left,right,[.042,.035,-.15],plateDye[3]);
    }
    else quad(a,[-.05,.013,-.144],[-.05,.09,-.134],[.05,.09,-.134],[.05,.013,-.144],KIT.gold);
    const h0 = a.pos.length / 3;
    if (BODY.look?.lowHead) BODY.look.lowHead(a,helm?.style[0]); else foxLowHead(a,!!helm);
    transformSince(a, h0, mat4(0,neck,0,0,0,0,id==='fox'?1.32:1));
    if(helm)distantHelm(a,helm,id,neck,headScale);
    if(FOX.style){
      const width=faceWidth(FOX.style);
      for(let i=h0*3;i<a.pos.length;i+=3)a.pos[i]*=width;
    }
    const t0 = a.pos.length / 3;
    if (BODY.look?.lowTail) BODY.look.lowTail(a);
    else loft(a, [ring('z',[0,0,0],.085,.091,5),ring('z',[0,-.184,.32],.13,.177,5),
      ring('z',[0,-.355,.58],.096,.148,5)], c=>c.z>.57?FOX.white:FOX.fur, {capEnd:[0,-.546,.814]});
    transformSince(a, t0, mat4(0, -.01, .115, 0, id==='fox'?.83:id==='squirrel'?-.96:id==='beaver'||id==='otter'?-1.26:0));
    // a short cape ends higher: everything below the shoulder line is pulled up in proportion
    const capeStart = a.pos.length / 3;
    const ck = 0.35 + 0.65 * trainLength(BODY.look?.capeLen ?? 1,look?.cape), cy = (p: V3[]): V3[] => p.map(([x, y, z]) => [x, chest + .057 - (.62-y)*ck, z-.068]);
    if(helm||cloak)distantCloak(a,cloak,!!BODY.look?.cloak,chest+.057,ck,KIT.crimson,KIT.crimsonD);
    else if (BODY.look?.cloak) plate(a, cy([[-0.26, 0.62, 0.2], [0.26, 0.62, 0.2], [0.36, -0.36, 0.3], [0, -0.42, 0.34], [-0.36, -0.36, 0.3]]), [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
    else plate(a, cy([[0.0, 0.62, 0.2], [0.3, 0.6, 0.2], [0.46, -0.36, 0.3], [0.2, -0.3, 0.32], [-0.02, -0.06, 0.3]]), [0, 0, 1], 0.02, KIT.crimson, KIT.crimsonD);
    if (id === 'fox') transformSince(a, capeStart, mirrorX);
  });
  const leg = once('fox:mid:leg'+variation(suit), (a) => {
    const [calf,heel,toe,reach]=cut.boot;
    const total=thigh+shin;
    const legRing=(d:number,r:number,z:number)=>ring('y',[0,-d,z],r*1.35,r*1.51,4,{rot:Math.PI/4});
    const sole:V3[]=[[toe,-total,-reach],[heel,-total,heel],[-heel,-total,heel],[-toe,-total,-reach]];
    loft(a,[legRing(-.033,cut.thigh[0],0),legRing(thigh,calf,-.038),legRing(total-.105,heel,0),sole],
      c=>plateDye?plateDye[c.y > -thigh?1:c.y > .105-total?0:2]:
        c.y > -thigh?cut.breeches:c.y > .105-total?cut.leather:id==='owl'?KIT.gold:KIT.bootL);
    quad(a,sole[0],sole[1],sole[2],sole[3],KIT.bootD);
  });
  const arms = once('fox:mid:arms'+(pads||suit?':'+[pads&&partStyle(look?.shoulders),suit].join('.'):''), (a) => {
    const {span,reach,rise}=distantPad(pads?.style[1]);
    for(const side of [1,-1]){
      const elbow=side>0?-.083:-.16;
      const cap=ring('y',[side*shoulder,.018,0],cut.sleeve[0]*span,cut.sleeve[0]*1.21,4);
      const crown:V3=[side*(shoulder+reach),rise,0];
      for(let i=0;i<4;i++)tri(a,cap[(i+1)%4],cap[i],crown,pads?.colors[i===0||i===3?3:2]??(id==='badger'?KIT.gold:KIT.crimsonL));
      loft(a,[cap,
        ring('y',[side*(shoulder+.016),-shape.arm*.79,elbow],cut.glove[0],cut.glove[0],4),
        ring('z',[side>0?.135:-.018,-.144,side>0?-.375:-.55],cut.glove[2],cut.glove[2],4)],
        c=>c.z<-.18?(plateDye?.[1]??cut.palm):(pads?.colors[0]??plateDye?.[0]??KIT.crimson),{capEnd:true});
    }
    a.box(0.1, -0.1, -0.45, 0.06, 0.1, 0.6, KIT.steel).box(0.1, -0.1, -0.08, 0.05, 0.1, 0.22, KIT.wood).box(0.1, -0.07, -0.88, 0.03, 0.03, 0.3, KIT.steelD);
  });
  void faction;
  return { torso, leg, arms };
}

/** The fox's head for the mid-range model, around the neck pivot. */
function foxLowHead(a: GeoAcc, raised=false) {
  sculptHead(a,'fox',FOX,both,true);
  for (const sx of [1, -1]) {
    const ear:V3=raised?[sx*.119,.442,.05]:[sx*.08,.4,.05];
    tri(a, [sx * 0.03, 0.24, 0.03], [sx * 0.12, 0.22, 0.04], ear, FOX.fur);
    tri(a, [sx * 0.03, 0.24, 0.03], ear, [sx * 0.12, 0.22, 0.04], FOX.dark);
  }
}
export type FoxKit = ReturnType<typeof foxKit>;
