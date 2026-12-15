import { Color } from 'three/webgpu';
import { plate, tri, type V3 } from '../render/creatures/Sculpt';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import type { FrostWorks } from './FrostfallWorks';

const iron=0x425161,black=0x232e39,steel=0x7d94a5,wood=0x754934,plank=0xa77550,amber=0xef9b32;
const snow=0xe2edf8,canvas=0xebd298,blue=0x345977,red=0xa4382d,teal=0x347775;
const signs=[-1,1],gold=new Color(2.74,1.1,.33),hot=new Color(3.19,.32,.05);

/** Rope across a lane. Worn cloth streamers identify market stalls at a
 * distance, while the lit bulbs trace the route back to Bellflower. */
function garland(a:GeoAcc,x:number,y:number,z:number,w:number,lit:boolean){
  const n=14,sag=w*.087,dx=w/n;
  const h=(i:number)=>y-4*sag*(i/n)*(1-i/n);
  for(let i=0;i<n;i++){
    const u=x-w/2+dx*i,v=h(i),dy=h(i+1)-v;
    a.box(u+dx/2,v+dy/2,z,Math.hypot(dx,dy)+.02,.05,.05,black,0,0,Math.atan2(dy,dx));
    if(i===0)continue;
    if(lit){
      a.prim(UNIT.ico,u,v-.26,z,.34,.44,.34,i%3?gold:hot);
      a.box(u,v-.063,z,.11,.22,.11,black);
    }else{
      const tip:V3=[u+.11,v-.58-(i%4)*.14,z+.24],c=[canvas,red,blue,amber][i%4];
      tri(a,[u-.41,v,z],tip,[u+.39,v,z],c);
      tri(a,[u-.41,v,z],[u+.39,v,z],tip,c);
    }
  }
}

function stall({world,acc,nav,random}:FrostWorks,x:number,z:number,paint:number,kind:number) {
  const a=acc(x,z);
  world.box(x,8,z,1.73,.89,4.84,0,wood,true,MAT_WOOD);
  nav.blockRect(x,z,.94,2.45,0,false);
  a.box(x,8.96,z,2.07,.16,5.12,plank);
  a.box(x,11.33,z,.17,.19,5.24,wood);
  for(const s of signs) {
    a.box(x+s*.87,8.68,z,.11,.22,4.92,paint);
    a.box(x+s*1.36,10.75,z,.13,.13,5.18,wood);
    for(const t of signs){
      a.box(x+s*.84,9.66,z+t*2.29,.14,3.32,.14,wood);
      a.box(x+s*.67,11.04,z+t*2.29,1.8,.12,.16,wood,0,0,-s*.4);
    }
    for(let i=0;i<7;i++){
      const v=z+(i-3)*.74,c=i%2?canvas:paint;
      const wet=kind===2 && s>0 && i===4;
      const edge=x+s*1.62,y=10.72-(wet?.65:0);
      // Each sewn stripe sags individually, with one torn corner.
      const points:V3[]=[[x,11.46,v-.37],[x,11.46,v+.37],[edge,y,v+.37],[edge,y,v-.37]];
      plate(a,s>0?points:points.reverse(),[0,1,0],.058,c,c,wood);
      a.prim(UNIT.cone4,edge,y-.19,v,.23,.51,.89,c,Math.PI);
    }
    a.prim(UNIT.ico,x+s*1.04,8.06,z+s*2,1.4,1.28,2.72,snow);
  }
  // Ration tins, empty trays, abandoned fruit or a vendor's cold kettle.
  for(let i=0;i<4;i++){
    const v=z-1.56+i*1.05;
    a.box(x,9.06,v,1.53,.09,.93,iron);
    for(const t of signs)a.box(x+t*.73,9.18,v,.1,.28,.92,wood);
    if(kind===2 || (i+kind)%3===0)continue;
    for(let k=-1;k<=1;k++){
      const u=x+k*.4;
      if(kind===1)a.prim(UNIT.cyl,u,9.33,v,.26,.51,.26,random()>.6?canvas:teal);
      else a.prim(UNIT.ico,u,9.26,v+random()*.4-.19,.38,.37,.36,k<0?red:amber);
    }
  }
  if(kind===2){
    a.prim(UNIT.cyl,x,9.42,z,.93,.78,.93,black);
    a.prim(UNIT.cyl,x,9.82,z,1,.09,1,steel);
    a.box(x,9.92,z,.32,.18,.1,black);
  }else{
    a.box(x,10.85,z,.056,.97,.056,iron);
    a.prim(UNIT.cyl6,x,10.26,z,.34,.39,.34,kind===0?gold:steel);
  }
}

