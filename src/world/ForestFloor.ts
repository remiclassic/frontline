import { TAU, hash2, vnoise } from '../core/math';
import type { CellSampler } from '../render/CoverField';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar } from './Botany';
import { autumnWoods, lobe } from './Forest';
import { GeoAcc } from './Geo';
import { MAP, MAP_HALF, WATER_Y, fieldAt, forestMask, roadDist, trenchDist } from './Layout';
import type { MapDef } from './MapDef';
import type { NavGrid } from './NavGrid';
import type { Terrain } from './Terrain';

export type PathBed=[x:number,z:number,halfWidth:number,halfDepth:number];
export function onPath(paths:PathBed[],x:number,z:number) {
  for (const path of paths) if(Math.abs(path[0]-x)<path[2] && Math.abs(path[1]-z)<path[3]) return true;
  return false;
}

/** Deterministic, world-aligned patches. Lush grass follows damp hollows and
 * sheltered shoulders, leaving ruts, cultivated land and interiors clear. */
export function meadow(terrain:Terrain, nav:NavGrid, paths:PathBed[]):CellSampler {
  const {seed}=MAP.terrain, {tint,grass,forest}=MAP.vegetation;
  const autumn=MAP.season?MAP.season==='Autumn':autumnWoods(MAP.id), density=Math.min(1.1,grass/5300);
  return (x0,z0,size,records)=>{
    if (!grass) return;
    for(let u=x0;u<x0+size;u+=2) for(let v=z0;v<z0+size;v+=2) {
      const x=u+hash2(u,v,seed+8)*2,z=v+hash2(u,v,seed+77)*2;
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF+18) continue;
      const patch=vnoise(x*0.097+z*0.071,z*0.161,seed+384);
      if (hash2(u,v,seed+2)>density*(1.03*patch+0.17)) continue;
      if (terrain.heightAt(x,z)<WATER_Y+0.48 || fieldAt(x,z)>=0 || trenchDist(x,z)<2.55) continue;
      const rd=roadDist(x,z);
      if (rd<3.92 || nav.isBlocked(x,z)) continue;
      const shade=forestMask(x,z)>forest+0.035;
      const warm=(autumn ? 0.76:0.24)+vnoise(x*0.11,z*0.14,11)*0.85;
      const n=3+Math.floor(6*patch);
      for(let i=0;i<n;i++) {
        const scale=hash2(u,v,i+57), dist=i===0?0:scale*Math.min(rd-3.86,1.44);
        const a=hash2(u,v,i+37)*TAU;
        const px=x+Math.cos(a)*dist,pz=z+Math.sin(a)*dist*0.71;
        const y=terrain.heightAt(px,pz);
        if(y<WATER_Y+0.36 || y>42 || nav.isBlocked(px,pz) || onPath(paths,px,pz) ||
           Math.abs(terrain.heightAt(px+0.48,pz)-terrain.heightAt(px-0.48,pz))>0.45 ||
           Math.abs(terrain.heightAt(px,pz+0.48)-terrain.heightAt(px,pz-0.48))>0.45) continue;
        const g=(0.68+0.55*hash2(u,v,seed+57+i))*(shade?0.76:1);
        records.push(px,y-0.034,pz,1.16+scale*0.67,0.41+patch*0.47,a,
          g*tint[0]*(shade?0.8:0.79+warm),g*tint[1]*(autumn?0.93:1.1),g*tint[2]*(shade?1.12:0.89));
      }
    }
  };
}

// Linear multipliers on ivory petals. Cohesive swathes of one colour,
// broken up by a smaller population of complementary blooms.
function flowersOf(map:MapDef) {
  if(map.weather.precip==='dust') return [[2.1,.55,.16],[2.3,1.4,.22],[1.72,.39,.5]];
  if(map.id==='dreadmarsh'||map.id==='hollowlands') return [[.36,1.27,2.8],[1.48,.33,2.65],[1.82,.8,2.12]];
  if(map.vegetation.treeA==='jungle'||map.vegetation.treeB==='jungle') return [[2.2,.32,.21],[2.14,.92,.23],[2.27,.49,1.08]];
  if(map.terrain.coast) return [[.49,.67,2.44],[1.91,1.85,1.99],[2.25,.48,.74]];
  if(map.season==='Autumn'||!map.season&&autumnWoods(map.id)) return [[2.29,1.1,.23],[2.35,.33,.3],[1.88,1.65,.94]];
  return [[2.18,.32,.87],[2.15,1.44,.28],[1.95,1.81,2.1],[.8,.53,2.49]];
}

/** Flowering strips curl across open hills. The coarse grid and sparse
 * clusters are streamed through the existing flower instances. */
