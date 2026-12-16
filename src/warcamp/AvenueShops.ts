import * as THREE from 'three/webgpu';
import { hash2 } from '../core/math';
import { loft, quad, ring, shade, tri } from '../render/creatures/Sculpt';
import { type Frame } from '../world/CampDetails';
import { MAT_WOOD } from '../world/Colliders';
import { FINISH } from '../world/Finishes';
import { type GeoAcc, UNIT } from '../world/Geo';
import { BUILDING_OFFSET, site } from './Places';
import type { Inscribe, Workshop } from './Settlement';
import { mannequin, manifest, porch, tradeMark } from './AvenueGuilds';
import { shopPoint as point } from '../world/Shopfittings';
import { districtHouse } from '../world/DistrictHouses';
import { cascade } from '../world/Orchard';

const sides=[-1,1];
const [timber,oak,plank]=FINISH.timber;
const iron=FINISH.iron[1], brass=FINISH.brass[2];
const cloth=FINISH.canvas[1], madder=FINISH.lacquer[1], teal=0x295e59;
const light=new THREE.Color(2.94,1.42,.32);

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

/** Canvas over four bent ribs. A slight dip in each bay gives the cloth
 * weight, with a darker lining visible through the open wagon ends. */
function wagon(f:Frame,a:GeoAcc) {
  function hoop(x:number,r:number) {
    const at=(y:number,z:number)=>point(f,x,1.806+r*y,r*z);
    return [at(-.652,-1),...Array.from({length:11},(_,i)=>{
      const k=i*Math.PI/10;
      return at(Math.sin(k),-Math.cos(k));
    }),at(-.652,1)];
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.871;
    loft(a,[hoop(x-.044,.935),hoop(x+.044,.935)],i%3?oak:plank,{open:true});
    if(i===3)break;
    const skin=[hoop(x,.92),hoop(x+.435,.872),hoop(x+.871,.92)];
    loft(a,skin,cloth,{open:true});
    for(let k=1;k<skin.length;k++) {
      const p=skin[k-1],q=skin[k];
      for(let j=1;j<p.length;j++)quad(a,p[j-1],q[j-1],q[j],p[j],FINISH.canvas[0]);
    }
  }
  for(const t of sides) {
    f.box(0,1.197,t*.921,2.714,.077,.081,plank,false);
    for(const x of [-1.244,0,1.244])f.box(x,.99,t*.867,.091,.386,.095,iron,false);
  }
  f.box(0,1.9,.952,.969,.061,.066,brass,false);
  f.banner(0,1.892,.966,.837,madder);
}

/** A travelling hearth with a voussoir arch, chimney and glowing coals.
 * Everything rests on the old bed, leaving the shop approach open. */
function forge(f:Frame,a:GeoAcc,yaw:number) {
  const [soot,stone,cap]=FINISH.slate;
  f.box(-.262,.768,-.183,1.922,1.802,1.053,soot,false);
  f.box(-.262,2.467,-.183,2.069,.145,1.164,cap,false);
  f.box(-.262,2.61,-.183,1.317,.339,.893,stone,false);
  f.box(-.262,2.913,-.183,.627,1.31,.632,soot,false);
  for(const h of [2.878,3.87,4.172])f.box(-.262,h,-.183,.769,.133,.766,h>3.9?cap:iron,false);
  for(const t of sides)for(let j=0;j<3;j++){
    f.box(-.262+t*.784,1.084+j*.211,.391,.307,.2,.321,j%2?stone:cap,false);
  }
  const centre=1.711;
  for(let i=0;i<11;i++){
    const k=(i+.5)*Math.PI/11;
    a.prim(UNIT.box,...point(f,-.262+.773*Math.cos(k),centre+.773*Math.sin(k),.383),
      .321,.213,.375,i===5?plank:i%2?stone:cap,0,yaw,k);
  }
  const p=(u:number,h:number,d:number)=>point(f,u-.262,h,.351+d);
  for(let i=0;i<12;i++){
    const arch=(j:number)=>p(.654*Math.cos(j*Math.PI/12),centre+.654*Math.sin(j*Math.PI/12),0);
    tri(a,p(0,centre,0),arch(i),arch(i+1),0xf25714);
  }
  f.box(-.262,1.138,.346,1.291,.584,.014,0xff660b,false);
  f.box(-.262,1.156,.564,1.661,.134,.531,iron,false);
  for(let i=-2;i<=2;i++){
    const h=1.998-.15*Math.abs(i);
    a.prim(UNIT.cone,...p(i*.185,h-.332,.097),.367,.732,.133,light,0,yaw,.36*Math.cos(i*2));
    a.prim(UNIT.ico,...p(i*.209,1.395,.264),.32,.317,.279,i%2?iron:soot,0,i);
  }
  f.box(.968,.844,.009,.523,.651,1.309,timber,false);
  f.box(.968,1.486,.009,.653,.091,1.421,plank,false);
  f.box(.937,1.576,.19,.32,.242,.35,iron,false);
  f.box(.936,1.819,.19,.754,.169,.464,soot,false);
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
    wagon(f,a);
  } else {
    forge(f,a,yaw);
  }
}

