import { woodland } from './WoodlandBark';
import { Color, Matrix4 } from 'three/webgpu';
import { fin, hash, loft, quad, ring, transformSince, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import type { WonderSite } from './Wonders';
import { brazier, gonfalon } from './WonderCraft';
import { FINISH } from './Finishes';
import { lobe } from './Forest';

const { sin, cos, atan2, hypot, PI } = Math;
const tau = 2 * PI, sides = [-1, 1];
const brass = 0xe9aa4d, bronze = 0x9a562a, slate = 0x303a45, timber = 0x55332c;
const amber = new Color(4.2, 1.78, .32), jade = new Color(.24, 3, 2.27), coal = new Color(6, .35, .042);

function beam(a: GeoAcc, p: V3, q: V3, d: number, color: number | Color, width = d) {
  const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2];
  a.box(p[0] + x/2, p[1] + y/2, p[2] + z/2, width, hypot(x,y,z) + d*.14, d, color, atan2(hypot(x,z), y), atan2(x,z));
}

function drum(a: GeoAcc, x: number, y: number, z: number, r: number, h: number, c: number | Color) {
  a.prim(UNIT.cyl, x,y,z, 2*r,h,2*r, c);
}

/** Turned timber or stone with a stepped radial profile. */
function turned(a: GeoAcc, x: number, y: number, z: number, c: number, profile: [number,number][], n = 12) {
  loft(a, profile.map(([level,r]) => ring('y', [x,y+level,z], r,r,n)), c, { capStart: true, capEnd: true });
}

function pendant(a: GeoAcc, [x,y,z]: V3, drop: number, r: number, c: Color) {
  a.box(x,y-drop/2,z, r*.09,drop,r*.09, bronze);
  a.prim(UNIT.ico, x,y-drop,z, 2*r,3.6*r,2*r,c);
  for (const side of sides) {
    drum(a,x,y-drop+side*r,z,r*.78,r*.28,brass);
    a.box(x+side*.76*r,y-drop,z,r*.14,2.1*r,r*.14,timber);
  }
  a.prim(UNIT.cone,x,y-drop-1.96*r,z,r,.93*r,r,brass,PI);
}

/** The great tree straddles the existing twin piers. Its two root systems
 * twist together above the arch, leaving the original road clear. */
