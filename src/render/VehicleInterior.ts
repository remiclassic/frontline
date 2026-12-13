import type { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT } from '../world/Geo';
import { gunnerPivot, seatLayout, type Seat } from './SeatLayout';

const iron = 0x353137, leather = 0x633b2c, oak = 0xa96d40, brass = 0xdca554;

/** The same seat anchors place the occupants, cushions and hand contacts. */
function cushion(a: GeoAcc, { x, y, z, yaw }: Seat, bench = false) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), w = bench ? .74 : .57;
  a.box(x, y + .16, z, w - .17, .36, .31, iron, 0, yaw);
  a.box(x, y + .315, z, w + .035, .078, .49, oak, 0, yaw);
  a.box(x, y + .38, z, w, .085, .46, leather, 0, yaw);
  a.box(x + .288*dx, y + .604, z + .288*dz, w, .42, .079, leather, .109, yaw);
  a.box(x + .31*dx, y + .813, z + .31*dz, w + .025, .049, .098, oak, 0, yaw);
}

/** A brass-rimmed wheel and inset instrument panel. Handlebars use the same contact height. */
function controls(a: GeoAcc, { x, y, z }: Seat, handlebars = false) {
  if (handlebars) {
    a.box(x,y + .67,z - .49,.057,.38,.058,iron,.37)
      .box(x,y + .83,z - .42,.53,.044,.044,brass);
    for (const side of [-1,1]) a.box(x + side*.2,y + .83,z - .42,.17,.062,.062,leather);
    return;
  }
  a.box(x,y + .44,z - .728,.57,.88,.144,iron);
  a.box(x,y + .83,z - .691,.69,.243,.22,oak,-.12);
  a.box(x,y + .78,z - .544,.061,.061,.29,iron,-.32);
  for (const side of [-1,1]) {
    a.prim(UNIT.cyl6,x + side*.206,y + .853,z - .573,.118,.035,.118,brass,Math.PI/2);
    a.prim(UNIT.cyl6,x + side*.206,y + .853,z - .551,.088,.013,.088,0xffdfac,Math.PI/2);
  }
  for (let i=0;i<10;i++) {
    const angle = i*Math.PI/5;
    a.box(x + .18*Math.sin(angle),y + .83 + .18*Math.cos(angle),z - .42,.121,.033,.037,
      i%5 ? leather : brass,0,0,-angle);
  }
  a.box(x,y + .83,z - .42,.36,.028,.032,iron);
  a.box(x,y + .746,z - .42,.029,.168,.032,iron);
  a.prim(UNIT.cyl6,x,y + .83,z - .417,.082,.066,.082,brass,Math.PI/2);
}

export function cabinSeats(a: GeoAcc, v: Vehicle) {
  const bike = v.type === 'atv' || v.variant === 'sidecar';
  for (let i=0;i<v.spec.seats;i++) {
    const seat = seatLayout(v, i);
    if (seat.swivel) continue;
    if (!bike) cushion(a, seat, Math.abs(seat.yaw) === Math.PI/2);
    if (i === 0 && !v.freighter) controls(a, seat, bike || v.variant === 'plane' || v.type === 'heli');
    if (seat.gunner) {
      const {x,y,z,yaw} = seat, dx = Math.sin(yaw), dz = Math.cos(yaw);
      // The handles stay on the stand as the upper housing traverses.
      a.box(x-.42*dx,y+.83,z-.42*dz,.5,.047,.05,brass,0,yaw);
      for (const side of [-.18,.18]) {
        a.box(x-.42*dx+side*dz,y+.83,z-.42*dz-side*dx,.07,.16,.063,leather,0,yaw);
      }
      a.box(x-.46*dx,y+.8,z-.46*dz,.105,.12,.16,iron,0,yaw);
    }
  }
  for (const mount of v.mounts) {
    const {kind,x,y,z,center} = mount;
    if (kind === 'missile') {
      // Underwing hangers on the plane, short outriggers below the cabin doors.
      for (const side of [-1,1]) {
        if (v.variant === 'plane') a.box(x*side,y+.23,z,.116,.29,.41,iron);
        else a.box((x+1)*.5*side,y,z,x-1,.131,.54,iron);
        a.prim(UNIT.ico1,x*side,y,z,.441,.447,.425,brass);
      }
    } else {
      const dx = Math.sin(center), dz = Math.cos(center);
      a.box(x+.24*dx,y-.846,z+.24*dz,.278,.11,.676,iron,0,center)
        .prim(UNIT.cyl,x,y-.46,z,.106,.844,.106,iron)
        .prim(UNIT.cyl,x,y-.2,z,.153,.093,.153,brass)
        .prim(UNIT.ico1,x,y-.071,z,.241,.21,.241,iron);
    }
  }
  // Contiguous rear bench planks with room underneath for the three cargo groups.
  if (v.type === 'truck') for (const side of [-1,1]) {
    a.box(side*.77,1.517,1.36,.489,.084,2.83,oak);
    const open = side === -1 && v.mountAt(2);
    a.box(side*1.087,1.849,open ? 1.855 : 1.36,.063,.217,open ? 1.84 : 2.83,oak);
    for (const z of [.04,1.36,2.68]) a.box(side*.77,1.343,z,.461,.3,.078,iron);
  }
}

/** Open raised seat, hand grips and a low surround. It shares the rotating parent. */
export function crewStation(a: GeoAcc, v: Vehicle, height: number, paint: number) {
  const seat = seatLayout(v, 1), pivot = gunnerPivot(v);
  const local = { ...seat, x: seat.x - pivot.x, y: seat.y - height, z: seat.z - pivot.z };
  cushion(a, local);
  controls(a, local, true);
  const boat = v.type === 'boat', width = boat ? .55 : v.type === 'tank' ? 1.13 : .85;
  const front = boat ? -.4 : v.type === 'tank' ? -1.25 : -.94;
  const rear = local.z + .47, mid = (front + rear)/2;
  a.box(0,local.y-.01,mid,width*2,.136,rear-front,paint);
  a.box(0,local.y + .269,front + .23,width*1.9,.523,.47,paint);
  a.box(0,local.y + .461,front + .213,width*1.935,.071,.49,brass);
  a.box(0,local.y + .076,front,.52,.452,.56,iron);
  for (const side of [-1,1]) {
    a.box(side*width,local.y + .223,mid,.12,.46,rear-front,paint);
    a.box(side*width,local.y + .457,mid,.14,.054,rear-front,brass);
  }
  a.box(0,local.y+.21,rear,width*2,.42,.13,paint);
  return a;
}
