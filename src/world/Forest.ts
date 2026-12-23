import { beginWood, endWood } from './WoodlandBark';
import { crownpine } from './Crownpine';
import { hash2, TAU, vnoise } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { bole, leafLight, limb, polar, roots } from './Botany';
import { leafSpray } from './LeafSpray';
import { evergreen } from './Conifer';
import { elderFig } from './ElderFig';
import { wisteria } from './Wisteria';
import { GeoAcc } from './Geo';
import type { MapDef, TreeKind } from './MapDef';

type Hardwood='broad'|'maple'|'oak'|'birch'|'olive'|'jungle'|'cypress';
export type Species=TreeKind|'crownpine'|'cedar'|'larch'|'birch'|'maple'|'oak'|'elderFig'|'wisteria';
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
  broad:  { height:7.6,spread:3.32,depth:2.2, forks:6,wood:0x735039,colors:[0x214c39,0x39722e,0x79ae30,0xb9db40],autumn:[0x934121,0xb66a1d,0xe19823,0xffcc4c] },
  oak:    { height:9.8,spread:4.75,depth:2.5, forks:8,wood:0x734532,colors:[0x194532,0x316329,0x75a52a,0xc2de38],autumn:[0x773725,0xb45420,0xe27c29,0xffb94a] },
  birch:  { height:9.6,spread:2.06,depth:2.77,forks:5,wood:0xcabda0,colors:[0x586c34,0x7c8934,0x9ca23a,0xc4c657],autumn:[0xae5f28,0xcc951d,0xf0af23,0xffde64] },
  maple:  { height:8.1,spread:3.17,depth:2.26,forks:6,wood:0x65402e,colors:[0x714123,0x965423,0xd68324,0xedb63c],autumn:[0x923328,0xc04a21,0xe85a1e,0xff9821] },
  olive:  { height:4.6,spread:2.54,depth:1.31,forks:5,wood:0x766148,colors:[0x454e30,0x707d51,0x909957,0xb2b675] },
  jungle: { height:12, spread:5.13,depth:2.12,forks:8,wood:0x5a4b31,colors:[0x1c4035,0x216946,0x43884d,0x9cbd3e] },
  cypress:{ height:8.6,spread:1.05,depth:3.53,forks:4,wood:0x51412c,colors:[0x233928,0x2d5134,0x456235,0x61763b] },
};

// Share the four authored pigments with the sculpted field canopies.
export function fieldLeaves(type:string,autumn:boolean){
 const p=Object.hasOwn(wood,type)?wood[type as Hardwood]:undefined;
 if(!p)return;
 const c=autumn&&p.autumn?p.autumn:p.colors;
 return [c[0],c[1],c[2],c[3]] as const;
}

/** Origin and colour of shed leaves, shared with the canopy model. */
export function leafSource(type:Species,autumn:boolean) {
  const p=wood[type as Hardwood];
  if(!p)return;
  const colors=autumn && p.autumn ? p.autumn : p.colors;
  return {height:p.height-1.28*p.depth, radius:p.spread*.71, light:colors[3], dark:colors[2]};
}

/** A flush of leaves grows from a shared point on a rim. The raised
 * midrib and two bent wings read from below as well as from above. */
function spray(g:GeoAcc,p:V3,a:number,len:number,c:number[],seed:number,light:boolean,hero:boolean,tone:number) {
  const [x,y,z]=p;
  for(let j=0;j<(hero?4:3);j++) {
    const d=a+(j-1.35)*.82, l=len*(.73+.53*hash2(seed,j,22));
    const hang=light?.31:.54+.54*hash2(seed,j,5);
    const tip=polar(d,l*(light?1:.75),y-l*hang,x,z);
    const mid=polar(d,l*.44,y+l*(.24-.35*hang),x,z);
    const color=light?3:2;
    for(const side of [-1,1]) {
      const edge=polar(d+side*1.571,l*.28,mid[1]-l*(side<0?.17:.09),mid[0],mid[2]);
      const face=(u:V3,v:V3,w:V3)=>{
        if(side<0) [u,v]=[v,u];
        tri(g,u,v,w,c[color],tone*(side<0?1.09:1.45));
        tri(g,v,u,w,c[color-1],tone*1.35);
      };
      if(hero){
        face(p,edge,mid);
        face(mid,edge,tip);
      }else face(p,edge,tip);
    }
  }
}

/** Successive irregular rings form a shaded shelf and broad domed cap.
 * Small offshoots grow directly out of the shelf at selected azimuths. */
