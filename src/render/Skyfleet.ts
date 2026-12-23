import * as THREE from 'three/webgpu';
import { clamp, lerp, TAU } from '../core/math';
import type { Skydrop } from '../sim/Skydrop';
import { GeoAcc, sharedMat, UNIT } from '../world/Geo';
import { fin, loft, plate, quad, shade, tri, type V3 } from './creatures/Sculpt';

const sides = [-1, 1];
const oak = 0x895236, leather = 0x502d23, iron = 0x263239;
const gold = 0xffc65c, brass = 0xbd7632, linen = 0xffebc7;
const fire = new THREE.Color(4.4, 2.14, .49);
const fleet = [
  { name: 'Kingfisher', enamel: 0x174578, low: 0x102647, high: 0x2979af, wake: 0x8beaff },
  { name: 'Firecrest', enamel: 0xb32826, low: 0x651b24, high: 0xe15435, wake: 0xffaa79 },
];
type Livery = typeof fleet[number];

function beam(a: GeoAcc, p: V3, q: V3, width: number, color: number) {
  const x = q[0]-p[0], y = q[1]-p[1], z = q[2]-p[2];
  a.box((p[0]+q[0])*.5, (p[1]+q[1])*.5, (p[2]+q[2])*.5, width, width,
    Math.hypot(x,y,z),color,-Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z));
}

/** Painted canvas over a series of elliptical formers, with a separate cord on each seam. */
function envelope(a: GeoAcc, paint: Livery) {
  const panels = 16, sections = 22;
  const gores = [paint.enamel, paint.high, linen, paint.enamel, paint.low, paint.enamel, linen, paint.high];
  const p = (i: number, j: number, pad = 0): V3 => {
    const u = Math.PI * i/sections, v = TAU * j/panels;
    const radius = .03 + 3.46*Math.sin(u)**.84 * (1+.13*Math.cos(u)) + pad;
    return [Math.sin(v)*radius, 8.12+Math.cos(v)*radius, -12.5*Math.cos(u)];
  };
  for (let j = 0; j < panels; j++) {
    for (let i = 0; i < sections; i++) {
      const c = i===4 || i===17 ? gold : i<3 || i>18 ? paint.low : gores[j%8];
      quad(a, p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c);
      quad(a, p(i,j-.025,.016),p(i+1,j-.025,.016),p(i+1,j+.025,.016),p(i,j+.025,.016),brass);
    }
    for (const i of [7,11,15]) {
      quad(a, p(i-.105,j,.036),p(i+.105,j,.036),p(i+.105,j+1,.036),p(i-.105,j+1,.036),brass);
      quad(a, p(i-.034,j,.047),p(i+.034,j,.047),p(i+.034,j+1,.047),p(i-.034,j+1,.047),gold);
    }
  }
  for (const s of sides) {
    a.prim(UNIT.ico1,0,8.12,12.43*s,1.54,1.54,1.57,brass);
    a.prim(UNIT.ico,0,8.12,13.09*s,.76,.76,.84,fire);
    // Gilded wing badges sit on the centre band of the envelope.
    for (const [d,r,c] of [[3.43,2.6,brass],[3.54,2.39,gold],[3.61,2.15,paint.low]])
      a.prim(UNIT.cyl16,d*s,8.12,0,r,.145,r,c,0,0,Math.PI/2);
    for (const t of sides) {
      for (let i = 0; i < 3; i++) {
        const h = 8.75-.49*i;
        fin(a,[3.47*s,h+.22,t*.94],[3.46*s,h-.34,t*.66],[3.14*s,h+.6,t*(4.33-.81*i)],.146,i===0?gold:brass);
      }
      fin(a,[3.72*s,8.12,-.37],[3.72*s,8.12,.37],[3.72*s,8.12+1.04*t,0],.071,gold);
      fin(a,[3.75*s,7.79,0],[3.75*s,8.45,0],[3.75*s,8.12,.84*t],.07,linen);
    }
    // Twin fins sandwich the narrow end of the air bag.
    const x = .74*s;
    plate(a, [[x,8.4,8.3],[x,8.4,12.8],[x,12.8,14.57],[x,13.1,13.7],[x,11.7,10.1]],
      [-1,0,0],.21,paint.enamel,paint.enamel,brass);
    beam(a,[x,11.7,10.1],[x,13.1,13.7],.24,gold);
    beam(a,[x,13.1,13.7],[x,12.8,14.57],.24,gold);
    beam(a,[x,12.8,14.57],[x,8.4,12.8],.18,brass);
  }
}

