import type { Vector3 } from 'three/webgpu';
import type { Vehicle, VehicleType, Transport } from '../sim/Vehicle';
import type { VehicleMount } from '../sim/Mounts';

/** Rider root in the sprung chassis. The pelvis is about half a metre above this. */
export type Seat = Readonly<{ x: number; y: number; z: number; yaw: number; gunner?: boolean; swivel?: boolean }>;
const seat = (x: number, y: number, z: number, yaw = 0): Seat => ({ x, y, z, yaw });
const pair = (x: number, y: number, z: number, inward = false) => {
  const turn = inward ? Math.PI / 2 : 0;
  return [seat(-x,y,z,-turn), seat(x,y,z,turn)];
};
const station = (y: number, z: number): Seat => ({ x: 0, y, z, yaw: 0, gunner: true, swivel: true });
const gunnerSeats = new WeakMap<VehicleMount, Seat>();

const seats: Record<VehicleType | Exclude<Transport,'standard'> | 'ferry', Seat[]> = {
  truck: [...pair(.53,.98,-2.21), ...pair(.77,1.21,.38,true), ...pair(.77,1.21,2.31,true)],
  medic: [...pair(.53,.96,-1.8), ...pair(.74,.98,0,true), seat(-.74,.98,1.75,-Math.PI/2)],
  rover: [...pair(.45,.73,-.04), ...pair(.45,.73,1.01)],
  atv: [seat(0,.57,0), seat(0,.57,.66)],
  tank: [seat(-.78,1.18,-2.62), station(1.98,.32), seat(.42,1.52,2.6,Math.PI)],
  apc: [seat(-.69,1.39,-2.02), station(2.03,.02), ...pair(.86,1.48,2.12,true)],
  heli: [...pair(.51,.9,-1.94), ...pair(.73,.9,-.52,true), ...pair(.73,.9,.95,true)],
  boat: [seat(-.29,.88,.82), station(.89,-.83), ...pair(.75,.88,2.51,true)],
  sidecar: [seat(-.45,.47,.17), seat(.45,.27,.29)],
  recovery: [seat(-.71,.94,-1.39), seat(0,.94,-1.39), seat(.71,.94,-1.39)],
  amphibian: [...pair(.51,1.02,-.93), ...pair(.55,1.04,.28), ...pair(.55,1.04,1.43)],
  plane: [seat(0,1.22,-.61), seat(0,1.22,.68)],
  airship: [...pair(.53,1.03,-1.84), ...pair(.74,1.03,-.6,true), ...pair(.74,1.03,.62,true), ...pair(.74,1.03,1.84,true)],
  train: [...pair(.56,1.56,.96), ...pair(.83,1.56,2.11,true), ...pair(.83,1.56,3.28,true)],
  ferry: [seat(0,1.46,-3.06), ...pair(1.77,1.48,-2,true), ...pair(1.77,1.48,-.83,true),
    ...pair(1.77,1.48,.34,true), seat(-1.77,1.48,1.51,-Math.PI/2)],
};

export function seatLayout(v: Vehicle, i: number): Seat {
  const mount = i > 0 ? v.mountAt(i) : undefined;
  // A door gun turns above a fixed bench. Lay out the rider and the controls
  // from the same pivot as the moving model, including opposite sides of a cabin.
  if (mount?.kind === 'gun') {
    let result = gunnerSeats.get(mount);
    if (!result) {
      const { x, y, z, center } = mount;
      result = { ...seat(x + .51*Math.sin(center), y - .91, z + .51*Math.cos(center), center), gunner: true };
      gunnerSeats.set(mount, result);
    }
    return result;
  }
  return seats[v.freighter ? 'ferry' : v.variant === 'standard' ? v.type : v.variant][i];
}

/** Positions with a canopy close enough for long ears or antlers to touch. */
export function roofed(v: Vehicle, i: number): boolean {
  if (v.freighter) return false;
  switch (v.variant) {
    case 'airship': case 'recovery': return true;
    case 'plane': return i === 0;
    case 'amphibian': return i < 2;
    case 'standard': return v.type === 'heli' || v.type === 'medic' ||
      ((v.type === 'rover' || v.type === 'truck') && i < 2) ||
      (v.type === 'boat' && i === 0);
    default: return false;
  }
}

const pivots = { tank: { x: 0, z: -.2 }, apc: { x: 0, z: -.3 }, boat: { x: 0, z: -1.7 } };
export function gunnerPivot(v: Vehicle) {
  return v.type === 'tank' ? pivots.tank : v.type === 'apc' ? pivots.apc : pivots.boat;
}

/** Chassis-space seat root and yaw shared by the rider and the camera. */
export function seatTransform(v: Vehicle, i: number, out: Vector3, yaw=v.yaw): number {
  const seat = seatLayout(v,i);
  out.set(seat.x, seat.y, seat.z);
  if (!seat.swivel) return seat.yaw;
  const pivot = gunnerPivot(v), turn = v.turretYaw - yaw;
  const dx = seat.x - pivot.x, dz = seat.z - pivot.z, c = Math.cos(turn), sn = Math.sin(turn);
  out.x = pivot.x + dx*c + dz*sn;
  out.z = pivot.z - dx*sn + dz*c;
  return seat.yaw + turn;
}

/** One pivot and grip spacing for the cabin mesh, character IK and first-person paws. */
export const controlHub={height:.83,forward:.42,radius:.18};
export function usesBars(v:Vehicle){
  return v.type==='atv'||v.type==='heli'||v.variant==='sidecar'||v.variant==='plane';
}
export function controlTurn(v:Vehicle){
  return v.variant==='train'?0:(v.steer??0)*(usesBars(v)?.27:.33);
}
