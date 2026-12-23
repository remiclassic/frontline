import * as THREE from 'three/webgpu';
import { UNIT, type GeoAcc } from './Geo';
import { type V3, shade, quad, tri } from '../render/creatures/Sculpt';
import { tileRoof } from './BuildingFinish';
import { type Frame } from './CampDetails';
import { CULTURE } from '../render/creatures/Culture';
import { MAT_STONE, MAT_WOOD } from './Colliders';

const lamp=new THREE.Color(2.8,1.52,.39), timber=0x694037, dark=0x3e2930, brass=0xe9ad4a;
const signs=[-1,1];

/** Region-owned stone, leads and livery survive team switches. */
export function masonry(weather:'dust'|'rain'|'snow') {
  if(weather==='dust')return {
    cloth:CULTURE.karst.primary,stone:0xba8452,cap:0xffcf8b,roof:0xb24f27,trim:0xffc667};
  if(weather==='snow')return {
    cloth:CULTURE.aurora.primary,stone:0x788495,cap:0xe1ebf7,roof:0x36446b,trim:0xdee9f7};
  return {cloth:CULTURE.nwc.primary,stone:0x9c907c,cap:0xdbc89f,roof:0x90432c,trim:0xffb648};
}

type Palette=ReturnType<typeof masonry>;
/** Segmented bell roofs with a flared eave and narrow gilded lantern. */
export function spire(a:GeoAcc,x:number,y:number,z:number,r:number,h:number,p:Palette) {
  const rings=[[1,.0],[.748,.124],[.474,.348],[.115,.932],[.126,.967],[.044,1]];
  const corner=(k:number,j:number):V3=>{
    const theta=Math.PI*j/4, [radius,v]=rings[k];
    return [x+Math.cos(theta)*r*radius,y+h*v,z+Math.sin(theta)*r*radius];
  };
  const snow=p.cloth===CULTURE.aurora.primary;
  for(let i=0;i<8;i++)for(let j=0;j<rings.length-1;j++){
    const tile=j>=3?brass:snow&&j!==1?p.cap:p.roof;
    quad(a,corner(j,i),corner(j+1,i),corner(j+1,i+1),corner(j,i+1),shade(tile,1-.061*(i%3)-.043*j));
  }
  a.prim(UNIT.cyl,x,y-.131,z,2*r,.259,2*r,dark);
  a.prim(UNIT.cyl,x,y-.016,z,2*r+.074,.119,2*r+.074,p.trim);
  a.prim(UNIT.ico,x,y+h,z,.487,.997,.485,brass);
}

/** Fit the narrow turret on the sheltered rear corner, clear of the playable wall-walk. */
export function bastionDrum(f:Frame,a:GeoAcc,p:Palette,oak:boolean) {
  const [x,z]=f.w(1,1), radius=oak?1.878:2.47;
  const y=f.y0+8.96;
  f.cyl(1,8.96,1,radius,oak?3.342:2.012,p.stone,true,MAT_STONE);
  const end=oak?3.342:2.012;
  const circle=(h:number,r:number,t:number,c:number)=>a.prim(UNIT.cyl,x,y+h,z,r*2,t,r*2,c);
  circle(.421,radius+.087,.231,p.cap);
  circle(end-.118,radius+.172,.254,p.cap);
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4+Math.PI/8;
    const panel=(r:number,h:number,w:number,d:number,c:number|THREE.Color)=>
      a.box(x+r*Math.sin(angle),y+h,z+r*Math.cos(angle),w,d,.104,c,0,angle);
    panel(radius*.927,end*.531,.587,end*.586,dark);
    panel(radius*.942+.01,end*.533,.219,end*.421,lamp);
    panel(radius*.969,end*.239,.756,.139,p.cap);
  }
  if(oak)spire(a,x,y+3.491,z,2.663,5.87,p);
  // Keystone lintel and a timber hood seated between the ladder and piers.
  for(const t of signs) {
    f.beam(t*1.438,3.079,0,3.995,-4.382,.181,timber);
    f.beam(t*1.269,2.996,0,3.792,-4.394,.058,p.trim);
    f.box(t*1.191,2.313,-4.239,.274,.457,.429,dark,false);
    f.box(t*1.19,2.211,-4.344,.315,.141,.393,p.trim,false);
    for(let j=0;j<5;j++) {
      f.box(t*(3.054+.287*(j%2)),.417+j*.747,-4.047,.856,.682,.127,shade(p.stone,.846+j*.031),false);
    }
  }
}