/** The deck origin is the simulation origin. The nose points down local -Z.
 * Keep the entire centre aisle and both lateral jump paths free. */
function cabin(a: GeoAcc, paint: Livery) {
  // A deep, carvel-built hull with a pointed prow and a square transom.
  const hull = [[-10,.14,.24],[-8.78,1.96,1.33],[-6.25,2.59,1.85],[-2,2.8,2.04],
    [1.57,2.8,2.01],[4.88,2.63,1.39],[5.8,2.51,1.08]];
  const sections = hull.map(([z,r,h]) => Array.from({length:13},(_,i):V3 => {
    const t = Math.PI*i/12;
    return [r*Math.cos(t),-.16-h*Math.sin(t)**.71,z];
  }));
  loft(a,sections,(p,n)=> n.y<-.69 ? paint.low : p.y>-.53 ? brass : paint.enamel,
    {open:true,capStart:true,capEnd:true});
  for (let i=1; i<sections.length; i++) {
    for (const k of [0,2,6,10,12]) beam(a,sections[i-1][k],sections[i][k],k===6?.23:.105,k===6?leather:gold);
  }
  a.box(0,-.21,0,5.21,.32,11.75,leather);
  for (let i=-12; i<=12; i++) {
    const z = i*.46;
    a.box(0,-.044,z,5.04,.088,.449,[0x9d603c,0xa86642,0x946040,0xb0734b][(i+12)%4]);
  }
  // Long runner and inlaid compass, framed by the two rows of passengers.
  a.box(0,.009,0,1.15,.018,11.5,paint.low);
  for (const s of sides) a.box(s*.504,.022,0,.041,.014,11.53,gold);
  for (const z of [-3.91,-2.59,2.59,3.91]) for(const s of sides)
    a.box(s*.166,.027,z,.39,.015,.081,linen,0,-s*.57);
  for(const [y,d,c] of [[.028,2.17,brass],[.036,2.04,gold],[.043,1.94,paint.enamel]])
    a.prim(UNIT.cyl16,0,y,0,d,.014,d,c);
  for(let i=0;i<8;i++) {
    const v=i*TAU/8, t=(r:number,dt:number):V3=>[r*Math.sin(v+dt),.057,-r*Math.cos(v+dt)];
    tri(a,t(.23,.61),t(.91,0),t(.23,-.61),i%2?brass:linen);
  }
  a.prim(UNIT.cyl,0,.062,0,.45,.039,.45,gold);

  // The aft ramp and hinges are deliberately low in the rear-facing camera.
  const tilt = .134;
  a.box(0,-.41,7.64,4.38,.24,3.97,iron,tilt);
  for(let i=0;i<10;i++) a.box(0,-.068-i*.052,5.96+i*.39,4.11,.097,.365,i%2?oak:0xaf7042,tilt);
  for(const s of sides) {
    a.box(s*2.02,-.274,7.63,.16,.21,3.96,brass,tilt);
    a.box(s*1.58,-.071,5.75,.48,.21,.29,iron);
    beam(a,[2.39*s,2.82,5.7],[2.07*s,-.45,9.37],.06,brass);
    for(let i=0;i<4;i++) a.box(.33*s,-.11-i*.091,6.54+.67*i,.76,.052,.14,gold,tilt,-s*.54);
    a.box(2.49*s,.17,0,.24,.51,11.9,paint.enamel);
    a.box(2.49*s,.45,0,.33,.098,11.97,gold);
    a.box(2.49*s,.33,0,.29,.064,11.88,brass);
    a.box(2.41*s,3.42,0,.29,.52,11.68,paint.low);
    a.box(2.42*s,3.19,0,.35,.066,11.72,brass);
    for(let j=-4;j<=4;j++) {
      const z=1.28*j;
      a.box(s*2.34,.176,z,.15,.43,.17,leather);
      a.box(s*2.23,.205,z,.095,.117,.123,gold);
      a.box(s*2.39,3.36,z,.431,.54,.159,brass);
    }
    for(const t of sides) {
      const z=5.65*t, x=2.43*s;
      a.box(x,1.81,z,.31,3.69,.31,leather);
      for(const h of [.26,.53,2.62,3.16]) a.box(x,h,z,.38,.15,.41,brass);
      beam(a,[x,2.56,z],[1.41*s,3.63,z],.231,oak);
      beam(a,[x,3.67,z],[1.93*s,6.35,z+.9*t],.17,brass);
      beam(a,[x,3.67,z],[1.94*s,6.02,z-1.6*t],.072,iron);
      a.box(x,1.5,z*.99,.43,.52,.32,paint.enamel);
    }
  }
  // Varnished roof trusses, recessed skylights and hanging cage lamps.
  a.box(0,3.83,0,5.25,.32,11.93,paint.enamel);
  for(const z of [-5.62,-3.7,-1.83,0,1.83,3.7,5.62]) {
    a.box(0,3.636,z,4.9,.164,.17,oak);
    a.box(0,3.54,z,4.15,.041,.062,brass);
    for(const s of sides) {
      beam(a,[2.35*s,3.21,z],[1.77*s,3.65,z],.16,brass);
      if (Math.abs(z)<3.7) continue;
      const x=1.83*s;
      a.prim(UNIT.cyl,x,3.47,z,.086,.47,.086,iron);
      a.prim(UNIT.cyl6,x,3.06,z,.33,.43,.33,fire);
      for(const h of [2.829,3.26]) a.prim(UNIT.cyl6,x,h,z,.44,.082,.44,brass);
      for(const v of sides) a.box(x+.151*v,3.05,z,.04,.44,.052,iron);
    }
  }
  for(const s of sides) {
    a.box(s*1.07,3.638,0,.88,.085,11.44,0xd4aa6d);
    a.box(s*1.07,3.585,0,.61,.048,11.44,linen);
  }
  // Forward bulkhead and brass flight dial. The windows on either side are open.
  a.box(0,.59,-6.02,5.11,1.53,.43,paint.low);
  a.box(0,2.35,-6.03,1.61,2.63,.37,paint.enamel);
  a.box(0,1.37,-5.92,5.17,.124,.45,oak);
  const bow=(z:number,r:number,h:number):V3[]=>[
    [-r,-.19,z],[-r*.88,h-.13,z],[-r*.54,h,z],[r*.54,h,z],[r*.88,h-.13,z],[r,-.19,z],
  ];
  loft(a,[bow(-10,.23,.84),bow(-8.78,1.96,1.13),bow(-6.18,2.59,1.37)],
    (v,n)=>n.y>.58 ? oak : v.y>.55 ? paint.enamel : paint.low,{capStart:true});
  for(const s of sides) {
    a.box(s*.84,2.42,-5.79,.107,2.39,.19,gold);
    a.box(s*1.66,2.48,-5.98,.098,2.35,.098,brass);
    a.box(1.59*s,.74,-5.73,1.11,.83,.22,oak);
    for(const h of [.46,1]) a.box(s*1.59,h,-5.593,1.14,.092,.099,brass);
    a.box(1.59*s,.75,-5.53,.17,.24,.12,iron);
    a.box(1.59*s,.76,-5.46,.092,.115,.049,gold);
    beam(a,[2.44*s,1.37,-5.94],[1.71*s,1.06,-8.8],.19,gold);
    beam(a,[1.71*s,1.06,-8.8],[0,.78,-9.94],.19,gold);
    beam(a,[2.04*s,-.21,-8.67],[1.78*s,1.09,-8.61],.19,oak);
    a.prim(UNIT.cyl,1.13*s,.427,-9.45,.67,.32,.67,brass,Math.PI/2,-.9*s);
    a.prim(UNIT.cyl,1.24*s,.427,-9.55,.51,.31,.51,fire,Math.PI/2,-.9*s);
    beam(a,[0,.79,-9.96],[.13*s,-.15,-9.97],.16,leather);
    fin(a,[0,.84,-10],[0,.28,-9.31],[2.03*s,1.72,-8.3],.21,brass);
    fin(a,[0,.76,-10],[0,.57,-9.51],[1.8*s,1.93,-8.87],.14,gold);
  }
  for(const [z,d,c] of [[-5.8,1.52,brass],[-5.71,1.43,gold],[-5.61,1.34,iron],[-5.54,1.22,paint.low]])
    a.prim(UNIT.cyl16,0,2.41,z,d,.112,d,c,Math.PI/2);
  for(let i=0;i<16;i++) {
    const v=TAU*i/16;
    a.box(Math.sin(v)*.52,2.41+Math.cos(v)*.52,-5.466,.034,i%4?.081:.18,.027,linen,0,0,-v);
  }
  fin(a,[-.101,2.42,-5.41],[.101,2.39,-5.41],[.166,2.925,-5.41],.05,gold);
  fin(a,[-.101,2.42,-5.41],[.101,2.39,-5.41],[-.131,1.985,-5.41],.05,linen);
  a.prim(UNIT.ico,0,2.41,-5.365,.181,.181,.081,fire);
}

