import { leafSpray } from './LeafSpray';
import { hash2, TAU } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { bole, leafLight, limb, polar, roots } from './Botany';
import type { Level } from './Forest';
import type { GeoAcc } from './Geo';

const bark=0x634641;
const jade=[0x204539,0x2c6750,0x5d9d55,0xa1c95d];
const gold=[0x593737,0x9e573a,0xcf813a,0xffc75b];

/** The mouth of every tassel is sewn into the canopy rim, including on
 * the simplified mesh. Stagger the two whorls below it to spiral the petals. */
function flowers(g:GeoAcc, rim:[V3,V3,V3], angle:number, length:number, seed:number, lod:Level, long:boolean, leaf:number[]) {
  const [left,root,right]=rim;
  const [x,y,z]=root;
  const width=long?0.14+0.135*hash2(seed,41):0.13;
  const sway=angle+1.7+hash2(seed,12)*2.3;
  const tip=polar(sway,0.085*length,y-length,x,z);
  const edge=(p:V3):V3=>{
    const t=lod?.18:.28;
    return [x+(p[0]-x)*t,y+(p[1]-y)*t,z+(p[2]-z)*t];
  };
  const mouth=[root,edge(right),edge(left)];
  const ring=(i:number,t:number,r:number)=>
    polar(angle+(i%3)*TAU/3+t,r*width,y-(t+0.13*hash2(seed,i%3,6))*length,
      x+0.08*Math.cos(angle),z+0.08*Math.sin(angle));
  const end=polar(sway,0.12,y-0.78*length,x,z);
  for(let i=0;i<3;i++) {
    const k=0.84+hash2(i,seed)*0.46;
    const a=mouth[i], b=mouth[(i+1)%3];
    if(lod) {
      tri(g,end,a,b,i===0?0xcb96f8:0x9359d5,k);
      if(i===0) {
        const bud=polar(angle+1.12,.21,end[1]+.33,end[0],end[2]);
        tri(g,a,bud,tip,0xf3bcff,k);
        tri(g,tip,bud,a,0xb78dfb,k);
      }
      continue;
    }
    const t=long?0.25:0.52;
    const c=ring(i,t,1), d=ring(i+1,t,1);
    tri(g,c,a,b,long?0x7647ab:leaf[1],k);
    tri(g,c,b,d,long?0x9658cf:leaf[2],k);
    if(!long) {
      tri(g,tip,c,d,i===0?0xbc85ed:0x8553c4,k);
      continue;
    }
    const e=ring(i,0.56,0.59), f=ring(i+1,0.56,0.59);
    tri(g,e,c,d,0xa875df,k);
    tri(g,e,d,f,0x965dcd,k);
    tri(g,end,e,f,0xbc86ef,k);
    // Scalloped leaves overlap the shoulder. Two loose tiers of petals
    // turn outward below them, ending in small cream-coloured buds.
    const turn=angle+(i+0.5)*TAU/3;
    const drape=polar(turn,1.48*width,c[1]-0.05*length,x,z);
    const spray=polar(turn+0.42,1.91*width,c[1]-0.13*length,x,z);
    const pearl=polar(turn+0.77,1.32*width,e[1]-0.12*length,x,z);
    tri(g,drape,a,b,leaf[i===1?1:2],k);
    tri(g,spray,c,d,i===1?0xd39af9:0xd098ff,k);
    tri(g,pearl,e,f,i===1?0xd49dff:0xffdcff,i===1?k:1.86);
    // Separate the blossom into fine trailers, visible against the
    // shadows even when viewing the crown from directly underneath.
    const shoot=polar(turn,1.98*width,y-(.52+.39*hash2(seed,i,46))*length,x,z);
    const point=polar(turn+.27,1.89*width,shoot[1]-.18,x,z);
    tri(g,c,spray,shoot,0xae74e9,k);
    tri(g,shoot,spray,c,0x844db7,k);
    tri(g,spray,point,shoot,0xe6afff,1.47);
    tri(g,shoot,point,spray,0xd196ff,1.39);
    if(i===0) {
      const bend=polar(sway+1.6,0.13,end[1]-0.18,end[0],end[2]);
      tri(g,e,bend,end,0xc78df3,k);
      tri(g,end,bend,tip,0xeab5ff,k);
      tri(g,end,bend,e,0xa870dc,k);
      tri(g,tip,bend,end,0xeab5ff,k);
    }
  }
}

/** Crown and hanging clusters share a rim. Even at a distance the silhouette
 * keeps its six distinct tiers and a lavender underside. */
