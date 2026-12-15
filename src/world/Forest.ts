import { hash2, TAU, vnoise } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar, roots } from './Botany';
import { evergreen } from './Conifer';
import { elderFig } from './ElderFig';
import { wisteria } from './Wisteria';
import { GeoAcc } from './Geo';
import type { MapDef, TreeKind } from './MapDef';

type Hardwood='broad'|'maple'|'oak'|'birch'|'olive'|'jungle'|'cypress';
export type Species=TreeKind|'cedar'|'birch'|'maple'|'oak'|'elderFig'|'wisteria';
export type Level=0|1|2;
export const autumnWoods=(id:string)=>id==='oakheart'||id==='reactor';

/** Promote a few existing wild trees, never a planted hedge or an avenue.
 * Selection uses position hashes and local spacing, independent of gameplay RNG.
 * Rows of a shared species keep the same spacing when sectors change LOD. */
export function landmarkTrees(map:MapDef, overlaps:(x:number,z:number,r:number)=>boolean) {
  const wet=map.id==='hollowlands' || map.id==='dreadmarsh';
  const orchard=['valley','ironwood','kingsfall','warcamp','oakheart','briarwood','coast'].includes(map.id);
  const chosen:{x:number; z:number; radius:number}[]=[];
  return (tree:TreeKind,x:number,z:number,y:number) => {
    if(map.season==='Winter' || map.weather.precip!=='rain') return;
    const jungle=tree==='jungle';
    if(!jungle && (!(wet || orchard) || tree!=='broad' && tree!=='cypress')) return;
    const value=hash2(Math.floor(x*10),Math.floor(z*10),map.terrain.seed+632);
    const chance=jungle?.028:wet?.155:y<4?.12:.048;
    if(value>=chance || overlaps(x,z,8)) return;
    const giant=jungle || wet && value<.039 || map.id==='ironwood' && value<.013;
    const radius=giant?29:12;
    for(const p of chosen) if((p.x-x)**2+(p.z-z)**2 < (p.radius+radius)**2)return;
    chosen.push({x,z,radius});
    return giant?'elderFig':'wisteria';
  };
}

/** Neighbouring trees favour the same species. Damp margins favour birch.
 * Keep the trunk and collision centre in the authored tree's original place. */
export function speciesAt(map:MapDef, type:TreeKind, x:number, z:number, y:number):Species {
  if (type!=='broad' && type!=='pine' && type!=='fir') return type;
  const seed=map.terrain.seed;
  const patch=vnoise(x*0.029,z*0.029,seed+49);
  const pick=0.78*patch+0.22*hash2(Math.floor(x*11),Math.floor(z*11),seed+92);
  if (type==='pine') return pick<0.32 ? 'cedar' : type;
  if (type==='fir') return pick>0.74 ? 'cedar' : type;
  if (map.vegetation.treeA==='palm') return type;
  if (pick<0.18) return 'oak';
  if (pick>0.78 || y<2.45 && pick>0.52) return 'birch';
  return pick<(autumnWoods(map.id)?0.49:0.34) ? 'maple' : 'broad';
}

type Profile={ height:number; spread:number; depth:number; forks:number; wood:number; colors:number[]; autumn?:number[] };
const wood:Record<Hardwood,Profile>={
  broad:  { height:7.6,spread:3.25,depth:2.2, forks:6,wood:0x735039,colors:[0x3c5b34,0x65792f,0x8b983c,0xa7b84a],autumn:[0x934121,0xb66a1d,0xe19823,0xffcc4c] },
  oak:    { height:9.8,spread:4.75,depth:2.5, forks:8,wood:0x5c3f2c,colors:[0x304730,0x4a652f,0x758534,0x9d9b3b],autumn:[0x773725,0xb45420,0xe27c29,0xffb94a] },
  birch:  { height:9.6,spread:2.06,depth:2.77,forks:5,wood:0xcabda0,colors:[0x586c34,0x7c8934,0x9ca23a,0xc4c657],autumn:[0xae5f28,0xcc951d,0xf0af23,0xffde64] },
  maple:  { height:7.3,spread:2.96,depth:2.54,forks:6,wood:0x65402e,colors:[0x714123,0x965423,0xd68324,0xedb63c],autumn:[0x6a211a,0x992818,0xc9441a,0xe7781f] },
  olive:  { height:4.6,spread:2.54,depth:1.31,forks:5,wood:0x766148,colors:[0x454e30,0x707d51,0x909957,0xb2b675] },
  jungle: { height:12, spread:5.13,depth:2.12,forks:8,wood:0x5a4b31,colors:[0x1e4027,0x296037,0x497e37,0x839f37] },
  cypress:{ height:8.6,spread:1.05,depth:3.53,forks:4,wood:0x51412c,colors:[0x233928,0x2d5134,0x456235,0x61763b] },
};

