import { Color } from 'three/webgpu';
import { loft, quad, ring, tri, type V3 } from '../render/creatures/Sculpt';
import { gonfalon } from './WonderCraft';
import { UNIT, type GeoAcc } from './Geo';
import { masonry, spire } from './Keep';
import type { WonderSite } from './Wonders';

const gold = 0xf5b745, iron = 0x283844, oak = 0x653b2b, ivory = 0xffe6ad;
const ember = new Color(3.4, 1.55, .35), ice = new Color(.51, 1.62, 2.63);
const sides = [-1, 1], turn = Math.PI * 2;

function beam(a: GeoAcc, p: V3, q: V3, d: number, color: number | Color) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  a.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2,
    d, d, Math.hypot(dx, dy, dz) + .08 * d, color,
    -Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz));
}

/** Lantern room under a flared copper roof. The outside frame follows the eight flat glass faces. */
function lantern(a: GeoAcc, x: number, y: number, z: number, r: number, roof: number, snow = false) {
  const band = (v: number, width: number, h: number, color: number | Color) =>
    a.prim(UNIT.cyl, x, y + v * r, z, width * r, h * r, width * r, color);
  band(0, 2.47, .32, iron);
  band(.17, 2.39, .095, gold);
  band(.88, 1.89, 1.36, ember);
  for (let i = 0; i < 8; i++) {
    const t = turn * i / 8;
    a.box(x + Math.sin(t) * r, y + .86 * r, z + Math.cos(t) * r, .23 * r, 1.53 * r, .23 * r, oak, 0, t);
  }
  band(.54, 2.1, .084, iron);
  band(1.47, 2.18, .16, iron);
  spire(a, x, y + 1.64 * r, z, 1.56 * r, 2.75 * r, { ...masonry(snow ? 'snow' : 'rain'), roof });
}

/** Two-sided festival cloth strung between existing structures. */
function garland(a: GeoAcc, left: V3, right: V3, sag: number, n: number, size: number, color: number) {
  const point = (t: number): V3 => [
    left[0] + (right[0] - left[0]) * t,
    left[1] + (right[1] - left[1]) * t - sag * t * (1 - t) * 4,
    left[2] + (right[2] - left[2]) * t,
  ];
  for (let i = 0; i < n; i++) {
    const p = point((i + .12) / n), q = point((i + .88) / n), tip = point((i + .55) / n);
    tip[1] -= size * (i % 4 ? .7 : 1);
    tip[2] += size * .23;
    const ink = [gold, color, ivory, color][i % 4];
    beam(a, point(i / n), point((i + 1) / n), .059 * size, iron);
    tri(a, p, q, tip, ink);
    tri(a, q, p, tip, ink);
    if (i % 4 === 0) a.prim(UNIT.ico, ...tip, size * .23, size * .35, size * .23, ember);
  }
}

/** Ornamental gateway pairs are seated on the fixed rail posts, outside the moving deck. */
function crossing(w: WonderSite, x: number, z: number, height: number, roof: number) {
  const a = w.vista, snow = w.map.weather.precip === 'snow';
  for (const side of sides) {
    const u = x + side * 11, top = height + 3;
    const fine = w.acc(u, z);
    for (const sign of sides) {
      const v = z + sign * 3.49;
      a.box(u, 3 + height / 2, v, .47, height, .46, iron);
      for (const dy of [1.18, height * .57, height - .45]) {
        fine.box(u, 3 + dy, v, .64, .25, .66, oak);
        fine.box(u, 3.17 + dy, v, .69, .09, .69, gold);
      }
      lantern(a, u, top, v, .76, roof, snow);
      beam(a, [u, top - 3.6, v], [u, top - .2, z + sign * .73], .23, gold);
      beam(a, [u, top - .1, v], [x + side * 16.4, 3.54, v], .13, iron);
    }
    a.box(u, top - .15, z, .73, .63, 7.78, oak);
    a.box(u, top + .26, z, .91, .21, 7.92, snow ? 0xeaf4ff : gold);
    const crest: V3 = [u, top - .48, z];
    a.box(...crest, .9, 1.54, 1.54, roof, Math.PI / 4);
    a.box(...crest, 1.01, 1.1, 1.1, gold, Math.PI / 4);
    a.prim(UNIT.ico, ...crest, 1.19, .84, .84, snow ? ice : ember);
    if (!snow) garland(fine, [u, top - .4, z - 3.4], [u, top - .4, z + 3.4], .8, 9, .91, roof);
    else for (let i = -8; i <= 8; i++) {
      const len = .36 + .59 * Math.cos(i * 3) ** 2;
      fine.prim(UNIT.cone, u, top - .42 - len / 2, z + i * .4, .29, len, .29, 0xb7dbed, Math.PI);
    }
  }
}

