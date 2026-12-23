import * as THREE from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { GeoAcc, UNIT } from '../world/Geo';
import { venueMat } from './Look';
import { fin, loft, mix, quad, ring, shade, transformSince, tri, type V3 } from './creatures/Sculpt';
import { grassTuft, pine, rock } from './creatures/Woodland';
import { rowDepth, rowHeight, rows, TourneyCrowd, TOURNEY_SEATS } from './TourneyCrowd';

export { TOURNEY_SEATS } from './TourneyCrowd';

const pi = Math.PI, sides = [-1,1];
const gilt = 0xefad40, yellow = 0xffd37e, parchment = 0xffe6b5;
const blue = 0x1960ad, red = 0xc02d39, wine = 0x621d34, spruce = 0x1b5a58;
const oak = 0xb27040, wood = 0x794329, dark = 0x492c24, iron = 0x363443;
const stone = 0xb5a08c, slate = 0x364763;

/** Five points on the royal crest, repeated in gilt on the gate towers and
 * chalk on the ground. Local front is +Z. */
function crown(a:GeoAcc,x:number,y:number,z:number,w:number,color:number) {
  const p = (u:number,v:number):V3 => [x+u*w,y+v*w,z];
  quad(a,p(-.36,-.23),p(.36,-.23),p(.373,-.176),p(-.373,-.176),color);
  for (const s of sides) {
    const fan = [p(0,.254),p(.107*s,.036),p(.24*s,.148),p(.232*s,-.013),p(.497*s,.128),p(.381*s,-.138),p(0,-.138)];
    if (s===1) fan.reverse();
    for (let i=1; i<fan.length; i++) tri(a,p(.154*s,-.132),fan[i-1],fan[i],color);
    tri(a,p(.154*s,-.132),fan[fan.length-1],fan[0],color);
    quad(a,p(.26*s-.042,-.291),p(.26*s,-.331),p(.26*s+.042,-.291),p(.26*s,-.251),color);
  }
  quad(a,p(-.054,-.3),p(0,-.355),p(.054,-.3),p(0,-.245),color);
}

function standard(a:GeoAcc,x:number,y:number,z:number,w:number,dye:number) {
  const p=(u:number,v:number,d=0):V3=>[x+u*w,y+v*w,z+d];
  a.box(x,y+.034,z,w*1.21,.086,.087,gilt);
  for (const s of sides) {
    a.prim(UNIT.ico,x+.61*s*w,y+.035,z,.135,.177,.135,yellow);
    a.box(x+s*w*.457,y-.56*w,z+.012,w*.025,w*1.12,.019,gilt);
  }
  quad(a,p(-.5,-1.12),p(.5,-1.12),p(.5,0),p(-.5,0),dye);
  tri(a,p(-.5,-1.12),p(0,-1.49),p(.5,-1.12),dye);
  for (const s of sides) {
    a.box(x+s*w*.229,y-1.286*w,z+.012,w*.026,w*.568,.019,gilt,0,0,-s*.95);
    for (let j=0;j<3;j++) a.box(x+s*.1*w*(j+1),y-.146*w,z+.013,.074*w,.074*w,.016,parchment,0,0,pi/4);
  }
  crown(a,x,y-.616*w,z+.02,.744*w,yellow);
  a.box(x,y-1.086*w,z+.024,.155*w,.155*w,.016,gilt,0,0,pi/4);
}

/** Broken chalk circles in a raked, scuffed bed of earth. The relief
 * details stay below the boot soles and the collision plane stays flat. */