/** Origin and colour of shed leaves, shared with the canopy model. */
export function leafSource(type:Species,autumn:boolean) {
  const p=wood[type as Hardwood];
  if(!p)return;
  const colors=autumn && p.autumn ? p.autumn : p.colors;
  return {height:p.height-1.28*p.depth, radius:p.spread*.71, light:colors[3], dark:colors[2]};
}

/** A canopy lobe has a shaded keel, ragged lower rim, and a broken sloping
 * sunlit plane above. Off-axis peaks and tear-outs break up the perimeter. */
export function lobe(g:GeoAcc, centre:V3, radius:number, h:number, c:number[], seed:number, lod:Level, tint=1) {
  const [x,y,z]=centre, n=lod===0?9:lod===1?6:5;
  const angle=hash2(seed,44)*TAU;
  const peak=polar(angle,0.23*radius,y+h,x,z), belly=polar(angle+2.73,0.15*radius,y-h*0.63,x,z);
  const node=(i:number,upper:boolean)=>{
    i%=n;
    const k=hash2(i,seed,42), r=(upper ? 0.48+k*0.35 : 0.74+k*0.42)*radius;
    return polar(angle+TAU*i/n+(upper?0.38:0),r,
      y+h*((upper?0.41:-0.35)+0.37*hash2(i,seed,72)),x,z);
  };
  for (let i=0;i<n;i++) {
    const a=node(i,false), b=node(i+1,false), tone=tint*(0.77+0.37*hash2(seed,i,38));
    tri(g,belly,a,b,c[i%3?1:0],tone*1.17);
    const u=node(i,true), v=node(i+1,true);
    tri(g,a,u,b,c[1],tone);
    tri(g,u,v,b,c[2],tone);
    tri(g,peak,v,u,c[3],tone);
    if(!lod && i%2) {
      const tip=polar(angle+TAU*(i+0.4)/n,radius*1.04,y-h*(0.18+hash2(seed,i,9)*0.22),x,z);
      tri(g,u,tip,a,c[2],tone);
      tri(g,u,b,tip,c[1],tone);
      tri(g,tip,b,a,c[1],tone);
    }
    // Draw individual small breaks along the fringe. The folded leaf groups
    // catch sunlight at different angles and let slivers of sky through.
    if(!lod && radius>0.65) {
      for(const origin of [a,u]) {
        const d=angle+TAU*i/n;
        const outer=polar(d,radius*(0.18+hash2(i,seed,35)*0.13),origin[1]-0.09*h,origin[0],origin[2]);
        const left=polar(d-1.22,radius*0.12,origin[1]-0.18*h,origin[0],origin[2]);
        const right=polar(d+1.13,radius*0.11,origin[1]-0.12*h,origin[0],origin[2]);
        const anchor=polar(d,-radius*0.19,origin[1]+h*0.057,origin[0],origin[2]);
        tri(g,anchor,right,outer,c[3],tone);
        tri(g,anchor,outer,left,c[2],tone);
        tri(g,outer,right,anchor,c[1],tone);
        tri(g,left,outer,anchor,c[2],tone);
      }
    }
  }
}

/** Moss forms hanging veils only on high branches. Each pair of ribbons
 * twists along the drop and ends at a different height. */
function hangingMoss(g:GeoAcc,start:V3,angle:number,drop:number,seed:number){
  const [x,y,z]=start;
  for(let i=0;i<2;i++){
    const a=angle+1.24, len=Math.min(drop*(.61+.39*hash2(i,seed,85)),y-2.48);
    if(len<1.2)continue;
    const p=polar(a,.39*i,y,x,z);
    const q=polar(a,.39*i+.41,y,x,z);
    const mid=polar(angle+.39,.44,y-.59*len,p[0],p[2]);
    const fold=polar(a+.78,.216,mid[1]-.19,mid[0],mid[2]);
    const end=polar(angle+.57,.31,y-len,p[0],p[2]);
    tri(g,p,q,mid,0x50773f);
    tri(g,q,p,mid,0x315942);
    tri(g,mid,q,fold,0x74913e);
    tri(g,q,mid,fold,0x437544);
    tri(g,mid,fold,end,0x95b24b);
    tri(g,fold,mid,end,0x578d45);
    const sprig=polar(a-1.61,.38,mid[1]-.6,mid[0],mid[2]);
    tri(g,mid,sprig,fold,0x82ac45);
    tri(g,sprig,mid,fold,0x547744);
  }
}

