import { Color } from 'three/webgpu';
import { limb } from './Botany';
import type { Frame } from './CampDetails';
import { UNIT, type GeoAcc } from './Geo';
import { cascade } from './Orchard';
import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';

const oak=0x72412c, iron=0x2b3841, gold=0xffc559, brass=0xb37833, rope=0xb99564;
const lamp=new Color(2.9,1.31,.29);
const sides=[-1,1];

/** Anchor pennants and the mountain star on the bridge share a gilt hem.
 * Local +Z faces the viewer. The rod is the point of attachment. */
function ensign(a:GeoAcc,x:number,y:number,z:number,yaw:number,s:number,paint:number,anchor:boolean) {
  const c=Math.cos(yaw), t=Math.sin(yaw);
  function panel(u:number,h:number,v:number,w:number,l:number,d:number,col:number,roll=0) {
    a.box(x+s*(c*u+t*v),y+s*h,z+s*(c*v-t*u),w*s,l*s,d*s,col,0,yaw,roll);
  }
  panel(0,0,0,2.72,.14,.16,oak);
  panel(0,-1.34,0,2.04,2.68,.09,paint);
  panel(0,-2.63,0,1.44,1.44,.08,paint,.785);
  for(const k of sides) {
    panel(k*.95,-1.3,.057,.072,2.61,.04,gold);
    panel(k*.48,-3.07,.057,1.37,.074,.04,gold,.785*k);
    panel(k*1.32,0,0,.19,.24,.23,gold,.785);
  }
  if(anchor) {
    panel(0,-1.6,.085,.146,1.76,.065,gold);
    panel(0,-1.19,.085,1.08,.129,.065,gold);
    panel(0,-.62,.085,.48,.48,.067,gold,.785);
    panel(0,-.62,.14,.24,.24,.048,paint,.785);
    for(const k of sides) {
      panel(.326*k,-2.24,.085,.87,.15,.06,gold,k*.58);
      panel(.68*k,-2.02,.085,.27,.29,.06,gold,k*.24);
    }
  } else {
    for(let i=0;i<4;i++)panel(0,-1.61,.087,i%2?1.25:1.68,.116,.054,gold,i*Math.PI/4);
    panel(0,-1.61,.144,.61,.61,.12,0xffebbc,.785);
  }
}

/** Dress only the two permanent piers. The centre of the bridge is a
 * destructible span and the full width of the carriageway stays clear. */
export function bridgePiers(a:GeoAcc,x:number,y:number,z:number,end:number,snow:boolean) {
  const stone=snow?0x6f7683:0x967b63, rim=snow?0xd1def2:0xd2af82;
  const cloth=snow?0x233d73:0xa0322a;
  const top=snow?12:10;
  for(const k of sides) {
    const v=z+k*3.49, u=x+end*11, post=v+k*.72;
    const height=top-y;
    a.box(u,y+height*.34,post,1.24,height*.68,1.02,stone)
      .box(u,y+height*.14,post,1.51,height*.32,1.18,stone);
    for(let i=0;i<=6;i++){
      const h=y+height*(.06+i*.093);
      a.box(u,h,post,i%3?1.29:1.59,i%3?.085:.24,i%3?1.07:1.3,i%3?0x635447:rim);
    }
    a.box(u,top-.83,post,1.71,.24,1.39,oak)
      .box(u,top-.68,post,1.82,.12,1.47,gold);
    for(const side of sides) {
      a.box(u+.54*side,top-1.36,post,.21,1.06,1.03,oak,0,0,-side*.33);
      a.box(u+.68*side,top-.39,post-.27*k,.15,.63,1.12,iron);
    }
    // The pennant flies outboard so a cart can pass on either approach.
    a.box(u,top-1.06,post+k*1.41,.14,.15,3.16,oak);
    limb(a,[u,top-2.41,post],[u,top-1.06,post+k*1.66],.089,.081,oak);
    ensign(a,u,top-1.08,post+k*1.91,end*Math.PI/2,.83,cloth,false);
    for(const d of [-1,1]) {
      const px=u+d*.659;
      a.box(px,top-2.11,post,.11,1.21,.39,iron)
        .box(px+d*.061,top-2.09,post,.06,.97,.23,lamp);
    }
    a.box(u,y-.67,post,1.76,2.21,1.49,stone)
      .box(u,y+.07,post,1.93,.27,1.63,rim);
  }
}

