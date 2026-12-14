import { Color } from 'three/webgpu';
import { hash2, polyDist } from '../core/math';
import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import { MAT_SAND, MAT_STONE, MAT_WOOD, type ColliderWorld } from './Colliders';
import { UNIT } from './Geo';
import { surveyedTrenches } from './MarchTerrain';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const glass = new Color(3.5, 1.62, .32);
const planks = [0x75452d, 0x86583b, 0x744631, 0x613b29, 0x915b38, 0x71422c];
const oak = [0xa16b47, 0x926143, 0x795037, 0xb17e51, 0x80563a, 0x935d38];
const ashlar = [0x6e6461, 0x82746b, 0x776e66, 0x928173, 0x615a56];
const iron = 0x3b3332, bronze = 0xad6836, brace = 0x4c3026;
const wall = 1.93;

/** Local +z follows the trench. Local y is absolute, including on oblique cuts. */
function frame(w: WonderSite, x: number, z: number, dx: number, dz: number) {
  const point = (u: number, y: number, v: number): V3 => [x + dz*u + dx*v, y, z - dx*u + dz*v];
  const floor = (u: number, v: number) => w.h(x + dz*u + dx*v, z - dx*u + dz*v);
  return {point, floor, yaw: Math.atan2(dx, dz), a: w.acc(x,z)};
}
type Frame = ReturnType<typeof frame>;

/** A single HDR insert per light lets the existing light-field bake pick up the glow. */
function lamp({point, yaw, a}: Frame, side: number, v: number, y: number) {
  const u = side * 1.48;
  a.box(...point(side*1.68, y+.31, v), .6, .09, .105, iron, 0, yaw);
  a.box(...point(u, y, v), .235, .324, .235, glass, 0, yaw);
  a.box(...point(u, y-.19, v), .32, .075, .32, iron, 0, yaw);
  a.prim(UNIT.cone4, ...point(u, y+.225, v), .5, .174, .5, bronze, 0, yaw+Math.PI/4);
  for (const d of [-1, 1])
    a.box(...point(side*1.36, y, v+.116*d), .026, .35, .026, iron, 0, yaw);
}

/** Only the snapped rails and a handful of loose rungs survive against this bay. */
function ladder({point, yaw, a}: Frame, side: number, v: number, y: number) {
  const tilt = .19 * side;
  for (const d of [-1, 1]) {
    const h = d < 0 ? 1.53 : 1.18;
    a.box(...point(side*1.47+tilt*h*.5, y+h*.5, v+.34*d), .09, h+.1, .088, 0xb37d50, 0, yaw, -tilt);
  }
  for (let k=0; k<4; k++) {
    const h = .22+k*.294, broken = k===2;
    a.box(...point(side*1.47+tilt*h, y+h, v-(broken ? .22 : 0)), .08, .076,
      broken ? .32 : .76, 0x976542, broken ? .37 : 0, yaw);
  }
}

/** Ragged two-sided signal cloth, faded along the hem. The pole grows from a solid post. */
function pennant({point, yaw, a}: Frame, side: number, v: number, top: number) {
  const u = side*1.75;
  a.box(...point(u,top+.79,v), .083, 1.84, .083, brace, 0, yaw);
  a.box(...point(u,top+1.66,v), .12, .123, .12, bronze, 0, yaw);
  const cloth = (t:number, drop:number) => point(u+.16*Math.sin(t*5-.9*drop), top+1.51-drop-t*.15, v+t*1.65);
  for (let j=0; j<3; j++) {
    const s = j*.244, hue = j===0 ? 0xe7a959 : j===1 ? 0xab3826 : 0x922d23;
    for (let k=0; k<3; k++) {
      const left=k*.29, right=k===2?[1,.72,.93][j]:left+.29;
      const p=cloth(left,s), q=cloth(right,s), r=cloth(right-(k===2?.19:0),s+.244), t=cloth(left,s+.244);
      quad(a,p,q,r,t,hue); quad(a,t,r,q,p,hue);
    }
  }
}

/** Lay every end on the rendered triangle surface. Short, chipped boards and
 * occasional gaps reveal the mud instead of bridging over the sloping floor. */