function tiltYard(a:GeoAcc) {
  const rnd = mulberry32(7824);
  a.box(0,-.25,0,148,.45,148,0x768541);
  const n=60, m=48;
  const point = (i:number,j:number):V3=>[(i-n*.5+Math.sin(i*314+j*8)*.31)*.407,0,(j-m*.5+Math.sin(j*875+i*16)*.31)*.44];
  for(let i=0;i<n;i++) for(let j=0;j<m;j++){
    const p=point(i,j), q=point(i+1,j), r=point(i+1,j+1), s=point(i,j+1);
    const [x,,z]=p;
    const wear = Math.max(0, Math.min(1, (Math.max(Math.abs(x)/10.6,Math.abs(z)/8.6)-.8)*3.7+rnd()*.26));
    const grain = Math.sin(x*1.8+Math.sin(z*2))*Math.sin(z*1.29+x);
    const color = mix(0xb38758,0x805933,wear*.78);
    const value = .89 + rnd()*.19 + grain*.074;
    tri(a,p,s,q,color,value);
    tri(a,q,s,r,color,value+rnd()*.06);
  }
  for(let i=0;i<2100;i++){
    const x=(rnd()-.5)*23, z=(rnd()-.5)*19;
    const d=rnd()*.088+.018, s=Math.sin(x+z*4)*.66;
    tri(a,[x-d,.002,z-s*d],[x+.015,.002,z+.025],[x+d,.002,z+s*d],i%2?0x835328:0xecbe77);
  }
  const chalk=0xf2d39e;
  for (const r of [2.2,2.44,5.36]) {
    const p=(i:number,d:number):V3=>[Math.cos(i*pi/64)*d,.005,Math.sin(i*pi/64)*d];
    for (let i=0;i<128;i++) {
      if (r>5 && i%32>5 && i%32<26 || rnd()<.042) continue;
      const w=r<2.4?.065:.038;
      quad(a,p(i,r),p(i+1,r),p(i+1,r+w+rnd()*.023),p(i,r+w),shade(chalk,.83+rnd()*.18));
    }
  }
  const begin=a.vertexCount;
  crown(a,0,.107,.006,3.43,0xe7bf80);
  transformSince(a,begin,new THREE.Matrix4().makeRotationX(-pi/2));
  for(const side of sides){
    for (let j=-2;j<=2;j++) {
      const x=j*3.4;
      a.box(x,.0055,side*6.45,1.36,.004,.065,chalk);
      a.box(x,.006,side*6.7,.22,.004,.22,chalk,0,pi/4);
    }
    for (let i=0;i<2;i++) {
      const offset=a.vertexCount;
      const width=i===0 ? 21.2 : 17.2, z=i===0 ? 8.6 : 10.6;
      const bays=i===0?10:8;
      for (let j=0;j<=bays;j++) {
        const x=width*(j/bays-.5);
        if(i===0 || (j!==0&&j!==bays)){
          a.box(x,.403,z,.17,.835,.182,wood);
          a.box(x,.767,z,.189,.08,.198,iron);
          a.prim(UNIT.cone4,x,.864,z,.263,.117,.273,oak,0,pi/4);
          a.box(x,.113,z,.222,.23,.208,dark);
        }
        if (j===bays) continue;
        const w=width/bays, mid=x+w*.5;
        a.box(mid,.61,z,w,.128,.1,oak);
        a.box(mid,.257,z,w,.089,.088,wood);
        if (j%2===1) {
          const dye=i===0 ? (side===1?blue:red) : (mid*side>0?red:blue);
          a.box(mid,.414,z-.08,.382,.4,.056,dye);
          fin(a,[mid-.191,.215,z-.08],[mid+.191,.215,z-.08],[mid,.078,z-.097],.05,dye);
          a.box(mid,.43,z-.117,.157,.157,.028,yellow,0,0,pi/4);
        }
        for (let k=0;k<7;k++){
          grassTuft(a,x+rnd()*w,z+.117+rnd()*.76,rnd()*219);
          if(k%2===1)a.prim(UNIT.ico,x+rnd()*w,.06,z+.2+rnd()*1.24,.29,.156,.203,k===3?stone:0x746252);
        }
      }
      transformSince(a,offset,new THREE.Matrix4().makeRotationY((side<0?pi:0)+(i===1?pi/2:0)));
    }
    // Marigolds and wild daisies surround the low stonework. Broken
    // clusters leave the two approach paths open at the centre.
    for (let i=0;i<340;i++) {
      const x=i%2 ? side*(12.36+rnd()*1.26) : (i%4===0?-1:1)*(2.92+rnd()*9.17);
      const z=i%2 ? (rnd()-.5)*20 : side*(10.675+rnd()*1.339);
      const h=.16+Math.sin(x*2.78+z*.62)*.148+rnd()*.25;
      for(const s of sides) {
        const dx=s*(.084+rnd()*.08);
        fin(a,[x-.063,0,z-.035],[x+.063,0,z+.035],[x+dx,h,z+.097],.047,i%3 ? 0x7f9638 : 0x65732a);
      }
      if(i%3===0) a.prim(UNIT.ico,x,h*.773,z+.076,.124,.097,.128,
        i%2 ? yellow : i%4===0 ? 0xc4462c : parchment);
    }
  }
}

