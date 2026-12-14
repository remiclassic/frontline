import type { GeoAcc } from '../../../world/Geo';
import { fin, fine, loft, ring, shade, type V3 } from '../Sculpt';

const obsidian = 0x17172e, velvet = 0x493589, steel = 0x6673a7;
const silver = 0xcbd9fa, frost = 0xf6f4ff, amethyst = 0xc378ff;

// Four long points and four short shoulders. Keep the cut at both distances
// so the little stars on the armour have the same silhouette as the main gem.
function star(a: GeoAcc, [x,y,z]: V3, r: number, facing = -1) {
  const cut = (scale: number, rise: number): V3[] =>
    Array.from({length:8}, (_,i) => {
      const t = i * Math.PI / 4, d = r * scale * (i % 2 ? .48 : 1);
      return [x + Math.sin(t)*d, y + Math.cos(t)*d*1.24, z + facing*rise*r];
    });
  const facets = [cut(1.13,-.24), cut(1,.19), cut(.76,.22)];
  if (fine()) facets.push(cut(.53,.38));
  loft(a, facets, (c,n) => {
    if ((c.z-z)*facing < .22*r) return n.z*facing < .4 ? steel : n.y > .15 ? frost : silver;
    return n.y > .25 ? n.x < 0 ? 0xffdfff : amethyst : n.x > .07 ? 0x732bec : 0x9b49ee;
  }, {capStart:true,capEnd:[x-r*.074,y+r*.1,z+facing*r*.54]});
}

export function helm(a: GeoAcc, y: number) {
  // A high brow over the eyes, dipping down to the temples by the ear roots.
  const rim = (h: number, w: number, d: number, z = 0) =>
    ring('y', [0,y+h,z], w,d,16, {lift:(_,t) => .018*Math.cos(2*t)});
  loft(a, [rim(-.04,.17,.171), rim(.014,.164,.163), rim(.066,.127,.122,.021)],
    (_,n) => n.y > .66 ? 0x3b386b : n.z > .32 ? obsidian : 0x292747,
    {capEnd:[0,y+.1,.03]});
  loft(a, [rim(-.041,.172,.176), rim(-.028,.175,.179), rim(-.018,.168,.172)],
    (_,n) => n.y > .25 ? frost : silver);
  if (fine()) loft(a, [rim(-.01,.17,.171), rim(.006,.168,.169)], velvet);

  // Diamond cross sections give the silver moon a bright raised ridge.
  // Sweep it slightly back as it rises, staying forward of the movable ears.
  const moon: V3[][] = [];
  const steps = fine() ? 14 : 8;
  const point = (t: number, radius: number, z: number): V3 =>
    [Math.sin(t)*radius, y+.093-Math.cos(t)*radius, z-.149-.028*Math.cos(t)];
  for (let i = 1; i < steps; i++) {
    const u = 2*i/steps-1, t = u*2.3, w = .026*(1-u*u);
    moon.push([point(t,.088+w,0), point(t,.09,-w*.74),
      point(t,.088-w,0), point(t,.088,w*.66)]);
  }
  loft(a, moon, (_,n) => n.z > .18 ? steel : n.y > .1 ? frost : silver,
    {capStart:point(-2.3,.088,0),capEnd:point(2.3,.088,0)});
  star(a,[0,y+.073,-.144],.044);
  star(a,[0,y+.01,.172],.038,1);
  for (const s of [-1,1]) {
    fin(a,[s*.165,y+.009,.048],[s*.148,y-.006,-.083],
      [s*.155,y-.116,.02],.029,obsidian);
    if (fine()) {
      fin(a,[s*.167,y-.02,.052],[s*.165,y-.024,-.052],
        [s*.163,y-.099,.02],.012,steel);
      fin(a,[s*.037,y-.006,-.174],[s*.081,y+.012,-.148],
        [s*.149,y+.044,-.074],.018,0x7665bb);
    }
  }
}

