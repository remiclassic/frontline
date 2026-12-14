import * as THREE from 'three/webgpu';
import { hash2 } from '../core/math';
import { loft, quad, ring, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { type Frame } from '../world/CampDetails';
import { MAT_WOOD } from '../world/Colliders';
import { type GeoAcc, UNIT } from '../world/Geo';
import { BUILDING_OFFSET, site } from './Places';
import type { Workshop } from './Settlement';

const sides=[-1,1];
const timber=0x492b22, plank=0xbe7540, oak=0x864625, iron=0x464448, brass=0xedae46;
const cloth=0xf5d795, madder=0xac2b2b, teal=0x295e59;
const light=new THREE.Color(2.94,1.42,.32);
function point(f:Frame,x:number,y:number,z:number):V3 {
  const [u,v]=f.w(x,z);
  return [u,y+f.y0,v];
}

/** Coopers' barrels bulge towards the centre. Alternate staves and hoops. */
function barrel(f:Frame,a:GeoAcc,x:number,y:number,z:number,s:number) {
  const [u,v]=f.w(x,z),h=f.y0+y;
  const section=(r:number,k:number)=>ring('y',[u,h+s*k,v],r*s,r*s,10);
  loft(a,[section(.312,0),section(.365,.423),section(.343,.729),section(.302,.858)],
    c=>(Math.round(Math.atan2(c.z-v,c.x-u)*5/Math.PI)&1)?0xb56432:oak,{capEnd:true});
  for(const [r,k] of [[.343,.094],[.379,.416],[.338,.783]]) {
    loft(a,[section(r,k),section(r,k+.049)],k>.5?0x544939:iron);
  }
  a.prim(UNIT.cyl,u,h+.853*s,v,.594*s,.023*s,.594*s,plank);
  a.prim(UNIT.cyl,u+.127*s,h+.877*s,v,.108*s,.043*s,.108*s,timber);
}

function box(f:Frame,x:number,y:number,z:number,size:number) {
  const b=(u:number,h:number,v:number,w:number,d:number,l:number,c:number)=>
    f.box(x+u*size,y+h*size,z+v*size,w*size,d*size,l*size,c,false);
  b(0,0,0,.913,.774,.879,oak);
  for(const t of sides) {
    for(let i=-2;i<=2;i++) b(i*.166,.048,t*.446,.152,.695,.043,i%2?0xa46133:0x96592e);
    for(const s of sides)b(s*.432,0,t*.442,.109,.784,.111,plank);
    for(const h of [.012,.677]) {
      b(0,h,t*.476,.959,.086,.058,plank);
      b(.474*t,h,0,.053,.086,.9,plank);
    }
    f.beam(x-.388*t*size,y+.112*size,x+.388*t*size,y+.682*size,z+t*.478*size,.085*size,plank);
  }
}

function cart(w:Workshop,x:number,z:number,yaw:number) {
  const f=w.frame(x,z,yaw),a=w.acc(x,z);
  for(const s of sides) {
    f.box(.047,.651,s*.77,2.844,.218,.116,oak,false);
    for(let i=0;i<3;i++) f.box(.033,.796+i*.146,s*.773,2.714,.124,.084,i%2?0x9f5429:plank,false);
    const k=s*.97;
    f.box(k,.554,0,.151,.146,2.086,timber,false);
    f.box(s*1.339,.781,0,.087,.437,1.477,oak,false);
    for(const t of sides) {
      f.box(s*1.24,.612,t*.79,.132,.711,.139,timber,false);
      const v=.989*t;
      const rim=(i:number,r:number,d:number)=>point(f,k+r*Math.sin(i),.581+r*Math.cos(i),v+d);
      for(let i=0;i<14;i++) {
        const l=i*Math.PI/7,r=(i+1)*Math.PI/7;
        for(const u of sides) {
          const start=u>0?r:l,end=u>0?l:r;
          quad(a,rim(start,.437,u*.071),rim(start,.57,u*.071),rim(end,.57,u*.071),rim(end,.437,u*.071),oak);
        }
        quad(a,rim(l,.57,-.071),rim(l,.57,.071),rim(r,.57,.071),rim(r,.57,-.071),iron);
        quad(a,rim(l,.437,.071),rim(l,.437,-.071),rim(r,.437,-.071),rim(r,.437,.071),timber);
      }
      for(let i=0;i<5;i++){
        const j=i*Math.PI/5,dx=.466*Math.sin(j),dy=.466*Math.cos(j);
        f.beam(k-dx,.581-dy,k+dx,.581+dy,v,.067,plank);
      }
      a.prim(UNIT.cyl,...point(f,k,.581,v),.285,.278,.285,timber,Math.PI/2,yaw);
      a.prim(UNIT.cyl,...point(f,k,.581,v+t*.138),.161,.057,.161,brass,Math.PI/2,yaw);
    }
  }
  f.box(0,.565,0,2.68,.197,1.444,timber,false);
  w.col.addBox(x,z,1.415,1.01,yaw,f.y0,f.y0+1.28,MAT_WOOD);
  if(x>0) {
    for(let j=0;j<3;j++)barrel(f,a,(j-1)*.827,.767,.192,.987);
    box(f,.488,.763,-.406,.639);
  } else {
    for(const t of sides)box(f,.483*t,.766,0,.946);
    box(f,.453,1.486,0,.721);
    f.box(-.551,1.441,0,.554,.09,1.662,madder,false);
    for(const t of sides) {
      f.box(-.551,1.039,t*.809,.559,.425,.059,madder,false);
      f.box(-.551,1.078,t*.849,.56,.052,.023,brass,false);
    }
  }
}

/** Scalloped awnings with short sewn panels. The underside catches warm
 * light from the shop windows and the projecting crosspieces carry lamps. */
function awning(f:Frame,a:GeoAcc,n:number,h:number,z:number,colour:number) {
  const stride=.447;
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)*.5)*stride, c=i%2?cloth:colour;
    const p=(u:number,v:number,d:number)=>point(f,x+u*stride,h+v,z+d);
    const profile=[[.814,-1.269],[.418,-.473],[.203,.182],[.188,.629],[-.042,.664]];
    for(let j=1;j<profile.length;j++) {
      const [v,d]=profile[j-1],[y,b]=profile[j];
      quad(a,p(-.499,v,d),p(-.499,y,b),p(.499,y,b),p(.499,v,d),c);
      quad(a,p(-.499,v-.022,d),p(.499,v-.022,d),p(.499,y-.022,b),p(-.499,y-.022,b),shade(c,.76));
    }
    for(const t of sides) {
      const l=t>0?0:-.5,r=t>0?.5:0;
      quad(a,p(l,-.039,.663),p(l,-.144+.173*Math.abs(l),.677),p(r,-.144+.173*Math.abs(r),.677),p(r,-.039,.663),c);
    }
  }
  const width=n*stride;
  for(const s of sides) {
    const x=s*(width*.5-.149);
    f.box(x,0,z+.488,.12,h+.284,.131,timber,true,MAT_WOOD);
    f.box(x,h+.233,z+.488,.164,.135,.174,brass,false);
    f.box(x,0,z-1.16,.123,h+.911,.144,timber,true,MAT_WOOD);
    f.beam(x,h-.48,x-s*.658,h+.112,z+.456,.079,plank);
  }
  f.box(0,h+.066,z+.521,width+.17,.09,.122,timber,false);
  f.box(0,h+.816,z-1.214,width+.247,.115,.142,plank,false);
  f.hang?.(-width*.5+.42,h+.071,z+.314,.533);
}

