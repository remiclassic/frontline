import { Color, Vector3 } from 'three/webgpu';
import { loft, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import { masonry } from './Keep';
import { civicMonuments } from './PalaceAvenue';
import { emeraldDome, lancet, plane } from './Palace';
import type { WonderSite } from './Wonders';
import { gonfalon } from './WonderCraft';
import { FINISH } from './Finishes';

const gold = 0xf6b646, brass = 0xb16b28, iron = 0x343748, timber = 0x583328;
const glass = new Color(3.1, 1.47, .29), ice = new Color(1.6, 2.64, 3.24);
const pi = Math.PI, sides = [-1, 1];
type Tint = number | Color;

/** Local -Z faces the street. Y is measured from the existing foundation. */
function frame(a: GeoAcc, x: number, y: number, z: number, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const p = (u: number, h: number, v: number): V3 => [x + u*c + v*s, y + h, z + v*c - u*s];
  const box = (u: number, h: number, v: number, w: number, height: number, d: number, col: Tint, tilt = 0) =>
    a.box(...p(u,h,v), w,height,d,col,0,yaw,tilt);
  const beam = (from: V3, to: V3, width: number, col: Tint, depth = width) => {
    const [i,j,k] = from, [l,m,n] = to, dx = l-i, dy = m-j, dz = n-k;
    a.box(...p((i+l)/2,(j+m)/2,(k+n)/2), Math.hypot(dx,dy,dz)+.025,width,depth,col,
      0,yaw+Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
  };
  const hoop = (u: number, h: number, v: number, radius: number, width: number, col: Tint, n = 20) => {
    const pt = (i: number): V3 => [u+radius*Math.sin(i*2*pi/n),h+radius*Math.cos(i*2*pi/n),v];
    for (let i=0; i<n; i++) beam(pt(i),pt(i+1),width,col);
  };
  return { a, p, box, beam, hoop, yaw };
}
type Frame = ReturnType<typeof frame>;

function lamp(f: Frame, u: number, h: number, v: number, size: number, col: Tint = glass) {
  f.a.prim(UNIT.ico,...f.p(u,h,v),size,size*1.55,size,col);
  for (const t of sides) f.box(u,h+size*.55*t,v,size*.73,size*.19,size*.73,brass);
}

/** Flared bronze mouth with an undercut, lip and suspended clapper. */
function bell(f: Frame, u: number, y: number, v: number, r: number) {
  const rings = [[.82,-.04],[1,0],[1,.12],[.76,.34],[.59,1.17],[.36,1.35],[.15,1.37]];
  loft(f.a, rings.map(([radius,h]) => Array.from({length:12}, (_,i) =>
    f.p(u+Math.cos(i*pi/6)*r*radius,y+h*r,v+Math.sin(i*pi/6)*r*radius))),0xc38031,{capStart:true, capEnd:true});
  for (const [h,d] of [[.13,2],[.38,1.57],[1.13,1.26]]) {
    f.a.prim(UNIT.cyl,...f.p(u,y+h*r,v),d*r,.083*r,d*r,gold);
  }
  f.a.prim(UNIT.ico,...f.p(u,y-.09*r,v),.48*r,.62*r,.48*r,iron);
}

function clock(f: Frame, h: number, v: number, r: number, face: Tint) {
  f.a.prim(UNIT.cyl16,...f.p(0,h,v),2*r,.51,2*r,iron,pi/2,f.yaw);
  f.a.prim(UNIT.cyl16,...f.p(0,h,v-.27),1.8*r,.06,1.8*r,face,pi/2,f.yaw);
  f.hoop(0,h,v-.31,.94*r,.105*r,gold,16);
  for (let i=0; i<12; i++) {
    const t=i*pi/6;
    f.box(Math.sin(t)*r*.74,h+Math.cos(t)*r*.74,v-.34,r*.061,r*.19,.08,iron,-t);
  }
  f.beam([0,h,v-.41],[-r*.43,h+r*.29,v-.41],r*.1,iron);
  f.beam([0,h,v-.42],[r*.44,h+r*.56,v-.42],r*.062,iron);
  f.a.prim(UNIT.ico,...f.p(0,h,v-.5),r*.24,r*.24,.36,brass);
}

/** Each arch bears on the two fixed upper drums. No decoration rests on
 * the gate leaf, moving deck, destructible walls or accessible walkways. */
function coronation(w: WonderSite) {
  const { id, props, weather } = w.map;
  const p = masonry(weather.precip);
  const frost = id === 'frostwatch', sun = id === 'sunstone', oak = id === 'oakheart';
  const gates = props.filter(b => b.k === 'gatehouse');
  const trim = frost ? 0xb7edff : gold, dark = sun ? 0x146573 : frost ? 0x2e4c73 : oak ? 0x486239 : 0x9a2937;
  for (const [index,g] of gates.entries()) {
    const {x,z,yaw} = g, ground = w.h(x,z);
    const f = frame(w.vista,x,ground,z,yaw), close = frame(w.acc(x,z),x,ground,z,yaw);
    const height = (sun ? 18 : frost ? 25 : 21) + index*1.45;
    const final = index === gates.length-1;
    for (const side of sides) {
      const u = side*11.1;
      // Keep the space under each arch open. Only the fixed pier caps carry
      // the extra turrets, projecting corbels and regional standards.
      const roof=frost?0x294465:sun?0x1c6f71:oak?0x79342d:0x46415f;
      const dye=frost?0x17477b:sun?0xaf281b:oak?0x8b2127:0x9a2137;
      const h=height-2.1;
      f.box(u,h-1.28,1,3.16,2.73,3.25,p.stone);
      for(const H of [h-2.62,h-.13,h+.28])f.box(u,H,1,3.93,.31,3.77,H===h-.13?trim:p.cap);
      for(const k of sides){
        f.beam([u,h-5,1],[u+1.63*k,h-2.64,1],.5,p.cap,1.49);
        f.box(u+k*1.24,h-1.36,-.74,.26,2.83,.29,trim);
        f.box(u+k*.52,h-1.29,-.74,.62,1.71,.25,dark);
        f.box(u+k*.52,h-1.28,-.89,.39,1.44,.16,frost?ice:glass);
      }
      const rise=frost?7.26:sun?3:4.18;
      if(sun) {
        f.a.prim(UNIT.dome,...f.p(u,h+.41,1),4.51,5.6,4.51,roof);
      }else{
        f.a.prim(UNIT.cone,...f.p(u,h+.41+rise*.5,1),5.02,rise,5.02,roof);
        if(frost) f.a.prim(UNIT.cone,...f.p(u,h+.77+rise*.53,1),4.74,rise*.98,4.74,p.cap);
      }
      f.a.prim(UNIT.ico,...f.p(u,h+rise+.61,1),.64,1.45,.64,trim);
      gonfalon(f.a,f.p(u,h-2.42,-1.08),f.yaw+pi,2.59,frost?7.46:4.65,dye,frost?'star':sun?'spire':'sprig');
      for(let j=0;j<4;j++){
        const u0=side*(10.86-j*1.67), h0=height-3.86+.94*j;
        f.beam([u0,h0,.99],[u0-side*1.57,h0+.87,.99],1.78,j%2?p.stone:p.cap,2.38);
        f.box(u0-side*.8,h0+.43,-.29,.47,.47,.14,trim,pi/4);
      }
      // Slightly splayed stone shoulders, with separate gilding on the outer edge.
      f.beam([u,10.2,1],[u,height-4,1],1.32,p.stone,1.96);
      f.beam([u,height-4,1],[side*4,height,1],1.3,p.cap,1.96);
      f.beam([u,height-3.35,1],[side*4,height+.65,1],.28,trim,2.12);
      f.beam([u,height-6,.8],[side*4,height-.9,.8],.34,dark,1.5);
      for (const h of [height-4.35,height-2.5]) f.box(u,h,1,2.44,.44,2.48,p.cap);
      f.box(u,height-3.4,1,1.94,2.19,2.05,dark);
      f.box(u,height-3.44,-.071,.54,1.2,.15,frost?ice:glass);
      for (const k of [-1,1]) {
        f.beam([u+k*.74,height-2.35,-.12],[u,height-1.04,-.12],.12,trim);
      }
      const hook = side*7.1;
      f.box(hook,height-3.94,1,.14,3.98,.14,brass);
      lamp(f,hook,height-6.3,1,1.1,frost ? ice : glass);

      // The keystones and sconces sit above the winches on the static piers.
      close.box(side*4.62,4.14,-1.34,1.05,1.22,.31,dark);
      close.box(side*4.62,4.15,-1.49,.78,.78,.29,trim,pi/4);
      close.beam([side*4.62,3.55,-1.35],[side*4.62,4.16,-2.36],.146,iron);
      close.box(side*4.62,4.15,-1.92,.18,.18,1.28,iron);
      lamp(close,side*4.62,3.72,-2.43,.59,frost ? ice : glass);
      for (let k=0; k<6; k++) {
        close.box(side*(.43+k*.72),7.15,-1.27,.646,.36,.27,k%2?dark:p.cap);
        close.box(side*(.43+k*.72),7.14,-1.43,.16,.16,.057,trim,pi/4);
      }
    }
    f.box(0,height,1,8.48,1.5,2.19,dark);
    f.box(0,height+.75,1,8.65,.3,2.4,trim);
    f.box(0,height-.74,1,8.7,.22,2.33,brass);
    if (oak) {
      // The oak on the ridge is also the gateway's living pediment.
      f.beam([0,height,1],[-.4,height+6,1],1.43,timber);
      for (let i=0; i<9; i++) {
        const u=(i-4)*1.78, h=height+7.2-.086*u*u+Math.sin(i*4)*.91;
        const end: V3 = [u,h,1+Math.sin(i)*1.7];
        f.beam([-.21,height+2,1],end,.49,timber);
        for (let tier=0; tier<2; tier++) {
          f.a.prim(UNIT.ico,...f.p(u,h+tier*1.52,end[2]),5.8-tier*.99,4.25,5.1,
            tier===1 ? (i%3 ? 0x9fb73f : 0xe49b25) : 0x436b32,0,i);
        }
      }
      bell(f,0,height-2.62,1,1.45);
    } else if (sun) {
      // Warm sun disc on a turquoise plinth, with rays of alternating length.
      const h=height+4.5;
      f.hoop(0,h,1,4,.51,gold);
      f.hoop(0,h,1,3.45,.22,dark);
      f.a.prim(UNIT.ico,...f.p(0,h,1),4.6,4.6,2.6,glass);
      for (let k=0; k<16; k++) {
        const t=k*pi/8, r=k%2 ? 5.05 : 6.26;
        f.beam([2*Math.cos(t),h+2*Math.sin(t),1],[r*Math.cos(t),h+r*Math.sin(t),1],k%2?.27:.51,gold);
      }
    } else if (frost) {
      f.box(0,height+2.94,1,6.76,5.42,3.23,dark);
      f.a.prim(UNIT.prism,...f.p(0,height+8.31,1),8.6,6.1,4.44,p.cap,0,f.yaw);
      clock(f,height+2.66,-.77,3.1,ice);
      for(let j=-5; j<=5; j++) {
        const len=.9+1.41*Math.sin(2*j)**2;
        f.a.prim(UNIT.cone,...f.p(j*.78,height-.74-len*.5,.05),.54,len,.54,p.cap,pi);
      }
    } else {
      // The Three Bells rise one by one along the ascent.
      for (let j=0; j<=index; j++) {
        const u=(j-index*.5)*2.87, r=final?1.25:1.48;
        const first=f.a.vertexCount;
        bell(f,u,height+1.43,1,r);
        const axle=new Vector3(...f.p(u,height+1.43+1.36*r,1));
        const axis=new Vector3(Math.cos(yaw??0),0,-Math.sin(yaw??0));
        const offset=new Vector3();
        w.move?.(first,(t,m)=>{
          const phase=t+index*2.6+j*.54;
          const swing=.37*Math.sin(phase*3.2)*Math.max(0,Math.cos(phase*.21))**4;
          m.makeRotationAxis(axis,swing);
          m.setPosition(offset.copy(axle).applyMatrix4(m).negate().add(axle));
        });
        f.box(u,height+3.75,1,.33,1.52,.33,iron);
      }
      for (const side of sides) {
        f.box(side*4.36,height+2.53,1,.59,4.45,2.15,p.cap);
        f.beam([side*4.48,height+4.2,1],[0,height+7.83,1],.42,trim,3.1);
      }
      f.box(0,height+4.51,1,9.81,.62,3.2,p.cap);
      f.a.prim(UNIT.prism,...f.p(0,height+6.2,1),9.55,3.31,2.87,dark,0,f.yaw);
      for(let i=-2;i<=2;i++) {
        const h=height+7.83-Math.abs(i)*1.05;
        f.a.prim(UNIT.cone4,...f.p(i*1.3,h+1,1),1.24,2.56,1.24,gold);
        f.a.prim(UNIT.ico,...f.p(i*1.3,h+2.35,1),.55,.55,.55,glass);
      }
    }
  }
}

/** Each house carries its own upper floors. The lanterns need both banks. */
function ashwick(w: WonderSite) {
  const dyes = [0x21756d,0x9a333c,0x33517d,0xb46420];
  for (const side of sides) {
    const anchors = [[side*46,side*14],[-side*50,side*16]] as const;
    const ends: V3[]=[];
    for (const [i,[x,z]] of anchors.entries()) {
      const y=w.h(x,z), eave=14+i*4, roof=dyes[i+(side>0?2:0)];
      const house=w.adorn?.(x,z);
      const f=frame(house??w.vista,x,y,z,side>0?0:pi), near=frame(house??w.acc(x,z),x,y,z,f.yaw);
      const front=-(4.5+i), width=12+i*2, centre=front+3.5;
      f.box(0,(eave+3.76)/2,centre,width,eave-3.76,7,0xf3d3a0);
      f.a.prim(UNIT.prism,...f.p(0,eave+3,centre),width+1,6.4,8.2,roof,0,f.yaw);
      f.box(0,eave+6.14,centre,.42,.33,8.24,timber);
      f.box(3.6,eave+3,centre,1.1,7,1.1,0x93452d);
      f.box(3.6,eave+6.56,centre,1.4,.33,1.4,0x453639);
      w.smoke(...f.p(3.6,eave+6.8,centre),'chimney',{x,z});
      for (let j=0; j<=i+2; j++) f.box(0,eave-4*j,centre,width+.36,.38,7.32,timber);
      for (const sign of sides) {
        f.beam([sign*(width/2+.55),eave,front-.65],[0,eave+6.25,front-.65],.31,timber);
        f.box(sign*(width/2-.1),eave/2+2,front-.1,.4,eave-4,.3,timber);
        const back = front+7.08;
        f.beam([sign*(width/2+.55),eave,back+.53],[0,eave+6.25,back+.53],.31,timber);
        f.box(sign*(width/2-.1),eave/2+2,back,.4,eave-4,.3,timber);
        f.box(sign*1.25,eave+1.81,back+.56,.23,3.95,.25,timber);
        f.box(sign*.86,eave+1.47,back+.56,.49,1.67,.18,glass);
        for(let j=0; j<i+2; j++) {
          const h=eave-2-j*4;
          // The river bends round the shops. Light the upper windows on
          // the quay side too, keeping the ground-floor breach entirely clear.
          const u = sign*3.68;
          f.box(u,h,back,2.19,2.62,.33,timber);
          f.box(u,h,back+.22,1.73,2.2,.17,glass);
          near.box(u,h,back+.33,.15,2.3,.15,timber);
          near.box(u,h+.27,back+.33,1.91,.14,.15,timber);
          near.box(u,h-1.24,back+.29,2.53,.36,.65,roof);
          f.beam([0,h-2,back],[sign*1.98,h+2,back],.22,timber);
          f.box(sign*(width/2+.01),h,centre, .21,2.66,2.29,timber);
          f.box(sign*(width/2+.16),h,centre, .12,2.17,1.81,glass);
          near.box(sign*(width/2+.23),h,centre, .13,2.19,.18,timber);
          for(const u of [sign*2.21,sign*4.46]) {
            f.box(u,h,front-.13,1.58,2.54,.2,timber);
            f.box(u,h,front-.26,1.18,2.1,.11,glass);
            near.box(u,h,front-.38,.13,2.09,.16,timber);
            near.box(u,h+.26,front-.38,1.32,.14,.18,timber);
            near.box(u,h-1.21,front-.37,1.95,.22,.81,roof);
          }
          f.beam([0,h-2,front-.16],[sign*1.53,h+2,front-.16],.21,timber);
        }
      }
      if (i) clock(f,eave+1.88,front-.62,2.2,0xffda8c);
      else {
        f.box(0,eave+2,front-.65,2.5,2.5,.3,brass,pi/4);
        f.box(0,eave+2,front-.84,1.82,1.82,.15,glass,pi/4);
      }
      // Both the canal and the quay face a flower deck suspended above the lane.
      for(const face of sides) {
        const y=eave-3.75,v=face>0?front+7:front;
        f.box(0,y,v+face*.72,width-.6,.39,1.92,timber);
        f.box(0,y+1.19,v+face*1.65,width-.51,.19,.21,roof);
        for(let j=-5;j<=5;j++){
          const x=j*(width-.87)/10;
          f.box(x,y+.62,v+face*1.65,.16,1.13,.16,timber);
          if(Math.abs(j)%2!==1 || Math.abs(j)===5) continue;
          f.beam([x,y-1.22,v],[x,y, v+face*1.47],.19,timber);
          f.box(x,y+.69,v+face*1.89,1.83,.46,.58,0x895338);
          near.a.prim(UNIT.ico,...near.p(x,y+.94,v+face*1.91),2.23,.78,.86,0x4c7637);
          for(let k=-1;k<=1;k++)near.a.prim(UNIT.ico,...near.p(x+k*.52,y+1.08,v+face*2.13),.56,.58,.46,k===0?0xf594cd:0xb757b5);
        }
      }
      for (let j=-5; j<=5; j++) {
        const col=j%2 ? roof : 0xffdaab;
        near.beam([j,3.89,front],[j,3.11,front-2.04],.14,col,1.02);
        near.box(j,2.98,front-2.03,1,.39,.12,col);
      }
      ends.push(f.p(0,eave-.12,centre));
    }
    const rope=frame(w.adorn?.(...anchors[0],...anchors[1])??w.vista,0,0,0);
    const line = (i: number): V3 => {
      const t=i/24;
      return [ends[0][0]*(1-t)+ends[1][0]*t,ends[0][1]*(1-t)+ends[1][1]*t-21*t*(1-t),side*(14+2*t)];
    };
    for(let i=0; i<24; i++) {
      const p=line(i), q=line(i+1);
      rope.beam(p,q,.09,timber);
      if(i===0 || i===23) continue;
      if(i%3===0) {
        rope.box(p[0],p[1]-.35,p[2],.08,.75,.08,iron);
        lamp(rope,p[0],p[1]-1.35,p[2],1.1);
      } else {
        const tip: V3=[(p[0]+q[0])/2,(p[1]+q[1])/2-2.54,p[2]+.47];
        tri(rope.a,p,q,tip,dyes[i%4]);
        tri(rope.a,q,p,tip,dyes[i%4]);
      }
    }
  }
}

// Each ministry opens onto the square. Their rooflines step down towards
// the river, keeping the assembly's much larger dome in the centre.
function ministry(w:WonderSite,x:number,y:number,z:number,side:number) {
  const a=w.vista,m=frame(a,x,y,z);
  const pearl=0xffedc5, stone=0xe6ba86, green=0x076259, recess=0x214044;
  for(const [h,W,H,D,c] of [
    [6.35,30.63,.48,16.64,pearl],[13,30.56,.29,16.51,green],
    [13.48,30.94,.63,16.86,pearl],[13.95,31.18,.28,17.12,gold],
    [14.49,31.58,.83,17.53,pearl],[15.05,30.54,.42,16.46,green],
  ]) m.box(0,h,0,W,H,D,c);
  for(const sign of sides){
    const yaw=sign<0?pi:0, depth=sign*8.19;
    for(const t of sides) {
      for(let i=0;i<3;i++) {
        const u=t*(5.68+3.44*i);
        for(const h of [1.08,7.21]) {
          lancet(a,plane(x+u,y+h,z+depth,yaw),1.06,3.62,
            h<2?i===1:i!==1);
        }
      }
      for(let i=0;i<4;i++) {
        const u=t*(3.92+3.44*i);
        m.box(u,6.47,depth,.58,13.01,.85,pearl);
        for(const h of [.68,12.57])m.box(u,h,depth,.94,.49,1.04,stone);
      }
    }
    // A vaulted central bay frames a single civic standard.
    for(const t of sides)m.beam([t*4.21,14.85,depth],[0,17.37,depth],.41,gold,1.44);
    const p=plane(x,y,z+depth,yaw);
    tri(a,p(-4.13,14.41,.31),p(4.13,14.41,.31),p(0,17.24,.31),green);
    m.box(0,8.25,depth+sign*.23,6.95,9.88,.52,stone);
    gonfalon(a,p(0,14.73,.78),yaw,4.83,10.67,green,'sprig');

    // The end walls retain their open, full-height entrance below the
    // upper gallery. Recess the panes behind the line of the columns.
    const endX=x+15.27*sign;
    for(let j=-2;j<=2;j++) {
      const pane=(h:number)=>plane(endX,y+h,z+j*3.02,sign*pi/2);
      lancet(a,pane(7.2),1,3.62,j%2===0);
      if(Math.abs(j)===2)lancet(a,pane(1.09),1,3.55,false);
    }
    for(const t of sides){
      m.box(sign*15.33,3.05,t*2.66,.91,6.29,.84,pearl);
      m.box(sign*15.31,.43,t*2.66,1.05,.91,1.14,stone);
      m.box(sign*15.37,5.73,t*2.66,1.21,.55,1.31,gold);
      lamp(m,sign*15.93,3.96,t*2.66,.59);
    }
    m.box(sign*15.71,6.21,0,1.86,.49,6.39,green);
  }
  // A circular lantern distinguishes the east hall. Its counterpart
  // has a long copper clerestory and two illuminated end pavilions.
  if(side>0) {
    a.prim(UNIT.cyl16,x,y+16.55,z,11.04,3.39,11.04,recess);
    for(let j=0;j<12;j++) {
      const t=j*pi/6;
      a.box(x+Math.sin(t)*5.42,y+16.6,z+Math.cos(t)*5.42,.56,3.26,.59,pearl,0,t);
    }
    emeraldDome(a,x,y+18.42,z,5.91);
  } else {
    m.box(0,16.83,0,23.38,3.47,10.11,recess);
    for(const t of sides)for(let j=-4;j<=4;j++){
      m.box(j*2.8,16.63,5.14*t,.61,3.14,.69,pearl);
    }
    m.box(0,18.32,0,24.12,.45,10.88,gold);
    for(const t of sides){
      a.box(x,y+19.51,z+t*2.86,24.62,.55,6.26,green,t*.36);
      m.box(t*10.61,19.81,0,3.14,2.73,3.14,stone);
      m.box(t*10.61,21.41,0,2.19,1.84,2.19,glass);
      a.prim(UNIT.cone4,...m.p(t*10.61,23.21,0),5.3,2.45,5.3,green,0,pi/4);
      a.prim(UNIT.ico,...m.p(t*10.61,24.44,0),.87,1.47,.87,gold);
    }
  }
}

function capital(w: WonderSite) {
  const plaza=w.map.objectives.find(o=>o.site==='plaza');
  if (!plaza) return;
  const {x}=plaza,z=plaza.z-30,y=w.h(x,z),near=frame(w.acc(x,z),x,y,z);
  for(let i=-5;i<=5;i++) {
    if(!i)continue;
    const u=i*3;
    for(const h of [1.2,1.57,9.51,9.91])near.box(u,h,11,1.68,.33,1.68,0xf3dfb7);
    near.box(u,7.8,11.56,.33,2.91,.14,gold);
    if(i<5&&i!==-1) {
      near.box(u+1.5,8.96,10.32,.08,2.39,.08,brass);
      lamp(near,u+1.5,7.24,10.32,.9);
    }
  }
  for(const side of sides) {
    const tx=x+34*side,tz=plaza.z+2;
    ministry(w,tx,w.h(tx,tz),tz,side);
  }
  civicMonuments(w);
}

/** Both stock depots have a fixed steel roof at either end. The lattice
 * feet stay two metres inside those roof shells, away from breakable bays. */
function foundry(w: WonderSite, x: number, z: number, hammer: boolean): V3 {
  const yaw=Math.atan2(-18,48), half=Math.hypot(24,9);
  const y=Math.min(w.h(x-24,z-6),w.h(x+24,z+12));
  const f=frame(w.vista,x,y,z+3,yaw), near=frame(w.acc(x,z),x,y,z+3,yaw);
  const h=hammer ? 26 : 38, enamel=hammer ? 0xdf8a22 : 0xae4330;
  for (const s of sides) {
    const u=half*s;
    const py=w.h(x+24*s,z+3+9*s)-y;
    f.box(u,py+6.47,0,7.4,.91,7.4,iron);
    for (const j of sides) for(const k of sides) {
      f.box(u+j*2.73,(h+7)/2+1,k*2.73,.66,h-4,.66,iron);
    }
    const levels=hammer?4:6;
    for(let i=0; i<levels; i++) {
      const a=6.6+(h-6.6)*i/levels, b=6.6+(h-6.6)*(i+1)/levels, sign=i%2?1:-1;
      for(const k of sides) {
        f.beam([u-2.7*sign,a,k*2.73],[u+2.7*sign,b,k*2.73],.43,enamel);
        f.beam([u+k*2.73,a,-2.7*sign],[u+k*2.73,b,2.7*sign],.43,enamel);
      }
      f.box(u,a,0,6.22,.34,6.22,0x5d5a59);
    }
    // Slatted furnace housing and circulating steam vents.
    f.box(u,h+1.67,0,7.71,4.21,7.71,iron);
    f.box(u,h+3.83,0,8.25,.46,8.25,enamel);
    for(const t of sides){
      // Fired ceramic louvers glow between the steel mullions. The
      // gallery wraps the tower corners, visible from either approach.
      f.box(u,h+1.72,t*3.91,6.63,2.71,.26,FINISH.iron[0]);
      for(let j=-2;j<=2;j++){
        f.box(u+j*1.22,h+1.72,t*4.08,.88,2.12,.16,hammer?glass:0xcd7952);
      }
      f.box(u,h+1.83,t*4.24,6.83,.24,.25,iron);
      f.box(u,h+.21,t*4.13,7.94,.34,1.12,brass);
      gonfalon(f.a,f.p(u,h-.31,t*3.33),yaw+(t<0?pi:0),4.76,hammer?10.5:14.67,hammer?0x921d26:0x244358,'wheel');
      for(const j of [-1,1]){
        const pipe=u+j*3.13, base=py+7;
        f.a.prim(UNIT.cyl,...f.p(pipe,(base+h)*.5,t*3.18),1.12,h-base,1.12,0x83432c);
        for(let k=0;k<4;k++) {
          f.a.prim(UNIT.cyl,...f.p(pipe,base+(h-base)*(k+.14)/4,t*3.18),1.37,.4,1.37,brass);
        }
      }
    }
    if(hammer) {
      // Paired exhaust hoods rise above the counterweighted sign.
      for(const t of sides) {
        const [X,Y,Z]=f.p(u+t*1.88,h+8,0);
        f.a.prim(UNIT.cyl,X,Y+1.48,Z,2.09,3.35,2.09,iron);
        f.a.prim(UNIT.cyl,X,Y+3.19,Z,2.37,.42,2.37,glass);
        f.a.prim(UNIT.cone,X,Y+4.09,Z,3.41,1.44,3.41,brass);
      }
    }
    for (const k of sides) {
      for (let j=0; j<4; j++) near.box(u,h+.36+j*.75,k*3.91,5.87,.29,.15,glass);
      f.a.prim(UNIT.cyl,...f.p(u+k*1.88,h+5.97,0),1.85,4.24,1.85,0x47535b);
      f.a.prim(UNIT.cyl,...f.p(u+k*1.88,h+7.69,0),2.18,.61,2.18,brass);
        if(k===s) w.smoke(...f.p(u+k*1.88,h+(hammer?12.78:8),0),'steam');
    }
    // Warm gallery windows, lintel and load marks over each open bay.
    const facade=frame(w.acc(x+24*s,z),x+24*s,y+py,z+3+9*s,pi*.5*s);
    const depth=s>0?8.1:9.1;
    facade.box(0,4.44,-depth,11.95,.89,.23,iron);
    for(let i=-5;i<=5;i++) {
      facade.box(i,4.46,-depth-.19,.84,.57,.19,glass);
      facade.box(i*.51,3.97,-depth-.25,.22,.29,.16,enamel,-.42);
    }
    for(const t of sides) {
      facade.box(t*4.82,2,-depth,.56,4.05,.22,enamel);
      for(let i=0;i<5;i++) facade.box(t*4.82,.44+i*.71,-depth-.17,.52,.29,.12,iron,-.52);
    }
  }
  for(const k of sides) {
    for(const y0 of [h-.36,h+2.82]) f.box(0,y0,k*1.62,2*half,.57,.58,enamel);
    for(let i=0; i<15; i++) {
      const u=-21+i*2.8;
      f.beam([u,h-.36,k*1.62],[u+2.8,h+2.83,k*1.62],.29,iron);
      near.box(u,h+3.38,k*1.62,.14,1.17,.13,iron);
    }
    f.box(0,h+3.96,k*1.62,2*half,.14,.14,iron);
    f.box(0,h+1,k*.69,2*half,1.02,1.16,0x877871);
  }
  f.box(0,h+2.93,0,2*half,.38,3.92,iron);
  if(hammer) {
    const centre=h-6.81;
    f.hoop(0,centre,0,6.32,1.05,iron,24);
    f.hoop(0,centre,0,5.73,.31,gold);
    for(let i=0; i<16; i++) {
      const a=i*pi/8;
      f.box(Math.sin(a)*6.99,centre+Math.cos(a)*6.99,0,1.26,1.74,1.31,iron,-a);
    }
    // The forge's iron sign is readable from either loading road.
    f.beam([-3.94,centre-4.43,0],[2.19,centre+2.64,0],1.43,brass,1.6);
    f.box(1.47,centre+1.81,0,8.7,3.12,2.33,enamel,-.714);
    for(const s of sides) {
      f.box(1.47+3.76*s,centre+1.81-3.23*s,0,1.41,3.86,2.76,iron,-.714);
      lamp(f,1.47,centre+1.81,s*1.16,1.3);
      // Brass bosses on the drive gear and two suspended travelling cabs.
      f.hoop(0,centre,s*.62,6.38,.27,brass,16);
      for(let i=0;i<8;i++) {
        const t=i*pi/4;
        f.a.prim(UNIT.ico,...f.p(6.32*Math.sin(t),centre+6.32*Math.cos(t),s*.81),.61,.61,.48,gold);
      }
      const cab=s*15.4;
      f.box(cab,h+1.23,0,6.04,4.66,4.48,iron);
      f.box(cab,h+3.63,0,6.59,.53,5.16,enamel);
      f.box(cab,h-1.19,0,6.36,.6,5.03,brass);
      for(const t of sides){
        for(let i=-1;i<=1;i++)f.box(cab+1.73*i,h+1.21,t*2.29,1.37,2.27,.17,glass);
        for(let k=0;k<3;k++){
          f.box(cab,h-1.6-k*.62,t*1.77,4.13-k*.56,.56,.51,FINISH.iron[1]);
        }
      }
    }
  }
  return f.p(0,h+3.14,0);
}

function industry(w: WonderSite) {
  const depots=w.map.objectives.filter(o=>o.site==='depot');
  const hammer=w.map.id==='blackhammer';
  const supports=depots.map(o=>foundry(w,o.x,o.z,hammer));
  if (hammer || supports.length!==2) return;
  // Paired ore tramways sag between the high factory trusses. Offset the
  // loaded and empty buckets so the two lines read in silhouette.
  const [a,b]=supports;
  const f=frame(w.vista,0,0,0);
  for (const side of sides) {
    const cable=(i:number):V3=>{
      const t=i/32;
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-53*t*(1-t),a[2]+(b[2]-a[2])*t+side*1.23];
    };
    for(let i=0;i<32;i++) {
      const pt=cable(i);
      f.beam(pt,cable(i+1),.22,iron);
      if(i%8!==(side>0?2:6))continue;
      const [x,h,z]=pt;
      f.box(x,h,z,1.65,.74,.9,brass);
      for(const sign of sides) f.beam(pt,[x+sign*1.83,h-3.26,z],.22,iron);
      f.box(x,h-4.19,z,4.55,2.35,2.08,side>0?0xbe4d30:0x426475);
      f.box(x,h-3.16,z,4.97,.29,2.36,iron);
      f.box(x,h-4.51,z,4.67,.24,2.15,gold);
      if(side>0) f.a.prim(UNIT.ico,x,h-3.18,z,4.19,1.52,1.98,0x483c35);
    }
  }
}

export function crownWonders(w: WonderSite): void {
  switch (w.map.id) {
    case 'oakheart': case 'frostwatch': case 'sunstone': case 'kingsfall': coronation(w); break;
    case 'ashwick': ashwick(w); break;
    case 'capital': capital(w); break;
    case 'iron': case 'blackhammer': industry(w); break;
  }
}