function duckboards(w: WonderSite, f: Frame, length: number, seed: number, main: boolean,
  earlier: number[][][], nav: NavGrid) {
  const {point, floor} = f;
  const count = Math.max(1,Math.round(length/(main ? .447 : .51)));
  const step = length/count;
  for (let i=0; i<count; i++) {
    const v = (i+.5)*step-length*.5, [x,,z]=point(0,0,v);
    const roll = hash2(i,seed,17);
    if (floor(0,v)<.03 || polyDist(earlier,x,z)<.97) continue;
    const k = nav.ci(z)*nav.N+nav.ci(x);
    if (nav.cost[k]===1) nav.cost[k]=.8;
    if (roll<(main ? .037 : .17)) continue;
    const b = w.acc(x,z), width=.79+.113*hash2(i,seed,19);
    const half=step*.45, shift=.061*(roll-.5);
    const corner = (u:number,d:number) => point(u, floor(u,v+d)+.037, v+d);
    const p=corner(-width,-half+shift), q=corner(-width+(roll<.135 ? .28 : 0),half+shift);
    const r=corner(width,half-shift), t=corner(width-(roll>.94 ? .35 : 0),-half-shift);
    const hue=oak[Math.floor(hash2(i,seed,21)*oak.length)];
    // Follow the fold between adjacent terrain triangles on a narrow cut.
    if ((p[1]+q[1]+r[1]+t[1])*.25-floor(0,v)>.12) {
      const l=corner(0,-half), h=corner(0,half);
      quad(b,p,q,h,l,hue); quad(b,l,h,r,t,hue);
    } else {
      quad(b,p,q,r,t,hue);
      if (main && roll>.72) {
        const end = (pt: V3): V3 => [pt[0],pt[1]-.081,pt[2]];
        quad(b,p,t,end(t),end(p),brace);
      }
    }
  }
}

/** A closed timber wall with five separate faces on the inside. One box for
 * collision spans the boards and the brace, never the opening beside them. */
function revet(f: Frame, col: ColliderWorld, side: number, begin: number, end: number,
  seed: number, main: boolean, closeEnd: boolean, ceiling?: number) {
  const {point, floor, yaw, a} = f, length=end-begin, v=(begin+end)/2;
  const at = (n: number) => hash2(n,seed,side+71);
  const low = Math.min(floor(0,v),floor(0,begin),floor(0,end))-.17;
  const top = ceiling ?? (floor(0,v)+1.47+at(1)*.335);
  const u=wall*side, front=side*(wall-.128), back=side*(wall+.128);
  // Swapping the two ends keeps the outward winding on both banks.
  const l=side>0 ? begin : end, r=side>0 ? end : begin;
  const p=(y:number)=>point(front,y,l), q=(y:number)=>point(front,y,r);
  const m=(y:number)=>point(back,y,l), n=(y:number)=>point(back,y,r);
  quad(a,m(low),m(top),n(top),n(low),0x614333);
  quad(a,p(top),q(top),n(top),m(top),0xa1734e);
  quad(a,m(low),p(low),p(top),m(top),0x805638);
  quad(a,q(low),n(low),n(top),q(top),0x805638);
  for(let j=0;j<5;j++){
    const y=low+(top-low)*j/5, y1=low+(top-low)*(j+1)/5;
    const color=planks[Math.floor(at(5+j)*planks.length)];
    const first=a.vertexCount;
    quad(a,p(y),q(y),q(y1),p(y1),color);
    // Baked contact at the lower edge of each board and grime at the mud line.
    for (let i=first*3; i<a.pos.length; i+=3) {
      const shade=(a.pos[i+1]===y ? .53 : 1)*(j===0 ? .59 : 1);
      a.col[i]*=shade; a.col[i+1]*=shade; a.col[i+2]*=shade;
    }
  }
  const post = begin+(ceiling===undefined ? .21 : .08), cap=ceiling ?? top+.095+.11*at(2);
  a.box(...point(side*1.755,(low+cap)*.5,post), .235,cap-low,.28,brace,0,yaw);
  if (closeEnd) a.box(...point(side*1.755,(low+top)*.5,end-.15), .226,top-low+.16,.242,0x5e3624,0,yaw);
  const [x,,z]=point(side*1.85,0,v);
  col.addBox(x,z,.206,length*.5,yaw,low,top,MAT_WOOD);
  if (ceiling!==undefined) {
    // Diagonal knees key the posts into each crossbeam. An iron strap,
    // square bolt and little checks in the plank ends catch the lamplight.
    a.box(...point(side*1.48,ceiling-.415,post), .158,.763,.144,0x754730,0,yaw,side*.85);
    a.box(...point(side*1.749,ceiling-.742,post), .27,.16,.315,iron,0,yaw);
    a.box(...point(side*1.605,ceiling-.742,post), .051,.066,.066,bronze,0,yaw,.04);
    for(let j=1;j<5;j++) {
      const y=low+(top-low)*(j+.48)/5;
      const scratch=(z:number,h:number)=>point(front-side*.003,y+h,z);
      tri(a,scratch(l,-.013),scratch(l+(r-l)*(.08+.3*at(15+j)),.016),scratch(l,.022),brace);
      tri(a,scratch(r,.06),scratch(r+(l-r)*(.16+.31*at(20+j)),.07),scratch(r,.024),0x4d2b1b);
    }
    return;
  }

  const trim = at(3);
  if (trim < (main ? .11 : .072)) lamp(f,side,post,top-.355);
  else if (trim < (main ? .136 : .09)) ladder(f,side,v,floor(side*1.5,v));
  else if (trim < (main ? .156 : .108)) pennant(f,side,post,top);
  else if (trim > (main ? .895 : .94)) {
    const count = Math.max(2,Math.round(length/1.35)), step=length/count;
    for(let j=0; j<count; j++){
      const c = j%2 ? 0x97845b : 0xb6a373;
      a.prim(UNIT.ico,...point(u,top+.114,begin+step*(j+.5)), .654,.47,step*1.22,c,.042,yaw+.08*(j%3-1));
    }
    const [sx,,sz]=point(u,top,v);
    col.addBox(sx,sz,.276,length*.5,yaw,top,top+.307,MAT_SAND);
  }
}