/** A dyers' crossing in Ashwick and a chain of marsh lights on Dreadmarsh.
 * Each half rests on a permanent rail. No beam, line, or plant spans the gap. */
export function riverLights(a:GeoAcc,x:number,y:number,z:number,end:number,marsh:boolean) {
  const green=0x19524d, indigo=0x244579, stone=0x9d856c;
  const flame=marsh?new Color(.47,2.61,1.95):lamp;
  for(const side of sides) {
    const v=z+side*3.86, u=x+end*11;
    for(const k of sides) {
      const px=u+k*5.4;
      a.box(px,y+2,v,.23,3.97,.26,marsh?oak:iron)
        .box(px,y+3.71,v,.61,.12,.57,brass)
        .prim(UNIT.ico,px,y+4.19,v,.54,.96,.59,flame)
        .prim(UNIT.cone4,px,y+4.84,v,1.03,.74,1.03,marsh?green:indigo,0,.785);
      if(!marsh) {
        a.box(px,y+1.38,v,.7,2.73,.58,stone)
          .box(px,y+2.73,v,.89,.23,.81,0xebc49a);
        continue;
      }
      const hook=(i:number):V3=>[px-1.58*k*Math.sin(.49*i),y+4.01+1.65*Math.cos(.49*i),v+side*.74];
      limb(a,[px,y+3.31,v],hook(0),.113,.066,oak);
      for(let i=0;i<4;i++)limb(a,hook(i),hook(i+1),.064,.063,iron);
      const [lx,ly,lz]=hook(4);
      a.box(lx,ly-.29,lz,.078,.63,.078,iron)
        .prim(UNIT.cone,lx,ly-.67,lz,.95,.53,.95,brass)
        .prim(UNIT.ico,lx,ly-1.34,lz,.75,1.16,.75,flame)
        .prim(UNIT.cone,lx,ly-2.01,lz,.62,.42,.62,green,Math.PI);
    }
    if(!marsh) {
      for(const k of sides){
        cascade(a,u+2.99*k,y+1.06,v+side*.13,3.54,side===1?0:Math.PI,1.31,k<0?'lilac':'cherry');
      }
      ensign(a,u,y+1.47,v+side*.59,side===1?0:Math.PI,.88,indigo,true);
    }
    const at=(i:number):V3=>[u+i*.9,y+2.2+.036*i*i,v+.36*side*(1-i*i/36)];
    for(let i=-6;i<6;i++) {
      limb(a,at(i),at(i+1),.047,.047,marsh?rope:iron);
      if(i%2===0)continue;
      const [bx,by,bz]=at(i);
      a.prim(UNIT.ico,bx,by-.24,bz,.31,.61,.31,flame)
        .prim(UNIT.cone,bx,by+.02,bz,.53,.28,.53,brass);
    }
  }
}

/** Taut signalling ropes fly alternating swallowtails and semaphore flags. */
function signals(a:GeoAcc,at:(t:number)=>V3,paint:number,n:number){
  for(let i=0;i<n;i++){
    limb(a,at(i/n),at((i+1)/n),.036,.036,iron);
    const pt=(u:number,d:number):V3=>{
      const [x,y,z]=at((i+u)/n);
      return [x+.11*d,y-d,z+.17*d];
    };
    const l=pt(.11,.01),r=pt(.89,.01),tip=pt(.5,i%2?.53:.918),cloth=i%3?paint:0xffe2a3;
    tri(a,l,r,tip,cloth); tri(a,l,tip,r,cloth);
    if(i%2)for(const t of [l,r]) {
      const end=pt(t===l?.14:.86,.92);
      tri(a,t,end,tip,cloth);tri(a,t,tip,end,cloth);
    }
  }
}

/** The village tide clock, dressed for the fishing fleet. Keep the clock
 * dials unobstructed and the pennants above both streets. */
export function tideClock(a:GeoAcc,f:Frame,yaw:number){
  const p=(x:number,y:number,z:number):V3=>{
    const [u,v]=f.w(x,z);
    return [u,f.y0+y,v];
  };
  for(const s of sides){
    f.box(s*2.37,10.427,0,.19,.18,6.489,oak,false);
    signals(a,t=>p(s*2.658,10.551-4.31*t*(1-t),6.39*(t-.5)),0x166764,7);
    for(const t of sides) {
      f.box(s*2.467,10.331,t*3.178,.634,.26,.247,brass,false);
      limb(a,p(s*1.81,7.661,t*1.48),p(s*1.83,7.661,t*3.899),.112,.112,oak);
      limb(a,p(s*1.754,6.431,t*1.61),p(s*1.825,7.616,t*3.107),.089,.089,oak);
      ensign(a,...p(s*1.836,7.602,t*3.166),yaw+s*Math.PI/2,.573,0x146265,true);
      f.box(s*1.15,2.864,t*1.695,.347,.217,.428,brass,false);
      f.box(s*1.15,3.076,t*1.695,.24,.424,.316,lamp,false);
      a.prim(UNIT.cone4,...p(s*1.15,3.615,t*1.695),.66,.24,.654,iron,0,yaw+.785);
    }
  }
}

