import { Color } from 'three/webgpu';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import { UNIT, type GeoAcc } from './Geo';
const {PI,sin,cos,hypot,atan2}=Math;

export type Pigment=number|Color;

export function beam(a:GeoAcc,[x,y,z]:V3,[u,v,t]:V3,d:number,color:Pigment) {
  const dx=u-x,dy=v-y,dz=t-z;
  a.box(x+dx/2,y+dy/2,z+dz/2,d,hypot(dx,dy,dz)+.075*d,d,color,atan2(hypot(dx,dz),dy),atan2(dx,dz));
}

export function frame(a:GeoAcc,x:number,y:number,z:number,yaw=0) {
  const c=cos(yaw),s=sin(yaw);
  const p=(u:number,h:number,d:number):V3=>[x+u*c+d*s,y+h,z+d*c-u*s];
  const box=(u:number,h:number,t:number,w:number,b:number,d:number,color:Pigment,rx=0,rz=0)=>
    a.box(...p(u,h,t),w,b,d,color,rx,yaw,rz);
  const drum=(u:number,h:number,t:number,r:number,b:number,color:Pigment)=>
    a.prim(UNIT.cyl,...p(u,h,t),2*r,b,2*r,color,0,yaw+PI/8);
  const rod=(u:V3,v:V3,d:number,color:Pigment)=>beam(a,p(...u),p(...v),d,color);
  return {a,p,box,drum,rod,yaw};
}
export type Frame=ReturnType<typeof frame>;

const tau=2*PI,sides=[-1,1];
const ink=0x232431,slate=0x495667,brass=0xdf9133,gold=0xffda74,bronze=0x975431;
const stone=0xcda984,jade=0x106365,ivory=0xffedca,blue=0x264b79,snow=0xe5efff;
const flame=new Color(3.52,.573,.081),bulb=new Color(2.5,1.27,.31),arctic=new Color(.13,1.45,2.72);

/** Double rim, bucket teeth and braced spokes. Mount the large drum
 * directly on its parent building so a collapsed roof takes it down. */
export function drive(f:Frame,r:number,buckets:boolean) {
  const {p,a,box,yaw,rod}=f,step=tau/24;
  const at=(i:number,radius:number,v:number):V3=>[r*radius*sin(i*step),r*radius*cos(i*step),r*v];
  for(let i=0;i<24;i++){
    for(const t of sides){
      rod(at(i,.87,t*.082),at(i+1,.87,t*.082),r*.071,brass);
      if(i%3===0)rod(at(i,.14,t*.097),at(i,.891,t*.079),r*.083,bronze);
    }
    rod(at(i,.954,0),at(i+1,.954,0),r*.145,ink);
    box(...at(i,1,0),.131*r,.136*r,.309*r,slate,0,-i*step);
    if(i%3===0){
      rod(at(i-.9,.85,.074),at(i,.48,.079),r*.036,gold);
      rod(at(i+.9,.85,.074),at(i,.48,.079),r*.036,gold);
      box(...at(i,.87,.131),r*.068,r*.072,.059*r,bulb,0,-i*step);
    }
    if(buckets&&i%2===0){
      box(...at(i,1.08,.01),r*.187,r*.161,r*.364,bronze,0,-i*step+.27);
      box(...at(i,1.16,.01),r*.228,r*.053,r*.415,brass,0,-i*step+.27);
    }
  }
  for(const [d,b,c] of [[.48,.273,ink],[.39,.338,brass],[.31,.409,slate],[.167,.46,bulb]] as const)
    a.prim(UNIT.cyl,...p(0,0,0),r*d,r*b,r*d,c,PI/2,yaw);
}

export function bucketWheel(s:DistrictSite,x:number,y:number,z:number) {
  const a=s.adorn?.(x,z)??s.acc(x,z),yaw=-.87;
  const f=frame(a,x,y+17.72,z,yaw);
  drive(f,13.17,true);
  for(const v of [-3.74,3.74]){
    const {box,rod}=f;
    box(0,0,v,6.18,4.98,1.64,ink);
    box(0,0,v,6.44,1.05,1.89,brass);
    box(0,0,v*1.17,2.21,2.21,.791,bulb,0,PI/4);
    for(const t of sides) {
      rod([t*5.22,-11.21,v],[t*1.37,-.31,v],1.18,slate);
      rod([t*4.01,-10.67,v],[-t*2.89,-4.51,v],.54,brass);
      box(t*4,-8,v,2.54,.69,2.88,bronze);
      box(t*4,-10.66,v,2.26,4.56,2.81,ink);
    }
  }
}