function garland(a:GeoAcc,x0:number,x1:number,y:number,z:number,dye:number){
  const n=13, w=(x1-x0)/n;
  const sag=(t:number)=>y-.62*Math.sin(pi*t/n);
  for(let i=0;i<n;i++) {
    const x=x0+i*w, p=sag(i), q=sag(i+1);
    a.box(x+w*.5,(p+q)*.5,z,Math.hypot(w,q-p)+.015,.032,.032,dark,0,0,Math.atan2(q-p,w));
    fin(a,[x+.036,p,z],[x+w-.036,q,z],[x+w*.57,(p+q)*.5-.62,z+.08],.026,
      i%2===0?dye:i%4===1?gilt:parchment);
  }
}

/** Triumphal arch, portcullis and twin flanking turrets. Both entrances
 * are authored facing +Z, then rotated as a whole into their team ends. */
function gate(a:GeoAcc,side:number) {
  const from=a.vertexCount, dye=side>0?blue:red, roof=side>0?slate:0x713138;
  a.box(0,4.81,0,6.4,1.76,2.93,stone);
  a.box(0,5.58,0,6.61,.22,3.23,0xcfb294);
  a.box(0,5.27,0,6.6,.162,3.16,wood);
  a.box(0,2.08,-1.74,4.68,4.3,.23,0x231c22);
  for(let j=-7;j<=7;j++){
    a.box(j*.293,1.953,-1.57,.273,3.91,.16,j%2?wood:dark);
    a.box(j*.293,3.79,.97,.071,1.37,.091,iron);
    a.prim(UNIT.cone4,j*.293,2.985,.97,.168,.275,.169,iron,pi);
  }
  a.box(0,3.33,1,4.26,.1,.155,iron);
  for (let j=-2;j<=2;j++) a.box(1.03*j,5.949,1.19,.672,.651,.645,stone);
  for (const s of sides) {
    a.box(s*2.576,2.05,0,1.245,4.11,2.95,stone);
    a.box(s*2.04,1.102,1.393,.496,2.29,.428,0xd1b89a);
    for (let j=0;j<5;j++) a.box(s*2.045,j*.441+.191,1.61,.532,.403,.166,j%2?stone:0xceb99d);
    for (const y of [.663,1.018,2.539]) a.box(1.126*s,y,-1.424,1.916,.164,.134,iron);
    const x=s*3.83;
    a.prim(UNIT.cyl16,x,2.82,0,3.42,5.74,3.42,stone);
    for (const [y,r,h,c] of [[.37,3.81,.75,0x8f7a6b],[.821,3.66,.183,0xc5b39c],[4.97,3.605,.257,0x796760],[5.3,3.788,.49,0xdac0a4],[5.85,3.96,.754,stone],[6.195,4.047,.167,wood],[6.28,4.08,.123,gilt]]) {
      a.prim(UNIT.cyl16,x,y,0,r,h,r,c);
    }
    for (let j=-3;j<=3;j++){
      const angle=(j+.5)*pi/8;
      a.box(x+Math.sin(angle)*1.945,5.817,Math.cos(angle)*1.945,.142,.476,.091,iron,0,angle);
    }
    const lip=(y:number,r:number)=>ring('y',[x,y,0],r,r,12);
    loft(a,[lip(6.34,2.234),lip(6.52,2.234),lip(6.93,1.711),lip(6.99,1.81),
      lip(7.86,1.227),lip(7.89,1.34),lip(10.903,.124)],
      (p,n)=>p.y<6.52 || n.y<0 ? dark : p.y<7.86?roof:shade(roof,1.068),{capStart:true,capEnd:true});
    a.prim(UNIT.ico,x,11.099,0,.309,.491,.309,gilt);
    a.box(x,11.46,0,.059,1.75,.059,dark);
    fin(a,[x,12.293,0],[x,11.432,0],[x+side*2.24,11.556,.23],.066,dye);
    standard(a,x,4.781,1.766,1.91,dye);
    a.box(s*9.27,1.393,-.04,9.55,2.92,1.283,0x9c8674);
    a.box(s*9.27,2.841,-.04,9.55,.28,1.551,0xcfb195);
    for(let j=0;j<8;j++){
      const u=s*(5.56+j*1.12);
      a.box(u,3.255,.2,.714,.619,.754,stone);
      if(j%2===0) {
        a.box(u,1.32,.67,.491,2.85,.46,stone);
        a.box(u,2.48,.67,.59,.218,.617,0xd1b89a);
        a.box(u,.263,.67,.638,.59,.693,0x806957);
      } else {
        for(let k=0;k<8;k++){
          a.box(u+(k%2-.5)*.869,.466+.307*k,.612,.753,.265,.023,k%3===1?stone:0x8c7665);
        }
        // Recessed pointed arches.
        a.box(u,1.76,.657,.478,1.118,.091,0x715442);
        a.prim(UNIT.prism,u,2.523,.657,.478,.41,.091,0x715442);
        a.box(u,1.687,.724,.312,.955,.06,iron);
        a.prim(UNIT.prism,u,2.338,.724,.312,.356,.06,iron);
        a.box(u,1.183,.75,.633,.136,.382,0xd1b89a);
        a.box(u,1.714,.762,.038,.992,.043,wood);
      }
    }
    const u=s*13.563;
    a.box(u,2.941,1.35,.27,5.992,.27,dark);
    a.prim(UNIT.ico,u,6,1.35,.361,.55,.361,gilt);
    garland(a,s>0?4.65:u,s>0?u:-4.65,5.429,1.437,dye);
  }
  for (let i=-3;i<=3;i++) for(let j=0;j<10;j++){
    a.box(i*.58+(j%2-.5)*.2,-.013,j*.529-1.226,.565,.044,.519,
      [0x968375,0x746860,0x887865][Math.abs(i+j)%3]);
  }
  for (let j=-8;j<=8;j++){
    const angle=j*pi/17;
    a.box(2.026*Math.sin(angle),2.175+2.026*Math.cos(angle),.241,.397,.573,2.87,
      j%2?0xb6a18a:0xd6bda2,0,0,-angle);
  }
  a.prim(UNIT.cyl16,0,4.88,1.683,1.931,.27,1.931,gilt,pi/2);
  a.prim(UNIT.cyl16,0,4.88,1.827,1.744,.113,1.744,dye,pi/2);
  crown(a,0,4.97,1.895,1.351,yellow);
  transformSince(a,from,new THREE.Matrix4().makeRotationY(side>0?pi:0).setPosition(0,0,14.2*side));
}

