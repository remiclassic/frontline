import { Euler, Vector3 } from 'three/webgpu';
import { angleDiff, clamp } from '../core/math';
import type { Vehicle } from './Vehicle';

/** The pivot lives in chassis space. Aim is in world space, just like the main turret. */
export interface VehicleMount {
  seat: number;
  kind: 'gun' | 'missile';
  label: string;
  x: number; y: number; z: number; length: number;
  center: number; arc: number; minPitch: number; maxPitch: number;
  yaw: number; pitch: number;
  range: number; capacity: number; ammo: number; cooldown: number; refill: number;
  side: number;
}

const left = Math.PI / 2, rear = Math.PI;
function station(seat: number, label: string, x: number, y: number, z: number, center: number, arc: number,
                 minPitch = -.54, maxPitch = .62, capacity = 180): VehicleMount {
  const pilot = seat === 0;
  return {
    seat, label, kind: pilot ? 'missile' : 'gun', x, y, z, length: pilot ? .97 : 1.08,
    center, arc, minPitch, maxPitch, yaw: center, pitch: 0,
    range: pilot ? 420 : 340, capacity, ammo: capacity, cooldown: 0, refill: 0, side: 1,
  };
}

function doors(x: number, y: number, z: number) {
  return [
    station(2, 'Left gunner', -x, y, z, left, 1.33, -1.32, .45, 240),
    station(3, 'Right gunner', x, y, z, -left, 1.33, -1.32, .45, 240),
  ];
}

/** Order here is also the player's seat cycle. The pilot keeps the forward launchers. */
export function vehicleMounts(v: Vehicle): VehicleMount[] {
  if (v.convoy) return [];
  if (v.freighter) return [station(7, 'Left gunner', -2.38, 2.39, 1.38, left, 1.35)];
  switch (v.variant === 'standard' ? v.type : v.variant) {
    case 'heli': return [
      station(0, 'Missiles', 1.98, .88, -2.18, 0, .60, -1.05, .42, 12),
      ...doors(1.23, 1.79, -.34),
    ];
    case 'plane': return [
      station(0, 'Missiles', 2.25, .76, -1.56, 0, .48, -.90, .45, 8),
      station(1, 'Rear gunner', 0, 2.13, 1.19, rear, 1.24, -.5),
    ];
    case 'airship': return doors(1.30, 1.94, -.65);
    case 'truck': return [station(2, 'Left gunner', -1.25, 2.12, .38, left, 1.4)];
    case 'rover': return [station(1, 'Front gunner', .45, 1.64, -.55, 0, 1, -.17)];
    case 'atv': return [station(1, 'Rear gunner', 0, 1.48, 1.17, rear, 1.34, -.54, .62, 120)];
    case 'medic': return [station(4, 'Rear gunner', -.74, 1.89, 2.72, rear, 1.25)];
    case 'train': return [station(4, 'Rear gunner', -.83, 2.47, 3.79, rear, 1.1)];
    case 'sidecar': return [station(1, 'Sidecar gunner', .45, 1.18, -.22, 0, 1.05, -.17, .62, 120)];
    case 'amphibian': return [station(1, 'Front gunner', .51, 1.93, -1.44, 0, .98)];
    case 'recovery': return [station(2, 'Front gunner', .71, 1.85, -1.90, 0, 1, -.17)];
    default: return []; // Warden, Bastion and Heron already have a primary turret.
  }
}

export function setMountAim(v: Vehicle, mount: VehicleMount, yaw: number, pitch: number) {
  const rest = v.yaw + mount.center;
  mount.yaw = rest + clamp(angleDiff(rest, yaw), -mount.arc, mount.arc);
  mount.pitch = clamp(pitch, mount.minPitch, mount.maxPitch);
}

const hull = new Euler(0, 0, 0, 'YXZ');
type HullPose = Pick<Vehicle, 'pos'|'yaw'|'pitch'|'roll'|'freighter'>;
export function mountPivot(v: HullPose, mount: VehicleMount, out: Vector3, side = 0) {
  return out.set(mount.kind === 'missile' ? side * mount.x : mount.x, mount.y, mount.z)
    .applyEuler(hull.set(v.freighter ? 0 : v.pitch, v.yaw, v.freighter ? 0 : v.roll)).add(v.pos);
}

/** Shared by the projected reticle and the simulation. Twin pods converge at the aim point. */
export function mountRay(v: HullPose, mount: VehicleMount, origin: Vector3, dir: Vector3, side = mount.side) {
  const cp = Math.cos(mount.pitch);
  dir.set(-Math.sin(mount.yaw) * cp, Math.sin(mount.pitch), -Math.cos(mount.yaw) * cp);
  mountPivot(v, mount, origin);
  if (mount.kind === 'missile') {
    dir.multiplyScalar(95).add(origin);
    mountPivot(v, mount, origin, side);
    dir.sub(origin).normalize();
  }
  origin.addScaledVector(dir, mount.length);
}
