import { Euler, Mesh, Quaternion, Vector3, type Group } from 'three/webgpu';
import { GeoAcc, UNIT, sharedMat } from '../world/Geo';
import type { Vehicle } from '../sim/Vehicle';
import type { RidePose } from './RideMotion';
import { mountRay, type VehicleMount } from '../sim/Mounts';

const iron = 0x383639, bronze = 0x996237, brass = 0xe7ad58, dark = 0x201e23;
const forward = Math.PI / 2;

/** Bronze shroud, enamel cheeks and a recessed face to read at chase distance. */
function swivel(length: number, paint: number, accent: number) {
  const a = new GeoAcc();
  a.prim(UNIT.cyl,0,0,-length/2,.101,length,.101,iron,forward)
    .box(0,.015,-.152,.207,.183,.366,paint)
    .box(0,.109,-.15,.228,.036,.28,brass)
    .prim(UNIT.cyl,0,0,-.428,.171,.3,.171,bronze,forward);
  for (const z of [-.33,-.45,-.57]) {
    a.prim(UNIT.cyl,0,0,z,.203,.044,.203,brass,forward);
  }
  for (const s of [-1,1]) {
    a.box(s*.11,.013,-.163,.038,.122,.213,iron)
      .box(s*.135,.013,-.163,.019,.079,.079,accent,Math.PI/4)
      .prim(UNIT.cyl,s*.12,0,0,.119,.051,.119,brass,0,0,forward);
  }
  a.prim(UNIT.cyl,0,0,-length+.105,.153,.181,.153,iron,forward)
    .prim(UNIT.cyl,0,0,-length+.052,.181,.059,.181,brass,forward)
    .prim(UNIT.cyl,0,0,-length+.006,.119,.012,.119,dark,forward);
  return a.build();
}

/** Matching pair beneath the aircraft. A lit tip remains visible at low LOD. */
function pod(length: number, paint: number, accent: number) {
  const a = new GeoAcc();
  const nose = length-.23;
  a.prim(UNIT.cyl,0,0,(.42-nose)*.5,.364,nose+.42,.364,paint,forward)
    .prim(UNIT.cyl,0,0,.41,.326,.107,.326,iron,forward)
    .prim(UNIT.cyl,0,0,.47,.226,.02,.226,dark,forward)
    .prim(UNIT.cyl,0,0,-nose,.338,.076,.338,dark,forward)
    .prim(UNIT.cyl,0,0,-nose-.07,.238,.096,.238,0xffe7b0,forward)
    .prim(UNIT.cone,0,0,-length+.065,.236,.13,.236,0xe35b36,-forward);
  for (const z of [.32,-nose+.064]) a.prim(UNIT.cyl,0,0,z,.397,.098,.397,brass,forward);
  for (const s of [-1,1]) {
    a.box(s*.18,0,-.339,.043,.083,.412,accent)
      .box(s*.19,0,.234,.156,.043,.248,iron);
  }
  return a.build();
}

const angles = new Euler(0,0,0,'YXZ'), inverse = new Quaternion();
const origin = new Vector3(), direction = new Vector3();

/** All mounts inherit the vehicle's position. Cancel its tilt and suspension
 * for the aiming axis only, so the tip tracks the shot even during a bank. */
export class MountView {
  readonly pieces: Mesh[] = [];

  constructor(readonly seat: number, mount: VehicleMount, paint: number, accent: number) {
    const paired = mount.kind === 'missile';
    const geometry = (paired ? pod : swivel)(mount.length, paint, accent);
    for (const side of paired ? [-1,1] : [1]) {
      const piece = new Mesh(geometry, sharedMat);
      piece.position.set(mount.x*side, mount.y, mount.z);
      this.pieces.push(piece);
    }
  }

  sync(v: Vehicle, chassis: Group, time: number, pose: RidePose = v) {
    const mount = v.mountAt(this.seat);
    if (!mount) return;
    inverse.setFromEuler(angles.set(v.freighter ? 0 : pose.pitch, pose.yaw, v.freighter ? 0 : pose.roll))
      .multiply(chassis.quaternion).invert();
    const age = time - (v.seats[this.seat]?.lastShotT ?? -Infinity);
    const kick = mount.kind === 'gun' && age >= 0 && age < .12 ? (1-age/.12)**2 : 0;
    for (const piece of this.pieces) {
      if (mount.kind === 'missile') {
        mountRay(pose, mount, origin, direction, Math.sign(piece.position.x));
        angles.set(Math.asin(direction.y), Math.atan2(-direction.x,-direction.z), 0);
      } else {
        angles.set(mount.pitch, mount.yaw + (v.seats[this.seat] ? 0 : pose.yaw-v.yaw), 0);
        piece.position.set(mount.x, mount.y, mount.z);
      }
      piece.quaternion.setFromEuler(angles).premultiply(inverse);
      if (kick) piece.translateZ(.046*kick);
    }
  }
}
