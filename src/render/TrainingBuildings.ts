import * as THREE from 'three/webgpu';
import { type GeoAcc, UNIT } from '../world/Geo';
import { masonry, spire } from '../world/Keep';
import { fin, hash, loft, quad, ring, shade, transformSince, type V3 } from './creatures/Sculpt';

const sides = [-1, 1], gold = 0xffc457, oak = 0x92512e, timber = 0x4e2b22, pine = 0xd08a47;
const ivory = 0xffe0a6, sandstone = 0xccae8b, stone = 0x917862, iron = 0x3f3740, red = 0xb61c25;
const royal = { ...masonry('rain'), trim: gold, roof: 0x385bae };
const glass = new THREE.Color(2.46, 1.28, .27), ember = new THREE.Color(4.6, .69, .053);

/** Pitched timber trusses face the road. Staggered slate courses give each
 * building a distinct roof even when viewed from directly overhead. */
function gable(a: GeoAcc, x: number, z: number, y: number, w: number, d: number, h: number, color: number) {
  const slope = Math.atan2(h, w / 2), rows = Math.ceil(Math.hypot(h, w / 2) / .77);
  const columns = Math.ceil(d / .68), step = d / columns;
  a.prim(UNIT.prism, x, y + h / 2, z, w, h, d, timber);
  for (const s of sides) {
    const face = z + s * d / 2;
    a.prim(UNIT.prism, x, y + h / 2, face, w - .42, h - .16, .13, 0xe5bc81);
    a.box(x, y, face, w + .16, .27, .37, timber);
    a.box(x, y + h / 2, face, .26, h, .31, timber);
    for (const t of sides) {
      const u = x + t * w / 4;
      a.box(u, y + h / 2, face, Math.hypot(h, w / 2) + .34, .31, .39, timber, 0, 0, -t * slope);
      a.box(u, y + h / 2 + .16, face, Math.hypot(h, w / 2) + .36, .07, .41, gold, 0, 0, -t * slope);
      a.box(u, y + h * .24, face, .18, h * .52, .29, timber);
      a.box(x + t * w * .124, y + h * .26, face, Math.hypot(h / 2, w / 4), .17, .283, timber, 0, 0, t * slope);
    }
    a.box(x + s * w / 2, y - .076, z, .32, .31, d + .37, timber);
    for (let i = 0; i < rows; i++) {
      const point = (r: number, c: number): V3 => [
        x + s * w * .5 * (1 - r / rows), y + h * r / rows + .089,
        z + s * (Math.max(0, Math.min(c, columns)) * step - d / 2),
      ];
      for (let j = 0; j < columns + (i % 2); j++) {
        const c = j - (i % 2) * .5;
        quad(a, point(i,c), point(i+1,c), point(i+1,c+1), point(i,c+1),
          shade(color, .87 + .21 * hash(i * 65 + j + s)));
      }
      a.box(...point(i, columns / 2), .12, .082, d + .05, shade(color,.75), 0, 0, -s * slope);
    }
  }
  a.box(x, y + h + .08, z, .34, .26, d + .62, gold);
  for (const s of sides) a.prim(UNIT.ico,x,y+h+.2,z+s*d*.5,.42,.74,.42,gold);
}

function standard(a: GeoAcc, x: number, y: number, z: number, size: number) {
  a.box(x,y,z,1.43*size,.16,.18,gold);
  a.box(x,y-.88*size,z,size,1.76*size,.11,red);
  a.box(x,y-1.76*size,z,.705*size,.705*size,.11,red,0,0,Math.PI/4);
  for (const s of sides) {
    a.box(x+s*.47*size,y-.88*size,z,.075,1.79*size,.15,gold);
    a.prim(UNIT.ico,x+s*.72*size,y,z,.22,.27,.22,gold);
  }
  a.box(x,y-.82*size,z+.071,.39*size,.39*size,.08,gold,0,0,Math.PI/4);
}

