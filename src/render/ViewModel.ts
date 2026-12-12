import { cosmetic, type Look } from '../core/Career';
import { recolor } from '../world/Geo';
import * as THREE from 'three/webgpu';
import { damp, lerp } from '../core/math';
import { TEAMS } from '../config';
import { GeoAcc, UNIT, sharedMat, release } from '../world/Geo';
import type { Match } from '../sim/Match';
import type { PlayerController } from '../player/PlayerController';
import { WOODLAND } from './creatures/Culture';
import { dyeUniform } from './creatures/Species';
import { characterViewArm } from './creatures/FirstPerson';
import { Cabin } from './Cabin';
import type { CharacterId } from './creatures/Fox';

const VM_SCALE = 0.62;
const DARK = 0x2c2f31, STEEL = 0x1a1b1c, POLY = 0x4c5340, WOODC = 0x5a4632, GLOVE = 0x23211e;

interface Model {
  mesh: THREE.Mesh; muzzle: THREE.Vector3; sightY: number; twoHand: boolean; dot: boolean;
  /** detachable magazine (guns only) and where it sits */
  mag: THREE.Mesh | null; magPos: THREE.Vector3;
  /** where the hands hold it, in weapon space */
  grip: THREE.Vector3; support: THREE.Vector3;
}

function sight(a: GeoAcc, z: number) {
  a.box(-0.022, 0.078, z, 0.004, 0.044, 0.03, STEEL).box(0.022, 0.078, z, 0.004, 0.044, 0.03, STEEL).box(0, 0.1, z, 0.048, 0.004, 0.03, STEEL).box(0, 0.056, z, 0.048, 0.006, 0.05, STEEL);
}
/** Shared furniture: top rail, ejection port, charging handle, trigger guard, front post. */
function furniture(a: GeoAcc, len: number, front: number) {
  a.box(0, 0.047, -0.1, 0.03, 0.012, len, STEEL);
  for (let z = -0.02; z > -0.02 - len * 0.8; z -= 0.045) a.box(0, 0.055, z - 0.1 + len * 0.4, 0.032, 0.006, 0.014, 0x3a3d40);
  a.box(0.026, 0.012, -0.07, 0.004, 0.03, 0.08, 0x121314).box(-0.03, 0.03, 0.02, 0.016, 0.014, 0.04, STEEL);
  a.box(0, -0.052, -0.035, 0.012, 0.008, 0.09, STEEL).box(0, -0.035, -0.078, 0.012, 0.04, 0.008, STEEL).box(0, -0.03, -0.03, 0.008, 0.03, 0.012, 0x8d9296);
  a.box(0, 0.05, front, 0.01, 0.05, 0.012, STEEL).box(0, 0.03, front, 0.03, 0.012, 0.02, STEEL);
}

/** Small cosmetic accessory fixed to the weapon. */
function charmGeo(id: string, small: boolean): THREE.BufferGeometry | null {
  const a = new GeoAcc(), z = small ? 0.02 : 0.02, y = small ? -0.05 : -0.085;
  if (id === 'tape') a.box(0, y, z, 0.04, 0.05, 0.05, 0xb9a77c, 0.3, 0, 0);
  else if (id === 'tag') a.box(-0.027, 0.0, small ? -0.04 : 0.16, 0.004, 0.03, 0.07, 0xd9b23a).box(-0.03, 0.0, small ? -0.04 : 0.16, 0.002, 0.008, 0.05, 0x26282a);
  else if (id === 'ribbon') a.box(-0.028, -0.01, small ? -0.02 : 0.2, 0.004, 0.05, 0.02, 0xb9412f).box(-0.028, -0.01, small ? 0.0 : 0.22, 0.004, 0.05, 0.02, 0xe6e4da).box(-0.028, -0.01, small ? 0.02 : 0.24, 0.004, 0.05, 0.02, 0x3f7fc4);
  else if (id === 'band') a.box(0, small ? 0.0 : -0.02, small ? -0.02 : 0.2, small ? 0.04 : 0.046, small ? 0.06 : 0.096, 0.035, 0xe6e4da).box(-0.025, small ? 0.0 : -0.02, small ? -0.02 : 0.2, 0.004, 0.03, 0.01, 0x3f9a55).box(-0.025, small ? 0.0 : -0.02, small ? -0.02 : 0.2, 0.004, 0.01, 0.03, 0x3f9a55);
  else return null;
  return a.build();
}