function stall(w:Workshop,x:number,z:number,yaw:number,tailor:boolean) {
  const f=w.frame(x,z,yaw),a=w.acc(x,z);
  awning(f,a,9,2.188,0,tailor?madder:teal);
  f.box(0,0,0,3.162,.843,1.16,timber,true,MAT_WOOD);
  for(let i=-8;i<=8;i++) {
    const k=hash2(x,i,51);
    f.box(i*.182,.035,.592,.168,.757,.067,shade(oak,.964+k*.18),false);
  }
  f.box(0,.827,0,3.297,.087,1.396,plank,false);
  if(tailor) {
    for(let i=-3;i<=3;i++) {
      const c=[0x4c3857,0xb9272e,0x733a64,0x316074,0xca924e,teal,madder][i+3],u=i*.408;
      const h=.317+hash2(i,22,14)*.38;
      f.box(u,h,.711,.382,1-h,.066,c,false);
      f.box(u,h+.083,.749,.383,.025,.017,brass,false);
      f.box(u,.934,.311,.382,.082,.764,c,false);
      a.prim(UNIT.cyl,...point(f,u,1.11,-.073),.31,.406,.31,c,0,yaw,Math.PI/2);
    }
    for(const t of sides)f.banner(t*.712,2.983,-1.121,.927,t===1?madder:teal);
  } else {
    for(let i=-1;i<=1;i++) {
      const u=i*1.01,c=[0x97b135,0xd83221,0xe88d25][i+1];
      f.box(u,.923,.062,.937,.193,.972,oak,false);
      f.box(u,1.041,.551,.958,.073,.059,plank,false);
      for(const t of sides) f.box(u+t*.452,.905,.079,.065,.207,.964,plank,false);
      for(let layer=0;layer<2;layer++) {
        const n=4-layer;
        for(let q=0;q<n*n;q++) {
          const j=(q%n-(n-1)*.5)*.186,r=(Math.floor(q/n)-(n-1)*.5)*.182;
          const p=point(f,u+j,1.132+layer*.153,.089+r);
          a.prim(UNIT.ico,...p,.222,.223,.217,shade(c,.88+.22*hash2(q,i,73)),0,q*.86);
          if(layer)a.prim(UNIT.ico,p[0]+.033,p[1]+.109,p[2],.122,.038,.07,0x508531,.28,q,.56);
        }
      }
    }
    f.box(0,1.77,-1.09,3.412,.112,.541,oak,false);
    for(let i=0;i<9;i++){
      const x=i*.319-1.123;
      const colour=i%3===1?0x528a74:i%3===2?0xaf5d2d:0x825336;
      const h=1.99+.101*Math.cos(i);
      f.cyl(x,1.88,-1.069,.099,h-1.771,colour,false);
      f.cyl(x,h+.094,-1.069,.052,.097,colour,false);
      f.cyl(x,h+.188,-1.069,.052,.037,cloth,false);
    }
  }
}

