import {combatArms} from './CombatArms';
import { attention } from './viewmodel/Handling';
import * as THREE from 'three/webgpu';
import { angleDiff, clamp, damp, lerp, smoothstep } from '../core/math';
import { FootPlacement } from './FootPlacement';
import { SwimStroke } from './SwimStroke';
import { ShoulderRoll } from './ShoulderRoll';
import { LibraryPose } from './creatures/LibraryPose';
import { arsenalItem } from '../core/Arsenal';
import { MeleePerformance } from './MeleePerformance';
import { WallPose } from './WallPose';
import { swimHead, swimLeg, swimTorso } from './SwimBody';
import { ToeJoint } from './ToeJoint';
import { InteractionPose } from './InteractionPose';
import { UpperBody } from './UpperBody';
import { BodyPoise, type MotionStyle } from './creatures/MotionStyle';
import type { Paw } from './creatures/Paw';
import { sampleFieldSignal } from '../warcamp/Emotes';
import { seatLayout } from './SeatLayout';
import { TEAMS, type ClassId, type TeamDef } from '../config';
import { GeoAcc, sharedMat } from '../world/Geo';
import { cosmetic, type Look } from '../core/Career';
import type { PaintedLook } from '../core/ArtisanLook';
import { PRONE_REACH, type Soldier } from '../sim/Soldier';
import type { Figure } from './creatures/Figure';

/**
 * Close-range soldier model: separate head, torso, two-segment arms and legs and a weapon, posed every frame
 * from the simulation state. Arms reach the weapon and legs reach the ground through two-bone IK, so every
 * stance (standing, crouched, prone, climbing, reloading, sprinting, reviving, wounded) comes from the same rig.
 * Soldiers further away use the cheaper four-piece model in Views.ts.
 */

const SKIN = [0xc99b76, 0x8a5e3f, 0xe0b48c, 0x6b4630];
const GUN = 0x26282a, STEEL = 0x1a1b1c, BOOT = 0x2a2622, BELT = 0x2c2a26;
const UP_ARM = 0.28, FORE = 0.27, THIGH = 0.44, SHIN = 0.46, HIP_Y = 0.88;

const cache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => GeoAcc) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make().build()));
  return g;
};
const dress = (team: number, look?: Look | null) => {
  const T = TEAMS[team], c = look ? cosmetic('uniform', look.uniform).colors : undefined;
  return c ? { ...T, uniform: c[0], gear: c[1] } : T;
};
const dark = (c: number, k: number) => (((((c >> 16) & 255) * k) | 0) << 16) | (((((c >> 8) & 255) * k) | 0) << 8) | (((c & 255) * k) | 0);

/** Faction insignia, worn on the chest or sleeve. */
function insignia(a: GeoAcc, kind: TeamDef['insignia'], accent: number) {
  const W = 0xe6e4da;
  if (kind === 'square') a.box(-0.12, 0.5, -0.14, 0.07, 0.07, 0.01, accent).box(-0.12, 0.5, -0.141, 0.035, 0.035, 0.01, W);
  else if (kind === 'chevron') a.box(-0.33, 0.4, -0.02, 0.012, 0.03, 0.1, W, 0.6, 0, 0).box(-0.33, 0.4, 0.06, 0.012, 0.03, 0.1, W, -0.6, 0, 0);
  else if (kind === 'diamond') a.box(-0.12, 0.5, -0.14, 0.06, 0.06, 0.01, accent, 0, 0, Math.PI / 4).box(-0.12, 0.5, -0.141, 0.028, 0.028, 0.01, W, 0, 0, Math.PI / 4);
  else if (kind === 'bars') a.box(0.08, 0.56, -0.13, 0.06, 0.018, 0.01, accent).box(-0.08, 0.56, -0.13, 0.06, 0.018, 0.01, accent).box(0.08, 0.535, -0.13, 0.06, 0.018, 0.01, accent).box(-0.08, 0.535, -0.13, 0.06, 0.018, 0.01, accent);
  else if (kind === 'ring') a.box(-0.33, 0.44, 0, 0.012, 0.08, 0.08, accent).box(-0.332, 0.44, 0, 0.012, 0.035, 0.035, W);
  else a.box(-0.33, 0.44, 0, 0.012, 0.1, 0.05, accent, 0, 0, 0).box(-0.332, 0.44, 0, 0.012, 0.08, 0.012, W);
}

/** What makes the faction readable at a distance: armour plates, a scarf, a smock, a greatcoat skirt, a padded vest or crossed webbing. */
function silhouette(a: GeoAcc, T: TeamDef, pouch: number) {
  if (T.torso === 'plates') a.box(0.27, 0.565, 0, 0.17, 0.05, 0.23, T.gear).box(-0.27, 0.565, 0, 0.17, 0.05, 0.23, T.gear).box(0, 0.53, 0.1, 0.3, 0.1, 0.06, T.gear);
  else if (T.torso === 'scarf') a.box(0, 0.575, 0, 0.25, 0.075, 0.25, dark(T.accent, 0.75)).box(0.06, 0.5, -0.135, 0.12, 0.1, 0.03, dark(T.accent, 0.75)).box(-0.21, 0.0, 0.0, 0.07, 0.2, 0.14, pouch);
  else if (T.torso === 'smock') a.box(0, -0.06, 0, 0.42, 0.14, 0.27, T.uniform).box(0, 0.56, 0.11, 0.3, 0.12, 0.08, T.uniform).box(0, 0.3, -0.14, 0.2, 0.12, 0.02, dark(T.uniform, 0.9));
  else if (T.torso === 'coat') a.box(0, -0.14, 0.01, 0.42, 0.26, 0.27, dark(T.uniform, 0.92)).box(0, 0.56, 0, 0.3, 0.08, 0.26, dark(T.uniform, 0.85)).box(0.13, 0.55, -0.12, 0.05, 0.03, 0.02, T.accent).box(-0.13, 0.55, -0.12, 0.05, 0.03, 0.02, T.accent);
  else if (T.torso === 'vest') a.box(0, 0.36, 0, 0.47, 0.36, 0.3, T.gear).box(0, 0.56, 0, 0.36, 0.06, 0.28, dark(T.gear, 0.85)).box(0.24, 0.5, 0, 0.06, 0.08, 0.24, T.gear).box(-0.24, 0.5, 0, 0.06, 0.08, 0.24, T.gear);
  else a.box(0, 0.38, -0.145, 0.05, 0.44, 0.02, T.gear, 0, 0, 0.55).box(0, 0.38, -0.146, 0.05, 0.44, 0.02, T.gear, 0, 0, -0.55).box(0, 0.38, 0.145, 0.05, 0.44, 0.02, T.gear, 0, 0, 0.55).box(-0.21, 0.0, 0.0, 0.07, 0.16, 0.14, pouch).box(0.21, 0.0, 0.0, 0.07, 0.16, 0.14, pouch);
}

/** The faction's own helmet, worn when the player has not picked other headgear. */
function factionHelmet(a: GeoAcc, T: TeamDef) {
  const c = T.helmetCol;
  if (T.helmet === 'brim') {
    // low helmet with a brim, ear protection and a mount on the brow
    a.box(0, 0.265, 0, 0.28, 0.13, 0.3, c).box(0, 0.205, -0.02, 0.31, 0.03, 0.35, dark(c, 0.9)).box(0, 0.33, 0, 0.2, 0.03, 0.22, c);
    a.box(0.13, 0.13, 0.02, 0.05, 0.1, 0.1, 0x2c2f31).box(-0.13, 0.13, 0.02, 0.05, 0.1, 0.1, 0x2c2f31).box(0, 0.28, -0.16, 0.06, 0.05, 0.03, 0x232527);
  } else if (T.helmet === 'ridged') {
    // tall ridged helmet with goggles pushed up and a neck cloth
    a.box(0, 0.275, 0.01, 0.25, 0.17, 0.27, c).box(0, 0.37, 0, 0.06, 0.05, 0.24, 0x5b4a33).box(0, 0.18, 0.13, 0.25, 0.14, 0.04, 0x6b5a3c);
    a.box(0, 0.3, -0.135, 0.2, 0.055, 0.03, 0x232527).box(0, 0.3, -0.15, 0.16, 0.035, 0.01, 0x6f8a9a);
  } else if (T.helmet === 'hood') {
    // smock hood pulled over a rounded helmet, snow goggles on the brow
    a.box(0, 0.27, 0.02, 0.29, 0.16, 0.3, c).box(0, 0.16, 0.05, 0.27, 0.2, 0.24, dark(c, 0.95)).box(0.14, 0.15, -0.02, 0.03, 0.22, 0.2, c).box(-0.14, 0.15, -0.02, 0.03, 0.22, 0.2, c);
    a.box(0, 0.25, -0.15, 0.22, 0.05, 0.03, 0x232527).box(0, 0.25, -0.165, 0.18, 0.03, 0.01, 0x9ec6d8);
  } else if (T.helmet === 'pot') {
    // round steel helmet with a wide flared rim and a chin strap
    a.box(0, 0.29, 0, 0.26, 0.14, 0.27, c).box(0, 0.36, 0, 0.18, 0.04, 0.19, c).box(0, 0.215, 0, 0.36, 0.025, 0.37, dark(c, 0.85));
    a.box(0.11, 0.1, -0.04, 0.012, 0.14, 0.012, 0x2a2826).box(-0.11, 0.1, -0.04, 0.012, 0.14, 0.012, 0x2a2826).box(0, 0.3, -0.135, 0.05, 0.05, 0.01, T.accent);
  } else if (T.helmet === 'cover') {
    // helmet under a sand cloth cover with scrim tufts and a band
    a.box(0, 0.27, 0, 0.29, 0.14, 0.31, c).box(0, 0.24, 0, 0.3, 0.025, 0.32, 0x3a3d36);
    for (const [x, z] of [[-0.08, -0.06], [0.07, 0.04], [-0.02, 0.1], [0.09, -0.09]]) a.box(x, 0.35, z, 0.06, 0.04, 0.05, dark(c, 0.8));
  } else {
    // wide floppy jungle hat with a band, worn over a light liner
    a.box(0, 0.27, 0, 0.24, 0.09, 0.26, c).box(0, 0.235, 0, 0.46, 0.02, 0.48, c).box(0, 0.255, 0, 0.25, 0.025, 0.27, T.gear).box(0.12, 0.29, -0.1, 0.04, 0.05, 0.01, T.accent);
  }
}

function torsoGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  const pack = look?.pack ?? 'standard';
  return cached(`T${TEAMS[team].faction}${cls}${skin}${look?.uniform ?? ''}${pack}`, () => {
    const T = dress(team, look), a = new GeoAcc(), pouch = dark(T.gear, 0.8);
    a.box(0, 0.02, 0, 0.36, 0.2, 0.22, T.uniform).box(0, 0.12, 0, 0.385, 0.07, 0.245, BELT);
    a.box(0.15, 0.08, -0.13, 0.09, 0.12, 0.06, pouch).box(-0.15, 0.08, -0.13, 0.09, 0.12, 0.06, pouch).box(0.2, 0.06, 0.02, 0.06, 0.14, 0.12, pouch);
    a.box(0, 0.23, 0, 0.33, 0.2, 0.2, T.uniform).box(0, 0.43, 0, 0.42, 0.26, 0.25, T.uniform);
    a.box(0, 0.38, -0.005, 0.44, 0.3, 0.275, T.gear);
    for (const x of [-0.11, 0, 0.11]) a.box(x, 0.3, -0.155, 0.085, 0.14, 0.045, pouch);
    a.box(0.25, 0.5, 0, 0.14, 0.12, 0.2, T.uniform).box(-0.25, 0.5, 0, 0.14, 0.12, 0.2, T.uniform);
    a.box(0.325, 0.47, 0, 0.02, 0.1, 0.12, T.accent).box(-0.325, 0.47, 0, 0.02, 0.1, 0.12, T.accent);
    insignia(a, T.insignia, T.accent);
    a.box(0, 0.58, 0, 0.1, 0.08, 0.1, SKIN[skin]);
    silhouette(a, T, pouch);
    if (pack === 'light') a.box(0, 0.4, 0.17, 0.4, 0.3, 0.06, T.gear).box(0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236).box(-0.16, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236);
    else if (pack === 'radio') a.box(0, 0.4, 0.23, 0.3, 0.42, 0.18, 0x3a4034).box(0.1, 0.78, 0.28, 0.015, 0.55, 0.015, STEEL).box(-0.08, 0.63, 0.25, 0.08, 0.05, 0.08, STEEL);
    else if (pack === 'ruck') a.box(0, 0.38, 0.27, 0.42, 0.56, 0.26, T.gear).box(0, 0.7, 0.27, 0.36, 0.12, 0.2, 0x4a5236).box(0, 0.1, 0.3, 0.4, 0.14, 0.14, 0x6b6a4a);
    else if (pack === 'aid') a.box(0, 0.38, 0.22, 0.36, 0.36, 0.17, 0xb9412f).box(0, 0.38, 0.31, 0.18, 0.06, 0.02, 0xe6e4da).box(0, 0.38, 0.31, 0.06, 0.18, 0.02, 0xe6e4da);
    else if (pack === 'tools') a.box(0, 0.44, 0.2, 0.4, 0.16, 0.14, 0x6b5a3c).box(0, 0.24, 0.2, 0.4, 0.16, 0.14, 0x5b4a33).box(0.24, 0.3, 0.2, 0.04, 0.5, 0.04, 0x77797a);
    else if (cls === 'support') a.box(0, 0.36, 0.25, 0.42, 0.5, 0.22, T.gear).box(0, 0.12, 0.27, 0.3, 0.16, 0.16, 0x4a5236).box(0, 0.66, 0.25, 0.34, 0.1, 0.16, 0x6b6a4a).box(0.05, 0.4, -0.15, 0.36, 0.05, 0.03, 0xb08d3c, 0, 0, 0.5);
    else if (cls === 'medic') a.box(0, 0.38, 0.22, 0.34, 0.4, 0.17, 0xe6e4da).box(0, 0.38, 0.31, 0.2, 0.07, 0.02, 0x3f9a55).box(0, 0.38, 0.31, 0.07, 0.2, 0.02, 0x3f9a55).box(-0.2, 0.1, 0.06, 0.1, 0.16, 0.16, 0xe6e4da);
    else if (cls === 'engineer') a.box(0, 0.36, 0.22, 0.36, 0.4, 0.17, T.gear).box(0.2, 0.34, 0.22, 0.05, 0.6, 0.05, 0x77797a).box(0.2, 0.66, 0.22, 0.12, 0.05, 0.16, 0x4a4d50).box(0, 0.13, 0.13, 0.4, 0.09, 0.08, 0xd9b23a);
    else if (cls === 'leader') a.box(0, 0.4, 0.23, 0.3, 0.42, 0.18, 0x3a4034).box(0.11, 0.82, 0.28, 0.015, 0.62, 0.015, STEEL).box(-0.08, 0.63, 0.25, 0.08, 0.05, 0.08, STEEL).box(0.1, 0.36, -0.16, 0.12, 0.07, 0.06, 0x232527);
    else if (cls === 'marksman') a.box(0, 0.4, 0.2, 0.3, 0.3, 0.12, T.gear).box(0, 0.6, 0.16, 0.5, 0.16, 0.2, dark(T.uniform, 0.8)).box(0.2, 0.44, 0.12, 0.14, 0.3, 0.2, dark(T.uniform, 0.8)).box(-0.2, 0.44, 0.12, 0.14, 0.3, 0.2, dark(T.uniform, 0.8));
    else if (cls === 'scout') a.box(0, 0.42, 0.17, 0.38, 0.22, 0.06, T.gear).box(0.14, 0.2, 0.19, 0.1, 0.12, 0.08, 0x4a5236).box(0, 0.34, -0.16, 0.14, 0.07, 0.07, 0x232527).box(0, 0.47, -0.15, 0.02, 0.2, 0.02, 0x232527);
    else if (cls === 'crewman') a.box(0, 0.4, -0.15, 0.36, 0.26, 0.05, 0x2c2f31).box(0.17, 0.12, 0.1, 0.1, 0.16, 0.14, 0x2c2f31).box(0, 0.52, 0.15, 0.3, 0.1, 0.05, 0x2c2f31);
    else a.box(0, 0.36, 0.22, 0.34, 0.42, 0.17, T.gear).box(0, 0.62, 0.22, 0.3, 0.1, 0.14, 0x6b6a4a).box(0.19, 0.3, 0.22, 0.06, 0.2, 0.1, pouch);
    return a;
  });
}

