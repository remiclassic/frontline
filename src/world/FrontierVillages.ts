import { Color } from 'three/webgpu';
import { polyDist } from '../core/math';
import type { DistrictSite } from './District';
import { UNIT } from './Geo';
import { frame, type Frame } from './WorksCraft';
import { gonfalon } from './WonderCraft';

const signs=[-1,1], pi=Math.PI;
const oak=0x6a3e29, beam=0x432d30, ash=0xb78048, ice=0xd8eaff, brass=0xe9ae42;
const amber=new Color(2.68,1.27,.29),gold=new Color(1.94,.824,.184);
const slate=0x324266, plum=0x603143, leaf=0x1a6259;

function casement(f:Frame,u:number,h:number,d:number,lit:boolean){
  const {box}=f;
  box(u,h,d,1.54,1.78,.21,beam);
  box(u,h,d+.12,1.18,1.46,.14,lit?amber:gold);
  box(u,h,d+.22,.094,1.58,.11,oak);
  box(u,h+.23,d+.23,1.31,.092,.12,oak);
  box(u,h-.883,d+.11,1.78,.14,.44,ash);
}

// The attic of an existing home stays bound to its destructible roof.
// All work on the street side stops above the working doors and panes.
function upperStorey(f:Frame,w:number,d:number,h:number,rise:number,cold:boolean,style:number) {
  const {a,p,box,rod,yaw}=f;
  const end=d*.5,half=w*.5,eave=half+.81;
  const ridge=h+rise+.23, pitch=Math.atan2(rise+.24,eave);
  const tile=style%2?slate:plum,cloth=cold?0x28508b:leaf;
  for(const k of signs){
    // Independent snow cap and return fascia give the eaves thickness.
    const run=Math.hypot(eave,rise+.24),mid=h+rise*.5+.091;
    box(k*eave*.5,mid,0,run+.22,.29,d+1.57,tile,0,-pitch*k);
    if(cold)box(k*(eave*.5+.059),mid+.199,0,run+.24,.243,d+1.71,ice,0,-pitch*k);
    else for(let j=1;j<5;j++){
      const t=j*.2;
      box(k*eave*t,ridge-t*(rise+.24)+.136,0,.166,.078,d+1.65,0x534864,0,-pitch*k);
    }
    box(k*eave,h-.14,0,.25,.39,d+1.7,beam);
    for(const t of signs){
      rod([0,ridge,end*t+.86*t],[k*eave,h,end*t+.86*t],.304,oak);
      box(k*(half-.067),h*.51,t*end,.32,h+.13,.33,beam);
      rod([k*(half-.1),h-2.22,t*(end+.21)],[k*(half-1.95),h-.13,t*(end+.21)],.248,ash);
      box(k*half,h-1.56,t*(end-1.38),.297,3.04,.24,beam);
    }
    const g=frame(a,...p(0,0,k*end),yaw+(k<0?pi:0));
    g.box(0,h-.14,.13,w+.77,.31,.5,beam);
    g.box(0,h-2.51,.13,w+.46,.344,.42,oak);
    g.box(0,h-2.37,.227,w+.56,.11,.37,ash);
    for(const t of signs)casement(g,t*w*.199,h-1.28,.18,k===1||t===1);
    casement(g,0,h+1.02,.56,true);
    for(const t of signs){
      g.rod([t*.92,h+.071,.62],[t*(half-.15),h+.521,.62],.17,beam);
      g.box(1.19*t,h+.9,.58,.19,1.87,.22,oak);
    }
    if(k===-1||style===1) {
      g.box(0,h-2.44,.81,w+.22,.27,1.65,beam);
      g.box(0,h-1.64,1.65,w+.51,.14,.21,cold?ice:ash);
      for(let j=-4;j<=4;j++)g.box(j*w/8,h-2.06,1.617,.15,.96,.167,oak);
      for(const t of signs)g.rod([w*t*.387,h-3.16,.18],[w*t*.387,h-2.497,1.48],.22,oak);
    }
    // One projecting dormer, with its own ridge and light.
    const lateral=frame(a,...p(k*half*.79,0,k*.17*d),yaw+k*pi/2);
    lateral.box(0,h+.77,-.81,2.52,1.86,1.96,oak);
    lateral.a.prim(UNIT.prism,...lateral.p(0,h+2.07,-.74),2.93,1.29,2.31,tile,0,lateral.yaw);
    for(const t of signs)
      lateral.box(t*.753,h+2.08,-.72,2.088,.264,2.38,cold?ice:slate,0,-t*.657);
    casement(lateral,0,h+.861,.29,true);
    if(cold)for(let j=-3;j<=3;j++){
      const L=.34+.613*Math.sin(j*2+style)**2;
      a.prim(UNIT.cone,...p(k*eave,h-.13-L*.5,j*d*.143),.23,L,.244,0xadd9f8,pi);
    }
  }
  box(0,ridge+.14,0,.37,.39,d+2.07,cold?ice:oak);
  gonfalon(a,p(0,h-.21,end+.58),yaw,1.34,2.98,cloth,cold?'star':'sprig');
}

