import { Color } from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { UNIT, type GeoAcc } from './Geo';
import { frostBuildings } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';
import { MAT_METAL } from './Colliders';

const ink=0x223040,metal=0x455566,pearl=0xe3e1bc,steel=0x6c7a82;
const frost=0xe4efff,ice=0xb4cede,amber=0xf3b348,red=0xc45037;
const lamp=new Color(2.73,1.39,.4);
const signs=[-1,1];

/** Salvage has been stripped from the road-facing shop windows. Powder
 * banks up around the debris and in the lee of rooftop heat exchanges. */
function lot({acc,nav,world}:FrostWorks,b:typeof frostBuildings[number]){
  const {x,z,w,d,kind,levels}=b,W=w/2,D=d/2,top=8+4*levels;
  const a=acc(x,z),rnd=mulberry32(1000+x*77+z*101);
  const wood=kind==='home'?0x8f4b3e:0x8f684b;
  for(const s of signs){
    // Interrupted curbs, snow-filled gutters and walkways, stopping at
    // the plinth rather than running across the interiors.
    const end=z+s*17.6;
    a.box(x,8.001,z+s*(D+17.5)/2,35,.11,17.5-D,steel);
    a.box(x+s*(W+17.5)/2,8.001,z,17.5-W,.11,d,steel);
    a.box(x,8.049,end,35.34,.19,.33,ink);
    a.box(x+s*17.6,8.049,z,.33,.19,35.34,ink);
    for(let j=-3;j<=3;j++){
      if(j!==0)a.box(x+j*4.7,8.14,end,4.36,.11,.39,rnd()<.24?amber:ice);
      a.box(x+s*17.6,8.14,z+j*4.7,.39,.11,4.36,rnd()<.2?amber:ice);
      if(j!==0)a.box(x+j*4.7,8.059,z+s*(D+17.5)/2,.07,.016,17.5-D,metal);
    }
    for(const j of signs){
      const drift=x+j*(6+rnd()*6);
      a.prim(UNIT.ico,drift,8.05,end,.9+rnd()*9,.65+rnd(),1.4+rnd()*3,frost);
      a.prim(UNIT.ico,drift+j*1.84,8.02,end-s*.47,4.41,.92,2.21,ice);
      // Rusted drainpipes and roof eaves with ice teeth.
      const p=x+j*(W-.55),front=z+s*(D+.32);
      a.prim(UNIT.cyl,p,8+levels*2,front,.31,levels*4,.31,metal);
      for(let i=0;i<4;i++)a.prim(UNIT.cyl,p,8.35+i*(levels-.1),front,.43,.14,.43,steel);
      for(let i=0;i<5;i++){
        const h=.41+rnd()*1.19;
        a.prim(UNIT.cone4,x+j*(3.6+i*.53),top-h/2+.23,z+s*(D+.13),.34,h,.4,ice,Math.PI);
      }
      // Accumulated drifts on the parapet corners, away from landings.
      a.prim(UNIT.ico,x+j*(W-1.6),top+.22,z+s*(D-.93),3.78,1.38,3.22,frost);
      a.prim(UNIT.ico,x+j*(W-3.6),top+.06,z+s*(D-1.1),4.91,1.12,2.11,ice);
    }
    for(const j of [-1,1]){
      const u=x+s*(W-.7),v=z+j*(D-2);
      a.box(u,top+1.16,v,.12,2.33,.13,metal);
      a.box(u,top+2.24,v,.25,.26,.26,amber);
    }
    a.box(x+s*(W-.7),top+1.16,z+3,.12,2.33,.13,metal);
    if(levels>1){
      // Abandoned balconies below the upper windows.
      const u=x+s*5,v=z+s*(D+.56);
      const h=top-4;
      world.box(u,h-.24,v,5.54,.24,1.78,0,metal,true,MAT_METAL);
      world.box(u,h+.93,v+s*.79,5.53,.11,.16,0,ink,true,MAT_METAL);
      for(let j=-4;j<=4;j++)a.box(u+j*.67,h+.47,v+s*.79,.086,.94,.12,metal);
      a.box(u,h+1.08,v+s*.79,5.54,.09,.18,frost);
      a.box(u+1.54,h+.63,v+s*.89,1.57,1,.11,kind==='clinic'?red:wood);
      if(kind==='clinic')for(const k of signs)
        a.box(u+1.54,h+.66,v+s*.96,k>0?.23:.83,k>0?.83:.23,.08,pearl);
    }
  }
  // Utility feed along the edge of the roof. Guide the eye to the high
  // path with the same amber livery as the stair nosings and bridge rails.
  const u=x+W-3.25,v=z-D+3.5;
  for(let i=-1;i<=1;i++){
    a.box(u+i*.73,top+.17,v+3.7,.48,.39,4.32,i===0?amber:steel);
    a.box(u+i*.73,top+.31,v+5.73,.62,.67,.67,ink);
  }
  if(kind==='clinic'){
    world.box(u,top+1.48,v,.4,4.3,.4,0,metal,true,MAT_METAL);
    a.box(u,top+4.03,v,3.03,3,.32,red);
    for(const s of signs)a.box(u,top+4.03,v,s>0?.72:2.34,s>0?2.34:.72,.41,pearl);
    a.box(u,top+5.61,v,3.34,.18,.66,frost);
    a.prim(UNIT.ico,u,top+5.97,v,.63,.72,.63,lamp);
  }
  // Collection bins and abandoned supplies outside the side entrance.
  // Keep the central door, both streets, and the subway clear.
  const binX=x+(x<0?-1:1)*8,binZ=z+14;
  world.box(binX,8,binZ,3.25,1.51,1.59,0,kind==='clinic'?red:0x426b66,true,MAT_METAL);
  nav.blockRect(binX,binZ,1.63,.8,0,false);
  a.box(binX,9.52,binZ,3.46,.23,1.75,metal);
  a.box(binX,9.72,binZ,3.37,.21,1.69,frost);
  for(const s of signs) {
    a.box(binX+s*1.31,8.84,binZ+.79,.18,1.32,.16,ink);
    a.prim(UNIT.ico,binX+s*2.12,8.32,binZ,1.23,1.21,1.11,ink);
    a.prim(UNIT.ico,binX+s*2.13,8.68,binZ,1.11,.39,.88,ice);
  }
  a.box(binX,8.89,binZ+.81,1.22,.56,.08,pearl);
  for(let i=-1;i<=1;i++)a.box(binX+i*.29,8.89,binZ+.87,.12,.44,.06,ink,0,0,-.34);
}

