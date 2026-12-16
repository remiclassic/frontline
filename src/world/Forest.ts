import { hash2, TAU, vnoise } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { bole, leafLight, limb, polar, roots } from './Botany';
import { evergreen } from './Conifer';
import { elderFig } from './ElderFig';
import { wisteria } from './Wisteria';
import { GeoAcc } from './Geo';
import type { MapDef, TreeKind } from './MapDef';

type Hardwood='broad'|'maple'|'oak'|'birch'|'olive'|'jungle'|'cypress';
export type Species=TreeKind|'cedar'|'larch'|'birch'|'maple'|'oak'|'elderFig'|'wisteria';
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
  // Golden larches dominate the railway cut, with red maples at the
  // bottom of the slope. The high ridge keeps its dark evergreen crest.
  if(type==='fir' && map.id==='briarwood'){
    if(y>21 && pick>.29) return 'fir';
    const fall=hash2(Math.floor(x*5),Math.floor(z*5),seed+301);
    return fall<.28?'maple':fall<.39?'broad':fall<.9?'larch':'fir';
  }
  if (type==='pine') return pick<0.32 ? 'cedar' : type;
  if (type==='fir') return pick>0.74 ? 'cedar' : type;
  if (map.vegetation.treeA==='palm') return type;
  if (pick<0.18) return 'oak';
  if (pick>0.78 || y<2.45 && pick>0.52) return 'birch';
  return pick<(autumnWoods(map.id)?0.49:0.34) ? 'maple' : 'broad';
}

