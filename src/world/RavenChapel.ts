import { Color, Vector3 } from 'three/webgpu';
import { loft, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import type { WonderSite } from './Wonders';
import { gonfalon } from './WonderCraft';

const soot = 0x302a2c, slate = 0x384052, stone = 0x9a8875, limestone = 0xd4c1a3;
const cedar = 0x653e2b, copper = 0xb77235, gold = 0xeeb24f, steel = 0x494746;
const light = new Color(3.55,1.58,.35), blue = new Color(.21,1.16,1.94);
const sides = [-1,1], pi = Math.PI;

function beam(a: GeoAcc, start: V3, end: V3, width: number, color: number, depth = width) {
  const [x,y,z] = start, [u,v,w] = end, dx = u-x, dy = v-y, dz = w-z;
  a.box((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(dx,dy,dz)+.035,width,depth,color,
    0,Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
}

/** Stained glass petals and lead cames on the two surviving gables. */
function rose(a: GeoAcc, face: number, y: number) {
  const x = face*3.56;
  a.prim(UNIT.cyl16,x,y,0,8.15,.31,8.15,soot,0,0,pi/2);
  const point = (t: number, r: number, relief = .18): V3 =>
    [x + face*relief, y + r*Math.cos(t), r*Math.sin(t)];
  const pane = (p: V3, q: V3, r: V3, color: number) =>
    face > 0 ? tri(a,p,q,r,color,1.88) : tri(a,p,r,q,color,1.88);
  for (let i=0; i<12; i++) {
    const t = pi*i/6, l = point(t,1.81), r = point(t+pi/6,1.81);
    const tip = point(t+pi/12,3.52), base = point(t+pi/12,.47);
    pane(base,l,r,0xffbf52);
    pane(l,tip,r,i%2 ? 0x2892a8 : 0x515fbe);
    beam(a,l,tip,.107,copper);
    beam(a,tip,r,.107,copper);
    beam(a,point(t,.33,.21),point(t,3.67,.21),.11,soot);
    beam(a,point(t,3.78,.24),point(t+pi/6,3.78,.24),.23,gold);
    beam(a,point(t,4.13,0),point(t+pi/6,4.13,0),.43,i%2 ? limestone : stone);
    a.prim(UNIT.ico,...point(t,3.07,.19),.42,.43,.43,light);
  }
  a.prim(UNIT.ico,x+face*.28,y,0,.64,1.45,1.45,light);
}

function belfry(w: WonderSite, y: number) {
  const a = w.vista, z = -6.65;
  for (const side of sides) for (const end of sides) {
    const x = side*2.72, k = z+end*2.62;
    a.box(x,y+5.13,k,.93,10.65,1.02,stone);
    for (const height of [1.38,6.5,9.73]) a.box(x,y+height,k,1.25,.28,1.28,limestone);
    beam(a,[x,y+6.68,k],[x,y+9.62,z],.45,limestone,.81);
    beam(a,[x,y+6.68,k],[0,y+9.62,k],.45,limestone,.81);
    a.prim(UNIT.cone4,x,y+12.45,k,1.98,5.9,1.98,slate,0,pi/4);
  }
  a.box(0,y+.42,z,6.56,.91,6.6,soot);
  a.box(0,y+8.77,z,.71,.62,5.28,cedar);
  a.box(0,y+10.18,z,6.84,.82,6.67,stone);
  // Ragged lower skirt and a leaning remnant of the slate spire.
  const squares = [[10.4,3.8,0],[12.5,2.47,.13],[17.5,1.4,.78],[19.4,1.03,1.06]];
  const rings = squares.map(([h,r,shift],row) => Array.from({length:8}, (_,i): V3 => {
    const t=i*pi/4 + pi/8;
    return [shift+r*Math.cos(t),y+h+(row===3 ? .94*Math.sin(i*11) : 0),z+r*Math.sin(t)];
  }));
  loft(a,rings,slate,{capEnd:true,capStart:true});
  for (let i=0; i<8; i+=2) {
    beam(a,rings[1][i],rings[3][i],.14,steel);
    const [x,h,k]=rings[3][i];
    beam(a,[x,h-.37,k],[x+.38,h+.85+(i%3),k+.36],.18,soot);
  }
  beam(a,[1.07,y+19,z],[2.39,y+25,z+.16],.38,cedar);
  beam(a,[2.02,y+23.59,z-1.39],[2.02,y+23.59,z+1.39],.26,copper);

  // The bell swings very slightly on the exposed oak yoke.
  const first = a.vertexCount;
  const profile = [[3.7,2.03],[3.94,2.08],[4.15,1.79],[4.79,1.32],[6.38,1.04],[6.84,.68]];
  loft(a,profile.map(([h,r]) => Array.from({length:12}, (_,i): V3 =>
    [r*Math.cos(i*pi/6),y+h,z+r*Math.sin(i*pi/6)])),copper,{capStart:true,capEnd:true});
  a.box(0,y+7.71,z,.6,1.97,.57,soot);
  for (const [h,d] of [[3.92,4.28],[4.41,3.5],[6.27,2.28]]) a.prim(UNIT.cyl,0,y+h,z,d,.13,d,gold);
  a.prim(UNIT.ico,0,y+3.52,z,1.06,1.43,1.06,steel);
  const pivot = new Vector3(0,y+8.7,z), offset = new Vector3();
  w.move?.(first,(t,m) => {
    m.makeRotationZ(.117*Math.sin(1.25*t));
    m.setPosition(offset.copy(pivot).applyMatrix4(m).negate().add(pivot));
  });
}

/** All full-height ornament hugs the arch's two fixed piers. The upper vault
 * leaves the eight metre passage below clear, including the objective flag. */
function chapel(w: WonderSite) {
  const a = w.vista, near = w.acc(0,0), y = w.h(0,0);
  a.prim(UNIT.prism,0,y+23.3,0,17.44,11.08,6.72,stone,0,pi/2);
  for (const side of sides) {
    const z = side*6.5;
    // An iron screen wraps the fixed piers above the nave. The lancets
    // remain exposed at street level beneath the falling banners.
    for(const face of sides) {
      const x=face*3.3, k=side*8.47;
      a.box(x,y+14.74,k,1.11,10.86,1.41,slate);
      for(const h of [11.14,17.88,20.14])a.box(x,y+h,k,1.43,.51,1.64,copper);
      a.prim(UNIT.cone4,x,y+23.28,k,2.52,6.24,2.52,slate,0,pi/4);
      a.prim(UNIT.ico,x,y+26.36,k,.56,1.23,.56,light);
      beam(a,[x,y+12.15,k],[face*2.67,y+20.94,side*5.93],.72,slate);
      beam(a,[x,y+20.22,k],[face*2.67,y+21.14,side*5.99],.41,limestone);
      gonfalon(a,[face*3.94,y+19.98,k],face*pi/2,2.84,9.62,0x78182d,'spire');
      for(let j=0;j<3;j++){
        const h=17.03+j*1.34;
        a.box(face*3.55,y+h,side*5.58,.24,.78,.78,soot,Math.PI/4);
        a.box(face*3.69,y+h,side*5.58,.14,.39,.39,light,Math.PI/4);
      }
    }
    a.box(0,y+12.86,z,6.7,.67,5.24,stone);
    a.box(0,y+.59,z,6.24,1.26,5.22,steel);
    a.box(0,y+1.23,z,6.38,.24,5.4,limestone);
    a.box(0,y+8.5,z,6.4,.56,5.31,stone);
    beam(a,[0,y+17.94,side*9.4],[0,y+29.12,0],.72,slate,7.2);
    beam(a,[0,y+8.4,side*4],[0,y+12.63,0],.56,stone,6.57);
    for (const end of sides) {
      const x = end*3.16;
      a.box(x,y+6.43,z,.33,9.98,3.81,stone);
      a.box(x+end*.2,y+5.57,z,.21,6.45,2.56,soot);
      a.prim(UNIT.prism,x+end*.2,y+9.87,z,2.56,2.26,.21,soot,0,pi/2);
      for (const rib of sides) {
        const k = z+rib*1.88;
        a.box(x,y+8.61,k,.57,14.63,.42,limestone);
        a.box(x+end*.31,y+5.5,z+rib*.56,.17,5.49,.34,side<0 ? blue : light);
        beam(a,[x+end*.31,y+8.25,z+rib*.56],[x+end*.31,y+9.62,z],.18,copper);
      }
      // Cracked plaster and strips of burnt sandstone.
      for (let j=0; j<6; j++) {
        const k = z+Math.sin(3*j)*.44;
        near.box(end*3.54,y+3.41+j*.83,k,.09,.18+.09*(j%2),1.55+.43*(j%3),steel,side*j*.32);
      }
      beam(near,[end*3.17,y+2.72,z],[end*4.1,y+3.4,z],.12,soot);
      near.box(end*3.62,y+3.38,z,1.24,.14,.18,soot);
      near.box(end*4.08,y+3.01,z,.36,.56,.37,light);
      for (const h of [2.67,3.29]) near.box(end*4.08,y+h,z,.49,.13,.48,copper);
      beam(a,[end*3.44,y+17.9,side*9],[end*3.44,y+28.64,0],.32,limestone);
      beam(a,[end*3.23,y+8.5,side*4],[end*3.23,y+12.81,0],.32,limestone);
    }
    rose(a,side,y+17.87);
    a.box(side*3.38,y+24.23,0,.28,3.37,.79,soot);
    a.box(side*3.58,y+24.23,0,.19,2.41,.36,light);
  }
  belfry(w,y+17.87);
  for (let j=-3; j<=3; j++) {
    const h=2.18+1.6*Math.sin(2.7*j);
    a.box(j*.91,y+17.88+h/2,8.28,.95,h,1.51,j%2 ? limestone : stone);
    if(j%2) beam(a,[j*.91,y+17.91+h,8.28],[j*.91+.38,y+20.1+h,8.73],.21,soot);
  }
  // Charred ribs survive on the outer walls of both ruined side aisles.
  for (const side of sides) {
    const z=side*9, ribs=w.adorn?.(side*12,z)??a;
    for (let i=0; i<3; i++) {
      const x = side*(7.22+i*4.78);
      for (const end of sides) {
        const k=z+end*3.79;
        const lower=i===2?3.14:5.47;
        ribs.box(x,y+lower*.5,k,.73,lower,.74,stone);
        ribs.box(x,y+lower,k,1.23,.49,1.26,limestone);
        ribs.prim(UNIT.cone4,x,y+lower+1.77,k,1.47,3.22,1.47,slate,0,pi/4);
        if(i===0) {
          beam(ribs,[x,y+5.46,k],[side*3.16,y+13.04,side*8.54],.73,slate);
          beam(ribs,[x,y+4.55,k],[side*3.16,y+12.68,side*8.54],.37,limestone);
        }
        if(i<2) {
          const endX=x+side*4.78, mid=x+side*2.39;
          beam(ribs,[x,y+4.56,k],[mid,y+7.03,k],.41,slate);
          beam(ribs,[mid,y+7.03,k],[endX,y+(i===0?4.56:3.31),k],.41,slate);
        }
        beam(ribs,[x,y+1,k],[x,y+4.39,k],.26,cedar);
        const fraction = i===2 && end===side ? .42 : 1;
        beam(ribs,[x,y+4.27,k],[x,y+4.27+fraction*3.48,k+fraction*(z-k)],.31,soot);
        if(i===0) beam(ribs,[x,y+4.25,k],[side*16.95,y+4.25,k],.23,soot);
      }
    }
    beam(ribs,[side*7.2,y+7.72,z],[side*17.81,y+7.72,z],.28,cedar);
    w.smoke(side*15,y+3.71,z+side*3.05,'wreck',{x:side*12,z});
  }
}

function strongpoints(w: WonderSite) {
  for (const p of w.map.props) {
    const {x,z} = p;
    if (p.k !== 'house' || Math.abs(x)<60) continue;
    const house=w.adorn?.(x,z), near=house??w.acc(x,z), a=house??w.vista;
    const y = w.h(x,z), yaw = p.yaw ?? 0;
    const u = Math.cos(yaw), v = Math.sin(yaw), h = p.s!, d = p.d!, width = p.w!;
    const point = (i: number, j: number, k: number): V3 => [x+i*u+k*v,y+j,z+k*u-i*v];
    const bunker = x>0;
    a.box(...point(0,h+.44,0),width+1.04,.48,d+1.18,bunker ? steel : cedar,0,yaw);
    // Short, uneven rows of soil-filled sacks, just inside the roofline.
    for (const side of sides) {
      for (let j=-3; j<=3; j++) {
        const k=side*(d/2-.21);
        a.prim(UNIT.ico,...point(width*j/7,h+.92,k),width*.195,.93,1.37,
          (j+side)%3 ? 0x796b45 : 0x908155,.06,yaw,.08*j);
      }
      near.box(...point(side*1.04,1.54,-d/2-.13),.29,3.11,.28,soot,0,yaw);
      near.box(...point(side*1.04,2.39,-d/2-.34),.34,.52,.22,light,0,yaw);
      near.box(...point(side*1.04,2.69,-d/2-.34),.51,.14,.39,steel,0,yaw);
      for (let k=0; k<4; k++) {
        const i = (1.84+k*(width/2-2.31)/3)*side;
        near.box(...point(i,h/2,-d/2-.03),.18,h,.18,bunker ? stone : cedar,0,yaw);
      }
    }
    near.box(...point(0,3.02,-d/2-.36),3.88,.24,.96,soot,0,yaw);
    near.box(...point(0,2.67,-d/2-.12),1.69,.47,.17,bunker?0xb95c2c:0x456552,0,yaw);
    for (const s of sides) near.box(...point(s*.41,2.67,-d/2-.23),.47,.097,.1,limestone,0,yaw,s*.56);
    if (z>0 && d===9) {
      const [cx,cy,cz]=point(width*.35,h+.64,.4);
      a.prim(UNIT.cyl,cx,cy+1.1,cz,.62,2.24,.62,soot);
      a.prim(UNIT.cyl,cx,cy+2.26,cz,.94,.29,.94,copper);
      w.smoke(cx,cy+2.39,cz,'chimney',p);
    }
  }
}

export function ravenChapel(w: WonderSite) {
  if (w.map.id!=='ravenspike') return;
  chapel(w);
  strongpoints(w);
}
