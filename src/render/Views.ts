import * as THREE from 'three/webgpu';
import { damp } from '../core/math';
import { TEAMS, type ClassId } from '../config';
import { GeoAcc, UNIT, sharedMat, recolor } from '../world/Geo';
import { cosmetic, type Look } from '../core/Career';
import type { FlagView } from '../world/WorldBuilder';
import type { Match, Sandbag, AmmoBox, Rally, Fob } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import { SoldierRig } from './SoldierRig';

/** soldiers nearer than this use the articulated rig; beyond it the four-piece model */
const RIG_RANGE = 62;

const SKIN = [0xc99b76, 0x8a5e3f, 0xe0b48c, 0x6b4630];
const GUN = 0x26282a;
const burntMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x3a3632 });
/** headlights and tail lights: brighter than white so they bloom */
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
lampMat.color.setRGB(3.2, 2.9, 2.2);
const geoCache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) geoCache.set(key, (g = make()));
  return g;
};

/** Team colours with the player's chosen uniform applied. Shoulder patches keep the faction colour so sides stay readable. */
function dress(team: number, look?: Look | null) {
  const T = TEAMS[team], c = look ? cosmetic('uniform', look.uniform).colors : undefined;
  return c ? { ...T, uniform: c[0], gear: c[1] } : T;
}
const lk = (look?: Look | null) => (look ? `${look.uniform}.${look.helmet}.${look.pack}` : '');

function torsoGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  return cached(`t${team}${cls}${skin}${lk(look)}`, () => {
    const T = dress(team, look), a = new GeoAcc();
    const pack = look?.pack ?? 'standard', helmet = look?.helmet ?? 'standard';
    a.box(0, 0.31, 0, 0.48, 0.6, 0.27, T.uniform);
    a.box(0, 0.37, 0, 0.52, 0.42, 0.31, T.gear);
    a.box(0, 0.04, 0, 0.5, 0.1, 0.29, 0x2c2a26);
    a.box(0.27, 0.52, 0, 0.04, 0.12, 0.16, T.accent).box(-0.27, 0.52, 0, 0.04, 0.12, 0.16, T.accent);
    if (pack === 'light') a.box(0, 0.4, 0.17, 0.4, 0.3, 0.06, T.gear).box(0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236).box(-0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236);
    else if (pack === 'radio') a.box(0, 0.4, 0.23, 0.3, 0.42, 0.18, 0x3a4034).box(0.1, 0.78, 0.28, 0.015, 0.55, 0.015, 0x1b1c1d).box(-0.08, 0.63, 0.25, 0.08, 0.05, 0.08, 0x1b1c1d);
    else if (pack === 'ruck') a.box(0, 0.38, 0.27, 0.42, 0.56, 0.26, T.gear).box(0, 0.7, 0.27, 0.36, 0.12, 0.2, 0x4a5236).box(0, 0.1, 0.3, 0.4, 0.14, 0.14, 0x6b6a4a);
    else if (pack === 'aid') a.box(0, 0.38, 0.22, 0.36, 0.36, 0.17, 0xb9412f).box(0, 0.38, 0.31, 0.18, 0.06, 0.02, 0xe6e4da).box(0, 0.38, 0.31, 0.06, 0.18, 0.02, 0xe6e4da);
    else if (pack === 'tools') a.box(0, 0.44, 0.2, 0.4, 0.16, 0.14, 0x6b5a3c).box(0, 0.24, 0.2, 0.4, 0.16, 0.14, 0x5b4a33).box(0.24, 0.3, 0.2, 0.04, 0.5, 0.04, 0x77797a);
    else if (cls === 'support') { a.box(0, 0.36, 0.25, 0.42, 0.5, 0.22, T.gear); a.box(0, 0.12, 0.27, 0.3, 0.16, 0.16, 0x4a5236); }
    else if (cls === 'medic') { a.box(0, 0.38, 0.22, 0.34, 0.4, 0.17, 0xe6e4da); a.box(0, 0.38, 0.31, 0.2, 0.07, 0.02, 0x3f9a55).box(0, 0.38, 0.31, 0.07, 0.2, 0.02, 0x3f9a55); }
    else a.box(0, 0.36, 0.22, 0.34, 0.42, 0.17, T.gear);
    if (cls === 'engineer') a.box(0.2, 0.1, 0.18, 0.1, 0.3, 0.08, 0xd9b23a);
    a.box(0, 0.74, 0, 0.2, 0.22, 0.22, SKIN[skin]);
    if (helmet === 'cap') a.box(0, 0.87, 0.01, 0.23, 0.07, 0.25, T.uniform).box(0, 0.85, -0.16, 0.2, 0.02, 0.12, T.uniform);
    else if (helmet === 'boonie') a.box(0, 0.88, 0, 0.23, 0.08, 0.25, T.uniform).box(0, 0.85, 0, 0.4, 0.02, 0.42, T.uniform);
    else if (helmet === 'beret') a.box(0.02, 0.88, 0, 0.27, 0.06, 0.28, T.accent).box(0.1, 0.86, 0.02, 0.14, 0.05, 0.24, T.accent).box(-0.07, 0.9, -0.12, 0.05, 0.05, 0.02, 0xd9b23a);
    else if (helmet === 'visor') a.box(0, 0.88, 0, 0.29, 0.15, 0.31, T.gear).box(0, 0.8, -0.14, 0.24, 0.08, 0.04, 0x2b3a44).box(0, 0.815, 0.0, 0.31, 0.03, 0.33, 0x232527);
    else if (team === 0) {
      a.box(0, 0.87, 0, 0.28, 0.13, 0.3, 0x4a5a3c).box(0, 0.815, -0.02, 0.31, 0.03, 0.35, 0x43523a);
    } else {
      a.box(0, 0.88, 0.01, 0.25, 0.17, 0.27, 0x7a6845).box(0, 0.975, 0, 0.06, 0.05, 0.24, 0x5b4a33).box(0, 0.79, 0.13, 0.25, 0.12, 0.04, 0x6b5a3c);
    }
    if (cls === 'engineer' && helmet === 'standard') a.box(0, 0.845, 0, 0.29, 0.035, 0.31, 0xd9b23a);
    return a.build();
  });
}

