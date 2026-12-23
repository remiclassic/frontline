import { Color } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { MAT_METAL, MAT_WOOD, type ColliderWorld } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { frostBuildings, frostBridges, frostLanding, frostWalks } from './Frostfall';
import type { WorldBuilder } from './WorldBuilder';
import type { NavGrid } from './NavGrid';
import { buildFrostfallStreets } from './FrostfallStreets';
import { fillFrostRoom } from './FrostfallRooms';
import { frostSigns } from './FrostfallSigns';
import { frostScars } from './FrostfallScars';
import { frostTransit } from './FrostfallTransit';
import { frostArchitecture } from './FrostfallArchitecture';
import { hollowStreets } from './HollowStreets';
import { frostSettlement } from './FrostfallSettlement';
import { frostScene } from './FrostScene';
import { buildVenue } from './FrostfallInteriors';

const signs=[-1,1];
const ink=0x24364d, iron=0x465867, slate=0x758fa5, frost=0xe3f1fc, pearl=0xf5e8cd;
const brass=0xec9732, teal=0x357976, red=0xbc4833;
const ice=new Color(.31,1.69,2.34),lamp=new Color(2.84,1.33,.37);
const paint={home:0xbc705e,clinic:0x7bafa7,depot:0x9e7b60,shop:0x6384a2,lab:0xb0b8b7,relay:0x596979};
const stripe={home:0x864235,clinic:red,depot:brass,shop:teal,lab:0x2c797e,relay:0xd45e35};

type Tree=(type:string,x:number,y:number,z:number,s:number,sy:number,ry:number,r:number,g:number,b:number)=>void;
export type FrostWorks={
  world:WorldBuilder; col:ColliderWorld; nav:NavGrid;
  acc:(x:number,z:number)=>GeoAcc; plant:Tree; random:()=>number;
};
type Lot=typeof frostBuildings[number];