/** The camera can retreat three metres behind an edge fighter before it
 * reaches any masonry. The front row has open sight lines to the near rail. */
function gallery(a:GeoAcc,side:number) {
  const from = a.vertexCount;
  const front = -rowDepth(0)+.84;
  for(let k=0;k<rows;k++) {
    const z=-rowDepth(k), y=rowHeight(k);
    a.box(0,y*.5-.06,z+.21,20,y,1.12,dark);
    for(let j=0;j<5;j++) a.box(0,y-.044,z+.66-.22*j,20,.088,.21,j%2?oak:wood);
    for(let j=-4;j<=4;j++) {
      a.box(j*2.381,y+.173,z,.128,.346,.376,dark);
      a.box(j*2.381,y+.286,z,.311,.085,.446,wood);
    }
    for(const s of sides) a.box(0,y+.367,z+s*.111,19.83,.066,.212,oak);
    a.box(0,y+.325,z+.217,19.84,.056,.032,gilt);
    if(side>0 && k===0) for(const seat of TOURNEY_SEATS) {
      const x=seat.z;
      const cloth=x===0?spruce:x>0?blue:red;
      a.box(x,y+.409,z,1.14,.028,.46,cloth);
      a.box(x,y+.285,z+.227,1.14,.252,.033,cloth);
      a.box(x,y+.162,z+.239,1.14,.037,.025,gilt);
      crown(a,x,y+.302,z+.248,.346,yellow);
      for (const s of sides) a.box(x+s*.501,y+.424,z,.038,.005,.47,gilt);
    }
  }
  a.box(0,2.65,-19.34,20,5.401,.191,wood);
  a.box(0,5.36,-19.34,20.1,.208,.331,oak);
  a.box(0,1.02,front,20.3,2.04,.3,stone);
  a.box(0,2.048,front,20.44,.139,.444,wood);
  for(let i=-4;i<=4;i++) {
    const u=i*2.5, cloth=i===0?spruce:(u*side>0?blue:red);
    a.box(u,.95,front+.18,.235,2.118,.262,dark);
    a.box(u,.244,front+.18,.361,.517,.359,wood);
    if(i%2===0) standard(a,u,2.063,front+.41,1.273,cloth);
    if(i<4) {
      for(const s of sides) a.box(u+1.25,1.048,front+.181,2.777,.113,.092,wood,0,0,s*.597);
    }
  }
  for(const s of sides) {
    const x=s*9.92;
    for(const z of [front,-19.34]) {
      a.box(x,3.714,z,.278,7.52,.269,wood);
      for(const y of [2.31,5.91,6.22,7.15]) a.box(x,y,z,.311,.12,.315,gilt);
      a.box(x-s*.695,6.338,z,2.155,.187,.194,dark,0,0,s*-.747);
    }
    a.box(x,6.898,-16.872,.22,.268,5.46,dark);
    a.box(x,5.788,-16.957,.162,.149,5.228,wood,-.318);
    a.box(0,6.977,s>0?front:-19.43,20.63,.2,.239,wood);
    a.box(0,6.85,s>0?front:-19.43,20.64,.057,.244,gilt);
    // High paired canvas roofs with striped gables and a scalloped valance.
    const cloth=side*s>0?blue:red;
    for(let i=0;i<10;i++){
      const u=s*5.13-5.13+1.026*i;
      const pigment=i%2?parchment:cloth;
      for (const dir of sides) {
        const strip = (x:number,y:number,d:number):V3 => [x,y,-16.91+d*dir];
        const pts=[[9.313,0],[8.103,1.17],[7.391,2.26],[7.152,3.059]];
        for(let j=0;j<pts.length-1;j++){
          const [h,l]=pts[j], [H,L]=pts[j+1];
          const corners = [strip(u,h,l),strip(u+1.026,h,l),strip(u+1.026,H,L),strip(u,H,L)] as const;
          quad(a,...corners,pigment);
          quad(a,corners[3],corners[2],corners[1],corners[0],shade(pigment,.86));
        }
      }
      fin(a,[u,7.169,-13.854],[u+1.026,7.169,-13.854],[u+.513,6.592,-13.806],.081,pigment);
      if(i%2) a.box(u+.513,6.978,-13.79,.186,.186,.044,gilt,0,0,pi/4);
      if(i===0 || i===9) {
        const x = i===0 ? u : u+1.026;
        if(Math.abs(x)>1) fin(a,[x,7.016,-19.943],[x,7.016,-13.884],[x,9.31,-16.91],.114,cloth);
      }
    }
  }
  a.box(0,9.292,-16.91,20.81,.176,.189,wood);
  for (const x of [-10.36,0,10.36]) {
    a.box(x,9.791,-16.91,.081,1.206,.086,gilt);
    a.prim(UNIT.ico,x,10.515,-16.91,.285,.455,.285,yellow);
    fin(a,[x,10.391,-16.91],[x,9.681,-16.91],[x+side*1.95,9.92,-16.801],.046,x===0?spruce:x*side>0?blue:red);
  }
  transformSince(a,from,new THREE.Matrix4().makeRotationY(-side*pi/2));
}