/** A celestial dial wraps the original communications mast. A second lantern crowns the service house. */
function orrery(w: WonderSite, x: number, z: number, scale: number, roof: number, snow = false) {
  const a = w.vista, base = w.h(x, z), y = base + 26, radius = 8 * scale;
  const grove=w.map.id==='ironwood';
  if(grove){
    // An open-sided woodland observatory on the existing radio mast. Leave
    // a clear ground storey between the four feet of the relay.
    for(const [h,d,c] of [[6,7.9,roof],[6.41,8.31,gold],[12.87,8.96,gold],[13.44,10.21,roof],[15.51,10.16,gold]]) {
      a.prim(UNIT.cyl,x,base+h,z,d,.51,d,c);
    }
    a.prim(UNIT.cyl,x,base+9.45,z,6.82,6.11,6.82,0xe1ce94);
    a.prim(UNIT.cyl,x,base+14.57,z,9.49,2.21,9.49,0x154030);
    for(let i=0;i<8;i++){
      const theta=i*turn/8;
      const p=(r:number,h:number):V3=>[x+r*Math.sin(theta),base+h,z+r*Math.cos(theta)];
      // Petal-shaped gold ribs carry a second observation deck.
      const q=(r:number,h:number):V3=>[x+r*Math.sin(theta+.39),base+h,z+r*Math.cos(theta+.39)];
      beam(a,p(3.84,11.43),q(6.82,16.2),.49,gold);
      beam(a,q(6.82,16.2),p(5.33,19.1),.34,roof);
      beam(a,p(5.33,19.1),p(4.17,15.47),.25,gold);
      a.prim(UNIT.ico,...p(5.33,19.1),.76,1.87,.76,ice);
      const pt=(j:number):V3=>[x+6.68*Math.sin(theta+j*turn/16),base+16.12,z+6.68*Math.cos(theta+j*turn/16)];
      for(let j=0;j<2;j++)beam(a,pt(j),pt(j+1),.41,gold);
      a.box(...p(3.11,9.72),1.61,4.71,1.01,roof,0,theta);
      a.box(...p(3.5,9.72),.85,3.92,.35,ice,0,theta);
      a.box(...p(4.62,14.43),1.1,1.1,.62,gold,0,theta,.785);
      if(i%2===0)gonfalon(a,p(4.76,13.36),theta,2.58,6.23,roof,'sprig');
      else {
        const stalk=[[3.1,0,.58],[2.94,4.06,.64],[4.04,7.35,.63],[4.2,10.47,.47],[5.84,15.81,.35]];
        loft(a,stalk.map(([r,h,d])=>ring('y',p(r,h),d,d,7)),oak);
        for(let j=0;j<3;j++){
          beam(a,p(4,7),p(5.86+j*.67,9.1+j*1.6),.29,oak);
          a.prim(UNIT.ico,...p(6+j*.67,9.1+j*1.6),4.02,2.21,3.86,[0x22795a,0x669645,0xa7b742][j],.27,theta);
        }
      }
    }
  }
  for (const [yaw, pitch, mul, color] of [[0, .28, 1, gold], [1.84, -.5, .9, gold], [-.37, 1.44, 1.18, roof]]) {
    const first=a.vertexCount;
    const arc = (t: number): V3 => {
      const u = Math.cos(t) * radius * mul, v = Math.sin(t) * radius * mul;
      return [x + u * Math.cos(yaw) + v * Math.sin(pitch) * Math.sin(yaw), y + v * Math.cos(pitch),
        z - u * Math.sin(yaw) + v * Math.sin(pitch) * Math.cos(yaw)];
    };
    for (let i = 0; i < 32; i++) {
      const p = arc(i * turn / 32);
      beam(a, p, arc((i + 1) * turn / 32), scale * (grove?.51:.32), color);
      if (i % 8 === 0) {
        a.prim(UNIT.ico, ...p, scale, scale * 1.48, scale, snow ? ice : ember);
        beam(a, [x, y, z], p, .12, iron);
      }
    }
    w.move?.(first,(t,m)=>{
      const angle=t*(mul===1?.091:mul<1?-.121:.056);
      m.makeRotationY(angle);
      m.setPosition(x-x*Math.cos(angle)-z*Math.sin(angle),0,z+x*Math.sin(angle)-z*Math.cos(angle));
    });
  }
  const d=grove?7.6:5.42;
  a.prim(UNIT.ico1, x, y, z, d, d, d, snow||grove ? ice : ember);
  const fine = w.acc(x, z);
  for (const s of sides) for (const t of sides) {
    beam(fine, [x + 2.2 * s, base + 2, z + 2.2 * t], [x + 1.53 * s, base + 14, z + 1.53 * t], .34, roof);
    for (const h of [1, 2.45, 3.65]) fine.box(x + 2.2 * s, base + h, z + 2.2 * t, .48, .15, .48, gold);
    beam(a, [x + 1.5 * s, base + 11, z + 1.5 * t], [x + 4.1 * s, base + 16, z + 4.1 * t], .36, oak);
    lantern(a, x + 4.1 * s, base + 16, z + 4.1 * t, .86, roof, snow);
  }
  for (const h of [15.7, 16.1]) a.box(x, base + h, z, 8.65, .31, 8.65, h < 16 ? gold : roof);
  lantern(w.adorn?.(x+9,z-7)??fine, x + 9, w.h(x + 9, z - 7) + 3.1, z - 7, .82, roof, snow);
}

