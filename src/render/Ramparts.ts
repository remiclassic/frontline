import { Color } from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { standard } from '../world/CampDetails';
import { masonry, spire } from '../world/Keep';
import { quad, shade, type V3 } from './creatures/Sculpt';

type Climate = Parameters<typeof masonry>[0];

/** Width and depth follow the bay. Measure down in metres from the wall walk
 * so a deeper footing on a slope never raises the coping off the merlons. */
export function rampartFace(weather: Climate) {
  const a = new GeoAcc(), { stone, cap, roof } = masonry(weather);
  a.box(0, -4.86, 0, .994, .73, 1.08, shade(stone, .78));
  a.box(0, -4.42, 0, .994, .17, 1.14, shade(cap, .85));
  a.box(0, -.62, 0, .997, .21, 1.09, shade(stone, .7));
  a.box(0, -.43, 0, .997, .16, 1.12, weather === 'dust' ? roof : shade(cap, .86));
  for (const x of [-.32, .32]) {
    a.box(x, .835, 0, .28, .135, 1.08, cap);
    a.box(x, -.62, 0, .12, .57, 1.16, stone);
    a.box(x, -.39, 0, .17, .21, 1.22, cap);
  }
  for (const side of [-1, 1]) {
    // Only the exposed faces of the staggered courses need triangles.
    const p = (x: number, y: number): V3 => [side * x, y, side * .506];
    for (let j = 0; j < 6; j++) {
      const y = -4.32 + j * .6;
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * .23 - (j % 2) * .11;
        const u = Math.max(-.494, x), v = Math.min(.494, x + .224);
        if (v < u) continue;
        const tint = .83 + ((i * 3 + j * 7 + i * j) % 8) * .037;
        quad(a, p(u, y), p(v, y), p(v, y + .56), p(u, y + .56), shade(stone, tint));
      }
    }
    for (const x of [-.46, .46]) {
      a.box(x, -2.5, side * .515, .071, 3.84, .068, shade(stone, .86));
      a.box(x, -.82, side * .534, .084, .34, .103, shade(cap, .84));
    }
    a.box(0, -1.82, side * .515, .035, .93, .026, 0x393236);
    for (const y of [-1.32, -2.33]) a.box(0, y, side * .519, .116, .12, .064, shade(cap, .87));
  }
  return a.build();
}

/** An open lantern above the walkway. Its two standards hang outside the
 * wall, leaving a clear passage beneath the roof even between towers. */
export function watchLantern(weather: Climate) {
  const a = new GeoAcc(), p = masonry(weather);
  const iron = 0x423339, glass = new Color(3.3, 1.75, .36);
  for (const face of [-1, 1]) {
    const z = face * 1.21;
    for (const x of [-.94, .94]) {
      a.box(x, .64, z, .31, 3.44, .34, iron);
      a.box(x, -.87, z, .43, .59, .5, p.stone);
      a.box(x, .16, z, .42, .17, .48, p.trim);
    }
    a.box(0, -.21, z, 2.34, .29, .38, iron);
    standard(a, 0, -.29, face * 1.49, 0, 1.57, weather === 'dust' ? 0x14727a : p.cloth);
    a.box(0, 2.39, z, 2.54, .29, .47, p.cap);
    a.box(0, 1.72, z, 1.02, 1.29, .35, iron);
    a.box(0, 1.72, face * 1.4, .73, 1.01, .07, glass);
    a.box(0, 1.72, face * 1.45, .07, 1.01, .06, iron);
    a.box(0, 1.09, z, 1.24, .16, .58, p.trim);
  }
  a.box(0, 2.59, 0, 2.64, .24, 3.12, iron);
  if (weather === 'dust') {
    a.prim(UNIT.cyl, 0, 2.79, 0, 3.43, .26, 3.43, p.trim);
    a.prim(UNIT.dome, 0, 2.91, 0, 3.3, 3.51, 3.3, p.roof);
    a.prim(UNIT.ico, 0, 4.79, 0, .46, .91, .46, p.trim);
  } else {
    spire(a, 0, 2.9, 0, 2.21, weather === 'snow' ? 4.62 : 3.53, p);
  }
  return a.build();
}