function scuffs(a:GeoAcc,x:number,z:number,y:number,random:()=>number) {
  for(let j=0;j<16;j++){
    const u=x+(random()-.5)*6.5,v=z+(random()-.5)*2.25;
    if(j%2)a.box(u,y+.051,v,.36,.026,.49,j%3?pearl:0x8994a0,0,random()*6.28);
    else a.prim(UNIT.ico,u,y+.08,v,random()*.61+.22,.23,random()*.61+.19,j%4?metal:steel,0,random()*6.28);
  }
}

function streets({world,nav,acc}:FrostWorks){
  const rnd=mulberry32(7226);
  for(const z of [-100,-50,0,50,100])for(const x of [-125,-75,-25,25,75,125]){
    const a=acc(x,z);
    // Leave tire ruts in slush, with a patchwork of exposed asphalt.
    for(const s of signs) {
      for(const j of signs){
        const width=13+rnd()*26;
        a.box(x+2*j,8.013,z+s*3.54+j*.98,width,.013,.26,steel,0,.009*s);
      }
      const u=x+s*12;
      a.prim(UNIT.ico,u,8.009,z+s*6.42,6+rnd()*7,.69+rnd()*.7,2.94,ice);
      if(rnd()<.45)scuffs(a,u,z+s*4.82,8,rnd);
    }
  }
  for(const x of [-100,-50,50,100])for(const z of [-75,-25,25,75]){
    const a=acc(x,z);
    for(const s of signs){
      a.prim(UNIT.ico,x+s*6.54,8.06,z-s*6,2.7,.98,9.7,frost);
      a.box(x+s*2.89,8.013,z,.32,.013,36,steel);
    }
  }
  // A relief kiosk collapsed across the sidewalk at Mercy Ward. A second
  // one near the station still has a roof and some unsold newspapers.
  for(const s of signs){
    const x=s*14,z=s>0?44:56;
    const a=acc(x,z);
    nav.blockRect(x,z,2.95,.88,0,false);
    world.box(x,8,z,5.9,1.08,1.76,0,0x835541);
    a.box(x,9.12,z,6.25,.12,1.83,metal);
    for(const j of signs){
      world.box(x+2.87*j,9.08,z,.17,s>0?1.46+j:2.38,.17,0,metal);
      for(let k=0;k<3;k++)a.box(x+j*(.48+k*.26),9.39,z,.26,.44,.3,j>0?red:amber);
    }
    const h=s>0?10.54:11.46,t=s>0?.336:0;
    a.box(x,h,z,7.06,.32,3.23,red,0,0,t);
    a.box(x,h+.22,z,7.27,.19,3.22,frost,0,0,t);
    for(let i=-4;i<=4;i++)a.box(x+i*.7,h-.25+i*t*.72,z-s*1.55,.71,.56,.19,i%2?red:pearl);
    scuffs(a,x,z-s*2,8,rnd);
  }
}

export function frostScars(city:FrostWorks){
  for(const b of frostBuildings)lot(city,b);
  streets(city);
}
