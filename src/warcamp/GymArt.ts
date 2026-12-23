import { GeoAcc, UNIT } from '../world/Geo';
import { fin, loft, ring, shade } from '../render/creatures/Sculpt';

const sides=[-1,1];
const cedar=0x984e2e, oak=0xc47a46, bark=0x502926, plum=0x522347;
const brass=0xca7530, gold=0xffc65b, cream=0xffebb5, teal=0x107673, rose=0xbb2153;
const iron=0x2b3440, steel=0x8a9699;

function weight(a:GeoAcc,x:number,y:number,z:number,size:number,dye:number) {
  a.prim(UNIT.cyl,x,y,z,.045*size,.364*size,.045*size,steel,0,0,Math.PI/2);
  for(const s of sides) {
    const end=x+s*.149*size;
    a.prim(UNIT.cyl,end,y,z,.183*size,.086*size,.183*size,dye,0,0,Math.PI/2);
    a.prim(UNIT.cyl,end+s*.041*size,y,z,.144*size,.022*size,.144*size,brass,0,0,Math.PI/2);
    a.prim(UNIT.cyl6,end+s*.056*size,y,z,.071*size,.023*size,.071*size,iron,0,0,Math.PI/2);
  }
}

/** The class borrows the royal fruit bowl. Both gilded acorns balance about the grip. */
export function acornBell(dye:number) {
  const a=new GeoAcc();
  a.prim(UNIT.cyl,0,0,0,.041,.345,.041,gold,0,0,Math.PI/2);
  for(const s of sides) {
    const at=(x:number,r:number)=>ring('x',[x*s,0,0],r,r,10);
    loft(a,[at(.095,.06),at(.122,.102),at(.15,.105),at(.18,.093),at(.211,.052)],
      (p,n)=>n.y>.4?shade(dye,1.2):dye,{capEnd:[.231*s,0,0]});
    loft(a,[at(.073,.035),at(.089,.086),at(.117,.11),at(.133,.111)],
      (p,n)=>n.y>.1?gold:brass,{capStart:true});
    for(const j of [-1,0,1]) {
      const angle=j*Math.PI/5;
      a.prim(UNIT.ico,.106*s,.105*Math.sin(angle),-.105*Math.cos(angle),.029,.029,.023,cream);
    }
    fin(a,[.128*s,.083,0],[.169*s,.092,0],[.211*s,.155,-.025],.027,0x91cb50);
  }
  return a.build();
}

export function barbell() {
  const a=new GeoAcc();
  a.prim(UNIT.cyl,0,0,0,.057,2.18,.057,steel,0,0,Math.PI/2);
  for(const s of sides) {
    a.prim(UNIT.cyl,s*.42,0,0,.063,.266,.063,bark,0,0,Math.PI/2);
    for(const [x,w,r,c] of [[.68,.075,.16,gold],[.78,.12,.589,iron],[.855,.034,.576,brass],
      [.923,.105,.488,iron],[.98,.022,.394,teal],[1.016,.045,.204,gold]]) {
      a.prim(UNIT.cyl16,s*x,0,0,r,w,r,c,0,0,Math.PI/2);
    }
  }
  return a.build();
}

// In stage coordinates, shared by the hanging squirrel and the chin-up bar.
export const rail={x:-2.89,y:2.135,z:-3.46};