export function shoulder(a: GeoAcc, side: number, width: number) {
  const p = (dx: number, y: number, z: number): V3 => [side*(width+dx), y, z];
  // Fan the feathers from the socket. Each vane folds over its shaft and
  // changes from ink blue along the underside to violet along the top edge.
  const feather = (reach: number, lift: number, sweep: number, hue: number) => {
    const section = (t: number, w: number): V3[] => {
      const x = -.116+(reach+.116)*t, y = .52+lift*t+.026*Math.sin(Math.PI*t);
      const z = sweep*(.47+.53*t);
      return [p(x,y+w,z), p(x,y+.005,z-w*.66), p(x,y-w*.87,z), p(x,y,z+w*.66)];
    };
    const rows = [section(0,.044), section(.49,.059)];
    if (fine()) rows.push(section(.77,.033));
    const tip = p(reach,.52+lift,sweep);
    loft(a,rows,(c,n) => n.y < -.1 ? obsidian : Math.abs(c.x) > width+.038 ? shade(hue,1.16) : hue,
      {capEnd:tip});
    if (fine()) {
      const [top,front,,back] = rows[1];
      fin(a,top,front,tip,.004,shade(hue,1.23));
      // A fine silver keel runs down each side of the longest feather.
      if (lift > .18) for (const [x,y,z] of [front,back]) {
        fin(a,[x,y+.008,z],[x,y-.009,z],tip,.01,silver);
      }
    }
  };
  feather(.112,.028,-.134,0x413888);
  feather(.145,.121,-.042,0x5143aa);
  feather(.117,.21,.076,velvet);
  feather(.078,.14,.172,0x354886);
  if (fine()) {
    feather(.091,-.027,.102,0x353678);
    feather(.059,.112,-.119,0x6252b5);
  }
  // Wrap the roots with a silver arch. The trailing star faces the player.
  const arch = (x: number, y: number, radius: number) =>
    ring('x',p(x,y,0),radius,.094,12);
  loft(a,[arch(-.112,.512,.145),arch(-.086,.525,.159),arch(-.062,.52,.154)],
    (_,n) => n.y < -.24 ? obsidian : n.x*side > .17 ? steel : silver);
  const petal = (x: number, radius: number) =>
    ring('x',p(x,.456,0),radius,radius*.71,12);
  const bevel = petal(.017,.119);
  loft(a,[petal(-.023,.143),petal(.008,.139),bevel],
    (c,n) => Math.abs(c.x) > width+.008 ? silver : n.y < 0 ? obsidian : velvet);
  loft(a,[bevel,petal(.034,.052)],(c,n) =>
    Math.abs(c.x) > width+.034 ? n.y > .1 ? amethyst : velvet : n.y > .1 ? 0x3d396f : obsidian,
    {capEnd:p(.049,.454,0)});
  star(a,p(-.077,.527,-.154),.042);
  if (fine()) star(a,p(-.077,.527,.155),.036,1);
}

export function chest(a: GeoAcc, span: number, depth: number) {
  // Deep overlapping chevrons follow the wearer's own ribcage.
  const row = (y: number, w: number, d: number) =>
    ring('y',[0,y,0],span*w,depth*d,16,{lift:(_,t) => -.057*Math.max(0,Math.cos(t))**4});
  for (let i = 0; i < 3; i++) {
    const y = .182+i*.078, w = .9+i*.084, d = 1.09+i*.067;
    const edge = row(y+.016,w+.026,d+.027);
    loft(a,[row(y,w,d),edge],i === 2 ? silver : steel);
    loft(a,[edge,row(y+.111,w+.06,d+.049)],(_,n) =>
      Math.abs(n.x) > .72 ? obsidian : i === 2 ? 0x353462 : 0x252343);
  }
  const z = -depth*1.28;
  for (const s of [-1,1]) {
    // Silver pinions spring from the clasp and turn up over the upper plate.
    const base: V3 = [s*.038,.336,z-.009];
    fin(a,base,[s*.053,.371,z-.011],[s*span*.91,.444,z*.82],.016,silver);
    if (fine()) {
      fin(a,base,[s*.044,.31,z-.005],[s*span*.8,.37,z*.835],.014,velvet);
      fin(a,[s*.025,.38,z-.015],[s*.039,.394,z-.01],
        [s*span*.57,.45,z*.931],.009,steel);
    }
  }
  star(a,[0,.362,z-.014],.071);
}