/** Alternating courses of limestone pavers or salt-bleached timber under
 * the crane rails. Two low iron runners finish flush with the apron. */
function deck(a:GeoAcc,x:number,y:number,z:number,i:number,shattered:boolean){
  const lo=i===-5?-2.5:0, hi=i===5?2.5:5.5, n=shattered?Math.ceil((hi-lo)/.56):Math.ceil((hi-lo)/1.9);
  const rows=shattered?2:8;
  for(let j=0;j<n;j++)for(let k=0;k<rows;k++){
    const u=x+lo+(hi-lo)*j/n+.016, v=z-10.16+k*10/rows+.014;
    const l=u+(hi-lo)/n-.032,r=v+10/rows-.028,h=y+.218;
    const col=shade(shattered?0xaa7951:0xb69d80,.897+.059*((j*3+k+2*i+14)%5));
    quad(a,[u,h,v],[u,h,r],[l,h,r],[l,h,v],col);
  }
  const mid=x+(hi+lo)*.5;
  for(const dz of [1.77,9.654]){
    a.box(mid,y+.221,z-dz,hi-lo,.043,.228,iron);
    a.box(mid,y+.248,z-dz,hi-lo,.018,.071,brass);
  }
  if(Math.abs(i)!==5)return;
  const side=Math.sign(i), end=x+side*2.51;
  a.box(end,y+.035,z-5.16,.24,.371,10.14,oak);
  for(let j=0;j<5;j++){
    const v=z-1.16-2*j;
    a.box(end,y-1.377,v,.182,2.384,1.954,j%2?0x826e59:0x9f8768);
    a.box(end+side*.118,y-1.157,v-.916,.218,2.728,.199,iron);
    for(const h of [-.342,-2.133])a.box(end+side*.226,y+h,v-.916,.184,.209,.323,brass);
  }
  a.box(end+side*.158,y-2.452,z-5.149,.224,.27,10.041,oak);
  // Iron-ringed rope buffers sit outside the dock face, never on the lane.
  for(const v of [z-2.11,z-8.069]){
    a.prim(UNIT.cyl,end+side*.46,y-1.13,v,.789,2.348,.789,iron);
    for(const h of [-.438,-1.833])a.prim(UNIT.cyl,end+side*.46,y+h,v,.838,.273,.838,rope);
  }
  ensign(a,end+side*.342,y-.116,z-5.17,side*Math.PI/2,.737,shattered?0x842a30:0x10605c,true);
}

/** Rope fenders, timber struts and heraldry below the quay coping. */
export function wharf(a:GeoAcc,x:number,y:number,z:number,depth:number,i:number,shattered:boolean) {
  const cloth=shattered?0x842a30:0x10605c;
  deck(a,x,y,z,i,shattered);
  for(const dy of [.27,.43,.59])
    a.prim(UNIT.cyl,x,y+dy,z-.72,.78,.118,.78,rope);
  if(i===5)return;
  const u=x+2.75;
  a.box(u,y-.71,z,5.52,.23,.31,iron)
    .box(u,y-2.22,z,5.48,.29,.32,oak);
  for(let j=0;j<4;j++) {
    const px=x+.68+j*1.376;
    a.box(px,y-1.49,z,1.31,1.2,.18,j%2?0x927f6e:0xab957d);
    a.box(px,y-.34,z+.22,.134,.68,.18,brass);
  }
  if(depth>6 && i%3===0)ensign(a,u,y-.57,z+.3,0,1.51,cloth,true);
  const drape=(t:number):V3=>[x+5.5*t,y-.35-4.97*t*(1-t),z+.56];
  for(let j=0;j<8;j++)limb(a,drape(j/8),drape((j+1)/8),.071,.071,rope);
  if(depth>7) {
    for(const side of sides) {
      a.box(u+side*1.1,y-4.11,z-.31,4.36,.31,.31,oak,0,0,side*.97);
      a.box(u+side*2.15,y-5.84,z-.32,.88,.23,.94,iron);
      if(depth>12)limb(a,[u+side*2.69,y-6.614,z-.735],[u-side*2.69,y-11.083,z-.735],.191,.191,oak);
    }
    if(depth>12)a.box(u,y-11.156,z-.693,5.55,.334,.374,iron);
  }
}