export function lobe(g:GeoAcc, centre:V3, radius:number, h:number, c:number[], seed:number, lod:Level, tint=1, outline=false, droop=0, hero=false) {
  const [x,y,z]=centre, n=hero?9:lod===0?6:lod===1?5:4;
  const first=g.nor.length, angle=hash2(seed,44)*TAU;
  const peak=polar(angle,.19*radius,y+h,x,z), belly=polar(angle+2.73,.12*radius,y-h*.63,x,z);
  const rim:V3[]=[], shoulder:V3[]=[], skirt:V3[]=[];
  for(let i=0;i<n;i++) {
    const d=angle+i*TAU/n, k=hash2(seed,i,42), r=radius*(.86+k*.23);
    rim.push(polar(d,r,y+h*(.21*hash2(i,seed,12)-.16-droop*k),x,z));
    shoulder.push(polar(d+.14,r*(.61+.17*k),y+h*(.49+.25*hash2(seed,i,72)),x,z));
    skirt.push(polar(d-.09,.71*r,y-h*(.39+.15*k+droop),x,z));
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n, a=rim[i], b=rim[j], tone=tint*(.87+.26*hash2(seed,i,38));
    if(outline){
      tri(g,peak,b,a,c[i%2?2:3],tone);
      tri(g,belly,a,b,c[1],tone);
      continue;
    }
    const u=shoulder[i], v=shoulder[j];
    tri(g,peak,v,u,c[3],tone);
    tri(g,u,v,a,c[2],tone*1.13);
    tri(g,a,v,b,c[2],tone*.83);
    if(hero){
      tri(g,a,b,skirt[i],c[1],tone);
      tri(g,skirt[i],b,skirt[j],c[1],tone*.98);
      tri(g,belly,skirt[i],skirt[j],c[0],tone*1.28);
    }else tri(g,belly,a,b,c[1],tone);
  }
  if(!lod){
    for(let i=0;i<(hero?5:2);i++){
      const j=(Math.floor(i*n/(hero?5:2))+Math.abs(Math.floor(seed)))%n;
      const d=angle+j*TAU/n, bright=i%2===1;
      const p=bright && i===1?shoulder[j]:rim[j];
      if(i<(hero?3:2)) {
        const q=polar(d,-radius*.1,p[1]-.07*h,p[0],p[2]);
        lobe(g,q,radius*(bright?.34:.29),h*.39,c,seed+i+61,2,tint, !hero,droop);
      }
      // Small leaflets on the upper shoulder read against the sky even
      // when a low camera sees mostly the deep-green underskirt.
      if(hero && !bright)leafSpray(g,shoulder[j],d+.18,Math.min(.88,radius*.47),c[3],c[2],seed+i);
      spray(g,p,d,Math.min(.85,radius*.43),c,seed+i,bright,hero,tint);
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

function hardwood(g:GeoAcc, species:Hardwood, lod:Level, autumn:boolean, seed:number, hero:boolean) {
  const profile=wood[species], {wood:bark}=profile;
  const old=species==='oak', rainforest=species==='jungle', birch=species==='birch', thin=species==='cypress';
  const colors=autumn && profile.autumn ? profile.autumn : profile.colors;
  const h=profile.height*(seed%2?1.09:0.98);
  const r=profile.spread*(seed%2?0.92:1.06), w=profile.depth, joint=h-1.36*w;
  const thickness=rainforest?0.486:old?0.406:birch?0.204:0.287;
  const droop=birch?.23:rainforest?.19:species==='maple'?.11:thin?.07:0;
  const base:V3=[0,-0.26,0];
  const angle=2.3*seed;
  const fork=polar(angle,old?.31:thin?.09:.17,joint*(old?.46:.54));
  const top=polar(angle+3.72,thin?0.1:0.27,h-0.81*w);
  if(!lod) {
    roots(g,old?0x62422c:bark,thin?.19:thickness,seed,old?1.71:rainforest?2.35:1.03,
      rainforest?0x628436:old||species==='broad'?(autumn?0x928437:0x778033):0);
    bole(g,base,fork,thickness*1.17,thickness,bark,seed,hero);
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
  const count=profile.forks;
  for(let i=0;i<count;i++) {
    const a=i*2.4+angle+.32*hash2(seed,i,59);
    const extent=r*(.51+hash2(i,seed,6)*.31);
    const centre=polar(a,extent,joint+w*(i/count-.46)*1.14);
    // Move each junction up the leader as the outer crown rises.
    const t=i/count*(birch?.62:.52);
    const start:V3=[fork[0]+t*(top[0]-fork[0]),fork[1]+t*(top[1]-fork[1]),fork[2]+t*(top[2]-fork[2])];
    const turn=(hash2(seed,i,31)-.45)*(old?1.06:.77);
    const elbow=polar(a+turn,extent*(old?.69:birch?.42:.61),
      start[1]+(centre[1]-start[1])*(old?.42:birch?.71:.54));
    if(lod){
      if(!thin) limb(g,start,centre,thickness*.62,thickness*.16,bark,3);
    }else{
      const width=thickness*(.78-.22*t);
      if(hero) {
        const crook=polar(a+turn*1.22,extent*.31,start[1]+(elbow[1]-start[1])*.69);
        limb(g,start,crook,width,width*.84,bark,6);
        limb(g,crook,elbow,width*.86,width*.63,bark,6);
      }else limb(g,start,elbow,width,width*.63,bark,4);
      limb(g,elbow,centre,width*.66,thickness*.16,bark,hero?5:4);
      for(let k=0;k<(hero?2:1);k++){
        const side=k?1:-1;
        const spur=polar(a+side*.39,extent*.91,centre[1]-.31*w);
        const tip=polar(a+side*.48,extent*(.93+.26*hash2(i,k,seed)),centre[1]);
        limb(g,elbow,spur,width*.41,width*.22,bark,4);
        limb(g,spur,tip,width*.24,.024,bark,3);
        if(hero && !k) {
          const twig=polar(a-.63,extent*1.19,centre[1]-.17*w);
          limb(g,spur,twig,width*.14,.009,bark,3);
          spray(g,twig,a,.31,colors,seed+i,false,false,.84);
        }
      }
      if(rainforest) hangingMoss(g,centre,a,5.3,seed+i);

    }
    const breadth=r*(.39+hash2(seed,i,36)*.17)*(lod?(thin?1.48:1.11):1);
    lobe(g,centre,breadth,w*(.38+hash2(seed,i,12)*.2),colors,seed+i,lod?2:0,.81+.27*i/count,lod===1 && i===count-1,droop,hero);
  }
  lobe(g,top,r*.61,w*.81,colors,seed+17,lod?2:0,1.05,false,0,hero);
}

/** A winter snag forks at different heights and ends in crooked twigs. */
function snag(g:GeoAcc, lod:Level, seed:number) {
  const bark=seed%3?0x574137:0x403535, twist=seed*1.77, h=seed%2?6.9:5.5;
  const knee=polar(twist,0.19,h*0.52), top=polar(twist+2.8,0.5,h);
  if(!lod) {
    roots(g,bark,0.24,seed);
    bole(g,[0,-.14,0],knee,.27,.186,bark,seed);
  } else limb(g,[0,-0.14,0],knee,0.27,0.186,bark,4);
  limb(g,knee,top,0.183,0.045,bark,lod?3:5,lod?undefined:0xb77d52);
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
  if(!lod)roots(g,bark,.214,seed,.64);
  const first=g.nor.length;
  for(let i=0;i<[13,9,6][lod];i++) {
    const a=i*2.4+seed, reach=2.29+hash2(seed,i,2)*0.91;
    const arch=0.58+hash2(seed,i,3)*1.07;
    const fall=4.36+hash2(i,seed,22)*1.55;
    const p=(t:number,side=0):V3=>{
      const s=polar(a+.21*t*t,reach*t,h+arch*(4*t-fall*t*t),top[0]);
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

/** Local tree mesh shared by static scenery and the instanced TreeLevels cache. */
export function treeModel(species:Species, lod:Level, autumn=false, seed=0, detail:'hero'|'close'='close', deferWood=false) {
  const g=new GeoAcc();
  if(species==='crownpine')return crownpine(lod===0&&detail==='hero'?0:lod+1,{seed});
  beginWood(g,species,seed);
  switch(species) {
    case 'elderFig': elderFig(g,lod,seed,autumn,detail); break;
    case 'wisteria': wisteria(g,lod,seed,autumn,detail); break;
    case 'pine': case 'snowpine': case 'fir': case 'cedar': case 'larch': evergreen(g,species,lod,seed,autumn,detail); break;
    case 'dead': snag(g,lod,seed); break;
    case 'palm': palm(g,lod,seed); break;
    case 'cactus': cactus(g,lod,seed); break;
    default: hardwood(g,species,lod,autumn,seed,detail==='hero' && lod===0);
  }
  if(!deferWood)endWood(g);
  const model=g.build();
  if(deferWood)endWood(g,model);
  return model;
}