/** Open at both ends. The roof and crossbeams stop at the same underside
 * that the player can touch, with headroom measured on the actual terrain. */
function gallery(f: Frame, col: ColliderWorld, start: number, end: number, seed: number, road: boolean) {
  const {point, floor, yaw, a} = f;
  let ground = -Infinity;
  for (let i=0;i<=32;i++) for (let j=-4;j<=4;j++)
    ground=Math.max(ground,floor(j*.372,start+(end-start)*i/32));
  const y=ground+2.09, mid=(start+end)/2, length=end-start;
  const block = (u:number, h:number, v:number, width:number, height:number, depth:number,
      hue:number, mat:number) => {
    const [x,,z]=point(u,h,v);
    a.box(x,h+height*.5,z,width,height,depth,hue,0,yaw);
    col.addBox(x,z,width*.5,depth*.5,yaw,h,h+height,mat);
  };
  block(0,y+.22,mid,4.83,.41,length+.46,ashlar[0],MAT_STONE);
  if (road) {
    // The two north–south galleries at Shattered Trenches carry the convoy
    // road on their roofs. Bridge the sunken shoulders as well as the walls.
    const deck=y+.63, tread=1.2, count=5;
    for (const side of [-1,1]) {
      const roadY=floor(side*(2.415+count*tread),mid);
      for (let i=0;i<count;i++) {
        const u=side*(2.415+(i+.5)*tread);
        const top=deck+(roadY-deck)*(i+1)/(count+1);
        const bed=Math.min(roadY,floor(u-side*tread/2,mid))-.25;
        block(u,bed,mid,tread,top-bed,length-.6,ashlar[i],MAT_STONE);
        for (const edge of [-1,1])
          a.box(...point(u,top+.012,mid+edge*(length/2-.65)),tread-.035,.025,.28,bronze,0,yaw);
      }
    }
  }
  const boards = Math.round(length/.55);
  for(let i=0; i<boards; i++){
    // The stone deck hides the tops and ends of these ceiling planks.
    const v=start+i*length/boards, v1=v+length/boards-.018;
    const face=(u:number,v:number)=>point(u,y+.211,v);
    quad(a,face(-2.12,v),face(2.12,v),face(2.12,v1),face(-2.12,v1),planks[i%6]);
  }
  for (let i=0;i<=4;i++) {
    const v=start+(end-start)*i/4;
    block(0,y,v,4.32,.243,.31,brace,MAT_WOOD);
    if(i===4) break;
    for(const s of [-1,1]) revet(f,col,s,v,v+length/4,seed*9+i,true,false,y+.22);
  }
  for (const s of [-1,1]) {
    lamp(f,s,mid+s*1.96,y-.49);
    const v=mid+s*length*.5;
    a.box(...point(0,y+.25,v+s*.203),3.52,.426,.217,0x594032,0,yaw);
    for (const d of [-1,1]) {
      a.box(...point(d*.11,y+.242,v+s*.323),.287,.098,.029,0xe7bf74,0,yaw,d*.58);
      a.box(...point(d*1.237,y+.25,v+s*.321),.113,.454,.039,iron,0,yaw);
    }
    for(const d of [-1,1]) {
      const base=floor(0,v)-.26, course=(y+.49-base)/6;
      const [x,,z]=point(2.07*d,0,v);
      col.addBox(x,z,.44,.445,yaw,base,y+.49,MAT_STONE);
      for(let k=0;k<6;k++) {
        a.box(...point(2.07*d,base+course*(k+.5),v),k%2 ? .912 : .87,course-.014,.93,
          ashlar[(k+seed)%5],0,yaw+.039*(k%3-1));
      }
      a.box(...point(d*2.07,y+.514,v),1.11,.26,1.08,ashlar[1],0,yaw);
      lamp(f,d,v+s*.49,y-.37);
    }
    // Staggered stones and loose coping break the parapet silhouette.
    for(let j=0;j<6;j++){
      const h=.16+.27*hash2(j,seed,s);
      const u=(j-2.5)*.827;
      a.box(...point(u,y+.62+h*.5,v),.806,h,.813,ashlar[(j+seed)%5],0,yaw,.032*(j%3-1));
    }
  }
}

