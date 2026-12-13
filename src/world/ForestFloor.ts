import { TAU, hash2, vnoise } from '../core/math';
import type { CellSampler } from '../render/CoverField';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar } from './Botany';
import { autumnWoods, lobe } from './Forest';
import { GeoAcc } from './Geo';
import { MAP, MAP_HALF, WATER_Y, fieldAt, forestMask, roadDist, trenchDist } from './Layout';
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
  const autumn=autumnWoods(MAP.id), density=Math.min(1.1,grass/5300);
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

function grass(g:GeoAcc,thin:boolean) {
  // A mix of short fans and long blades. Paint upward from deep olive to
  // luminous straw tips, independent of the side receiving sunlight.
  const n=thin?6:15;
  for(let i=0;i<n;i++) {
    const a=i*2.4, x=0.23*Math.sin(a*1.61), z=0.18*Math.cos(a*1.6);
    const h=0.14+0.23*hash2(i,17), w=(thin?0.084:0.043)+0.02*hash2(i,22);
    const p=polar(a+1.57,w,-0.04,x,z), q=polar(a-1.57,w,-0.04,x,z);
    const tip=polar(a,0.1+hash2(i,11)*0.16,h,x,z);
    const c=i%3===0?0xa8a644:i%3===1?0x798737:0x899337;
    const start=g.col.length;
    tri(g,p,q,tip,c); tri(g,q,p,tip,c,0.89);
    for(let k=start;k<g.col.length;k++) g.col[k]*=(k-start)%9<6?0.49:1.76;
  }
}

function bracken(g:GeoAcc,thin:boolean){
  for(let j=0;j<(thin?4:8);j++){
    const a=j*2.4, height=0.38+hash2(j,10)*0.21;
    const spine=(t:number)=>polar(a,0.61*t,height*(2.9*t-2.2*t*t)-0.06);
    for(const side of [-1,1]) {
      const n=thin?1:5;
      for(let i=0;i<n;i++) {
        const t=i/n;
        const mid=spine(t+0.51/n);
        const tip=polar(a+side,thin?0.137:(1.5-t)*0.088,mid[1]-0.024,mid[0],mid[2]);
        const base=spine(t), next=spine(t+1/n);
        const c=side>0?0x719035:0x4c742f;
        tri(g,base,next,tip,c,0.76+t*0.56);
        tri(g,next,base,tip,c,0.73+t*0.55);
      }
    }
  }
}

function mushrooms(g:GeoAcc) {
  lobe(g,[0,-0.042,0],0.38,0.14,[0x434532,0x495e35,0x62843a,0x798d38],6,1);
  for(let i=0;i<3;i++) {
    const h=[0.24,0.14,0.19][i], x=[0.03,0.24,-0.16][i], z=[0,0.09,0.11][i];
    limb(g,[x,-0.05,z],[x,h,z],0.049,0.022,0xe5ceb0,5);
    for(let j=0;j<6;j++) {
      const p=polar(j*TAU/6,0.58*h,h,x,z), q=polar((j+1)*TAU/6,0.58*h,h,x,z);
      tri(g,[x,h*1.41,z],q,p,j%2?0xb3381b:0xcc5224);
      tri(g,[x,h*0.84,z],p,q,0xe5c398);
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
  for (let i=0;i<(thin?2:4);i++) {
    const h=0.22+hash2(i,31)*0.21;
    const [x,,z]=polar(i*2.4,0.17,0);
    const tip:V3=[x,h,z];
    if(!thin) limb(g,[x*0.69,-0.053,z*0.69],tip,0.013,0.008,0x527833,3);
    const n=thin?3:6;
    for(let j=0;j<n;j++) {
      const a=j*TAU/n;
      const p=polar(a+0.54,0.081,h+0.04,x,z), q=polar(a-0.54,0.075,h+0.033,x,z);
      tri(g,tip,p,q,0xb2a792);
      tri(g,tip,q,p,0x948b7d);
      if(!thin) tri(g,[x,h+0.073,z],polar(a+0.56,0.033,h+0.017,x,z),polar(a-0.56,0.033,h+0.017,x,z),0xb07d2a);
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