/** Beyond the southern chart edge, a merchant fleet under full sail. The billowing cloth is drawn on both faces. */
function merchant(a: GeoAcc, x: number, z: number, k: number, color: number) {
  const p = (u: number, y: number, v: number): V3 => [x + k * u, y * k, z + k * v];
  const hull = (y: number, length: number, width: number) => Array.from({ length: 20 }, (_, i) => {
    const t = turn * i / 20, bend = Math.cos(t);
    return p(length * bend, y + 2.3 * bend ** 4, width * Math.sin(t));
  });
  loft(a, [hull(-3, 24, 4), hull(3.8, 30, 7), hull(7, 32, 7)], oak, { capEnd: true });
  for (const y of [4, 6.75]) {
    const r = hull(y, y < 5 ? 30.2 : 32, 7.08);
    for (let i = 0; i < r.length; i++) beam(a, r[i], r[(i + 1) % r.length], k * .39, gold);
  }
  for (let i = -5; i <= 5; i++) {
    const u = i * 4;
    a.box(...p(u, 5.48, -7 * Math.sqrt(1 - (u / 31) ** 2)), 1.9 * k, 1.47 * k, .48 * k, ember, 0, .007 * u);
  }
  beam(a, p(23, 7, 0), p(42, 14, 0), k * .68, oak);
  for (const [mast, top] of [[-18, 34], [0, 45], [18, 39]]) {
    beam(a, p(mast, 6, 0), p(mast, top, 0), k * .75, iron);
    beam(a, p(mast, top - 3, 0), p(mast + 17, 8, 0), .14 * k, iron);
    garland(a, p(mast, top, 0), p(mast - 8, top - 1, 0), .48 * k, 1, 2.3 * k, color);
    for (let j = 0; j < 3; j++) {
      const h = top - 3 - j * (top - 13) / 3, width = 5.1 + j * 1.27;
      const cloth = (i: number, t: number) => p(mast + (i / 3 - 1) * width * (1 + .14 * t),
        h - t * (top - 15) / 3, (i - 3) * .95 - 3.3 * Math.sin(t * Math.PI));
      beam(a, cloth(0, 0), cloth(6, 0), .45 * k, oak);
      for (let i = 0; i < 6; i++) for (let f = 0; f < 4; f++) {
        const b = cloth(i, f / 4), c = cloth(i + 1, f / 4), d = cloth(i + 1, (f + 1) / 4), e = cloth(i, (f + 1) / 4);
        const ink = i === 0 || i === 5 || j === 1 && i >= 2 && i <= 3 ? color : ivory;
        quad(a, b, c, d, e, ink);
        quad(a, e, d, c, b, ink);
      }
    }
  }
}