function headGeo(team: number, cls: ClassId, skin: number, look?: Look | null) {
  const helmet = look?.helmet ?? 'standard';
  return cached(`H${TEAMS[team].faction}${cls}${skin}${look?.uniform ?? ''}${helmet}`, () => {
    const T = dress(team, look), a = new GeoAcc();
    a.box(0, 0.13, 0, 0.2, 0.23, 0.22, SKIN[skin]).box(0, 0.16, -0.112, 0.15, 0.03, 0.01, 0x241f1b).box(0, 0.1, -0.12, 0.04, 0.06, 0.03, dark(SKIN[skin], 0.92));
    if (helmet === 'cap') a.box(0, 0.26, 0.01, 0.23, 0.07, 0.25, T.uniform).box(0, 0.24, -0.16, 0.2, 0.02, 0.12, T.uniform);
    else if (helmet === 'boonie') a.box(0, 0.27, 0, 0.23, 0.08, 0.25, T.uniform).box(0, 0.24, 0, 0.4, 0.02, 0.42, T.uniform);
    else if (helmet === 'beret') a.box(0.02, 0.27, 0, 0.27, 0.06, 0.28, T.accent).box(0.1, 0.25, 0.02, 0.14, 0.05, 0.24, T.accent).box(-0.07, 0.29, -0.12, 0.05, 0.05, 0.02, 0xd9b23a);
    else if (helmet === 'visor') a.box(0, 0.27, 0, 0.29, 0.15, 0.31, T.gear).box(0, 0.19, -0.14, 0.24, 0.08, 0.04, 0x2b3a44).box(0, 0.205, 0, 0.31, 0.03, 0.33, 0x232527);
    else factionHelmet(a, T);
    if (helmet === 'standard') {
      // role headgear: a headset for the leader, a veil for the marksman, a brimmed hat for the scout, a padded crew helmet for vehicle crews
      if (cls === 'leader') a.box(0.155, 0.16, 0, 0.03, 0.1, 0.1, 0x1b1c1d).box(0.13, 0.09, -0.09, 0.02, 0.02, 0.12, 0x1b1c1d).box(0, 0.345, 0, 0.3, 0.02, 0.04, 0x1b1c1d);
      else if (cls === 'marksman') a.box(0, 0.25, 0.1, 0.36, 0.2, 0.2, dark(T.uniform, 0.8)).box(0, 0.36, 0.02, 0.3, 0.05, 0.3, dark(T.uniform, 0.8));
      else if (cls === 'scout') a.box(0, 0.24, 0, 0.44, 0.02, 0.46, dark(T.uniform, 0.9)).box(0, 0.34, 0, 0.24, 0.04, 0.26, dark(T.uniform, 0.9));
      else if (cls === 'crewman') a.box(0, 0.28, 0.01, 0.3, 0.17, 0.32, 0x2c2f31).box(0.15, 0.14, 0.02, 0.06, 0.14, 0.14, 0x232527).box(-0.15, 0.14, 0.02, 0.06, 0.14, 0.14, 0x232527).box(0, 0.37, 0, 0.1, 0.03, 0.3, 0x3a3d40);
    }
    if (cls === 'engineer' && helmet === 'standard') a.box(0, 0.235, 0, 0.29, 0.035, 0.31, 0xd9b23a);
    if (cls === 'medic' && helmet === 'standard') a.box(0.142, 0.27, 0, 0.01, 0.07, 0.07, 0xe6e4da).box(-0.142, 0.27, 0, 0.01, 0.07, 0.07, 0xe6e4da);
    return a;
  });
}

const upperArmGeo = (team: number, look?: Look | null) => cached(`UA${TEAMS[team].faction}${look?.uniform ?? ''}`, () => {
  const T = dress(team, look);
  return new GeoAcc().box(0, -0.14, 0, 0.11, 0.3, 0.12, T.uniform).box(0, -0.26, 0.035, 0.1, 0.08, 0.06, T.gear);
});
const foreArmGeo = (team: number, skin: number, look?: Look | null) => cached(`FA${TEAMS[team].faction}${skin}${look?.uniform ?? ''}`, () => {
  const T = dress(team, look);
  return new GeoAcc().box(0, -0.12, 0, 0.095, 0.26, 0.1, T.uniform).box(0, -0.235, 0, 0.1, 0.03, 0.105, dark(T.uniform, 0.75)).box(0, -0.3, 0, 0.085, 0.1, 0.09, T.gloves ?? SKIN[skin]);
});
const thighGeo = (team: number, look?: Look | null) => cached(`TH${TEAMS[team].faction}${look?.uniform ?? ''}`, () => {
  const T = dress(team, look);
  return new GeoAcc().box(0, -0.21, 0, 0.17, 0.46, 0.2, T.uniform).box(0, -0.42, -0.085, 0.14, 0.1, 0.05, T.gear);
});
const shinGeo = (team: number, look?: Look | null) => cached(`SH${TEAMS[team].faction}${look?.uniform ?? ''}`, () => {
  const T = dress(team, look);
  return new GeoAcc().box(0, -0.18, 0, 0.14, 0.36, 0.16, T.uniform).box(0, -0.35, 0, 0.15, 0.15, 0.17, BOOT);
});
const bootGeo = () => cached('boot', () => new GeoAcc().box(0,.075,-.03,.16,.12,.27,BOOT).box(0,.0125,-.03,.165,.025,.28,0x191715));

// Class equipment and customized models have different lengths. Cache the
// centre of each front face in mesh space, before any animation is applied.
const flashPoints = new WeakMap<THREE.BufferGeometry,THREE.Vector3>();

/** Third-person weapon, grip at the origin, barrel along -Z. */
function gunGeo(cls: ClassId) {
  return cached(`G${cls}`, () => {
    const a = new GeoAcc();
    if (cls === 'support') {
      a.box(0, 0.04, -0.14, 0.065, 0.11, 0.5, GUN).box(0, 0.05, -0.5, 0.05, 0.06, 0.28, 0x3a3d40).box(0, 0.055, -0.82, 0.024, 0.024, 0.36, STEEL).box(0, 0.03, 0.24, 0.05, 0.11, 0.28, 0x5a4632);
      a.box(0, -0.09, -0.14, 0.13, 0.14, 0.15, 0x4a5236).box(0, -0.07, 0.03, 0.04, 0.12, 0.05, GUN).box(0.03, -0.1, -0.74, 0.014, 0.2, 0.014, STEEL, 0, 0, -0.3).box(-0.03, -0.1, -0.74, 0.014, 0.2, 0.014, STEEL, 0, 0, 0.3).box(0, 0.12, -0.12, 0.03, 0.04, 0.1, STEEL);
    } else if (cls === 'marksman') {
      // long barrel, wooden stock, telescopic sight
      a.box(0, 0.04, -0.1, 0.05, 0.095, 0.42, GUN).box(0, 0.045, -0.44, 0.042, 0.06, 0.3, 0x5a4632).box(0, 0.055, -0.82, 0.02, 0.02, 0.5, STEEL).box(0, 0.03, 0.26, 0.045, 0.11, 0.32, 0x5a4632);
      a.box(0, 0.135, -0.14, 0.045, 0.045, 0.3, 0x1b1c1d).box(0, 0.135, -0.3, 0.06, 0.06, 0.04, 0x1b1c1d).box(0, -0.08, -0.12, 0.03, 0.12, 0.07, STEEL).box(0, -0.07, 0.02, 0.04, 0.12, 0.05, GUN, 0.25, 0, 0);
    } else if (cls === 'scout') {
      // stubby automatic with a folding stock
      a.box(0, 0.04, -0.06, 0.05, 0.1, 0.26, GUN).box(0, 0.05, -0.26, 0.03, 0.03, 0.16, STEEL).box(0, 0.06, 0.16, 0.02, 0.02, 0.2, STEEL).box(0, -0.13, -0.04, 0.03, 0.22, 0.045, STEEL).box(0, -0.07, 0.04, 0.04, 0.12, 0.05, GUN, 0.25, 0, 0).box(0, 0.11, -0.06, 0.03, 0.035, 0.08, STEEL);
    } else if (cls === 'medic') {
      a.box(0, 0.04, -0.08, 0.05, 0.1, 0.32, 0x3d4a3a).box(0, 0.045, -0.3, 0.04, 0.055, 0.16, GUN).box(0, 0.05, -0.44, 0.02, 0.02, 0.14, STEEL).box(0, 0.035, 0.17, 0.03, 0.06, 0.2, GUN);
      a.box(0, -0.12, -0.1, 0.03, 0.2, 0.045, STEEL).box(0, -0.07, 0.02, 0.04, 0.12, 0.05, GUN).box(0, 0.11, -0.08, 0.03, 0.035, 0.08, STEEL);
    } else {
      const eng = cls === 'engineer' || cls === 'crewman';
      a.box(0, 0.04, -0.1, 0.05, 0.1, 0.4, GUN).box(0, 0.045, -0.4, 0.046, 0.068, eng ? 0.2 : 0.26, eng ? 0x3a3d40 : 0x4c5340).box(0, 0.055, eng ? -0.58 : -0.66, 0.022, 0.022, eng ? 0.18 : 0.28, STEEL).box(0, 0.055, eng ? -0.68 : -0.8, 0.03, 0.03, 0.05, STEEL);
      a.box(0, 0.03, 0.22, 0.045, 0.1, 0.26, eng ? GUN : 0x4c5340).box(0, -0.1, -0.12, 0.035, 0.17, 0.07, STEEL, -0.15, 0, 0).box(0, -0.07, 0.02, 0.04, 0.12, 0.05, GUN, 0.25, 0, 0).box(0, 0.115, -0.12, 0.03, 0.04, 0.09, STEEL).box(0, 0.1, -0.5, 0.012, 0.05, 0.012, STEEL);
    }
    return a;
  });
}

const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _u = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _f = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _t = new THREE.Vector3(), _t2 = new THREE.Vector3(), _pole = new THREE.Vector3();

/** Two-bone IK. `upper` hangs along its local -Y from its own position; `lower` is its child at (0, -a, 0). Both end up pointing so the chain's tip reaches `target` (in the space of upper's parent), bending towards `pole`. */
export function solveLimb(upper: THREE.Object3D, lower: THREE.Object3D, target: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) {
  _d.subVectors(target, upper.position);
  let L = _d.length();
  if (L < 1e-5) _d.set(0, -1, 0);
  else _d.multiplyScalar(1 / L);
  L = Math.min(a + b - 0.002, Math.max(Math.abs(a - b) + 0.02, L));
  const A = Math.acos(Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))));
  _n.crossVectors(_d, pole);
  if (_n.lengthSq() < 1e-6) _n.crossVectors(_d, Math.abs(_d.z)<.9 ? _p.set(0,0,-1) : _p.set(0,1,0));
  _n.normalize();
  _p.crossVectors(_n, _d);
  _u.copy(_d).multiplyScalar(Math.cos(A)).addScaledVector(_p, Math.sin(A));
  _y.copy(_u).negate();
  _z.crossVectors(_n, _y);
  _m.makeBasis(_n, _y, _z);
  upper.quaternion.setFromRotationMatrix(_m);
  _f.copy(_d).multiplyScalar(L).addScaledVector(_u, -a).multiplyScalar(1 / b);
  lower.rotation.set(Math.atan2(-_f.dot(_z), -_f.dot(_y)), 0, 0);
}