function antlerTree(w: WonderSite) {
  const x=-45, z=-121, y=w.h(x,z), a=w.vista, detail=w.acc(x,z);
  const bark=woodland?[0x51483b,0x776551,0x3b3630,0x9c8468]:[0x573128,0x764632,0x512d25,0x935536];
  const leaves=[0x9c2d15,0xf04e17,0xff8514,0xffae26,0xffd648];
  for(const side of sides) {
    const roots: [number,number,number,number][] = [
      [6.5,0,0,2.05],[6.5,10,0,2.38],[6.5,15,.1,3.11],[5.1,19,-1.5,3.64],
      [2.9,23,-2.2,4.14],[.1,31,1.1,3.9],[-3.8,38,2.1,3.8],[-4.6,48,1.5,2.5],[-1,58,0,1.2],
    ];
    loft(a, roots.map(([u,v,t,r],i)=>ring('y',[x+u*side,y+v,z+t*side],r,r,14,{rot:i*.146,jitter:.12,seed:i})),
      (_,n)=>bark[Math.floor(2.01+(n.x+n.z)*1.32)],{capEnd:true});
    // Hawthorn reliefs run down the two faces of the road gate.
    for (const face of sides) {
      const p=(u:number,v:number):V3=>[x+6.5*side+u,y+v,z+face*3.08];
      // The root fan follows the two stone piers. Its crotch is up above the lintel.
      for(let i=-1;i<=1;i++){
        const root=(u:number,v:number,d:number):V3=>[x+side*u,y+v,z+face*d];
        loft(a,[ring('y',root(7.42+i*2.18,-.38,3.97+.62*i),1.13,1.39,6),
          ring('y',root(7.24+i*1.82,3.17,3.63),1.25,1.52,6),
          ring('y',root(6.48+i*1.21,7,3.3+i*.58),1.23,1.14,6),
          ring('y',root(7.81+i*1.68,14,3.29),1.38,1.28,6),
          ring('y',root(6.2+i*2,18,3.51),2.11,1.86,6),
          ring('y',root(2.8+i*1.6,25,1.64),1.9,1.72,6)],bark[i+2]);
        const rootTip=root(11+i*2.47,.08,5.1+i);
        loft(a,[ring('y',rootTip,.56,.57,6),ring('y',root(8+i*1.2,1.72,3.1),1.35,1.46,6),
          ring('y',root(7+i,5.98,3.24),1.18,1.22,6)],bark[(i+1)%3]);
      }
      for (let i=0;i<7;i++){
        const h=1.2+i*1.6;
        for(const t of sides) {
          beam(detail,p(0,h),p(t*1.27,h+.93),.12,brass);
          beam(detail,p(t*1.27,h+.93),p(t*1.39,h+1.53),.12,brass);
        }
        detail.prim(UNIT.ico,...p(0,h+.65),.54,.94,.29,i%3?bronze:amber);
      }
    }
  }
  // Suspended shrine. Two living roots embrace the high windows. The
  // pendant stops well above the carriage arch between the existing piers.
  for(const face of sides) {
    const p=(u:number,h:number,d:number):V3=>[x+u,y+h,z+face*d];
    for(const sign of sides) {
      const rib=[[6.7,5,4.5],[8.6,12,4.5],[8.2,17,4.25],[5,23,4.19],[2,25,4.06],[0,30,3.94]];
      for(let i=1;i<rib.length;i++) {
        const pt=(j:number,k:number)=>p(sign*rib[j][0],rib[j][1],rib[j][2]+k);
        beam(a,pt(i-1,0),pt(i,0),1.39,bark[1]);
        beam(a,pt(i-1,.77),pt(i,.77),.237,brass);
        if(i<4) {
          a.prim(UNIT.ico,...pt(i,.84),1.04,1.68,.73,amber);
          beam(a,pt(i,0),p(sign*(9+i*1.61),rib[i][1]+2.3,4),.52,bark[0]);
        }
      }
      for(let i=0;i<8;i++){
        const edge=(j:number,r:number)=>p(sign*r*cos(j*PI/8),19.52+6*sin(j*PI/8),5);
        if(sign===1)beam(a,edge(i,6.75),edge(i+1,6.75),.53,brass);
        const d=i/7,u=sign*(7+17*d),h=25+7*d-4*sin(PI*d);
        const q=p(u,h,4.9+d);
        if(i>0)beam(a,p(u-sign*17/7,25+i-1-4*sin(PI*(d-1/7)),4.9+d-1/7),q,.16,bronze);
        if(i%4===1)pendant(detail,q,1.1+hash(i)*3,.43,amber);
      }
      beam(a,p(sign*24,32,5.9),p(sign*4,30,0),1.69,bark[1]);
      beam(a,p(sign*24,32,5.9),p(sign*30,36,9),1.09,bark[3]);
      for(let j=0;j<8;j++)lobe(a,p(sign*(21+j*1.47),32+sin(j*4)*2+j*.67,5+4*cos(j*3)),4.85,2.61,leaves,j,2,1,true);
    }
    pendant(a,p(0,25.41,5.21),6.2,1.56,jade);
  }
  // Long, irregular limbs support a crown of overlapping copper leaves.
  for(let i=0;i<13;i++) {
    const t=i*2.39996, h=29+2.05*i, reach=(i<9?22:13)+10*hash(i);
    const at=(d:number,lift:number,bend=0):V3=>[x+cos(t+bend)*d,y+h+lift,z+sin(t+bend)*d];
    const tip=at(reach,11);
    loft(a,[ring('y',at(0,-1),2.48,2.48,8),ring('y',at(reach*.45,3,.27),2.01,2.01,8),
      ring('y',at(reach*.81,6),1.35,1.35,8),ring('y',tip,.52,.52,8)],bark[i%4],{capEnd:true});
    // Shallow shelves of shade, russet and sunlit gold break up the crown.
    // Smaller, cheaper facets let the twigs and a few sky holes show through.
    for(let k=0;k<8;k++) {
      const row=Math.floor(k/3), bend=(k%3-1)*.28+.05*sin(k+i);
      const pos=at(reach+7*sin(k*2+i)-row*1.4,7+row*3.1+hash(19*i+k)*3,bend);
      const r=9+9*hash(91*k+i);
      a.prim(UNIT.ico,...pos,r*1.31,r*.57,r*1.41,leaves[row+Number(hash(i*10+k)>.34)],.18,t,.11,.23);
      if(k<3) {
        const rim=at(reach+r*.64,7+row*3.1,bend);
        lobe(a,rim,r*.355,r*.223,leaves,i*40+k,2,1.16,true);
        if(k===0 && i%2)pendant(detail,rim,4+hash(i)*5,.44,amber);
        const twig=at(reach*.72,4,.5*bend);
        beam(a,twig,pos,.79,bark[i%4]);
        for(let j=0;j<2;j++){
          const tip:V3=[pos[0]+r*.61*cos(t+j*2),pos[1]+1.8,pos[2]+r*.61*sin(t+j*2)];
          a.prim(UNIT.ico,...tip,r*.61,r*.36,r*.71,leaves[2+(j+i)%3],.2,j);
        }
      }
    }
    if(i<9) {
      const elbow=at(reach*.79,4,.17),tip=at(reach*1.27,5,.22);
      loft(a,[ring('y',at(reach*.35,2,.27),1.55,1.55,6),ring('y',elbow,1.42,1.42,6),
        ring('y',at(reach*.94,3,.19),.92,.92,6),ring('y',tip,.55,.55,6)],bark[i%4]);
      for(let j=0;j<3;j++){
        const end=at(reach*1.27,6+j*1.41,.16+j*.09);
        a.prim(UNIT.ico,...end,11,5,13,leaves[2+j],.22,t,.04);
      }
    }
    if(i%4===0)for(const s of sides) {
      const stem=at(reach*.81,6);
      stem[0]+=s;
      pendant(detail,stem,4+hash(90+i*s)*9,.41+hash(i+76)*.47,amber);
    }
  }
  for(const s of sides) pendant(detail,[x+2.7*s,y+13,z],2.9,.65,amber);
}