/** A ridge castle seen through the break in the woods. */
function keep(a:GeoAcc) {
  const roof=0x914337;
  for (let i=-3; i<=3; i++) {
    const x=i*4.84+16, z=-45+Math.abs(i)*1.11, y=22-2.14*Math.abs(i);
    a.prim(UNIT.ico,x,4,z,21,31,19,0x626273);
    a.prim(UNIT.cyl,x,y*.5,z,6,y,6,stone);
    a.prim(UNIT.cyl,x,y,z,6.76,2.31,6.76,0xc9af97);
    a.prim(UNIT.cyl,x,y-1,z,6.865,.391,6.865,0x685456);
    a.prim(UNIT.cone,x,y+5.4,z,8.14,9.38,8.14,roof);
    for (const s of sides) a.box(x+s*.879,y,z+2.982,.61,1.32,.399,iron);
    a.box(x,y+10.896,z,.127,3.8,.155,gilt);
    fin(a,[x,y+10.945,z],[x,y+12.628,z],[x+3.71,y+11.94,z+.64],.042,wine);
  }
}

function alpine(a:GeoAcc) {
  const rnd=mulberry32(3853);
  for(let i=0;i<33;i++){
    const ang=i*pi*2/33, d=89+rnd()*27, x=Math.sin(ang)*d, z=Math.cos(ang)*d;
    const h=22+rnd()*45, drift=rnd()*22-11;
    const section=(f:number,r:number)=>ring('y',[x+drift*f,h*f,z],r,r,9,
      {rot:ang,jitter:.326,seed:i,lift:j=>Math.sin(j*7+i*61)*4});
    loft(a,[section(-.31,42),section(.4,24),section(.76,10),section(.87,6)],
      (p,n)=>p.y>h*.728 ? (n.y>.49?0xfff6ec:0xbecadb) : (n.y>.64?0x8a8790:0x645f73),
      {capEnd:[x+drift,h,z]});
  }
  keep(a);
  for(let i=0;i<137;i++){
    const angle=pi*2*i/137, d=22.84+rnd()*22;
    const x=d*Math.sin(angle), z=d*Math.cos(angle);
    pine(a,x,z,6+rnd()*11,i,true);
    if (i%3===0) rock(a,x*.893,z*.893,1+rnd()*4,i);
  }
  for(let i=0;i<23;i++){
    const angle=pi*2*i/23, d=19+rnd()*14;
    const x=d*Math.sin(angle), z=d*Math.cos(angle);
    if(Math.abs(x)<21 && Math.abs(z)<16) continue;
    const h=4.5+rnd()*5;
    a.prim(UNIT.cyl6,x,h*.38,z,.693,h*.89,.693,dark);
    for(let j=0;j<8;j++){
      a.prim(UNIT.ico,x+rnd()*5-2.5,h+rnd()*3.4-2,z+rnd()*4-2,4.3,4.6,4.3,
        i%2?j%2?0xcf6d2a:0xd59c36:j%2?0x7c9336:0x989d39,0,rnd()*pi);
    }
  }
}