/** A blast furnace clad in sloped firebrick, two bands of glowing vents,
 * a flared upper bell and a raised tapping gallery over the train lane. */
export function smelter(f:Frame) {
  const {a,p,box,drum,rod}=f;
  const rim=(j:number,r:number,h:number)=>p(r*sin(j*tau/16),h,r*cos(j*tau/16));
  loft(a,[[6.7,.25],[7.08,9],[6.18,13],[4.81,24],[4.38,33],[6.12,35],[5.17,38]]
    .map(([r,h])=>Array.from({length:16},(_,j)=>rim(j,r,h))),0x7d3e34,{capEnd:true});
  for(const [h,r,c] of [[1,7.27,ink],[8,7.53,ink],[9.52,7.22,flame],[11,7.11,brass],[14,7.18,slate],
    [21,5.67,bronze],[26,5.19,brass],[31,4.81,ink],[32.42,4.75,flame],[35.7,6.19,ink],[38,5.76,brass]] as const){
    drum(0,h,0,r,.91,c);
  }
  for(let j=0;j<16;j++){
    const t=j*tau/16;
    a.box(...rim(j,6.92,4.61),1.82,5.38,.5,ink,0,t);
    a.box(...rim(j,7.16,4.6),1.26,4.17,.37,flame,0,t);
    a.box(...rim(j,7.17,14.91),.23,1.76,.24,brass,0,t);
    beam(a,rim(j,7.17,15.71),rim(j+1,7.17,15.71),.18,gold);
    a.box(...rim(j,4.81,29.04),.49,4.72,.41,bronze,0,t);
    a.box(...rim(j,5.99,18.01),.71,8.74,.87,ink,-.139,t);
    if(j%4)continue;
    const u=7.11*sin(t),v=7.11*cos(t);
    drum(u,18.12,v,.71,27.14,bronze);
    for(const k of [7,12,17,22,27])drum(u,k,v,.87,.43,brass);
    rod([u,31.42,v],[.64*u,34,.64*v],1.44,slate);
    drum(u*.49,42.77,v*.49,1.31,10.47,ink);
    drum(u*.49,47.12,v*.49,1.51,.71,flame);
    drum(u*.49,48.04,v*.49,1.62,.42,brass);
  }
  for(const k of sides){
    box(k*4.9,7.73,5.6,1.96,15.22,2.55,slate);
    box(k*4.9,8.43,6.91,1.41,2.78,.53,flame);
  }
}

/** Flush mine tracks. Every joint is projected onto the heightfield.
 * All metal and painted surfaces are below the first collision step. */
export function oreRail(s:DistrictSite,x:number,z:number,yaw:number,n:number,bend:number){
  const a=s.acc(x,z);
  const p=(j:number,u:number,h:number):V3=>{
    const t=yaw+j*bend,X=x+(cos(yaw)-cos(t))/bend+u*cos(t),
      Z=z+(sin(yaw)-sin(t))/bend+u*sin(t);
    return [X,s.h(X,Z)+h,Z];
  };
  const band=(i:number,u:number,w:number,d:number,h:number,c:number)=>
    quad(a,p(i,u,h),p(i,u+w,h),p(i+d,u+w,h),p(i+d,u,h),c);
  for(let i=0;i<n;i++){
    if(i%4===0) {
      const [X,,Z]=p(i+1.5,0,0);
      s.path(X,Z,2.41,2.41);
    }
    band(i,-1.99,3.98,1,.049,i%2?0x514850:0x554e57);
    band(i,-1.58,3.16,.29,.087,0x8c5840);
    for(const t of sides) {
      band(i,t*1.086-.135,.27,1,.143,ink);
      band(i,t*1.086-.074,.148,1,.172,0xc59f77);
      if(i%3===0)band(i,t*1.672-.08,.16,.58,.087,brass);
    }
  }
}