function storefront(w:Workshop,id:string,h:number,rise:number) {
  const p=site(id),f=w.frame(p.x,p.z,p.yaw),a=w.acc(p.x,p.z);
  // The rear corners frame the two side gates. Cap the open eaves and
  // light the street side without putting posts in the walking lane.
  const rear=-BUILDING_OFFSET.lodge-4;
  const gateSide=id==='barracks'||id==='hall'?1:-1;
  f.box(0,h-.28,rear-.4,10.12,.32,1.08,timber,false);
  f.box(0,.14,rear,9.72,.26,.36,0x9d8c74,false);
  f.box(0,1.43,rear-.13,9.7,.155,.14,timber,false);
  f.hang?.(gateSide*3.95,h-.28,rear-.69,h-2.94);
  for(const side of sides) {
    const u=side*1.873;
    const b=(x:number,y:number,z:number,dx:number,dy:number,dz:number,c:number|THREE.Color)=>f.box(x,y,z,dx,dy,dz,c,false);
    const face=(x:number,y:number)=>point(f,x,h+y,-.328);
    const left=side===1?0:-5.224,right=side===1?5.224:0;
    tri(a,face(left,0),face(right,0),face(0,rise*.978),0xe4b681);
    b(u,h+.101,-.277,.919,rise*.417,.112,timber);
    b(u,h+.221,-.216,.719,rise*.345,.074,light);
    b(u,h+.161,-.161,.066,rise*.37,.083,timber);
    b(u,h+rise*.222,-.161,.804,.072,.09,timber);
    b(2.877*side,h-.03,-.214,.143,rise*.486,.146,oak);
    b(1.175*side,h,-.21,.123,rise*.76,.146,timber);
    f.beam(4.21*side,h+.063,2.877*side,h+rise*.449,-.193,.124,timber);
    f.beam(5.691*side,h-.012,0,h+rise+.071,-.227,.241,timber);
    f.beam(5.717*side,h+.136,0,h+rise+.219,-.227,.082,brass);
    b(2.789*side,h-.109,-.238,5.566,.23,.26,timber);
    b(3.737*side,.938,-.739,1.72,.216,.522,oak);
    b(3.737*side,1.102,-.739,1.827,.074,.619,plank);
    for(let i=-4;i<=4;i++){
      const k=hash2(i,p.z,16),x=side*3.737+i*.172;
      a.prim(UNIT.ico,...point(f,x,1.182,-.74),.358,.215,.396,k<.47?0x758434:0x51692d);
      a.prim(UNIT.ico,...point(f,x,1.261,-.597),.147,.131,.161,k<.58?0xc82a2a:0xffbb42);
    }
    for(const y of [.142,1.43,3.331])b(4.969*side,y,-BUILDING_OFFSET.lodge,.242,.155,8.133,timber);
    for(const x of [4.8,2.4])b(side*x,0,rear-.11,.26,h,.31,timber);
    f.beam(side*4.8,h-1.54,side*3.34,h-.21,rear-.16,.18,oak);
    for(let i=0;i<9;i++){
      b(4.94*side,-.112,-9.03+i*.928,.475,.514,.899,i%3?0x9d8c74:0xbd9d7a);
    }
  }
  if(id==='barracks'||id==='tavern') {
    awning(f,a,11,h-1.698,.542,id==='barracks'?madder:0xa86336);
    for(const t of sides) {
      barrel(f,a,3.414*t,0,.154,.892);
      w.col.addCyl(...f.w(3.414*t,.154),.32,f.y0,f.y0+.806,MAT_WOOD);
    }
  }
}