// Compact mountain inns and granaries occupy only surveyed empty lots.
// Their masonry drops to the low corner while the timber floor stays level.
function lodge(w:DistrictSite,x:number,z:number,yaw:number,size:number,style:number,cold:boolean) {
  const W=8.66*size,D=9.58*size,H=style===1?8.43:5.99;
  if(polyDist(w.map.roads,x,z)<Math.hypot(W,D)*.5+4.83||!w.clear(x,z,W+3.58,D+4.14,yaw))return;
  const base=frame(w.acc(x,z),x,0,z,yaw);
  const levels=[w.h(x,z)];
  for(const t of signs)for(const k of signs) {
    const [X,,Z]=base.p(t*W/2,0,k*D/2);
    levels.push(w.h(X,Z));
  }
  const top=Math.max(...levels),bottom=Math.min(...levels)-.82;
  if(top-bottom>5.81)return;
  const f=frame(base.a,x,top,z,yaw),{p,a,box}=f;
  const rise=3.19*size+(cold?.98:.25);
  box(0,(bottom-top)/2+.31,0,W+.22,top-bottom+.76,D+.22,0x756977);
  box(0,H*.5,0,W,H,D,cold?0x834f3a:style===1?0xb05b40:0xe3bc85);
  box(0,.86,0,W+.32,.31,D+.26,cold?0xa8b5ca:0x977562);
  box(0,H-1.245,0,W+.15,2.47,D+.17,cold?0xb59376:0xf7d6a2);
  a.prim(UNIT.prism,...p(0,H+rise/2,0),W+1,rise,D+.73,0xefcca2,0,yaw);
  upperStorey(f,W,D,H,rise,cold,style);
  for(const k of signs) {
    const g=frame(a,...p(k*W*.5,0,0),yaw+pi*k/2);
    g.box(0,H-2.48,.09,D,.32,.38,beam);
    for(const j of [-1,0,1]) {
      casement(g,j*D*.29,2.11,.077,j===0);
      if(H>7)casement(g,j*D*.29,H-1.31,.138,j!==0);
    }
    for(const side of signs) {
      g.box(side*.143*D,H*.49,.114,.31,H,.34,oak);
      g.rod([side*D*.15,H-1.66,.19],[side*D*.342,H-.074,.19],.22,beam);
    }
    casement(f,k*W*.32,2.09,D*.5+.059,true);
  }
  // Battened shutters under a pitched porch at the delivery bay.
  box(0,1.67,D*.5+.131,2.64,3.31,.312,beam);
  for(const t of signs){
    box(t*.581,1.81,D*.5+.297,1.113,2.71,.147,oak);
    f.rod([t*1.04,.62,D*.5+.42],[0,2.97,D*.5+.42],.148,ash);
    box(t*1.25,3.61,D*.5+.81,2.77,.29,2.14,cold?ice:slate,0,-t*.33);
    box(t*1.54,2.86,D*.5+.64,.43,.746,.44,amber);
    box(t*1.54,3.27,D*.5+.64,.68,.14,.67,brass);
  }
  const chimney=frame(a,...p(.248*W,H+rise,-D*.267),yaw);
  chimney.box(0,-.73,0,1.22,5.12,1.26,0x8b5143);
  chimney.box(0,1.84,0,1.64,.39,1.78,cold?ice:0x984134);
  chimney.box(0,2.04,0,1.08,.13,1.09,beam);
  w.solid(x,bottom,z,W+.16,top-bottom+H+rise*.52,D+.19,yaw);
  w.reserve(x,z,W*.5+1.13,D*.5+1.42,yaw);
}

export function frontierVillages(w:DistrictSite) {
  const cold=w.map.id==='ember-pass';
  if(!cold&&w.map.id!=='big-valley')return;
  for(const house of w.shells) {
    const {x,y,z,w:W,d:D,yaw,h}=house;
    // Active chimneys extend the shell height, without raising its eaves.
    const chalet=h>=8.19&&h<8.9&&W>=7.5&&W<=9.5&&D>=6.5&&D<=8;
    if(house.kind!=='house'||(cold?!chalet:W!==10||D!==14))continue;
    const a=w.adorn?.(x,z)??w.acc(x,z);
    upperStorey(frame(a,x,y,z,yaw),W,D,cold?5.4:5,cold?2.8:2.6,cold,0);
  }
  const plots=cold?
    [[-180,96,1.13,.95,0],[-182,115,1.48,1.31,1],[-168,133,1.95,1.18,2],
     [-154,143,2.65,.98,0],[-141,87,.88,.91,0],[-163,111,1.46,.94,0],[-191,130,1.87,1.08,2]]:
    [[69,249,-2.81,1.02,0],[84,254,-2.88,1.31,1],[100,244,-2.41,1.09,2],
     [117,224,-1.97,.97,0],[55,242,2.64,.89,0],[111,207,-1.46,1.08,2]];
  for(const [x,z,yaw,k,style] of plots)lodge(w,x,z,yaw,k,style,cold);
  // Snow pines and orchard crowns gather behind the roofs instead of
  // being scattered across the hunt route or the open village centre.
  for(const [x,z] of cold?[[-173,124],[-170,98],[-171,141],[-150,135],[-160,88],[-193,119]]:
    [[62,254],[75,265],[99,257],[111,244],[121,217],[51,237]]) {
    if(!w.clear(x,z,3.42,3.42,0)||polyDist(w.map.roads,x,z)<7.2)continue;
    const y=w.h(x,z);
    w.plant(cold?'snowpine':'olive',x,y-.28,z,1.27,1.14,z*.22,1.08,1,.96);
    w.solid(x,y-.29,z,.71,3.48,.71,0);
  }
}