/** Whalebone spires rest on the towers. Lantern chains need both supports. */
function lanternReach(w: WonderSite) {
  const towers: V3[]=[[-26,w.h(-26,-14)+9.3,-14],[27,w.h(27,15)+9.3,15]];
  const bone=0xf7daad, dark=0x29473d;
  for(const [x,y,z] of towers) {
    const ornament=w.adorn?.(x,z), a=ornament??w.vista, near=ornament??w.acc(x,z);
    turned(a,x,y,z,dark,[[-1,1.83],[.1,2.71],[1,1.6],[5,.95],[6.5,1.66],[7.6,.91],[13,.47],[16,.1]]);
    for(const h of [0,1.3,4.8,6,7.5,11.5,14.4]) drum(a,x,y+h,z,h<.5?2.8:h<8?1.62:.65,.29,brass);
    for(let i=0;i<8;i++){
      const t=i*tau/8, h=i%2?13:18;
      const p=(r:number,v:number):V3=>[x+cos(t)*r,y+v,z+sin(t)*r];
      loft(a,[ring('y',p(1,.2),.78,.78,6),ring('y',p(4.1,h*.35),.6,.6,6),
        ring('y',p(4.72,h*.7),.47,.47,6),ring('y',p(3.94,h*.9),.26,.26,6)],bone,{capEnd:p(2.4,h)});
      pendant(near,p(4.51,h*.6),4.15,.47,i%2?amber:jade);
    }
    a.prim(UNIT.ico1,x,y+15.65,z,3.74,8.05,3.74,jade);
    for(let i=0;i<3;i++)drum(a,x,y+13.8+i*1.6,z,i===1?1.97:1.72,.17,brass);
    a.prim(UNIT.cone,x,y+20.18,z,2.55,3.1,2.55,brass);
    // Octagonal tide gallery carried on the old trestle. The skirt steps
    // inwards below the deck to expose the line of the original piles.
    turned(a,x,y,z,0x624437,[[-2.61,1.4],[-.87,3.22],[-.6,3.44],[-.39,3.44]],8);
    for(let i=0;i<8;i++){
      const pt=(k:number,r:number,h:number):V3=>[x+cos(k*PI/4)*r,y+h,z+sin(k*PI/4)*r];
      for(const h of [.22,1.14])beam(a,pt(i,3.38,h),pt(i+1,3.38,h),.17,h===.22?timber:brass);
      beam(a,pt(i,3.38,-.68),pt(i,3.38,1.41),.22,timber);
      beam(a,pt(i,1.42,-4.11),pt(i,3.36,-.65),.38,timber);
      if(i%2===0)pendant(near,pt(i,3.38,1.22),1.73,.35,amber);
    }
  }
  const a=w.adorn?.(-26,-14,27,15)??w.vista;
  for(const side of sides){
    const p=(t:number):V3=>[-26+53*t, towers[0][1]*(1-t)+towers[1][1]*t+9+3*side-5*sin(PI*t), -14+29*t+side*2.5*sin(PI*t)];
    for(let i=0;i<30;i++){
      beam(a,p(i/30),p((i+1)/30),.12,timber);
      if(i%2===1)pendant(a,p(i/30),.86+hash(side*i)*1.15,.31,(i+side)%6?amber:jade);
    }
  }
}

/** Ragged volcanic cone outside the north boundary. Fissure edges use
 * the same ridges as the rock, so each stream really follows the slope. */