function legGeo(team: number, look?: Look | null) {
  return cached(`l${team}${look?.uniform ?? ''}`, () => {
    const T = dress(team, look);
    return new GeoAcc().box(0, -0.3, 0, 0.18, 0.6, 0.2, T.uniform).box(0, -0.72, -0.02, 0.19, 0.26, 0.26, 0x2a2622).box(0, -0.42, -0.1, 0.16, 0.12, 0.04, T.gear).build();
  });
}

function armsGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  return cached(`a${team}${cls}${skin}${look?.uniform ?? ''}`, () => {
    const T = dress(team, look), a = new GeoAcc();
    a.box(0.25, -0.1, -0.2, 0.11, 0.11, 0.5, T.uniform, 0, 0.25, 0);
    a.box(-0.2, -0.1, -0.3, 0.11, 0.11, 0.62, T.uniform, 0, -0.5, 0);
    a.box(0.13, -0.14, -0.42, 0.09, 0.09, 0.1, SKIN[skin]).box(-0.03, -0.12, -0.6, 0.09, 0.09, 0.1, SKIN[skin]);
    const lmg = cls === 'support', short = cls === 'medic';
    a.box(0.1, -0.1, -0.45, lmg ? 0.08 : 0.06, lmg ? 0.16 : 0.14, 0.52, GUN);
    a.box(0.1, -0.07, short ? -0.82 : -0.9, 0.03, 0.03, short ? 0.26 : 0.42, 0x1b1c1d);
    a.box(0.1, -0.11, -0.12, 0.05, 0.1, 0.22, lmg ? GUN : 0x3a3024);
    if (lmg) a.box(0.1, -0.24, -0.5, 0.13, 0.14, 0.14, 0x4a5236).box(0.1, -0.2, -0.95, 0.02, 0.18, 0.02, 0x1b1c1d);
    else a.box(0.1, -0.22, -0.48, 0.04, 0.16, 0.07, 0x1b1c1d);
    return a.build();
  });
}

class SoldierView {
  root = new THREE.Group();
  body = new THREE.Group();
  torso: THREE.Mesh; legL: THREE.Mesh; legR: THREE.Mesh; arms: THREE.Mesh;
  proneK = 0;
  lie = 0; crouchK = 0; kick = 0; moveK = 0;
  rig: SoldierRig | null = null;
  look: Look | null;
  wasHidden = true;
  constructor(public s: Soldier, look: Look | null = null) {
    const skin = s.id % SKIN.length;
    this.look = look;
    this.torso = new THREE.Mesh(torsoGeo(s.team, s.cls, skin, look), sharedMat);
    this.legL = new THREE.Mesh(legGeo(s.team, look), sharedMat);
    this.legR = new THREE.Mesh(legGeo(s.team, look), sharedMat);
    this.arms = new THREE.Mesh(armsGeo(s.team, s.cls, skin, look), sharedMat);
    this.torso.position.y = 0.86;
    this.legL.position.set(-0.12, 0.86, 0); this.legR.position.set(0.12, 0.86, 0);
    this.arms.position.set(0, 0.52, 0);
    this.arms.rotation.order = 'YXZ';
    this.torso.add(this.arms);
    this.body.add(this.torso, this.legL, this.legR);
    this.root.add(this.body);
    for (const m of [this.torso, this.legL, this.legR, this.arms]) m.castShadow = true;
    this.root.visible = false;
  }
}

class VehicleView {
  root = new THREE.Group();
  body: THREE.Mesh;
  wheels: THREE.Mesh[] = [];
  turret: THREE.Group | null = null;
  barrel: THREE.Mesh | null = null;
  parts: THREE.Mesh[] = [];
  burnt = false;
  rotor: THREE.Mesh | null = null;
  tail: THREE.Mesh | null = null;
  /** everything sprung: hull, turret, rotor. Wheels and tracks stay on the ground. */
  chassis = new THREE.Group();
  treads: THREE.Mesh[] = [];
  lamps: THREE.Mesh | null = null;
  lastSpeed = 0; sag = 0; lean = 0; bob = 0;

