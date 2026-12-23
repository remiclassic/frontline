import { Color } from 'three/webgpu';
import { UNIT } from '../world/Geo';
import { MAT_METAL, MAT_WOOD } from '../world/Colliders';
import { lantern } from '../world/CampDetails';
import type { Workshop, Inscribe } from './Settlement';
import { site } from './Places';

// Keep the west footpath to the river and the driving course at x=47 clear.
export const BAY = { x:36.2, z:-24.5, floor:.34, rail:8.13 };
export const TRACK = { x:43.35, z:BAY.z, floor:.16, travel:3.2 };
const oak=0x85442b, cut=0xbe7640, timber=0x502921, iron=0x35353c, brass=0xb56b30;
const gold=0xf5bb53, slate=0x365969, crimson=0x9b2425, stone=0x807164, cream=0xffdb8f;
const glass=new Color(2.9,1.37,.18), sides=[-1,1];

/** The structure, rails and tools stay in the settlement's static scenery
 * batches. Only the hoists, sparks, pressure lights and walkers move. */
export function foundry(w:Workshop,sign:Inscribe) {
  const {x,z}=BAY,f=w.frame(x,z,0),a=w.acc(x,z),y=f.y0;
  w.paths.push([39.5,-24,7.2,8]);
  const gear=(u:number,h:number,v:number,r:number)=>{
    for(let i=0;i<12;i++){
      const q=i*Math.PI/6;
      a.box(x+u+Math.cos(q)*r,y+h+Math.sin(q)*r,z+v,r*.38,r*.26,r*.32,brass,0,0,q);
    }
    for(const [d,depth,c] of [[2,.32,brass],[1.56,.36,iron],[.76,.45,gold],[.35,.52,timber]])
      a.prim(UNIT.cyl16,x+u,y+h,z+v,d*r,depth*r,d*r,c,Math.PI/2);
    for(let j=0;j<3;j++)a.box(x+u,y+h,z+v,r*1.64,r*.14,r*.4,brass,0,0,j*Math.PI/3);
  };

  // Faceted steel dais, with a clear working radius under the two winches.
  f.box(0,-.27,0,7.6,.39,6.66,stone,false);
  for(const [r,h,dy,c] of [[2.87,.12,.08,iron],[2.84,.2,.04,brass],[2.77,.24,.08,iron],[2.42,.32,.02,stone]])
    a.prim(UNIT.cyl16,x,y+h+dy/2,z,2*r,dy,2*r,c);
  for(let j=0;j<32;j++){
    const q=j*Math.PI/16;
    a.box(x+Math.sin(q)*2.58,y+.323,z+Math.cos(q)*2.58,.1,.02,j%4?.13:.27,j%4?brass:cream,0,q);
  }
  w.col.addBox(x,z,3.6,3.12,0,y,y+7.65,MAT_METAL);
  f.box(0,0,-3.33,7.61,8.63,.3,timber,true,MAT_WOOD);
  for(let j=-8;j<=8;j++)f.box(j*.41,.1,-3.155,.379,8.54,.09,j%3?oak:0x713a29,false);
  // Glowing furnace grate and a capped chimney behind the lifting frame.
  f.box(0,.2,-2.97,4.1,2,.48,stone,false);
  f.box(0,.56,-2.69,3.55,1.23,.19,iron,false);
  for(let j=-6;j<=6;j++)f.box(j*.246,.73,-2.59,.137,.89,.092,glass,false);
  f.cyl(-2.52,0,-3.88,.57,10.68,iron,true);
  for(const h of [8.4,9,10.35])f.cyl(-2.52,h,-3.88,.67,.18,brass,false);
  w.world.smokers.push({x:x-2.52,y:y+10.74,z:z-3.88,kind:'chimney'});
  for(const s of sides){
    const u=s*3.62;
    for(const v of [-3.25,3.06]){
      f.box(u,0,v,.41,8.93,.51,oak,true,MAT_WOOD);
      f.box(u,-.12,v,.66,.91,.78,stone,false);
      for(const h of [.72,2.75,6.11,8.45]){
        f.box(u,h,v,.511,.282,.609,iron,false);
        f.box(u,h+.049,v,.526,.061,.625,brass,false);
        f.box(u,h+.146,v+.303,.094,.09,.052,gold,false);
      }
      f.beam(u,6.45,u*.53,8.29,v,.234,cut);
      f.beam(u,8.74,0,10.37,v+.41,.283,timber);
    }
    f.box(u,8.15,0,.61,.59,7.61,timber,false);
    f.box(u,1.15,0,.24,.31,6.12,oak,false);
    f.box(u,0,0,.29,.77,6.22,stone,false);
    for(let i=0;i<7;i++)f.box(u,.71,-2.83+i*.946,.284,.59,.172,iron,false);
    f.banner(u,6.55,3.49,1.08,crimson);
    f.hang?.(u*.813,8.42,3.03,1.95);
    f.hang?.(u*.814,5.44,-2,1.28);
    gear(u*.86,8.67,3.532,.512);
    gear(u*.65,5.95,-2.958,.955);
    f.beam(s*4.04,8.81,0,10.63,3.94,.135,gold);
  }
  f.box(0,8.33,3.15,7.6,.51,.58,timber,false);
  f.box(0,8.01,0,7.72,.43,.35,iron,false);
  f.box(0,BAY.rail,0,7.91,.098,.56,brass,false);
  f.box(0,8.59,0,8.08,.15,7.72,oak,false);
  for(const v of [-2.54,-1.35,1.35,2.54])f.box(0,8.47,v,7.37,.19,.16,timber,false);
  for(const u of [-3.26,3.26])f.box(u,8.26,0,.24,.25,.8,brass,false);
  f.prism(0,8.74,0,8.18,1.77,7.78,slate);
  f.box(0,10.44,0,.22,.22,8.13,brass,false);
  sign(f,site('mechs').name,0,8.78,3.97,4.93);
  // A timber guard rail and the operator's treadle desk on the apron.
  for(const s of sides){
    f.box(s*2.32,.61,3.34,2.58,.126,.14,cut,false);
    f.box(s*2.32,.2,3.34,2.58,.12,.12,timber,false);
    f.box(s*1.03,0,3.34,.172,.81,.168,iron,false);
    f.box(s*1.03,.79,3.34,.201,.061,.194,brass,false);
  }
  f.box(-2.23,.01,4,1.44,.92,.64,timber,true,MAT_WOOD);
  f.box(-2.23,.93,4,1.6,.105,.72,cut,false);
  for(let j=-1;j<=1;j++) {
    const u=-2.23+.205*j;
    f.box(u,1.04,4,.114,.045,.41,iron,false);
    f.cyl(u,1.08,4+j*.143,.027,.137,brass,false);
    f.cyl(u,1.22,4+j*.143,.051,.078,j?slate:crimson,false);
  }
  lantern(f,-2.82,1.1,3.94,.83);
  sign(f,'Assembly',0,.535,3.4,1.84);
  f.box(0,.02,3.36,1.68,.58,.13,timber,false);

  // The test track runs parallel to the motor course. Bells mark both
  // ends, and the two indexed rails show which tread plate is loaded.
  const g=w.frame(TRACK.x,TRACK.z,0);
  g.box(0,-.12,0,5.9,.22,12.8,stone,false);
  w.col.addBox(TRACK.x,TRACK.z,2.94,6.34,0,y,y+5.79,MAT_METAL);
  for(let i=-6;i<=6;i++){
    g.box(0,.1,i*.96,5.38,.06,.939,i%2?0x645756:0x716160,false);
    for(const s of sides){
      g.box(s*1.8,.16,i*.96,.55,.016,.08,cream,false);
      g.box(s*2.25,.164,i*.96,.222,.017,.55,iron,false);
    }
  }
  for(const s of sides){
    g.box(s*1.29,.164,0,.075,.018,12.39,gold,false);
    g.box(s*2.79,.58,0,.138,.13,12.62,cut,false);
    g.box(s*2.79,.2,0,.127,.129,12.62,iron,false);
    g.box(0,.5,s*6.26,5.55,.12,.15,timber,false);
    for(let j=-3;j<=3;j++) {
      const u=s*2.79,v=j*2.073;
      g.box(u,0,v,.223,.77,.233,timber,false);
      g.box(u,.69,v,.252,.124,.25,brass,false);
      if(Math.abs(j)!==3)continue;
      g.cyl(u,.81,v,.098,1.369,iron,false);
      g.box(u-s*.21,2.15,v,.702,.127,.136,cut,false);
      g.cyl(u-s*.432,1.502,v,.062,.624,iron,false);
      g.cyl(u-s*.432,1.57,v,.226,.054,brass,false);
      a.prim(UNIT.cone,TRACK.x+u-s*.432,y+1.764,TRACK.z+v,.429,.366,.429,gold);
      lantern(g,u,2.26,v,.81);
    }
  }
  sign(g,'Stride trials',0,.56,6.41,2.62);
}