function turret(a: GeoAcc, x: number, z: number, r: number, y: number, rise: number) {
  const band = (h: number, radius: number, depth: number, c: number) =>
    a.prim(UNIT.cyl,x,h,z,radius*2,depth,radius*2,c,0,Math.PI/8);
  band(y/2-.1, r, y+.2, sandstone);
  band(.48, r+.18, 1, stone);
  band(y-2.63, r+.09, .38, stone);
  band(y-2.34, r+.24, .28, ivory);
  band(y-2.12, r+.17, .16, gold);
  band(y-.34, r+.15, .34, ivory);
  for (let i=0; i<8; i++) {
    const t = i * Math.PI / 4;
    const trim = (k: number,h: number,w: number,height: number,c: number | THREE.Color) =>
      a.box(x+Math.sin(t)*k,h,z+Math.cos(t)*k,w,height,.17,c,0,t);
    trim(r*.923, y-1.25, .72, 1.53, 0x412d39);
    trim(r*.923+.04, y-1.26, .42, 1.13, glass);
    trim(r*.923+.14, y-1.12, .62, .096, timber);
    trim(r*.923+.17, y-2, .87, .16, ivory);
    trim(r*.923+.05, y-2.89, .46, .79, ivory);
    if (i%2===0) trim(r*.923, y-4.32, .29, 1.28, iron);
  }
  spire(a,x,y,z,r*1.37,rise,royal);
  // Gild the lower lip of the second slate course, following Keep.spire.
  const seam=(angle: number,t: number): V3 =>
    [x+Math.cos(angle)*r*(1.035-t*.73), y+rise*(.124+t*.21), z+Math.sin(angle)*r*(1.035-t*.73)];
  for (let i=0;i<8;i++) {
    const u=i*Math.PI/4, v=u+Math.PI/4;
    quad(a,seam(u,0),seam(u,.074),seam(v,.074),seam(v,0),gold);
  }
}

function keep(a: GeoAcc) {
  a.box(0,.13,-.4,17.5,.66,11.9,stone);
  a.box(0,2.4,-1,15.8,4.8,8.8,sandstone);
  a.box(0,4.83,-1,16.28,.31,9.21,ivory);
  a.box(-1.5,4,-1.28,6,7.9,8.15,sandstone);
  gable(a,-1.5,-1.28,7.92,7.2,9.05,3.22,royal.roof);
  for (const s of sides) {
    a.box(-1.5+s*1.05,6.42,2.84,1.01,2.34,.25,iron);
    a.box(-1.5+s*1.05,6.42,2.98,.64,2.06,.16,glass);
    a.box(-1.5+s*1.05,6.82,3.06,.95,.12,.14,timber);
    a.box(s*6,1.62,4.66,5.81,3.32,1.2,sandstone);
    a.box(s*6,3.26,4.66,5.96,.26,1.56,ivory);
    a.box(s*6,.29,4.66,6.12,.73,1.57,stone);
    for (let j=0;j<3;j++) {
      const x=s*(5.27+j*1.38);
      a.box(x,1.99,5.27,.31,1.26,.13,iron);
      a.box(x,1.37,5.34,.68,.19,.26,ivory);
    }
    for (let i=0; i<5; i++) a.box(s*(3.64+i*1.18),3.69,4.66,.67,.72,1.3,sandstone);
    turret(a,s*7.93,.74,2.19,7.44,4.52);
    a.box(s*3.15,2.38,5,2.79,4.86,3.28,sandstone);
    a.box(s*3.15,.49,5,3.14,1.14,3.64,stone);
    a.box(s*3.15,4.72,5,3.27,.43,3.69,ivory);
    for (const t of sides) for (const u of sides) a.box(s*3.15+t*1.13,5.28,5+u*1.29,.84,.83,.89,sandstone);
    standard(a,3.15*s,4.56,6.83,1.43);
  }
  turret(a,-6.17,-4.95,1.69,8.91,3.57);
  turret(a,1.9,-3.65,2.86,10.42,5.36);
  // Recessed gate behind a ring of dressed limestone voussoirs.
  a.box(0,1.92,4.7,3.58,3.87,2.16,0x382328);
  for (let i=-4; i<=4; i++) a.box(i*.366,2.1,5.83,.15,3.49,.16,oak);
  for (let i=0; i<4; i++) a.box(0,.53+i*.75,5.91,3.67,.143,.169,iron);
  a.box(0,3.85,5,3.79,.85,2.86,sandstone);
  a.box(0,4.32,5,4.36,.29,3.18,ivory);
  for (let i=-1;i<=1;i++) a.box(i*1.14,4.82,6.13,.73,.74,.78,sandstone);
  for (let i=-5; i<=5; i++) {
    const u=i*Math.PI/11;
    a.box(Math.sin(u)*1.75,1.91+Math.cos(u)*1.75,6.29,.578,i===0?.84:.63,.62,i===0?gold:i%2?ivory:sandstone,0,0,-u);
    if (Math.abs(i)>1) {
      const h=2.08+Math.cos(u)*1.48;
      a.box(Math.sin(u)*1.74,(3.62+h)/2,5.73,.53,3.62-h,1.33,sandstone);
    }
  }
  for (const s of sides) a.box(1.75*s,.98,6.29,.6,2,.62,ivory);
  for (let i=0; i<4; i++) a.box(0,.09*i,7.73-.49*i,4.19,.23,.63,i%2?stone:sandstone);
}