function rack(a:GeoAcc) {
  for(const s of sides) {
    const x=rail.x+s*.932;
    a.box(x,.088,rail.z,.25,.173,1.304,bark);
    a.box(x,1.19,rail.z,.183,2.38,.191,cedar);
    a.box(x,1.17,rail.z+.098,.048,2.29,.013,oak);
    for(const y of [.21,1.94,2.25])a.box(x,y,rail.z,.209,.09,.216,brass);
    a.prim(UNIT.ico,x,2.41,rail.z,.21,.28,.21,gold);
    a.prim(UNIT.cyl,x,rail.y,rail.z,.154,.299,.154,iron,0,0,Math.PI/2);
    a.prim(UNIT.cyl,rail.x+s*.345,rail.y,rail.z,.059,.265,.059,brass,0,0,Math.PI/2);
  }
  a.prim(UNIT.cyl,rail.x,rail.y,rail.z,.048,2.29,.048,steel,0,0,Math.PI/2);

  // Low two-tier stand across the right-hand corner.
  for(const s of sides){
    a.box(3.05+s*.84,.353,-1.164,.1,.672,.1,iron,-.418);
    a.box(3.05+s*.84,.053,-1.164,.138,.106,.867,bark);
  }
  for(let j=0;j<2;j++){
    const y=.266+.314*j,z=-1.012-.311*j;
    a.box(3.05,y,z,1.91,.063,.23,cedar);
    a.box(3.05,y,z+.11,1.935,.073,.034,brass);
    for(let i=0;i<4;i++) {
      const scale=1.032-j*.185;
      weight(a,2.36+.46*i,y+.031+.09*scale,z,scale,[rose,teal,iron,plum][(i+j)%4]);
    }
  }
}

function mats(a:GeoAcc) {
  for(const side of sides) {
    const x=side*.86,z=-1.9,dye=side>0?teal:rose;
    a.box(x,.008,z,1.506,.016,2.136,bark);
    a.box(x,.022,z,1.495,.014,2.122,dye);
    a.box(x,.029,z,1.38,.004,1.967,shade(dye,.83));
    for(const s of sides){
      a.box(x+.699*s,.032,z,.015,.002,2.02,gold);
      a.box(x,.032,z+s,1.403,.002,.018,gold);
      for(const t of sides)a.box(x+t*.616,.032,z+s*.917,.083,.002,.083,gold,0,.785);
      for(let j=-2;j<=2;j++) {
        a.box(x+j*.141,.032,z+s*.894,.045,.002,.045,gold,0,.785);
      }
    }
  }
}

function backdrop(a:GeoAcc) {
  // A pleated field of peacock silk pulled between two posts. The relief is
  // visible through the gap between the paired mats during a class.
  for(let i=-7;i<=7;i++) {
    const angle=i%2?.21:-.21;
    a.box(i*.23,1.591,-5.597,.238,2.36,.052,i%2?0x145653:0x226965,0,angle);
  }
  for(const s of sides) {
    a.box(s*1.578,1.591,-5.53,.046,2.36,.037,gold);
    a.box(s*.516,1.463,-5.49,.04,1.46,.045,brass,0,0,-s*.785);
    a.box(s*.516,2.495,-5.49,.04,1.46,.045,brass,0,0,s*.785);
    for(let j=0;j<3;j++){
      const x=s*(.725-.05*j), y=1.945-.11*j;
      fin(a,[x,y+.055,-5.419],[x,y-.091,-5.419],[x+s*(.664-j*.097),y+.189,-5.422],.029,gold);
    }
  }
  a.prim(UNIT.cyl16,0,1.951,-5.467,1.245,.078,1.245,gold,Math.PI/2);
  a.prim(UNIT.cyl16,0,1.951,-5.411,1.154,.061,1.154,plum,Math.PI/2);
  a.box(0,1.951,-5.364,.91,.061,.049,cream);
  for(const s of sides) {
    a.box(.414*s,1.951,-5.342,.063,.243,.051,gold);
    a.box(.321*s,1.951,-5.342,.101,.379,.051,gold);
    for(let i=0;i<6;i++) {
      const t=(i+.3)*.197;
      a.prim(UNIT.ico,.474*s*Math.sin(t),1.934-.474*Math.cos(t),-5.35,.131,.048,.043,gold,0,0,s*(t+.342));
    }
    a.box(.093*s,2.127,-5.36,.065,.187,.064,gold,0,0,.396*s);
  }
  a.prim(UNIT.ico,0,2.178,-5.356,.112,.23,.071,cream);
  a.box(0,2.066,-5.314,.266,.051,.046,gold);
}