function coast(w: WonderSite, shattered: boolean) {
  const a = w.vista, shore = (w.map.size ?? 600) / 2;
  merchant(a, -30, shore + 39, 1.55, shattered ? 0xa52f30 : 0x10757c);
  merchant(a, 108, shore + 66, 1.06, 0xd58629);
  merchant(a, -157, shore + 82, .9, 0x326477);
  if (!shattered) {
    orrery(w, -52, 122, .82, 0x157170);
    return;
  }
  for (const p of w.map.props.filter(p => p.k === 'lighthouse')) {
    const { x, z } = p, y = w.h(x, z), fine = w.acc(x, z);
    for (let i = 0; i < 16; i++) {
      const pt = (j: number, height: number, r: number): V3 => [x + r * Math.cos(j * turn / 16), y + height, z + r * Math.sin(j * turn / 16)];
      beam(fine, pt(i, 19, 2.39), pt(i, 20.17, 2.39), .084, iron);
      beam(fine, pt(i, 20.17, 2.39), pt(i + 1, 20.17, 2.39), .12, gold);
      if (i % 2 === 0) beam(a, pt(i, 17, 1.54), pt(i, 18.85, 2.45), .15, oak);
    }
    for (let j = 0; j < 4; j++) a.prim(UNIT.cyl16, x, y + 3.31 + j * 3.8, z, 5.96 - .6 * j, .19, 5.96 - .6 * j, gold);
    garland(a, [x, y + 18.8, z], [x < 0 ? -14 : 12, w.h(x < 0 ? -14 : 12, 221) + 24.48, 221], 8, 39, 2.56, 0x137080);
  }
  const dock = w.h(2, 183);
  for (const s of sides) lantern(a, 2 + 7 * s, dock + 7.63, 183, 1.43, 0x287479);
  garland(w.acc(2, 183), [-19, w.h(-14, 221) + 11, 217], [17, w.h(12, 221) + 11, 217], 3.1, 25, 1.16, 0xc4432a);
}

/** A pair of great sandstone arches, suspended between the permanent drums over each keep entrance. */
function sunGates(w: WonderSite) {
  const a = w.vista;
  for (const side of sides) {
    const x = 130 * side, z = -side, y = w.h(side * 129, 11) + 13;
    const color = side > 0 ? 0x23636b : 0xab3425;
    for (const sign of sides) {
      const v = z + sign * 11;
      a.prim(UNIT.cyl, x, y + 3.25, v, 1.88, 7.5, 1.88, 0xb56e40);
      for (let j = 0; j < 5; j++) a.prim(UNIT.cyl, x, y + 1 + j * 1.3, v, 2.13, .31, 2.13, j % 2 ? color : gold);
      lantern(a, x, y + 7, v, 1.79, color);
      // A matched pair of carved sandstone tusks rises outside the arch.
      const tooth=[[1,1,.9],[3,3.2,1.7],[6.4,3.7,1.65],[10.5,3.43,1.29],[14.5,2.27,.74]];
      const point=(u:number,h:number):V3=>[x,y+h,v+sign*u];
      loft(a,tooth.map(([h,u,r])=>ring('y',point(u,h),r,r,8)),0xffdca0,{capEnd:point(.55,17.58)});
      for(const [h,u,r] of tooth.slice(1,4))a.prim(UNIT.cyl,...point(u,h),r*2.16,.54,r*2.16,gold);
      a.box(x,y+2.16,v,4.54,.41,4.56,color);
      a.box(x,y+2.49,v,4.69,.22,4.72,gold);
      for(const face of sides)gonfalon(a,[x+face*2.36,y+2.45,v],face*Math.PI/2,3.01,5.14,color,'spire');
    }
    const arch = (i: number, u: number, r: number): V3 => [x + u, y + 1 + 9 * r * Math.sin(i * Math.PI / 24), z + 11 * r * Math.cos(i * Math.PI / 24)];
    for (let i = 0; i < 24; i++) {
      beam(a, arch(i, 0, 1), arch(i + .97, 0, 1), 1.68, i % 2 ? 0xc68549 : 0xefbc72);
      for (const sign of sides) beam(a, arch(i, sign * .91, .99), arch(i + 1, sign * .91, .99), .24, color);
      if (i % 3 === 0) a.prim(UNIT.ico, ...arch(i, 0, 1.14), 1.08, 1.7, 1.08, gold);
    }
    a.box(x, y + 9.95, z, 2.13, 3.1, 3.1, color, Math.PI / 4);
    a.box(x, y + 9.95, z, 2.25, 2.23, 2.23, gold, Math.PI / 4);
    a.prim(UNIT.ico1, x, y + 9.95, z, 3, 1.82, 1.82, ember);
    garland(w.acc(x, z), [x, y + 2.3, z - 11], [x, y + 2.3, z + 11], 3.1, 21, 1.36, color);
  }
}