/** Inlaid plates surround the existing control ring. The snowy arena
 * uses a compass, the rolling mill uses radial ribs and cast floor grates. */
export function floorMedallion(s:DistrictSite,x:number,z:number,r:number,style:'press'|'stars'|'dock'|'meridian') {
  const cold=style==='stars'||style==='dock', astro=style==='meridian'||style==='stars';
  s.path(x,z,r*1.03,r*1.03);
  const a=s.acc(x,z),n=48;
  const P=(i:number,d:number,h:number):V3=>{
    const t=tau*i/n,X=x+sin(t)*r*d,Z=z+cos(t)*r*d;
    return [X,s.h(X,Z)+h,Z];
  };
  const ring=(j:number,d:number,out:number,h:number,col:number,count=1)=>
    quad(a,P(j,d,h),P(j,out,h),P(j+count,out,h),P(j+count,d,h),col);
  for(let i=0;i<n;i++){
    ring(i,.01,.59,.053,cold?0x6183ae:astro?0x936953:0x423945);
    ring(i,.59,1.03,.054,cold?(i%2?0xa0bbd9:0xadc8d9):astro?(i%2?stone:ivory):(i%2?0x67565a:0x735c55));
    for(const d of [.27,.49,.67,.92,1])ring(i,d,d+.014,.095,cold?snow:gold);
    ring(i,.56,.59,.082,cold?blue:ink);
    if(astro){
      tri(a,P(i,.28,.117),P(i+.5,i%6?.58:.889,.117),P(i+1,.28,.117),i%6?gold:jade);
      ring(i,.94,.993,.123,cold?blue:jade,.36);
    } else {
      ring(i,.613,.869,.12,ink,.89);
      for(let j=0;j<3;j++)ring(i,.635+j*.082,.681+j*.082,.146,slate,.89);
      ring(i,.93,.992,.137,i%2?brass:ink,.953);
    }
  }
}

/** The original piers carry both mechanisms. The mill has external
 * return cylinders and overhead feeds. The observatory has crescent
 * brackets, chased silver inlays and crystal drops at the four tips. */
export function relayDetails(s:DistrictSite,ice:boolean){
  const y=s.h(0,0);
  for(const sign of sides) {
    const z=(ice?23:24)*sign;
    const f=frame(s.acc(0,z),0,y,z,sign>0?0:PI);
    const {a,p,box,drum,rod}=f;
    for(const t of sides){
      if(ice){
        for(const end of sides){
          const u=4.69*t,v=4.98*end;
          box(u,9.61,v,1.43,18.1,1.42,slate);
          box(u,10.1,v,1.51,12.53,1.46,blue);
          for(const h of [1.3,3.71,14.82,17.43]){
            box(u,h,v,1.92,.41,1.94,snow);
            box(u,h+.34,v,1.68,.26,1.8,brass);
          }
          a.prim(UNIT.ico,...p(u,18.63,v),1.55,3.64,1.55,arctic);
          const bow=(i:number):V3=>[t*(4.64+1.14*sin(i*.785)),4.03+i*2.88,v];
          for(let i=0;i<4;i++)rod(bow(i),bow(i+1),.41,snow);
        }
        const edge=(i:number):V3=>[t*(4.81+3.43*sin(i*PI/8)),18.31+i*1.83,0];
        for(let i=0;i<8;i++)rod(edge(i),edge(i+1),.43,gold);
        rod(edge(8),[t*2.8,34.12,0],.44,gold);
        a.prim(UNIT.ico,...p(t*2.8,34.16,0),2.24,4.19,2.24,arctic);
      } else {
        const u=t*5.79,v=4.81;
        drum(u,9.87,v,.82,19.7,ink);
        drum(u,11.66,v,.94,13.74,bronze);
        for(const h of [1.14,4.34,6.11,14.54,17.6,19.18])drum(u,h,v,1.117,.64,brass);
        box(u,10.65,v,.54,5.97,2.04,flame);
        rod([u,19.45,v],[t*3.99,24.2,.93],1.36,slate);
        for(const h of [6.04,13.65,16.64])box(u,h,0,.89,.46,10.97,brass);
        rod([t*3.4,25.67,-1.76],[t*2.24,29.17,-8.13],.961,bronze);
      }
    }
    box(0,.51,0,ice?10.58:12.43,1.1,ice?11.54:10.5,ice?blue:slate);
    box(0,1.11,0,ice?10.72:12.53,.24,ice?11.66:10.56,ice?snow:brass);
  }
}