function fireMountain(w: WonderSite) {
  const a=w.vista, x=-25, z=-398, sidesN=64;
  const slope=[[151,6],[127,40],[110,66],[91,96],[80,116],[66,136],[53,155],[46,170],[35,177],[28,168],[18,155]];
  const faces=slope.map(([radius,height],j)=>Array.from({length:sidesN},(_,i):V3=>{
    const theta=i*tau/sidesN;
    const r=radius*(.944+.08*sin(7*theta)+.091*hash(i)+.08*hash(i+70*j));
    return [x+1.34*r*sin(theta),height+(hash(i+j*53)-.5)*11+8*sin(4*theta),z+Math.min(93,r*.7)*cos(theta)];
  }));
  const stone=[0x332729,0x482e2b,0x633c34,0x513632,0x83513c];
  for(let i=0;i<sidesN;i++){
    const k=(i+1)%sidesN;
    for(let j=0;j<faces.length-1;j++){
      const m=faces[j], n=faces[j+1];
      const hot=j>=8 || j>=3 && (i===1||i===11||i===43||i===51||i===57);
      for(const [p,q,r] of [[m[i],m[k],n[i]],[m[k],n[k],n[i]]]) {
        tri(a,p,q,r,hot?0xff390f:stone[Math.floor(hash(i*34+j+q[1]) * stone.length)],hot?2.9:1);
      }
    }
  }
  // Orange tributaries, each with a narrower, hotter core.
  for(const i of [0,3,6,14,24,36,48,55,60,63]){
    for(let j=i%3+1;j<9;j++){
      const flow=(k:number):V3=>faces[k][(i+Math.floor(k/3))%sidesN];
      const d=1.62+hash(i+j)*2.25;
      beam(a,flow(j),flow(j+1),d,coal);
      const core=(k:number):V3=>{
        const [u,v,t]=flow(k),angle=i*tau/sidesN;
        return [u+.46*d*sin(angle),v+d*.33,t+.46*d*cos(angle)];
      };
      beam(a,core(j),core(j+1),d*.47,amber);
    }
  }
  drum(a,x,158,z,24,5,coal);
  for(let i=0;i<61;i++){
    const v=i/60, r=14+17*v+hash(i)*11, d=(4+32*v)*hash(236+i);
    a.prim(UNIT.ico1,x+v*v*47+d*sin(i*2.4),163+v*73,z+d*cos(i*2.4),r*1.56,r,r*1.31,
      i<7?0xa63d25:i%2?0x765a52:0x493c3b,.3,i*.37,.4,.5);
  }
  for(let i=0;i<20;i++){
    const u=hash(i+711)*164, r=24+hash(i+31)*31;
    a.prim(UNIT.ico1,x+u-44,227+u*.18+10*sin(i*2.4),z+16*cos(i*2.4),r*1.24,r*.8,r,
      i%2?0x80655c:0x594949,.15,i,.36,.55);
  }
  const sparks=a.vertexCount;
  for(let i=0;i<65;i++) {
    const t=i*2.4,d=17+hash(i)*34;
    a.prim(UNIT.ico,x+cos(t)*d,174+hash(2*i)*29,z+sin(t)*d,1.05,1.4+hash(i)*4,1.1,i%2?amber:coal,.27,t,.25);
  }
  w.move?.(sparks,(t,m)=>{
    const phase=(t*.28)%1;
    m.makeTranslation(16*phase,4*phase*(1-phase)*71-37,3*sin(t));
  });
  w.smoke(x-15,174,z+15,'stack');
  w.smoke(x+31,201,z+8,'steam');
  for(const s of sides) {
    const u=s*45, y=w.h(u,0), near=w.acc(u,0);
    for(const side of sides){
      const v=side*6.5;
      for(const h of [3,10.5,13.1]) a.box(u,y+h,v,6.5,.64,5,slate);
      for(const sign of sides) {
        a.box(u+sign*2.64,y+6.4,v+side*2.39,.89,12.8,.75,slate);
        a.box(u+sign*2.68,y+9.21,v+side*2.81,.28,5,.28,coal);
      }
      gonfalon(a,[u,y+12.93,v+side*2.77],side===1?0:PI,3.25,8.44,0x7c1d13,'spire');
      // Deep vents on the inner faces of the paired basalt piers. Pairs
      // of sloping copper hoods catch the orange cast from the furnace.
      for(const sign of sides){
        a.box(u+sign*3.11,y+7.28,v,.38,5.75,3.42,0x352331);
        for(const offset of [-.99,0,.99]){
          a.box(u+sign*3.35,y+7.27,v+offset,.21,4.53,.44,coal);
        }
        a.box(u+sign*3.48,y+9.92,v,.94,.51,4.16,bronze,0,0,-sign*.32);
      }
      brazier(a,[u,y+17.53,v+side*1.65],1.6);
    }
    a.box(u,y+15.4,0,6.56,1.42,18.3,slate);
    a.box(u,y+16.11,0,6.72,.29,18.9,coal);
    a.box(u,y+17.53,0,7.45,1.37,19.44,0x452f33);
    for(let i=-4;i<=4;i++){
      const h=14-1.8*Math.abs(i), depth=2*i;
      for(let k=0;k<2;k++) {
        const r=k===0?1.71:1.36;
        const p=(v:number):V3=>[u+(k?s*1.2:0),y+v,depth];
        loft(a,[ring('y',p(17),r,r,5),ring('y',p(16+h*.77),r*.74,r*.74,5)],
          k?0xf35022:0x382733,{capEnd:[u,y+18+h,depth+i*.6]});
      }
    }
    for(const side of sides) {
      const v=6.5*side;
      for(let i=0;i<6;i++) {
        near.box(u+s*3.07,y+1.41+i*1.86,v,.27,1.15,1.15,i%3?bronze:coal,PI/4);
        near.box(u-s*3.07,y+1.41+i*1.86,v,.27,1.15,1.15,i%3?bronze:coal,PI/4);
      }
    }
    w.smoke(u,y+32,0,'wreck');
  }
}

/** Paired jade wings are read front and back. The keystone rests on the
 * original lintel, leaving the two flights of steps open to the shrine. */
