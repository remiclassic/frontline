import { Color } from 'three/webgpu';
import { loft, quad, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import type { WonderSite } from './Wonders';
import { brazier, gonfalon } from './WonderCraft';
import { signalHouses } from './maps/marches';

const iron = 0x283537, red = 0xa33f29, brass = 0xeaa647, chalk = 0xe8d3ae, blue = 0x2d646a;
const lamp = new Color(3.1, 1.61, .52), signal = new Color(3.45, .23, .07);
const sides = [-1, 1];
const turn = Math.PI * 2;

function beam(a: GeoAcc, p: V3, q: V3, d: number, color: number) {
  const dx = q[0]-p[0], dy = q[1]-p[1], dz = q[2]-p[2];
  a.box((p[0]+q[0])/2, (p[1]+q[1])/2, (p[2]+q[2])/2, d, d, Math.hypot(dx,dy,dz),
    color, -Math.atan2(dy, Math.hypot(dx,dz)), Math.atan2(dx,dz));
}

/** Turn a profile of [height, radius] pairs into flared bronze, stone or copper. */
function turned(a: GeoAcc, x:number, y:number, z:number, color:number, shape:number[][], n=12) {
  loft(a, shape.map(([h,r]) => Array.from({length:n}, (_,i):V3 => [
    x+r*Math.cos(turn*i/n), y+h, z+r*Math.sin(turn*i/n),
  ])), color, {capStart:true, capEnd:true});
}

/** A little wood-burning locomotive with a gold belt and two passenger carriages. */
function express(w: WonderSite, y:number) {
  const a=w.vista, first=a.vertexCount;
  for (const z of [-13, 0, 13]) {
    a.box(0,y+1.26,z,3.82,.62,12.82,iron);
    a.box(0,y+1.58,z,3.93,.23,12.42,red);
    for (const s of sides) for (const dz of [-4.28,-2.35,2.35,4.28]) {
      a.prim(UNIT.cyl,1.31*s,y+.87,z+dz,1.68,.51,1.68,iron,0,0,Math.PI/2);
      a.prim(UNIT.cyl,1.59*s,y+.87,z+dz,1.14,.12,1.14,red,0,0,Math.PI/2);
    }
    const cabin = z===13 ? z-3.75 : z, length = z===13 ? 4 : 11.7;
    a.box(0,y+3.21,cabin,3.66,3.17,length,z===13 ? red : blue);
    a.box(0,y+4.98,cabin,4.07,.41,length+.51,iron);
    a.box(0,y+2.62,cabin,3.74,.19,length+.08,brass);
    for (const s of sides) {
      const windows=z===13?2:6;
      for (let i=0; i<windows; i++) {
        a.box(s*1.84,y+3.78,cabin+(i+.5-windows/2)*1.83,.055,1.23,1.25,i%4===0?lamp:chalk);
      }
      a.box(s*1.73,y+.81,z,.19,.19,8.62,brass);
    }
  }
  a.prim(UNIT.cyl16,0,y+3,15.32,2.88,7.98,2.88,iron,Math.PI/2);
  for (const z of [12.45,15.45,18.8]) a.prim(UNIT.cyl16,0,y+3,z,3,.19,3,brass,Math.PI/2);
  turned(a,0,y,17.42,iron,[[4,1],[4.6,.58],[5.5,.62],[6.63,1.26],[6.97,1.26]]);
  a.prim(UNIT.cyl,0,y+6.66,17.42,2.61,.21,2.61,brass);
  a.prim(UNIT.ico1,0,y+3.12,19.38,1.26,1.26,.86,lamp);
  a.prim(UNIT.dome,0,y+4.2,13.58,1.92,2.8,1.92,brass);
  w.move?.(first,(t,m)=>m.makeTranslation(0,0,44*Math.sin(t*.19)));
}

function trestle(w: WonderSite) {
  const a=w.vista, y=w.h(0,0)+22, rust=0x8e4733;
  // The ends disappear into the high wooded embankments. The middle span frames the camp.
  a.box(0,y-.57,0,6.61,.46,292,iron);
  for(let z=-135;z<=135;z+=2) a.box(0,y-.24,z,4.35,.29,.51,0x74523a);
  for (const s of sides) {
    const x=2.92*s;
    a.box(1.35*s,y-.04,0,.22,.21,292,0xb4a897);
    a.box(x,y-1,0,.63,.83,288,rust);
    a.box(x,y-6.7,0,.58,.62,256,iron);
    for (let i=-16; i<16; i++) {
      const z=i*8, low=i%2===0 ? y-6.7:y-1, high=2*y-7.7-low;
      beam(a,[x,low,z],[x,high,z+8],.44,rust);
      a.box(x,y-3.83,z,.39,5.9,.39,iron);
      a.box(x,y-.32,z,.16,3.23,.16,iron);
      a.box(x,low,z,.73,.94,.94,0xc17e54,Math.PI/4);
      if (i%2===0) a.box(0,y-6.69,z,6.18,.28,.49,iron);
    }
    a.box(x,y+1.14,0,.15,.16,266,0xc28246);
    a.box(x,y+.53,0,.1,.11,266,iron);
  }
  for (const z of signalHouses) {
    const foot = w.h(0,z)+4, upper=y-6.13, near=w.acc(0,z);
    a.box(0,(foot+upper)/2,z,6.74,upper-foot,6.06,0x866856);
    for (const h of [foot+.98,upper-1.17,upper-.23]) {
      a.box(0,h,z,7.83,.53,7.42,0xb39978);
      a.box(0,h-.32,z,7.4,.21,7.16,0x584739);
    }
    for (const s of sides) {
      for(const side of sides) {
        a.box(3.16*s,(foot+upper)/2,z+2.53*side,1.15,upper-foot,1.24,0xa17b65);
        beam(a,[2.82*s,upper-5,z+side*2],[2.82*s,upper-.67,z+side*10],.65,rust);
      }
      near.box(s*3.42,foot+2.65,z,.23,2.26,2.68,iron);
      for (const d of [-.54,.54]) near.box(s*3.57,foot+2.7,z+d,.09,1.58,.81,lamp);
      a.box(3.55*s,y+1.63,z,.24,5.55,.25,iron);
      a.box(3.55*s,y+3.64,z,.6,2.31,1.28,iron);
      a.prim(UNIT.ico,3.93*s,y+3.99,z,.67,.88,.88,z>0?signal:lamp);
      a.box(4.64*s,y+3.02,z,2.79,.46,.31,red,0,0,s*.22);
      a.box(5.62*s,y+3.24,z,.38,.55,.33,chalk,0,0,s*.22);
    }
  }
  express(w,y);
}

/** The bronze birds over the two courts are made from separate, overlapping flight feathers. */
function sunBird(w: WonderSite, x:number, y:number, z:number, k:number) {
  const a=w.vista;
  const p=(u:number,h:number,v:number):V3=>[x+u*k,y+h*k,z+v*k];
  const bronze=0x956035, gold=0xffc657;
  a.prim(UNIT.ico1,...p(0,1.84,0),4.41*k,6.22*k,4.18*k,bronze,-.47);
  a.prim(UNIT.ico1,...p(.1,4,1.91),3.15*k,2.99*k,3.54*k,chalk);
  a.prim(UNIT.cone,...p(.18,3.81,4.01),1.78*k,2.64*k,1.68*k,gold,1.8);
  for (const s of sides) {
    a.prim(UNIT.ico,...p(s*.91,4.32,3.03),.46*k,.47*k,.45*k,iron);
    a.prim(UNIT.ico,...p(s*1.32,-.51,1.18),1.24*k,1.31*k,2.55*k,gold);
    for (let i=0;i<10;i++) {
      const r=5.4+i*1.15, h=.094*r*r-.39*r+1.5;
      const feather=(u:number,v:number,l:number,d:number):V3[]=>[
        p(s*(u+l),v-.58,-d),p(s*u,v+.3,.89-d),p(s*(u-l),v+.58,-d),p(s*u,v-.3,-.62-d),
      ];
      loft(a,[feather(1.05+i*.26,2.27+i*.31,1.06,.12*i),feather(r*.71,2+h*.4,1.57,.28*i),
        feather(r,h,.16,.49*i)], [brass,bronze,0xd38b39][i%3],{capEnd:true,capStart:true});
    }
    beam(a,p(0,3.35,0),p(s*5.81,6.14,-.8),1.51*k,gold);
    beam(a,p(s*5.81,6.14,-.8),p(s*11.26,9.02,-2.7),.93*k,brass);
  }
  const first=a.vertexCount, cy=y+6*k;
  const ray=(i:number,r:number)=>p(Math.sin(turn*i/32)*r,6+Math.cos(turn*i/32)*r,-4.43);
  for(let i=0;i<32;i++) {
    beam(a,ray(i,8.43),ray(i+1,8.43),.44*k,brass);
    beam(a,ray(i,8.21),ray(i,i%4===0?11.19:9.23),.35*k,gold);
    if(i%4===0) a.prim(UNIT.ico,...ray(i,11.24),.92*k,1.12*k,.92*k,lamp);
  }
  w.move?.(first,(t,m)=>{
    const angle=t*.07, c=Math.cos(angle), s=Math.sin(angle);
    m.makeRotationZ(angle).setPosition(x-x*c+cy*s,cy-x*s-cy*c,0);
  });
}

function mountainWatch(w:WonderSite) {
  const a=w.vista, stone=0x7a7e81, snow=0xdce6ec;
  for(const p of w.map.props.filter(p=>p.k==='house')) {
    const {x,z}=p, y=w.h(x,z)+7, detail=w.acc(x,z), tall=x>0, h=tall?23:17;
    const top=y+h, tile=tall ? blue : red;
    // Twin gilded horns frame the moving halo between the corner drums.
    for(const s of sides){
      const p=(u:number,v:number,d:number):V3=>[x+s*u,top+v,z+d];
      const shell=(u:number,v:number,r:number):V3[]=>Array.from({length:8},(_,i)=>
        p(u+r*Math.sin(i*turn/8),v,r*Math.cos(i*turn/8)));
      loft(a,[shell(4.7,-1,1.12),shell(6.29,1.64,1.84),shell(8.36,3.14,1.69),
        shell(9.2,6.08,1.41),shell(9.06,8.13,.8)],brass,{capEnd:p(7.86,11.07,0)});
      a.prim(UNIT.cyl,...p(9.2,6.17,0),3.21,.34,3.21,iron);
      a.prim(UNIT.cyl,...p(8.36,3.21,0),3.81,.47,3.81,iron);
      for(const face of sides){
        gonfalon(a,p(4.37,-2.18,face*5.89),face===1?0:Math.PI,3.1,h*.64,tile,'spire');
        a.box(x+s*6.63,y+2.61,z+face*3.91,2.31,2,2.33,stone);
        brazier(a,[x+s*6.63,y+3.59,z+face*3.91],1.2);
      }
    }
    a.box(x,y+.72,z,16.7,1.55,10.69,stone);
    a.box(x,y+1.64,z,17.2,.44,11.15,snow);
    a.box(x,y+h/2,z,8.57,h,8.57,0x99999b);
    for(const dy of [2.21, h*.59,h-1.25,h]) {
      a.box(x,y+dy,z,10.11,.57,10.11,stone);
      a.box(x,y+dy+.34,z,10.38,.29,10.38,snow);
    }
    for(const s of sides) {
      for(const t of sides) {
        const u=x+4.36*s, v=z+4.36*t;
        a.prim(UNIT.cyl,u,y+h/2+.75,v,2.81,h,2.81,stone);
        for(const dy of [1.7,h*.56,h-1.41,h+.61]) a.prim(UNIT.cyl,u,y+dy,v,3.06,.42,3.06,snow);
        turned(a,u,top+.91,v,tile,[[0,2.06],[.35,2.11],[1.68,1.05],[5.22,.16]],8);
        a.prim(UNIT.ico,u,top+6.17,v,.76,.96,.76,brass);
      }
      for(const d of [-2,0,2]) for(const dy of [h*.36,h*.79]) {
        a.box(x+d,y+dy,z+4.32*s,1.35,3.71,.19,iron);
        a.box(x+d,y+dy,z+4.47*s,.77,3.15,.14,lamp);
        a.box(x+4.32*s,y+dy,z+d,.19,3.71,1.35,iron);
        a.box(x+4.47*s,y+dy,z+d,.14,3.15,.77,lamp);
      }
      const u=x+s*6.45;
      detail.box(u,y-1.37,z+5.21,2.16,6.57,.31,tile);
      for(const offset of [-.86,.86]) detail.box(u+offset,y-1.36,z+5.41,.12,6.46,.11,brass);
      detail.box(u,y-.53,z+5.44,1.08,1.08,.16,brass,0,0,Math.PI/4);
      detail.box(u,y-.53,z+5.56,.59,.59,.14,lamp,0,0,Math.PI/4);
      for(const offset of [2.1,3.78]) {
        const v=x+offset*s;
        detail.box(v,y-3.74,z+5.01,1.11,3.37,.21,iron);
        detail.box(v,y-3.69,z+5.18,.67,2.99,.17,lamp);
        detail.box(v,y-3.69,z+5.29,.83,.19,.13,iron);
      }
    }
    turned(a,x,top+.33,z,stone,[[0,4.11],[.54,4.11],[1.31,2.53],[2.54,2.53],[2.83,3]]);
    a.prim(UNIT.cyl,x,top+3.21,z,6.19,.48,6.19,brass);
    sunBird(w,x,top+4,z,tall?1.18:1);
  }
}

/** Dark slate faces, a lit dial, and a swinging carillon visible between the four corner piers. */
function carillon(w:WonderSite,x:number,z:number) {
  const a=w.vista, y=w.h(x,z)+10, h=x>0?16:12, roof=y+h+10, slate=0x454553;
  a.box(x,y+h/2,z,9.2,h,9.2,0x934639);
  for (const dy of [.41,2.18,h-9.22,h-.91,h+.08,h+10]) {
    a.box(x,y+dy,z,10.84,.64,10.84,slate);
    a.box(x,y+dy+.38,z,11.03,.28,11.03,chalk);
  }
  for(const s of sides) for(const t of sides) {
    const u=x+4.49*s,v=z+4.49*t;
    // Slate flying buttresses carry the lower vault over the rooftop.
    beam(a,[u,y+h-2,v],[x+s*6.16,y+1,z+t*5.6],1.18,slate);
    beam(a,[u,y+h-3,v],[x+s*6.16,y+2,z+t*5.6],.46,chalk);
    a.box(x+s*6.16,y+1,z+t*5.6,1.41,2.46,1.41,slate);
    gonfalon(a,[u,y+h+1,v+t*.94],t===1?0:Math.PI,1.8,h*.72,0x51233a,'spire');
    a.box(u,(roof+y)/2,v,1.55,roof-y,1.55,0xbf8663);
    for(const dy of [1.04,h-8.55,h+.8,h+7.97,h+10.73]) a.box(u,y+dy,v,1.86,.61,1.86,chalk);
    turned(a,u,roof+1,v,blue,[[0,1.43],[.63,1.24],[6.29,.08]],8);
    a.prim(UNIT.ico,u,roof+7.38,v,.76,1.2,.76,brass);
    for(const [dx,dz] of [[s,0],[0,t]]) {
      beam(a,[u,y+h+5.81,v],[u-3.97*dx,y+h+9.22,v-3.97*dz],.66,chalk);
    }
  }
  const cy=y+h-4.95;
  for(let j=0;j<4;j++) {
    const yaw=j*Math.PI/2,s=Math.sin(yaw),c=Math.cos(yaw);
    const p=(u:number,v:number,d:number):V3=>[x+s*d+c*u,cy+v,z+c*d-s*u];
    for(const [d,r,ink] of [[4.68,7.71,slate],[4.93,7.16,brass],[5.1,6.63,lamp]] as const)
      a.prim(UNIT.cyl16,...p(0,0,d),r,.24,r,ink,Math.PI/2,yaw);
    for(let i=0;i<12;i++) {
      const t=turn*i/12;
      a.box(...p(Math.sin(t)*2.78,Math.cos(t)*2.78,5.26),.21,.63,.1,iron,0,yaw,-t);
    }
    for(const [u,v] of [[-1.79,.82],[1.21,2.15]]) beam(a,p(0,0,5.36),p(u,v,5.36),.28,iron);
    a.prim(UNIT.ico,...p(0,0,5.43),.58,.58,.58,red);
  }
  turned(a,x,roof+.32,z,slate,[[0,7.29],[.5,7.32],[3.57,4.12],[4.91,3.83],[5.19,4.04],[5.49,2.19]],16);
  for(let i=0;i<8;i++) {
    const angle=i*turn/8, p=(r:number,h:number):V3=>[x+r*Math.sin(angle),roof+h,z+r*Math.cos(angle)];
    beam(a,p(7.4,.86),p(4.22,3.98),.24,brass);
    a.prim(UNIT.cone,...p(4.05,6.35),.86,4.94,.86,slate);
  }
  turned(a,x,roof+5.67,z,brass,[[0,2.46],[.65,2.61],[.91,1.8],[4.54,1.8],[5,2.4]]);
  a.prim(UNIT.cyl,x,roof+8.41,z,3.84,2.81,3.84,lamp);
  turned(a,x,roof+10.41,z,blue,[[0,3.37],[.38,3.41],[3.88,.81],[9.25,.13]]);
  a.prim(UNIT.ico,x,roof+19.66,z,1.1,1.23,1.1,brass);
  const first=a.vertexCount, pivot=roof-1.82;
  a.box(x,pivot,z,1.1,.93,8.77,iron);
  turned(a,x,pivot,z,0xc37b2f,[[-5.69,3.04],[-5.31,3.09],[-4.48,2.26],[-1.26,1.61],[-.83,1.43],[-.29,.77]]);
  for(const [dy,d] of [[-5.39,6.32],[-4.36,4.79],[-1.51,3.61]]) a.prim(UNIT.cyl16,x,pivot+dy,z,d,.23,d,brass);
  a.prim(UNIT.ico1,x,pivot-6.14,z,1.38,1.51,1.38,iron);
  w.move?.(first,(t,m)=>{
    const angle=.29*Math.sin(t*2.14+x),c=Math.cos(angle),s=Math.sin(angle);
    m.makeRotationZ(angle).setPosition(x-x*c+pivot*s,pivot-x*s-pivot*c,0);
  });
}

function bellDistrict(w: WonderSite) {
  // Trace the wet stones along both banks. Keep the lock and the bridge approaches open.
  for (const s of sides) {
    for (let i=-17;i<18;i++) {
      const z=i*6;
      if(Math.abs(z)<8 || Math.abs(z+89)<12 || (s>0 && Math.abs(z-21)<8)) continue;
      const x=10.4*s, a=w.acc(x,z), y=w.h(x,z);
      a.box(x,y-.94,z,1.27,1.92,5.97,[0x655354,0x62544e,0x80736a][(i+18)%3]);
      a.box(x,y+.018,z,1.35,.17,5.95,0xab9c8b);
      if (i%3!==0) continue;
      const u=x+.16*s;
      a.prim(UNIT.cyl6,u,y+.33,z,.65,.74,.65,iron);
      a.prim(UNIT.cyl6,u,y+.67,z,.83,.16,.83,brass);
      a.box(u,y+1.74,z,.18,2.13,.18,iron);
      a.box(u,y+2.85,z,.78,.19,.78,iron);
      a.box(u,y+3.4,z,.59,.93,.59,lamp);
      for(const k of sides)a.box(u+k*.31,y+3.41,z,.074,1.04,.34,iron);
      a.box(u,y+3.91,z,.94,.12,.94,brass);
      a.prim(UNIT.cone4,u,y+4.21,z,1.36,.79,1.36,blue,0,Math.PI/4);
    }
  }
  for(const p of w.map.props) {
    if(p.k!=='house' || !p.s) continue;
    const {x,z}=p,y=w.h(x,z),a=w.adorn?.(x,z)??w.acc(x,z);
    if(p.w===13) carillon(w,x,z);
    const d=(p.d??10)/2, e=(p.w??12)/2;
    const side=p.yaw ? 1:-1;
    a.box(x,y+p.s-.16,z,2*e+.46,.36,2*d+.46,chalk);
    for(let floor=1;floor*3<p.s;floor++) for(let i=-1;i<=1;i++) {
      const h=y+1.31+3*floor,u=x+(e-2)*i;
      const pane=(r:number,b:number,depth:number,paint:number)=>{
        const v=z+(d+depth)*side;
        quad(a,[u-r*side,h-b,v],[u+r*side,h-b,v],[u+r*side,h+b,v],[u-r*side,h+b,v],paint);
      };
      pane(1.12,1.31,.048,0x492f2c);
      pane(.88,1.14,.067,(Math.abs(x)+i+floor)%4?0x42515c:0xffbc63);
      pane(.068,1.15,.087,0x432e29);
    }
    if (Math.abs(x)%3===0) {
      a.box(x+3,y+p.s+.88,z,1.62,2.88,1.48,0x7b4739);
      a.box(x+3,y+p.s+2.32,z,1.88,.42,1.71,iron);
      if (Math.abs(z)<100) w.smoke(x+3,y+p.s+2.52,z,'chimney',p);
    }
  }
}

export function marchWonders(w: WonderSite): void {
  if (w.map.id === 'briarwood') trestle(w);
  if (w.map.id === 'greywatch') mountainWatch(w);
  if (w.map.id === 'mourning') bellDistrict(w);
}
