import { GeoAcc, UNIT } from '../world/Geo';
import type { TeamDef } from '../config';
import type { VehicleType } from '../sim/Vehicle';
import { loft, ring, shade, type V3 } from './creatures/Sculpt';
import { CULTURE } from './creatures/Culture';

const iron = 0x333033, leather = 0x603925, brass = 0xc79749, glass = 0x415c65;

/** Bevel the tyre shoulders and recess the wheel centre. A single shared mesh
 * per size rotates with the existing suspension. */
export function carriageWheel(d: number, width: number) {
  const a = new GeoAcc(), h = width/2, r = d/2;
  const slice = (x: number, k: number) => ring('x',[x,0,0],k*r,k*r,12);
  loft(a, [slice(-h,0.84),slice(-h*0.67,1),slice(h*0.67,1),slice(h,0.84)],
    (c,n) => Math.abs(n.x)>0.1 ? 0x312e2a : 0x211f20, {capStart:true,capEnd:true});
  a.prim(UNIT.cyl,0,0,0,d*0.54,width+0.018,d*0.54,0x826338,0,0,Math.PI/2)
    .prim(UNIT.cyl,0,0,0,d*0.42,width+0.026,d*0.42,iron,0,0,Math.PI/2)
    .prim(UNIT.cyl6,0,0,0,d*0.22,width+0.07,d*0.22,brass,0,0,Math.PI/2);
  return a.build();
}

/** Panels and fittings are baked into each existing chassis, including the
 * markings. The team stripe and player-selected paint remain independent. */