const podX=6.75, podY=5.41, spinnerZ=-3.48;

/** Twin brass engine guards, airfoils and crossed rigging. */
function engines(a: GeoAcc, paint: Livery) {
  for(const s of sides) {
    const x=s*podX;
    for(const t of sides) {
      const z=t*1.61;
      beam(a,[s*2.45,3.83,z*2.7],[x,podY,z],.28,brass);
      beam(a,[s*2.71,7.34,z*2.71],[x,podY,z],.078,iron);
      beam(a,[s*2.35,3.82,z*2.79],[s*10.4,podY,z*.58],.11,iron);
    }
    const wing = (u:number,y:number,w:number,h:number):V3[]=> [
      [s*u,y,-w],[s*u,y+h,-w*.68],[s*u,y+h,w*.32],[s*u,y,w],[s*u,y-h*.55,w*.68],[s*u,y-h*.55,-w*.72],
    ];
    loft(a,[wing(2.1,3.94,2.73,.49),wing(6.61,5.31,2.41,.67),wing(10.1,5.35,1.33,.28),
      wing(11.66,5.88,.74,.11)],(v,n)=>Math.abs(v.x)>10.1?gold:n.y<0?paint.low:paint.enamel,{capEnd:true});
    a.prim(UNIT.ico1,x,podY,-.15,2.58,2.58,6.62,paint.enamel);
    for(const [z,d,c] of [[-2,2.3,brass],[-1.71,2.48,gold],[1.15,2.5,brass],[1.56,2.32,gold],[2.33,1.92,iron]])
      a.prim(UNIT.cyl16,x,podY,z,d,.25,d,c,Math.PI/2);
    a.prim(UNIT.cyl,x,podY,2.86,1.59,1.31,1.59,iron,Math.PI/2);
    a.prim(UNIT.cyl,x,podY,3.41,1.69,.23,1.69,brass,Math.PI/2);
    a.prim(UNIT.cyl,x,podY,3.54,1.14,.08,1.14,fire,Math.PI/2);
    const rim=(v:number,r:number,z:number):V3=>[x+Math.sin(v)*r,podY+Math.cos(v)*r,z];
    for(let i=0;i<24;i++){
      const t=TAU*i/24, end=TAU*(i+1)/24;
      beam(a,rim(t,2.63,spinnerZ),rim(end,2.63,spinnerZ),.156,gold);
      beam(a,rim(t,2.63,spinnerZ+.41),rim(end,2.63,spinnerZ+.41),.18,brass);
      if(i%4===0) {
        beam(a,rim(t,2.63,spinnerZ+.41),rim(t,1.09,-1.41),.109,iron);
        beam(a,rim(t,2.63,spinnerZ),rim(t,2.63,spinnerZ+.41),.211,paint.enamel);
      }
    }
    a.prim(UNIT.ico,11.63*s,5.9,0,.45,.46,.75,new THREE.Color(paint.wake).multiplyScalar(3.4));
  }
}