export function flowerMeadow(terrain:Terrain, nav:NavGrid, paths:PathBed[]):CellSampler {
  const {seed}=MAP.terrain, {grass,forest}=MAP.vegetation;
  const palette=flowersOf(MAP);
  const density=MAP.weather.precip==='snow'||MAP.season==='Winter'?0:Math.min(1,grass/4600);
  return (x0,z0,size,records)=>{
    if(!density)return;
    for(let u=x0;u<x0+size;u+=4)for(let v=z0;v<z0+size;v+=4){
      const x=u+hash2(u,v,seed+11)*4, z=v+hash2(u,v,seed+12)*4;
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF || hash2(u,v,seed+21)>density)continue;
      const ribbon=vnoise(x*.051+z*.034,z*.122-x*.067,seed+703);
      if(ribbon<.49||forestMask(x,z)>forest+.018||roadDist(x,z)<5.5||trenchDist(x,z)<4.8)continue;
      const tone=Math.floor(vnoise(x*.026,z*.029,seed+434)*palette.length*.999);
      const n=1+Math.floor((ribbon-.49)*12.5);
      for(let i=0;i<n;i++){
        const a=hash2(u,v,i+54)*TAU, r=hash2(u,v,i+73)*2.1;
        const px=x+r*Math.cos(a), pz=z+r*Math.sin(a)*.79, y=terrain.heightAt(px,pz);
        if(y<WATER_Y+.57||y>42||fieldAt(px,pz)>=0||nav.isBlocked(px,pz)||onPath(paths,px,pz)||
          Math.abs(terrain.heightAt(px+.5,pz)-terrain.heightAt(px-.5,pz))>.39||
          Math.abs(terrain.heightAt(px,pz+.5)-terrain.heightAt(px,pz-.5))>.39)continue;
        const c=palette[(tone+(hash2(u,v,i+86)<.18?1:0))%palette.length];
        records.push(px,y-.023,pz,.91+hash2(u,v,i+17)*.44,.91+ribbon*.28,a,c[0],c[1],c[2]);
      }
    }
  };
}

function grass(g:GeoAcc,thin:boolean) {
  // A mix of short fans and long blades. Paint upward from deep olive to
  // luminous straw tips, independent of the side receiving sunlight.
  // Wider blades leave room in the triangle budget for flower heads.
  const n=thin?5:13;
  for(let i=0;i<n;i++) {
    const a=i*2.4, x=0.23*Math.sin(a*1.61), z=0.18*Math.cos(a*1.6);
    const h=0.14+0.23*hash2(i,17), w=(thin?0.097:0.051)+0.02*hash2(i,22);
    const p=polar(a+1.57,w,-0.04,x,z), q=polar(a-1.57,w,-0.04,x,z);
    const tip=polar(a,0.1+hash2(i,11)*0.16,h,x,z);
    const c=i%3===0?0xa8a644:i%3===1?0x798737:0x899337;
    const start=g.col.length;
    tri(g,p,q,tip,c); tri(g,q,p,tip,c,0.89);
    for(let k=start;k<g.col.length;k++) g.col[k]*=(k-start)%9<6?0.49:1.76;
  }
}

function bracken(g:GeoAcc,thin:boolean){
  const giant=MAP?.vegetation.treeA==='jungle'||MAP?.vegetation.treeB==='jungle';
  const swamp=MAP?.id==='dreadmarsh'||MAP?.id==='hollowlands';
  const reach=giant?1.48:swamp?1.07:.81;
  const palette=giant?[0x2a7552,0x78b83d]:swamp?[0x286161,0x61ae6d]:[0x487033,0x8da83c];
  for(let j=0;j<(thin?5:7);j++){
    const a=j*2.4, len=reach*(.67+hash2(j,15)*.43);
    const height=reach*(.56+hash2(j,10)*.26);
    const spine=(t:number)=>polar(a+.25*t,len*t,height*(3.15*t-(j%2?2.4:2.86)*t*t)-.04);
    for(const side of [-1,1]) {
      const n=thin?1:5;
      for(let i=0;i<n;i++) {
        const t=i/n;
        const mid=spine(t+.45/n);
        const tip=polar(a+side*1.08,len*(thin?.29:.31-.19*t),mid[1]-len*.09,mid[0],mid[2]);
        const base=spine(t), next=spine(t+1/n);
        const c=palette[side>0?1:0];
        tri(g,base,next,tip,c,.67+t*.77);
        tri(g,next,base,tip,c,.69+t*.65);
      }
    }
  }
}