// Coordinates in each shop are local, with +Z at the main door.
// Stair flights are aligned all the way up to the open roof. The narrow
// treads are slabs so the next flight doesn't infill the one beneath it.
function building({world,nav,acc,col}:FrostWorks,b:Lot) {
  const {x,z,w,d,kind,levels}=b, W=w/2,D=d/2;
  const a=acc(x,z), accent=stripe[kind], wall=paint[kind];
  const galleries=frostWalks.filter(link=>link.a===b || link.b===b);
  const box=(u:number,y:number,v:number,sx:number,sy:number,sz:number,c:number|Color,solid=false)=>
    world.box(x+u,8+y,z+v,sx,sy,sz,0,c,solid);
  nav.blockRect(x,z,W,D,0);
  const flights={count:levels,rise:4,offset:5,landing:5.35};
  world.dyn.indoor.add({x,y:8,z,w,d,yaw:Math.PI,gallery:true,flights});
  // A timber aisle on the ground floor. Exact collision stays on the grade.
  box(0,-.08,0,w-.55,.097,d-.55,kind==='home'?0x946c56:0x75838b);
  box(0,.018,0,3.5,.009,d-.6,kind==='home'?0x954537:slate);
  for(let i=0;i<levels;i++) {
    const y=4*i,cap=i===levels-1?frost:0x96a2a1;
    // Four slabs surrounding the 3.2 x 8 m stairwell. Align adjoining
    // edges with the treads to avoid a one-frame drop at the last step.
    box((W-3.4)/2,y+3.74,0,W+3.4,.26,d,cap,true);
    box(-(W+6.6)/2,y+3.74,0,W-6.6,.26,d,cap,true);
    for(const s of signs)box(-5,y+3.74,s*(D+4)/2,3.2,.26,D-4,cap,true);
    for(let j=0;j<16;j++) {
      const top=y+(j+1)*.25;
      box(-5,top-.29,3.75-j*.5,3.2,.29,.5,iron,true);
      box(-5,top-.049,4.01-j*.5,3.2,.05,.04,j%4?slate:brass);
    }
    // The rail keeps the aisle free when approaching a landing sideways.
    box(-3.36,y+4,0,.13,.84,8,ink,true);
    box(-3.36,y+4.84,0,.18,.085,8.04,brass);
    for(const s of signs) {
      // Paired angled steel stringers support every flight. Their lower
      // edge stays outside the headroom of the flight underneath.
      a.box(x-5+s*1.37,8+y+1.81,z,.19,.31,8.96,ink,Math.atan(.5));
      // Side elevation with alternating bands of smoked and iced glass.
      box(s*(W-.17),y,0,.34,3.74,d-.6,wall,true);
      box(s*W,y+.82,0,.12,2.36,d-1.82,ink);
      for(let j=0;j<5;j++) {
        const v=(j-2)*(d-2)/5;
        box(s*(W+.055),y+1,v,.08,1.98,(d-2)/5-.38,(j+i)%3?0x425c71:0x7397a7);
      }
      box(s*W,y+3.61,0,.63,.29,d+.5,iron);
      // Arcade openings face both streets. Keep the centre lane clear
      // from either door, even with two squad members passing.
      const front=s*(D-.17);
      box(0,y+3.03,front,w,.71,.34,wall,true);
      box(0,y+3.68,s*D,w+.75,.32,.62,accent);
      const gallery=galleries.some(link=>link.floor===i && (s>0?link.a:link.b)===b);
      if(i && !gallery)box(0,y,front,4.4,3.03,.34,wall,true);
      else if(!i) {
        box(0,y+3,s*(D+.74),5.36,.28,2.12,accent,true);
        box(0,y+3.28,s*(D+.74),5.51,.12,2.27,frost);
        box(0,y+2.91,s*(D+.73),2.48,.09,.23,kind==='lab'?ice:lamp);
      }
      for(const j of signs){
        const u=j*5;
        box(j*2.35,y,front,.44,3.03,.36,iron,true);
        box(u,y,front,4.9,.82,.34,wall,true);
        box(u,y+.8,s*D,5.2,.09,.58,frost);
        box(j*(W+7.45)/2,y,front,W-7.45,3.03,.34,wall,true);
        // The remaining whole panes use the normal break / vault system.
        // The adjacent half is missing, giving both sightlines and cover.
        box(u,y+.82,front,.13,2.21,.19,iron,true);
        if(!i||(i===levels-1&&s===j))
          world.dyn.addPane(x+u+1.23*j*s,8+y+.84,z+front,0,2.31,2.17);
        if((i+j+s)%3===0)a.box(x+u,9.84+y,z+s*(D+.05),5.01,.32,.18,0x9f7649,0,0,.23*s);
        box(j*(W-.42),y,s*(D-.24),.65,3.79,.71,iron);
      }
    }
    // A side ward, shop counter or bedroom off the common aisle.
    const screen=kind==='lab'||kind==='clinic';
    box(3,y,2.7,.24,screen?3.74:1.15,5.5,screen?0x769190:accent,true);
    box(3,y,-4.6,.24,3.74,2.75,iron,true);
    box(4.92,y,-5.85,3.6,3.74,.24,wall,true);
    // A wide, hinged side-room door. Its leaf folds into the alcove,
    // clear of the central lane and both stair and roof routes.
    if(!i){
      for(const j of signs)box(3,y,-1.64+j*1.337,.26,3.74,.51,accent,true);
      box(3,y+2.63,-1.64,.26,1.11,2.2,iron,true);
      world.dyn.addDoor(col,x+3,8,z-1.64,-Math.PI/2,2.18,2.63,false);
    }
    box(-5,y+3.44,6,.19,.15,1.15,lamp);
    // The room's hero props and all collision remain resident. Knickknacks
    // use a distance-loaded layer below.
    if(kind==='home'||kind==='clinic') {
      for(const v of [-3,2.8]){
        box(W-2,y,v,2.95,.63,1.67,iron,true);
        box(W-2,y+.63,v,2.89,.16,1.64,pearl);
        box(W-2.5,y+.79,v,1.78,.08,1.63,kind==='home'?red:teal);
        box(W-.97,y+.8,v,.59,.13,1.12,frost);
      }
    } else {
      box(W-1,y,-.6,1.32,2.47,7,iron,true);
      for(const h of [.21,.92,1.64,2.38])box(W-1.18,y+h,-.6,1.46,.1,7.07,slate);
      box(5.4,y,2.2,1.48,1.02,4,accent,true);
      box(5.4,y+1.02,2.2,1.69,.11,4.17,pearl);
    }
  }
  const top=8+levels*4;
  for(const s of signs) {
    // Interrupted parapets leave bridge access and a clean vault line.
    for(const j of signs) {
      box(j*(W+2)/2,top-8,s*(D-.19),W-2,.58,.39,iron,true);
      const sideZ=j*(D+2)/2+frostLanding/2,span=D-2-j*frostLanding;
      box(j*(W+2)/2,top-7.42,s*(D-.19),W-2,.12,.51,frost);
      const parapet=(v:number,length:number)=>{
        box(s*(W-.19),top-8,v,.39,.58,length,iron,true);
        box(s*(W-.19),top-7.42,v,.51,.12,length,frost);
      };
      // An unobstructed landing at the top of the west fire escape.
      if(s<0&&j<0&&levels>1){
        parapet(-(D+1.1)/2,D-1.1);
        parapet((frostLanding-2+1.1)/2,frostLanding-2-1.1);
      }else parapet(sideZ,span);
    }
    // Exterior illuminated sign brackets and trade marks.
    const x0=x+W-1.42,z0=z+s*(D+.28);
    a.box(x0,11.95,z0,2.88,3,.28,ink);
    a.box(x0,11.95,z0+s*.17,2.56,2.68,.09,accent);
    for(const j of signs) {
      const c=kind==='clinic'?lamp:ice;
      if(kind==='clinic')a.box(x0,11.95,z0+s*.24,j>0?.62:1.98,j>0?1.98:.62,.12,c);
      else if(kind==='lab'||kind==='relay')a.box(x0+j*.4,11.95,z0+s*.24,.36,1.79,.12,c,0,0,j*.45);
      else a.box(x0+j*.44,12.12,z0+s*.24,1.34,.38,.12,pearl,0,0,-j*.74);
    }
    if(kind==='shop')for(let i=-3;i<=3;i++)
      a.box(x+5+i*.68,10.87,z+s*(D+.65),.68,.28,1.7,i%2?accent:pearl,s*.28);
  }
  // Different utility silhouettes mark the destinations from adjacent roofs.
  const ux=x+W-3.25,uz=z-D+3.5;
  world.box(ux,top,uz,3.7,1.36,3.76,0,iron,true,MAT_METAL);
  a.box(ux,top+1.42,uz,3.84,.14,3.94,frost);
  for(let i=0;i<5;i++)a.box(ux,top+.34+i*.18,uz+1.9,3.19,.096,.12,ink);
  if(kind==='relay'||b.id==='aurora') {
    const h=b.id==='aurora'?25:14;
    for(const s of signs)a.box(ux+s*.63,top+1.4+h/2,uz,.18,h,.23,red,0,0,s*.074);
    for(let i=0;i<7;i++)a.box(ux,top+1.9+i*h/7,uz,2.65-i*.23,.25,.31,i%2?red:pearl);
    a.prim(UNIT.ico,ux,top+h+1.41,uz,.75,1.48,.75,lamp);
    a.prim(UNIT.dome,ux,top+5.02,uz+1.2,4.33,2.17,4.33,frost,-1.86);
    a.prim(UNIT.cyl,ux,top+5.16,uz+2.64,.16,2.97,.16,iron,-1.86);
  } else if(kind==='depot') {
    for(const s of signs){
      const h=s===1?8:5;
      a.prim(UNIT.cyl16,ux+s,top+h/2+1.44,uz,1.45,h,1.45,iron);
      for(let j=0;j<2;j++)a.prim(UNIT.cyl16,ux+s,top+h-j*1.5+1,uz,1.5,.72,1.5,red);
    }
  } else if(kind==='home') {
    a.prim(UNIT.cyl16,ux,top+3.46,uz,3.29,3.88,3.29,0x8c6044);
    for(const h of [2,4.8])a.prim(UNIT.cyl16,ux,top+h,uz,3.39,.28,3.39,iron);
    a.prim(UNIT.cone,ux,top+5.94,uz,3.63,1.22,3.63,frost);
  }
}

