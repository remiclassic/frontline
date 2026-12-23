import * as THREE from 'three/webgpu';
import { WARD, type TeamDef } from '../config';
import { standard } from '../world/CampDetails';
import { GeoAcc, UNIT } from '../world/Geo';
import { CULTURE } from './creatures/Culture';
import { fin, loft, ring, shade } from './creatures/Sculpt';

const oak = 0x805038, dark = 0x492e23, brass = 0xe6a44b;
const lamp = new THREE.Color(3, 1.75, .42);

// A flattened sack with pinched ends. Reuse its facets for both the tent's
// short banks and the longer player-built walls.
const sack = new GeoAcc();
loft(sack, [-.5, -.36, .36, .5].map(x => {
  const r = Math.abs(x) === .5 ? .33 : .5;
  return ring('x', [x, 0, 0], r, r, 8, {
    shape: (_, a) => (Math.sin(a)**4 + Math.cos(a)**4) ** -.25,
  });
}), 0xffffff, { capStart: true, capEnd: true });
const bag = sack.build();

export function sandbagBank(a: GeoAcc, count = 4, x = 0, z = 0, yaw = 0) {
  for (let row = 0; row < 3; row++) for (let i = 0; i < count; i++) {
    const dx = i - (count - 1) / 2 + (row === 1 ? .055 : -.055);
    a.prim(bag, x + dx * Math.cos(yaw), .18 + row * .374, z - dx * Math.sin(yaw),
      1.015, .41, .8 - row * .075, (i + row) & 1 ? 0xc0a476 : 0xab905f,
      0, yaw, (i - 1) * .022);
  }
}

export function fieldBarrier(a: GeoAcc, team: TeamDef) {
  const flag = CULTURE[team.faction];
  for (const x of [-1.06, 0, 1.06]) {
    a.box(x, 1.05, 0, 1.04, 2.1, .84, x ? 0x898681 : 0x77777a);
    a.box(x, .12, 0, 1.06, .24, 1, 0x585454);
    a.box(x, 2.04, 0, 1.05, .16, .95, 0xaaa49c);
    if (x) {
      a.box(x, 1.67, 0, 1.04, .29, .88, flag.primary);
      a.box(x, 1.66, 0, .185, .185, .9, flag.trim, 0, 0, Math.PI / 4);
    }
  }
  for (const s of [-1, 1]) standard(a, 0, 1.91, s * .46, s === 1 ? 0 : Math.PI, .78, flag.primary);
}

/** The open aisle faces the builder and leads to the stores between the two banks of cover. */
export function forwardCamp(team: TeamDef) {
  const a = new GeoAcc(), cloth = team.canvas, flag = CULTURE[team.faction];
  // A peaked fly with a raised ridge, rolled hems and a pair of lanterns.
  for (const side of [-1, 1]) {
    a.box(.82 * side, 1.97, 3.6, 1.93, .08, 3.2, cloth, 0, 0, -.515 * side);
    a.box(1.6 * side, .68, 3.6, .065, 1.66, 3.1, shade(cloth, .86));
    a.box(1.65 * side, 1.43, 3.6, .11, .22, 3.2, shade(cloth, 1.12));
    a.box(1.6 * side, .14, 3.6, .08, .18, 3.12, flag.primary);
    for (const z of [2.08, 5.12]) {
      a.box(1.53 * side, .67, z, .105, 1.78, .105, oak);
      a.box(.82 * side, 1.89, z, 1.88, .12, .105, oak, 0, 0, -.515 * side);
      a.box(.82 * side, 2.02, z, 1.93, .025, .12, flag.primary, 0, 0, -.515 * side);
      a.box(1.26 * side, 1.16, z, .15, 1.45, .12, cloth, 0, 0, side * .34);
      a.box(1.24 * side, 1.24, z, .18, .09, .14, brass, 0, 0, side * .34);
    }
    const u = side * 1.04;
    a.box(u, 1.56, 5.08, .034, .42, .034, dark);
    a.prim(UNIT.cyl6, u, 1.36, 5.08, .21, .25, .21, lamp);
    for (const y of [1.22, 1.5]) a.prim(UNIT.cyl6, u, y, 5.08, .24, .055, .24, dark);
    // The two short banks match the splayed camp colliders.
    sandbagBank(a, 3, 2.6 * side, -2.4, -.35 * side);
  }
  a.box(0, 2.44, 3.6, .17, .11, 3.2, oak);
  a.prim(UNIT.cyl, 0, 3.33, 3.5, .1, 1.8, .1, dark);
  standard(a, 0, 4.14, 3.59, 0, 1.12, flag.primary);
  a.prim(UNIT.ico, 0, 4.31, 3.5, .2, .3, .2, flag.trim);

  // Banded cargo chests, a field radio, and the little faction pennant on the aerial.
  for (const side of [-1, 1]) {
    const u = side * .5;
    a.box(u, .42, .6, .97, 1.02, 1.27, side > 0 ? cloth : oak);
    a.box(u, .94, .6, .99, .12, 1.3, side > 0 ? shade(cloth, 1.13) : 0x996541);
    for (const v of [-.32, .32]) a.box(u + v, .53, .6, .057, .97, 1.31, dark);
    for (const v of [0, 1.2]) a.box(u, .9, v, .11, .19, .14, brass);
  }
  a.box(-.43, 1.13, .6, .86, .29, .68, 0x403932).box(-.42, 1.16, .25, .4, .08, .04, lamp);
  a.prim(UNIT.cyl, .8, 2.23, .6, .042, 2.5, .042, dark);
  standard(a, .8, 3.4, .65, 0, .61, flag.primary);
  return a.build();
}