function crown(g:GeoAcc, centre:V3, r:number, h:number, seed:number, lod:Level, leaf:number[], hero=false) {
  const first=g.nor.length;
  const [x,y,z]=centre, turn=TAU*hash2(seed,19);
  const top=polar(turn,0.18*r,y+h,x,z);
  const base=polar(turn+2.6,0.13*r,y-(lod===2?2.18:h*0.63),x,z);
  const rim=(i:number)=>{
    i%=12;
    const radius=r*(0.88+hash2(seed,i,51)*0.22+(lod===2?0.16:lod===1?0.08:0));
    return polar(turn+i*TAU/12,radius,y-h*(hash2(seed,i,18)*0.34-0.03),x,z);
  };
  const upper=(i:number)=>polar(turn+(i%12)*TAU/12,r*0.67,y+h*(0.48+hash2(seed,i%12,3)*0.32),x,z);
  const step=lod===2?3:2;
  for(let i=0;i<12;i+=step) {
    const a=rim(i), b=rim(i+step);
    const tone=0.82+hash2(i,seed,41)*0.34;
    if(lod) {
      tri(g,base,a,b,lod===2?0x9063ba:leaf[0],tone);
      tri(g,top,b,a,leaf[2],tone);
      if(lod===2) continue;
      const short=polar(turn+(i+1)*TAU/12,r*1.03,y-.63-hash2(seed,i,6)*.62,x,z);
      tri(g,short,a,b,leaf[1],tone);
    } else {
      const u=upper(i), v=upper(i+2), m=rim(i+1);
      tri(g,base,a,m,leaf[0],tone);
      tri(g,base,m,b,leaf[1],tone);
      tri(g,a,u,m,leaf[1],tone);
      tri(g,m,u,v,leaf[2],tone);
      tri(g,m,v,b,leaf[1],tone);
      tri(g,top,v,u,leaf[3],tone);
      const angle=turn+(i+1)*TAU/12;
      const tip=polar(angle-0.09,r*1.11,m[1]-0.58-hash2(seed,i,9)*0.8,x,z);
      tri(g,tip,a,u,leaf[2],tone);
      tri(g,tip,u,m,leaf[3],tone);
      tri(g,u,a,tip,leaf[1],tone);
      tri(g,m,u,tip,leaf[1],tone);
      if(hero || i%6===0) leafSpray(g,m,angle,r*.27,leaf[2],leaf[0],seed+i);
      if(hero) leafSpray(g,u,angle-.47,r*.26,leaf[3],leaf[1],seed-i);
      flowers(g,[a,m,b],angle,0.93+hash2(seed,i,6)*1.38,seed+i,0,false,leaf);
    }
    const angle=turn+i*TAU/12;
    const length=Math.min(a[1]-3.15,1.95+hash2(seed,i,36)*1.92);
    const side=lod?2:1;
    flowers(g,[rim(i+12-side),a,rim(i+side)],angle,length,seed+i,lod,true,leaf);
  }
  leafLight(g,first);
}

export function wisteria(g:GeoAcc,lod:Level,seed:number,autumn:boolean, detail:"hero"|"close"="close"):void {
  const angle=seed*2.4, leaf=autumn?gold:jade;
  const base:V3=[0,-0.28,0];
  const fork=polar(angle,0.38,3.24);
  const crook=polar(angle+2.27,0.64,5.68);
  const knot=polar(angle+3.58,0.68,8.44);
  const summit=polar(angle+1.12,0.76,11.45);
  if(lod===2) {
    limb(g,base,summit,0.45,0.15,bark,3);
  } else {
    if(!lod) roots(g,bark,0.37,seed,1.67);
    if(lod) limb(g,base,fork,.46,.36,bark,3);
    else bole(g,base,fork,.46,.36,bark,seed);
    limb(g,fork,crook,0.36,0.28,bark,lod?3:6);
    if(lod) limb(g,crook,summit,0.29,0.09,bark,3);
    else {
      limb(g,crook,knot,0.29,0.22,bark,6);
      limb(g,knot,summit,0.22,0.09,bark,5);
      // An older stem winds around the trunk and joins it just above the fork.
      let last=polar(angle,0.51,0.04);
      for(let i=1;i<=8;i++) {
        const t=i/8;
        const next=polar(angle+t*TAU,0.454-0.16*t,t*3.54,fork[0]*t,fork[2]*t);
        limb(g,last,next,0.166-0.08*t,0.156-0.08*t,0x765348,3);
        last=next;
      }
    }
  }
  for(let i=0;i<5;i++) {
    const turn=angle+i*2.4+0.21*hash2(seed,i,8);
    const reach=3.51-0.26*i+0.29*hash2(i,seed,21);
    const y=7.02+i*0.82+hash2(seed,i,1)*0.29;
    const centre=polar(turn,reach,y);
    const from=i<2?fork:i===4 && !lod?knot:crook;
    if(lod===2) {
      const p=polar(angle+1.12,0.76*from[1]/summit[1],from[1]);
      const q:V3=[p[0],p[1]+0.53,p[2]];
      tri(g,p,q,centre,bark);
      tri(g,q,p,centre,bark);
    } else if(lod===1) {
      limb(g,from,centre,0.2,0.07,bark,3);
    } else {
      const elbow=polar(turn-0.56,reach*0.44,from[1]+(y-from[1])*0.52);
      const bend=polar(turn-0.23,reach*0.92,y-1.55);
      const twig=polar(turn+0.34,reach+0.78,y);
      limb(g,from,elbow,0.225,0.18,bark,5);
      limb(g,elbow,bend,0.18,0.115,bark,4);
      limb(g,bend,centre,0.115,0.06,bark,4);
      limb(g,bend,twig,0.082,0.033,bark,3);
    }
    crown(g,centre,2.11+0.37*hash2(seed,i,8),1.53,seed+i*17,lod,leaf,detail==="hero");
  }
  crown(g,summit,2.86,1.81,seed+85,lod,leaf,detail==="hero");
}