function linkLanding({dyn}:WorldBuilder,a:Lot,b:Lot,level:number,x:number,z:number,w:number,d:number) {
  const rooms=dyn.indoor,y=8+4*level,across=a.z===b.z;
  const first=rooms.at(a.x,a.z,y)!,last=rooms.at(b.x,b.z,y)!;
  // Overlap the building bounds just enough to cover the join between
  // the two collision slabs when an AI target pauses on the threshold.
  rooms.add({x,y,z,w:w+(across?.5:0),d:d+(across?0:.5),yaw:0,gallery:false,
    link:{ends:[first,last],level,across,z}});
}

function roofBridge({world,acc}:FrostWorks,{a,b,x,z,w,d,across}:typeof frostBridges[number]) {
  const y=8+a.levels*4,batch=acc(x,z);
  linkLanding(world,a,b,a.levels,x,z,w,d);
  world.box(x,y-.38,z,w,.38,d,0,0x916b50,true,MAT_WOOD);
  for(const s of signs) {
    const u=x+(across?0:1.67*s),v=z+(across?1.67*s:0);
    world.box(u,y+.79,v,across?w:.12,.13,across?.12:d,0,brass,true,MAT_METAL);
    batch.box(u,y-.41,v,across?w:.26,.59,across?.26:d,iron);
    for(let i=-5;i<=5;i++)batch.box(u+(across?i*w/10:0),y+.41,v+(across?0:i*d/10),.12,.87,.12,iron);
  }
}