export interface RigInput {
  /** Render time since the last world tick for the local supply pose. */
  sampleOffset?:number;
  dt: number; t: number;
  /** 0 … 1 blends supplied by the owner (shared with the far model) */
  lie: number; prone: number; crouch: number; move: number; kick: number;
  /** another soldier is being revived by this one */
  reviving: boolean;
  /** Walkable surface under the sole on the actor's current floor. */
  ground: (x: number, z: number, referenceY?: number) => number;
  medium?: boolean;
  /** Consecutive replay frames carry slot indices instead of switch events. */
  playback?: boolean;
  /** Plan one arc over low stones. An optional footprint query catches
   * raised edges missed by the point probes. */
  paving?: boolean | ((x:number,z:number,yaw:number)=>number|undefined);
  patient?: Soldier;
  using?: boolean;
  /** Blend free movement into a held pose. Off-duty activities opt in. */
  poise?: number;
  aim?: number;
  obstruction?: number;
  seated?: number;
  /** Automatic transfers and the Skyfall deck hold the rider in a fixed stance. */
  onDeck?: boolean;
  /** Stable, mutable center of a walkable level surface in world coordinates. */
  platform?: THREE.Vector3;
  platformYaw?: number;
}

/** Body parts for the rig, each in the space described above (lets the woodland characters reuse this skeleton). */
export interface RigKit { torso: THREE.BufferGeometry; head: THREE.BufferGeometry; upperArm: THREE.BufferGeometry; foreArm: THREE.BufferGeometry; thigh: THREE.BufferGeometry; shin: THREE.BufferGeometry; boot: THREE.BufferGeometry; gun: THREE.BufferGeometry }

const ANKLE = .072;
const sole = new THREE.Quaternion(), toe = new THREE.Euler();
const bankFrame = new THREE.Quaternion(), bootAngle = new THREE.Quaternion();
const floorBoot = new THREE.Quaternion(), shinFrame=new THREE.Quaternion();
const upward=new THREE.Vector3(),heelUp=new THREE.Vector3();

/** The regular leg solve targets a sole. In a fall gravity can swing
 * the chain past the support plane. Project the two boot pieces against
 * that plane, then resolve the ankle, preserving the knee's bend plane
 * and the orientation of the shoe. No additional world raycasts. */
function floorBootPose(hips:THREE.Group,upper:THREE.Mesh,lower:THREE.Mesh,boot:THREE.Mesh,
                       toe:ToeJoint,thigh:number,calf:number){
  upward.set(0,1,0).applyQuaternion(_q.copy(hips.quaternion).invert());
  shinFrame.multiplyQuaternions(upper.quaternion,lower.quaternion);
  floorBoot.copy(shinFrame).multiply(boot.quaternion);
  heelUp.copy(upward).applyQuaternion(_q.copy(floorBoot).invert());
  _pole.copy(lower.position).applyQuaternion(upper.quaternion);
  _t.set(0,-calf,0).applyQuaternion(shinFrame).add(_pole).add(upper.position);
  const heel=_t.dot(upward)+hips.position.y-ANKLE*heelUp.y;
  let min=heel+lowPoint(boot,heelUp);
  if(toe.visible){
    const hinge=heel+toe.position.dot(heelUp);
    heelUp.applyQuaternion(_q.copy(toe.quaternion).invert());
    min=Math.min(min,hinge+lowPoint(toe,heelUp));
  }
  if(min>=0)return;
  _pole.addScaledVector(_t,-.5).addScaledVector(upper.position,.5);
  _t.addScaledVector(upward,-min);
  solveLimb(upper,lower,_t,thigh,calf,_pole);
  boot.quaternion.multiplyQuaternions(upper.quaternion,lower.quaternion).invert().multiply(floorBoot);
  boot.position.set(0,-ANKLE,0).applyQuaternion(boot.quaternion);
  boot.position.y-=calf;
}
function lowPoint(mesh:THREE.Mesh,v:THREE.Vector3){
  const geo=mesh.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const {min,max}=geo.boundingBox!;
  return v.x*(v.x<0?max.x:min.x)+v.y*(v.y<0?max.y:min.y)+v.z*(v.z<0?max.z:min.z);
}
const localUp=new THREE.Vector3();

/** A two-bone joint can swivel around the line between its endpoints.
 * Intersect that circle with a plane just above the ground, selecting
 * the outside solution for the knee or elbow on this side. */
function groundPole(start:THREE.Vector3,end:THREE.Vector3,a:number,b:number,side:number,rise:number,weight:number) {
  _d.subVectors(end,start);
  const len=_d.length();
  if(len<.001)return;
  _d.multiplyScalar(1/len);
  const along=(a*a-b*b+len*len)/(2*len);
  const radius=Math.sqrt(Math.max(0,a*a-along*along));
  _n.crossVectors(_d,localUp);
  const width=_n.length();
  if(width<.001)return;
  _n.multiplyScalar(1/width);
  _p.crossVectors(_n,_d);
  const y=clamp((rise-start.dot(localUp)-along*_d.dot(localUp))/Math.max(.001,radius*width),-.98,.98);
  _p.multiplyScalar(y).addScaledVector(_n,side*Math.sqrt(1-y*y));
  _pole.lerp(_p,weight*smoothstep(.06,.36,width));
}

/** Alternate opposite paws and boots. Indexing from the ladder base keeps
 * the same rung during pauses and when reversing the climb. */
function rung(s: Soldier, i: number, hand: boolean, height: number, out: THREE.Vector3, grip?:number[]) {
  const L=s.ladder, pitch=.34;
  const distance=s.pos.y-(L?.y0 ?? 0);
  const level=distance/pitch + (hand ? 1-i : i);
  const cycle=Math.floor(level*.5), phase=level*.5-cycle;
  const t=smoothstep(.52,1,phase), side=i ? 1 : -1;
  const row=2*cycle-(hand ? 1-i : i) + (hand ? Math.round((height+.67)/pitch) : 1);
  const y=Math.min((row+2*t)*pitch, L ? L.y1-L.y0 : Infinity);
  const depth=L ? (L.x-s.pos.x)*Math.sin(s.yaw)+(L.z-s.pos.z)*Math.cos(s.yaw) : 0;
  const pull=4*t*(1-t);
  if(grip)grip[i]=1-smoothstep(.02,.72,pull);
  // Leave room above the rung for the heel of the hand. The fingers
  // close over the far edge only once the palm has reached the bar.
  return out.set(side*(hand?.204:.125), y-distance+(hand?.036:.044),
    clamp(depth,-.22,.04) - (hand?.113:.014) + pull*(hand?.09:.12));
}