function sunbird(w: WonderSite) {
  const x=-70,z=-130,y=w.h(x,z)+9.95,a=w.vista,near=w.acc(x,z);
  const plumage=[0x22514a,0x177167,0x1e9682,0x45b194,0x9ecb8d];
  const p=(u:number,h:number,d=0):V3=>[x+u,y+h,z+d];
  // Stone feathers radiate out from the base of the shrine. Float the
  // crowns above the existing terraces to keep the processional route open.
  for(const sign of sides) {
    for(let j=0;j<4;j++) {
      const u=sign*(7.4+j*2.85), h=2.6+1.72*j;
      const r=p(u,h,-3);
      beam(a,p(sign*3.6,-.67,-2.74),r,.937,0x3c564e,1.91);
      beam(a,p(sign*3.6,-.48,-2.15),p(u,h,-2.39),.174,brass);
      a.prim(UNIT.ico,...r,1.33,1.9,1.42,jade);
      pendant(near,r,2.2+.51*j,.423,amber);
    }
  }
  turned(a,x,y,z,0x5f6154,[[-.5,1.79],[.36,2.9],[1.46,2.27],[2.6,1.87],[3.1,2.9],[3.7,2.9]]);
  for(const v of [.48,1.19,2.67,3.54]) drum(a,x,y+v,z, v>2.5?3:2.82,.18,brass);
  // Round solar disc with a rim of fluted sunbeams.
  for(const [r,d,c] of [[8.5,1.26,bronze],[7.94,1.38,brass],[7.48,1.5,0xf3c75b]]) {
    a.prim(UNIT.cyl16,...p(0,12),2*r,d,2*r,c,PI/2);
  }
  for(let i=0;i<32;i++) {
    const q=(k:number,r:number):V3=>p(r*sin(k*tau/32),12+r*cos(k*tau/32));
    fin(a,q(i-.49,8),q(i+.49,8),q(i,i%2?9.52:11.4),.9,i%2?bronze:brass);
  }
  for(const s of sides){
    // Two rows of bronze pinions form a continuous swept wing behind the jade coverts.
    for(let i=0;i<12;i++){
      const u=5+.88*i,v=6+.74*i,d=.9+.13*i;
      const feather=(r:number,h:number,span:number,t:number):V3[]=>[
        p((r-span*.47)*s,h+span,t),p(r*s,h,t-.61),p((r+span*.47)*s,h-span,t),p(r*s,h,t+.61)];
      const profile=[feather(u,v,1.75,0),feather(u+5,v-1.45+i*.46,2.19,d*.19),
        feather(u+9,v-3+i*.9,1.6,d*.28),feather(u+11,v-3+i*1.13,.69,d*.43)];
      loft(a,profile,i%2?0xe2a133:0xa8641d,{capEnd:p(s*(u+11.89),v-3+i*1.17,d*.42)});
    }
    beam(a,p(s,5),p(s*13,13),2.95,0x17483d);
    beam(a,p(s*13,13),p(s*22,20),1.53,0x216e61);
    for(let i=0;i<11;i++){
      const u=3+i*1.76,v=5+i*1.18,d=.24+.17*i;
      for(const face of sides) {
        // Physical overlap between the long flight feathers and short coverts.
        fin(a,p(s*(u-1.2),v,face*d),p(s*(u+1.15),v+2.2,face*d),p(s*(u+9),v-5+.73*i,face*(d-.8)),1.4,plumage[i%4]);
        fin(a,p(s*(u-1.3),v+1.88,face*(d+.5)),p(s*(u+.9),v+3.66,face*(d+.5)),
          p(s*(u+4.9),v+.07*i,face*(d+1.2)),1.6,plumage[i%3+2]);
        beam(a,p(s*(u-1.3),v+1.88,face*(d+1)),p(s*(u+.9),v+3.66,face*(d+1)),.41,brass);
        fin(a,p(s*(u-.17),v+2.29,face*(d+1.45)),p(s*(u+.69),v+2.97,face*(d+1.45)),
          p(s*(u+4.6),v+.45*i-1.25,face*(d+1.67)),.42,i%2?0xffcb59:brass);
      }
      if(i===0||i===2||i===5) pendant(near,p(s*(u+5.8),v-2.13+.445*i,d-.48),3+.38*i,.68,jade);
    }
  }
  for(const face of sides) {
    a.prim(UNIT.ico1,...p(0,9,face*1.45),9.7,13,5.8,0x275847,.04,0,0,.42);
    for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){
      const u=k*1.49,h=4.3+j*1.49;
      fin(near,p(u-.97,h+1.67,face*4.02),p(u+.97,h+1.67,face*4.02),p(u,h,face*4.35),.6,j===2?brass:plumage[j+1]);
    }
    a.prim(UNIT.ico1,...p(0,12.4,face*2.72),8.5,6.75,6.8,0x21594c);
    for(const sign of sides){
      for(const [radius,depth,c] of [[1.67,5.51,bronze],[1.51,5.89,brass],[1.19,6.24,slate],[.92,6.56,amber]] as const)
        a.prim(UNIT.cyl16,...p(sign*1.75,12.91,face*depth),radius*2,.41,radius*2,c,PI/2);
      a.prim(UNIT.ico,...p(sign*1.69,12.91,face*6.77),.6,1.3,.54,slate);
      beam(a,p(.27*sign,13.34,face*6.97),p(3.91*sign,14.89,face*5.71),.89,brass);
      fin(a,p(.94*sign,14,face*3.23),p(sign*3.4,13.1,face*2.54),p(sign*6.6,18.7,face*1.47),1.47,plumage[3]);
      fin(a,p(1.17*sign,14.19,face*4.94),p(3.9*sign,13.62,face*4.32),p(sign*6.2,18.51,face*1.8),1.24,brass);
      for(let k=0;k<3;k++) {
        const u=sign*(.81+k*.64);
        a.prim(UNIT.ico,...p(u,3.56,face*2.43),.79,1.66,1.29,brass,.41*face);
      }
    }
    a.prim(UNIT.ico1,...p(0,7.95,face*4.61),4.05,4.93,2.12,brass);
    a.prim(UNIT.ico,...p(0,7.95,face*5.41),2.89,3.87,1.67,jade);
    for(const side of sides)for(let j=0;j<2;j++){
      const u=x+side*(j?5.53:8.12),v=z+face*(j?4.71:8.54);
      const base=y-9.95+(j?4.8:1.6);
      turned(near,u,base,v,0x3e5149,[[-.2,.74],[.38,.81],[.57,.58],[1.49,.46],[1.71,.87],[1.93,.91]],8);
      drum(near,u,base+1.48,v,.64,.23,brass);
      brazier(near,[u,base+1.88,v],1.14);
    }
    const tip=p(0,10.58,face*8.14);
    loft(a,[ring('z',p(0,11.8,face*5.28),1.8,1.57,6),ring('z',p(0,11.86,face*7.27),.86,.98,6)],brass,{capEnd:tip});
  }
}

