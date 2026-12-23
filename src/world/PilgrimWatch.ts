import { Color, Matrix4 } from 'three/webgpu';
import { hash2, lerp, TAU } from '../core/math';
import { mix, quad, transformSince, tri, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';

const Pi=Math.PI;
const oak=0x63412f, aged=0x402e29, iron=0x383341, brass=0xcd8c41;
const stones=[0x928879,0x928b83,0x847f77,0x756f6a,0x7a7772,0xa19b8a,0x928a79];
const glass=new Color(2.72,1.28,.26);
const point=(a:number,r:number,h:number):V3=>[-r*Math.cos(a),h,r*Math.sin(a)];

/** The recessed drum behind the ashlar is also the mortar visible through
 * its joints. Vary the course height and keep the large footstones mossy. */
function drum(g:GeoAcc) {
  const heights=[-2.6,-.62,.23,1,1.41,2.04,2.84,3.43,4.09,4.82,5.46,6.19,6.82,7.59,8.09,8.5];
  const radius=(y:number)=>3.34-.053*y;
  g.prim(UNIT.cyl16,0,3,0,5.57,11.2,5.57,0x4a4641);
  for(let k=1;k<heights.length;k++) {
    const h=heights[k-1],top=heights[k];
    const belt=k===4||k>=14;
    const n=belt?16:18;
    const turn=k%2?0:.5;
    for(let i=0;i<n;i++) {
      const az=(i+turn)*TAU/n;
      const span=Pi/n;
      const proud=(belt?.18:0)+.04+.095*hash2(i,k,78);
      const stone=stones[Math.floor(hash2(i,k,4)*stones.length)];
      const weather=hash2(k,i,62);
      const colour=belt?mix(stone,0xbaa688,.43):h<1.5?mix(stone,0x505331,weather*.71):stone;
      const corners=(d:number,s:number,lo:number,hi:number)=>[
        point(az-s,radius(lo)+d,lo), point(az+s,radius(lo)+d,lo),
        point(az+s,radius(hi)+d,hi), point(az-s,radius(hi)+d,hi)];
      const inner=corners(-.035,span,h,top);
      const ledge=corners(-.035,span-.006,h+.023,top-.023);
      const face=corners(proud,span-.017,h+.071,top-.071);
      quad(g,inner[0],inner[1],inner[2],inner[3],0x514d49);
      for(let m=0;m<4;m++) {
        const j=(m+1)%4;
        quad(g,ledge[m],ledge[j],face[j],face[m],m===0?0x696358:colour);
      }
      tri(g,face[0],face[1],face[2],colour);
      tri(g,face[0],face[2],face[3],colour,.96);
    }
  }
  // Splayed embrasures recessed in dark jambs around the upper drum.
  for(let i=1;i<8;i++) {
    const a=i*Pi/4;
    g.box(...point(a,3.155,5.54),.19,1.24,.28,0x1a1921,0,a);
    for(const sign of [-1,1]) {
      g.box(...point(a,3.17,5.54+sign*.685),.31,.19,.89,0xb5aa97,0,a);
      g.box(...point(a+sign*.075,3.16,5.54),.24,1.2,.205,0x796f5e,0,a);
    }
  }
}

/** Split-tailed standard with a pale eight-pointed heraldic star. */
function standard(g:GeoAcc) {
  g.box(-3.69,8.86,0,.14,.14,3.61,aged);
  for(const s of [-1,1]) {
    g.box(-3.37,8.82,s*1.49,.89,.16,.19,iron);
    g.prim(UNIT.ico,-3.69,8.86,s*1.8,.23,.23,.23,brass);
  }
  const cloth=(u:number,h:number):V3=>[-3.69-.095*Math.cos(5*u)-.06*Math.sin(2*h+u*3),h,u];
  for(let i=0;i<10;i++) {
    const left=-1.26+i*.252, right=left+.252;
    const red=i%3===0?0x921a28:0xae2431;
    const hem=(u:number)=>cloth(u,2.37+.93*(1-Math.abs(u)/1.26));
    const rows=(u:number)=>[hem(u),cloth(u,4.6),cloth(u,6.6),cloth(u,8.84)];
    const l=rows(left),r=rows(right);
    for(let k=0;k<3;k++) {
      quad(g,l[k],r[k],r[k+1],l[k+1],red);
      quad(g,l[k+1],r[k+1],r[k],l[k],0x7a202d);
    }
  }
  const tip=(i:number,r:number):V3=>{
    const a=i*Pi/8;
    return [-3.864,6.64+r*1.27*Math.cos(a),r*Math.sin(a)];
  };
  for(let i=0;i<16;i+=2) {
    const t=tip(i,i%4?.71:1);
    const l=tip(i-1,.32),r=tip(i+1,.32);
    const c:V3=[-3.896,6.64,0];
    tri(g,c,t,l,0xffe6bf);
    tri(g,c,r,t,0xe4ce9e);
  }
}

/** Timber frame on corbels, with overlapping cut slate on an octagonal roof. */
function lookout(g:GeoAcc) {
  g.prim(UNIT.cyl,0,8.57,0,7.48,.25,7.48,aged,0,Pi/8);
  for(let i=0;i<8;i++) {
    const a=i*Pi/4,corner=a+Pi/8;
    g.box(...point(corner,3.13,7.9),1.66,.28,.32,oak,0,corner,-.83);
    g.box(...point(corner,3.28,9.94),.36,3.51,.36,oak,0,corner);
    for(let j=0;j<3;j++)g.box(...point(a,3.16,8.8+.29*j),.18,.267,2.68,j===1?0x865a3a:oak,0,a);
    g.box(...point(a,3.14,9.55),.28,.18,2.69,0x9b7047,0,a);
    g.box(...point(a,3.06,11.38),.31,.27,2.81,aged,0,a);
    for(const sign of [-1,1]) {
      const p=point(a,3,10.93);
      g.box(p[0]+sign*.84*Math.sin(a),p[1],p[2]+sign*.84*Math.cos(a),.18,.21,1.2,oak,sign*.78,a);
    }
    if(i%2===0) {
      g.box(...point(a,3.32,11.02),.08,.76,.08,iron,0,a);
      g.box(...point(a,3.32,10.63),.32,.44,.32,glass,0,a);
      for(const y of [10.38,10.88])g.box(...point(a,3.32,y),.43,.09,.43,brass,0,a);
    }
    // Each side shares the hip angle with its neighbours. The eave has
    // a shallow, broken edge from individual overhanging shingles.
    const slope=(u:number,t:number,lift=0):V3=>{
      const r=4.02*(1-t);
      const l=point(a-Pi/8,r,0),b=point(a+Pi/8,r,0);
      return [lerp(l[0],b[0],u),11.53+1.84*t+lift,lerp(l[2],b[2],u)];
    };
    const e=slope(0,0),f=slope(1,0),peak=slope(0,1);
    tri(g,e,f,peak,iron);
    tri(g,f,e,peak,aged);
    g.box(...point(a,3.69,11.52),.21,.19,3.1,oak,0,a);
    for(let row=0;row<7;row++){
      const n=8-row,t=row/7;
      for(let col=0;col<n;col++) {
        const bottom=t-.024*hash2(row,col,i);
        const start=(col+.012)/n,end=(col+.988)/n;
        const slate=mix(0x27303e,0x596176,hash2(i,n,col));
        const l=slope(start,bottom,.11),r=slope(end,bottom,.11);
        quad(g,l,r,slope(end,t+.143,.02),slope(start,t+.143,.02),slate);
        quad(g,slope(start,bottom),slope(end,bottom),r,l,iron);
      }
    }
    g.box(...point(corner,2.01,12.51),4.53,.195,.16,0x443b35,0,corner,.43);
  }
  g.prim(UNIT.cyl,0,13.87,0,.13,2.04,.13,oak);
  g.prim(UNIT.ico,0,14.89,0,.28,.36,.28,brass);
  const flag=(i:number,k:number):V3=>[.16*Math.sin(i*1.54),14.73-.76*k-.04*i+.08*Math.sin(i),i*.29];
  for(let i=0;i<8;i++) {
    const l=flag(i,1),r=flag(i,0),p=flag(i+1,1),q=flag(i+1,0);
    if(i===7) {p[2]+=.49;q[2]+=.49}
    quad(g,l,p,q,r,0x9c1b2d);
    quad(g,r,q,p,l,0xa12530);
  }
}

/** Face the banner towards -X at yaw zero. All details share the hill's scenery batch. */
export function pilgrimWatch(g:GeoAcc,x:number,y:number,z:number,yaw:number) {
  const first=g.vertexCount;
  drum(g);
  lookout(g);
  standard(g);
  transformSince(g,first,new Matrix4().makeRotationY(yaw).setPosition(x,y,z));
}