// Keep the awning posts south of the walk up to the two market counters.
export const stalls=[
  {x:11.56,z:22.958,yaw:-.578,tailor:false},
  {x:-10.988,z:23.398,yaw:.669,tailor:true},
];

export function shops(w:Workshop) {
  cart(w,10.28,14.21,.396);
  cart(w,-11.706,11.576,-.212);
  for(const {x,z,yaw,tailor} of stalls)stall(w,x,z,yaw,tailor);
  storefront(w,'barracks',4.562,2.44);
  storefront(w,'tavern',4.15,3.39);
  storefront(w,'hall',5.421,4.116);
  storefront(w,'armory',3.83,2.86);
  const f=w.frame(-6.379,22.12,-.252);
  for(let j=-1;j<=1;j++) {
    f.box(j*1.269,0,0,.185,.828,.154,oak,false);
    f.box(j*1.269,.769,0,.202,.08,.189,plank,false);
    f.cyl(j*1.269,.476,.115,.037,.062,iron,false);
  }
  f.box(0,.415,0,3.236,.19,.216,oak,true,MAT_WOOD);
  f.box(0,.58,.103,3.236,.028,.062,plank,false);
  const stock=w.frame(8.053,21.23,-.265);
  barrel(stock,w.acc(8,21),-.624,0,0,1.173);
  box(stock,.393,0,0,1.14);
  box(stock,.483,.904,0,.741);
  stock.banner(.307,.989,.626,.639,madder);
  w.col.addBox(8.053,21.23,.977,.532,-.265,stock.y0,stock.y0+1.036,MAT_WOOD);
}