/** A fluted bazaar dome with a perforated lantern drum and gilded ribs. */
function bazaar(w: WonderSite) {
  const x=15,z=3,y=w.h(x,z),a=w.vista, near=w.acc(x,z),tile=0x1c7779, blue=0x123f56, stone=0xeab473;
  // A shaded timber gallery around the sandstone watch cupola.
  for(let i=0;i<8;i++){
    const t=i*tau/8;
    const p=(j:number,h:number,r:number):V3=>[x+sin(t+j)*r,y+h,z+cos(t+j)*r];
    beam(a,p(0,8.7,2.24),p(0,11.6,4.65),.31,timber);
    beam(a,p(0,11.6,4.65),p(0,16.74,4.65),.33,timber);
    for(const h of [11.63,12.91])beam(a,p(0,h,4.65),p(PI/4,h,4.65),.23,timber);
    if(i%2===0)gonfalon(a,p(0,11.6,4.68),t,2.28,4.99,0xad3827,'star');
    const cloth=i%2?0xad3827:0xffcd89;
    const row=(k:number,h:number,r:number)=>p(k*PI/8,h,r);
    for(let j=0;j<2;j++){
      const e=row(j,16.83-(j%2)*.31,5.16),b=row(j+1,16.83-((j+1)%2)*.31,5.16);
      quad(a,e,b,row(j+1,17.88,3.25),row(j,17.88,3.25),cloth);
      quad(a,e,row(j,17.88,3.25),row(j+1,17.88,3.25),b,cloth);
      fin(a,e,b,row(j+.5,15.89,5.19),.09,cloth);
    }
  }
  drum(a,x,y+11.51,z,4.72,.44,timber);
  drum(a,x,y+11.31,z,4.8,.15,brass);
  turned(a,x,y,z,stone,[[10.8,2.75],[11.7,3.27],[12.5,3.03],[16,2.45],[17.2,3.38],[18,3.38]],16);
  for (const v of [11.7,16.5,17.97]) drum(a,x,y+v,z,3.51,.32,v===16.5?blue:brass);
  const dome: [number,number][]=[[22,3.7],[23.3,4.74],[26,5.4],[28,4.67],[30,3.22],[32,1.22],[33.4,.25]];
  turned(a,x,y,z,tile,dome,24);
  for(let i=0;i<16;i++) {
    const t=i*tau/16, p=(v:number,r:number):V3=>[x+r*sin(t),y+v,z+r*cos(t)];
    a.box(...p(14.1,2.85),.7,2.39,.38,blue,0,t);
    near.box(...p(14.18,3.07),.24,1.58,.11,amber,0,t);
    for(let j=0;j<dome.length-1;j++)beam(a,p(...dome[j]),p(...dome[j+1]),.14,brass);
    if(i%2===0){
      drum(a,...p(20,2.82),.31,4.1,stone);
      for(const v of [18.43,21.61]) drum(a,...p(v,2.82),.43,.28,brass);
      pendant(near,p(22,4.14),1.67,.44,amber);
    }
  }
  drum(a,x,y+22,z,4.33,.62,blue);
  drum(a,x,y+22.38,z,4.41,.19,brass);
  a.prim(UNIT.ico1,x,y+20,z,3.86,5.85,3.86,amber);
  drum(a,x,y+35,z,.164,5,brass);
  for(const [v,d] of [[33.2,1.42],[34.5,.83],[35.32,.51]]) a.prim(UNIT.ico1,x,y+v,z,d,d*1.24,d,brass);
  // High sandstone needles frame a cliff palace beyond the eastern ridge.
  for(let i=-5;i<=5;i++) {
    const u=353+18*cos(i),v=-82+30*i,h=65+39*hash(i+13),r=22+8*hash(i);
    const ledges=[[0,1.4],[h*.46,.94],[h*.84,.86],[h*.91,.66],[h,.61]];
    loft(a,ledges.map(([level,size])=>ring('y',[u,level,v],r*size,r*size,10,{jitter:.17,seed:i})),i%2?0xab5b35:0xc2774b,{capEnd:true});
    if(!(i%2)){
      drum(a,u,h+5,v,9,13,stone);
      a.prim(UNIT.dome,u,h+11,v,21,23,21,tile);
      drum(a,u,h+11,v,11,1,brass);
      for (let k=-2;k<=2;k++) {
        const t=k*.51;
        a.box(u-cos(t)*8.88,h+6,v+sin(t)*8.88,.8,7,2.5,blue,0,t);
      }
    }
  }
}

/** Three merchantmen outside the sailing area. The yards are braced at
 * an angle to the keel and each woven panel bows out between the ropes. */
