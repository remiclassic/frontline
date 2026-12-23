import { Finish as T,FrostFinishes } from './FrostFinishes';
import { interchanges } from './FrostPassage';
import { railLayer,railZone,type RailZone } from './FrostRailLayer';
import { frostRailStops,frostUndercroft } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';

const sides=[-1,1];
const gates=interchanges;
const byStop=(z:number)=>frostRailStops.some(p=>Math.abs(z-p.z)<13);
const west=-17.5;

/** Tile the actual exposed sides and jambs of the existing reinforced
 * deck. The seven transfer passages stay open both visually and to AI. */
export function railSkin(city:FrostWorks){
  if(typeof document==='undefined')return;
  const batches=new Map<RailZone,FrostFinishes>();
  const skin=(z:number)=>{
    const id=railZone(z);
    let f=batches.get(id);
    if(!f)batches.set(id,f=new FrostFinishes());
    return f;
  };
  function pierWall(lo:number,hi:number){
    const n=Math.ceil((hi-lo)/5),d=(hi-lo)/n;
    for(let i=0;i<n;i++){
      const z=lo+(i+.5)*d,f=skin(z);
      for(const s of sides){
        f.side(T.Ceramic,s*7.518,5.24,z,d,4.48,s,.48,.93);
        if(z< -130||z> -60)f.side(T.Ceramic,s*4.482,5.24,z,d,4.48,-s,.38,1.06);
      }
      if(i===1&&hi-lo>9)f.side(T.Poster,7.54,5.28,z,1.49,1.96,1,1.11,1.43);
    }
  }
  let edge=-205;
  for(const [z,w] of gates){
    pierWall(edge,z-w/2);
    const f=skin(z);
    for(const s of sides){
      for(const t of sides){
        const front=z+t*(w/2-.29);
        f.face(T.Ceramic,s*6,4.93,front-.325*t,3.46,3.84,-t,.58,1.26);
        f.side(T.Ceramic,s*7.751,4.93,front,.64,3.84,s,.56,1.11);
        f.side(T.Ceramic,s*4.254,4.93,front,.64,3.84,-s,.56,1.11);
      }
      const n=Math.ceil(w/4);
      for(let i=0;i<n;i++){
        const v=z-w/2+(i+.5)*w/n;
        f.side(T.Iron,7.61*s,7.02,v,w/n,.59,s);
        f.ground(T.Asphalt,s*5.86,3.072,v,3.05,w/n,.98);
      }
    }
    edge=z+w/2;
  }
  pierWall(edge,55);
  for(let i=0;i<52;i++){
    const z=-202.5+i*5,f=skin(z),station=byStop(z);
    const sole=station?1.23:i%2?.88:1.01;
    f.ground(T.Platform,9.22,3.082,z,3.69,5,sole);
    f.ground(T.Asphalt,-9.08,3.069,z,2.28,5,sole);
    f.side(T.Iron,11.135,3.44,z,5,.86,-1,.48,1.04);
    f.side(i%5?T.Iron:T.Grille,11.102,6.56,z,5,.86,-1,.98,.43);
    f.side(T.Brick,14.792,5.22,z,5,4.4,-1,.41,.76);
    if(z< -85 || z>=-62.5)f.side(i%6?T.Brick:T.Ceramic,west+.043,5.17,z,5,4.37,1,.47,.89);
    for(const [u,w] of [[-12.5,10],[11.25,7.5]])f.quad(T.Vault,[u,7.448,z],[w,0,0],[0,0,5],.62);
    if(z> -130&&z< -60)continue;
    f.quad(T.Vault,[0,7.442,z],[15,0,0],[0,0,5],.6);
    for(const s of sides)f.ground(T.Asphalt,s*3.31,3.084,z,1.81,5,1.07);
  }
  // Undercroft rug, independent drainage and the containment wing.
  const {x,z}=frostUndercroft;
  const camp=skin(z);
  for(const s of sides)camp.ground(T.Carpet,x,3.117,z+s*3.42,7,6.84,1.15);
  for(let i=0;i<5;i++){
    const v=-82.75+i*4.5,f=skin(v);
    f.side(T.Ceramic,-32.46,5.24,v,4.5,4.48,1,.74,1.36);
    f.quad(T.Vault,[-25,7.442,v],[15,0,0],[0,0,4.5],1.21);
    for(const u of [-30,-25,-20])f.ground(T.Asphalt,u,3.082,v,5,4.5,1.19);
  }
  for(const [zone,f] of batches){
    const skin=f.mesh('Railway · mosaic, concrete and ironwork');
    if(skin)railLayer(city,zone).add(skin);
  }
}