function propeller() {
  const a = new GeoAcc();
  for(let i=0;i<3;i++) {
    const angle=i*TAU/3, s=Math.sin(angle), c=Math.cos(angle);
    const blade=(r:number, w:number, sweep:number, angle:number):V3[]=>[
      [r*c-(sweep+w)*s,r*s+(sweep+w)*c,angle],
      [r*c-sweep*s,r*s+sweep*c,.114],
      [r*c-(sweep-w)*s,r*s+(sweep-w)*c,-angle],
      [r*c-sweep*s,r*s+sweep*c,-.114],
    ];
    loft(a,[blade(.18,.12,0,.15),blade(.97,.27,0,.12),blade(1.92,.32,.14,.06),
      blade(2.16,.259,.211,.052),blade(2.43,.12,.31,.02)],
      v => Math.hypot(v.x,v.y)>2.12 ? gold : oak,{capEnd:true});
  }
  a.prim(UNIT.cyl,0,0,.161,1.02,.64,1.02,iron,Math.PI/2);
  a.prim(UNIT.ico1,0,0,-.181,.98,.98,.96,gold);
  return a.build();
}

/** One vertex buffer for both forked tails. The root never leaves its mast. */
function pennants(paint:Livery) {
  const a=new GeoAcc();
  for(const s of sides) {
    const p=(i:number,v:number):V3=>[s*(.83+i*.104),11.36+v*.76-i*.13,13.48+i*.51-Math.max(i-8,0)*.36*(1-Math.abs(v))];
    for(let i=0;i<12;i++) for(const [v,b] of [[-1,-.79],[-.79,0],[0,.79],[.79,1]]) {
      const c=i===3 || Math.abs(v+b)>1 ? gold:paint.enamel;
      quad(a,p(i,v),p(i,b),p(i+1,b),p(i+1,v),c);
      quad(a,p(i+1,v),p(i+1,b),p(i,b),p(i,v),c);
    }
  }
  const geo=a.build(), pos=geo.getAttribute('position') as THREE.BufferAttribute;
  pos.setUsage(THREE.DynamicDrawUsage);
  geo.boundingSphere!.radius+=1;
  const tick=(time:number)=>{
    for(let i=0;i<pos.count;i++){
      const j=i*3,u=(a.pos[j+2]-13.48)/6.12,t=time*6-u*10+Math.sign(a.pos[j]);
      pos.setXY(i,a.pos[j]+.54*u*Math.cos(t),a.pos[j+1]+.49*u*Math.sin(t*1.46));
    }
    pos.needsUpdate=true;
  };
  return {geo,tick};
}