type Profile={ height:number; spread:number; depth:number; forks:number; wood:number; colors:number[]; autumn?:number[] };
const wood:Record<Hardwood,Profile>={
  broad:  { height:7.6,spread:3.32,depth:2.2, forks:6,wood:0x735039,colors:[0x304929,0x526e30,0x7a9b39,0xacca51],autumn:[0x934121,0xb66a1d,0xe19823,0xffcc4c] },
  oak:    { height:9.8,spread:4.75,depth:2.5, forks:8,wood:0x5c3f2c,colors:[0x304730,0x4a652f,0x758534,0x9d9b3b],autumn:[0x773725,0xb45420,0xe27c29,0xffb94a] },
  birch:  { height:9.6,spread:2.06,depth:2.77,forks:5,wood:0xcabda0,colors:[0x586c34,0x7c8934,0x9ca23a,0xc4c657],autumn:[0xae5f28,0xcc951d,0xf0af23,0xffde64] },
  maple:  { height:8.1,spread:3.17,depth:2.26,forks:6,wood:0x65402e,colors:[0x714123,0x965423,0xd68324,0xedb63c],autumn:[0x923328,0xc04a21,0xe85a1e,0xff9821] },
  olive:  { height:4.6,spread:2.54,depth:1.31,forks:5,wood:0x766148,colors:[0x454e30,0x707d51,0x909957,0xb2b675] },
  jungle: { height:12, spread:5.13,depth:2.12,forks:8,wood:0x5a4b31,colors:[0x1c4035,0x216946,0x43884d,0x9cbd3e] },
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
export function lobe(g:GeoAcc, centre:V3, radius:number, h:number, c:number[], seed:number, lod:Level, tint=1, outline=false, droop=0) {
  const [x,y,z]=centre, n=lod===0?7:lod===1?5:4;
  const first=g.nor.length;
  const angle=hash2(seed,44)*TAU;
  const peak=polar(angle,0.23*radius,y+h,x,z), belly=polar(angle+2.73,0.15*radius,y-h*0.63,x,z);
  const node=(i:number)=>{
    i%=n;
    const k=hash2(i,seed,42), r=(.61+k*.31+(outline?.12:0))*radius;
    return polar(angle+TAU*i/n,r,y+h*(-.23+.57*hash2(i,seed,72)-droop*k),x,z);
  };
  for (let i=0;i<n;i++) {
    const a=node(i), b=node(i+1), tone=tint*(.84+.29*hash2(seed,i,38));
    if(outline){
      // The flank of a far crown needs just one ridge and a shaded base.
      tri(g,peak,b,a,c[i%2?2:3],tone);
      tri(g,belly,a,b,c[1],tone);
      continue;
    }
    // A folded spray on every sector. The outer apex alternates in height
    // and hangs below the inner rim. Keep these folds at middle distance.
    const d=angle+TAU*(i+.48)/n;
    const u=polar(d-.09,radius*(.66+.25*hash2(i,seed,55)),y+h*(.32+.51*hash2(seed,i,72)),x,z);
    tri(g,peak,b,u,c[2],tone);
    tri(g,peak,u,a,c[3],tone);
    if(lod===2) {
      tri(g,u,b,a,c[1],tone);
      tri(g,belly,a,b,c[1],tone);
      continue;
    }
    const fall=hash2(seed,i,9);
    const tip=polar(d+.13,radius*(.96+.19*hash2(i,seed,83)),y-h*(.13+.35*fall+.7*droop),x,z);
    tri(g,u,tip,a,c[2],tone);
    tri(g,u,b,tip,c[1],tone*1.17);
    tri(g,belly,a,tip,c[i%3?1:0],tone);
    tri(g,belly,tip,b,c[1],tone*.8);
    if(lod && i%2===0)continue;
    // A bright, short cluster pitches out over the shadowed lower fold.
    const outer=polar(d-.13,1.18*radius,u[1]-.15*h,x,z);
    const edge=polar(d+.16,1.07*radius,u[1]-.37*h,x,z);
    tri(g,u,edge,outer,c[3],tone);
    tri(g,outer,edge,u,c[2],tone);
    if(lod)continue;
    if(i%3===1){
      const bud=polar(d-.32,1.09*radius,u[1]+.11*h,x,z);
      tri(g,a,u,bud,c[3],tone);
      tri(g,bud,u,a,c[2],tone);
    }
    // One sunlit folded leaf and a pair of smaller, pendulous leaflets.
    // The lower tier is visible from below. Its stems share the rim of
    // the coarser mesh, so the canopy keeps its gesture as detail falls away.
    const ridge=polar(d-.05,1.18*radius,y+h*(.15+.17*hash2(i,seed,6)),x,z);
    const lip=polar(d+.08,radius*(1.26+.15*hash2(i,seed,51)),tip[1]+.16*h,x,z);
    tri(g,edge,lip,ridge,c[3],tone);
    tri(g,ridge,lip,edge,c[2],tone);
    for(const side of [-1,1]){
      const end=polar(d+side*.17,(side<0?1.24:1.09)*radius,
        tip[1]-h*(side<0?.08:.19)*(1+fall+droop),x,z);
      const sidePoint=side<0?ridge:lip;
      tri(g,sidePoint,tip,end,c[2],tone);
      tri(g,tip,sidePoint,end,c[1],tone);
    }
  }
  leafLight(g,first);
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
  const droop=birch?.23:rainforest?.19:species==='maple'?.11:thin?.07:0;
  const base:V3=[0,-0.26,0];
  const angle=2.3*seed;
  const fork=polar(angle,old?.49:thin?.09:.21,joint*(old?.43:.64));
  const top=polar(angle+3.72,thin?0.1:0.27,h-0.81*w);
  if(!lod) {
    roots(g,old?0x62422c:bark,thickness,seed,old?1.71:rainforest?2.35:1.03,
      rainforest?0x628436:old||species==='broad'?(autumn?0x928437:0x778033):0);
    bole(g,base,fork,thickness*1.17,thickness,bark,seed);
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
  } else if(lod===1) {
    limb(g,base,fork,thickness*1.22,thickness,bark,4);
    limb(g,fork,top,thickness,thickness*.42,bark,3);
  } else {
    limb(g,base,top,thickness*1.16,thickness*0.55,bark,3);
  }
  if(lod===2) {
    lobe(g,[top[0],h-w,top[2]],r*1.05,w,colors,seed+17,lod);
    for(let i=0;i<2;i++)
      lobe(g,polar(angle+i*2.72,0.53*r,h-(1.27+i*.21)*w),r,w*.8,colors,seed+i,lod,.86,true,droop);
    return;
  }
  const count=lod===1?3:profile.forks;
  for(let i=0;i<count;i++) {
    const a=i*2.4+angle;
    const extent=r*(0.43+hash2(i,seed,6)*0.33);
    const centre=polar(a,extent,joint+w*(i/count-.44)*.89);
    // Old oaks spread horizontally before turning up. Birches keep a
    // tight rising fork and let their peripheral sprays hang down.
    const elbow=polar(a+(hash2(seed,i,31)-.45)*(old?1.38:.85),extent*(old?.77:birch?.42:.61),
      fork[1]+(centre[1]-fork[1])*(old?.37:birch?.71:.54));
    if(lod) {
      if (!thin) limb(g,fork,centre,thickness*0.56,thickness*0.16,bark,3);
    } else {
      limb(g,fork,elbow,thickness*0.71,thickness*0.43,bark,4);
      limb(g,elbow,centre,thickness*0.44,thickness*0.16,bark,4);
      if(i%2) limb(g,elbow,polar(a-0.51,extent,centre[1]),thickness*0.29,0.036,bark,3);
      if(rainforest||old&&i%2===0) hangingMoss(g,centre,a,rainforest?5.3:3.7,seed+i);
      if(thin && i>1) hangingMoss(g,polar(a,.56,h-1.14*w),a,3.1,seed+i);
    }
    const breadth=r*((lod?.69:.46)+hash2(seed,i,36)*.15);
    lobe(g,centre,breadth,w*(.53+hash2(seed,i,12)*.32),colors,seed+i,lod,.81+.27*i/count,false,droop);
  }
  lobe(g,top,r*0.67,w*0.81,colors,seed+17,lod,1.05);
}

/** A winter snag forks at different heights and ends in crooked twigs. */
function snag(g:GeoAcc, lod:Level, seed:number) {
  const bark=0x634938, twist=seed*1.77, h=seed%2?6.9:5.5;
  const knee=polar(twist,0.19,h*0.52), top=polar(twist+2.8,0.5,h);
  if(!lod) {
    roots(g,bark,0.24,seed);
    bole(g,[0,-.14,0],knee,.27,.186,bark,seed);
  } else limb(g,[0,-0.14,0],knee,0.27,0.186,bark,4);
  limb(g,knee,top,0.183,0.011,bark,lod?3:5);
  // Keep the top fork at every distance. Thin intermediate branches
  // instead of shortening the snag when it crosses a sector threshold.
  for(const i of lod===2?[0,3,6]:lod===1?[0,1,3,5,6]:[0,1,2,3,4,5,6]){
    const a=twist+i*2.4, y=h*(0.31+0.074*i);
    const t=Math.max(0,(y-knee[1])/(h-knee[1]));
    const u=Math.min(1,y/knee[1])-t;
    const base:V3=[knee[0]*u+top[0]*t,y,knee[2]*u+top[2]*t];
    const reach=.85+.51*hash2(i,seed,7), crook=.64*(hash2(seed,i,17)-.5);
    const elbow=polar(a,reach,y+.35+.62*hash2(i,seed,51));
    const tip=polar(a+crook,reach*1.37,y+1.41+.81*hash2(i,seed,52));
    if(lod===2) { limb(g,base,tip,0.113,0.026,bark,3); continue; }
    limb(g,base,elbow,0.115,0.069,bark,4);
    limb(g,elbow,tip,0.073,0.016,bark,3);
    if(!lod) {
      limb(g,elbow,polar(a-0.48,reach*1.87,y+1.24+crook),0.057,0.014,bark,3);
      limb(g,tip,polar(a+crook*1.7,reach*1.51,tip[1]+.41),0.026,0,bark,3);
    }
  }
}

function palm(g:GeoAcc, lod:Level, seed:number) {
  const h=seed%2?7.6:6.46, top:V3=[0.87,h,0];
  const bend:V3=[0.29,h*0.52,0], bark=0x8c6748;
  limb(g,[0,-0.2,0],bend,0.258,0.183,bark,lod?3:7);
  limb(g,bend,top,0.183,0.135,bark,lod?3:7);
  // Scars from shed fronds rise with the crook of the palm. The upper
  // collars sit closer together and face the developing crown.
  if(!lod) for(let i=0;i<6;i++) {
    const t=1-(1-(i+.49)/6.4)**1.46, y=t*h;
    const x=t<.52?.29*t/.52:.29+.58*(t-.52)/.48;
    const r=t<.52?.258-.075*t/.52:.183-.048*(t-.52)/.48;
    limb(g,[x,y,0],[x+.012,y+.133,0],r+.054,r-.018,i%2?0x694428:0xb48453,6);
  }
  const first=g.nor.length;
  for(let i=0;i<[13,9,6][lod];i++) {
    const a=i*2.4+seed, reach=2.29+hash2(seed,i,2)*0.91;
    const arch=0.58+hash2(seed,i,3)*1.07;
    const fall=4.36+hash2(i,seed,22)*1.55;
    const p=(t:number,side=0):V3=>{
      const s=polar(a,reach*t,h+arch*(4*t-fall*t*t),top[0]);
      return polar(a+1.57,side,s[1]-Math.abs(side)*0.74,s[0],s[2]);
    };
    const n=lod?2:7;
    for(let j=0;j<n;j++){
      const t=j/n, u=(j+1)/n;
      for (const side of [-1,1]) {
        const width=(1-.72*t)*(.37+.23*hash2(i,j,seed));
        const left=p(t+(lod?.03:.15),side*width), right=p(u+.047,side*width*.52);
        const color=i%3?(side>0?0x458352:0x83a534):(side>0?0x287453:0x54a94a);
        tri(g,p(t),p(u),left,color);
        tri(g,p(u),p(t),left,color,0.77);
        if(lod<2) {
          tri(g,p(u),right,left,color);
          tri(g,p(u),left,right,color,0.77);
        }
      }
    }
  }
  leafLight(g,first);
  // Drooping seed clusters hang below the bases of the upper fronds.
  if(!lod)for(let i=0;i<3;i++){
    const a=seed+TAU*i/3;
    const stem=polar(a,.48,h-.34,top[0]);
    limb(g,top,stem,.083,.045,0x946434,3);
    for(let j=0;j<4;j++){
      const fruit=polar(j*2.4,.155,stem[1]-.28-.047*j,stem[0],stem[2]);
      limb(g,stem,fruit,.059,.14,j%2?0xa76228:0xc88737,4,0x7c4828);
    }
  }
}

/** Fluted stem with a light-catching shoulder. Arm joints and the
 * positions of the scarlet blossoms match through all three tiers. */
function cactus(g:GeoAcc,lod:Level,seed:number) {
  const n=lod===0?7:lod===1?4:3;
  if(lod)limb(g,[0,-.2,0],[0,2.8,0],.274,.211,0x628052,n,0x82944e);
  else {
    const rib=(i:number,r:number,y:number)=>polar(i*TAU/14,r*(i%2?.84:1),y);
    for(let i=0;i<14;i++){
      const a=rib(i,.28,-.2),b=rib(i+1,.28,-.2);
      const c=rib(i,.228,2.64),d=rib(i+1,.228,2.64);
      const col=i%2?0x709456:0x4f7749;
      tri(g,a,c,d,col);
      tri(g,a,d,b,col);
      tri(g,c,[0,2.8,0],d,0x9eaa58);
    }
  }
  for(const s of [-1,1]){
    const y=1.34+s*(.19+.21*hash2(seed,9));
    const z=.17*s*(seed%2?1:-1);
    const crown:V3=[s*.53,y+.79,z];
    limb(g,[0,y-.29,0],[s*.5,y,z],.15,.14,0x557345,n);
    limb(g,[s*.5,y-.12,z],crown,.141,.111,0x698b4d,n,0xd75932);
    if(lod)continue;
    const point=(j:number)=>polar(j*TAU/7,.155,y+.91+.033*Math.sin(j*2.4),crown[0],z);
    for(let j=0;j<7;j++){
      const a=point(j), b=point((j+1)%7);
      const tip=polar((j+.5)*TAU/7,.218,y+.99,crown[0],z);
      tri(g,crown,a,b,0xbd3750);
      tri(g,a,tip,b,0xfb6650);
      tri(g,b,tip,a,0xe34141);
      tri(g,[crown[0],y+.93,z],b,a,0xffb24b);
    }
  }
}

/** Each variant only needs three shared geometries for the entire world. */
export function treeModel(species:Species, lod:Level, autumn=false, seed=0) {
  const g=new GeoAcc();
  switch(species) {
    case 'elderFig': elderFig(g,lod,seed,autumn); break;
    case 'wisteria': wisteria(g,lod,seed,autumn); break;
    case 'pine': case 'snowpine': case 'fir': case 'cedar': case 'larch': evergreen(g,species,lod,seed,autumn); break;
    case 'dead': snag(g,lod,seed); break;
    case 'palm': palm(g,lod,seed); break;
    case 'cactus': cactus(g,lod,seed); break;
    default: hardwood(g,species,lod,autumn,seed);
  }
  return g.build();
}