/** Front dial of the watch gallery. Its clock hands project from the
 * recessed enamel disc, with brass quarter marks at the cardinal points. */
function clockFace(f:Frame,a:GeoAcc,trim:number) {
  const polar=(theta:number,r:number,d:number):V3=>{
    const [x,z]=f.w(-Math.cos(theta)*r,-d);
    return [x,f.y0+13.29+Math.sin(theta)*r,z];
  };
  for(let i=0;i<24;i++){
    const u=i*Math.PI/12,v=(i+1)*Math.PI/12;
    tri(a,polar(0,0,2.086),polar(u,.631,2.086),polar(v,.631,2.086),0xffdb92);
    quad(a,polar(u,.626,2.099),polar(u,.706,2.073),polar(v,.706,2.073),polar(v,.626,2.099),i%2?trim:0xbb7426);
    if(i%2)continue;
    const inner=i%6?.536:.437;
    quad(a,polar(u-.04,inner,2.1),polar(u-.04,.604,2.1),polar(u+.04,.604,2.1),polar(u+.04,inner,2.1),dark);
  }
}

export function belfry(f:Frame,a:GeoAcc,p:Palette) {
  const sand=p.cloth===CULTURE.karst.primary, snow=p.cloth===CULTURE.aurora.primary;
  const [x,z]=f.w(0,0);
  const surface=(u:number,h:number,v:number):V3=>{
    const [px,pz]=f.w(u,v);
    return [px,f.y0+h,pz];
  };
  const gallery=(u:number,h:number,v:number)=>surface(v,h,-u);
  if (sand) {
    tileRoof(a,gallery,2.205,9.7,.98,-5.905,5.905,p.roof,66);
    // Glazed lozenges across the open arcade, with light between bays.
    for(let j=-3;j<=3;j++){
      const at=(u:number,h:number)=>surface(j*1.42-u,h,-1.342);
      quad(a,at(-.227,9.527),at(0,9.378),at(.227,9.527),at(0,9.679),0x1d6765);
      quad(a,at(-.11,9.527),at(0,9.428),at(.11,9.527),at(0,9.626),p.trim);
    }
    for(const t of signs) {
      const [u,v]=f.w(t*4.61,0);
      a.prim(UNIT.cyl,u,f.y0+10.762,v,2.152,3.64,2.152,p.cap);
      a.prim(UNIT.cyl,u,f.y0+12.457,v,2.577,.439,2.577,0xd69432);
      a.prim(UNIT.dome,u,f.y0+12.613,v,2.653,2.734,2.653,p.roof);
      a.prim(UNIT.ico,u,f.y0+14.122,v,.316,.754,.316,p.trim);
      for(const e of signs){
        f.box(t*4.61+e*.357,10.808,-1.061,.362,1.12,.241,dark,false);
        f.box(t*4.61+e*.357,10.905,-1.192,.172,.793,.068,0xffbc5b,false);
      }
    }
    return;
  }
  if(snow) {
    tileRoof(a,surface,1.793,11.982,3.515,-1.522,1.522,p.cap,812,'snow');
    for(const s of signs) {
      const u=s*3.6;
      tileRoof(a,(x,y,z)=>surface(u+x,y,z),1.675,10.17,3.89,-2.005,2.005,p.cap,17+s,'snow');
      for(const t of signs) {
        f.beam(u+t*1.52,10.281,u,13.903,-2.068,.133,p.roof);
        f.beam(u+t*.986,10.247,u,11.638,-2.069,.132,timber);
        f.box(u+t*.936,8.411,-1.498,.189,1.497,.173,timber,false);
      }
      f.box(u,9.905,-1.719,3.368,.204,.782,timber,false);
      for(let i=-4;i<=4;i++){
        const tip=surface(u+i*.381,9.572-.16*Math.sin(i*3.972),-2.119);
        tri(a,surface(u+i*.381+.08,10.024,-2.114),tip,surface(u+i*.381-.085,10.024,-2.114),0xbfdeef);
      }
      f.box(s*.92,8.213,0,.336,3.845,2.407,timber,false);
      f.box(s*.92,11.522,0,.516,.432,2.56,p.cap,false);
      f.beam(s*1.476,11.901,0,14.611,-1.412,.231,timber);
    }
    f.prism(0,11.982,0,3.586,3.515,3.044,p.cap);
    f.box(0,9.611,0,.054,2.367,.055,dark,false);
    a.prim(UNIT.dome,x,f.y0+9.758,z,1.514,2.17,1.514,brass);
    a.prim(UNIT.cyl,x,f.y0+9.729,z,1.652,.227,1.652,brass);
    a.prim(UNIT.ico,x,f.y0+9.449,z,.364,.436,.364,dark);
    return;
  }
  // A half-timbered clock turret over the entrance to Oakheart.
  tileRoof(a,gallery,2.105,9.38,1.85,-5.62,5.62,p.roof,21);
  tileRoof(a,surface,2.135,12.48,3.03,-2.015,2.015,p.roof,36);
  clockFace(f,a,p.trim);
  for(const t of signs) {
    f.box(t*1.447,10.711,-1.642,.164,1.919,.216,dark,false);
    f.beam(t*1.743,12.742,0,15.352,-2.048,.126,timber);
    f.box(t*.831,12.389,-2.037,.13,1.421,.171,timber,false);
    for(let j=0;j<3;j++) {
      f.box(t*(2.082+j*1.075),8.427,-1.343,.143,1.019,.132,dark,false);
      f.beam(t*(1.366+j*1.131),7.671,t*(2.068+j*1.131),8.273,-1.213,.186,dark);
      f.box(t*(j+1)*1.26,8.44,-1.342,.077,.796,.103,dark,false);
      f.box(t*(j+1)*1.26,8.89,-1.341,.799,.066,.099,dark,false);
    }
  }
  f.box(0,12.452,-2.044,4.118,.172,.18,dark,false);
  f.box(0,10.776,-1.627,3.426,.201,.223,timber,false);
  f.box(0,11.083,-1.722,2.981,.113,.104,p.trim,false);
  f.prism(0,12.569,-2.046,2.78,2.139,.043,0xf9d596);
  f.beam(0,13.29,-.254,13.627,-2.119,.083,dark);
  f.beam(0,13.29,.543,13.557,-2.129,.086,dark);
  f.box(0,15.354,0,.087,2.449,.087,timber,false);
  a.prim(UNIT.ico,x,f.y0+17.861,z,.348,.593,.348,brass);
}