function airship(paint: Livery, rotor:THREE.BufferGeometry) {
  const a=new GeoAcc();
  cabin(a,paint);
  engines(a,paint);
  envelope(a,paint);
  const hull=a.build();
  // actorMat reads the finish attribute for polished brass and lacquer.
  const gloss=new Float32Array(a.vertexCount*2);
  for(let i=0;i<a.vertexCount;i++) {
    const r=a.col[i*3], g=a.col[i*3+1], b=a.col[i*3+2];
    gloss[i*2]=r>.4 && g>.12 && b<g*.52 ? -.31 : b>r || r>g*6 ? .33 : .71;
    gloss[i*2+1]=1;
  }
  hull.setAttribute('finish',new THREE.BufferAttribute(gloss,2));
  const root = new THREE.Mesh(hull,sharedMat);
  root.name=paint.name;
  const rotors=sides.map(s=>{
    const prop=new THREE.Mesh(rotor,sharedMat);
    prop.position.set(s*podX,podY,spinnerZ);
    prop.name='Propeller';
    root.add(prop);
    return prop;
  });
  const {geo,tick}=pennants(paint);
  const tails=new THREE.Mesh(geo,sharedMat);
  tails.name='Streamers';
  root.add(tails);
  return {root,rotors,tick};
}

/** The harness root is shoulder high. Scaling around it keeps the rigging attached throughout deployment. */
const anchor=1.28;
function sail(paint:Livery) {
  const a=new GeoAcc();
  for(const s of sides) {
    const p=(i:number,j:number):V3=>{
      const u=i/12, v=j/5, scallop=Math.sin(i*Math.PI/3)**2;
      return [s*2.42*u, 1.68-.77*u*u+.35*Math.sin(v*Math.PI)+.061*scallop,
        -.89+u*.96 + v*(1.98-.78*u+.145*scallop)];
    };
    for(let i=0;i<12;i++){
      for(let j=0;j<5;j++){
        const c=j===0 || i===11 ? brass : j===4 || i===8 ? gold : i<2 || i===7 ? linen : (i%3===0?paint.high:paint.enamel);
        quad(a,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c);
        quad(a,p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),c);
      }
      beam(a,p(i,0),p(i+1,0),.048,gold);
    }
    for(const i of [3,6,9,12]){
      for(let j=0;j<5;j++) beam(a,p(i,j),p(i,j+1),.033,paint.low);
      if(i===6 || i===12) for(const j of [0,5]) beam(a,[.236*s,0,.171],p(i,j),.026,leather);
    }
    beam(a,[s*.156,-.126,.216],[s*.83,1.63,.05],.068,brass);
    a.box(.212*s,-.011,.15,.135,.234,.27,paint.low);
    a.prim(UNIT.ico,...p(12,5),.132,.166,.217,fire);
    // Short ribbons at the trailing edge follow the arch as the rider banks.
    const [u,v,z]=p(10,5);
    fin(a,[u-.122,v,z],[u+.122,v,z],[u+s*.104,v-.34,z+.95],.036,paint.high);
  }
  a.box(0,-.049,.209,.43,.39,.27,leather);
  a.box(0,-.018,.362,.26,.26,.065,gold,0,0,Math.PI/4);
  return a.build();
}