/** Scalloped awnings with short sewn panels. The underside catches warm
 * light from the shop windows and the projecting crosspieces carry lamps. */
function awning(f:Frame,a:GeoAcc,n:number,h:number,z:number,colour:number) {
  const stride=.447;
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)*.5)*stride, c=i%2?cloth:colour;
    const p=(u:number,v:number,d:number)=>point(f,x+u*stride,h+v,z+d);
    const profile=[[.814,-1.269],[.418,-.473],[.224,.041],[.167,.437],[.182,.629],[-.042,.664]];
    for(let j=1;j<profile.length;j++) {
      const [v,d]=profile[j-1],[y,b]=profile[j];
      quad(a,p(-.499,v,d),p(-.499,y,b),p(.499,y,b),p(.499,v,d),c);
      quad(a,p(-.499,v-.022,d),p(.499,v-.022,d),p(.499,y-.022,b),p(-.499,y-.022,b),shade(c,.76));
    }
    for(let j=-2;j<2;j++){
      const l=j*.25,r=l+.25;
      const hem=(u:number,h=0)=>p(u,-.159+.42*u*u+h,.685+.023*Math.cos(u*4));
      quad(a,p(l,-.039,.663),hem(l),hem(r),p(r,-.039,.663),c);
      quad(a,hem(l),hem(l,-.021),hem(r,-.021),hem(r),brass);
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

/** A separate gable projects above the striped canvas. The sign and its
 * carved trade mark sit forward of the oak truss, above the open counter. */
function guildPorch(f:Frame,a:GeoAcc,yaw:number,tailor:boolean) {
  const red=tailor?0xa7313c:0x8e2935;
  const peak=tailor?4.777:4.568, dx=2.572, slope=(peak-3.449)/dx;
  const angle=Math.atan(slope), reach=Math.hypot(dx,peak-3.449);
  const eave=(x:number)=>peak-slope*x;
  const along=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,roll=0)=>
    a.box(...point(f,x,y,z),w,h,d,c,0,yaw,roll);
  for(const side of sides){
    const run=side*dx/2;
    along(run,eave(dx/2),-.718,reach+.12,.196,1.763,timber,-side*angle);
    along(run,eave(dx/2),.144,reach+.19,.235,.201,oak,-side*angle);
    along(run,eave(dx/2)+.068,.258,reach+.17,.046,.063,brass,-side*angle);
    // Shingles follow the slope in shallow overlapping courses.
    for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      const u=dx*(j+.5)/4;
      along(u*side,eave(u)+.163,.012-k*.468,reach*.282,.083,.455,
        shade(red,[.855,1.132,1,.941][(j*3+k+2)%4]),-side*angle+.068*side);
    }
    const x=side*1.862;
    f.box(x,2.385,.017,.179,eave(1.862)-2.388,.193,timber,false);
    f.box(x,2.518,.052,.248,.128,.213,plank,false);
    f.box(x,3.288,.012,.229,.503,.27,oak,false);
    f.box(x,3.691,.031,.289,.117,.286,brass,false);
    f.beam(x,3.354,side*1.219,eave(1.219),.011,.147,oak);
    f.beam(x,3.153,side*2.418,3.576,.017,.128,plank);
    const hook=side*2.125;
    f.box(hook,3.498,.147,.086,.105,.634,timber,false);
    f.box(hook,3.026,.433,.052,.552,.049,iron,false);
    a.prim(UNIT.cone4,...point(f,hook,3.059,.433),.471,.189,.471,iron,0,yaw+Math.PI/4);
    f.box(hook,2.666,.432,.228,.303,.23,light,false);
    for(const k of sides)f.box(hook+k*.119,2.658,.551,.028,.328,.029,timber,false);
    for(const y of [2.619,2.927])f.box(hook,y,.432,.317,.059,.312,brass,false);
  }
  along(0,peak+.184,-.658,.247,.167,1.894,red);
  a.prim(UNIT.ico,...point(f,0,peak+.122,.291),.221,.31,.18,brass);
  f.box(0,3.378,-.087,3.924,.138,.182,oak,false);
  f.box(0,3.481,-.065,.184,peak-3.456,.167,timber,false);
  for(const side of sides) {
    const q=(x:number,y:number)=>point(f,side*x,y,-.061);
    tri(a,q(0,3.482),q(side>0?dx:0,side>0?3.482:peak),q(side>0?0:dx,side>0?peak:3.482),0x74402b);
    f.beam(side*.12,3.434,side*1.211,eave(1.211)-.128,.021,.115,plank);
  }
}

