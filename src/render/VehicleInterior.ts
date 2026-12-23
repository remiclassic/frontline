import { loft, type V3 } from './creatures/Sculpt';
import type { Vehicle } from '../sim/Vehicle';
import { GeoAcc, UNIT } from '../world/Geo';
import { usesBars, gunnerPivot, seatLayout, type Seat } from './SeatLayout';

const iron = 0x353137, leather = 0x633b2c, oak = 0xa96d40, brass = 0xdca554;

/** The same seat anchors place the occupants, cushions and hand contacts. */
function cushion(a: GeoAcc, { x, y, z, yaw }: Seat, bench = false) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), w = bench ? .74 : .57;
  a.box(x, y + .16, z, w - .17, .36, .31, iron, 0, yaw);
  a.box(x, y + .315, z, w + .035, .078, .49, oak, 0, yaw);
  // Chamfered leather pads in seat-local space, including the sideways benches.
  const pad = (height:number, depth:number, width:number, halfHeight:number, thickness:number, colour:number) => {
    const section = (offset:number, inset:number):V3[] => {
      const u=width/2-inset, v=halfHeight-inset, b=Math.min(.058,v*.58);
      return [[-u+b,v],[u-b,v],[u,v-b],[u,-v+b],[u-b,-v],[-u+b,-v],[-u,-v+b],[-u,v-b]]
        .map(([right,up]):V3=>{
          const back=depth+offset+up*.109;
          return [x+right*dz+back*dx,y+height+up,z-right*dx+back*dz];
        });
    };
    loft(a,[section(-thickness,.018),section(-thickness+.023,0),
      section(thickness-.023,0),section(thickness,.018)],colour,{capStart:true,capEnd:true});
  };
  pad(.38,0,w,.061,.23,0xaa693e);
  pad(.627,.29,w,.239,.064,leather);
  pad(.635,.227,w-.076,.203,.036,0xc5844d);
}

/** A brass-rimmed wheel and inset instrument panel. Handlebars use the same contact height. */
function controls(a: GeoAcc, { x, y, z }: Seat, handlebars = false, moving = false) {
  if (handlebars) {
    a.box(x,y + .67,z - .49,.057,.38,.058,iron,.37);
    if(moving)return;
    a.box(x,y + .83,z - .42,.53,.044,.044,brass);
    for (const side of [-1,1]) a.box(x + side*.2,y + .83,z - .42,.17,.062,.062,leather);
    return;
  }
  a.box(x,y + .44,z - .728,.57,.88,.144,iron);
  a.box(x,y + .817,z - .691,.69,.247,.22,0x67402e,-.12);
  a.box(x,y + .78,z - .544,.061,.061,.29,iron,-.32);
  for (const side of [-1,1]) {
    const cx=x+side*.096;
    a.prim(UNIT.cyl,cx,y+.869,z-.551,.149,.078,.149,brass,Math.PI/2)
      .prim(UNIT.cyl,cx,y+.869,z-.511,.122,.014,.122,iron,Math.PI/2);
    for(let i=-3;i<=3;i++){
      const t=i*.62;
      a.box(cx+.048*Math.sin(t),y+.869+.048*Math.cos(t),z-.501,.008,.014,.006,i===3?0xe24429:0xffdfac,0,0,-t);
    }
    if(side===1)a.box(cx+.012,y+.884,z-.495,.008,.047,.009,0xffdfac,0,0,-.625);
  }
}

/** Separate pivot so the steering hardware actually moves under the fingers. */
export function steeringGeometry(bar:boolean){
  const a=new GeoAcc();
  if(bar){
    a.box(0,0,0,.526,.044,.044,brass);
    for(const side of [-1,1]){
      a.box(side*.19,0,0,.153,.042,.043,leather);
      a.box(side*.108,0,0,.031,.068,.066,iron);
    }
  }else{
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8;
      a.box(.18*Math.sin(t),.18*Math.cos(t),0,.078,.031,.035,i%8?leather:brass,0,0,-t);
    }
    a.box(0,0,0,.36,.028,.032,iron).box(0,-.084,0,.029,.168,.032,iron);
    a.prim(UNIT.cyl6,0,0,.003,.082,.066,.082,brass,Math.PI/2);
  }
  return a.build();
}

export function cabinSeats(a: GeoAcc, v: Vehicle) {
  const bike = v.type === 'atv' || v.variant === 'sidecar';
  for (let i=0;i<v.spec.seats;i++) {
    const seat = seatLayout(v, i);
    if (seat.swivel) continue;
    if (!bike) cushion(a, seat, Math.abs(seat.yaw) === Math.PI/2);
    if (i === 0 && !v.freighter) controls(a, seat, usesBars(v), true);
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
  // Mantlet collars and side fittings rotate with the crew station.
  for(const s of [-1,1]){
    const x=s*(width+.072);
    a.prim(UNIT.cyl,x,local.y+.234,front+.246,.332,.094,.332,iron,0,0,Math.PI/2)
      .prim(UNIT.cyl6,x+s*.063,local.y+.234,front+.246,.194,.061,.194,brass,0,0,Math.PI/2);
    a.box(x,local.y+.226,rear-.252,.104,.298,.438,leather)
      .box(x,local.y+.368,rear-.252,.143,.057,.473,oak)
      .box(x+s*.062,local.y+.249,rear-.252,.03,.115,.072,brass);
    a.box(s*width*.61,local.y+.267,rear+.073,width*.483,.137,.062,iron)
      .box(s*width*.61,local.y+.275,rear+.109,width*.377,.061,.024,0x8db4b6);
    if(!boat)for(let i=0;i<4;i++)
      a.box(x,local.y+.206,mid-.201+i*.124,.046,.214,.062,iron,-.28);
  }
  return a;
}