function frame(a:GeoAcc) {
  for(const s of sides) {
    for(const [at,z,h] of [[4.22,-5.69,3.45],[1.895,-5.69,3.748],[4.22,-.978,1.26]]) {
      const x=at*s;
      a.box(x,h/2,z,.219,h,.219,cedar);
      a.box(x,h/2,z+.106,.094,h,.013,oak);
      for(const y of [.165,.805,h-.136])a.box(x,y,z,.248,.068,.245,brass);
      a.box(x,h,z,.288,.096,.294,bark);
      if(z>-1)continue;
      a.prim(UNIT.cone4,x,h+.141,z,.393,.21,.393,gold,0,.785);
      a.prim(UNIT.ico,x,h+.272,z,.093,.123,.093,brass);
    }
    for(const y of [.297,.722]){
      a.box(4.22*s,y,-3.33,.124,.139,4.725,bark);
      a.box(3.068*s,y,-5.69,2.27,.139,.12,bark);
      a.box(s*.935,y,-5.786,1.87,.139,.12,bark);
    }
    a.box(3.024*s,3.217,-5.69,2.391,.164,.166,bark);
    a.box(3.595*s,2.754,-5.69,1.443,.145,.156,cedar,0,0,-s*.672);
    for(let i=0;i<5;i++){
      const x=(2.21+.419*i)*s, y=3.18;
      fin(a,[x-.191,y,-5.542],[x+.191,y,-5.542],[x,y-.431-.19*(i%2),-5.542],.046,i%2?gold:rose);
    }
    a.box(4.22*s,1.121,-.978,.31,.149,.31,bark);
    a.prim(UNIT.cyl,4.22*s,1.397,-.978,.19,.24,.19,cream);
    a.prim(UNIT.cone,4.22*s,1.603,-.978,.323,.185,.323,brass);
  }
  a.box(0,3.434,-5.663,4.13,.169,.171,bark);
  a.box(0,3.512,-5.612,4.23,.078,.21,brass);
}

function refreshments(a:GeoAcc) {
  a.box(-3.039,.495,-1.141,1.66,.075,.581,oak);
  for(const s of sides) {
    a.box(-3.039+s*.61,.224,-1.141,.164,.458,.433,cedar);
    a.box(-3.039+s*.61,.075,-1.141,.224,.106,.526,bark);
  }
  for(let j=0;j<4;j++){
    const y=.573+.079*j;
    a.box(-2.576,y,-1.156,.441,.076,.387,[teal,cream,rose,cream][j],0,.04*j);
  }
  const x=-3.488, z=-1.157;
  const at=(y:number,r:number)=>ring('y',[x,y,z],r,r,10);
  loft(a,[at(.524,.218),at(.863,.259),at(1.193,.213)],(p,n)=>n.x>.2?oak:cedar,{capEnd:true});
  for(const [y,r] of [[.569,.454],[.896,.535],[1.142,.467]]){
    a.prim(UNIT.cyl,x,y,z,r,.051,r,iron);
  }
  a.prim(UNIT.cyl,x,.781,z+.284,.06,.148,.06,brass,Math.PI/2);
  a.box(x,.846,z+.291,.108,.024,.026,gold);
  for(const t of [-1,1]) {
    a.prim(UNIT.cyl,-3.049,.615,-1.12+t*.121,.135,.167,.135,teal);
    a.prim(UNIT.cyl,-3.049,.699,-1.12+t*.121,.137,.022,.137,gold);
  }
}

/** Static scenery in one draw, local +Z faces the camp path. */
export function gymDeck() {
  const a=new GeoAcc();
  a.box(0,-.258,-3,8.97,.406,5.995,bark);
  for(let j=0;j<24;j++){
    a.box(0,-.035,-.125-j*.25,8.958,.07,.241,[oak,0xb1693c,0xc07b49,0xad683e][j%4]);
  }
  for(const s of sides){
    a.box(s*4.423,-.05,-3,.154,.106,6,brass);
    a.box(s*4.344,-.038,-3,.063,.076,6,bark);
    for(let j=0;j<8;j++)a.prim(UNIT.cyl6,s*4.417,.004,-.328-j*.757,.061,.009,.061,bark);
  }
  a.box(0,-.048,-.061,8.844,.097,.124,cedar);
  mats(a);
  frame(a);
  backdrop(a);
  rack(a);
  refreshments(a);
  return a.build();
}
