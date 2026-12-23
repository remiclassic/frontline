import { leafSpray } from './LeafSpray';
import { hash2, TAU } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { bole, leafLight, limb, polar, roots } from './Botany';
import type { Level } from './Forest';
import type { GeoAcc } from './Geo';

// An emergent tree. Branches pull away from the trunk in a spiral,
// leaving windows of sky between the three main limbs.
const bark=0x54343b, light=0x826049;
const spring=[0x245e55,0x287c61,0x4faa74,0x95cf64];
const fall=[0x613044,0x9c3741,0xdb632b,0xffad49];

/** Broad horizontal fans of leaves. Break up the lower silhouette into
 * cascades of smaller fans, concentrating the warm colour on the ridges. */
function fan(g:GeoAcc, at:V3, r:number, h:number, c:number[], seed:number, lod:Level, hero=false) {
  const first=g.nor.length;
  const [x,y,z]=at, n=[10,6,4][lod], angle=TAU*hash2(seed,17);
  const peak=polar(angle,.23*r,y+h,x,z), keel:V3=[x,y-h*.66,z];
  const point=(i:number,d:number,t:number,s=0)=>polar(angle+i*TAU/n+s,d*r,y+h*t,x,z);
  const rim=(i:number)=>point(i%n,.76+hash2(i%n,seed,4)*.46,hash2(i%n,seed,2)*.61-.39);
  for(let i=0;i<n;i++){
    const a=rim(i), b=rim(i+1), shade=.74+hash2(i,seed,3)*.44;
    if(lod===1 && r>3.5 && i%2===0) {
      // Preserve the hanging scallops on the main tiers at distance.
      const edge=point(i+.54,1.06,-.4-.27*hash2(i,seed,7));
      tri(g,keel,a,edge,c[0],shade);
      tri(g,keel,edge,b,c[1],shade);
      tri(g,peak,b,edge,c[1],shade);
      tri(g,peak,edge,a,c[2],shade*1.16);
      continue;
    }
    tri(g,keel,a,b,c[i%3?0:1],shade);
    if(lod){
      tri(g,peak,b,a,c[i%3?2:3],shade);
      continue;
    }
    const top=point(i,.66,.55,.23), next=point(i+1,.66,.55,.23);
    tri(g,peak,next,top,c[3],shade);
    tri(g,top,b,a,c[1],shade);
    tri(g,top,next,b,c[2],shade);
    const slit=point(i+.48,.97,.08), tip=point(i+.29,1.13,-.32-.43*hash2(seed,i,39));
    tri(g,top,slit,tip,c[2],shade);
    tri(g,top,tip,a,c[2],shade*.94);
    tri(g,a,tip,slit,c[1],shade);
    if(hero || i%4===0) leafSpray(g,tip,angle+(i+.3)*TAU/n,r*.16,c[2],c[1],seed+i);
    // Small sprays on the sunny rim.
    const bud=point(i+.25,.85,.55), leaf=point(i+.06,1.1,.21);
    tri(g,a,bud,leaf,c[3],shade);
    tri(g,leaf,bud,a,c[2],shade);
  }
  leafLight(g,first);
  // Overlapping smaller clumps soften the large facets of the skyline.
  if(!lod)for(let i=0;i<n;i+=2) fan(g,point(i,.78,.11),r*(.38+.18*hash2(seed,i,9)),h*.82,c,seed+i,1);
}

// Hanging aerial roots, with little luminous calyxes at their tips.
function streamer(g:GeoAcc, from:V3, length:number, a:number) {
  const [x,y,z]=from;
  const knee=polar(a,.62,y-length*.47,x,z), end=polar(a+1.74,.28,y-length,x,z);
  limb(g,from,knee,.11,.074,0x335740,3);
  limb(g,knee,end,.074,.043,0x45966f,3);
  for(let i=0;i<5;i++){
    const t=i*.18+.08;
    const l=polar(a,.62*t,y-length*.47*t,x,z);
    const u=polar(a+2.4*i,.45,l[1]-.58,l[0],l[2]);
    const v=polar(a+2.4*i+.67,.28,l[1]-.25,l[0],l[2]);
    tri(g,l,u,v,0x76bc70);
    tri(g,v,u,l,0x329272);
  }
  const tip:V3=[end[0],end[1]-1.14,end[2]];
  const p=(i:number)=>polar(a+i*TAU/4,.28,end[1]-.61,end[0],end[2]);
  for(let j=0;j<4;j++){
    tri(g,end,p(j+1),p(j),0x38d9b4,2);
    tri(g,tip,p(j),p(j+1),0x7fffff,4);
  }
}