/** Hoisting tackles, flanged sheaves, lattice jib and a slung crate.
 * Local +Z extends out over the water on both harbour maps. */
export function portCrane(a:GeoAcc,f:Frame,yaw:number,shattered:boolean,loaded:boolean) {
  const p=(x:number,h:number,z:number):V3=>{
    const [u,v]=f.w(x,z);
    return [u,h+f.y0,v];
  };
  const cloth=shattered?0x842a30:0x10605c;
  // Weather hoods, catwalk and inspection lamps give each cab a silhouette.
  f.box(0,13.572,2.364,4.161,.269,4.29,iron,false);
  f.box(0,15.799,2.334,3.411,.231,3.364,cloth,false);
  f.box(0,13.821,4.423,4.152,.119,.16,gold,false);
  for(let j=-2;j<=2;j++)f.box(j*.948,13.677,4.435,.074,.696,.073,iron,false);
  f.box(0,14.326,4.435,4.131,.079,.098,brass,false);
  signals(a,t=>p(0,24.43-5.864*t-3.713*t*(1-t),t*22),cloth,12);
  for (const s of sides) {
    const axle=p(s*1.68,17.65,20);
    a.prim(UNIT.cyl,...axle,2.62,.28,2.62,iron,0,yaw,Math.PI/2)
      .prim(UNIT.cyl,...p(s*1.86,17.65,20),2.13,.19,2.13,brass,0,yaw,Math.PI/2)
      .prim(UNIT.cyl,...p(s*2.02,17.65,20),.87,.29,.87,gold,0,yaw,Math.PI/2);
    for (let i=-4;i<8;i++){
      const h=i%2?.54:-.54;
      limb(a,p(s*1.55,17.21+h,i*3),p(s*1.55,17.21-h,i*3+3),.105,.105,iron);
    }
    limb(a,p(s*1.48,16.84,20),p(s*.6,8.8,20),.083,.083,iron);
    f.box(s*4.31,15.38,4.65,3.21,.17,.28,oak,false);
    ensign(a,...p(s*4.27,15.38,4.67),yaw,1.23,cloth,true);
    f.box(s*4.29,15.66,4.67,3.61,.19,.53,gold,false);
    f.box(s*1.24,13.56,3.79,.15,2.18,.18,brass,false);
    f.box(s*.95,14.36,3.86,.37,.17,.17,lamp,false);
    for(const k of sides) {
      f.box(s*5,.165,k*4,1.277,1.82,1.282,cloth,false);
      for(const h of [.228,1.962,5.647,11.272,15.775])
        f.box(s*5,h,k*4,1.308,.253,1.312,h===1.962?gold:iron,false);
      f.box(s*5,2.204,k*4,.429,.924,1.031,cloth,false);
    }
    f.box(s*1.611,17.317,6,.123,.244,35.971,cloth,false);
    f.box(s*1.463,14.511,2.363,.264,.631,1.656,lamp,false);
    f.box(s*1.59,14.354,2.363,.085,.94,.128,iron,false);
    f.box(s*5,16.966,4,1.696,.279,1.711,iron,false);
    f.box(s*5,17.212,4,.952,.927,.946,lamp,false);
    a.prim(UNIT.cone4,...p(s*5,18.565,4),2.28,.997,2.28,cloth,0,yaw+.785);
    f.cyl(s*5,19.02,4,.112,.433,brass,false);
  }
  if(!loaded)return;
  for(const i of sides)for(const j of sides) {
    limb(a,p(0,8.61,20),p(i*1.98,6.41,20+j*1.51),.07,.07,rope);
    f.box(i*1.94,3.64,20+j*1.54,.22,2.86,.22,iron,false);
  }
  f.box(0,3.71,20,4,2.69,3.1,oak,false);
  for(const s of sides) {
    f.box(0,s>0?6.18:3.67,20,4.19,.29,3.29,brass,false);
    f.beam(-1.81,3.91,1.81,6.21,20+s*1.56,.27,brass);
    f.beam(1.81,3.91,-1.81,6.21,20+s*1.56,.27,brass);
  }
}
