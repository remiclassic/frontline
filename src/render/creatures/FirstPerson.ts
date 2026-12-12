import * as THREE from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { loft, ring, fin, plate, transformSince, shade, type V3 } from './Sculpt';
import { FOX, KIT, BODY, withCharacter, type CharacterId } from './Fox';
import { CHARACTERS } from './Species';

/**
 * First-person fox arms, matching the master reference build: a dark leather vambrace with ochre bands and a gold
 * acorn stud, fur tufts at the wrist, a dark gloved paw with thick fingers, and the red tunic sleeve. Built like the 0.6 view arms, along +Z from the wrist (z = 0) to past the elbow, so the same posing works.
 */
const cache = new Map<string, THREE.BufferGeometry>();

/** The first-person arm of any signature character: the fox's construction in that character's colours. */
export function characterViewArm(id: CharacterId, side: 1 | -1) {
  return withCharacter(id, id === 'fox' ? null : CHARACTERS[id].look, () => foxViewArm(side));
}

export function foxViewArm(side: 1 | -1) {
  const key = 'fp:' + BODY.id + side;
  let g = cache.get(key);
  if (g) return g;
  const a = new GeoAcc();
  // dark leather vambrace over the whole forearm (the reference build), ochre bands at the wrist and the elbow,
  // fur only showing in tufts where it meets the glove and the sleeve
  const vb = (z: number, r: number) => ring('z', [0, 0, z], r, r * 0.92, 10);
  loft(a, [vb(0.05, 0.046), vb(0.16, 0.053), vb(0.3, 0.057), vb(0.42, 0.056)], (_c, n) => (n.y > 0.45 ? KIT.bootL : n.y < -0.4 ? KIT.bootD : KIT.boot), { capStart: true });
  loft(a, [ring('z', [0, 0, 0.05], 0.05, 0.047, 10), ring('z', [0, 0, 0.085], 0.052, 0.049, 10)], (_c, n) => (n.y > 0.4 ? KIT.ochreL : KIT.ochre));
  loft(a, [ring('z', [0, 0, 0.33], 0.061, 0.056, 10), ring('z', [0, 0, 0.38], 0.061, 0.056, 10)], (_c, n) => (n.y > 0.4 ? KIT.ochreL : KIT.ochre));
  // Raised seams follow the taper, with a brass stud at each end.
  for (const s of [-1,1]) {
    const x = s*0.036;
    a.box(x,0.037,0.205,0.005,0.005,0.24,KIT.bootL,-0.04);
    for (const z of [0.108,0.302]) a.box(x,0.038+(z-0.2)*0.04,z,0.009,0.009,0.009,KIT.gold);
  }
  acorn(a, 0, 0.054, 0.2);
  for (const z of [0.15, 0.25]) a.box(0, -0.055, z, 0.03, 0.008, 0.014, KIT.gold);
  for (let i = 0; i < 3; i++) {
    const ang = -0.5 + i * 0.5, ox = Math.cos(ang) * 0.046 * -side, oy = Math.sin(ang) * 0.046;
    fin(a, [ox, oy, 0.05], [ox * 0.8, oy * 0.8 + 0.01, 0.06], [ox * 1.3, oy * 1.3, 0.025], 0.006, i % 2 ? FOX.fur : FOX.furD);
  }
  // Quilted cuff, bound edges and raised whipstitch following the taper.
  for (const z of [0.05,0.082,0.33,0.375]){
    const r=z<0.1?0.053:0.062;
    loft(a,[vb(z,r),vb(z+0.005,r)],(_,n)=>n.y>0.3?KIT.gold:KIT.goldD);
  }
  for (let i=0;i<9;i++) {
    const z=0.108+i*0.024, r=0.051+i*0.0009;
    for (const s of [-1,1]) {
      const x=r*s*0.42, y=r*0.82;
      fin(a,[x-0.002,y,z],[x+0.002,y,z],[x+s*0.002,y+0.001,z+0.012],0.002,KIT.canvasL);
    }
  }
  // The fur cuffs fan out over the glove when the wrist rolls in view.
  for(let i=0;i<11;i++){
    const ang=i*Math.PI*2/11;
    const point=(offset:number,r:number,z:number):V3=>[Math.cos(ang+offset)*r,Math.sin(ang+offset)*r*0.9,z];
    fin(a,point(-0.38,0.046,0.047),point(0.38,0.046,0.047),point(0.09,0.057,0.006+0.007*(i%3)),0.008,i%2?FOX.fur:FOX.furL);
  }
  loft(a,[vb(0.415,0.067),vb(0.424,0.068),vb(0.431,0.066)],(_,n)=>n.y>0?KIT.crimsonL:KIT.crimsonD);
  // tunic sleeve over the elbow
  loft(a, [ring('z', [0, 0, 0.4], 0.062, 0.058, 10, { jitter: 0.05, seed: 4 }), ring('z', [0, 0, 0.46], 0.07, 0.066, 10, { jitter: 0.05, seed: 5 }), ring('z', [0, 0, 0.56], 0.082, 0.074, 10), ring('z', [side*0.028, -0.05, 0.84], 0.098, 0.094, 10)], (_c, n) => (n.y > 0.3 ? KIT.crimsonL : n.y < -0.4 ? KIT.crimsonD : KIT.crimson), { capStart: true, capEnd: true });
  // gloved paw: broad back, three thick fingers curled round the grip, thumb along the side, leather palm pads
  loft(a, [ring('z', [0, 0.004, 0.055], 0.044, 0.036, 8), ring('z', [0, 0.008, 0.0], 0.05, 0.034, 8), ring('z', [0, 0.004, -0.05], 0.048, 0.03, 8)], (_c, n) => (n.y > 0.4 ? shade(KIT.glove, 1.1) : KIT.glove), { capStart: true, capEnd: true });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.03;
    loft(a, [ring('z', [x, 0.004, -0.045], 0.014, 0.016, 6), ring('z', [x, -0.012, -0.085], 0.013, 0.014, 6), ring('z', [x, -0.045, -0.095], 0.012, 0.012, 6)], (_c, n) => (n.y > 0.3 ? shade(KIT.glove, 1.12) : KIT.glove), { capEnd: true });
    // fur peeking out at the knuckles
    fin(a, [x - 0.012, 0.02, -0.03], [x + 0.012, 0.02, -0.03], [x, 0.03, -0.055], 0.006, FOX.fur);
  }
  loft(a, [ring('x', [-side * 0.04, -0.004, 0.01], 0.016, 0.016, 6), ring('x', [-side * 0.06, -0.018, -0.03], 0.013, 0.013, 6)], KIT.glove, { capStart: true, capEnd: [-side * 0.062, -0.026, -0.06] });
  g = a.build();
  cache.set(key, g);
  return g;
}

/** Faction badge: a gold acorn (cap, nut, stalk) set into the bracer, facing up (+Y). */
function acorn(a: GeoAcc, x: number, y: number, z: number) {
  const from = a.pos.length / 3;
  const nut: V3[] = [[0, -0.016, 0], [0.011, -0.006, 0], [0.012, 0.004, 0], [-0.012, 0.004, 0], [-0.011, -0.006, 0]];
  plate(a, nut, [0, 0, 1], 0.006, KIT.gold, KIT.goldD);
  plate(a, [[-0.015, 0.004, 0], [0.015, 0.004, 0], [0.012, 0.014, 0], [-0.012, 0.014, 0]], [0, 0, 1], 0.008, KIT.goldD, KIT.goldD);
  a.box(0, 0.019, 0, 0.004, 0.008, 0.006, KIT.goldD);
  // lay it flat on the bracer, stalk towards the hand
  transformSince(a, from, new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.002, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI, 'YXZ')), new THREE.Vector3(1.3, 1.3, 1.3)));
}