function mushrooms(g:GeoAcc) {
  const marsh=MAP?.id==='dreadmarsh'||MAP?.id==='hollowlands';
  const jungle=MAP?.vegetation.treeA==='jungle'||MAP?.vegetation.treeB==='jungle';
  const height=marsh?.79:jungle?.67:.4;
  lobe(g,[0,-.047,0],height*.84,.15,[0x374030,0x415736,0x62843a,0x798d38],6,2);
  // Lantern caps shade toward the crown, with a luminous ring of gills.
  // The same blue-channel mask as the fig seeds makes them glow at dusk.
  for(let i=0;i<3;i++) {
    const h=height*[1,.57,.71][i], x=height*[.03,.58,-.52][i], z=height*[-.23,.31,.27][i];
    const cap=marsh?0x8678fa:jungle?0x28c1d6:0x37a7cc;
    limb(g,[x*.62,-.056,z*.68],[x,h,z],h*.124,h*.043,0xdec9b1,4);
    const edge=(j:number)=>polar(j*TAU/6,.54*h,h*(.956+.065*Math.sin(j*TAU/6)),x,z);
    for(let j=0;j<6;j++){
      const p=edge(j), q=edge(j+1);
      tri(g,[x,h*1.28,z],q,p,cap,j%2?1.34:1.08);
      // Lift the exposed rim into the glow range as well.
      g.col[g.col.length-4]=g.col[g.col.length-1]=2.08;
      tri(g,[x,h*.77,z],p,q,marsh?0xbd94ff:0x86efff,2.42);
    }
  }
}

function litter(g:GeoAcc) {
  limb(g,[-0.48,0.038,-0.05],[0.41,0.045,0.08],0.038,0.007,0x705237,4);
  limb(g,[0.09,0.04,0.03],[0.19,0.073,0.28],0.019,0.004,0x5e432b,3);
  for(let i=0;i<14;i++) {
    const a=i*2.4, x=Math.sin(a)*0.41, z=Math.cos(1.41*a)*0.36;
    const color=[0xc35d1e,0xb49529,0xdb8a29,0x996028][i%4];
    const p=polar(a,0.13,0.041,x,z), q=polar(a,-0.091,0.031,x,z);
    tri(g,p,q,polar(a+1.57,0.067,0.014,x,z),color);
    tri(g,q,p,polar(a-1.57,0.067,0.017,x,z),shade(color,0.81));
  }
}

function bush(g:GeoAcc,thin:boolean,autumn:boolean) {
  const green=[0x28402a,0x46612e,0x698739,0x93a03f];
  const c=autumn?[0x57291d,0x8a3c21,0xbe6226,0xe69b39]:green;
  for(let i=0;i<(thin?2:4);i++){
    const p=polar(i*2.4,0.34,0.31+i*0.087);
    lobe(g,p,0.59,0.47,c,4+i,thin?2:0);
  }
}

function sapling(g:GeoAcc,thin:boolean,autumn:boolean) {
  const colors=autumn?[0x6d331f,0x90471f,0xc48127,0xe4a53f]:[0x314d2e,0x597836,0x819837,0xb8b84b];
  const top:V3=[0.09,1.18,-0.14];
  limb(g,[0,-0.13,0],top,0.046,0.013,0x694733,4);
  for(let i=0;i<(thin?1:3);i++) {
    const p=thin?top:polar(i*2.4,0.26,0.73+i*0.21);
    if(!thin) limb(g,[0,0.39+i*0.19,-0.059],p,0.022,0.008,0x5d5132,3);
    lobe(g,p,thin?0.52:0.38,thin?0.51:0.33,colors,i+51,thin?2:1);
  }
}

function flowers(g:GeoAcc, thin:boolean) {
  // Keep the two tallest flowers in the distance, with a slightly broader rim.
  for(let i=0;i<(thin?2:4);i++){
    const turn=i*2.4, h=[.5,.425,.331,.281][i], r=thin?.146:.108;
    const tip=polar(turn,.18+i*.046,h), [x,,z]=tip;
    if(!thin){
      const p=polar(turn-.21,.15,-.03), q=polar(turn+.21,.15,-.03);
      tri(g,p,q,tip,0x447f39);
      tri(g,q,p,tip,0x416733);
    }
    const n=thin?3:5;
    for(let j=0;j<n;j++){
      const a=j*TAU/n+turn;
      const p=polar(a+.51*TAU/n,r,h+.031+.047*Math.sin(a),x,z);
      const q=polar(a-.51*TAU/n,r*.92,h+.035+.047*Math.sin(a-.5),x,z);
      tri(g,tip,p,q,j%2?0xe7cebd:0xffe6d4);
      tri(g,tip,q,p,0xcfad9b);
      if(!thin && i<2) {
        const u=polar(a+.67,.041,h+.024,x,z), v=polar(a-.67,.041,h+.024,x,z);
        tri(g,[x,h+.075,z],u,v,0xffb636);
      }
    }
  }
}

export function floorModel(type:string,thin:boolean,autumn:boolean){
  const g=new GeoAcc();
  switch(type){
    case 'grass': grass(g,thin); break;
    case 'fern': bracken(g,thin); break;
    case 'flower': flowers(g,thin); break;
    case 'mushroom': mushrooms(g); break;
    case 'litter': litter(g); break;
    case 'bush': bush(g,thin,autumn); break;
    case 'sapling': sapling(g,thin,autumn); break;
    default: throw Error('Unknown ground cover '+type);
  }
  return g.build();
}