/** Frostbite's power lines follow the real pylons and span the road beside the station. */
function railway(w: WonderSite) {
  const a = w.vista, line = w.map.props.filter(p => p.k === 'pylon');
  for (const [i, p] of line.entries()) {
    const { x, z } = p, y = w.h(x, z);
    a.box(x, y + 25.6, z, 1, .79, 10.7, iron);
    for (const s of sides) {
      lantern(a, x, y + 26, z + s * 4.78, .82, 0x385576, true);
      beam(a, [x, y + 22, z], [x, y + 25.6, z + s * 4.53], .43, 0xbb4a34);
      if (!i) continue;
      const prev = line[i - 1], h = w.h(prev.x, prev.z);
      const sag = (t: number): V3 => [x + (prev.x - x) * t, y + 25.33 + (h - y) * t - 18 * t * (1 - t), z + s * 4.44];
      for (let j = 0; j < 12; j++) beam(a, sag(j / 12), sag((j + 1) / 12), .128, iron);
    }
  }
  const y = w.h(-24, 36), fine = w.acc(-24, 36);
  // The freight station takes a sawtooth profile with alternating
  // clerestories. The loading canopy at the east end remains uncovered.
  for(const s of sides){
    const v=36+s*6.49;
    for(let i=0;i<3;i++){
      const u=-29.77+i*5.75;
      if(s===1)a.prim(UNIT.prism,u,y+7.83,36,6.02,2.58,13.01,0x4b322c);
      for(const t of sides) {
        beam(a,[u,y+9.16,v],[u+t*3.18,y+6.42,v],.47,oak);
        if(s===1)a.box(u+t*1.55,y+7.91,36,4.37,.5,14.86,0xeaf6ff,0,0,-t*.71);
      }
      a.box(u,y+7.23,v+s*.26,1.96,.74,.32,ember);
      a.box(u,y+7.23,v+s*.45,.14,1,.15,iron);
      gonfalon(a,[u,y+6.63,v+s*.27],s>0?0:Math.PI,1.67,3.47,0x244878,'star');
    }
    a.box(-24,y+6.54,v,18.27,.65,.87,oak);
  }
  lantern(a, -26, y + 6.89, 36, 2.67, 0x346272, true);
  // Snow guards, corbels and uneven ice teeth along both station eaves.
  for(const s of sides){
    const v=36+s*7.24;
    a.box(-24,y+6.77,v,18.85,.34,.51,0xeaf6ff);
    a.box(-24,y+6.43,v,18.77,.35,.39,0x2f4863);
    for(let i=0;i<25;i++){
      const d=.32+.79*Math.sin(i*1.75+s)**4;
      fine.prim(UNIT.cone4,-32.87+.73*i,y+6.52-d/2,v+.12*s,.26,d,.32,0xa6dbf6,Math.PI);
    }
    for(let i=0;i<4;i++){
      const u=-32.49+5.71*i;
      beam(fine,[u,y+6.36,v],[u,y+5,v-s*1.35],.31,oak);
      fine.box(u,y+6.34,v,.58,.56,.47,gold);
    }
    a.box(-26,y+7.54,36+s*2.51,6.63,.41,.54,0x34516c);
    a.box(-26,y+10.07,36+s*2.27,5.48,.19,.33,gold);
  }
  for (const s of sides) {
    const z = 36 + s * 5.76;
    lantern(fine, -17.74, y + 6.09, z, .85, 0x34426e, true);
    a.box(-30, y + 7.46, z, 1.18, 4.1, 1.12, 0x934736);
    a.box(-30, y + 9.56, z, 1.42, .39, 1.36, ivory);
    w.smoke(-30, y + 9.8, z, 'chimney');
  }
  garland(fine, [-11.47, y + 4.1, 30.2], [-11.47, y + 4.1, 41.8], .51, 13, .59, 0xbf3628);
}