function market(city:FrostWorks){
  const {acc,col}=city;
  const fixtures=[[45,-136,teal,0],[45,-128,red,2],[45,-117,blue,1],
    [55,-134,amber,1],[55,-125,teal,0],[55,-116,red,2]];
  for(const [x,z,c,k] of fixtures)stall(city,x,z,c,k);
  for(const z of [-136,-119]){
    const a=acc(50,z);
    for(const s of signs){
      const u=50+7.19*s;
      col.addCyl(u,z,.12,8,14.6,MAT_WOOD);
      a.prim(UNIT.cyl6,u,11.38,z,.24,6.76,.24,wood);
      a.prim(UNIT.ico,u,14.72,z,.34,.56,.34,gold);
    }
    garland(a,50,14.54,z,14.38,false);
  }
  // A toppled stock crate and a trail of fruit stop short of the aisle.
  const a=acc(54,-129);
  a.box(53.82,8.45,-129,.88,.57,1.24,wood,.59,.14,1.51);
  for(let i=0;i<13;i++)a.prim(UNIT.ico,52.19+Math.sin(i*4.7)*1.47,8.105,-129+.21*i,.18,.18,.18,i%3?red:amber);
}

function refuge({world,acc,nav}:FrostWorks){
  const x=-75;
  for(const z of [-159,-191]){
    const a=acc(x,z);
    for(const s of signs){
      const u=x+s*5.8;
      world.cyl(u,8,z,.13,3.68,wood,true,MAT_WOOD);
      nav.blockRect(u,z,.16,.16,0,false);
      a.prim(UNIT.cone,u,11.69,z,.51,.61,.51,snow);
      a.box(u,10.21,z,1.68,1.75,.19,teal);
      for(const t of signs)a.box(u,10.21,z,t>0?.35:1.27,t>0?1.27:.35,.23,canvas);
      a.prim(UNIT.ico,u,8.03,z,2.63,.92,1.76,snow);
      a.box(u,11.11,z,1.83,.15,.31,snow);
      const orient=z> -175?1:-1;
      a.box(x+s*2.94,11.34,z,5.99,.13,.14,black);
      a.box(x+s*1.9,11.33,z-orient*2.05,.13,.14,4.21,black);
    }
    garland(a,x,11.41,z,11.6,true);
    for(let i=-4;i<=4;i++){
      const t=z+i*.57;
      a.box(x,8.075,t,4.39,.079,.545,i%2?wood:plank);
      for(const s of signs)a.box(x+1.82*s,8.119,t,.25,.012,.46,amber);
    }
  }
}

function scavengers({world,col,acc,nav}:FrostWorks){
  // The roof of Ashborn Heights has become a holdout. A pair of striped
  // timber lookouts face the two roads, leaving the central cache clear.
  const a=acc(75,-175);
  for(const s of signs){
    const x=75+9.6*s,z=-175+9*s;
    for(const t of signs) {
      for(const v of signs)a.box(x+t*1.88,42,z+v*1.89,.18,4,.18,wood);
      world.box(x+2*t,40,z,.24,1.44,4.12,0,wood,true,MAT_WOOD);
      a.box(x+t,44,z,2.44,.19,4.61,red,0,0,-t*.19);
      a.box(x+t,44.14,z,2.46,.12,4.68,snow,0,0,-t*.19);
    }
    world.box(x,40,z+s*1.91,4,1.51,.17,0,red,true,MAT_METAL);
    a.box(x,43.68,z+s*2.31,1.49,.12,.22,hot);
    const front=-175+s*14.95;
    const u=75+10.4*s;
    a.box(u,38.31,front,5.27,.21,.18,wood);
    const outline:V3[]=[[u-2,26,front],[u-.86,23.8,front+.45],[u+2,25,front],[u+2,38.34,front],[u-2,38.34,front]];
    plate(a,outline,[0,0,1],.1,red);
    // A split chevron, faded and weathered across a long strip of cloth.
    for(const j of signs)for(const v of [0,2.4]){
      a.box(u+j*.64,30.84+v,front+s*.29,2.24,.69,.082,canvas,0,0,j*.81);
    }
    for(let i=0;i<3;i++){
      const qx=100+5.47*s,qz=-175+(i-1)*7.9+s*.7;
      const b=acc(qx,qz);
      world.box(qx,8,qz,.94,1.58,5.84,0,iron,true,MAT_METAL);
      nav.blockRect(qx,qz,.47,2.92,0,false);
      b.box(qx,9.61,qz,1.12,.26,5.97,snow);
      for(let j=-2;j<=2;j++){
        b.box(qx,8.84,qz+j,1.03,.96,.38,j%2?red:amber,.51);
        b.box(qx,9.85,qz+j,.41,2.11,.77,j%2?plank:wood,.12*(i-j),0,s*.16);
      }
      if(i===1){
        col.addBox(qx,qz,.31,2.67,0,9.58,10.89,MAT_WOOD);
        b.box(qx,11.27,qz,.26,4.35,.26,iron);
        b.box(qx,12.34,qz+1.17,.13,1.92,2.38,red);
        b.prim(UNIT.ico,qx,13.52,qz,.48,.62,.48,hot);
      }
    }
  }
}

export function hollowMarket(city:FrostWorks) {
  market(city);
  refuge(city);
  scavengers(city);
}
