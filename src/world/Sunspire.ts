import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { MAT_STONE, MAT_WOOD, type ColliderWorld } from './Colliders';
import type { DynamicWorld } from './Dynamic';
import { UNIT } from './Geo';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const cream=0xffe4ba, tile=0xbd5d42, stone=0xb08d79, ivory=0xf7e9ce, honey=0xffb742;
const ink=0x243843, bronze=0x945534, verdigris=0x338984, pine=0x1a5657, dark=0x533937;
const glow=new Color(2.8,1.34,.34), sides=[-1,1], half=Math.PI/2;

/** A guild of navigators keeps the port clock. The shallow, covered toll
 * passages on either side of the compass are offset to break the view from
 * one landing court to the other, even when both doors are open. */
export function buildSunspire(site:Omit<WonderSite,'vista'>, col:ColliderWorld, nav:NavGrid, dyn:DynamicWorld) {
  const y=site.h(0,0), a=site.acc(0,0), {walls,roofs}=site.map.buildings;
  function solid(x:number,z:number,w:number,d:number,top:number,color:number,bottom=0,material=MAT_STONE) {
    a.box(x,y+(top+bottom)/2,z,w,top-bottom,d,color);
    col.addBox(x,z,w/2,d/2,0,y+bottom,y+top,material);
    if(!bottom)nav.blockRect(x,z,w/2,d/2,0);
  }
  // A local elevation, viewed from +Z.
  function facade(x:number,z:number,yaw:number) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (u:number,v:number,f:number,w:number,h:number,d:number,color:number|Color,roll=0)=>
      a.box(x+c*u+s*f,y+v,z-s*u+c*f,w,h,d,color,0,yaw,roll);
  }
  function flowers(x:number,z:number,h:number,span:number,seed:number) {
    for(let j=0;j<9;j++){
      const t=2.4*j+seed, r=span*(.22+.05*j);
      const u=x+Math.sin(t)*r, v=z+Math.cos(t)*r*.68;
      a.prim(UNIT.ico,u,y+h+.24*Math.cos(t),v,span*.74,.78,span*.57,j%3?0x3f7846:0x6f9538,0,t);
      if(j%2) a.prim(UNIT.ico,u,y+h+.28,v,.64,.52,.71,j%3?0xef5086:0xf08e99,0,t);
    }
  }

  function house(x:number,z:number,w:number,d:number,h:number,idx:number,detail=true) {
    const paint=walls[idx%walls.length], roof=roofs[idx%roofs.length];
    solid(x,z,w,d,h,paint);
    a.box(x,y+.47,z,w+.13,.96,d+.13,stone)
      .box(x,y+.97,z,w+.21,.16,d+.21,cream)
      .box(x,y+h-.47,z,w+.26,.45,d+.26,ivory)
      .box(x,y+h-.08,z,w+.76,.34,d+.76,dark)
      .prim(UNIT.prism,x,y+h+1.045,z,w+1,1.91,d+1,roof)
      .box(x,y+h+1.97,z,.29,.28,d+1.18,tile);
    col.addBox(x,z,w/2+.4,d/2+.4,0,y+h-.22,y+h+1.45);
    const chimney=x+w*.26;
    a.box(chimney,y+h+1.55,z-1,1,2.96,.94,paint)
      .box(chimney,y+h+3,z-1,1.28,.36,1.18,ivory)
      .box(chimney,y+h+3.3,z-1,1.04,.26,.98,tile);
    for(let face=0;face<4;face++){
      const yaw=face*half, length=face%2?d:w, r=(face%2?w:d)/2;
      if(!detail && Math.abs(x+Math.sin(yaw)*r)>Math.abs(x)+1)continue;
      // These end walls abut the clock bridge. Windows would face solid stone.
      if(z===-16 && Math.sign(x)*Math.sin(yaw)<-.99) continue;
      const f=facade(x,z,yaw);
      const n=Math.max(1,Math.floor(length/3.6)), span=length/n;
      for(let j=0;j<n;j++){
        const u=span*(j+.5)-length/2;
        for(let v=h-2.54;v>1.98;v-=3.65) {
          const shade=hash2(j+face,x,z+v)>.37?pine:verdigris;
          f(u,v,r+.022,1.65,2.46,.14,ivory);
          f(u,v,r+.11,1.34,2.17,.07,ink);
          f(u,v-1.18,r+.19,1.97,.22,.43,cream);
          if(!detail)continue;
          f(u,v+.32,r+.16,1.33,.086,.06,stone);
          f(u,v,r+.17,.075,2.18,.07,stone);
          for(const k of sides) {
            f(u+k*1.09,v,r+.12,.55,2.25,.16,shade);
            for(const height of [-.81,.81]) f(u+k*1.09,v+height,r+.205,.6,.094,.07,dark);
          }
          if(v>4 && (face+j+idx)%3===1 && face%2===0){
            f(u,v-1.06,r+.32,2.55,.27,.71,bronze);
            const c=Math.cos(yaw),s=Math.sin(yaw);
            flowers(x+c*u+s*(r+.47),z-s*u+c*(r+.47),v-.67,1.35,j);
          }
        }
      }
      if(detail)for(const k of sides) {
        const u=k*(length/2-.32);
        f(u,(h-.4)/2,r+.033,.56,h-.4,.09,cream);
        for(let i=0;i<5;i++)f(u,1.38+.62*i,r+.09,i%2?.81:.55,.57,.15,cream);
      }
    }
  }

  // Short streets between the waterfront and the square. Narrow shops and
  // chimneys rise behind the playable facades so the city continues in flight.
  for(const k of sides) {
    for(let i=-3;i<=3;i++) house(75*k,12*i,14,12,9+((i+3)*7%5),i+4+k,false);
    for(let i=0;i<3;i++)house(k*(44+i*9.6),33,9.6,18,8+i*1.38,i+2,false);
    for(const j of sides) {
      house(19*k,16*j,14,10,j<0?11:8.6,2+k+j);
      house(51*k,18*j,12,12,10.5,4-k-j);
      house(35*k,35*j,12,10,8.2,3+k+j);
    }
  }
  for(let i=-5;i<=5;i++) {
    house(i*13,-41,13,14,8+(i*i*3)%7,i+7,false);
    house(i*15+3,-61,15,17,11+(i*i*5)%11,6-i,false);
  }

  // Compass of contrasting limestone and blue tile, visible from the decks.
  for(let i=-17;i<=17;i++)for(let j=-8;j<=8;j++) {
    const stonework=[0xd9baa0,0xe3c6aa,0xe4c9b1,0xe0bfa1];
    a.box(4*i,y-.033,4*j,3.965,.091,3.965,stonework[(i*i+7*j+64)%4]);
  }
  for(let n=0;n<48;n++) {
    const f=facade(0,0,n*Math.PI/24);
    f(0,.029,11.7,1.55,.024,.34,n%2?pine:verdigris);
    f(0,.03,11.36,1.5,.028,.13,ivory);
    f(0,.029,4.7,.62,.023,.24,bronze);
    if(n%6===0) {
      f(0,.033,8.34,.69,.03,n%12?3.7:5.85,ivory);
      f(0,.056,8.34,.26,.025,n%12?3.3:5.4,verdigris);
      f(0,.035,4.71,.48,.024,.48,honey);
    }
  }

  // Covered shortcuts. The game handles interaction, moving leaves and reset.
  for(const k of sides){
    const x=k*21, z=k*2;
    for(const j of sides){
      const edge=5*j, inner=z+1.48*j;
      solid(x,(edge+inner)/2,5,Math.abs(edge-inner),3.2,cream);
    }
    solid(x,0,5,10,5.8,0xdd8e51,3.2);
    a.box(x,y+5.73,0,5.72,.42,10.8,tile).box(x,y+5.37,0,5.4,.25,10.4,ivory);
    dyn.addDoor(col,x-2.32*k,y,z,half,2.96,3.2,false);
    for(const j of sides) {
      const f=facade(x,z,j*half);
      for(const sign of sides) f(sign*1.65,1.65,2.54,.34,3.3,.2,bronze);
      f(0,3.27,2.55,3.76,.27,.24,bronze);
      f(0,4.29,2.55,1.24,1.24,.16,pine,half/2);
      f(0,4.29,2.65,.63,.63,.12,honey,half/2);
      f(0,4.29,2.74,.33,.33,.1,glow);
    }
  }

  // The north arcade spans the market. Its high arch frames the clock tower.
  const archZ=-16;
  for(const k of sides) {
    solid(k*8.6,archZ,7,5.4,9.8,0xeab77b);
    a.box(k*8.6,y+.73,archZ,7.2,1.52,5.56,stone);
    for(const j of sides) {
      a.box(k*5.57,y+1.98,archZ+j*2.7,.85,4,.4,ivory)
        .box(k*5.57,y+4,archZ+j*2.7,1.24,.45,.76,ivory);
      // A sunburst over three wave bands marks the market from both courts.
      const f=facade(k*8.92,archZ,j<0?Math.PI:0);
      f(0,8.82,2.94,4.66,.19,.22,bronze);
      f(0,5.72,2.94,3.38,6.22,.14,pine);
      f(0,5.72,3.04,3.06,6.08,.08,verdigris);
      for(const sign of sides) {
        f(sign*1.39,5.72,3.1,.07,6.08,.08,honey);
        f(sign*2.02,8.81,2.95,.28,.28,.31,honey,half/2);
      }
      for(let i=0;i<6;i++)f(0,6.58,3.13,.13,2.3,.09,honey,i*Math.PI/6);
      f(0,6.58,3.22,.86,.86,.11,ivory,half/2);
      for(let i=0;i<3;i++)for(const sign of sides)
        f(sign*.54,3.62+i*.51,3.13,1.23,.16,.1,i===2?honey:ivory,sign*.43);
    }
  }
  for(let i=0;i<24;i++) {
    const t=(i+.5)*Math.PI/24;
    const bottom=4+4.27*Math.sin(t), x=5.1*Math.cos(t);
    const w=5.1*(Math.cos(i*Math.PI/24)-Math.cos((i+1)*Math.PI/24));
    solid(x,archZ,w+.03,5.4,9.8,0xeab77b,bottom);
    for(const k of sides)a.box(5.51*Math.cos(t),y+4+4.56*Math.sin(t),archZ+k*2.77,
      .93,.75,.32,i%3?ivory:cream,0,0,t);
  }
  a.box(0,y+9.64,archZ,24.5,.45,6.1,cream).box(0,y+9.97,archZ,24.9,.28,6.32,tile);
  solid(0,archZ,7.25,6,19.5,0xe19761,10.1);
  for(let i=0;i<4;i++){
    const f=facade(0,archZ,i*half),r=i%2?3.64:3.02;
    f(0,14.95,r,5.5,5.5,.12,cream);
    for(const k of sides)f(k*(r===3.02?3.25:2.87),14.95,r,.31,8.42,.2,ivory);
    // Each clock face is one disc instead of sixteen overlapping panels.
    const yaw=i*half;
    for(const [offset,size,depth,color] of [[.08,5.92,.19,bronze],[.2,5.1,.22,pine]]){
      a.prim(UNIT.cyl16,Math.sin(yaw)*(r+offset),y+14.95,archZ+Math.cos(yaw)*(r+offset),
        size,depth,size,color,half,yaw);
    }
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      f(2.1*Math.cos(t),14.95+2.1*Math.sin(t),r+.38,j%3?.26:.48,.13,.17,ivory,t);
    }
    for(const t of [.53,2.09])f(.81*Math.cos(t),14.95+.81*Math.sin(t),r+.47,1.85,.19,.18,honey,t);
    f(0,14.95,r+.55,.52,.52,.2,glow,half/2);
  }
  for(const h of [10.32,19.28])a.box(0,y+h,archZ,8.17,.61,7.37,ivory);
  a.prim(UNIT.cyl16,0,y+20.06,archZ,6.84,1.02,6.84,pine)
    .prim(UNIT.dome,0,y+20.55,archZ,7.39,8.23,7.39,verdigris)
    .prim(UNIT.cyl,0,y+25,archZ,.39,4.3,.39,honey)
    .prim(UNIT.ico1,0,y+27,archZ,1.39,1.39,1.39,honey);
  col.addCyl(0,archZ,3.6,y+19.5,y+24.7);
  col.addCyl(0,archZ,.65,y+24.7,y+27.8);

  // Shaded stalls in the northern lane. Fabric awnings on slim wooden frames.
  function stall(x:number,z:number,canopy:number) {
    solid(x,z,5.6,2.75,1.14,bronze,0,MAT_WOOD);
    for(const j of sides) {
      a.box(x,y+.83,z+j*1.39,5.55,.17,.09,honey);
      for(const k of sides) {
        a.box(x+j*2.58,y+2.01,z+k*1.19,.16,3.96,.16,dark);
        col.addBox(x+j*2.58,z+k*1.19,.08,.08,0,y+1.14,y+4,MAT_WOOD);
      }
    }
    for(let i=-4;i<=4;i++){
      a.box(x+.68*i,y+3.87,z,.68,.16,4,i%2?ivory:canopy,.12);
      a.box(x+.68*i,y+3.43,z+1.95,.68,.45,.1,i%2?ivory:canopy);
      for(let j=-2;j<=2;j++)
        a.prim(UNIT.ico,x+i*.55,y+1.21,z+j*.31,.43,.37,.43,[0xe65136,0xe49e16,0x94b837][(i+4)%3],0,j);
    }
    col.addBox(x,z,3.06,1.99,0,y+3.5,y+4.1,MAT_WOOD);
  }
  for(const k of sides) {
    stall(10*k,-30,verdigris);
    stall(31*k,-23,0xe85b43);
    stall(35*k,21,0xe6a43c);
    // Staggered blue tile planters and square merchant coffers.
    for(const [px,pz] of [[7.5,-6],[31,1],[44,-8],[54,9]]) {
      const x=k*px,z=k*pz;
      solid(x,z,3.6,3.5,1.18,verdigris);
      a.box(x,y+.98,z,3.8,.29,3.7,ivory).box(x,y+.17,z,3.75,.34,3.62,pine);
      for(const j of sides){
        a.box(x,y+.65,z+j*1.757,3.6,.065,.04,honey).box(x+j*1.807,y+.65,z,.04,.065,3.5,honey);
        flowers(x+.75*j,z-.48*j,1.21,.92,z+j);
      }
      flowers(x,z,1.24,1.85,x);
    }
    for(const [px,pz,w,h] of [[10,6,3.4,2.65],[39,11,4.2,2.74],[49,-3,5.6,3.15],[2.3,-26,3,2.37]]) {
      const x=k*px,z=k*pz;
      solid(x,z,w,3,h,0x986040,0,MAT_WOOD);
      for(const sign of sides) {
        const f=facade(x,z,sign*half);
        f(0,h*.5,w/2,2.73,h-.27,.13,pine);
        f(0,h*.5,w/2+.1,h*.52,h*.52,.14,honey,half/2);
        f(0,h*.5,w/2+.18,h*.33,h*.33,.07,verdigris,half/2);
        a.box(x+sign*(w/2-.18),y+h*.5,z,.24,h+.06,3.15,dark);
        const face=facade(x,z,sign>0?0:Math.PI);
        face(0,h*.5,1.52,w-.74,h-.46,.08,0x7d5243);
        for(const side of sides)face(0,h*.5,1.59,Math.hypot(w-.66,h-.38),.21,.12,0xc48d56,
          side*Math.atan2(h-.38,w-.66));
        face(0,h*.5,1.68,.63,.63,.13,bronze,half/2);
        face(0,h*.5,1.77,.32,.32,.08,honey,half/2);
      }
      for(const v of [.13,h-.13])a.box(x,y+v,z,w+.08,.21,3.11,bronze);
    }
  }

  // A brass armillary marks the seaward turn. The central column interrupts
  // the open view from one end of the quay to the other at touchdown.
  const basin=26;
  for (const [h,w,depth,tint] of [[.48,6.4,.96,stone],[.9,6.64,.24,ivory],[1.04,6.12,.09,0x46aebb],
    [1.85,2.7,1.65,pine],[2.58,3.04,.31,honey],[3,2.06,.58,bronze]]) {
    a.prim(UNIT.cyl16,0,y+h,basin,w,depth,w,tint);
  }
  a.prim(UNIT.ico1,0,y+5.2,basin,1.94,1.94,1.94,honey);
  for(let i=0;i<24;i++){
    const t=i*Math.PI/12;
    for (const k of sides) {
      const f=facade(0,basin,k*.8);
      f(Math.sin(t)*2.05,5.2+Math.cos(t)*2.05,0,.56,.16,.16,k===1?honey:bronze,-t);
    }
    const f=facade(0,basin,t);
    f(0,5.2,2.24,.61,.3,.12,verdigris);
    if(i%2) f(0,5.2,2.32,.085,.25,.12,honey);
  }
  col.addCyl(0,basin,3.2,y,y+1.08);
  col.addCyl(0,basin,1.36,y+1.08,y+3.3);
  col.addCyl(0,basin,2.33,y+3.3,y+7.35);
  nav.blockRect(0,basin,3.2,3.2,0);

  // Clusters of sails beyond a sea wall. The iron work leaves the horizon open.
  solid(0,36,138,1.15,1.17,stone);
  a.box(0,y+1.12,36,138,.22,1.34,ivory);
  for(let x=-66;x<=66;x+=6) {
    solid(x,36,1.35,1.6,4.46,cream);
    a.box(x,y+4.4,36,1.62,.27,1.88,tile);
    if(x<66) {
      a.box(x+3,y+3.73,36,6,.13,.16,ink);
      for(let j=1;j<=7;j++)a.box(x+j*.75,y+2.47,36,.09,2.52,.09,ink);
      col.addBox(x+3,36,3,.08,0,y+1.17,y+3.8);
    }
  }
  for(const [x,z,scale] of [[-39,72,.82],[32,88,1.18],[77,121,.74],[-4,147,.68]]){
    const g=site.acc(x,z);
    g.prim(UNIT.ico,x,1,z,34*scale,7*scale,9*scale,bronze)
      .box(x,16*scale,z,.64,33*scale,.64,dark)
      .box(x,4*scale,z,24*scale,1.12*scale,7*scale,cream);
    for(let j=0;j<3;j++){
      const w=(21-j*4)*scale;
      g.box(x,(10+j*7.22)*scale,z,w,6.54*scale,.26,ivory)
        .box(x,(13.4+j*7.22)*scale,z,w+2,.38,.42,dark)
        .box(x,(7.4+j*7.22)*scale,z,w,.59*scale,.36,j%2?tile:verdigris);
    }
  }
}