/** A shallow chased copper basin and flowers on the fixed stone sill in the village square. */
function well(w: WonderSite, x: number, z: number) {
  const a = w.acc(x, z), y = w.h(x, z);
  a.prim(UNIT.cyl16, x, y + .875, z, 2.81, .054, 2.81, 0x3c8b89);
  for (let i = 0; i < 16; i++) {
    const t = turn * i / 16, c = Math.cos(t), s = Math.sin(t);
    a.box(x + c * 1.29, y + .932, z + s * 1.29, .32, .23, .49, i % 2 ? 0xba7244 : 0xcf914c, 0, -t);
    a.box(x + c * 1.45, y + .715, z + s * 1.45, .116, .173, .17, gold, 0, -t, .785);
    if (i % 8 === 0) continue;
    for (let j = 0; j < 3; j++) {
      const v = t + (j - 1) * .103, u = x + 1.31 * Math.cos(v), b = z + 1.31 * Math.sin(v);
      a.prim(UNIT.ico, u, y + 1.08, b, .23, .29, .28, (i + j) % 2 ? 0x758d34 : 0x486632, .51, t);
      if ((i + j) % 3) a.prim(UNIT.ico, u, y + 1.215, b, .129, .139, .137, [0xf8aa30, 0xbe3048, 0xffe8a8][i % 3]);
    }
  }
  for (const s of sides) {
    a.box(x + s * 1.12, y + 2.27, z, .27, .21, .27, gold);
    beam(a, [x + s * 1.12, y + 1.85, z], [x + s * .56, y + 2.45, z], .116, oak);
    a.box(x, y + 2.18, z + s * .28, .08, .6, .06, iron);
    a.prim(UNIT.ico, x, y + 1.92, z + s * .28, .3, .4, .3, ember);
  }
  lantern(w.vista, x + 7, w.h(x + 7, z + 7) + 13.47, z + 7, 1.28, 0x8c3427);
}