function barrel(a: GeoAcc, x: number, z: number) {
  const hoop = (r: number,y: number) => ring('y',[x,y,z],r,r,10);
  loft(a,[hoop(.59,0),hoop(.71,.85),hoop(.59,1.61)],
    c => Math.round(Math.atan2(c.z-z,c.x-x)*5/Math.PI)%2 ? oak : 0xac6537,{capEnd:true});
  for (const y of [.22,1.36]) a.prim(UNIT.cyl16,x,y,z,1.28,.14,1.28,iron);
}

function smithy(a: GeoAcc) {
  a.box(.6,2.38,-1.55,8.8,4.82,8.63,0xdbbc8d);
  gable(a,.6,-1.01,4.82,10.14,10.51,3.52,0xbf4329);
  a.box(-6.27,1.59,-.58,4.87,3.42,7.28,sandstone);
  gable(a,-6.26,-.54,3.37,5.76,8.39,2.22,0xd15c2f);
  a.box(-6.3,1.72,3.09,1.93,1.96,.24,timber);
  a.box(-6.3,1.72,3.25,1.68,1.71,.19,glass);
  for (let i=-1; i<=1; i++) a.box(-6.3+i*.48,1.71,3.38,.146,1.94,.136,iron);
  // Tapered stone chimney with a hollow collar for the smoke plume.
  for (let i=0; i<10; i++) {
    const w=2.42-i*.077;
    a.box(-3.15,4+i*.68,.35,w,.709,w,shade(stone,.86+.22*hash(i)));
    for (const s of sides) a.box(-3.15+s*w*.23,4+i*.68,.35+w*.5,w*.46,.61,.12,s===(i%2?1:-1)?sandstone:stone);
  }
  a.box(-3.15,10.49,.35,2.29,.36,2.29,stone);
  a.box(-3.15,10.67,.35,1.64,.04,1.64,0x312124);
  for (const s of sides) {
    a.box(-3.15+s*.93,10.8,.35,.39,.3,2.21,ivory);
    a.box(-3.15,10.8,.35+s*.93,1.57,.3,.39,ivory);
    const x=.6+s*3.74;
    a.box(x,2.36,3.65,.49,4.89,.52,timber);
    a.box(x,.47,3.65,.87,1.03,.86,stone);
    a.box(x,1.02,3.65,.57,.17,.59,gold);
    a.box(.6+s*2.14,4.01,3.72,2.84,.37,.42,timber,0,0,s*.56);
    a.box(8.62,1.88,3.65*s,.49,3.76,.52,timber);
    a.box(8.62,.47,3.65*s,.87,1.03,.86,stone);
    a.box(8.62,1.02,3.65*s,.57,.17,.59,gold);
  }
  a.box(6.71,4.27,-.25,5.35,.37,8.81,0xa93721,0,0,-.23);
  for (let i=0;i<8;i++) a.box(4.42+i*.66,4.45+.54-i*.155,-.25,.126,.09,8.91,0x773120);
  standard(a,8.62,3.67,4,1.1);
  for (const s of sides) {
    a.box(6.73,.82,-1.82+s*1.31,.33,1.56,.36,timber);
    for (let j=0;j<4;j++) a.box(6.73,1.57+j*.18,-1.85,.87,.13,3.42,iron);
  }
  a.box(.6,2.18,2.9,5.91,4.42,.42,0x472627);
  a.box(.6,.62,3.77,6.11,1.19,1.86,stone);
  a.box(.6,1.23,3.87,5.82,.26,1.72,iron);
  a.box(.6,1.43,3.93,5.22,.16,1.24,ember);
  for (let i=-5;i<=5;i++) {
    const x=.6+i*.45,h=.77+hash(i+12)*1.24;
    a.prim(UNIT.cone,x,1.44+h*.5,3.55,1.14,h,.87,ember,0,0,.37*Math.sin(i));
    a.prim(UNIT.ico,x,1.68,4.22,.72,h*.52,.68,glass);
  }
  // White-hot steel on a stump anvil, and a whetstone on a timber trestle.
  a.prim(UNIT.cyl,-.54,.49,6,1.28,1.01,1.28,oak);
  a.box(-.54,1.25,6,.85,.59,.74,iron);
  a.box(-.54,1.66,6,1.76,.34,.88,iron);
  fin(a,[.34,1.54,6],[.34,1.82,6],[1.21,1.82,6],.43,iron);
  a.box(-.37,1.87,6,1.85,.08,.18,glass);
  a.prim(UNIT.cyl16,5.65,1.26,4.77,2.42,.64,2.42,0xc6b496,Math.PI/2);
  for (const s of sides) a.box(5.65,.6,4.77+s*.53,.43,1.3,.38,oak);
  a.prim(UNIT.cyl,5.65,1.27,4.77,.37,1.74,.37,iron,Math.PI/2);
  barrel(a,-4.76,4.61);
  barrel(a,-8.42,3.89);
}