export class SoldierRig {
  private actionPose?:LibraryPose;
  private supplyPose?:LibraryPose;
  private meleePose?:MeleePerformance;
  protected readonly motionPose=new LibraryPose();
  protected motionWeight=0;
  private legBlend=Array.from({length:6},()=>new THREE.Quaternion());
  private legRelease=0;
  private legTargets=Array.from({length:3},()=>new THREE.Quaternion());
  private crouchBlend=0;
  protected crouchTrack=0;
  private readonly crouchArmFrame=new THREE.Quaternion();
  protected crouchArm(i:number,fore:number,weight:number){
    const upper=this.armU[i],lower=this.armL[i],side=this.motionPose.sides[i];
    this.crouchArmFrame.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
    side.arm(this.crouchArmFrame,upper.quaternion,lower.quaternion,weight);
    this.hand[i].set(0,-fore,0).applyQuaternion(lower.quaternion).add(lower.position)
      .applyQuaternion(upper.quaternion).add(upper.position);
  }
  private readonly crouchOffset=new THREE.Vector3();
  private readonly crouchChest=new THREE.Quaternion();
  root = new THREE.Group();
  protected hips = new THREE.Group();
  protected chestDepth=.2;
  protected packDepth=.2;
  protected elbowClearance = .053;
  protected spine = new THREE.Group();
  protected readonly upperBody:UpperBody;
  protected readonly paws:Paw[]=[];
  private readonly strokeArms=new SwimStroke();
  private readonly entryHands=[new THREE.Vector3(),new THREE.Vector3()];
  private readonly rungGrip=[0,0];
  protected head: THREE.Mesh;
  protected gun: THREE.Mesh;
  protected armU: THREE.Mesh[] = []; protected armL: THREE.Mesh[] = [];
  protected legU: THREE.Mesh[] = []; protected legL: THREE.Mesh[] = [];
  protected lastYaw = 0; protected ready = 1; protected sprintK = 0; protected reloadK = 0; protected climbK = 0; protected reviveK = 0;
  protected hand = [new THREE.Vector3(), new THREE.Vector3()];
  // Last resolved root XZ and smoothed pelvis height, in the support frame.
  private readonly previousHip=new THREE.Vector3(NaN,NaN,NaN);
  protected lateral=0;
  protected offDuty=false;
  protected readonly poise=new BodyPoise();
  motionStyle?:MotionStyle;
  protected travelForward=0;
  protected stepWeight=0;
  protected air=0; protected landing=0;
  protected kneeDrive=0; protected landBend=0;
  protected glide=0;
  private jumped=false;
  private inFlight=false;
  private relaunched=false;
  private launchDrive=0;
  private launchTwist=0;
  private readonly launchPelvis=new THREE.Vector3();
  private slideLead=0;
  private diveHold=0;
  private readonly launchChest=new THREE.Quaternion();
  private shoulderRoll?:ShoulderRoll;
  private wallPose?:WallPose;
  private rolling=false;
  private readonly launchRotation=[new THREE.Quaternion(),new THREE.Quaternion()];
  private readonly launchSole=[new THREE.Vector3(),new THREE.Vector3()];
  protected stance = 0;
  protected createFootPlacement() { return new FootPlacement(); }
  /** Activity-specific weight transfer, before either leg is solved. */
  protected posePelvis?():void;
  private readonly placement = this.createFootPlacement();
  readonly support = this.placement.support;
  /** Off-duty seating can substitute its own solved contacts for inspection. */
  get contacts():Array<{planted:boolean;world:THREE.Vector3;normal:THREE.Vector3}> {
    return this.support;
  }
  readonly boot: THREE.Mesh[] = [];
  readonly toes: ToeJoint[] = [];
  readonly interaction: InteractionPose;
  muzzleWorld(out:THREE.Vector3) {
    if (!this.root.visible || !this.gun.visible) return false;
    const geo=this.gun.geometry;
    let point=flashPoints.get(geo);
    if (!point) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      const z=geo.boundingBox!.min.z, vertices=geo.getAttribute('position');
      const face=new THREE.Box3();
      for (let i=0;i<vertices.count;i++) {
        if (vertices.getZ(i) <= z+.003) face.expandByPoint(out.fromBufferAttribute(vertices,i));
      }
      if (face.isEmpty()) return false;
      point=face.getCenter(new THREE.Vector3());
      flashPoints.set(geo,point);
    }
    this.gun.localToWorld(out.copy(point));
    return true;
  }
  private readonly ankles = [new THREE.Vector3(),new THREE.Vector3()];
  private readonly boards = [new THREE.Vector3(-.13,.048,-.415),new THREE.Vector3(.13,.048,-.415)];
  private seatHeight = .5;
  private shift = 0;
  private brace = 0;
  private bend = 0;
  private tilt = 0;
  private crawlPitch = 0;
  private crawlRoll = 0;
  private terrainRoll = 0;
  readonly crawlNormal = new THREE.Vector3(0,1,0);
  private collapse = 0;
  private tending = 0;
  protected liftK = 0;
  protected swimK = 0;
  protected saddleK = 0;
  protected cabinLean = 0;
  private swimPhase = 0;
  private swimDriveK = 0;
  private swimBlend = 0;
  private greeting = 0;
  private gestureTarget = new THREE.Vector3();
  protected foot = [new THREE.Vector3(), new THREE.Vector3()];

  /** Solved contacts for rendering and motion diagnostics. */
  get joints() {
    return { hips:this.hips, spine:this.spine, head:this.head, armU:this.armU, armL:this.armL,
      chest:this.upperBody.chest, neck:this.upperBody.neck, clavicles:this.upperBody.clavicles,
      paws:this.paws, item:this.gun,
      legU:this.legU, legL:this.legL, hands:this.hand, sprint:this.sprintK, reload:this.reloadK,
      climb:this.climbK, revive:this.reviveK, air:this.air, land:this.landBend, ready:this.ready };
  }

  constructor(s: Soldier, look: Look | null, kit?: RigKit, protected readonly figure?: Figure) {
    this.root.userData.celActor = true;
    this.interaction=new InteractionPose(look?cosmetic('camo',look.camo).colors:undefined,(look as PaintedLook|null)?.paints);
    const skin = s.id % SKIN.length, M = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, sharedMat); m.castShadow = true; return m; };
    this.spine.add(M(kit?.torso ?? torsoGeo(s.team, s.cls, skin, look)));
    this.head = M(kit?.head ?? headGeo(s.team, s.cls, skin, look));
    this.head.position.set(0, 0.6, 0);
    this.gun = M(kit?.gun ?? gunGeo(s.cls));
    this.gun.rotation.order = 'YXZ';
    this.gun.add(this.interaction.insert);
    this.spine.add(this.head, this.gun);
    this.hips.name='Pelvis';this.spine.name='Spine';this.head.name='Head';
    this.upperBody=new UpperBody(this.spine);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1;
      const u = M(kit?.upperArm ?? upperArmGeo(s.team, look)), l = M(kit?.foreArm ?? foreArmGeo(s.team, skin, look));
      u.position.set(sx * (figure?.shoulder ?? 0.25), 0.47 * (figure?.torso ?? 1), 0);
      l.position.set(0, -(figure?.arm ?? UP_ARM), 0);
      u.add(l); this.spine.add(u);
      this.armU.push(u); this.armL.push(l);
      const tu = M(kit?.thigh ?? thighGeo(s.team, look)), tl = M(kit?.shin ?? shinGeo(s.team, look));
      const boot = M(kit?.boot ?? bootGeo());
      tl.add(boot); this.boot.push(boot);
      this.toes.push(new ToeJoint(boot));
      tu.position.set(sx * (figure?.hip ?? 0.1), 0, 0); tl.position.set(0, -(figure?.thigh ?? THIGH), 0);
      tu.add(tl); this.hips.add(tu);
      this.legU.push(tu); this.legL.push(tl);
    }
    this.hips.add(this.spine);
    this.root.add(this.hips);
    this.lastYaw = s.yaw;
  }

  /** Reach both arms to `hand` (spine space). */
  protected solveArms(pk = 0, pull = 0, wall = 0, high = 0) {
    const a=this.figure?.arm??UP_ARM, b=this.figure?.fore??FORE+.02;
    const support=smoothstep(.14,.92,pk);
    if(support>0) {
      localUp.copy(this.crawlNormal).applyQuaternion(_q.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert());
    }
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1;
      // The chest tips forward in prone, so local -Z is now the ground.
      // Alternate the elbows around the fixed grips, with the elbow on the
      // wall side pulled in close instead of projecting through the wall.
      _pole.set(sx * (.7 + this.interaction.elbow - .54*Math.max(0,sx*wall)), -1, .35);
      if(this.interaction.relaxed[i])_pole.lerp(_t.set(sx*.32,-.43,1),this.interaction.relaxed[i]);
      // Open the upper arm when rolling onto the pack so the elbow
      // remains alongside the rib cage as the hand moves inward.
      if(this.hips.rotation.x>0 && this.interaction.reaction.lie>0)
        _pole.lerp(_t.set(sx*.12,-1,-.12),smoothstep(.13,.47,this.interaction.reaction.lie));
      if(pk>0)_pole.lerp(_t.set(sx, -.26-sx*pull*.51, -.67), pk);
      if(this.interaction.elbowLift[i])_pole.lerp(_t.set(sx*1.38,.32,-.23),this.interaction.elbowLift[i]);
      if(support>0) {
        const clearance=this.elbowClearance+Math.max(0,(this.figure?.shoulder??.25)-.245)*.8;
        const rise=clearance+.066*Math.max(0,-sx*pull)*(1-high)-this.hips.position.dot(this.crawlNormal);
        groundPole(this.armU[i].position,this.hand[i],a,b,sx,rise,support);
      }
      this.interaction.reaction.elbow(this.armU[i],this.hand[i],_pole);
      if(this.strokeArms.weight)_pole.lerp(this.strokeArms.pole[i],this.strokeArms.weight);
      solveLimb(this.armU[i], this.armL[i], this.hand[i], a,b, _pole);
    }
  }

  update(s: Soldier, I: RigInput) {
    const { dt, t } = I;
    const gait=s.gait;
    const dive=gait.mode==='combatDive'?gait.combatDive:0;
    const tuckRoll=gait.mode==='roll'?gait.roll:0;
    // Lead the prone transition with the shoulders in flight. Hands,
    // sight line and legs now share one blend on both sides of touchdown.
    // The stride clock is held during a dive. Reintroduce crawling after
    // that clock has selected the first supporting side on the ground.
    this.diveHold=dive?Math.max(dive,this.diveHold):Math.max(0,this.diveHold-dt/.17);
    if(this.diveHold)I={...I,prone:dive?Math.max(I.prone,smoothstep(.02,.48,gait.divePhase)):I.prone,
      move:I.move*(1-this.diveHold)};
    const down = s.state !== 'alive' || s.knockdownT > 0;
    const seated=!!s.vehicle && s.state!=='dead';
    const mount=s.state==='dead' ? 0 : I.seated ?? (seated ? 1 : 0);
    const gunner=s.vehicle && seatLayout(s.vehicle,s.seat)?.gunner;
    const station=gunner && s.vehicle ? s.vehicle.mountAt(s.seat) : undefined;
    const bearing=station && !down ? angleDiff(s.vehicle!.yaw+station.center,station.yaw) : 0;
    // A casualty folds over the bench during transport, then lies flat again on discharge.
    const reaction=this.interaction.reaction;
    const lie=reaction.posture(s,I,this.hips,this.spine,this.head,this.hand,this.foot)*(1-mount);
    const pk=I.prone*(1-lie)*(1-mount), ck=I.crouch*(1-lie)*(1-pk), mv=I.move;
    const bike = s.vehicle?.variant === 'sidecar';
    const quad = s.vehicle?.type === 'atv' && !bike;
    this.liftK=damp(this.liftK,s.dragging&&s.carrying&&!down?1:0,12,dt);
    const swimming=s.swimming&&!down&&!s.vehicle;
    this.swimBlend=clamp(this.swimBlend+(swimming?dt:-dt)/.32,0,1);
    this.swimK=smoothstep(0,1,this.swimBlend);
    this.saddleK=mount===1 ? 1 : damp(this.saddleK,mount,20,dt);
    const pace=gait.active ? gait.speed : mv*3.4;
    // Keep sculling when drifting sideways or backing away, and retain a
    // fraction of the crawl on a diagonal without changing the facing.
    const forwardSwim=gait.active ? Math.max(0,gait.forward) : 1;
    if(swimming)this.swimDriveK=damp(this.swimDriveK,smoothstep(.14,1.85,pace)*forwardSwim,5,dt);
    else if(!this.swimK)this.swimDriveK=0;
    // Coast the outgoing stroke while the feet reach for the bank.
    this.swimPhase=swimming&&gait.active ? gait.strokePhase : this.swimPhase+dt*(2.2+this.swimDriveK*2.6);
    const swimDrive=smoothstep(0,1,this.swimDriveK);
    const swimWeight=this.swimK*(1-Math.max(lie,mount,pk));
    const swimBeat=this.swimPhase+s.id;
    const greet=s.gestureUntil>t&&!down&&!s.vehicle&&!s.swimming&&!s.climbing&&!s.dragging;
    this.greeting=damp(this.greeting,greet?1:0,s.gesture==='tag'?35:15,dt);
    const flying=s.airborne&&!down&&!s.swimming&&!s.climbing&&!s.vehicle;
    const lifting=flying&&!this.inFlight;
    if(!flying)this.jumped=false;
    else if(gait.vy>0)this.jumped=true;
    if(gait.active)this.landing=gait.landing;
    else if(!flying&&this.inFlight&&!down&&!s.swimming&&!s.vehicle&&!s.climbing)this.landing=this.air;
    this.inFlight=flying;
    this.air=damp(this.air,flying?1:0,flying?12:25,dt);
    if(!gait.active)this.landing=damp(this.landing,0,10,dt);
    // Time the knee lift from push-off and the extension from measured
    // descent. Walking off a ledge should never play a powered takeoff.
    const jump=flying&&!s.vaulting;
    const chain=flying?gait.chainJump:0;
    const second=jump&&gait.relaunchTime<Infinity;
    const retuck=second&&!this.relaunched;
    this.relaunched=second;
    if(retuck)this.launchDrive=this.kneeDrive;
    const launchBlend=second?smoothstep(0,.155,gait.relaunchTime):smoothstep(0,.14,gait.airTime);
    // A scramble steps onto the top with almost no downward speed. Open
    // the tucked legs on the last pull instead of waiting for a fall.
    const extend=Math.max(this.glide,smoothstep(.7,4.95,-gait.vy),
      gait.scramblePhase<1?smoothstep(.58,.93,gait.scramblePhase):0);
    const kick=second?gait.relaunchLift*(1-extend):0;
    const driveKnee=jump&&this.jumped ? smoothstep(.015,.195,gait.airTime)*(1-extend)*(1-dive) : 0;
    this.kneeDrive=second?lerp(this.launchDrive,driveKnee,launchBlend):driveKnee;
    // Absorb momentum through the knees *after* contact, then spring back.
    this.landBend=this.landing*(gait.active ? .24+1.68*smoothstep(0,.083,gait.landingTime) : .58)*(1-dive);
    const dodge=gait.mode==='dodge'?gait.dodge:0;
    const slide=gait.mode==='slide'||tuckRoll?gait.slide:0;
    const skid=s.crouch?slide:0;
    if(gait.mode==='slide')this.slideLead=skid?gait.airLead:0;
    const sweep=dive*smoothstep(.02,.32,gait.divePhase)*(1-smoothstep(.36,.69,gait.divePhase));
    const catchStep=dodge*smoothstep(.43,.73,gait.dodgePhase);
    const drive=dodge-catchStep;
    const bank=(drive-.24*catchStep)*gait.dodgeSide;
    const cy=Math.cos(s.yaw),sy=Math.sin(s.yaw);
    this.lastYaw+=this.placement.carry(I,this.previousHip);
    const dx=s.pos.x-this.previousHip.x,dz=s.pos.z-this.previousHip.z,len=Math.hypot(dx,dz);
    this.previousHip.x=s.pos.x;this.previousHip.z=s.pos.z;
    // Use resolved travel in body space, ignoring teleports and preview poses.
    const travel=len>0.0001&&len<1.5&&mv>0.05&&!down&&!s.vehicle;
    const side=gait.active?gait.lateral:travel?(dx*cy-dz*sy)/len:0;
    this.lateral=damp(this.lateral,side,15,dt);
    const faceDown = s.id % 2 === 0;
    const sprint = s.sprinting && !down ? (gait.active?smoothstep(3.9,6.1,gait.speed):1) : 0;
    this.sprintK = damp(this.sprintK, sprint, 9, dt);
    this.reloadK = damp(this.reloadK, s.reloadT > 0 && !down ? 1 : 0, 9, dt);
    this.climbK = damp(this.climbK, s.climbing && !down ? 1 : 0, 10, dt);
    this.reviveK = damp(this.reviveK, I.reviving ? 1 : 0, 8, dt);
    this.tending = damp(this.tending, I.reviving && I.patient && !down && !seated ? 1 : 0, 8, dt);
    // weapon up while fighting, lowered when it has been quiet for a while
    const calm = !this.offDuty && t - s.lastShotT > 5 && t - s.lastHurtT > 5 && !s.isPlayer && !(I.aim??s.aimWeight);
    this.ready = damp(this.ready, calm ? 0 : 1, 4, dt);
    const dy = angleDiff(this.lastYaw,s.yaw); this.lastYaw = s.yaw;
    const turning = Math.min(1, Math.abs(dy) / Math.max(dt, 1e-3) / 2.5) * (1 - mv);

    const flat = Math.max(lie, pk), sk = this.sprintK;
    const shape = this.figure, thigh = shape?.thigh ?? THIGH, shin = shape?.shin ?? SHIN;
    const height = shape ? thigh + shin : HIP_Y, strideScale = height / HIP_Y;
    const wallMove=flying&&(gait.wallRun||gait.wallKick||gait.scramble)
      ? (this.wallPose??=new WallPose()).sample(s,height) : undefined;
    if(!wallMove)this.wallPose?.release();
    const spring = shape?.spring ?? 1, weight = shape?.roll ?? 0.035;
    const breath = Math.sin(t * (shape?.breath ?? 1.7) + s.id) * 0.012 * (1 - flat);
    // The original sole projected .032 beyond the nominal shin. Keep that
    // total length when both joints are straight.
    const calf = shin + .032 - ANKLE;
    const kneel = ck + this.reviveK * (1-ck);
    const onFloor = !flying && !seated && mount<.01 && !down && !s.swimming && !s.climbing &&
      lie < .09 && this.climbK < .06;
    const grounded=onFloor && pk<.09;
    const proneLeg=smoothstep(.09,.86,pk);
    const warp = !Number.isFinite(len) || len > Math.max(.62,dt*13);
    if(tuckRoll&&!this.rolling)this.launchChest.copy(this.spine.quaternion);
    this.rolling=!!tuckRoll;
    if(lifting||retuck) {
      // An air jump can reverse a full landing reach in one physics tick.
      // Blend from the actual pose, with the existing knee pivot removed.
      this.launchTwist=this.hips.rotation.y-(retuck?.15*this.launchDrive*gait.airLead:0);
      this.launchPelvis.copy(this.hips.position);
      this.launchChest.copy(this.spine.quaternion);
      for(let i=0;i<2;i++){
        this.launchRotation[i].copy(this.support[i].rotation);
        this.launchSole[i].copy(this.foot[i]);
      }
    }
    // Keep the outgoing sole targets through the transition. They are
    // only weight bearing until the knees take the load.
    if (onFloor && proneLeg<1) {
      this.placement.update(s,I,this.foot,(shape?.hip ?? .1)+.018,
        this.stance,kneel,sk,spring,warp,height);
    } else {
      this.placement.reset();
      for (let i=0; i<2; i++) {
        const f=this.foot[i], side=i ? 1 : -1;
        // Blend from the outgoing stride instead of snapping both heels
        // to a parallel standing pose on the first frame in water.
        if(swimming && !warp)continue;
        if(jump && gait.active) {
          const lead=side===gait.airLead;
          const tuck=this.kneeDrive;
          const float=this.air*(1-extend);
          // The second push throws the leading boot forward and gathers
          // the trailing heel under the seat before opening to land.
          const lift=lead ? .041*float+.356*tuck+.038*kick+.058*chain : .093*float+.16*tuck+.126*kick+.096*chain;
          const reach=lead ? -.127-.146*tuck-.118*kick-.097*chain : .075+.251*tuck-.132*kick+.089*chain;
          const crest=gait.scramblePhase<1;
          const travelling=crest?1:smoothstep(.15,2,gait.speed);
          const depth=lead ? .208 : -.092;
          // Unfold toward the actual direction of travel. A stationary
          // landing keeps a short stagger instead of swapping the feet.
          const lane=side*((shape?.hip??.1)+.027+.039*tuck+.047*gait.kick*float);
          const landingX=side*Math.max(.105,side*lane+side*depth*(crest?gait.wallSide:gait.lateral)*.65);
          const landingZ=lerp(.017+side*this.stance*1.22,-depth*(crest?gait.wallForward:gait.forward),travelling);
          // Carry the launch stride into the air before drawing the
          // trailing heel up. The leading foot unfolds first to land.
          f.copy(this.launchSole[i]).lerp(_t.set(lerp(lane,landingX,extend),
            lift*strideScale,lerp(reach*strideScale,landingZ,extend)),launchBlend);
          const pitch=lead ? -.15*float+.14*extend+.26*kick : -.22*float-.47*tuck-.15*kick;
          this.support[i].rotation.setFromEuler(toe.set(pitch,-side*(.08+.09*tuck),0))
            .slerp(this.launchRotation[i],1-launchBlend);
          wallMove?.foot(side,lead,f,this.support[i].rotation);
          continue;
        }
        f.set(side*((shape?.hip ?? .10)+.025),0,.02);
        if (seated || mount>0) {
          // Retain the last support during exit, when simulation ownership
          // has already returned to the infantry controller.
          const board = this.boards[i];
          if (seated) {
            if (bike && !s.seat) board.set(side*(.32+(shape?.hip ?? .1)*.35),.041,-.173);
            else if (quad) board.set(side*.42,.03,-.2);
            else {
              // Lower legs hang from the seat edge. Shorter riders lift their
              // heels rather than stretching the shin to touch the floor.
              // Cloudberry's two door seats have a raised footrest between the boots.
              const raised=gunner && s.vehicle?.variant==='airship';
              const soleY=Math.max(raised?.12:.035,.5-calf-ANKLE);
              const spread=(shape?.hip??.1)+.035;
              board.set(side*(raised?Math.max(.16,spread):spread),bike?.155:soleY,-thigh-.012);
            }
          }
          const u = smoothstep(i?.09:0,i?1:.91,mount);
          f.lerp(board,u);
          f.y += 4*u*(1-u)*(i?.065:.174);
        } else if (this.air>.001) {
          const tuck = s.vaulting ? .48 : .29 - smoothstep(.2,5,-gait.vy)*.12;
          f.y = this.air * (i ? .16 : tuck);
          f.z += this.air * (i ? .19 : -.23);
          if(chain)f.lerp(this.launchSole[i],1-launchBlend);
        } else if (this.climbK>.001) {
          f.lerp(rung(s,i,false,height,_t),this.climbK);
        }
      }
    }

    // A small hip turn lets the head lead. Undo most of it at the chest
    // so lateral travel never forces a change of aim.
    const twist = onFloor ? clamp(angleDiff(s.yaw,this.placement.facing),-1.16,1.16)*(1-proneLeg) :
      jump && gait.active ? this.launchTwist*(1-launchBlend) : 0;
    const ascent=this.placement.ascent;
    const phase=ascent.active?ascent.phase:s.walkPhase+ascent.phaseOffset*2*Math.PI;
    const wave = Math.sin(phase), push = Math.cos(phase);
    const crawl=pk*mv, pull=push*crawl;
    const peek=s.lean*(1-flat)*(1-mount);
    const brace=s.wallBrace*(1-flat)*(1-mount), wall=brace*s.wallSide;
    const high=smoothstep(.25,1.4,s.pitch)*(1-lie)*(1-mount)*(1-sk)*(1-this.swimK)*(1-this.climbK);
    // Follow the bank under the whole body, ignoring floor changes at
    // ledges. The sight line will be resolved independently of this frame.
    if(pk>.01 && !I.platform) {
      const {x,y,z}=s.pos;
      const rise=I.ground(x-.6*sy,z-.6*cy,y)-I.ground(x+.6*sy,z+.6*cy,y);
      const side=I.ground(x+.33*cy,z-.33*sy,y)-I.ground(x-.33*cy,z+.33*sy,y);
      const pitch=Math.abs(rise)<.62 ? Math.atan(rise/1.2) : 0;
      const roll=Math.abs(side)<.34 ? Math.atan(side/.66) : 0;
      this.crawlPitch=warp?pitch:damp(this.crawlPitch,pitch,18,dt);
      this.crawlRoll=warp?roll:damp(this.crawlRoll,roll,18,dt);
    } else this.crawlPitch=this.crawlRoll=0;
    const strideWeight = mv*(1-flat)*(1-this.air)*(1-this.swimK)*(1-this.climbK)*(1-this.saddleK)*(1-dodge)*(1-slide)*(1-tuckRoll);
    const run = smoothstep(1.9,5.8,gait.speed);
    // Slow walkers already transfer most of their weight before the upper
    // body reaches a running swing. Keep this envelope independent of mv.
    const walking=grounded&&!warp&&!gait.stairs&&!ascent.active&&gait.rate>0;
    const load=walking ? smoothstep(.08,1.24,gait.speed)*(1-kneel) : 0;
    this.stepWeight=warp?0:damp(this.stepWeight,load,load>this.stepWeight?12:19,dt);
    this.travelForward=damp(this.travelForward,walking?gait.forward:0,16,dt);
    const stepWeight=this.stepWeight*(1-flat)*(1-this.air)*(1-this.saddleK)*(1-this.swimK)*(1-this.climbK)*(1-dodge)*(1-slide);
    const progress=stepWeight*(1-.77*sk);
    const forward=this.travelForward;
    this.interaction.begin(s,I);
    const poise=this.poise;
    if(this.motionStyle){
      const layers=this.interaction.layers;
      const busy=Math.max(ck,pk,lie,mount,this.air,this.climbK,this.swimK,this.reviveK,this.liftK,
        this.greeting,dodge,slide,tuckRoll,Math.abs(peek),brace,high,this.reloadK,layers.aim,
        layers.wall,layers.look,layers.swap,layers.toss,layers.pickup);
      // Stair ascent owns the pelvis as soon as it finds the first tread.
      const free=grounded&&!I.onDeck&&!gait.stairs&&!ascent.active&&!s.dragging&&!s.draggedBy&&!I.using&&s.treatT<=0
        ? (I.poise??(this.offDuty?0:1))*(1-busy)*smoothstep(.17,.56,t-s.lastShotT) : 0;
      poise.sample(this.motionStyle,s.id,t,dt,warp||down||seated||!!I.onDeck,free,
        Math.max(smoothstep(.03,.43,mv),stepWeight),run,forward,this.lateral,wave,push);
    }
    // Reach the forward hip just before touchdown and let the rib cage
    // follow later. Counterturn is strongest in the unencumbered camp gait.
    const legTurn=lerp(push*.075*strideWeight, (.108*push-.018*wave)*forward,progress);
    const chestTurn=lerp(-push*.05*strideWeight,(-.093*push-.036*wave)*forward,progress*(this.offDuty||s.holstered?1:.29));
    // Keep the shoulders over the patient during the low part of the
    // dressing stroke. Tall rigs fold farther at the waist, with only a
    // small extra knee bend so the trailing knee clears the floor.
    const aidLean = this.tending * (.21 + .17*smoothstep(.65,.92,height));
    const hipDrop = (ck*.34 + this.reviveK*.373*(1-ck) + .04*this.tending) * strideScale;
    const bounce = (.024 + run*.016 + sk*.011) * strideWeight * (1-this.liftK*.6) * spring;
    const hx = lie * (faceDown ? -(Math.PI / 2 - .06) : Math.PI / 2 - .08) - pk*(Math.PI/2-.045);
    const support = (this.support[1].planted?1:0) - (this.support[0].planted?1:0);
    // Walking and pivoting both transfer weight onto the supporting leg.
    // The second filter lets the body settle after the controller brakes.
    const freeLegs=grounded?(1-flat)*(1-dodge)*(1-slide)*(1-tuckRoll)*(1-this.reviveK):0;
    const loading=freeLegs*(1-.5*kneel);
    this.brace = warp ? 0 : damp(this.brace,gait.brake*loading,25,dt);
    const balance=Math.max(strideWeight,.76*freeLegs);
    const restShift=Math.sin(t*(shape?.breath??1.7)*.51+s.id)*(.004+weight*.06)*(1-mv)*loading;
    // A continuous pass over the loaded foot avoids rocking between two
    // discrete support flags. Fall back to the locks for pivots and stops.
    const transfer=(wave*.95+push*.28)*(.029+weight*.15-.014*run);
    this.shift = damp(this.shift,lerp(support*balance*(.017+weight*.17),transfer,progress)+restShift,19,dt);
    const pivot=.15*(this.kneeDrive*gait.airLead-dodge*gait.dodgeSide);
    // Bank across the terrain as well as along it. Sample the supporting
    // normals in pelvis space so a lifted toe never tips the entire body.
    const a=this.support[0], b=this.support[1];
    const left=a.planted?1:0,right=b.planted?1:0;
    const gradeX=(a.normal.x*left+b.normal.x*right)*Math.cos(this.placement.facing)
      -(a.normal.z*left+b.normal.z*right)*Math.sin(this.placement.facing);
    const bankGoal=loading*clamp(-.35*gradeX/Math.max(1,left+right),-.126,.126);
    this.terrainRoll=warp?bankGoal:damp(this.terrainRoll,bankGoal,13,dt);
    const roll=lerp(wave*weight*strideWeight,(wave*.9-push*.29)*(.031+weight*.44),progress)+this.terrainRoll;
    this.hips.rotation.set(hx, twist + pivot + legTurn + .096*pull - sweep*.55*gait.travelSide + poise.hipYaw,
      -peek*.2 + roll - bank*.102 + poise.hipRoll, 'YXZ');
    if(pk>.01) {
      bankFrame.setFromEuler(_e.set(this.crawlPitch*pk,0,this.crawlRoll*pk));
      this.hips.quaternion.premultiply(bankFrame);
      this.crawlNormal.set(0,1,0).applyQuaternion(bankFrame);
    }
    // Cushion the first part of support, then rise as the free leg passes.
    // Short legs need more bend before heel strike, otherwise the geometric
    // reach limit visibly snaps the pelvis down on the contact frame.
    const pass=wave*.974-push*.226;
    // Sink into lateral reach before the outside boot lands. A short
    // shin otherwise straightens and snaps the hips down at contact.
    const short=1-smoothstep(.66,.9,height);
    const lateralFlex=this.lateral*this.lateral*(.011+.024*short);
    const flex=.052+.026*short+.034*run+lateralFlex;
    const rise=pass*pass*(.032+.016*run)*(.76+.24*spring);
    const compression=ascent.active?.057:lerp((.046+.045*run)*strideWeight-wave*wave*bounce,flex-rise,progress);
    // Absorb a stop more deeply than the softened idle knees.
    const brakeBend=.072+weight*.21+.061*poise.weight;
    let hipY = height - hipDrop - compression - height*poise.sink
      - (Math.max(.243*this.landBend,.274*slide)+.131*dodge+.136*catchStep
        + this.brace*brakeBend)*strideScale - .042*this.climbK;
    if (gait.mode==='takeoff') hipY -= .086*(1-this.air)*smoothstep(0,.047,gait.airTime);
    if (seated) this.seatHeight = bike && !s.seat ? .565 : .5;
    hipY += (this.seatHeight-hipY)*mount;

    // Drive the upper additive layers with resolved acceleration. A bounded
    // damped angular impulse settles during incapacitation and recovery.
    const airFree = (1-flat)*(1-this.air)*(1-this.swimK)*(1-this.saddleK)*(1-dodge);
    const slope = this.support[0].normal.z + this.support[1].normal.z;
    const cross = this.support[0].normal.x + this.support[1].normal.x;
    const grade = grounded ? (cy*slope + sy*cross)*.5 : 0;
    this.bend = damp(this.bend,clamp(gait.accelForward*.006 + grade*.18,-.15,.16)*airFree,20,dt);
    this.tilt = damp(this.tilt,clamp(gait.accelSide*.005-gait.turnRate*.012*mv,-.14,.14)*airFree,16,dt);
    this.collapse=(faceDown?.108:-.108)*lie-.16*reaction.bank;
    const lean = (.1*ck + sk*.24*(1-dodge) + run*.07 + mv*.05 + this.reviveK*.5 + aidLean + this.climbK*.1) * (1-flat);
    this.spine.rotation.set(-lean+breath-this.bend, -twist - pivot - legTurn + chestTurn + (1-this.ready)*.12*(1-flat),
      -this.tilt-progress*(.018*wave+.009*push), 'YXZ');
    this.spine.rotation.x+=poise.pitch;
    this.spine.rotation.y+=poise.chestYaw-poise.hipYaw;
    this.spine.rotation.z+=poise.chestRoll-poise.hipRoll;
    this.spine.rotation.x-=this.landBend*.3+this.brace*.062+this.air*(s.vaulting?.29:.045)+this.kneeDrive*(.255-.16*sk)
      + .21*dodge + .163*drive*gait.dodgeForward - .097*kick
      + .12*gait.dive+.09*slide;
    // Push through the forearms to look up, counter-rotate the rib cage
    // against the driving knee, and keep an elevated cheek off the ground.
    this.spine.rotation.x+=high*(.22-.149*pk)+pk*(.072+.011*Math.sin(t*2+s.id))-.055*brace;
    this.spine.rotation.y+=wall*.23+.045*wave*crawl;
    this.spine.rotation.z-=peek*.315+pull*.179;
    this.spine.rotation.z-=this.lateral*strideWeight*.088+bank*.343;
    this.spine.rotation.x-=this.liftK*.145;
    this.spine.rotation.z+=this.liftK*.072+this.collapse;
    if (shape) {
      const free = (1-flat)*(1-this.liftK)*(1-this.swimK)*(1-this.reviveK)*(1-this.climbK);
      this.spine.rotation.x += (shape.tilt*(1-mv) - (spring-1)*(.09*sk+.045*ck))*free;
      this.spine.rotation.z += (.035-weight)*turning*Math.sign(dy)*free;
    }
    if(seated){
      const lean=down?-.48:gunner?-.22:Math.min(-this.cabinLean,s.seat===0?-.17:-.045);
      this.spine.rotation.x=lerp(this.spine.rotation.x,lean+breath*.55,mount);
      if(shape&&!down&&s.seat===0&&!gunner&&!bike&&!quad&&!s.vehicle?.freighter){
        const driving=this.actionPose??=new LibraryPose();
        driving.read('Driving_Loop',t,dt);
        _e.setFromQuaternion(driving.chest);
        this.spine.rotation.x+=clamp(_e.x-lean,-.065,.065)*mount;
        this.spine.rotation.z+=clamp(_e.z,-.08,.08)*mount;
      }
      this.spine.rotation.y*=1-mount;
      // The hips stay on the cushion while the shoulders follow the gun.
      this.spine.rotation.y+=bearing*.32*mount;
    }
    this.spine.rotation.z+=Math.sin(t*2.6+s.id)*.05*reaction.guard*lie;
    this.spine.rotation.x+=reaction.twist*.169-.21*reaction.rising-.118*reaction.buckle;
    this.spine.rotation.y+=reaction.bank*.15+(faceDown?1:-1)*.19*reaction.rising;
    if(skid) {
      this.spine.rotation.x=lerp(this.spine.rotation.x,.24*gait.travelForward,skid);
      this.spine.rotation.z+=skid*(.29*gait.travelSide-.122*gait.airLead);
    }
    if(tuckRoll) {
      // A roll can interrupt a banked slide with a new travel direction.
      // Curl from the last visible rib cage, then open onto the new stance.
      if(gait.rollPhase<.5)this.spine.quaternion.copy(this.launchChest);
      this.spine.quaternion.slerp(_q.setFromEuler(_e.set(-.69,0,0)),tuckRoll);
    }
    // Launch from the compressed takeoff pose rather than instantly
    // extending the knees and chest on the first airborne frame.
    if(flying&&(chain||dive)){
      const ease=1-launchBlend;
      this.spine.rotation.x+=sweep*.13-chain*.114;
      this.spine.rotation.z-=.22*sweep*gait.travelSide+.147*chain*gait.travelSide;
      this.spine.quaternion.slerp(this.launchChest,ease);
      if(this.launchPelvis.y>0)hipY=lerp(hipY,this.launchPelvis.y,ease);
    }
    // Solve the reachable height analytically for each hip socket. Apply
    // weight shift and roll before computing the bound, never after IK.
    // The camera starts extending its prone offset on contact. The diver
    // is already stretched out, so ease into the resolved reach at rest.
    const retract=(PRONE_REACH-s.proneReach)*(1-dive);
    const across=this.shift+height*.082*poise.load, depth=height*.045*poise.load;
    this.hips.position.set(across*Math.cos(twist)+depth*Math.sin(twist)+peek*.178+.032*wall+wave*.038*crawl,0,
      pk*(.025+retract)-.023*pull*wave-across*Math.sin(twist)+depth*Math.cos(twist)+.13*this.climbK);
    hipY-=.046*brace;
    this.hips.position.x+=bank*.054;
    this.hips.position.x+=.043*skid*gait.airLead;
    this.hips.position.z+=.044*skid*gait.travelForward;
    this.hips.position.z-=(drive-catchStep)*gait.dodgeForward*.052;
    this.hips.position.x+=reaction.bank*.135;
    this.hips.position.z+=reaction.twist*.116;
    if(flying&&(chain||dive)){
      this.hips.position.x=lerp(this.launchPelvis.x,this.hips.position.x,launchBlend);
      this.hips.position.z=lerp(this.launchPelvis.z,this.hips.position.z,launchBlend);
    }
    hipY-=strideScale*(.164*reaction.buckle+.145*reaction.rising);
    if(grounded){
      hipY-=this.interaction.reaction.recoil(s,I,this.hips);
      this.posePelvis?.();
    }
    // The pack or front pockets bear the torso's weight on a fall.
    const restDepth=faceDown?this.chestDepth:this.packDepth;
    if(!grounded)this.hips.position.y=hipY*(1-flat)+flat*.2+lie*(restDepth-.2);
    reaction.inherit(this.hips,this.spine,this.foot,grounded);
    wallMove?.body(this.hips,this.spine);
    const motion=this.motionPose;
    motion.locomotion(s,t,dt,mv,swimBeat,swimDrive);
    // Use authored leg paths on level ground. Keep contact IK on stairs.
    const loaded=s.carrying||s.hauling;
    const stride=gait.mode==='walk'||gait.mode==='jog'||gait.mode==='run'||gait.mode==='sprint';
    const clear=shape&&!down&&!mount&&!s.draggedBy&&!s.climbing&&!s.prone;
    const direction=clear&&stride&&!loaded&&!s.dragging&&!gait.stairs&&!s.vaulting
      ? smoothstep(.65,3,gait.speed)*(1-smoothstep(.7,.99,gait.forward)) : 0;
    if(direction)motion.direction(s);
    const ledge=s.vaulting?Math.sin(Math.PI*s.vaultPhase):0;
    const special=clear?Math.max(ledge,gait.mode==='slide'?slide*.48:0,loaded&&stride?smoothstep(.1,1,gait.speed):0):0;
    const available=shape&&!down&&!mount&&!ascent.active&&!s.dragging&&!s.draggedBy&&!s.vaulting&&!s.climbing
      ? motion.weight*(1-flat)*(1-dodge)*(1-slide)*(1-tuckRoll)*(1-this.reviveK) : 0;
    const forwardClip=gait.active&&gait.speed>.25&&!flying ? smoothstep(.32,.92,gait.forward) : 1;
    const blend=this.motionWeight=available*forwardClip*(1-this.glide)*(gait.active?1:1-mv);
    // Both UAL crouch takes sit well behind the ankles. Move the hips
    // before foot IK and use the authored chest in actor space, so the
    // normal upright gait's additive lean limit doesn't flatten the pose.
    const crouching=gait.mode==='crouch'&&grounded&&!gait.stairs;
    if(crouching){
      this.crouchOffset.copy(motion.pelvis);
      this.crouchChest.copy(motion.chest);
    }
    // Hold the last crouch sample during uncrouch. The gait changes to
    // walk immediately, before the posture blend has finished.
    const upright=grounded&&!down&&!mount&&!slide&&!tuckRoll&&!ascent.active;
    this.crouchBlend=upright?damp(this.crouchBlend,crouching?blend:0,9,dt):0;
    const crouchPose=Math.min(ck,this.crouchBlend)*(1-Math.max(brace,high,Math.abs(peek)));
    const level=Math.abs((a.planted?a.world.y:a.nextHeight)-(b.planted?b.world.y:b.nextHeight));
    const follow=crouching&&motion.key==='Crouch_Fwd_Loop'&&!I.paving&&!I.onDeck
      ? smoothstep(.08,.45,gait.speed)*smoothstep(.997,.9999,Math.min(a.normal.y,b.normal.y))*
        (1-smoothstep(.025,.115,level)) : 0;
    const track=this.crouchTrack=Math.min(crouchPose,damp(this.crouchTrack,follow,10,dt));
    if(crouchPose){
      const size=height/.83;
      hipY=lerp(hipY,this.crouchOffset.y*size,crouchPose);
      this.hips.position.x=lerp(this.hips.position.x,this.crouchOffset.x*size,crouchPose);
      this.hips.position.z=lerp(this.hips.position.z,this.crouchOffset.z*size,crouchPose);
      this.hips.quaternion.slerp(motion.hipRotation,crouchPose);
    }
    const authored=Math.max(special,direction*.86);
    const poseLegs=!!special&&!!(ledge||gait.mode==='slide'&&slide);
    if(poseLegs)this.legRelease=.55;
    else this.legRelease=Math.max(0,this.legRelease-dt);
    if(special){
      _q.copy(this.hips.quaternion).invert().multiply(motion.chest);
      this.spine.quaternion.slerp(_q,special*(loaded?.42:.68));
    }
    if(shape&&((blend&&(grounded||jump))||(swimWeight>0&&swimWeight<1))){
      const torsoWeight=(this.offDuty||s.holstered) ? .84 : .36;
      const strength=(swimWeight>0?1-swimWeight:blend)*torsoWeight*(1-(I.aim??0))*(1-reaction.buckle);
      _q.copy(this.hips.quaternion).invert().multiply(motion.chest);
      // The game already supplies acceleration lean and terrain height.
      // Transfer chest counterturn without pitching the body a second time.
      _e.setFromQuaternion(_q);
      _e.x=clamp(_e.x,this.spine.rotation.x-.055,this.spine.rotation.x+.055);
      _e.y=clamp(_e.y,this.spine.rotation.y-.12,this.spine.rotation.y+.12);
      _e.z=clamp(_e.z,this.spine.rotation.z-.055,this.spine.rotation.z+.055);
      this.spine.quaternion.slerp(_q.setFromEuler(_e),strength);
    }
    if(crouchPose){
      _q.copy(this.hips.quaternion).invert().multiply(this.crouchChest);
      this.spine.quaternion.slerp(_q,crouchPose*(1-.5*(I.aim??0)));
    }
    // Item sockets and sight alignment own the final contact. Apply the
    // performance in chest space before the prop and both arms are solved.
    if(shape&&!this.offDuty&&grounded&&!s.holstered&&!down&&!tuckRoll){
      const layers=this.interaction.layers;
      // Engineer still holds the outgoing pistol until the stow ends.
      // Fade its chest pose with the same swap weight as the hands.
      const family=arsenalItem(s.slot.def.id)?.family;
      const stowingPistol=s.cls==='engineer' && this.interaction.mounts?.character==='otter' &&
        layers.heldSlot!==s.cur &&
        s.slots[layers.heldSlot]?.def.id==='pistol' && family!=='melee';
      const hit=t-s.impactAt;
      if(stowingPistol||s.slot.def.id==='pistol'||family==='pistol'||family==='melee'||layers.pickup||I.using||(hit>=0&&hit<.33)){
        const action=this.actionPose??=new LibraryPose();
        let amount=1;
        // Resupply can start and end while a pistol is aimed. Blend from
        // that live chest pose rather than dropping it at both edges.
        const supply=layers.pickup && s.cls==='engineer' && this.interaction.mounts?.character==='otter' &&
          s.slot.def.id==='pistol' && !I.using && !(hit>=0&&hit<.33);
        if(layers.pickup && !supply){
          action.read('PickUp_Table',layers.pickupTime(t+(I.sampleOffset??0))*25/30,dt);
          amount=layers.pickup;
        }else if(I.using)action.read('Interact',t,dt,true);
        else if(hit>=0&&hit<.33){
          action.read('Hit_Chest',hit,dt);
          amount=Math.sin(Math.PI*clamp(hit*3,0,1));
        }else if(family==='melee'){
          const melee=this.meleePose??=new MeleePerformance();
          melee.field(s.slot.def.id,t,t-s.lastShotT);
          action.chest.copy(melee.chest);
        }else if(s.reloadT>0)action.read('Pistol_Reload',(1-s.reloadT/s.slot.def.reload)*50/30,dt);
        else if(t-s.lastShotT<.63)action.read('Pistol_Shoot',t-s.lastShotT,dt);
        else if(s.aimWeight>.15)action.read(s.pitch>.38?'Pistol_Aim_Up':s.pitch<-.38?'Pistol_Aim_Down':'Pistol_Aim_Neutral',1,dt);
        else action.read('Pistol_Idle_Loop',t,dt);
        _q.copy(this.hips.quaternion).invert().multiply(action.chest);
        if(supply){
          const pickup=this.supplyPose??=new LibraryPose();
          pickup.read('PickUp_Table',layers.pickupTime(t+(I.sampleOffset??0))*25/30,dt);
          _q.slerp(sole.copy(this.hips.quaternion).invert().multiply(pickup.chest),layers.pickup);
        }
        const fade=stowingPistol?smoothstep(0,1,layers.swap):layers.swap;
        this.spine.quaternion.slerp(_q,amount*(1-fade)*.54);
      }
    }
    const age=t-s.lastShotT;
    const sword=s.swordStep&&s.swordId===s.slot.def.id&&!s.holstered&&!down&&!mount&&!s.dragging&&!s.vaulting&&!s.climbing;
    const period=sword?60/s.slot.def.rpm*(s.swordStep===3?1.25:1):1;
    const arc=sword&&age>=0&&age<period?Math.sin(Math.PI*age/period):0;
    const recoil=t-s.impactAt;
    if(shape&&!down&&!mount&&s.blast&&recoil>=0&&recoil<.72){
      const action=this.actionPose??=new LibraryPose();
      action.read('Hit_Knockback',recoil*25/21.6,dt);
      _q.copy(this.hips.quaternion).invert().multiply(action.chest);
      this.spine.quaternion.slerp(_q,.76*Math.sin(Math.PI*recoil/.72)*Math.min(1,Math.hypot(s.impactX,s.impactZ)));
    }else if(arc){
      const action=this.actionPose??=new LibraryPose();
      action.read(s.swordStep===1?'Sword_Regular_A':s.swordStep===2?'Sword_Regular_B':'Sword_Regular_C',
        age/period*[0,13,16,60][s.swordStep]/30,dt);
      _q.copy(this.hips.quaternion).invert().multiply(action.chest);
      this.spine.quaternion.slerp(_q,arc*.88);
    }
    const bodyPitch = lerp(hx,this.hips.rotation.x,crouchPose)+this.spine.rotation.x;
    let limit=Infinity;
    for (let i=0;i<2;i++) {
      const q=this.support[i], ankle=this.ankles[i];
      if(crouchPose&&crouching&&!I.paving&&q.normal.y>.997&&gait.speed>.08){
        // Keep the toe on its contact while the trailing heel rises.
        const toe=motion.sides[i].toe;
        const pitch=clamp(Math.atan2(-toe.y,-toe.z)-.535,0,1.12)*(crouchPose-track);
        const pivot=.18*height/.83;
        q.rotation.multiply(bootAngle.setFromAxisAngle(_t.set(1,0,0),-pitch));
        this.foot[i].y+=pivot*Math.sin(pitch);
        this.foot[i].z+=pivot*(Math.cos(pitch)-1);
      }
      ankle.set(0,ANKLE,0).applyQuaternion(q.rotation).add(this.foot[i]);
      if(authored&&!poseLegs&&grounded&&!q.planted&&gait.rate>0){
        const swing=.24*authored*Math.sin(Math.PI*q.progress)**2;
        const v=motion.sides[i].ankle;
        ankle.x+=clamp(v.x*height/.83-ankle.x,-.18,.18)*swing;
        ankle.z+=clamp(v.z*height/.83-ankle.z,-.16,.16)*swing;
        ankle.y+=clamp(v.y+.81,0,.27)*swing*.48;
      }
      if(blend&&grounded&&!q.planted&&gait.rate>0&&!I.paving&&!gait.stairs){
        // Retarget the free leg only. Fade exactly to the world-space
        // plant at either end, retaining terrain and stair clearance.
        const swing=blend*Math.sin(Math.PI*q.progress)**2;
        const source=motion.sides[i].ankle;
        const reach=.035+.24*crouchPose;
        const dz=clamp(source.z*height/.83+this.hips.position.z*crouchPose-ankle.z,-reach,reach)*swing;
        const dy=Math.min(.009,Math.max(0,source.y+.81)*height*.06)*swing;
        ankle.z+=dz;ankle.y+=dy;
        this.foot[i].z+=dz;this.foot[i].y+=dy;
        q.world.z+=dz*Math.cos(s.yaw);q.world.x+=dz*Math.sin(s.yaw);q.world.y+=dy;
      }
      if(blend&&jump&&!second&&!gait.wallRun&&!gait.wallKick&&!chain){
        const arc=blend*launchBlend*(1-extend);
        ankle.y+=clamp(motion.sides[i].ankle.y+.81,0,.4)*.12*arc;
        ankle.z+=clamp(motion.sides[i].ankle.z,-.35,.35)*.11*arc;
      }
      if (!grounded) continue;
      _t.copy(this.legU[i].position).applyQuaternion(this.hips.quaternion).add(this.hips.position);
      const x=ankle.x-_t.x, z=ankle.z-_t.z, reach=thigh+calf-.004;
      // During swing the flexed knee can lift the ankle instead of dragging
      // the whole torso down. Only a supporting foot sets the hard bound.
      const rise=Math.sqrt(Math.max(.001,reach*reach-x*x-z*z));
      if(q.planted) limit=Math.min(limit,ankle.y+rise-_t.y);
      else if(!ascent.active && q.nextHeight<s.pos.y-(gait.stairs?.055:.14)) {
        // Anticipate a lower tread before the first frame of support. This
        // removes the large downward correction that a hard clamp would cause.
        const descend = q.nextHeight-s.pos.y + height - .055;
        hipY += Math.min(0,descend-hipY)*smoothstep(.18,.95,q.progress);
      }
    }
    if (grounded) {
      const target = Math.min(s.pos.y+limit,(ascent.active?ascent.floor:s.pos.y)+hipY);
      const prior = this.previousHip.y;
      // Work in world height so a controller's step up does not teleport
      // the pelvis. Reachability takes priority on a step down.
      const rise = gait.stairs>0 ? (1.85 + .8*gait.speed)*dt : Infinity;
      if (warp || !Number.isFinite(prior)) this.previousHip.y=target;
      else if (ascent.active) {
        const travel=(1.85+gait.speed)*dt;
        this.previousHip.y=Math.min(s.pos.y+limit,clamp(target,prior-travel,prior+travel));
      } else {
        this.previousHip.y=!gait.stairs && Math.abs(prior-target)>.56 ? target :
          Math.min(s.pos.y+limit, prior+rise, damp(prior,target,gait.stairs>0?15:38,dt));
      }
      hipY=clamp(this.previousHip.y-s.pos.y,ascent.active?.13:.225,height+.29);
    } else this.previousHip.y=NaN;
    const clearance=clamp(this.chestDepth-.186,0,.068)-Math.max(0,.258-(shape?.shoulder??.25))*.16;
    if(grounded)this.hips.position.y=hipY*(1-flat)+flat*.2+lie*(restDepth-.2);
    this.hips.position.y+=pk*clearance+.012*wave*wave*crawl;
    _q.copy(this.hips.quaternion).invert();
    if(pk>.01)localUp.copy(this.crawlNormal).applyQuaternion(_q);
    for (let i=0;i<2;i++) {
      const sx=i ? 1 : -1;
      if (grounded && !this.support[i].planted) {
        // At toe-off on a tall step, an overextended chain would pull the
        // boot horizontally into the riser. Flex the knee and lift first.
        const ankle=this.ankles[i], reach=thigh+calf-.004;
        _t.copy(this.legU[i].position).applyQuaternion(this.hips.quaternion).add(this.hips.position);
        const x=ankle.x-_t.x, z=ankle.z-_t.z;
        const extra = _t.y - ankle.y - Math.sqrt(Math.max(.001,reach*reach-x*x-z*z));
        if (extra>0) {
          ankle.y+=extra;
          this.foot[i].y+=extra;
          this.support[i].world.y+=extra;
        }
      }
      _t.copy(this.ankles[i]).sub(this.hips.position).applyQuaternion(_q);
      // A new plant ends the distal blend, even while the chest is still
      // recovering from a crawl or landing. Otherwise the tip rotates away.
      const bearing=grounded && this.support[i].planted;
      if (!grounded && lie>.01) {
        const bent = lie * (i === (s.id >> 1) % 2 ? 1 : 0);
        const width=shape?.hip??.11;
        const heel=faceDown ? width-.123 : restDepth-.134+Math.max(0,.122-width);
        _t.lerp(_t2.set(sx*(.13+lie*.085), -(thigh+calf)*(.96-bent*.16),
          -.05+lie*heel),Math.min(1,lie*1.4));
      }
      // Bring one knee out and forward, then extend the leg on its power
      // stroke. Sideways travel opens the leading foot's lane.
      const draw=.5*(1+sx*push)*mv;
      if(proneLeg>0) {
        const width=(shape?.hip??.1)+.088+.121*draw+.079*Math.max(0,sx*this.lateral);
        const back=(thigh+calf)*(.95-.32*draw);
        const height=.147+.75*((shape?.hip??.1)-.08)+.024*draw;
        _t2.set(sx*width-.18*sweep*gait.travelSide,height+sweep*(.151+sx*.066),
          back+this.hips.position.z-.046*sweep).applyQuaternion(bankFrame);
        _t.lerp(_t2.sub(this.hips.position).applyQuaternion(_q),proneLeg);
      }
      _pole.set(sx*(quad || (bike&&!s.seat) ? .69 : .15+.24*dodge+.09*this.kneeDrive),.1,-1);
      _pole.x+=sx*.18*poise.rest-.12*poise.load;
      wallMove?.knee(sx,_pole);
      if((skid||chain)&&sx===-this.slideLead)_pole.x+=sx*.83*gait.slide;
      // With the knee facing the ground, open the hip to the side so
      // the lower leg can bend without pushing the knee into the floor.
      if(faceDown&&lie>0)_pole.lerp(_t2.set(sx,.1,-.19),lie);
      if(pk>.01) {
        _pole.lerp(_t2.set(sx,.1,-.21),pk);
        const rise=(shape?.hip??.1)+.033*draw-this.hips.position.dot(this.crawlNormal);
        groundPole(this.legU[i].position,_t,thigh,calf,-sx,rise,smoothstep(.17,.9,pk));
      }
      solveLimb(this.legU[i],this.legL[i],_t,thigh,calf,_pole);
      const shoe = this.boot[i];
      // The distal joint cancels the shin rotation while bearing weight.
      // Fold back toward the greave for a kick, crawl or fall.
      sole.copy(this.hips.quaternion).multiply(this.legU[i].quaternion).multiply(this.legL[i].quaternion).invert();
      shoe.quaternion.copy(sole).multiply(this.support[i].rotation);
      const fold = bearing || (jump && gait.active) ? 0 : grounded ? pk : Math.max(flat,this.air);
      if(pk>.01 && !bearing) {
        // Ankle stays above the toes as each boot rolls onto its edge.
        sole.multiply(bankFrame).multiply(bootAngle.setFromEuler(_e.set(-.61+.19*draw,-sx*(.74+.28*draw),0)));
        shoe.quaternion.slerp(sole,proneLeg);
      } else if(fold>.001) shoe.quaternion.slerp(sole.setFromEuler(toe.set(.12+sx*this.collapse,0,sx*lie*.18)),fold);
      if(swimWeight>0)swimLeg(this.legU[i],this.legL[i],shoe,sx,swimBeat,swimDrive,swimWeight);
      if(track)motion.sides[i].leg(this.hips.quaternion,this.legU[i].quaternion,
        this.legL[i].quaternion,shoe.quaternion,track);
      // Smooth only the offset from the solver, including interrupted slides.
      if(this.legRelease>0){
        const upper=this.legU[i].quaternion,lower=this.legL[i].quaternion;
        const target=this.legTargets;
        target[0].copy(upper);target[1].copy(lower);target[2].copy(shoe.quaternion);
        if(ledge)motion.sides[i].leg(this.hips.quaternion,target[0],target[1],target[2],special);
        for(let j=0;j<3;j++){
          const joint=j===0?upper:j===1?lower:shoe.quaternion;
          const offset=this.legBlend[i*3+j];
          if(warp)offset.identity();
          offset.rotateTowards(target[j].premultiply(bootAngle.copy(joint).invert()),dt*(tuckRoll?1.1:j===0?3:5));
          joint.multiply(offset);
        }
      }
      shoe.position.set(0,-ANKLE,0).applyQuaternion(shoe.quaternion);
      shoe.position.y -= calf;
      // Release the heel against a flexing forefoot. The toe straightens
      // before contact, so every vertex stays anchored in stance.
      const digit=this.toes[i], foot=this.support[i];
      if(digit.visible)digit.rotation.x=grounded&&!bearing ? Math.min(.33,Math.max(0,-foot.lift)*.56) : 0;
    }
    if(track){
      let floor=-Infinity;
      for(let i=0;i<2;i++){
        _t.copy(this.boot[i].position).applyQuaternion(this.legL[i].quaternion).add(this.legL[i].position)
          .applyQuaternion(this.legU[i].quaternion).add(this.legU[i].position).applyQuaternion(this.hips.quaternion);
        floor=Math.max(floor,.028-_t.y+.14*Math.max(0,-motion.sides[i].toe.y-.51));
      }
      this.hips.position.y=lerp(this.hips.position.y,Math.max(floor,motion.pelvis.y*height/.83),track);
    }
    // During the transfer the floor samples are targets only. Release
    // them after IK so neither the contact renderer nor the next stride
    // treats a boot still rolling onto its side as a planted sole.
    if(onFloor && ((!grounded && proneLeg<1) || swimWeight>0))this.placement.reset();
    if(swimWeight>0)swimTorso(this.hips,this.spine,shape?.torso??1,swimBeat,swimDrive,swimWeight);
    if(shape&&swimming&&gait.mode==='swim'){
      // The waterline and the six-beat kick are simulation constraints.
      // Read lateral sweep and ankle flex in the moving hip frame.
      for(let i=0;i<2;i++){
        const shoe=this.boot[i],leg=motion.sides[i];
        this.legU[i].rotateZ(clamp(leg.knee.x,-.13,.13)*swimWeight);
        shoe.rotateX(clamp(leg.toe.y,-.25,.25)*swimWeight*.48);
        shoe.position.set(0,-ANKLE,0).applyQuaternion(shoe.quaternion);
        shoe.position.y-=calf;
      }
    }

    // ---- weapon (spine space)
    const g = this.gun, rd = this.ready, rk = this.reloadK, cl = Math.max(this.climbK, this.reviveK);
    let gx = 0.13, gy = 0.36 - (1 - rd) * 0.1, gz = -0.27;
    let rx = s.pitch - bodyPitch - (1 - rd) * 0.55, ry = (1 - rd) * 0.5, rz = 0;
    // sprint: carried across the chest
    gx += sk * -0.05; gy += sk * -0.04; gz += sk * 0.04; rx = rx * (1 - sk) + 0.45 * sk; ry = ry * (1 - sk) + 0.95 * sk;
    // reload: tilt the weapon up and roll it towards the support hand
    rx += rk * 0.35; rz += rk * 0.5; gy += rk * 0.04;
    // In prone the spine's Y axis runs along the ground and Z points up.
    // Keep both grips within reach, even for the shortest characters.
    gx+=pk*.049;
    // Clear the otter muzzle when returning from a blade in prone.
    if(s.cls==='engineer' && this.interaction.mounts?.character==='otter' && s.slot.def.id==='rifle')gx+=pk*.092;
    gy+=pk*(.47*(shape?.torso??1)+.094-.36)+(.12-.061*pk)*high;
    gz+=pk*(.234+.043*high)-.032*high;
    if (lie > 0.02) { gx += lie * 0.42; gy += lie * -0.2; gz += lie * (faceDown ? -0.12 : 0.1); rx = rx * (1 - lie) + (faceDown ? 1.5 : -1.5) * lie; ry += lie * 1.2; }
    // slung on the back while climbing or treating a casualty
    if (cl > 0.01) { gx += (-0.13 - gx) * cl; gy += (0.34 - gy) * cl; gz += (0.2 - gz) * cl; rx = rx * (1 - cl) + 1.2 * cl; ry = ry * (1 - cl); rz = rz * (1 - cl) + 0.5 * cl; }
    gy-=I.kick*.035*pk;
    gz+=I.kick*.035*(1-pk); rx+=I.kick*.05;
    g.position.set(gx, gy, gz);
    g.scale.setScalar(1);
    g.rotation.set(rx, ry, rz);
    if(!this.offDuty&&poise.rest>.001){
      // Rest the arms diagonally against the chest. Both paws will be
      // solved from the same moving prop after the clavicles are posed.
      const carry=poise.rest*rd;
      g.position.y-=.07*carry+.028*poise.load;
      g.rotation.x-=.225*carry+.145*poise.load;
      g.rotation.y+=.48*carry-.13*poise.load;
      g.rotation.z+=.145*poise.load;
    }
    const freeChest=(1-flat)*(1-mount)*(1-this.swimK)*(1-this.climbK)*(1-this.liftK);
    this.upperBody.poseShoulders(s,I,shape,this.armU,this.interaction.layers,sk,freeChest,this.offDuty,warp);
    this.upperBody.collar(this.spine.children[0] as THREE.Mesh);
    this.upperBody.neckOffset(this.head);
    this.upperBody.follow(g,freeChest*(1-rk)*(1-this.reviveK),sk);
    if(arc&&this.actionPose){
      const hand=this.actionPose.sides[1];
      const across=hand.upper.x+hand.lower.x;
      g.position.x=lerp(g.position.x,.18+.24*across,arc);
      g.position.y+=.18*(hand.upper.y+hand.lower.y)*arc;
      g.rotation.y-=across*.82*arc;
      g.rotation.x+=arc*(s.swordStep===3?.96:.38);
    }
    g.updateMatrix();

    // ---- hands
    const R = this.hand[1], Lh = this.hand[0];
    // Land sockets disappear on the first wet tick. Start the stroke at
    // the last displayed wrists instead of the pose of the hidden item.
    if(swimming&&!this.strokeArms.weight&&!warp){
      this.entryHands[0].copy(Lh);
      this.entryHands[1].copy(R);
    }
    R.set(0, -0.03, 0.02).applyMatrix4(g.matrix);
    Lh.set(0, 0.0, s.cls === 'medic' || s.cls === 'scout' ? -0.24 : -0.34).applyMatrix4(g.matrix);
    const reach=(shape?.arm??UP_ARM)+(shape?.fore??FORE+.02)-.005;
    if(s.holstered||this.interaction.layers.fromEmpty){
      // Animate from the clavicles down. The wrists arc opposite the
      // corresponding feet and the forearms fold as the walk becomes a run.
      const step=Math.max(strideWeight,stepWeight*.85),jog=step*run;
      const facing=gait.active?forward:1;
      const breath=Math.sin(t*(shape?.breath??1.7)+s.id)*(1-step);
      for(let i=0;i<2;i++){
        const side=i?1:-1,shoulder=this.armU[i].position;
        const swing=side*step*facing*(push-.13*wave);
        const upper=-.19-.21*jog+.034*breath-(.44+.31*jog+.1*sk)*swing;
        const bend=.66+.14*step+.59*jog+.1*sk+.37*ck+.15*side*wave*step-.2*swing;
        const a=shape?.arm??UP_ARM,b=reach-a;
        const hand=this.interaction.freeHands[i];
        hand.set(side*reach*(.145+.096*step+.28*this.air),-a*Math.cos(upper)-b*Math.cos(upper+bend),
          -a*Math.sin(upper)-b*Math.sin(upper+bend));
        if(pk)hand.lerp(_t.set(side*.032,.16+.12*side*wave*mv,-.25),pk);
        if(tuckRoll)hand.lerp(_t.set(-side*.19,.08,-.25),tuckRoll);
        hand.clampLength(0,reach).add(shoulder);
        motion.sides[i].reach(hand,shoulder,a,b,blend,.032);
        if(this.interaction.layers.fromSlot<0&&!s.treatT)this.hand[i].copy(hand);
      }
    }
    if (cl > 0.01) {
      const up = this.climbK >= this.reviveK;
      for (let i = 0; i < 2; i++) {
        const sx = i ? 1 : -1;
        if (up) {
          rung(s,i,true,height,_t,this.rungGrip).sub(this.hips.position).applyQuaternion(_q)
            .applyQuaternion(sole.copy(this.spine.quaternion).invert());
        }
        else {
          const press = Math.sin(t * (shape?.breath ?? 1.7) * 3 + i * 2);
          _t.set(sx * (shape?.hip ?? 0.13), 0.02 + press * 0.04, -0.5 * Math.sqrt(strideScale));
        }
        this.hand[i].lerp(_t, cl);
      }
    }
    if (lie > 0.02) {
      // wounded: one hand to the body, the other out; dead: both loose
      const guard=reaction.guard, brace=reaction.rising;
      _t.set(-.42-.154*brace,.34+.047*brace,faceDown?-.12-.106*brace:restDepth-.08+.04*brace);
      _t2.set(.44-.34*guard,.2+guard*(.08+Math.sin(t*2.6+s.id)*.03)+.055*reaction.care,
        faceDown?-.14+.035*guard:.1-.32*guard);
      Lh.lerp(_t, lie); R.lerp(_t2, lie);
    }
    g.visible=!seated&&mount<.08&&!s.swimming&&this.swimK<.09&&this.liftK<0.45&&!s.draggedBy&&lie<.5;
    if(seated && down){
      for(let i=0;i<2;i++) this.hand[i].lerp(_t.set(i?.16:-.16,.04,-.25),mount);
    } else if (this.liftK>0.01){
      Lh.lerp(_t.set(-0.32,0.55,0.13),this.liftK);
      R.lerp(_t.set(0.37,0.48,0.12),this.liftK);
    }
    this.interaction.apply(s,I,this.hips,this.spine,this.gun,this.hand,this.armU,reach,Math.max(rk,sk));
    wallMove?.grip(s,this.hips,this.spine,g,this.hand,this.interaction,shape?.shoulder??.25);
    // Apply the fading stroke after resolving dry-land contacts. This
    // allows the hands to finish their return while leaving the water.
    this.strokeArms.weight=!seated&&!down ? swimWeight : 0;
    if(swimming&&swimWeight<1){
      if(warp){this.entryHands[0].copy(Lh);this.entryHands[1].copy(R);}
      Lh.copy(this.entryHands[0]);R.copy(this.entryHands[1]);
    }
    if(this.strokeArms.weight)this.strokeArms.reach(this.hips,this.spine,this.armU,this.hand,
      reach,swimBeat,swimDrive);
    if(shape&&swimming&&gait.mode==='swim')for(let i=0;i<2;i++){
      // Retain the timed hand entry at the surface; drive the free elbow.
      this.strokeArms.pole[i].lerp(motion.sides[i].upper,.14*swimWeight);
    }
    if(shape&&s.state==='dead'&&!s.draggedBy&&!s.vehicle&&lie>0&&lie<1){
      const death=this.actionPose??=new LibraryPose();
      death.read('Death01',lie*2.4,dt);
      // Preserve the impact direction and hand the last contact to the
      // floor solver before either palm can go through the ground.
      const reachWeight=smoothstep(0,.28,lie)*(1-smoothstep(.54,.9,lie));
      for(let i=0;i<2;i++)death.sides[i].reach(this.hand[i],this.armU[i].position,shape.arm,shape.fore,reachWeight);
    }
    reaction.reach(this.hand);
    // Only the free paw leaves the grip during a signal. Blend back to
    // the *current* socket, even if the equipment changed mid-gesture.
    if(this.greeting>.001&&!down&&!mount&&this.swimK<.01&&!s.dragging){
      const remaining=Math.max(0,s.gestureUntil-t);
      if(s.gesture==='tag')this.gestureTarget.set(-.13,.42,-.23-.46*Math.sin(remaining*Math.PI/.38));
      else if(s.gesture==='startle'){
        this.gestureTarget.set(-.51,.68,-.1);
        R.lerp(_t2.set(.51,.68,-.1),this.greeting);
        this.interaction.release[1]=this.greeting;
      }else sampleFieldSignal(this.gestureTarget,shape,s.gesture,remaining);
      Lh.lerp(this.gestureTarget,this.greeting);
      this.interaction.release[0]=this.greeting;
    }
    this.solveArms(pk,pull,wall,high);
    if(!down&&!mount)combatArms(this,s,I);
    if(track&&shape&&s.holstered&&!this.greeting&&!s.treatT&&!I.using&&this.interaction.layers.fromSlot<0){
      for(let i=0;i<2;i++)if(!this.interaction.sockets[i])this.crouchArm(i,shape.fore,track);
    }
    if(!this.offDuty||mount>0||this.strokeArms.weight)for(let i=0;i<this.paws.length;i++){
      const paw=this.paws[i];
      paw.solve(this.armU[i],this.armL[i],g,this.interaction.sockets[i],this.interaction.release[i],dt,warp,lie);
      if(s.holstered&&blend&&!this.interaction.sockets[i]&&!this.greeting&&!s.treatT&&!I.using)
        paw.orient(motion.sides[i].wrist(this.armU[i].quaternion,this.armL[i].quaternion),blend);
      const climbing=this.climbK>.01&&this.climbK>=this.reviveK&&!mount&&!down;
      const press=this.interaction.press[i], grasp=this.interaction.grasp[i];
      if(climbing||press){
        // Keep both palms level in actor space as the shoulders turn.
        const grip=climbing?this.rungGrip[i]:0;
        _q.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert()
          .multiply(sole.setFromEuler(_e.set(climbing?.21-.15*grip:-.08,0,(i?1:-1)*Math.PI/2)));
        paw.place(_q,climbing?this.climbK:press,.06+.52*grip,.105+1.25*grip,
          .36+.62*grip,(climbing?.39:.76)*(1-grip));
      }else if(grasp)paw.grasp(grasp);
      if(this.strokeArms.weight)this.strokeArms.orient(i,this.armU[i],this.armL[i],paw);
      if(!i&&!mount&&this.greeting>.001)paw.gesture(s.gesture,this.greeting);
      if(i&&this.interaction.spin.spread)paw.flourish(this.interaction.spin.spread);
      paw.settle(this.strokeArms.weight>0||climbing||press>0||grasp>0,dt,warp);
    }

    // The wrist follows the pre-spin socket. Only the sidearm turns.
    this.interaction.spin.rotate(g);

    // ---- head: follows the aim, glances around when calm
    const look = (1 - rd) * Math.sin(t * 0.6 + s.id * 1.7) * (seated ? .067 : .5) * (1 - flat)*(1-this.air)*(1-dodge);
    _e.set((s.pitch - bodyPitch) * (1 - lie) * 0.85 + pk * 0.25 - this.reviveK * 0.2, look - this.spine.rotation.y - this.hips.rotation.y, 0);
    if (seated) {
      const steer=s.vehicle!.steer??0;
      const gaze=gunner ? station?.pitch ?? s.vehicle!.turretPitch : 0;
      _e.x=lerp(_e.x,down?-.27:clamp(gaze-bodyPitch,-.42,.56),mount);
      _e.y+=mount*(s.seat===0?steer*.14:gunner||down?bearing:.14*Math.sin(t*.75+s.id));
    }
    this.head.quaternion.setFromEuler(_e);
    if(crouchPose){
      _q.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert()
        .multiply(motion.headRotation).multiply(sole.setFromEuler(_e.set(s.pitch,0,0)));
      this.head.quaternion.slerp(_q,crouchPose*(1-(I.aim??0)));
    }
    const steady=Math.max(pk,Math.abs(peek),brace,high);
    if(steady>.001) {
      // Counter the entire bank and chest rotation. Subtracting only
      // Euler pitch produces a sideways look as a leaning actor looks up.
      _q.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert();
      _q.multiply(sole.setFromEuler(_e.set(s.pitch*(.82-.34*pk),0,-.17*peek)));
      this.head.quaternion.slerp(_q,steady);
    }
    if(grounded)this.head.rotateZ((this.tilt-roll)*.45-.68*poise.chestRoll);
    if(bank)this.head.rotateZ(bank*.235);
    wallMove?.gaze(this.head,this.hips,this.spine,s.pitch);
    if(faceDown&&lie>0)this.head.rotateY(lie*((s.id&2)?-.98:.98));
    if(swimWeight>0)swimHead(this.head,this.hips,this.spine,swimBeat,swimDrive,swimWeight,s.pitch);
    if(this.greeting>0.01)this.head.rotateX(Math.sin(t*6)*0.075*this.greeting);
    attention(this.head,s,this.interaction.layers.look,this.interaction.layers.inspectPhase,this.interaction.layers.reload);
    this.interaction.reaction.settle(s,I,this.armU,this.armL,this.legU,this.legL,this.head);
    if(tuckRoll){
      (this.shoulderRoll??=new ShoulderRoll()).apply(gait,this.hips,this.spine,this.head,
        this.legU,this.legL,this.boot,this.armU,this.armL,ANKLE,calf,this.packDepth,motion);
      for(const foot of this.support)foot.release();
    }
    if(lie>.001&&lie<.999&&!grounded&&!s.draggedBy&&!mount&&!I.medium)
      for(let i=0;i<2;i++)floorBootPose(this.hips,this.legU[i],this.legL[i],this.boot[i],this.toes[i],thigh,calf);
  }
}