  constructor(public v: Vehicle) {
    const T = TEAMS[v.home.team];
    this.root.rotation.order = 'YXZ';
    const dark = 0x232527, glass = 0x2b3a44;
    if (v.type === 'rover') {
      const a = new GeoAcc();
      a.box(0, 0.64, 0, 1.9, 0.42, 4.1, T.vehicle).box(0, 0.97, -1.35, 1.8, 0.3, 1.3, T.vehicle).box(0, 0.82, -2.06, 1.6, 0.38, 0.08, dark);
      a.box(0.6, 0.86, -2.09, 0.26, 0.2, 0.06, 0xf1e9c4).box(-0.6, 0.86, -2.09, 0.26, 0.2, 0.06, 0xf1e9c4);
      a.box(0.92, 1.02, 0.3, 0.08, 0.4, 2.2, T.vehicle).box(-0.92, 1.02, 0.3, 0.08, 0.4, 2.2, T.vehicle).box(0, 0.97, 1.55, 1.8, 0.3, 1.0, T.vehicle);
      a.box(0, 1.45, -0.72, 1.8, 0.7, 0.06, glass, -0.25, 0, 0);
      for (const sx of [-1, 1]) a.box(sx * 0.88, 1.55, 0.6, 0.08, 0.95, 0.08, dark).box(sx * 0.88, 2.0, 0.1, 0.08, 0.08, 1.1, dark);
      a.box(0, 2.0, 0.6, 1.84, 0.08, 0.08, dark).box(0, 2.0, -0.42, 1.84, 0.08, 0.08, dark);
      for (const sx of [-0.45, 0.45]) for (const sz of [-0.1, 0.9]) a.box(sx, 1.0, sz, 0.5, 0.5, 0.5, 0x34302a).box(sx, 1.35, sz + 0.22, 0.5, 0.5, 0.1, 0x34302a);
      a.box(0, 0.5, -2.14, 2.0, 0.16, 0.12, dark).box(0, 0.5, 2.1, 2.0, 0.16, 0.12, dark);
      a.box(0, 1.125, -1.35, 0.34, 0.02, 1.3, T.accent).box(0.96, 0.75, 0.3, 0.02, 0.16, 1.4, T.accent).box(-0.96, 0.75, 0.3, 0.02, 0.16, 1.4, T.accent);
      a.prim(UNIT.cyl, 0, 1.15, 2.2, 0.8, 0.26, 0.8, dark, Math.PI / 2, 0, 0);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      const wg = cached('wheelR', () => new GeoAcc().prim(UNIT.cyl, 0, 0, 0, 0.94, 0.34, 0.94, 0x1c1c1c, 0, 0, Math.PI / 2, 0).prim(UNIT.cyl6, 0, 0, 0, 0.42, 0.36, 0.42, 0x77797a, 0, 0, Math.PI / 2, 0).build());
      for (const [x, z] of [[-1.02, -1.35], [1.02, -1.35], [-1.02, 1.35], [1.02, 1.35]]) this.addWheel(wg, x, 0.47, z);
    } else if (v.type === 'atv') {
      const a = new GeoAcc();
      a.box(0, 0.62, 0, 0.95, 0.34, 2.1, T.vehicle).box(0, 0.92, 0.35, 0.5, 0.2, 1.05, 0x2a2826).box(0, 0.86, -0.75, 0.7, 0.26, 0.7, T.vehicle);
      a.box(0, 1.14, -0.5, 0.95, 0.06, 0.06, dark).box(0, 1.0, -0.5, 0.07, 0.3, 0.07, dark).box(0, 0.86, -1.12, 0.8, 0.05, 0.4, dark).box(0, 0.86, 1.05, 0.8, 0.05, 0.4, dark);
      a.box(0.3, 0.9, -1.1, 0.16, 0.14, 0.06, 0xf1e9c4).box(-0.3, 0.9, -1.1, 0.16, 0.14, 0.06, 0xf1e9c4).box(0, 0.8, 0, 0.98, 0.04, 0.6, T.accent);
      for (const sx of [-1, 1]) for (const sz of [-0.82, 0.82]) a.box(sx * 0.62, 0.78, sz, 0.42, 0.06, 0.8, T.vehicle);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      const wg = cached('wheelV', () => new GeoAcc().prim(UNIT.cyl, 0, 0, 0, 0.74, 0.34, 0.74, 0x1c1c1c, 0, 0, Math.PI / 2, 0).prim(UNIT.cyl6, 0, 0, 0, 0.32, 0.36, 0.32, 0x77797a, 0, 0, Math.PI / 2, 0).build());
      for (const [x, z] of [[-0.66, -0.82], [0.66, -0.82], [-0.66, 0.82], [0.66, 0.82]]) this.addWheel(wg, x, 0.37, z);
    } else if (v.type === 'medic') {
      const a = new GeoAcc(), white = 0xe4e6e1, mark = 0x1f9c8a;
      a.box(0, 0.75, 0, 2.2, 0.36, 5.6, 0x3a3d36).box(0, 1.5, -1.95, 2.2, 1.15, 1.6, white).box(0, 1.15, -2.95, 2.1, 0.5, 0.5, white);
      a.box(0, 1.85, -2.78, 1.9, 0.6, 0.06, glass, -0.18, 0, 0).box(0.72, 1.15, -3.22, 0.3, 0.2, 0.06, 0xf1e9c4).box(-0.72, 1.15, -3.22, 0.3, 0.2, 0.06, 0xf1e9c4);
      a.box(0, 1.78, 0.85, 2.3, 1.7, 3.8, white).box(0, 2.68, -1.6, 1.0, 0.13, 0.26, 0x3fa7d6).box(0, 0.72, -3.24, 2.3, 0.2, 0.12, dark);
      for (const sx of [-1, 1]) a.box(sx * 1.16, 1.9, 0.85, 0.02, 0.95, 0.3, mark).box(sx * 1.16, 1.9, 0.85, 0.02, 0.3, 0.95, mark).box(sx * 1.16, 1.05, 0.85, 0.02, 0.16, 3.6, T.accent);
      a.box(0, 1.9, 2.76, 0.95, 0.3, 0.02, mark).box(0, 1.9, 2.76, 0.3, 0.95, 0.02, mark);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      const wg = cached('wheelT', () => new GeoAcc().prim(UNIT.cyl, 0, 0, 0, 1.06, 0.4, 1.06, 0x1c1c1c, 0, 0, Math.PI / 2, 0).prim(UNIT.cyl6, 0, 0, 0, 0.46, 0.42, 0.46, 0x6a6c66, 0, 0, Math.PI / 2, 0).build());
      for (const z of [-2.0, 1.9]) for (const x of [-1.15, 1.15]) this.addWheel(wg, x, 0.53, z);
    } else if (v.type === 'tank') {
      const a = new GeoAcc(), trk = 0x2a2b2a;
      a.box(0, 1.02, 0.15, 3.0, 0.8, 6.6, T.vehicle).box(0, 0.98, -3.3, 3.0, 0.72, 1.3, T.vehicle, 0.5, 0, 0).box(0, 1.47, 2.3, 2.4, 0.12, 2.0, 0x3f4338);
      for (const sx of [-1, 1]) {
        a.box(sx * 1.62, 0.55, 0, 0.72, 1.0, 7.1, trk).box(sx * 1.62, 1.1, 0, 0.86, 0.1, 7.2, T.vehicle).box(sx * 1.99, 1.0, 0.2, 0.03, 0.2, 5.6, T.accent);
        for (let z = -2.8; z <= 2.81; z += 1.12) a.prim(UNIT.cyl6, sx * 1.99, 0.52, z, 0.74, 0.06, 0.74, 0x4a4c48, 0, 0, Math.PI / 2, 0);
      }
      a.box(1.0, 1.2, -3.75, 0.3, 0.18, 0.08, 0xf1e9c4).box(-1.0, 1.2, -3.75, 0.3, 0.18, 0.08, 0xf1e9c4).box(0, 1.2, 3.5, 2.2, 0.5, 0.2, 0x3a3d36);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      this.turret = new THREE.Group();
      this.turret.position.set(0, 1.5, -0.2);
      const tm = new THREE.Mesh(new GeoAcc().box(0, 0.42, 0.25, 2.4, 0.78, 3.0, T.vehicle).box(0, 0.42, -1.5, 1.1, 0.62, 0.5, 0x3a3d36).box(0.6, 0.86, 0.5, 0.6, 0.12, 0.6, 0x3f4338).box(-0.7, 0.9, 0.9, 0.35, 0.2, 0.5, 0x3a3d36).box(-0.9, 1.3, 1.3, 0.05, 1.1, 0.05, dark).box(0, 0.42, 1.9, 2.0, 0.5, 0.5, 0x3f4338).build(), sharedMat);
      this.barrel = new THREE.Mesh(new GeoAcc().prim(UNIT.cyl, 0, 0, -2.3, 0.22, 4.6, 0.22, dark, Math.PI / 2, 0, 0, 0).prim(UNIT.cyl, 0, 0, -4.5, 0.34, 0.5, 0.34, 0x1b1c1d, Math.PI / 2, 0, 0, 0).prim(UNIT.cyl, 0, 0, -1.6, 0.32, 0.8, 0.32, 0x3a3d36, Math.PI / 2, 0, 0, 0).build(), sharedMat);
      this.barrel.position.set(0, 0.45, -1.5);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    } else if (v.type === 'heli') {
      const a = new GeoAcc();
      a.box(0, 1.65, -0.3, 2.2, 1.9, 4.6, T.vehicle).box(0, 1.35, -3.05, 1.9, 1.3, 1.1, T.vehicle).box(0, 2.05, -2.95, 1.7, 0.75, 1.0, glass, -0.55, 0, 0);
      a.box(0, 2.0, 3.7, 0.5, 0.5, 4.6, T.vehicle).box(0, 2.75, 5.75, 0.12, 1.5, 0.9, T.vehicle).box(0, 2.1, 5.6, 1.6, 0.08, 0.5, T.vehicle).box(0, 2.82, -0.2, 1.3, 0.5, 2.4, 0x3a3d36);
      a.prim(UNIT.cyl, 0, 3.15, -0.2, 0.2, 0.3, 0.2, dark);
      for (const sx of [-1, 1]) {
        a.box(sx * 1.05, 0.1, -0.3, 0.12, 0.12, 4.4, dark).box(sx * 1.05, 0.4, -1.5, 0.08, 0.6, 0.08, dark).box(sx * 1.05, 0.4, 0.9, 0.08, 0.6, 0.08, dark);
        a.box(sx * 1.11, 1.6, 0.2, 0.02, 1.3, 1.7, 0x191b1c).box(sx * 1.11, 2.3, -1.6, 0.02, 0.5, 0.8, glass).box(sx * 1.11, 0.95, -0.3, 0.02, 0.18, 4.2, T.accent);
      }
      this.body = new THREE.Mesh(a.build(), sharedMat);
      this.rotor = new THREE.Mesh(new GeoAcc().box(0, 0, 0, 0.3, 0.05, 11, 0x1e2022).box(0, 0, 0, 11, 0.05, 0.3, 0x1e2022).build(), sharedMat);
      this.rotor.position.set(0, 3.32, -0.2);
      this.tail = new THREE.Mesh(new GeoAcc().box(0, 0, 0, 0.04, 1.7, 0.16, 0x1e2022).box(0, 0, 0, 0.04, 0.16, 1.7, 0x1e2022).build(), sharedMat);
      this.tail.position.set(0.14, 2.8, 5.75);
      this.root.add(this.rotor, this.tail);
      this.parts.push(this.rotor, this.tail);
    } else if (v.type === 'boat') {
      const a = new GeoAcc(), hull = 0x4b5560;
      a.box(0, 0.3, 0.3, 2.5, 0.95, 6.0, hull).box(0, 0.3, -2.7, 1.77, 0.95, 1.77, hull, 0, Math.PI / 4, 0).box(0, 0.8, 0.1, 2.3, 0.06, 6.0, 0x6d7377);
      a.box(0, 1.4, 0.9, 1.7, 1.15, 1.9, T.vehicle).box(0, 1.6, -0.08, 1.5, 0.5, 0.06, glass).box(0, 2.0, 0.9, 1.9, 0.08, 2.1, 0x3a3d36).box(0, 2.6, 1.4, 0.05, 1.1, 0.05, dark);
      for (const sx of [-1, 1]) a.box(sx * 1.2, 1.05, 0.4, 0.05, 0.05, 5.2, dark).box(sx * 1.26, 0.55, 0.3, 0.02, 0.2, 5.2, T.accent);
      a.box(0, 0.45, 3.4, 0.7, 0.7, 0.5, 0x2a2b2a);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      this.turret = new THREE.Group();
      this.turret.position.set(0, 0.85, -1.7);
      const tm = new THREE.Mesh(new GeoAcc().box(0, 0.25, 0, 0.7, 0.5, 0.8, 0x3a3d36).box(0, 0.55, 0.35, 0.9, 0.5, 0.06, T.vehicle).build(), sharedMat);
      this.barrel = new THREE.Mesh(new GeoAcc().prim(UNIT.cyl, 0, 0, -0.8, 0.1, 1.6, 0.1, dark, Math.PI / 2, 0, 0, 0).build(), sharedMat);
      this.barrel.position.set(0, 0.45, -0.3);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    } else if (v.type === 'truck') {
      const a = new GeoAcc(), canvas = v.home.team === 0 ? 0x4f5a3f : 0x8c7b56;
      a.box(0, 0.78, 0.2, 2.3, 0.36, 6.4, 0x3a3d36);
      a.box(0, 1.6, -2.35, 2.3, 1.3, 1.7, T.vehicle).box(0, 1.2, -3.35, 2.2, 0.55, 0.5, T.vehicle).box(0, 2.0, -3.22, 2.0, 0.55, 0.06, glass, -0.12, 0, 0);
      a.box(0.75, 1.2, -3.62, 0.3, 0.2, 0.06, 0xf1e9c4).box(-0.75, 1.2, -3.62, 0.3, 0.2, 0.06, 0xf1e9c4).box(0, 0.75, -3.66, 2.4, 0.2, 0.12, dark);
      a.box(0, 1.1, 1.15, 2.4, 0.3, 4.3, T.vehicle).box(1.16, 1.75, 1.15, 0.08, 1.0, 4.3, T.vehicle).box(-1.16, 1.75, 1.15, 0.08, 1.0, 4.3, T.vehicle).box(0, 1.75, -0.98, 2.4, 1.0, 0.08, T.vehicle);
      a.box(0, 2.75, 1.15, 2.46, 0.08, 4.4, canvas).box(1.21, 2.5, 1.15, 0.04, 0.5, 4.4, canvas).box(-1.21, 2.5, 1.15, 0.04, 0.5, 4.4, canvas);
      for (const sx of [-0.6, 0, 0.6]) a.box(sx, 1.5, 1.6, 0.55, 0.5, 0.8, sx ? 0x4a5236 : 0x6b5a3a);
      a.box(1.21, 1.4, 1.15, 0.02, 0.2, 3.4, T.accent).box(-1.21, 1.4, 1.15, 0.02, 0.2, 3.4, T.accent);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      const wg = cached('wheelT', () => new GeoAcc().prim(UNIT.cyl, 0, 0, 0, 1.06, 0.4, 1.06, 0x1c1c1c, 0, 0, Math.PI / 2, 0).prim(UNIT.cyl6, 0, 0, 0, 0.46, 0.42, 0.46, 0x6a6c66, 0, 0, Math.PI / 2, 0).build());
      for (const z of [-2.5, 1.0, 2.4]) for (const x of [-1.2, 1.2]) this.addWheel(wg, x, 0.53, z);
    } else {
      const a = new GeoAcc();
      a.box(0, 1.2, 0.25, 2.9, 1.05, 5.5, T.vehicle).box(0, 0.72, 0, 2.5, 0.5, 5.6, 0x3a3d36);
      a.box(0, 1.08, -2.85, 2.9, 0.95, 1.3, T.vehicle, 0.55, 0, 0);
      a.box(0, 1.76, 1.6, 2.0, 0.1, 1.8, 0x3f4338).box(0.9, 1.78, -1.4, 0.6, 0.08, 0.6, 0x3f4338);
      a.box(1.46, 1.3, 0.2, 0.03, 0.22, 4.6, T.accent).box(-1.46, 1.3, 0.2, 0.03, 0.22, 4.6, T.accent);
      a.box(1.1, 1.25, -3.2, 0.3, 0.2, 0.08, 0xf1e9c4).box(-1.1, 1.25, -3.2, 0.3, 0.2, 0.08, 0xf1e9c4);
      a.box(0, 1.0, 3.04, 1.4, 0.9, 0.08, 0x3a3d36);
      for (const sx of [-1.5, 1.5]) a.box(sx, 1.05, 0.2, 0.08, 0.3, 5.2, 0x3a3d36);
      this.body = new THREE.Mesh(a.build(), sharedMat);
      const wg = cached('wheelA', () => new GeoAcc().prim(UNIT.cyl, 0, 0, 0, 1.14, 0.42, 1.14, 0x1c1c1c, 0, 0, Math.PI / 2, 0).prim(UNIT.cyl6, 0, 0, 0, 0.5, 0.44, 0.5, 0x6a6c66, 0, 0, Math.PI / 2, 0).build());
      for (const z of [-2.1, 0, 2.1]) for (const x of [-1.42, 1.42]) this.addWheel(wg, x, 0.57, z);
      this.turret = new THREE.Group();
      this.turret.position.set(0, 1.85, -0.3);
      const tg = new GeoAcc().box(0, 0.3, 0, 1.7, 0.56, 1.9, T.vehicle).box(0, 0.3, -1.0, 0.7, 0.42, 0.3, 0x3a3d36).box(0.5, 0.62, 0.3, 0.5, 0.1, 0.5, 0x3f4338).box(-0.6, 0.75, 0.5, 0.05, 0.9, 0.05, dark).build();
      const tm = new THREE.Mesh(tg, sharedMat);
      this.barrel = new THREE.Mesh(new GeoAcc().prim(UNIT.cyl, 0, 0, -1.4, 0.15, 2.7, 0.15, dark, Math.PI / 2, 0, 0, 0).prim(UNIT.cyl, 0, 0, -2.7, 0.24, 0.4, 0.24, 0x1b1c1d, Math.PI / 2, 0, 0, 0).build(), sharedMat);
      this.barrel.position.set(0, 0.3, -0.95);
      this.turret.add(tm, this.barrel);
      this.root.add(this.turret);
      this.parts.push(tm, this.barrel);
    }
    this.root.add(this.body);
    this.parts.push(this.body);
    for (const p of this.parts) { p.castShadow = true; p.receiveShadow = true; }
    // sprung mass rides on the chassis group
    for (const c of [...this.root.children]) if (!this.wheels.includes(c as THREE.Mesh)) this.chassis.add(c);
    this.root.add(this.chassis);
    if (v.type === 'tank') {
      // track cleats that run along the top and bottom of each track
      const tg = cached('treads', () => { const a = new GeoAcc(); for (let z = -3.6; z <= 3.61; z += 0.45) a.box(0, 0.045, z, 0.76, 0.07, 0.2, 0x1c1d1c).box(0, 1.06, z, 0.76, 0.06, 0.2, 0x1c1d1c); return a.build(); });
      for (const sx of [-1, 1]) { const t = new THREE.Mesh(tg, sharedMat); t.position.set(sx * 1.62, 0, 0); this.root.add(t); this.treads.push(t); this.parts.push(t); }
    }
    // lamps: glowing lenses switched on at night while crewed
    const L: Record<string, number[][]> = { rover: [[0.6, 0.86, -2.13], [-0.6, 0.86, -2.13]], atv: [[0.3, 0.9, -1.14], [-0.3, 0.9, -1.14]], medic: [[0.72, 1.15, -3.26], [-0.72, 1.15, -3.26]], tank: [[1.0, 1.2, -3.8], [-1.0, 1.2, -3.8]], truck: [[0.75, 1.2, -3.66], [-0.75, 1.2, -3.66]], apc: [[1.1, 1.25, -3.25], [-1.1, 1.25, -3.25]], heli: [[0, 0.9, -3.5]], boat: [[0, 2.1, -0.1]] };
    const lg = new GeoAcc();
    for (const [x, y, z] of L[v.type] ?? []) lg.box(x, y, z, 0.3, 0.2, 0.05, 0xffffff);
    const tailZ = v.spec.hz + 0.05;
    if (v.type !== 'heli' && v.type !== 'boat') for (const sx of [-1, 1]) lg.box(sx * (v.spec.hx - 0.25), 0.95, tailZ, 0.2, 0.12, 0.04, 0xff2a1a);
    this.lamps = new THREE.Mesh(lg.build(), lampMat);
    this.lamps.visible = false;
    this.chassis.add(this.lamps);
  }