/** The inner hall is an ordinary, breachable house. Its fixed front trusses carry the clerestory. */
export function greatHall(f:Frame,a:GeoAcc,p:Palette) {
  const sand=p.cloth===CULTURE.karst.primary, snow=p.cloth===CULTURE.aurora.primary;
  const top=snow?23.6:sand?16.3:19.5;
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|THREE.Color)=>f.box(x,y,z,w,h,d,c,false);
  // Padded piers, a long runner and side benches leave a generous central aisle.
  for(const t of signs) {
    for(let j=0;j<3;j++) {
      const v=j*2.74-2.62;
      b(t*6.893,0,v,.414,3.117,.453,dark);
      b(t*6.893,2.477,v,.547,.261,.574,p.trim);
      b(t*6.893,1.41,v-.261,.194,.493,.211,lamp);
      f.beam(t*6.89,2.115,t*5.767,3.158,v,.274,timber);
    }
    f.box(t*4.961,.08,0,.747,.632,6.198,timber,true,MAT_WOOD);
    b(t*4.96,.711,0,.802,.095,6.301,p.cloth);
    b(t*1.397,.091,-.77,.085,.023,8.437,p.trim);
    f.banner(t*2.892,2.989,-4.477,1.442,p.cloth);
    f.banner(t*5.992,9.276,-5.522,2.547,p.cloth);
    b(t*7.719,-.412,-4.796,.812,10.7,1.201,p.cap);
    for(let j=0;j<5;j++)b(t*7.722,1.381+j*1.94,-4.93,.969,.238,1.322,p.stone);
    b(t*2.068,0,-5.157,.541,9.712,.618,p.cap);
    f.beam(t*2.249,3.129,0,5.428,-5.354,.372,p.cap);
    b(t*1.456,1.569,-5.338,.267,.639,.29,lamp);
    // Leaded windows echo the pointed arches under the corner towers.
    for(const u of [3.19,5.47]) {
      b(t*u,1.342,-5.109,1.438,2.862,.218,dark);
      b(t*u,1.497,-5.237,1.07,2.511,.074,lamp);
      b(t*u,1.432,-5.292,.106,2.592,.103,timber);
      for(const y of [1.211,4.042])b(t*u,y,-5.279,1.738,.182,.392,p.cap);
      for(const y of [2.078,3.279])b(t*u,y,-5.293,1.161,.109,.09,timber);
      for(const s of signs)f.beam(t*u+s*.837,4.213,t*u,4.98,-5.117,.197,p.cap);
    }
    b(t*4.338,.04,-5.019,4.227,.496,.201,shade(p.stone,.781));
    for(let j=0;j<4;j++)b(t*6.753,.374+.902*j,-5.102,.684,.686,.26,shade(p.stone,j%2?.87:1.107));
  }
  b(0,.075,-1.521,2.839,.014,6.944,p.cloth);
  f.banner(0,8.918,-5.629,2.337,p.cloth);
  f.box(0,5.98,-1,17.427,4.779,7.852,p.stone,true,MAT_STONE);
  b(0,10.469,-1,17.912,.551,8.324,p.cap);
  for(let i=-4;i<=4;i++) {
    b(i*1.74,9.764,-5.031,.519,.717,.392,p.cap);
    b(i*1.74,10.942,-4.842,.884,1.087,.943,p.stone);
  }
  for(let j=-1;j<=1;j++) {
    const u=j*5.66, radius=j===0?3.113:1.943;
    const height=top-(j===0?0:j<0?3.411:5.17);
    const [px,pz]=f.w(u,-1);
    const ring=(y:number,rad:number,h:number,c:number)=>a.prim(UNIT.cyl,px,f.y0+y,pz,rad*2,h,rad*2,c);
    ring((10.4+height)/2,radius,height-10.4,p.stone);
    for(const y of [11.635,height-.211,height-3.218])ring(y,radius+.217,.452,p.cap);
    for(let i=0;i<8;i++){
      const angle=Math.PI*(i+.5)/4;
      const window=(r:number,y:number,w:number,h:number,c:number|THREE.Color)=>
        a.box(px+r*Math.sin(angle),f.y0+y,pz+r*Math.cos(angle),w,h,.109,c,0,angle);
      window(radius*.93,height-1.695,.946,2.217,dark);
      window(radius*.955,height-1.698,.451,1.846,lamp);
      window(radius*.982,height-1.837,.692,.123,j===0?p.trim:timber);
    }
    if(sand) {
      ring(height,radius+.498,.512,p.roof);
      ring(height+.341,radius+.472,.224,p.trim);
      a.prim(UNIT.dome,px,f.y0+height+.341,pz,radius*2,radius*2.43,radius*2,0xd58429);
      a.prim(UNIT.ico,px,f.y0+height+radius*1.204+.499,pz,.439,1.04,.44,brass);
    } else spire(a,px,f.y0+height,pz,radius*1.296,radius*(snow?3.985:2.531),p);
  }
}