export function buildModels(): Record<string, Model> {
  const mk = (a: GeoAcc, mz: number, my: number, sightY: number, twoHand: boolean, dot: boolean, mag: GeoAcc | null = null, magPos: [number, number, number] = [0, 0, 0], support: [number, number, number] = [0, -0.035, -0.36], grip: [number, number, number] = [0, -0.085, 0.03]): Model => {
    const mesh = new THREE.Mesh(a.build(), sharedMat);
    mesh.frustumCulled = false;
    let mm: THREE.Mesh | null = null;
    if (mag) { mm = new THREE.Mesh(mag.build(), sharedMat); mm.frustumCulled = false; mm.position.set(...magPos); mesh.add(mm); }
    return { mesh, muzzle: new THREE.Vector3(0, my, mz), sightY, twoHand, dot, mag: mm, magPos: new THREE.Vector3(...magPos), grip: new THREE.Vector3(...grip), support: new THREE.Vector3(...support) };
  };
  const rifle = new GeoAcc();
  rifle.box(0, 0, -0.1, 0.05, 0.085, 0.34, DARK).box(0, 0.004, -0.4, 0.046, 0.062, 0.28, POLY).box(0, 0.012, -0.63, 0.018, 0.018, 0.2, STEEL).box(0, 0.012, -0.74, 0.027, 0.027, 0.05, STEEL);
  rifle.box(0, -0.02, 0.2, 0.04, 0.09, 0.26, POLY).box(0, -0.085, 0.02, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, -0.04, 0.33, 0.044, 0.1, 0.02, 0x232527);
  for (let z = -0.3; z > -0.52; z -= 0.055) rifle.box(0, 0.004, z, 0.05, 0.02, 0.022, 0x3c4234);
  furniture(rifle, 0.3, -0.52); sight(rifle, -0.12);
  const rifleMag = new GeoAcc().box(0, -0.075, 0, 0.032, 0.15, 0.06, STEEL, -0.15, 0, 0).box(0, -0.15, 0.012, 0.036, 0.012, 0.064, 0x3a3d40, -0.15, 0, 0);
  const carbine = new GeoAcc();
  carbine.box(0, 0, -0.1, 0.05, 0.085, 0.32, DARK).box(0, 0.004, -0.36, 0.05, 0.066, 0.22, 0x3a3d40).box(0, 0.012, -0.53, 0.018, 0.018, 0.14, STEEL).box(0, 0.012, -0.61, 0.03, 0.03, 0.05, STEEL);
  carbine.box(0, -0.015, 0.17, 0.035, 0.07, 0.2, DARK).box(0, -0.085, 0.02, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, -0.03, -0.4, 0.03, 0.03, 0.1, 0x232527);
  furniture(carbine, 0.28, -0.45); sight(carbine, -0.12);
  const carbineMag = new GeoAcc().box(0, -0.075, 0, 0.032, 0.15, 0.06, STEEL, -0.12, 0, 0);
  const smr = new GeoAcc();
  smr.box(0, 0, -0.08, 0.05, 0.09, 0.3, 0x3d4a3a).box(0, 0.006, -0.3, 0.04, 0.05, 0.16, DARK).box(0, 0.012, -0.42, 0.018, 0.018, 0.1, STEEL);
  smr.box(0, -0.01, 0.16, 0.03, 0.06, 0.2, DARK).box(0, -0.085, 0.02, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, -0.04, 0.26, 0.036, 0.08, 0.016, 0x232527);
  furniture(smr, 0.24, -0.35); sight(smr, -0.1);
  const smrMag = new GeoAcc().box(0, -0.1, 0, 0.03, 0.2, 0.045, STEEL);
  const lmg = new GeoAcc();
  lmg.box(0, 0, -0.1, 0.06, 0.1, 0.42, DARK).box(0, 0.01, -0.45, 0.05, 0.06, 0.3, 0x3a3d40).box(0, 0.016, -0.72, 0.022, 0.022, 0.28, STEEL).box(0, 0.016, -0.87, 0.032, 0.032, 0.06, STEEL);
  lmg.box(0, -0.02, 0.24, 0.045, 0.1, 0.26, WOODC).box(0, -0.09, 0.04, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, 0.056, -0.1, 0.064, 0.012, 0.2, 0x3a3d40).box(0, 0.07, -0.5, 0.012, 0.03, 0.2, STEEL);
  lmg.box(-0.03, -0.07, -0.66, 0.012, 0.16, 0.012, STEEL, 0, 0, 0.35).box(0.03, -0.07, -0.66, 0.012, 0.16, 0.012, STEEL, 0, 0, -0.35);
  furniture(lmg, 0.3, -0.6); sight(lmg, -0.12);
  const lmgMag = new GeoAcc().box(0, -0.06, 0, 0.11, 0.12, 0.13, 0x4a5236).box(0.02, 0.02, 0, 0.07, 0.02, 0.08, 0xb08d3c).box(0, -0.06, 0.066, 0.06, 0.03, 0.004, 0xd9b23a);
  const pistol = new GeoAcc();
  pistol.box(0, 0.03, -0.08, 0.03, 0.042, 0.19, STEEL).box(0, 0.002, -0.07, 0.028, 0.025, 0.15, DARK).box(0, -0.055, 0.0, 0.03, 0.11, 0.046, DARK, 0.22, 0, 0);
  pistol.box(-0.009, 0.056, 0.005, 0.005, 0.012, 0.008, STEEL).box(0.009, 0.056, 0.005, 0.005, 0.012, 0.008, STEEL).box(0, 0.056, -0.165, 0.005, 0.012, 0.008, 0xe9e2c0);
  pistol.box(0, -0.022, -0.045, 0.01, 0.006, 0.06, DARK).box(0.016, 0.03, -0.04, 0.002, 0.02, 0.06, 0x121314).box(0, 0.03, 0.02, 0.032, 0.03, 0.03, 0x232527);
  const pistolMag = new GeoAcc().box(0, -0.05, 0, 0.022, 0.1, 0.034, 0x3a3d40, 0.22, 0, 0);
  const medkit = new GeoAcc().box(0, -0.02, -0.12, 0.18, 0.12, 0.07, 0xe6e4da).box(0, -0.02, -0.084, 0.09, 0.03, 0.004, 0x3f9a55).box(0, -0.02, -0.084, 0.03, 0.09, 0.004, 0x3f9a55).box(0, 0.05, -0.12, 0.08, 0.02, 0.03, 0x8d9296).box(0, -0.02, -0.157, 0.185, 0.02, 0.004, 0xb9412f);
  const repair = new GeoAcc().box(0, 0, -0.08, 0.045, 0.06, 0.2, 0xd9b23a).box(0, -0.07, 0.0, 0.035, 0.1, 0.045, DARK, 0.25, 0, 0).box(0, 0.005, -0.24, 0.02, 0.02, 0.14, STEEL).box(0, 0.005, -0.32, 0.035, 0.035, 0.03, 0x8d9296).box(0, 0.05, -0.06, 0.03, 0.04, 0.1, 0x3d5a78).box(0, -0.035, -0.1, 0.03, 0.03, 0.03, 0xb9412f);
  const ammo = new GeoAcc().box(0, -0.03, -0.14, 0.22, 0.13, 0.13, 0x4a5236).box(0, 0.04, -0.14, 0.23, 0.015, 0.14, 0x3a4129).box(0, -0.03, -0.073, 0.1, 0.04, 0.004, 0xd9b23a).box(0, 0.07, -0.14, 0.1, 0.012, 0.02, 0x8d9296);
  const grenade = new GeoAcc().prim(UNIT.ico, 0, 0, -0.1, 0.075, 0.095, 0.075, 0x3d4a32).box(0, 0.055, -0.1, 0.028, 0.03, 0.028, 0x8d9296).box(0.022, 0.03, -0.1, 0.008, 0.07, 0.02, 0x8d9296).box(-0.03, 0.06, -0.1, 0.03, 0.004, 0.03, 0xd9b23a);
  const sandbag = new GeoAcc().box(0, -0.03, -0.14, 0.22, 0.1, 0.15, 0xb5a57a).box(0, 0.03, -0.14, 0.2, 0.04, 0.13, 0xa39369).box(0.1, 0.02, -0.02, 0.02, 0.02, 0.3, WOODC);
  const dmr = new GeoAcc();
  dmr.box(0, 0, -0.1, 0.05, 0.085, 0.36, DARK).box(0, 0.004, -0.42, 0.044, 0.06, 0.3, WOODC).box(0, 0.014, -0.74, 0.018, 0.018, 0.36, STEEL).box(0, 0.014, -0.93, 0.028, 0.028, 0.05, STEEL);
  dmr.box(0, -0.016, 0.2, 0.04, 0.09, 0.28, WOODC).box(0, -0.085, 0.02, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, 0.05, -0.14, 0.014, 0.022, 0.12, STEEL);
  dmr.box(0, 0.078, -0.14, 0.038, 0.038, 0.24, 0x232527).box(0, 0.078, -0.275, 0.05, 0.05, 0.035, 0x232527).box(0, 0.078, -0.005, 0.044, 0.044, 0.03, 0x232527).box(0, 0.105, -0.14, 0.014, 0.016, 0.02, STEEL);
  const dmrMag = new GeoAcc().box(0, -0.06, 0, 0.03, 0.1, 0.07, STEEL);
  const pdw = new GeoAcc();
  pdw.box(0, 0, -0.06, 0.05, 0.09, 0.24, DARK).box(0, 0.01, -0.24, 0.03, 0.03, 0.14, STEEL).box(0, 0.02, 0.14, 0.016, 0.016, 0.18, STEEL).box(0, -0.085, 0.03, 0.035, 0.1, 0.045, DARK, 0.3, 0, 0).box(0, -0.02, 0.235, 0.03, 0.08, 0.014, 0x232527);
  furniture(pdw, 0.18, -0.27); sight(pdw, -0.08);
  const pdwMag = new GeoAcc().box(0, -0.11, 0, 0.028, 0.22, 0.04, STEEL);
  const optic = new GeoAcc().box(-0.035, 0, -0.1, 0.055, 0.06, 0.15, 0x2c2f31).box(0.035, 0, -0.1, 0.055, 0.06, 0.15, 0x2c2f31).box(0, 0.005, -0.1, 0.03, 0.03, 0.06, 0x3a3d40).box(-0.035, 0, -0.185, 0.062, 0.066, 0.025, 0x1b1c1d).box(0.035, 0, -0.185, 0.062, 0.066, 0.025, 0x1b1c1d).box(-0.035, 0, -0.2, 0.045, 0.045, 0.004, 0x6f8a9a).box(0.035, 0, -0.2, 0.045, 0.045, 0.004, 0x6f8a9a);
  const bandage = new GeoAcc().box(0, -0.01, -0.12, 0.09, 0.07, 0.07, 0xe6e4da).box(0, -0.01, -0.12, 0.095, 0.02, 0.075, 0xcfcdc2).box(0.06, -0.01, -0.12, 0.05, 0.004, 0.06, 0xe6e4da, 0, 0, -0.5).box(0, 0.03, -0.12, 0.03, 0.012, 0.03, 0x3f9a55);
  const held: [number, number, number] = [0.06, -0.06, -0.1], heldL: [number, number, number] = [-0.07, -0.06, -0.12];
  return {
    rifle: mk(rifle, -0.78, 0.012, 0.08, true, true, rifleMag, [0, -0.04, -0.12], [0, -0.04, -0.38]), carbine: mk(carbine, -0.65, 0.012, 0.08, true, true, carbineMag, [0, -0.04, -0.12], [0, -0.05, -0.36]),
    smr: mk(smr, -0.48, 0.012, 0.08, true, true, smrMag, [0, -0.04, -0.1], [0, -0.03, -0.28]),
    dmr: mk(dmr, -0.96, 0.014, 0.08, true, true, dmrMag, [0, -0.04, -0.12], [0, -0.04, -0.42]), pdw: mk(pdw, -0.32, 0.012, 0.08, true, true, pdwMag, [0, -0.04, -0.06], [0, -0.03, -0.2]),
    bandage: mk(bandage, -0.2, 0, 0.05, true, false, null, [0, 0, 0], [-0.07, -0.05, -0.11], [0.07, -0.05, -0.11]),
    optic: mk(optic, -0.2, 0, 0.05, true, false, null, [0, 0, 0], [-0.07, -0.05, -0.1], [0.07, -0.05, -0.1]),
    lmg: mk(lmg, -0.92, 0.016, 0.08, true, true, lmgMag, [0, -0.05, -0.1], [0, -0.03, -0.42], [0, -0.09, 0.05]), pistol: mk(pistol, -0.19, 0.03, 0.058, true, false, pistolMag, [0, -0.02, 0.006], [-0.012, -0.07, 0.0], [0.004, -0.06, 0.004]),
    medkit: mk(medkit, -0.2, 0, 0.05, true, false, null, [0, 0, 0], heldL, held), repair: mk(repair, -0.34, 0, 0.05, false, false, null, [0, 0, 0], heldL, [0, -0.07, 0.0]), ammo: mk(ammo, -0.2, 0, 0.05, true, false, null, [0, 0, 0], [-0.1, -0.07, -0.12], [0.1, -0.07, -0.12]),
    grenade: mk(grenade, -0.2, 0, 0.05, false, false, null, [0, 0, 0], heldL, [0.02, -0.03, -0.08]), sandbag: mk(sandbag, -0.2, 0, 0.05, true, false, null, [0, 0, 0], [-0.1, -0.06, -0.12], [0.1, -0.06, -0.12]),
  };
}