/** The trench floor remains the actual terrain. Only the lining and the four
 * roofs are solid. A 4 m nav cell is wider than the trench, so keep the cells
 * open, favour the boards, and let the local movement solver follow the walls. */
export function trenchWorks(w: WonderSite, col: ColliderWorld, nav: NavGrid): void {
  const {id, trenches} = w.map;
  const main = id==='ravenspike';
  if (!surveyedTrenches(id)) return;
  const earlier: number[][][] = [];
  let seed=0;
  for (const line of trenches) {
    for (let i=1;i<line.length;i++) {
      const [x,z]=line[i-1], [x1,z1]=line[i];
      const length=Math.hypot(x1-x,z1-z);
      if (length<.5) continue;
      const mx=(x+x1)/2, mz=(z+z1)/2;
      const f=frame(w,mx,mz,(x1-x)/length,(z1-z)/length);
      duckboards(w,f,length,++seed,main,earlier,nav);
      earlier.push([line[i-1],line[i]]);

      // Roof only the straight, purpose-built spans between the four loops.
      const covered = (main && ((Math.abs(mx)===48 && mz===0 && x===x1)
        || (mx===0 && Math.abs(mz)===100 && z===z1))) ||
        (id==='titans-reach' && x===x1 && mz===0 && length>=24);
      const span = covered ? Math.min(8,length/2-4) : 0;
      if (span>0) gallery(f,col,-span,span,seed,id==='titans-reach');
      // Keep a full infantry lane between the perpendicular banks at B.
      // A two-metre inset leaves their braces touching at the corners.
      const margin=main ? 1.52 : id==='titans-reach' ? 3.6 : 2;
      const run=(begin:number, end:number) => {
        if(end-begin<2) return;
        // Follow the steep alpine and woodland grades with shorter stepped bays.
        const rise=Math.abs(f.floor(0,begin)-f.floor(0,end));
        const n=Math.max(1,Math.round((end-begin)/(main ? 4.67 : 5.55)), Math.ceil(rise/.94));
        for(let j=0;j<n;j++) for(const side of [-1,1]){
          if(n>=4 && j%4===(side>0 ? 1 : 2)) continue;
          const l=begin+(end-begin)*j/n, r=begin+(end-begin)*(j+1)/n;
          // At acute bends and T junctions, omit the whole conflicting bay.
          let clear=true;
          const probes=Math.ceil((r-l)/.46);
          for(let k=0;k<=probes;k++){
            const v=l+(r-l)*k/probes;
            const [tx,,tz]=f.point(side*wall,0,v);
            if(polyDist(trenches,tx,tz)<1.6 || f.floor(0,v)<.05) {
              clear=false;
              break;
            }
          }
          if(clear) revet(f,col,side,l,r,seed*37+j+(begin>0 ? 12 : 0),main,j===n-1);
        }
      };
      const edge=length/2-margin;
      if(span>0) {
        // Leave the short banks at the mouths open so infantry below the
        // road can climb out on either side instead of hitting a blind wall.
        if(id==='titans-reach') continue;
        run(-edge,-span-.47);
        run(span+.47,edge);
      } else run(-edge,edge);
    }
  }
}