  private addWheel(g: THREE.BufferGeometry, x: number, y: number, z: number) {
    const w = new THREE.Mesh(g, sharedMat);
    w.position.set(x, y, z);
    w.rotation.order = 'YXZ';
    w.castShadow = true;
    this.root.add(w);
    this.wheels.push(w);
    this.parts.push(w);
  }
}

/** Mirrors simulation entities into scene objects with procedural animation. */
export class EntityViews {
  private soldiers: SoldierView[] = [];
  private vehicles: VehicleView[] = [];
  private bags = new Map<number, THREE.Mesh>();
  private boxes = new Map<number, THREE.Mesh>();
  private extra = new Map<number, THREE.Mesh>();
  private nades: THREE.Mesh[] = [];
  private group = new THREE.Group();
  private t = 0;

  constructor(private scene: THREE.Scene, private m: Match, private flags: FlagView[], look: Look | null = null) {
    scene.add(this.group);
    for (const s of m.soldiers) {
      const v = new SoldierView(s, look && (s === m.player || m.squad.includes(s)) ? look : null);
      this.soldiers.push(v);
      this.group.add(v.root);
    }
    for (const veh of m.vehicles) {
      const v = new VehicleView(veh);
      const paint = look && veh.home.team === m.player.team ? cosmetic('vehicle', look.vehicle).colors : undefined;
      if (paint) v.root.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && me.material === sharedMat) me.geometry = recolor(me.geometry, paint, TEAMS[veh.home.team].vehicle); });
      this.vehicles.push(v);
      this.group.add(v.root);
    }
    const bagGeo = cached('bag', () => {
      const a = new GeoAcc();
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) a.box(-1 + i * 1.0 + (r ? 0 : 0.0), 0.22 + r * 0.46, 0, 0.98, 0.46, 0.7 - r * 0.1, (i + r) & 1 ? 0xb5a57a : 0xa39369, 0, (i - 1) * 0.03, 0);
      return a.build();
    });
    const ammoGeo = cached('ammo', () => new GeoAcc().box(0, 0.18, 0, 0.6, 0.36, 0.36, 0x4a5236).box(0, 0.37, 0, 0.62, 0.04, 0.38, 0x3a4129).box(0, 0.2, 0.185, 0.3, 0.12, 0.01, 0xd9b23a).build());
    m.ev.on('sandbagAdd', (b: Sandbag) => {
      const mesh = new THREE.Mesh(bagGeo, sharedMat);
      mesh.position.set(b.x, b.y - 0.1, b.z); mesh.rotation.y = b.yaw;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh); this.bags.set(b.id, mesh);
    });
    m.ev.on('sandbagRemove', (b: Sandbag) => { const x = this.bags.get(b.id); if (x) { this.group.remove(x); this.bags.delete(b.id); } });
    m.ev.on('ammoAdd', (b: AmmoBox) => {
      const mesh = new THREE.Mesh(ammoGeo, sharedMat);
      mesh.position.set(b.x, b.y, b.z); mesh.rotation.y = Math.random() * 3;
      mesh.castShadow = true;
      this.group.add(mesh); this.boxes.set(b.id, mesh);
    });
    m.ev.on('ammoRemove', (b: AmmoBox) => { const x = this.boxes.get(b.id); if (x) { this.group.remove(x); this.boxes.delete(b.id); } });
    m.ev.on('shot', (e: { s: Soldier }) => { const v = this.soldiers.find((q) => q.s === e.s); if (v) v.kick = 1; });
    const rallyGeo = cached('rally', () => new GeoAcc().box(0, 0.28, 0, 0.5, 0.56, 0.36, 0x4a5236).box(0, 0.6, 0.02, 0.44, 0.14, 0.3, 0x3a4129).box(0.2, 1.1, 0, 0.03, 1.6, 0.03, 0x8d9296).box(0.36, 1.72, 0, 0.3, 0.2, 0.02, 0x86e07f).box(-0.42, 0.12, 0.25, 0.3, 0.24, 0.3, 0x6b5a3a).build());
    m.ev.on('rallyAdd', (r: Rally) => {
      const mesh = new THREE.Mesh(rallyGeo, sharedMat);
      mesh.position.set(r.x, r.y, r.z); mesh.rotation.y = Math.random() * 6; mesh.castShadow = true;
      this.group.add(mesh); this.extra.set(r.id, mesh);
    });
    const fobGeo = (team: number) => cached('fob' + team, () => {
      const T = TEAMS[team], canvas = team === 0 ? 0x66704f : 0xa89668, a = new GeoAcc();
      // radio + crates (matches the collider), spawn tent, antenna, flag, two sandbag arcs
      a.box(0, 0.5, 0.6, 1.9, 1.0, 1.3, 0x4a5236).box(-0.4, 1.22, 0.6, 0.9, 0.44, 0.7, 0x6b5a3a).box(0.55, 1.14, 0.6, 0.6, 0.28, 0.5, 0x2c2f31).box(0.55, 1.3, 0.38, 0.4, 0.04, 0.04, 0xd9b23a);
      a.box(0.8, 2.6, 0.6, 0.04, 2.7, 0.04, 0x8d9296).box(0.8, 3.9, 0.6, 0.5, 0.03, 0.03, 0x8d9296);
      a.box(0, 1.25, 3.6, 3.6, 0.08, 3.2, canvas, 0, 0, 0.5).box(0, 1.25, 3.6, 3.6, 0.08, 3.2, canvas, 0, 0, -0.5);
      a.box(-1.55, 0.4, 3.6, 0.08, 0.8, 3.2, canvas).box(1.55, 0.4, 3.6, 0.08, 0.8, 3.2, canvas).box(0, 1.05, 5.2, 0.06, 2.1, 0.06, 0x5a4a32).box(0, 1.05, 2.0, 0.06, 2.1, 0.06, 0x5a4a32);
      a.box(-2.2, 2.0, 0.2, 0.06, 4.0, 0.06, 0x8d9296).box(-1.75, 3.6, 0.2, 0.85, 0.55, 0.03, T.accent);
      for (const sx of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
        const lx = -1 + i, c = Math.cos(sx * -0.35), sn = Math.sin(sx * -0.35);
        a.box(sx * 2.6 + lx * c, 0.22 + r * 0.46, -2.4 - lx * sn, 0.98, 0.46, 0.7 - r * 0.1, (i + r) & 1 ? 0xb5a57a : 0xa39369, 0, sx * -0.35, 0);
      }
      return a.build();
    });
    m.ev.on('fobAdd', (f: Fob) => {
      const mesh = new THREE.Mesh(fobGeo(f.team), sharedMat);
      mesh.position.set(f.x, f.y - 0.05, f.z); mesh.rotation.y = f.yaw; mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh); this.extra.set(f.id, mesh);
    });
    const drop = (e: { id: number }) => { const x = this.extra.get(e.id); if (x) { this.group.remove(x); this.extra.delete(e.id); } };
    m.ev.on('rallyRemove', drop);
    m.ev.on('fobRemove', drop);
    const ng = cached('nade', () => new GeoAcc().prim(UNIT.ico, 0, 0, 0, 0.16, 0.2, 0.16, 0x3d4a32).box(0, 0.12, 0, 0.05, 0.06, 0.05, 0x8d9296).build());
    for (let i = 0; i < 10; i++) { const n = new THREE.Mesh(ng, sharedMat); n.visible = false; this.group.add(n); this.nades.push(n); }
  }

  dispose() {
    this.scene.remove(this.group);
    // free GPU buffers; shared geometry re-uploads on next use
    this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
    for (const f of this.flags) { f.mat.color.set(0xd8d8d8); f.mesh.position.y = f.baseY + 3; }
  }

  private reviving = new Set<Soldier>();
  private night = false;
  private rigIn = { dt: 0, t: 0, lie: 0, prone: 0, crouch: 0, move: 0, kick: 0, reviving: false, ground: (x: number, z: number) => this.m.terrain.heightAt(x, z) };

  update(dt: number, cam: THREE.Camera) {
    const m = this.m;
    this.night = m.battle.time === 'night';
    this.t += dt;
    const cx = cam.position.x, cz = cam.position.z;
    this.reviving.clear();
    for (const q of m.soldiers) if (q.state === 'down' && q.reviver) this.reviving.add(q.reviver);
    for (const v of this.soldiers) {
      const s = v.s;
      const hide = s.isPlayer || !!s.vehicle || (s.state === 'dead' && s.deadT > 9) || s.spawnCount === 0;
      v.root.visible = !hide;
      if (hide) { if (s.state === 'alive') v.lie = 0; v.wasHidden = true; continue; }
      // stepping out of a vehicle or spawning: start low and rise
      if (v.wasHidden) { v.wasHidden = false; if (s.state === 'alive') v.crouchK = 1; }
      v.root.position.copy(s.pos);
      v.root.rotation.y = s.yaw;
      const d2 = (s.pos.x - cx) ** 2 + (s.pos.z - cz) ** 2;
      const far = d2 > 230 * 230;
      const near = d2 < RIG_RANGE * RIG_RANGE;
      if (v.rig) v.rig.root.visible = near;
      v.body.visible = !near;
      const down = s.state !== 'alive';
      v.lie = damp(v.lie, down ? 1 : 0, down ? 7 : 5, dt);
      v.proneK = damp(v.proneK, s.prone && !down ? 1 : 0, 6, dt);
      if (far && !down && v.lie < 0.01) continue;
      v.crouchK = damp(v.crouchK, s.crouch && !down ? 1 : 0, 10, dt);
      v.moveK = damp(v.moveK, down ? 0 : Math.min(1, s.speed / 4), 10, dt);
      v.kick = Math.max(0, v.kick - dt * 14);
      const ck = v.crouchK, lie = v.lie;
      const pk = v.proneK * (1 - lie);
      // prone: tip forward onto the chest (downed soldiers fall onto their back instead); leaning rolls the body
      v.body.rotation.x = lie * (Math.PI / 2 - 0.08) - pk * (Math.PI / 2 - 0.12);
      v.body.rotation.z = -s.lean * 0.22 * (1 - lie);
      v.body.position.y = -0.34 * ck * (1 - lie) + lie * 0.16 + pk * 0.2;
      v.body.position.z = pk * 0.7;
      if (s.state === 'dead' && s.deadT > 6) v.root.position.y -= (s.deadT - 6) * 0.25;
      if (near) {
        if (!v.rig) { v.rig = new SoldierRig(s, v.look); v.root.add(v.rig.root); }
        const I = this.rigIn;
        I.dt = dt; I.t = m.time; I.lie = lie; I.prone = v.proneK; I.crouch = ck; I.move = v.moveK; I.kick = v.kick; I.reviving = this.reviving.has(s);
        v.rig.update(s, I);
        continue;
      }
      const sw = Math.sin(s.walkPhase) * 0.8 * v.moveK;
      v.legL.rotation.x = sw + ck * 1.05 - lie * 0.15;
      v.legR.rotation.x = -sw - ck * 0.55 + lie * 0.2;
      v.torso.rotation.x = -(0.14 * ck + (s.sprinting ? 0.24 : 0) + Math.abs(sw) * 0.04) * (1 - lie);
      v.torso.position.y = 0.86 + Math.abs(Math.cos(s.walkPhase)) * 0.03 * v.moveK;
      const sprint = s.sprinting && !down ? 1 : 0;
      v.arms.rotation.x = down ? -0.9 * lie : pk > 0.5 ? Math.PI / 2 - 0.2 + s.pitch : s.climbing ? 1.2 + Math.sin(s.pos.y * 4) * 0.3 : s.pitch * (1 - sprint) - sprint * 0.55 + v.kick * 0.04 - v.torso.rotation.x;
      v.arms.rotation.y = sprint * 0.5 + (down ? 0.6 * lie : 0);
      v.arms.position.z = v.kick * 0.03;
      if (down && s.state === 'down') v.torso.rotation.z = Math.sin(this.t * 3 + s.id) * 0.04;
    }
    for (const vv of this.vehicles) {
      const v = vv.v;
      vv.root.position.copy(v.pos);
      vv.root.rotation.set(v.pitch, v.yaw, v.roll);
      // suspension: the hull squats under acceleration, dives under braking and leans out of turns
      const acc = dt > 0 ? (v.speed - vv.lastSpeed) / dt : 0;
      vv.lastSpeed = v.speed;
      const ground = v.type !== 'heli' && v.type !== 'boat', soft = v.type === 'tank' || v.type === 'apc' ? 0.5 : 1;
      vv.sag = damp(vv.sag, v.alive && ground ? Math.max(-1, Math.min(1, acc / 14)) * 0.045 * soft : 0, 6, dt);
      vv.lean = damp(vv.lean, v.alive && ground ? Math.max(-1, Math.min(1, v.steer * v.speed / 12)) * 0.05 * soft : 0, 5, dt);
      vv.bob += Math.abs(v.speed) * dt * 1.3;
      const rough = v.alive && ground ? Math.min(1, Math.abs(v.speed) / 10) : 0;
      vv.chassis.rotation.set(vv.sag + Math.sin(vv.bob * 1.7) * 0.006 * rough, 0, vv.lean + Math.sin(vv.bob) * 0.008 * rough);
      vv.chassis.position.y = Math.sin(vv.bob * 2.3) * 0.012 * rough + (v.type === 'boat' && v.alive ? Math.sin(this.t * 1.6 + v.id) * 0.05 : 0);
      if (v.type === 'boat' && v.alive) vv.chassis.rotation.set(Math.sin(this.t * 1.1 + v.id) * 0.02 - Math.min(0.08, Math.abs(v.speed) * 0.006), 0, Math.sin(this.t * 0.9 + v.id * 2) * 0.03 - v.steer * Math.min(1, Math.abs(v.speed) / 8) * 0.12);
      for (const t of vv.treads) t.position.z = ((v.wheelSpin * 0.5) % 0.45 + 0.45) % 0.45 - 0.225;
      if (vv.lamps) vv.lamps.visible = v.alive && this.night && !!v.seats.some((q) => q);
      if (vv.rotor) { vv.rotor.rotation.y = v.rotor; vv.tail!.rotation.x = v.rotor * 1.7; }
      for (let i = 0; i < vv.wheels.length; i++) {
        const w = vv.wheels[i];
        w.rotation.x = -v.wheelSpin;
        if (i < 2) w.rotation.y = v.steer * 0.45;
      }
      if (vv.turret && vv.barrel) { vv.turret.rotation.y = v.turretYaw - v.yaw; vv.barrel.rotation.x = v.turretPitch - v.pitch * Math.cos(v.turretYaw - v.yaw); }
      if (vv.burnt === v.alive) {
        vv.burnt = !v.alive;
        for (const p of vv.parts) p.material = vv.burnt ? burntMat : sharedMat;
      }
    }
    for (let i = 0; i < this.nades.length; i++) {
      const g = m.grenades[i], n = this.nades[i];
      n.visible = !!g;
      if (g) { n.position.copy(g.pos); if (!g.rest) { n.rotation.x += dt * 9; n.rotation.z += dt * 6; } }
    }
    // objective flags: faction colour, raised by control
    for (let i = 0; i < m.objectives.length; i++) {
      const o = m.objectives[i], f = this.flags[o.defIdx];
      if (!f) continue;
      const k = Math.abs(o.control);
      const side = o.control < 0 ? 0 : 1;
      f.mat.color.set(k < 0.05 ? 0xd8d8d8 : TEAMS[side].accent);
      if (o.owner < 0 && k >= 0.05) f.mat.color.lerp(new THREE.Color(0xd8d8d8), 0.45);
      f.mesh.position.y = f.baseY + 2.6 + 4.6 * (o.owner >= 0 ? 1 : k);
      f.mesh.rotation.y = Math.sin(this.t * 2.2 + i) * 0.22;
      f.mesh.scale.x = 2.2 + Math.sin(this.t * 5 + i * 2) * 0.08;
    }
  }
}