export class TourneyGrounds {
  readonly root = new THREE.Group();
  private readonly crowd:TourneyCrowd;
  constructor() {
    const land = new GeoAcc();
    alpine(land);
    this.mesh(land,'Pine pass',false);
    const yard = new GeoAcc();
    tiltYard(yard);
    this.mesh(yard,'Chalk circle',true);
    const stalls = new GeoAcc();
    for (const s of sides) {
      gate(stalls,s);
      gallery(stalls,s);
    }
    this.crowd = new TourneyCrowd(this.root,stalls);
    this.mesh(stalls,'Tournament stands',true);
    this.update(0);
  }
  private mesh(source:GeoAcc,name:string,shadow:boolean) {
    const m = new THREE.Mesh(source.build(),venueMat);
    m.name = name;
    m.castShadow = m.receiveShadow = shadow;
    this.root.add(m);
  }
  update(t:number,cheer=0) { this.crowd.update(t,cheer); }
  dispose() {
    this.root.removeFromParent();
    // The venue owns all geometry, including the crowd's cloned torsos.
    // Use native disposal to also release InstancedMesh matrix attributes.
    this.root.traverse(m=>{
      m.dispose();
      if (m instanceof THREE.Mesh) m.geometry.dispose();
    });
    this.root.clear();
  }
}