function stall(w:Workshop,x:number,z:number,yaw:number,tailor:boolean) {
  const f=w.frame(x,z,yaw),a=w.acc(x,z);
  awning(f,a,9,2.188,0,madder);
  porch(f,a,yaw);
  f.box(0,0,0,3.162,.843,1.16,timber,true,MAT_WOOD);
  for(let i=-8;i<=8;i++) {
    const k=hash2(x,i,51);
    f.box(i*.182,.035,.592,.168,.757,.067,shade(oak,.964+k*.18),false);
  }
  f.box(0,.827,0,3.297,.087,1.396,plank,false);
  f.box(0,.046,.651,3.213,.116,.086,oak,false);
  f.box(0,.019,.683,3.239,.058,.105,timber,false);
  f.box(0,.154,.665,3.198,.024,.075,plank,false);
  f.box(0,.769,.656,3.216,.067,.087,plank,false);
  f.box(0,.857,.691,3.318,.029,.041,brass,false);
  for(const side of sides) {
    const x=side*.638;
    f.box(x,.087,.679,.093,.747,.086,plank,false);
    for(const y of [.129,.761])a.prim(UNIT.ico,...point(f,x,y,.728),.064,.074,.046,brass,0,yaw);
    if(!tailor)f.beam(side*.654,.146,side*1.442,.748,.691,.105,oak);
  }
  for(const t of sides){
    const k=t*1.512;
    f.box(k,0,.657,.112,.842,.102,plank,false);
    for(const h of [.11,.728]) {
      f.box(k,h-.043,.661,.155,.086,.116,brass,false);
      a.prim(UNIT.ico,...point(f,k,h,.723),.052,.052,.032,timber);
    }
  }
  mannequin(f,a,yaw,tailor?.712:-1.006,tailor);
  if(tailor) {
    for(let i=-3;i<=3;i++) {
      if(i===1 || i===2)continue;
      const c=[0x4c3857,0xb9272e,0x733a64,0x316074,0xca924e,teal,madder][i+3],u=i*.408;
      const h=.317+hash2(i,22,14)*.38;
      f.box(u,h,.711,.382,1-h,.066,c,false);
      f.box(u,h+.083,.749,.383,.025,.017,brass,false);
      f.box(u,.934,.311,.382,.082,.764,c,false);
      a.prim(UNIT.cyl,...point(f,u,1.11,-.073),.31,.406,.31,c,0,yaw,Math.PI/2);
    }
    for(const t of sides)f.banner(t*.712,2.983,-1.121,.927,t===1?madder:teal);
  } else {
    manifest(f,a,yaw);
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
  // Recessed plaster infill between the braces above each guild hall.
  for(const t of sides){
    f.beam(.13*t,h+.14,1.166*t,h+rise*.661,-.139,.141,oak);
    f.beam(2.88*t,h+.111,1.22*t,h+rise*.562,-.133,.11,oak);
    f.box(t*1.87,h+.082,-.037,1.47,.165,.446,oak,false);
    for(let j=-1;j<=1;j++)f.box(t*1.87+j*.316,h+.24,-.124,.044,.812,.051,timber,false);
    if(t===gateSide)cascade(a,...point(f,t*3.57,h+.11,-.174),1.84,p.yaw,1.687,id==='barracks'?'apple':'cherry');
  }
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

// Each service has a single sign and entrance. Local +X points toward
// the gate on the east row and away from it on the west row.
export function displayBay(id:'tailor'|'market') {
  const p=site(id), side=id==='tailor'?-1:1;
  return {x:p.x+side*BUILDING_OFFSET.stalls,z:p.z+2.392,yaw:p.yaw};
}

function guild(w:Workshop,id:'tailor'|'market',inscribe:Inscribe) {
  const p=site(id), {yaw}=p, tailor=id==='tailor', side=tailor?-1:1;
  const f=w.frame(p.x,p.z,yaw), a=w.acc(p.x,p.z);
  const bay=displayBay(id);
  stall(w,bay.x,bay.z,yaw,tailor);

  // One continuous loft bridges the two bays. Set the rear wall beyond
  // the stock shelves and let the entrance canopy meet the upper sill.
  const [u,v]=f.w(.49*side,-3.62);
  const top=districtHouse(a,u,f.y0+.76,v,yaw,9.48,3.72,tailor?6:3,'warcamp');
  w.col.addBox(...f.w(.49*side,-5.25),4.74,2.1,yaw,f.y0+3.94,f.y0+.76+top,MAT_WOOD);
  f.box(.49*side,3.69,-5.25,9.59,.28,4.28,timber,false);
  f.box(.49*side,3.64,-3.11,9.64,.12,.17,plank,false);
  f.box(.49*side,0,-7.21,9.47,3.74,.24,oak,true,MAT_WOOD);
  for(const t of sides){
    const edge=.49*side+t*4.66;
    f.box(edge,0,-5.25,.2,3.71,4.08,oak,true,MAT_WOOD);
    f.box(edge,0,-5.25,.39,.45,4.33,0x94817b,false);
    for(const z of [-3.24,-5.24,-7.21]){
      f.box(edge,0,z,.32,3.81,.32,timber,false);
      f.box(edge,.05,z,.46,.54,.46,0xb59a82,false);
      f.box(edge,.59,z,.38,.09,.38,brass,false);
    }
    // Leaded lights face the side paths and close the formerly open ends.
    for(const d of [-4.22,-6.22]){
      f.box(edge,1.26,d,.24,1.51,1.33,timber,false);
      f.box(edge,1.39,d,.26,1.26,1.1,light,false);
      f.box(edge,1.36,d,.29,1.31,.085,timber,false);
      f.box(edge,2.04,d,.29,.085,1.16,timber,false);
      f.box(edge,1.16,d,.45,.14,1.51,plank,false);
    }
    f.box(t*2.199,3.63,-3.16,.28,.24,1.37,oak,false);
    f.beam(t*2.199,2.61,t*1.51,3.43,-2.596,.145,oak);
    f.box(t*2.199,0,-2.596,.38,.38,.38,0x94817b,false);
    f.box(t*2.199,.38,-2.596,.27,.1,.27,brass,false);
    cascade(a,...point(f,edge,4.13,-3.024),1.35,yaw,1.24,tailor?'apple':'lilac');
  }
  guildPorch(w.frame(...f.w(0,-2.52),yaw),a,yaw,tailor);
  inscribe(f,p.name,0,3.479,-2.23,3.48);
  tradeMark(f,a,3.479,-2.23,tailor);
  // A glazed stockroom door at the end of the open aisle.
  f.box(0,0,-7.04,1.94,2.96,.16,timber,false);
  for(const t of sides){
    f.box(t*.412,.07,-6.94,.794,2.59,.09,tailor?madder:teal,false);
    f.box(t*.412,1.43,-6.88,.6,1.04,.055,light,false);
    f.box(t*.412,1.43,-6.84,.056,1.05,.06,timber,false);
    f.box(t*.412,1.92,-6.84,.61,.06,.06,timber,false);
    f.box(t*.135,1.05,-6.85,.093,.228,.112,brass,false);
  }
  f.box(0,2.76,-6.94,2.12,.12,.24,plank,false);
  // Lay staggered courses with half stones at alternate ends.
  for(let row=0;row<16;row++){
    const half=row%2;
    for(let i=0;i<10+half;i++){
      const left=Math.max(0,i-half*.5), right=Math.min(10,i+1-half*.5);
      const [x,z]=f.w(side*.5+(left+right-10)*.474,1.31-row*.54);
      const c=shade(0xa58b7d,.91+.17*hash2(i,row,73));
      a.box(x,f.y0-.058,z,(right-left)*.948-.018,.147,.526,c,0,yaw);
    }
  }
}

export function shops(w:Workshop,inscribe:Inscribe) {
  cart(w,10.28,14.21,.396);
  cart(w,-11.706,11.576,-.212);
  guild(w,'tailor',inscribe);
  guild(w,'market',inscribe);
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
  for(let i=-1;i<=1;i++)f.box(0,.838,i*.206,3.237,.108,.196,i===0?oak:plank,false);
  f.box(.347,.946,0,.586,.028,.645,madder,false);
  f.banner(.347,.963,.33,.591,madder);
  for(const x of [-.781,-.336,.663,1.246]){
    f.cyl(x,.948,.056,.098,.225,iron,false);
    f.cyl(x,1.144,.056,.102,.029,brass,false);
    f.box(x+.111,.988,.056,.046,.149,.052,brass,false);
  }
  f.box(-1.21,.948,0,.318,.065,.321,timber,false);
  f.box(-1.21,1.013,0,.232,.321,.236,light,false);
  for(const t of sides)for(const j of sides)f.box(-1.21+t*.119,1.013,j*.119,.035,.329,.037,iron,false);
  f.box(-1.21,1.332,0,.325,.063,.325,iron,false);
  f.cyl(-1.21,1.395,0,.061,.077,brass,false);
  const stock=w.frame(8.053,21.23,-.265);
  barrel(stock,w.acc(8,21),-.624,0,0,1.173);
  box(stock,.393,0,0,1.14);
  box(stock,.483,.904,0,.741);
  stock.banner(.307,.989,.626,.639,madder);
  w.col.addBox(8.053,21.23,.977,.532,-.265,stock.y0,stock.y0+1.036,MAT_WOOD);
}