/** Carved oak ward with a stone plinth, brass leaves and an unlit crystal. */
export function wardPedestal(a: GeoAcc, team: TeamDef) {
  const flag = CULTURE[team.faction];
  const course = (bottom: number, r1: number, top: number, r2: number, color: number) =>
    loft(a, [ring('y', [0, bottom, 0], r1, r1, 8), ring('y', [0, top, 0], r2, r2, 8)],
      color, { capStart: true, capEnd: true });
  course(-.22, .84, .29, .77, 0x564e4c);
  course(.29, .79, .41, .69, 0x99897a);
  course(.41, .57, 1.41, .4, dark);
  course(.49, .61, .6, .6, flag.trim);
  course(.86, .55, 1.26, .5, flag.primary);
  course(1.26, .52, 1.33, .53, flag.trim);
  course(1.36, .48, 1.62, .66, oak);
  course(1.61, .69, 1.72, .69, flag.trim);
  course(1.72, .63, 1.8, .43, flag.primaryD);
  for (let i = 0; i < 4; i++) {
    const yaw = (i + .5) * Math.PI / 2;
    const x = Math.sin(yaw), z = Math.cos(yaw);
    a.box(.56*x, .88, .56*z, .2, 1.18, .19, oak, -.18, yaw);
    a.prim(UNIT.ico, .67*x, .58, .67*z, .11, .14, .11, brass);
    fin(a, [.62*x-.2*z, 1.65, .62*z+.2*x], [.62*x+.2*z, 1.65, .62*z-.2*x],
      [.48*x, 2.37, .48*z], .13, flag.trim);
    const face = i * Math.PI / 2;
    a.box(.5*Math.sin(face), 1.06, .5*Math.cos(face), .16, .16, .07, flag.trim, 0, face, Math.PI / 4);
  }
  a.prim(UNIT.ico, 0, WARD.height + .08, 0, .41, .68, .41, 0x3d4854);
}

/** The bright crystal and orbiting runes share one transform. The pulse runs along local +Z. */
export function wardLight(friendly: boolean, pulse: boolean) {
  const a = new GeoAcc(), color = friendly ? 0x49def0 : 0xff772f;
  if (pulse) {
    a.box(0, 0, .5, .043, .043, 1, color);
    a.prim(UNIT.ico, 0, 0, 1, .26, .26, .006, color);
  } else {
    loft(a, [ring('y', [0, -.08, 0], .31, .31, 6), ring('y', [0, .08, 0], .31, .31, 6)],
      (_, normal) => normal.y > .1 ? shade(color, 1.38) : color,
      { capStart: [0,-.45,0], capEnd: [0,.45,0] });
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      a.box(.72*Math.sin(angle), 0, .72*Math.cos(angle), .085, .085, .035, color, 0, angle, Math.PI / 4);
    }
  }
  return a.build();
}