/** Terraced freight aprons, with a breakwater cut into the cliff on
 * the Mediterranean coast and ribs of an abandoned hulk at Gull Quay. */
export function quayside(s:DistrictSite,x:number,z:number,torn:boolean) {
  const q=s.h(x,z),a=s.acc(x,z),cloth=torn?0x9e2338:jade;
  const pier=frame(a,x,q,z);
  for(const u of [-27.5,-22,-5.5,5.5,22,27.5]){
    const v=25.13;
    // Kept on the bollard line to preserve the loading apron.
    pier.box(u,.58,v,1.82,.83,1.48,bronze);
    pier.box(u,1,v,1.89,.13,1.52,stone);
    for(const t of sides) {
      pier.box(u+t*.78,.65,v,.13,1.03,1.53,ink);
      pier.rod([u-.73,.23,v+t*.764],[u+.73,.94,v+t*.764],.117,brass);
    }
    if(u<0) {
      pier.drum(u,1.55,v,.564,1.08,cloth);
      for(const h of [1.11,1.96])pier.drum(u,h,v,.601,.16,brass);
    }
    s.solid(x+u,q+.18,z+v,1.74,u<0?1.84:.91,1.44,0);
  }
  for(const u of [-14,12]) {
    const f=frame(a,x+u,s.h(x+u,z+20),z+20);
    for(const t of sides){
      // New load-bearing lattice and return pulleys ride on both jibs.
      f.box(t*1.45,20.19,6,.27,.29,35.92,cloth);
      for(let j=0;j<12;j++){
        const h=j%2?18.03:20.17,v=j*3-12;
        f.rod([t*1.45,h,v],[t*1.45,38.2-h,v+3],.239,torn?bronze:brass);
      }
      f.rod([t*4.95,7.06,4],[t*2.117,15.85,4],.547,cloth);
      f.box(t*4.97,2.31,4,1.23,.97,1.24,cloth);
      f.box(t*4.97,2.86,4,1.31,.18,1.34,gold);
      f.box(t*4.97,9.02,4,1.16,1.8,1.19,cloth);
      f.box(t*4.97,9.98,4,1.31,.2,1.29,brass);
    }
  }
  if(torn){
    const hulk=frame(a,x-44,.12,z+27,-.28);
    hulk.box(0,.01,0,16.42,1.84,2.39,0x402e25);
    for(let j=-5;j<=5;j++){
      const u=j*1.48,h=2.53+1.41*sin(j*1.93);
      for(const t of sides) {
        hulk.rod([u,.44,0],[u,1.42,2.13*t],.46,bronze);
        hulk.rod([u,1.42,2.13*t],[u,h+1.33,2.93*t],.414,bronze);
        if(j<-1||j>1)hulk.box(u,1.644,2.34*t,1.47,.48,.26,0x4a3632);
      }
    }
    hulk.rod([-5,0,0],[-3.6,9.41,4.85],.48,0x523627);
    hulk.rod([-6.8,6.21,3.16],[-.39,7.02,3.7],.35,bronze);
    hulk.rod([-3.6,9.41,4.85],[6,1.41,2],.11,ink);
    s.solid(x-44,-.63,z+27,16.47,2.28,4.36,-.28);
  } else {
    // Arched warehouse vaults close the high cliff between the two piers.
    for(let k=-2;k<=2;k++){
      const u=-36+2.21*k;
      const y=s.h(x+u,z+23);
      const f=frame(a,x+u,q,z+21);
      const height=q-y+1.1;
      f.box(0,-height/2,0,2.198,height,4.24,stone);
      f.box(.81,-height*.46,0,.57,height*.95,4.82,ivory);
      f.box(0,-height*.42,2.19,1.28,height*.68,.24,jade);
      f.box(0,-height*.41,2.39,.211,height*.62,.15,bronze);
      f.box(0,-.23,0,2.28,.56,5.11,ivory);
      f.box(0,.19,0,2.28,.25,5.37,brass);
      s.solid(x+u,y-1,z+21,2.2,height,4.24,0);
    }
  }
}