/** First-person weapon rig: hands that follow the weapon, magazine reloads, sway, bob, recoil, ADS, sprint, inspect and tool use. */
export class ViewModel {
  root = new THREE.Group();
  private cabin?: Cabin;
  private models = buildModels();
  private arms: THREE.Group[] = [];
  private flash: THREE.Mesh;
  private dot: THREE.Mesh;
  private cur = '';
  private kick = 0;
  private flashT = 0;
  private sprintK = 0;
  private throwK = 0;
  private useT = 0;
  private useK = 0;
  private inspectT = 0;
  private idleT = 0;
  private crouchK = 0;
  private reachK = 0;
  private stroke = 0;
  private rung = 0;
  private inverseRoot = new THREE.Quaternion();
  private wrist = new THREE.Vector3();
  private wp = new THREE.Vector3();
  private hand = [new THREE.Vector3(), new THREE.Vector3()];
  private m4 = new THREE.Matrix4();
  private up = new THREE.Vector3(0, 1, 0);
  private elbow = [new THREE.Vector3(-0.34, -0.42, 0.3), new THREE.Vector3(0.2, -0.5, 0.48)];

  constructor(private camera: THREE.Camera, team: number, look: Look | null = null, private settings: { data: { reducedMotion: boolean; headBob: number; viewSway?: number } } | null = null) {
    this.uniform = look?.uniform;
    const uni = look ? cosmetic('uniform', look.uniform).colors : undefined;
    const T = uni ? { ...TEAMS[team], uniform: uni[0], gear: uni[1] } : TEAMS[team];
    const finish = look ? cosmetic('camo', look.camo).colors : undefined;
    for (const k of ['rifle', 'carbine', 'smr', 'lmg', 'pistol', 'dmr', 'pdw']) {
      const mo = this.models[k];
      if (!mo) continue;
      if (finish) mo.mesh.geometry = recolor(mo.mesh.geometry, finish);
      const ch = look ? charmGeo(look.charm, k === 'pistol') : null;
      if (ch) { const cm = new THREE.Mesh(ch, sharedMat); cm.frustumCulled = false; mo.mesh.add(cm); }
    }
    // each arm is built along +Z from the wrist, so pointing +Z at the elbow poses it
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, a = new GeoAcc();
      a.box(0, -0.005, 0.3, 0.075, 0.075, 0.52, T.uniform).box(0, -0.005, 0.07, 0.082, 0.082, 0.035, T.gear).box(0, -0.005, 0.2, 0.08, 0.02, 0.12, T.gear);
      a.box(0, 0, 0.005, 0.07, 0.06, 0.1, GLOVE).box(0, 0.012, -0.06, 0.066, 0.03, 0.06, GLOVE, -0.5, 0, 0).box(-sx * 0.04, -0.005, -0.015, 0.025, 0.03, 0.06, GLOVE, 0, sx * 0.5, 0).box(0, 0.034, 0.0, 0.05, 0.008, 0.06, 0x3a3d40);
      const g = new THREE.Group(), mesh = new THREE.Mesh(WOODLAND ? dyeUniform(characterViewArm('fox', sx as 1 | -1), this.uniform) : a.build(), sharedMat);
      mesh.frustumCulled = false;
      g.add(mesh);
      this.arms.push(g);
      this.root.add(g);
    }
    const fa = new GeoAcc();
    fa.box(0, 0, -0.07, 0.17, 0.035, 0.14, 0xffffff).box(0, 0, -0.07, 0.035, 0.17, 0.14, 0xffffff).prim(UNIT.cone4, 0, 0, -0.14, 0.1, 0.28, 0.1, 0xffffff, -Math.PI / 2, 0, 0, 0);
    this.flash = new THREE.Mesh(fa.build(), new THREE.MeshBasicMaterial({ color: 0xffdc8a, fog: false }));
    (this.flash.material as THREE.MeshBasicMaterial).color.setRGB(4, 3.1, 1.5);
    this.flash.visible = false;
    this.dot = new THREE.Mesh(UNIT.box, new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false }));
    this.dot.scale.setScalar(0.005);
    this.root.add(this.flash, this.dot);
    for (const k in this.models) { this.models[k].mesh.visible = false; this.root.add(this.models[k].mesh); }
    for (const o of [this.flash, this.dot]) o.frustumCulled = false;
    this.root.visible = false;
    this.root.scale.setScalar(VM_SCALE);
    camera.add(this.root);
  }

  bind(m: Match) {
    m.ev.on('playerFire', () => { this.kick = Math.min(0.09, this.kick + 0.05); this.flashT = 0.045; this.flash.rotation.z = Math.random() * 6.28; this.flash.scale.setScalar(0.8 + Math.random() * 0.5); this.inspectT = 0; });
    m.ev.on('throw', () => { this.throwK = 1; this.inspectT = 0; });
    m.ev.on('place', () => { this.throwK = 0.7; });
    m.ev.on('inspect', () => { if (this.inspectT <= 0) this.inspectT = 2.8; });
    m.ev.on('reload', () => { this.inspectT = 0; });
    m.ev.on('switch', () => { this.inspectT = 0; });
  }

  private uniform?: string;
  private character: CharacterId = 'fox';
  /** Woodland: dress the first-person arms as the player's current class character. */
  setCharacter(id: CharacterId) {
    if (!WOODLAND || id === this.character) return;
    this.character = id;
    this.arms.forEach((g, i) => { (g.children[0] as THREE.Mesh).geometry = dyeUniform(characterViewArm(id, i ? 1 : -1), this.uniform); });
  }
  dispose() { this.camera.remove(this.root); this.root.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); release(this.root); }

  /** World-space muzzle position for tracers. */
  muzzleWorld(out: THREE.Vector3): boolean {
    const mdl = this.models[this.cur];
    if (!mdl || !this.root.visible || this.cabin?.visible) return false;
    this.camera.updateMatrixWorld(true);
    out.copy(mdl.muzzle);
    this.root.localToWorld(out);
    return true;
  }

  update(dt: number, pc: PlayerController, m: Match) {
    const s = m.player;
    if (pc.cockpit && s.vehicle && s.state==='alive') {
      if(!this.cabin){this.cabin=new Cabin();this.root.add(this.cabin);}
      this.root.visible=true;
      this.cabin.visible=true;
      this.cabin.pose(s.vehicle);
      this.arms[0].visible=this.arms[1].visible=this.flash.visible=this.dot.visible=false;
      if(this.models[this.cur])this.models[this.cur].mesh.visible=false;
      this.cur='';
      const half=.54/this.camera.projectionMatrix.elements[5];
      const width=.54/this.camera.projectionMatrix.elements[0];
      this.root.position.set(width*.744,-half*.804,-.54);
      this.root.scale.setScalar(Math.min(half*1.49,width*0.85));
      this.root.rotation.set(0,0,0);
      this.reachK=0;
      return;
    }
    if(this.cabin?.visible){
      this.cabin.visible=false;
      this.arms[1].visible=true;
      this.root.scale.setScalar(VM_SCALE);
    }
    // through a telescopic sight the weapon is out of view and the HUD draws the scope
    const vis = s.state === 'alive' && !s.vehicle && !pc.scoped;
    this.root.visible = vis;
    if (!vis) { this.reachK=0; return; }
    const def = s.slot.def;
    // while dressing a wound the hands hold the dressing, not the weapon
    const shown = pc.treatProg > 0 ? 'bandage' : def.id;
    if (shown !== this.cur) {
      if (this.models[this.cur]) this.models[this.cur].mesh.visible = false;
      this.cur = shown;
      this.models[this.cur].mesh.visible = true;
    }
    const mdl = this.models[this.cur];
    this.dot.visible = mdl.dot;
    this.dot.position.set(0, 0.08, -0.12);
    this.flash.position.copy(mdl.muzzle);
    this.flashT -= dt;
    this.flash.visible = this.flashT > 0;

    const calm = !!this.settings?.data.reducedMotion, bobSet = this.settings ? this.settings.data.headBob : 1;
    const ads = pc.ads;
    this.idleT += dt;
    this.sprintK = damp(this.sprintK, s.sprinting ? 1 : 0, 10, dt);
    this.crouchK = damp(this.crouchK, s.crouch || s.prone ? 1 : 0, 9, dt);
    this.kick = damp(this.kick, 0, 17, dt);
    this.throwK = damp(this.throwK, 0, 6, dt);
    this.useK = damp(this.useK, pc.using ? 1 : 0, 10, dt);
    if (this.inspectT > 0) { this.inspectT -= dt; if (ads > 0.2 || s.sprinting || s.reloadT > 0) this.inspectT = 0; }
    const sk = this.sprintK * (1 - ads);
    const moveK = Math.min(1, s.speed / 5) * (pc.onGround ? 1 : 0.2);
    const bobAmp = (1 - ads * 0.88) * moveK * (calm ? 0 : Math.min(1.5, bobSet));
    const swayK = (calm ? 0.25 : 1)*(this.settings?.data.viewSway ?? 1);
    let x = lerp(0.181, 0, ads), y = lerp(-0.185, -mdl.sightY * VM_SCALE, ads), z = lerp(-0.568, -0.34, ads);
    let rx = 0, ry = lerp(0.05, 0, ads), rz = lerp(-0.03, 0, ads);
    // breathing: slow figure of eight, steadier when crouched or prone, almost gone when aiming
    const br = (calm ? 0.2 : 1) * (1 - ads * 0.75) * (1 - this.crouchK * 0.45) * (1 - moveK * 0.6);
    x += Math.sin(this.idleT * 0.9) * 0.0022 * br; y += Math.sin(this.idleT * 1.8) * 0.003 * br; rx += Math.sin(this.idleT * 1.8 + 0.6) * 0.006 * br;
    x += Math.sin(pc.bob) * 0.011 * bobAmp - pc.swayX * 0.35 * swayK;
    y += Math.abs(Math.cos(pc.bob)) * 0.012 * bobAmp + pc.swayY * 0.25 * swayK - pc.landDip * 0.25;
    ry += -pc.swayX * 1.1 * swayK + sk * 0.7;
    rx += -pc.swayY * 0.9 * swayK - sk * 0.32 + this.kick * 1.4 * (1 - ads * 0.5);
    rz += -pc.swayX * 0.8 * swayK - pc.lean * 0.12;
    x -= sk * 0.06; y -= sk * 0.05 - Math.abs(Math.sin(pc.bob)) * 0.02 * sk;
    y -= this.crouchK * 0.006 * (1 - ads);
    z += this.kick;

    // ---- reload: tilt, magazine out, fresh magazine in, seat it, back on target
    let magY = 0, magX = 0, magVis = true, lh = 0;
    if (s.reloadT > 0 && def.kind === 'gun') {
      const p = 1 - s.reloadT / def.reload;
      const st = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
      const ease = (k: number) => k * k * (3 - 2 * k);
      const tilt = ease(st(0, 0.14)) * (1 - ease(st(0.84, 1)));
      const out = ease(st(0.14, 0.36)), back = ease(st(0.46, 0.7)), seat = Math.sin(st(0.7, 0.8) * Math.PI);
      y -= tilt * 0.06; rz += tilt * 0.55; rx += tilt * 0.22 - seat * 0.05; x += tilt * 0.025; y += seat * 0.012;
      magY = -(out - back) * 0.3; magX = -(out - back) * 0.05;
      magVis = !(p > 0.36 && p < 0.46);
      lh = Math.min(1, ease(st(0.06, 0.16))) * (1 - ease(st(0.8, 0.94)));
      // charging handle tug at the end
      z += Math.sin(st(0.88, 0.98) * Math.PI) * 0.018;
    }
    if (mdl.mag) { mdl.mag.visible = magVis; mdl.mag.position.set(mdl.magPos.x + magX, mdl.magPos.y + magY, mdl.magPos.z); }

    // ---- inspect: roll the weapon one way, then the other
    let ins = 0;
    if (this.inspectT > 0) {
      const p = 1 - this.inspectT / 2.8, env = Math.min(1, p * 6) * Math.min(1, (1 - p) * 6);
      ins = env;
      const turn = Math.sin(p * Math.PI * 2);
      x -= env * 0.07; y += env * 0.035; z += env * 0.04;
      rz += env * (0.35 + turn * 0.75); ry += env * (0.5 + turn * 0.25); rx += env * 0.18;
    }
    const sw = Math.min(1,Math.max(0, pc.switchT) / 0.32), swE = sw * sw * (3 - 2 * sw);
    x+=Math.sin(sw*Math.PI)*0.028*swayK;
    y -= swE * 0.24 + this.throwK * 0.2; rx -= swE * 0.7 + this.throwK * 0.9; rz += swE * 0.25;
    if (this.useK > 0.01) {
      // tools and aid: bring the item up to the work and keep the hands busy
      this.useT += dt * 9;
      y += this.useK * (0.02 + Math.sin(this.useT) * 0.006); rz += this.useK * Math.sin(this.useT * 0.7) * 0.05; z -= this.useK * 0.06; rx -= this.useK * 0.12; x -= this.useK * 0.05;
    }
    // Alternate paws while traversing. Active interactions take priority and restore the normal pose.
    const reaching=(s.climbing||s.swimming||s.vaulting)&&!pc.using&&ads<0.03&&s.reloadT<=0&&this.flashT<=0;
    this.reachK=damp(this.reachK,reaching?1:0,reaching?14:28,dt);
    const reach=this.reachK;
    this.stroke+=dt*(2.2+moveK*2.6);
    if(s.climbing)this.rung=s.pos.y*4;
    mdl.mesh.visible=reach<0.57;
    this.dot.visible=mdl.dot&&reach<0.57;
    y-=reach*0.36;
    this.root.position.set(x, y, z);
    this.root.rotation.set(rx, ry, rz);

    // ---- hands
    const R = this.hand[1], L = this.hand[0];
    R.copy(mdl.grip); L.copy(mdl.support);
    if (lh > 0 && mdl.mag) { this.wp.set(mdl.magPos.x + magX - 0.01, mdl.magPos.y + magY - 0.12, mdl.magPos.z); L.lerp(this.wp, lh); }
    if (ins > 0) { this.wp.set(-0.1, -0.2, -0.1); L.lerp(this.wp, ins * 0.8); }
    if (this.throwK > 0.05 && !mdl.twoHand) { /* single-handed items keep the off hand down */ }
    const two = mdl.twoHand || lh > 0;
    this.arms[0].visible = (two && sk < 0.6)||reach>0.08;
    if (reach>0.001) this.inverseRoot.copy(this.root.quaternion).invert();
    for (let i = 0; i < 2; i++) {
      const g = this.arms[i];
      const side=i?1:-1;
      if(this.useK>0.01) {
        // A small opposed wrist motion keeps the hands on the dressing.
        const work=Math.sin(this.useT+i*Math.PI)*this.useK*(calm?0.25:1);
        this.hand[i].y+=work*0.013;
        this.hand[i].z+=work*0.018;
      }
      if(reach>0.001){
        const phase=(s.climbing?this.rung:this.stroke)+i*Math.PI, amp=calm?0.2:1;
        const lift=Math.sin(phase)*amp, push=Math.cos(phase)*amp;
        // Camera-space reach converted back into local arm coordinates, independent of torso angle.
        if(s.climbing)this.wp.set(side*0.19,-0.086+lift*0.145,-0.39+Math.max(0,push)*0.072);
        else if(s.vaulting)this.wp.set(side*0.18,-0.177,-0.42);
        else this.wp.set(side*(0.232-0.068*push),-0.164+lift*0.053,-0.396-0.12*push);
        this.wp.sub(this.root.position).applyQuaternion(this.inverseRoot).divideScalar(VM_SCALE);
        this.hand[i].lerp(this.wp,reach);
      }
      g.position.copy(this.hand[i]);
      this.wrist.copy(this.elbow[i]);
      if(reach>0.001)this.wrist.lerp(this.wp.set(side*0.67,0.05,0.86),reach);
      this.m4.lookAt(this.wrist, this.hand[i], this.up);
      g.quaternion.setFromRotationMatrix(this.m4);
      if(reach>0.001)g.rotateZ(side*reach*(s.climbing?0.45:0.72));
    }
  }
}