// Custom Skyfall matches support up to twelve per side. One history per
// wingtip and per engine feeds a single transparent draw for the whole fleet.
const passengers=12, samples=19, ribbons=(passengers+1)*4;
class Slipstreams {
  private readonly history=new Float32Array(ribbons*samples*3);
  private readonly stamp=new Float64Array(ribbons).fill(-1);
  private readonly pos=new THREE.BufferAttribute(new Float32Array(ribbons*samples*12),3).setUsage(THREE.DynamicDrawUsage);
  private readonly tip=new THREE.Vector3();
  private readonly geometry=new THREE.BufferGeometry();
  private readonly material=new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
  });
  readonly mesh=new THREE.Mesh(this.geometry,this.material);

  constructor() {
    const colors:number[]=[], indices:number[]=[];
    for(let i=0;i<ribbons;i++){
      const tint=new THREE.Color(fleet[i%2].wake);
      for(let j=0;j<samples;j++) {
        const t=j/(samples-1), k=(i*samples+j)*4;
        for(let v=0;v<4;v++) colors.push(lerp(1,tint.r,t),lerp(1,tint.g,t),lerp(1,tint.b,t),.52*(1-t)**1.45);
        if(j===samples-1) continue;
        for(const l of [k,k+2]) indices.push(l,l+1,l+4,l+1,l+5,l+4);
      }
    }
    this.geometry.setIndex(indices);
    this.geometry.setAttribute('position',this.pos);
    this.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    this.mesh.name='Slipstreams';
    this.mesh.frustumCulled=false;
  }

  begin() {
    this.pos.array.fill(0);
  }

  pair(team:number, slot:number, matrix:THREE.Matrix4, time:number) {
    const ship=slot<0;
    for (const sign of sides) {
      const i=(slot+1)*4+(sign>0?2:0)+team, h=this.history, base=i*samples*3;
      const p=this.tip.set(sign*(ship?podX:2.42),ship?podY:.91,ship?3.59:1.27).applyMatrix4(matrix);
      const dt=time-this.stamp[i];
      // Reset after a seek or a gap instead of drawing a line from an old flight.
      if (this.stamp[i]<0 || dt<0 || dt>.26) {
        for(let j=base;j<base+samples*3;j+=3) p.toArray(h,j);
        this.stamp[i]=time;
      } else if (dt>=(ship?.065:.034)) {
        h.copyWithin(base+3,base,base+(samples-1)*3);
        p.toArray(h,base);
        this.stamp[i]=time;
      }
      for(let j=0;j<samples;j++) {
        const k=(i*samples+j)*4, u=base+j*3, t=j/(samples-1);
        const x=j?h[u]:p.x, y=j?h[u+1]:p.y, z=j?h[u+2]:p.z;
        const width=ship ? .24+t*.45 : .057*(1-t*.63);
        const m=matrix.elements, dx=m[0]*width, dz=m[2]*width;
        this.pos.setXYZ(k,x-dx,y,z-dz);
        this.pos.setXYZ(k+1,x+dx,y,z+dz);
        this.pos.setXYZ(k+2,x,y-width,z);
        this.pos.setXYZ(k+3,x,y+width,z);
      }
    }
  }

  finish() {
    this.pos.needsUpdate=true;
    this.mesh.visible=true;
  }

  clear() {
    this.mesh.visible=false;
    this.stamp.fill(-1);
  }

  dispose() { this.material.dispose(); }
}