/** Broken seal on the last standing course. Both faces read the same way.
 * The crack continues across the gilding, out to the broken upper edge. */
export function crackedSeal(weather: Climate) {
  const a = new GeoAcc(), soot = 0x302125, {stone} = masonry(weather);
  for (const face of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [face * x, y, face * z];
    // A few dislodged stones behind the mark and along the broken edge.
    for (let i = 0; i < 7; i++) {
      const y = -2.05 + i * .56;
      for (let j = 0; j < 6; j++) {
        const x = j - 3, u = x + (i % 2) * .37, v = Math.min(u + .96, 2.98);
        if ((i * 7 + j * 3) % 5 === 0) continue;
        quad(a, p(u, y, .505), p(v, y, .505), p(v, y + .52, .505), p(u, y + .52, .505),
          shade(stone, .78 + (i + j * 2) % 4 * .081));
      }
    }
    for (const side of [-1, 1]) {
      a.box(side * 2.51, 1.21, face * .51, .84, .44, .07, shade(stone, .84), 0, 0, side * .12);
      a.box(side * 2.09, -1.56, face * .51, 1.23, .41, .09, shade(stone, .78), 0, 0, side * .07);
    }
    // Chamfered gilt rim fixed into the joints, with a darker underside.
    const corner = (i: number, r: number, z: number) =>
      p(r * Math.cos(i * Math.PI / 2), r * Math.sin(i * Math.PI / 2), z);
    const rim = (outer: number, z: number, inner: number, d: number, light: number, dark: number) => {
      for (let i = 0; i < 4; i++) quad(a, corner(i,outer,z), corner(i+1,outer,z),
        corner(i+1,inner,d), corner(i,inner,d), i<2 ? light : dark);
    };
    rim(1.48, .507, 1.33, .529, 0x6b4936, soot);
    rim(1.33, .529, 1.21, .556, 0xffec8a, 0xd68224);
    rim(1.21, .556, .91, .556, 0xffcf47, 0xffbb33);
    rim(.91, .556, .79, .545, 0x7e4121, 0xffe373);
    quad(a, p(-.79,0,.545),p(0,-.79,.545),p(.79,0,.545),p(0,.79,.545),0x773512);
    quad(a, p(-.57,0,.55),p(0,-.57,.55),p(.57,0,.55),p(0,.57,.55),0xffdb55);
    const crack = (points: number[][], dx: number, dy: number, depth: number) => {
      for (let i = 1; i < points.length; i++) {
        const [x, y, w] = points[i - 1], [u, v, r] = points[i];
        quad(a, p(x - w*dx, y - w*dy, depth), p(u - r*dx, v - r*dy, depth),
          p(u + r*dx, v + r*dy, depth), p(x + w*dx, y + w*dy, depth), soot);
      }
    };
    crack([[.13,2.03,.04],[-.12,1.54,.11],[.15,.94,.18],[-.16,.27,.13],[.2,-.12,.18],
      [-.14,-.84,.21],[.05,-1.31,.13],[-.53,-1.81,0]], 1,0,.562);
    crack([[-1.34,.03,.14],[-1.95,.61,.08],[-2.27,.55,.09],[-2.79,1.01,0]], 0,-1,.519);
    crack([[-1.95,.61,.069],[-1.74,1.14,.044],[-1.89,1.65,0]], -1,0,.519);
    crack([[1.34,.03,.12],[1.78,-.43,.085],[2.22,-.32,.045],[2.87,-1.14,0]], 0,1,.519);
    crack([[1.78,-.43,.071],[2.05,-1.21,.041],[1.85,-1.59,0]], 1,0,.519);
  }
  return a.build();
}