function merchantman(a: GeoAcc, x: number, z: number, yaw: number, size: number, cloth: number) {
  const start=a.vertexCount;
  const stations=[[-30,6,12],[-24,8,11],[-11,8.6,8],[10,8.6,8],[23,6.6,10],[32,.12,13]];
  const hull=stations.map(([u,r,h]):V3[]=>[
    [u,-3,-r*.51],[u,2,-r],[u,h,-r*.93],[u,h,r*.93],[u,2,r],[u,-3,r*.51],
  ]);
  loft(a,hull,(_,n)=>n.y>.7?0xba8254:n.y<-.1?0x3f2922:0x693728,{capStart:true,capEnd:true});
  for(const s of sides) {
    for(let j=0;j<hull.length-1;j++){
      const k=s===1?3:2;
      beam(a,hull[j][k],hull[j+1][k],.55,brass);
      beam(a,hull[j][k+s],hull[j+1][k+s],.28,bronze);
    }
    for(let i=-6;i<=6;i++) a.box(i*3,5.27,s*8.12,1.54,1.56,.55,i%4?slate:amber);
  }
  for(const [u,h] of [[-21,33],[-3,46],[16,38]]) {
    drum(a,u,(h+7)/2,0,.47,h-7,timber);
    drum(a,u,h-1.5,0,.59,.44,brass);
    for(const side of sides) {
      beam(a,[u, h-2,0],[u+side*12,10,0],.14,timber);
      beam(a,[u, h*.57,0],[u,9,side*7.5],.15,timber);
    }
    fin(a,[u,h,0],[u,h-3.36,0],[u+9,h-.8,1.4],.28,cloth);
    for(let level=0;level<2;level++) {
      const top=h-4-level*(h-16)*.47;
      const length=(h-16)*.45, radius=(level?10:7.4)*(h/40);
      const p=(i:number,j:number):V3=>{
        const d=(i-3)/3, v=j/5, bend=(1-d*d)*sin(v*PI)*length*.28;
        const r=d*radius*(1+v*.13);
        return [u+r*.69+bend,top-v*length+.48*v*d*d,r*.74-bend*.81];
      };
      beam(a,p(-.31,0),p(6.31,0),.36,timber);
      for(let i=0;i<6;i++)for(let j=0;j<5;j++){
        const c=i===0||i===5||j===4?cloth:i%2?0xffdf9f:0xf9eac8;
        quad(a,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c);
        quad(a,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c);
      }
    }
  }
  beam(a,[21,9,0],[44,17,0],.48,timber);
  fin(a,[17,33,0],[23,13,.12],[43,17,0],.34,0xffe6b2);
  a.box(-25,12.6,0,9,4.3,11.8,cloth);
  a.box(-25,14.83,0,10,.54,12.8,brass);
  for(let j=-2;j<=2;j++) a.box(-25+j*1.59,12.52,0,.88,1.8,11.93,amber);
  transformSince(a,start,new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeScale(size,size,size)).setPosition(x,0,z));
}

function regatta(w: WonderSite) {
  merchantman(w.vista,118,339,.12,1.43,0xba3e30);
  merchantman(w.vista,18,374,-.33,.84,0x207682);
  merchantman(w.vista,207,349,.47,.72,0x28486b);
  const a=w.acc(130,132), pennants=[0xfdf1cf,0x2b9195,0xc45536,0xe8b741];
  for(const side of sides) {
    const p=(i:number):V3=>{
      const t=i/24;
      return [116+t*26,16+w.h(116,132)*(1-t)+w.h(142,132)*t-4.8*sin(PI*t),132+side*4+.9*sin(PI*t)];
    };
    for(let i=0;i<24;i++){
      beam(a,p(i),p(i+1),.09,timber);
      const [x,y,z]=p(i+.48);
      fin(a,p(i+.08),p(i+.88),[x+.29,y-1.51,z+.44],.048,pennants[(i+(side+1))%4]);
      if(i%4===1)pendant(a,p(i),1.95,.33,amber);
    }
  }
}

/** The containment dome seats a brass and iron orrery. A separate run
 * of overhead pipes tracks the line between the two cooling towers. */
