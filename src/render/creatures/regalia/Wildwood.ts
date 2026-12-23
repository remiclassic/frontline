import type { GeoAcc } from '../../../world/Geo';
import { fine, loft, ring, shade, type Paint, type V3 } from '../Sculpt';

const pine = 0x123632, jade = 0x147052, spring = 0x36ad74;
const bronze = 0x925028, gold = 0xe4ad57, glint = 0xffe8a3;
const metal: Paint = (_, n) => n.y > .53 ? glint : n.y < -.24 ? bronze : gold;

// The fold runs from stem to tip. The transverse and ridge vectors allow
// the same closed leaf to lie flat on a breastplate or fan over a shoulder.
function leaf(a: GeoAcc, stem: V3, tip: V3, across: V3, ridge: V3, color: number) {
  const point = (t: number, w: number, h: number): V3 => [
    stem[0] + (tip[0] - stem[0])*t + across[0]*w + ridge[0]*h,
    stem[1] + (tip[1] - stem[1])*t + across[1]*w + ridge[1]*h,
    stem[2] + (tip[2] - stem[2])*t + across[2]*w + ridge[2]*h,
  ];
  const section = (t: number, w: number): V3[] => [
    point(t, -w, 0), point(t, 0, w), point(t, w, 0), point(t, 0, -.32*w),
  ];
  loft(a, [section(.30, 1), section(.64, .75)],
    color === gold ? metal : (_, n) => shade(color, .95 + .36*n.y - .16*n.z),
    {capStart: stem, capEnd: tip});
}

// A kite-cut stone with a stepped metal bezel and a pale upper facet.
function emerald(a: GeoAcc, x: number, y: number, z: number, w: number, facing: -1 | 1 = -1) {
  const cut = (r: number, d: number) =>
    ring('z', [x, y, z + facing*d*w], w*r, 1.5*w*r, 4);
  loft(a, [cut(1, -.27), cut(1, .05), cut(.69, .31)], metal, {capStart: true});
  loft(a, [cut(.69, .31), cut(.42, .64)],
    (_, n) => n.y > 0 ? 0x42ffd0 : 0x07977c,
    {capEnd: [x, y + w*.2, z + facing*w*.82]});
}

export function helm(a: GeoAcc, y: number) {
  const rim = (h: number, w: number, d: number, z = 0) =>
    ring('y', [0, y+h, z], w, d, 16, {lift: (_, t) => .017*Math.cos(t*2)});
  loft(a, [rim(-.043, .168, .179), rim(.003, .162, .172), rim(.032, .127, .128, .018)],
    (_, n) => n.y > .5 ? jade : pine, {capEnd: [0, y+.062, .028]});
  loft(a, [rim(-.043, .168, .179), rim(-.036, .175, .185), rim(-.024, .175, .185)], metal);
  if (fine()) loft(a, [rim(-.005, .169, .177), rim(.003, .166, .175)], gold);

  // Keep the branches forward of the ears and the stag's natural rack.
  for (const s of [-1, 1]) {
    const p = (x: number, h: number, z: number): V3 => [s*x, y+h, z];
    const tine = (path: [number, number, number, number][], tip: V3) => {
      const count = fine() ? 6 : 4;
      const ribs = path.map(([x,h,z,r], i) => {
        const prev = path[Math.max(0, i-1)];
        const next = path[i+1] ?? [s*tip[0], tip[1]-y];
        const angle = Math.atan2(next[1]-prev[1], next[0]-prev[0]);
        return Array.from({length: count}, (_, k) => {
          const t = 2*Math.PI*k/count, v = r*Math.cos(t);
          return p(x - v*Math.sin(angle), h + v*Math.cos(angle), z + r*Math.sin(t));
        });
      });
      loft(a, ribs, (c, n) => c.y > y+.154 ? glint : c.y < y+.052 ? bronze : metal(c,n),
        {capEnd: tip});
    };
    tine([[.092, .000, -.134, .031], [.143, .056, -.117, .027],
      [.225, .092, -.094, .021], [.267, .158, -.082, .014]], p(.251,.233,-.092));
    tine([[.163,.066,-.113,.018], [.196,.135,-.107,.013]], p(.178,.199,-.114));
    if (fine()) {
      tine([[.239,.116,-.088,.014], [.288,.14,-.086,.009]], p(.316,.188,-.105));
      leaf(a, p(.215,.091,-.099), p(.303,.072,-.122), [0,.019,0], [0,0,-.012], spring);
      leaf(a, p(.142,.005,-.083), p(.178,-.113,.018), [0,.025,.034], [s*.022,0,0], gold);
    }
    leaf(a, p(.013,.009,-.18), p(.132,.077,-.154), [-s*.017,.029,0], [0,0,-.018], jade);
    leaf(a, p(.016,-.002,-.181), p(.131,.012,-.151), [0,.014,0], [0,0,-.011], gold);
    if (fine()) {
      // The reverse clasp stays visible above the cape in third-person play.
      leaf(a, p(.008,.002,.181), p(.139,.035,.112), [-s*.008,.025,0], [0,0,.025], spring);
      leaf(a, p(.009,.011,.179), p(.052,.073,.096), [s*.016,.003,0], [0,.009,.019], gold);
    }
  }
  leaf(a, [0,y+.015,-.18], [0,y+.132,-.135], [.036,0,0], [0,0,-.021], gold);
  emerald(a, 0, y+.025, -.186, .034);
  if (fine()) emerald(a, 0, y+.001, .184, .03, 1);
}