function hardwood(g:GeoAcc, species:Hardwood, lod:Level, autumn:boolean, seed:number) {
  const profile=wood[species], {wood:bark}=profile;
  const old=species==='oak', rainforest=species==='jungle', birch=species==='birch', thin=species==='cypress';
  const colors=autumn && profile.autumn ? profile.autumn : profile.colors;
  const h=profile.height*(seed%2?1.09:0.98);
  const r=profile.spread*(seed%2?0.92:1.06), w=profile.depth, joint=h-1.36*w;
  const thickness=rainforest?0.486:old?0.349:birch?0.204:0.261;
  const base:V3=[0,-0.26,0];
  const angle=2.3*seed;
  const fork=polar(angle,old?0.39:0.12,joint*(old?0.43:0.64));
  const top=polar(angle+3.72,thin?0.1:0.27,h-0.81*w);
  if(!lod) {
    roots(g,old?0x62422c:bark,thickness,seed,old?1.71:rainforest?2.35:1.03);
    limb(g,base,fork,thickness*1.28,thickness,bark,7);
    limb(g,fork,top,thickness*1.02,thickness*0.44,bark,6);
    if (birch) for (let i=0;i<12;i++) {
      const t=0.13+hash2(i,seed)*0.8;
      const y=base[1]+(fork[1]-base[1])*t, radius=thickness*(1.296-0.28*t);
      const p=polar(i*2.4,radius,y,fork[0]*t,fork[2]*t);
      const a=polar(i*2.4+0.58,radius,y+0.123,fork[0]*t,fork[2]*t);
      const b=polar(i*2.4-0.62,radius,y-0.058,fork[0]*t,fork[2]*t);
      const q=polar(i*2.4,radius,y+0.094,fork[0]*t,fork[2]*t);
      tri(g,p,q,a,0x503f32);
      tri(g,p,b,q,0x503f32);
    }
  } else {
    limb(g,base,top,thickness*1.16,thickness*0.55,bark,lod===1?4:3);
  }
  if(lod===2) {
    lobe(g,[top[0],h-w,top[2]],r*0.87,w,colors,2,lod);
    lobe(g,polar(angle,0.43*r,h-1.42*w),r*0.71,w*0.83,colors,seed,lod,0.9);
    return;
  }
  const count=lod===1?4:profile.forks;
  for(let i=0;i<count;i++) {
    const a=i*2.4+angle;
    const extent=r*(0.43+hash2(i,seed,6)*0.23);
    const centre=polar(a,extent,joint+w*(i/count-0.49)*0.94);
    const elbow=polar(a+0.21,extent*0.61,fork[1]*0.49+centre[1]*0.51);
    if(lod) {
      if (!thin) limb(g,fork,centre,thickness*0.56,thickness*0.16,bark,3);
    } else {
      limb(g,fork,elbow,thickness*0.71,thickness*0.43,bark,4);
      limb(g,elbow,centre,thickness*0.44,thickness*0.16,bark,4);
      if(i%2) limb(g,elbow,polar(a-0.51,extent,centre[1]),thickness*0.29,0.036,bark,3);
      if(rainforest||old&&i%2===0) hangingMoss(g,centre,a,rainforest?5.3:3.7,seed+i);
      if(thin && i>1) hangingMoss(g,polar(a,.56,h-1.14*w),a,3.1,seed+i);
    }
    lobe(g,centre,r*(0.49+hash2(seed,i,36)*0.14),w*(0.62+hash2(seed,i,12)*0.25),colors,seed+i,lod,0.86+0.19*i/count);
  }
  lobe(g,top,r*0.67,w*0.81,colors,seed+17,lod,1.05);
}