/** Enclosed cooperative galleries carry a second route through the flats.
 * Leave the sides open above the solid kickboards for sightlines. */
function skywalk({world,acc}:FrostWorks,{a,b,x,y,z,w,d,floor}:typeof frostWalks[number]) {
  const g=acc(x,z),trim=x>50?red:teal;
  linkLanding(world,a,b,floor,x,z,w,d);
  world.box(x,y-.34,z,w,.34,d,0,0x986a4b,true,MAT_WOOD);
  world.box(x,y+2.94,z,w+.22,.17,d,0,ink,true,MAT_METAL);
  g.prim(UNIT.prism,x,y+3.32,z,w+.49,.59,d,frost);
  for(const s of signs){
    const u=x+s*1.93;
    world.box(u,y,z,.16,.91,d,0,trim,true,MAT_METAL);
    g.box(u,y+.91,z,.31,.12,d,brass);
    g.box(u,y-.31,z,.38,.45,d,iron);
    g.box(u,y+2.86,z,.35,.39,d,trim);
    for(let i=-3;i<=3;i++){
      const v=z+i*d/7;
      g.box(u,y+1.39,v,.21,2.84,.19,iron);
      if(i%2)g.box(u,y+2.11,v+s*.55,.15,1.68,.14,iron,-s*.76);
      g.box(x+s*1.48,y+.012,v,.12,.026,d/7,brass);
    }
    for(const t of signs){
      if(s===1)g.box(x,y+2.86,z+t*d*.26,.52,.17,2.2,lamp);
      g.box(u+s*.17,y+1.93,z+t*d*.25,.11,.55,.45,lamp);
      g.box(u+s*.17,y+2.21,z+t*d*.25,.26,.11,.6,ink);
    }
  }
}

export function buildFrostfall(world:WorldBuilder,col:ColliderWorld,nav:NavGrid,acc:FrostWorks['acc'],plant:Tree) {
  const city={world,col,nav,acc,plant,random:mulberry32(6314)};
  for(const b of frostBuildings){
    building(city,b);
    buildVenue(city,b);
    fillFrostRoom(city,b);
  }
  for(const bridge of frostBridges)roofBridge(city,bridge);
  for(const walk of frostWalks)skywalk(city,walk);
  buildFrostfallStreets(city);
  frostScars(city);
  frostSigns(city);
  frostTransit(city);
  frostArchitecture(city);
  frostSettlement(city);
  hollowStreets(city);
  frostScene(city);
}