export function shoulder(a: GeoAcc, side: number, width: number) {
  const p = (dx: number, y: number, z: number): V3 => [side*(width+dx), y, z];
  // Long overlapping leaves wrap the outside of the existing lames.
  for (const s of [-1, 1]) {
    leaf(a, p(-.054,.574,s*.041), p(.061,.421,s*.13),
      [0,-.03,s*.048], [side*.044,.026,0], jade);
    leaf(a, p(-.109,.579,s*.082), p(.007,.46,s*.164),
      [side*.035,.03,0], [0,0,s*.049], gold);
    if (fine()) {
      leaf(a, p(-.092,.573,s*.112), p(-.032,.418,s*.154),
        [side*.041,.016,0], [0,0,s*.025], jade);
      if (s < 0) emerald(a, side*(width-.069), .524, -.184, .02);
    }
    leaf(a, p(-.125,.562,s*.018), p(.043,.644,s*.128),
      [side*.022,0,-s*.041], [0,.039,0], spring);
  }
  leaf(a, p(-.036,.587,0), p(.048,.375,0), [0,0,.075], [side*.056,.012,0], pine);
  leaf(a, p(-.022,.593,0), p(.075,.442,0), [0,0,.047], [side*.045,.019,0], gold);
  leaf(a, p(-.145,.565,0), p(.078,.687,0), [0,0,.067], [0,.066,0], jade);
  if (fine()) {
    leaf(a, p(-.137,.569,0), p(.078,.687,0), [0,0,.016], [0,.075,0], gold);
  }
}

export function chest(a: GeoAcc, span: number, depth: number) {
  // Keep twelve sides on the simpler shell to clear the broadest harnesses.
  // ring() halves its requested segment count on the lower-detail model.
  const segments = fine() ? 16 : 24;
  const row = (y: number, w: number, d: number) =>
    ring('y', [0,y,0], span*w, depth*d, segments,
      {lift: (_, q) => -.056*Math.max(0, Math.cos(q))**4});
  if (fine()) {
    for (let i = 0; i < 3; i++) {
      const y = .186 + .075*i, w = 1 + .035*i, d = 1.17 + .026*i;
      const lip = row(y+.013, w+.017, d+.016);
      loft(a, [row(y,w,d), lip], metal);
      loft(a, [lip, row(y+(i === 2 ? .132 : .093),w+.031,d+.019)],
        (_, n) => n.z < -.6 ? shade(jade, .75+i*.15) : pine);
    }
  } else {
    const lip = row(.199, 1.033, 1.21);
    loft(a, [row(.186, 1.017, 1.194), lip], metal);
    loft(a, [lip, row(.468, 1.10, 1.24)], (_, n) => n.z < -.6 ? jade : pine);
  }
  // A pair of gilded fronds rises from the lower point of the breastplate.
  for (const s of [-1, 1]) {
    const p = (u: number, y: number, d: number): V3 => [s*span*u,y,-depth*d];
    leaf(a, p(.005,.219,1.17), p(.84,.395,.91),
      [-s*.019,.023,0], [0,0,-.034], gold);
    leaf(a, p(.043,.276,1.24), p(.67,.427,1.043),
      [-s*.031,.027,0], [0,0,-.039], spring);
    if (fine()) {
      leaf(a, p(.03,.237,1.22), p(.88,.299,.761),
        [-s*.012,.026,0], [0,0,-.043], jade);
      leaf(a, p(.04,.314,1.24), p(.255,.444,1.172),
        [-s*.022,.01,0], [0,0,-.022], gold);
    }
  }
  emerald(a, 0, .322, -depth*1.27, .056);
}