export function coachwork(a: GeoAcc, type: VehicleType, team: TeamDef) {
  const house = CULTURE[team.faction], paint = team.vehicle;
  const sides = [-1,1];
  const escutcheon = (x: number,y: number,z: number,size: number) => {
    for (const s of sides) {
      a.box(s*x,y,z,0.055,size,size,house.primary,Math.PI/4);
      a.box(s*(x+0.032),y,z,0.026,size*0.63,size*0.63,house.trim,Math.PI/4);
      a.box(s*(x+0.049),y,z,0.017,size*0.47,size*0.24,house.primaryD);
    }
  };
  const locker = (x: number,y: number,z: number,w: number,d: number) => {
    a.box(x,y,z,w,0.32,d,0x875735).box(x,y+0.158,z,w+0.03,0.06,d+0.04,0xaf7847);
    for (const s of sides) a.box(x+s*w*0.33,y,z,0.052,0.39,d+0.063,iron);
    a.box(x,y+0.052,z+d/2+0.025,0.105,0.14,0.04,brass);
  };
  if (type === 'truck' || type === 'medic' || type === 'rover') {
    const truck = type === 'truck', small = type === 'rover';
    const nose = small ? -2.12 : truck ? -3.66 : -3.25;
    const lamp = small ? 0.86 : truck ? 1.2 : 1.15;
    const dx = small ? 0.6 : truck ? 0.75 : 0.72;
    a.box(0,lamp,nose+0.013,dx*1.25,0.4,0.09,iron);
    for (let i=-3;i<=3;i++) a.box(i*dx*0.158,lamp,nose-0.04,0.039,0.35,0.024,i===0?brass:0x79654a);
    for (const s of sides) {
      a.prim(UNIT.cyl,s*dx,lamp,nose,0.38,0.145,0.38,brass,Math.PI/2)
        .prim(UNIT.cyl,s*dx,lamp,nose-0.078,0.304,0.05,0.304,0xffdf9b,Math.PI/2);
      if (small) {
        a.box(s*0.88,1.45,-0.72,0.074,0.8,0.09,iron,-0.25);
        a.box(s*1.02,0.99,-1.36,0.49,0.085,1.18,paint);
        a.box(s*1.02,0.99,1.36,0.49,0.085,1.18,paint);
        continue;
      }
      const x = truck ? 1.15 : 1.1, z = truck ? -2.35 : -1.95;
      a.box(s*x,1.44,z,0.064,0.78,1.45,truck ? shade(paint,0.79) : 0xb5b39d)
        .box(s*(x+0.016),1.894,z,0.055,0.52,1.23,glass)
        .box(s*(x+0.066),1.54,z+0.46,0.055,0.065,0.24,brass)
        .box(s*(x+0.14),0.66,z+0.68,0.34,0.11,0.86,iron)
        .box(s*(x+0.13),1.93,z-0.65,0.34,0.049,0.055,iron)
        .box(s*(x+0.3),1.86,z-0.65,0.105,0.26,0.16,iron)
        .box(s*(x-0.06),1.134,z-0.03,0.71,0.15,1.48,truck ? paint : 0xb5b39d);
    }
    if (small) {
      locker(0.25,1.29,1.67,0.86,0.58);
      escutcheon(0.98,1,0.18,0.24);
      return;
    }
    const cab = truck ? -2.35 : -1.95;
    a.box(0,2.264,cab-0.03,2.39,0.11,1.97,truck ? shade(paint,1.1) : 0xd7c8a7)
      .box(0,1.968,truck?-3.28:-2.84,0.062,0.61,0.056,iron,-0.18);
    escutcheon(truck ? 1.2 : 1.15,1.421,cab,0.34);
    if (truck) {
      const section = (z: number,w: number,h: number): V3[] =>
        [[-w,2.16,z],[-w,2.65,z],[-0.94,h-0.08,z],[0,h,z],[0.94,h-0.08,z],[w,2.65,z],[w,2.16,z]];
      const stations = [-1.05,-0.53,0,0.6,1.15,1.7,2.26,2.81,3.35];
      loft(a,stations.map((z,i)=>section(z,i%2 ? 1.24:1.27,i%2 ? 2.93:3.02)),
        (_c,n)=>n.y>0.7 ? shade(team.truck,1.16) : team.truck,{open:true});
      for (const s of sides) {
        for (let i=0;i<stations.length;i+=2) a.box(s*1.26,1.99,stations[i],0.086,1.34,0.08,leather);
        a.box(s*1.268,1.14,1.15,0.1,0.15,4.48,0x815733);
      }
      a.box(0,1.64,3.34,2.46,0.75,0.1,0x816043);
      for (const x of [-0.89,0,0.89]) a.box(x,1.65,3.41,0.086,0.79,0.05,iron);
    } else {
      for (const x of [-1,0,1]) a.box(x,1.75,2.79,0.065,1.7,0.064,0x868477);
      a.box(0,2.64,0.85,2.4,0.124,3.95,0xcab896);
    }
  } else if (type === 'atv') {
    locker(0,1.057,0.97,0.73,0.51);
    for (const s of sides) a.box(s*0.363,1.14,-0.5,0.21,0.086,0.09,leather);
  } else if (type === 'heli') {
    for (const s of sides) {
      a.box(s*1.129,1.67,0.21,0.055,1.1,1.54,paint)
        .box(s*1.165,1.87,0.21,0.04,0.58,1.32,glass)
        .box(s*1.18,1.46,-0.29,0.045,0.07,0.3,brass);
    }
    escutcheon(1.113,1.62,1.51,0.61);
    for (const z of [4.54,4.8]) a.box(0,2,z,0.54,0.54,0.12,house.primary);
  } else if (type === 'boat') {
    for (const s of sides) {
      a.box(s*1.227,0.81,0.29,0.163,0.09,5.93,0xa06c42);
      a.box(s*0.865,1.56,0.88,0.06,0.51,1.54,glass);
      a.prim(UNIT.cyl,s*1.3,0.5,0.92,0.54,0.14,0.54,0xbe5b29,0,0,Math.PI/2);
    }
    locker(0.41,0.956,2.55,0.93,0.72);
  } else {
    const tank = type === 'tank', x = tank ? 1.65 : 1.53;
    for (const side of sides) {
      a.box(side*x,tank?1.18:1.31,0,0.72,0.11,tank?7.15:5.61,shade(paint,0.82));
      for (const z of [-1.82,0,1.82]) {
        a.box(side*x,1.314,z,0.66,0.155,1.72,paint);
        a.box(side*(x+0.33),1.311,z,0.054,0.101,1.3,house.primary);
      }
      locker(side*0.82,tank?1.69:1.97,2.21,0.84,0.68);
    }
    if (!tank) {
      a.box(0,1,3.09,1.31,0.82,0.06,shade(paint,0.77));
      for (const x of [-0.49,0.49]) a.box(x,1,3.14,0.083,0.86,0.06,brass);
    }
  }
  return;
}