/** A winter snag forks at different heights and ends in crooked twigs. */
function snag(g:GeoAcc, lod:Level, seed:number) {
  const bark=0x634938, twist=seed*1.77, h=seed%2?6.9:5.5;
  const knee=polar(twist,0.19,h*0.52), top=polar(twist+2.8,0.5,h);
  if(!lod) roots(g,bark,0.24,seed);
  limb(g,[0,-0.14,0],knee,0.27,0.186,bark,lod?4:6);
  limb(g,knee,top,0.183,0.011,bark,lod?3:5);
  for(let i=0;i<[7,5,3][lod];i++){
    const a=twist+i*2.4, y=h*(0.31+0.074*i);
    const t=Math.max(0,(y-knee[1])/(h-knee[1]));
    const u=Math.min(1,y/knee[1])-t;
    const base:V3=[knee[0]*u+top[0]*t,y,knee[2]*u+top[2]*t];
    const elbow=polar(a,1.12,y+0.75), tip=polar(a+0.32,1.38,y+2);
    if(lod===2) { limb(g,base,tip,0.113,0.026,bark,3); continue; }
    limb(g,base,elbow,0.115,0.069,bark,4);
    limb(g,elbow,tip,0.073,0.016,bark,3);
    if(!lod) {
      limb(g,elbow,polar(a-0.48,1.88,y+1.24),0.057,0.014,bark,3);
      limb(g,tip,polar(a+0.15,1.65,y+2.53),0.026,0.008,bark,3);
    }
  }
}

function palm(g:GeoAcc, lod:Level, seed:number) {
  const h=seed%2?7.6:6.46, top:V3=[0.87,h,0];
  const bend:V3=[0.29,h*0.52,0], bark=0x8c6748;
  limb(g,[0,-0.2,0],bend,0.258,0.183,bark,lod?3:7);
  limb(g,bend,top,0.183,0.135,bark,lod?3:7);
  if(!lod) for(let i=0;i<7;i++) {
    const t=i/7;
    limb(g,[0.29*t,h*0.52*t,0],[0.29*t,h*0.52*t+0.093,0],0.278-0.08*t,0.246-0.08*t,0x67462e,7);
  }
  for(let i=0;i<[13,9,6][lod];i++) {
    const a=i*2.4+seed, reach=2.12+hash2(seed,i,2)*0.85;
    const arch=0.51+hash2(seed,i,3)*0.8;
    const p=(t:number,side=0):V3=>{
      const s=polar(a,reach*t,h+arch*(4*t-4.97*t*t),top[0]);
      return polar(a+1.57,side,s[1]-Math.abs(side)*0.74,s[0],s[2]);
    };
    const n=lod===2?2:lod===1?3:5;
    for(let j=0;j<n;j++){
      const t=j/n, u=(j+1)/n;
      for (const side of [-1,1]) {
        const left=p(t,side*(0.41-0.28*t)), right=p(u,side*(0.31-0.28*u));
        const color=side>0?0x427c39:0x709636;
        tri(g,p(t),p(u),left,color);
        tri(g,p(u),p(t),left,color,0.77);
        if(lod<2) {
          tri(g,p(u),right,left,color);
          tri(g,p(u),left,right,color,0.77);
        }
      }
    }
  }
}

/** Each variant only needs three shared geometries for the entire world. */
export function treeModel(species:Species, lod:Level, autumn=false, seed=0) {
  const g=new GeoAcc();
  switch(species) {
    case 'elderFig': elderFig(g,lod,seed,autumn); break;
    case 'wisteria': wisteria(g,lod,seed,autumn); break;
    case 'pine': case 'snowpine': case 'fir': case 'cedar': evergreen(g,species,lod,seed); break;
    case 'dead': snag(g,lod,seed); break;
    case 'palm': palm(g,lod,seed); break;
    case 'cactus': {
      const n=lod===0?7:lod===1?4:3;
      limb(g,[0,-0.2,0],[0,2.8,0],0.274,0.211,0x628052,n,0x82944e);
      for(const s of [-1,1]) {
        const y=1.54+s*0.22;
        limb(g,[0,y-0.29,0],[s*0.5,y,0],0.15,0.14,0x557345,n);
        limb(g,[s*0.5,y-0.12,0],[s*0.53,y+0.79,0],0.141,0.111,0x698b4d,n,0x889e58);
      }
      break;
    }
    default: hardwood(g,species,lod,autumn,seed);
  }
  return g.build();
}