/** Cableway from the lift station through the three pylons to a snowy refuge outside the map. */
function cableway(w: WonderSite) {
  const a = w.vista, z = -(w.map.size ?? 600) / 2 - 24, high = w.h(-188, z) + 56;
  a.box(-188, high - 37, z, 16, 74, 16, 0x736456);
  lantern(a, -188, high, z, 10, 0x3c5970, true);
  const hut = w.acc(-208, -126), roof = w.h(-208, -126) + 5.4;
  hut.box(-208, roof, -126, 9.65, .22, 7.62, 0xe2f4ff);
  hut.box(-208, roof+2.35,-126,9.38,.39,7.82,0xd8ebff);
  lantern(a, -208, roof + 2.62, -126, 1.97, 0x415772, true);
  // Upper station keeper's lodge. The cable winds in below the eaves.
  hut.box(-208,roof+1.06,-126,8.92,2.31,6.73,0xa05432);
  for(const s of sides) {
    const x=-208+s*4.57, z=-126+s*3.44;
    hut.box(x,roof+1.21,-126,.11,1.46,5.93,ember);
    hut.box(-208,roof+1.21,z,8.09,1.46,.14,ember);
    for(let j=-3;j<=3;j++){
      hut.box(x,roof+1.2,-126+j*1.04,.19,1.96,.19,oak);
      hut.box(-208+j*1.38,roof+1.2,z,.17,1.96,.21,oak);
    }
    hut.box(-208,roof+2.09,z,10.18,.36,.91,oak);
    hut.box(-208,roof+2.37,z,10.28,.27,.94,0xf0f8ff);
    hut.box(x,roof+2.23,-126,1.1,.48,8.52,0xe8f8ff);
    for(const t of sides){
      const edge=x+t*.29;
      beam(hut,[edge,roof+1.44,z],[edge+t*.65,roof+2.17,z],.23,oak);
    }
    gonfalon(hut,[-208+s*3.78,roof+2.21,-122.28],0,1.69,3.01,0x8e211d,'star');
  }
  for (const s of sides) {
    const x = -208 + s * 4;
    for (const end of sides) {
      const v = -126 + end * 3;
      hut.box(x, roof - 2.74, v, .45, 4.7, .45, oak);
      for (let j = 0; j < 5; j++) hut.box(x, roof - 4.74 + .91 * j, v, .52, .123, .52, j % 2 ? 0x992f2a : gold);
      beam(hut, [x, roof - 2, v], [x - 1.72 * s, roof - .43, v], .23, oak);
      hut.prim(UNIT.ico, x, roof - 1.18, v + end * .24, .44, .79, .41, ember);
    }
    hut.box(x, roof - .36, -126, .72, .37, 7.55, 0x923d2f);
    hut.box(-208, roof - .38, -126 + s * 3.58, 9.6, .34, .35, 0x99392a);
  }
  garland(hut, [-212, roof - .5, -122.44], [-204, roof - .5, -122.44], .6, 12, .69, 0x2e6566);
  const stations: V3[] = [[-208, w.h(-208, -126) + 5, -126], ...[[-208, -158], [-200, -220], [-192, -290]]
    .map(([x, v]): V3 => [x, w.h(x, v) + 26, v]), [-188, high, z]];
  for (let i = 1; i < stations.length; i++) {
    const [x, y, v] = stations[i], [u, h, q] = stations[i - 1];
    const cable = (t: number, side: number): V3 => [
      u + t * (x - u) + side * 2.9, h + t * (y - h) - 11 * t * (1 - t), q + t * (v - q),
    ];
    for (const s of sides) {
      for (let j = 0; j < 10; j++) beam(a, cable(j / 10, s), cable((j + 1) / 10, s), .127, iron);
      if (i === 1) continue;
      const [cx, cy, cz] = cable(s < 0 ? .36 : .69, s);
      const first=a.vertexCount;
      const hue = s < 0 ? 0xbc3827 : 0x166770;
      a.box(cx, cy - 1, cz, .25, 2, .25, iron);
      a.box(cx, cy - 2.13, cz, 3.62, .37, 4.26, hue);
      a.box(cx, cy - 3.1, cz, 3.23, 1.68, 3.91, ember);
      a.box(cx, cy - 4.46, cz, 3.51, 1.27, 4.12, hue);
      a.box(cx, cy - 4, cz, 3.58, .15, 4.21, gold);
      for (const sign of sides) for (let b = -1; b <= 1; b++) {
        a.box(cx + sign * 1.61, cy - 3.11, cz + b * 1.93, .17, 1.78, .19, iron);
      }
      w.move?.(first,(t,m)=>{
        const [tx,ty,tz]=cable(.5+.405*s*Math.sin(t*.084+.35),s);
        m.makeTranslation(tx-cx,ty-cy,tz-cz);
      });
    }
  }
}

export function highlandWonders(w: WonderSite): void {
  const { id, objectives } = w.map;
  if (['valley', 'ironwood', 'coast', 'shattered', 'frost', 'alpine'].includes(id)) {
    for (const o of objectives) if (o.site === 'village') well(w, o.x, o.z);
  }
  switch (id) {
    case 'ironwood':
      orrery(w, -27, -19, 1.23, 0x196457);
      crossing(w, 104, 0, 6.9, 0x196457);
      break;
    case 'valley':
    case 'frost': {
      const snowy = id === 'frost', b = objectives.find(o => o.site === 'bridge')!, r = w.map.terrain.river!;
      const x = r.x + r.a1 * Math.sin(b.z * r.f1) + r.a2 * Math.sin(b.z * r.f2 + r.p2);
      crossing(w, x, b.z, snowy ? 9 : 7, snowy ? 0x324777 : 0x9c3124);
      if (snowy) orrery(w, -30, -140, .9, 0x324777, true);
      else {
        const y = w.h(-171, -64);
        lantern(w.adorn?.(-171,-64)??w.vista, -171, y + 7.4, -64, 1.6, 0x91382d);
        garland(w.adorn?.(-171,-64)??w.acc(-175, -52), [-182, w.h(-182, -47) + 7, -47], [-171, y + 8, -64], 1.7, 16, 1, 0xb53d32);
      }
      break;
    }
    case 'coast': case 'shattered': coast(w, id === 'shattered'); break;
    case 'twinfang': sunGates(w); break;
    case 'frostbite': railway(w); break;
    case 'alpine': cableway(w); break;
  }
}