function orrery(w: WonderSite) {
  const x=-8,z=-74,y=w.h(x,z),a=w.vista, near=w.acc(x,z);
  const iron=0x324052, safety=0xff9726, enamel=0x114c67;
  const core=new Color(.11,2.48,4.38);
  for(const [h,r,k,c] of [[.8,11.23,1.6,iron],[6.81,11.54,.35,brass],[7.55,11.56,.68,enamel],
      [8.18,11.61,.22,brass],[16.23,11.78,.86,enamel],[16.71,11.98,.33,brass]]) {
    a.prim(UNIT.cyl16,x,y+h,z,r*2,k,r*2,c);
  }
  // The cooling fins and paired light slits sit flush with the solid drum.
  for(let i=0;i<16;i++){
    const t=tau*i/16;
    const p=(u:number,h:number,r:number):V3=>[x+r*sin(t)+u*cos(t),y+h,z+r*cos(t)-u*sin(t)];
    a.box(...p(0,8.9,10.89),1.24,16.05,1.04,iron,0,t);
    for(const h of [1.42,6.42,8.9,15.75]) a.box(...p(0,h,11.07),1.61,.59,1.21,brass,0,t);
    if(i%4===0) {
      gonfalon(a,p(0,15.91,11.77),t,3.87,8.56,enamel,'wheel');
      beam(a,p(0,16.91,11.39),p(0,22.75,10.79),1.15,iron);
      a.prim(UNIT.ico,...p(0,23.35,10.79),1.76,3.72,1.76,core);
    }else{
      for(const h of [3.9,12.51]) {
        a.box(...p(2.1,h,10.76),2.64,4.98,.42,enamel,0,t+PI/16);
        a.box(...p(2.14,h,10.99),1.43,3.58,.18,core,0,t+PI/16);
        a.box(...p(2.16,h,11.08),.28,3.92,.2,brass,0,t+PI/16);
      }
    }
  }
  for(const [h,r] of [[7.38,11.22],[8.72,11.22],[16.91,11.4],[21.4,9.88]]){
    a.prim(UNIT.cyl16,x,y+h,z,2*r,.4,2*r,iron);
  }
  for(let i=0;i<16;i++) {
    const t=tau*i/16;
    const p=(r:number,v:number):V3=>[x+r*sin(t),y+v,z+r*cos(t)];
    near.box(...p(11,12.8),.52,7.88,.55,iron,0,t);
    near.box(...p(11.28,13.8),.24,3.2,.16,jade,0,t);
    near.box(...p(11.28,7.98),1.56,.39,.16,safety,0,t);
    for(let k=0;k<6;k++){
      const rib=(j:number)=>p(11.1*cos(j*PI/12),17+9.11*sin(j*PI/12));
      beam(near,rib(k),rib(k+1),.37,iron);
    }
  }
  drum(a,x,y+25.55,z,5.67,2.2,iron);
  drum(a,x,y+26.86,z,5.34,.42,safety);
  drum(a,x,y+34.6,z,.7,16,brass);
  a.prim(UNIT.ico1,x,y+41,z,9.22,9.22,9.22,core);
  // The gear train and the pole axis read through the open armillary.
  // Keep a gap between the four uprights and the crossing orbits.
  for(let i=0;i<12;i++) {
    const t=i*tau/12;
    const p=(r:number,h:number):V3=>[x+r*sin(t),y+h,z+r*cos(t)];
    a.box(...p(5.48,26.5),1.72,1.38,1.76,FINISH.brass[2],0,t);
    beam(a,p(5.21,27.15),p(2.17,32.76),.5,brass);
    if(i%3!==0)continue;
    beam(a,p(9.75,21.45),p(13.24,27.57),1.13,iron);
    beam(a,p(13.24,27.57),p(13.24,31.2),1.18,brass);
    drum(a,...p(13.24,31.16),1.34,.52,bronze);
    a.prim(UNIT.ico,...p(13.24,32.73),1.98,3.37,1.98,core);
    a.prim(UNIT.ico,...p(5.13,41),2.63,3.62,2.63,jade);
  }
  for(const [radius,yaw,tilt,color] of [[17,.48,1.33,brass],[14,.48,-.87,safety],[11,.18,.14,brass]]){
    const p=(i:number,r=radius):V3=>{
      const t=i*tau/40,v=sin(t)*r,u=cos(t)*r;
      return [x+u*cos(yaw)+v*cos(tilt)*sin(yaw),y+41+v*sin(tilt),z-u*sin(yaw)+v*cos(tilt)*cos(yaw)];
    };
    for(let i=0;i<40;i++) {
      beam(a,p(i),p(i+1),1.08,color);
      if(radius===17)beam(a,p(i,15.92),p(i+1,15.92),.46,iron);
      if(radius!==11)beam(a,p(i,5.27),p(i+1,5.27),.26,brass);
      if(i%5===0) {
        beam(a,p(i,radius-1.38),p(i,radius+1.54),.65,iron);
        a.prim(UNIT.ico,...p(i,radius+1.68),1.71,1.71,1.71,i%10===0?amber:core);
      }
    }
  }
  const top=(k:number)=>w.h(k?200:120,k?215:220)+42*(k?.9:1)-1;
  const first=top(0),last=top(1);
  for(const k of [0,1]){
    const u=k?200:120,v=k?215:220,h=k?last:first,r=k?10.48:11.65;
    for(let i=0;i<24;i++){
      const at=(j:number,height:number):V3=>[u+r*cos(j*tau/24),h+height,v+r*sin(j*tau/24)];
      beam(a,at(i,.81),at(i+1,.81),.19,iron);
      beam(a,at(i,-2),at(i,.91),.25,i%3?iron:safety);
      if(!(i%3))a.prim(UNIT.ico,...at(i,1.21),.79,.79,.79,coal);
    }
  }
  const pipe=(t:number,h:number,d:number):V3=>[120+80*t,first*(1-t)+last*t+h,220-5*t+d];
  for(const side of sides) {
    const t=(i:number)=>(i+2.6)/20;
    for(const h of [-10,-6])beam(a,pipe(.127,h,side*2),pipe(.88,h,side*2),.52,iron);
    for(let i=0;i<15;i++){
      beam(a,pipe(t(i),i%2?-6:-10,side*2),pipe(t(i+1),i%2?-10:-6,side*2),.37,safety);
      beam(a,pipe(t(i),-10,side*2),pipe(t(i),-6,side*2),.33,iron);
    }
    beam(a,pipe(.12,-8.4,side*.88),pipe(.89,-8.4,side*.88),1.47,side<0?0xacb9c0:0xad4927);
  }
}

export function wildWonders(w: WonderSite) {
  switch (w.map.id) {
    case 'hollowlands': return antlerTree(w);
    case 'dreadmarsh': return lanternReach(w);
    case 'emberfall': return fireMountain(w);
    case 'jungle': return sunbird(w);
    case 'dust': return bazaar(w);
    case 'medcoast': return regatta(w);
    case 'reactor': return orrery(w);
  }
}