/** Flight art follows the same world poses as EntityViews, which owns all squad members.
 * Only the hull and glider instances move. The simulation owns steering and touchdown. */
export class Skyfleet {
  private readonly root=new THREE.Group();
  private readonly rotor=propeller();
  private readonly ships=fleet.map(p=>airship(p,this.rotor));
  private readonly wings=fleet.map(p=>new THREE.InstancedMesh(sail(p),sharedMat,passengers));
  private readonly trails=new Slipstreams();
  private readonly rig=new THREE.Object3D();
  private disposed=false;

  constructor(scene:THREE.Object3D) {
    this.root.name='Skyfleet';
    this.root.visible=false;
    this.root.add(this.trails.mesh);
    for(const [team,ship] of this.ships.entries()) {
      const wing=this.wings[team];
      wing.name=ship.root.name+' sails';
      wing.count=0;
      wing.frustumCulled=false;
      wing.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.root.add(ship.root,wing);
    }
    scene.add(this.root);
  }

  update(drop:Skydrop|null|undefined, reducedMotion=false) {
    if(this.disposed) return;
    if(!drop?.active || drop.phase==='waiting') {
      if(this.root.visible) this.clear();
      return;
    }
    this.root.visible=true;
    const t=drop.time, rig=this.rig;
    if(reducedMotion) this.trails.clear();
    else this.trails.begin();
    for(const ship of drop.ships) {
      const {root,rotors,tick}=this.ships[ship.team];
      root.position.copy(ship.pos);
      root.rotation.y=ship.yaw;
      root.updateMatrix();
      const angle=t*(reducedMotion?2.2:16.72);
      rotors[0].rotation.z=angle;
      rotors[1].rotation.z=.74-angle;
      tick(reducedMotion?0:t);
      if(!reducedMotion) this.trails.pair(ship.team,-1,root.matrix,t);
    }
    for(const wing of this.wings) wing.count=0;
    for(const r of drop.riders) {
      if(r.phase!=='gliding' || r.canopy<=.005 || r.slot>=passengers) continue;
      const k=clamp(r.canopy,0,1), wing=this.wings[r.team];
      rig.position.copy(r.s.pos);
      rig.position.y+=anchor;
      const flutter=reducedMotion ? 0 : .023*Math.sin(5*t+r.s.id);
      rig.rotation.set(-.096+flutter,r.heading,r.bank+flutter,'YXZ');
      rig.scale.set(k,Math.sqrt(k),k);
      rig.updateMatrix();
      wing.setMatrixAt(wing.count++,rig.matrix);
      if(!reducedMotion && k>.74) this.trails.pair(r.team,r.slot,rig.matrix,t);
    }
    for(const wing of this.wings) {
      wing.visible=wing.count>0;
      if(wing.visible) wing.instanceMatrix.needsUpdate=true;
    }
    if(!reducedMotion) this.trails.finish();
  }

  clear() {
    this.root.visible=false;
    for(const wing of this.wings) {
      wing.visible=false;
      wing.count=0;
    }
    this.trails.clear();
  }

  dispose() {
    if(this.disposed) return;
    this.disposed=true;
    this.clear();
    this.root.removeFromParent();
    const geometry=new Set<THREE.BufferGeometry>();
    this.root.traverse(o=>{
      if(o instanceof THREE.Mesh) geometry.add(o.geometry);
      o.dispose(); // Includes per-instance attributes, which aren't owned by geometry.
    });
    for (const g of geometry) g.dispose();
    this.trails.dispose();
    this.root.clear();
  }
}
