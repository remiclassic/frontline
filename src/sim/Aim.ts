import type { Vector3 } from 'three/webgpu';
import type { Vehicle } from './Vehicle';
import { mechEye } from './MechBay';

export const GUN_RANGE = 450;
export const CANNON_RANGE = 420;

export function cannonOrigin(v: Vehicle, origin: Vector3) {
  origin.copy(v.pos);
  origin.y += v.mech ? mechEye(v) : v.spec.gun === 2 ? 1.95 : v.type === 'boat' ? 1.3 : 2.45;
  return v.mech ? 0 : v.spec.gun === 2 ? 4.9 : v.type === 'boat' ? 1.6 : 2.9;
}

/** Both the sight and the shot trace from the pivot. Only the flash starts
 * farther out, so even a wall inside that first segment stops the shot. */
export function cannonRay(v: Vehicle, origin: Vector3, dir: Vector3) {
  const cp = Math.cos(v.turretPitch);
  dir.set(-Math.sin(v.turretYaw) * cp, Math.sin(v.turretPitch), -Math.cos(v.turretYaw) * cp);
  return cannonOrigin(v, origin);
}