function crate(a: GeoAcc, x: number, z: number, y=0) {
  const h=y+.71;
  a.box(x,h,z,1.45,1.42,1.45,oak);
  for (const s of sides) {
    a.box(x+.68*s,h,z,.15,1.5,1.57,pine);
    a.box(x,h+.66*s,z,1.56,.167,1.59,pine);
    a.box(x,h+.664*s,z,1.23,.175,1.28,0xa46535);
    a.box(x,h+.662*s,z+.779,1.52,.128,.096,pine);
    a.box(x,h,z+.762,1.72,.132,.113,pine,0,0,s*Math.PI/4);
  }
  a.box(x,h+.78,z,1.72,.11,.152,pine,0,.785);
}

function wagon(a: GeoAcc, x: number, z: number, yaw: number) {
  const start=a.vertexCount;
  a.box(0,.99,0,2.52,.46,4.9,oak);
  for (const s of sides) {
    a.box(s*1.25,1.58,0,.16,1.15,5,pine);
    a.box(0,1.42,s*2.47,2.59,.62,.17,oak);
    for (const t of sides) {
      const v=t*1.65;
      a.prim(UNIT.cyl16,s*1.39,.88,v,1.76,.31,1.76,iron,0,0,Math.PI/2);
      a.prim(UNIT.cyl16,s*1.4,.88,v,1.41,.33,1.41,timber,0,0,Math.PI/2);
      for (let j=0;j<5;j++) a.box(s*1.58,.88,v,.07,1.39,.11,pine,j*Math.PI/5);
      a.prim(UNIT.cyl,s*1.66,.88,v,.39,.24,.39,gold,0,0,Math.PI/2);
    }
  }
  // Three canvas bows separated by leather straps, open at both ends.
  const bow = (v: number,r: number): V3[] => Array.from({length:11},(_,j) => {
    const t=(j-5)*Math.PI/10;
    return [r*Math.sin(t),1.97+1.23*r*Math.cos(t),v];
  });
  for (let i=0;i<3;i++) {
    const v=(i-1)*1.66;
    loft(a,[bow(v-.83,1.31),bow(v,1.49),bow(v+.83,1.31)],i===1?0xffe4af:0xffefc9,{open:true});
    const strap = v-.83;
    loft(a,[bow(strap-.05,1.35),bow(strap+.05,1.35)],oak,{open:true});
  }
  loft(a,[bow(2.44,1.35),bow(2.54,1.35)],oak,{open:true});
  transformSince(a,start,new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0,z));
}

function depot(a: GeoAcc) {
  a.box(3.4,2.28,-2.33,10.83,4.66,7.47,0xb77944);
  gable(a,3.4,-2.33,4.59,12.31,8.18,3.4,0x398468);
  a.box(3.4,2.09,1.52,5.89,4.18,.39,timber);
  for (let i=-4;i<=4;i++) a.box(3.4+i*.59,2.04,1.78,.569,3.91,.17,i%2?oak:0x9f6032);
  for (const s of sides) {
    a.box(3.4+1.33*s,2.1,1.89,4.62,.22,.18,timber,0,0,-s*.974);
    a.box(3.4,2.065+1.795*s,1.96,5.55,.22,.17,timber);
    for (const offset of [2.93,5.14]) a.box(3.4+s*offset,2.27,1.66,.32,4.54,.45,timber);
    standard(a,3.4+s*4.1,4.56,1.9,1.47);
    a.box(3.4+s*5.48,2.49,-2.4,.21,.22,7.57,timber);
    for (let i=0;i<4;i++) a.box(3.4+s*5.47,2.27,1.28-i*2.38,.32,4.54,.37,timber);
  }
  a.box(-3.62,3.62,-1.07,4.48,.22,6.25,oak,0,0,.19);
  for (let i=0; i<9; i++) a.box(-5.65+i*.48,3.37+i*.092,-1.07,.41,.18,6.32,pine,0,0,.19);
  for (const s of sides) a.box(-5.41,1.61,-1.08+2.76*s,.31,3.36,.36,timber);
  for (let i=0;i<3;i++) {
    crate(a,5.65+1.68*i,4.98);
    crate(a,-3.56,-2.61+1.65*i);
  }
  crate(a,6.54,4.95,1.51);
  crate(a,8.26,4.96,1.51);
  crate(a,8.96,3.19);
  crate(a,4.42,6.62);
  barrel(a,-1.31,2.74);
  barrel(a,-2.84,2.69);
  wagon(a,-8.41,-1.93,.24);
  wagon(a,-6.94,4.47,1.21);
}

/** All three miniatures share the same local ground plane and face +Z. */
export function trainingBuilding(group: 'Roles' | 'Tools' | 'Logistics', a: GeoAcc): void {
  if (group === 'Roles') keep(a);
  else if (group === 'Tools') smithy(a);
  else depot(a);
}