export function elderFig(g:GeoAcc, lod:Level, seed:number, autumn:boolean, detail:"hero"|"close"="close") {
  const angle=seed*2.4, c=autumn?fall:spring;
  const base:V3=[0,-.32,0], fork:V3=[.13,4.65,-.19];
  if(!lod) roots(g,bark,.59,seed,2.74);
  if(lod===2){
    limb(g,base,fork,.65,.51,bark,3);
  }else{
    if(lod) limb(g,base,fork,.63,.52,bark,4);
    else bole(g,base,fork,.63,.52,bark,seed);
    if(!lod)for(let j=0;j<5;j++){
      const a=angle+j*TAU/5;
      const heel=polar(a,1.69,-.28), mid=polar(a+.39,.63,1.49);
      limb(g,heel,mid,.23,.34,j%2?bark:light,5);
      limb(g,mid,polar(a+1.16,.37,5.01),.34,.22,bark,5);
    }
  }
  for(let j=0;j<3;j++){
    const a=angle+2.15*j, h=[24.8,19.5,16.2][j];
    const span=j===0?3.4:7.6+hash2(j,seed,6)*2;
    const elbow=polar(a-.99,4.65,9.4-j*.86), wrist=polar(a-.38,span*.96,h-4.2);
    const top=polar(a,span,h);
    if(lod===2){
      if(j===0)limb(g,fork,top,.57,.28,bark,3);
      else {
        limb(g,fork,elbow,.57,.44,bark,3);
        limb(g,elbow,top,.44,.28,bark,3);
      }
    }else{
      const n=lod?3:7;
      const heel=polar(a-1.43,2.37,6.1-j*.18);
      const bend=polar(a-.92,span*.68,12.9-j*.83);
      limb(g,fork,heel,.64,.62,bark,n);
      limb(g,heel,elbow,.62,.57,bark,n);
      limb(g,elbow,bend,.57,.53,bark,n);
      limb(g,bend,wrist,.54,.45,bark,n);
      limb(g,wrist,top,.46,.27,bark,n);
      // A second fork sweeps out on the other side of the first.
      const spur=polar(a-1.2,span+1.2,h-4.5);
      const turn=polar(a-1.12,span-.17,h-6);
      limb(g,elbow,turn,.26,.185,light,lod?3:5);
      limb(g,turn,spur,.19,.08,bark,lod?3:4);
      fan(g,spur,3.69,1.95,c,seed+9+j,lod,detail==="hero");
      if(!lod){
        for(let k=0;k<6;k++){
          const t=a+k*1.05, p=polar(t,4.4,h-.25,top[0],top[2]);
          streamer(g,p,4.1+hash2(k,seed,j)*5.9,t);
        }
        const arch=polar(a+.31,4.6,h-6.7);
        limb(g,bend,arch,.29,.22,light,5);
        limb(g,arch,top,.225,.14,light,5);
        // Wind-borne epiphytes fan out of the branch crooks.
        for(const anchor of [elbow,wrist,turn]){
          for(let i=0;i<(detail==="hero"?8:5);i++){
            const s=a+i*2.4, [x,y,z]=anchor;
            const ridge=polar(s,.72,y+.84,x,z);
            const tip=polar(s,1.16,y+.4+hash2(i,j,seed),x,z);
            for(const sign of [-1,1]){
              const edge=polar(s+.24*sign,.73,y+.6,x,z);
              tri(g,anchor,ridge,edge,c[2]);
              tri(g,ridge,tip,edge,c[3]);
              tri(g,edge,tip,ridge,c[1]);
              tri(g,edge,ridge,anchor,c[1]);
            }
          }
        }
      }
    }
    fan(g,top,j?6.6:8.4,j?3.1:3.8,c,seed+j,lod,detail==="hero");
  }
}
