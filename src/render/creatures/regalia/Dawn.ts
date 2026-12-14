import type { GeoAcc } from '../../../world/Geo';
import { fine, loft, ring, type V3 } from '../Sculpt';

const ivory = 0xf3e5c3, garnet = 0x721934, ruby = 0xf33732;
const gold = 0xffc24e, glint = 0xffeb9b, bronze = 0xb55b1c;

/** Folded gold vanes. A pointed cross-section catches the light along the shaft
 * on both sides, so the wing reads from behind the player as well as in front. */
function vane(a: GeoAcc, root: V3, tip: V3, width: number, bow = 0, relief = 0) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1], dz = tip[2] - root[2];
  const k = width / Math.hypot(dx, dy);
  const section = (t: number, size: number): V3[] => {
    const bend = 4*t*(1-t);
    const x = root[0] + dx*t, y = root[1] + dy*t - bow*bend, z = root[2] + dz*t - relief*bend;
    const u = dy*k*size, v = dx*k*size, d = width*.56*size;
    return [[x-u,y+v,z],[x,y,z-d],[x+u,y-v,z],[x,y,z+d]];
  };
  const rows = [section(0,.53), section(.38,1)];
  if (fine() && bow) rows.push(section(.71,.64));
  loft(a,rows,(_,n) => n.y > .23 ? glint : n.y < -.24 && n.z < .72 ? bronze : gold,
    {capStart:true, capEnd:tip});
}

/** Diamond-cut stone with a stepped gold bezel and dark enamel recess. */
function jewel(a: GeoAcc, x: number, y: number, z: number, r: number) {
  const out = Math.sign(z);
  const cut = (size: number, h: number) =>
    ring('z',[x,y,z+out*h*r],r*size,r*size*1.23,4);
  const frame = [cut(.92,-.42),cut(1,0),cut(fine() ? .74 : .59,.19)];
  if (fine()) frame.push(cut(.59,.21));
  loft(a,frame,(c,n) => out*(c.z-z) > .19*r ? garnet : n.y > .12 ? glint : n.y < -.1 ? bronze : gold);
  loft(a,[cut(.6,.18),cut(.45,.39)],(_,n) =>
    n.y < -.14 ? 0xa20d2c : n.x < 0 && n.y > .15 ? 0xff9b78 : ruby,
    {capEnd:[x,y+r*.1,z+out*r*.53]});
}

export function helm(a: GeoAcc, y: number) {
  // The low band dips at the temples. The rays sit forward of the ear pivots.
  const band = (h: number, w: number, d: number) =>
    ring('y',[0,y+h,0],w,d,16,{lift:(_,q) => .018*Math.cos(2*q)});
  const rims = [band(-.047,.15,.132),band(-.037,.163,.146),
    band(-.007,.161,.143),band(.004,.15,.134)];
  loft(a,rims,(c,n) => Math.abs(n.y) < .23 ? garnet : n.y > .3 ? glint : gold,
    {capEnd:[0,y+.046,.008]});
  if (fine()) {
    loft(a,[band(-.039,.165,.148),band(-.031,.165,.148)],gold);
    loft(a,[band(-.012,.164,.146),band(-.006,.164,.146)],gold);
  }
  for (let i = -3; i <= 3; i++) {
    const q = i*.429, s = Math.sin(q), c = Math.cos(q);
    const r = i === 0 ? .157 : i % 2 ? .119 : .143;
    vane(a,[.029*s,y+.026*c,-.138],[s*r,y+c*r,-.12+.057*s*s],.021);
  }
  jewel(a,0,y+.011,-.155,.047);
  if (fine()) jewel(a,0,y-.005,.148,.028);
  for (const side of [-1,1]) {
    vane(a,[side*.139,y-.01,-.061],[side*.17,y-.117,-.021],.023);
    if (fine()) jewel(a,side*.136,y-.026,-.085,.021);
  }
}

export function shoulder(a: GeoAcc, side: number, width: number) {
  const p = (x: number, y: number, z: number): V3 => [side*(width+x),y,z];
  // Splayed flight feathers recede toward the back. A second rank of shorter
  // coverts folds forward onto the existing shoulder arch.
  for (let i = 0; i < 5; i++) {
    const out = .095 + i*.039 - i*i*.007;
    vane(a,p(-.083+i*.009,.555-i*.013,-.045-i*.012),
      p(out,.76-i*.054,.115-i*.035),.034,.033);
  }
  if (fine()) {
    for (let i = 0; i < 3; i++) {
      vane(a,p(-.061,.539-i*.015,-.137),
        p(.033+.016*i,.651-.053*i,-.064-.028*i),.026,.019);
    }
  }
  jewel(a,...p(-.061,.523,-.146),.043);
  if (fine()) jewel(a,...p(-.061,.523,.146),.038);
}

export function chest(a: GeoAcc, span: number, depth: number) {
  // Keep the back close to the coat while allowing the breast to clear the harness.
  const row = (y: number, w: number, d: number) =>
    ring('y',[0,y,0],span*w,depth*d,16,{
      below:depth*d*.93, lift:(_,q) => -.049*Math.max(0,Math.cos(q))**4,
    });
  for (let i = 0; i < 3; i++) {
    const y = .18 + i*.074, w = .95 + i*.065, d = 1.12 + i*.06;
    const edge = row(y+.016,w+.022,d+.025);
    loft(a,[row(y,w,d),edge],gold);
    loft(a,[edge,row(y+(i===2 ? .153 : .085),w+.035,d+.013)],
      (_,n) => n.z < -.48 ? ivory : 0xbda781);
    if (fine()) loft(a,[row(y-.009,w-.018,d-.016),row(y,w,d)],garnet);
  }

  // Eagle in relief. The outer pinions turn back around the curved ribcage.
  const z = -depth*1.27;
  for (const s of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      const u = .94-i*.105;
      const end = z*Math.sqrt(1-(u/1.12)**2);
      vane(a,[s*.019,.34-i*.015,z-.01],
        [s*span*u,.431-i*.05,end-.004],.022,.018,(end-z)*.35);
    }
  }
  vane(a,[0,.313,z],[0,.194,-depth*1.22],.03);
  jewel(a,0,.337,z-.017,.064);
}
