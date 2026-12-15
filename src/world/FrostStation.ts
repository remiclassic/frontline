import { Color } from 'three/webgpu';
import { plate, type V3 } from '../render/creatures/Sculpt';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { frostPower, frostRailStops } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';

const iron=0x324354,black=0x182432,steel=0x65778c,patina=0x357a76,brass=0xe2a144;
const bone=0xd9bf99,ceramic=0xa3b4bd,wood=0x774936,red=0xa33d32,rust=0x8f532e;
const amber=new Color(2.45,1.16,.36),ice=new Color(.35,1.74,2.48),warning=new Color(2.73,.21,.06);
const signs=[-1,1];

function luggage(a:GeoAcc,x:number,y:number,z:number,c:number){
  a.box(x,y+.34,z,.42,.68,.91,c);
  for(const s of signs)a.box(x,y+.34,z+s*.28,.45,.71,.067,bone);
  a.box(x,y+.74,z,.12,.14,.23,black);
}

/** Cast pendant, safety cage and sagging insulated power leads. Keep
 * the leads over the boarding path, away from the train envelope. */
function pendant(a:GeoAcc,x:number,z:number){
  a.box(x,6.71,z,.07,1.57,.07,black);
  a.prim(UNIT.cyl6,x,5.81,z,.34,.57,.34,amber);
  for(const s of signs){
    a.prim(UNIT.cyl6,x,5.81+s*.31,z,.5,.102,.5,s>0?brass:iron);
    a.box(x+s*.17,5.81,z,.047,.56,.067,black);
    a.box(x,5.81,z+s*.17,.042,.56,.05,black);
  }
  const h=(i:number)=>7.28-.86*Math.sin(Math.PI*i/5);
  for(let i=0;i<5;i++){
    const y=h(i),dy=h(i+1)-y;
    a.box(x+1.05,y+dy*.5,z+i*1.88+.94,.049,.054,Math.hypot(dy,1.89),black,-Math.atan2(dy,1.88));
  }
}

/** A mosaic arch, built from keystones following the ellipse rather
 * than a square beam. Its clear opening stays above a standing rider. */
function canopy(a:GeoAcc,x:number,z:number,w:number,y:number,c:number){
  for(let i=0;i<13;i++){
    const points:V3[]=[];
    for(const [n,r] of [[i,0],[i,.25],[i+1,.25],[i+1,0]]){
      const t=Math.PI*n/13;
      points.push([x+(w+r)*Math.cos(t),y+(1.27+r)*Math.sin(t),z]);
    }
    plate(a,points,[0,0,1],.48,i===6?brass:i%2?c:bone);
  }
  for(const s of signs){
    a.box(x+s*(w+.12),3+(y-3)/2,z,.24,y-3,.45,c);
    a.box(x+s*(w+.12),y,z,.43,.28,.62,brass);
  }
}

function galleries({world,acc,col}:FrostWorks){
  // The working line is separated from its boarding aisle by a glazed
  // screen. These colliders keep players out of all moving car envelopes.
  col.addBox(11.26,-75,.15,130,0,3,7.48,MAT_METAL);
  for(let i=0;i<26;i++){
    const z=50-10*i,a=acc(9,z),b=acc(-10,z),station=frostRailStops.some(q=>Math.abs(z-q.z)<20);
    const c=station?patina:iron;
    a.box(13,3.03,z,3.81,.08,10,black);
    for(const s of signs){
      a.box(13+s*.92,3.12,z,.17,.17,10,steel);
      a.box(9+s*1.74,3.052,z,.15,.07,10,s>0?brass:ceramic);
    }
    a.box(9,3.017,z,3,.041,10,station?0x94715b:steel);
    a.box(11.25,3.44,z,.19,.87,10,c);
    a.box(11.25,3.89,z,.29,.083,10,brass);
    a.box(11.25,6.52,z,.24,.93,10,c);
    for(const v of [z-5,z])a.box(11.26,5.1,v,.17,2.48,.19,black);
    for(let j=-2;j<=2;j++)a.box(13,3.074,z+j*2,3.38,.11,.28,rust);
    a.box(9.13,6.99,z,.31,.19,2.48,station?amber:ice);
    a.box(8.22,7.18,z,.24,.32,10,iron);
    a.prim(UNIT.cyl6,10.19,7.18,z,.41,10,.41,rust,Math.PI/2);
    if(i%2)a.prim(UNIT.cyl6,10.19,7.18,z-1.81,.55,.17,.55,iron,Math.PI/2);
    if(!station&&i%2===0)pendant(a,7.97,z);
    if(!station && i%2)canopy(a,9.22,z,1.57,5.88,iron);
    // West return loop and the rusted maintenance walkway. Break the
    // hanging pipes for the institute passage and the survivor camp.
    b.box(-9,3.019,z,2.06,.04,10,0x697583);
    b.box(-8.06,3.05,z,.17,.048,10,brass);
    b.box(-9.4,7.24,z,.35,.41,10,iron);
    b.box(-9.4,6.98,z,.26,.15,2.18,i%3?amber:warning);
    for(const u of [-11.32,-11.79])b.prim(UNIT.cyl,u,7.04,z,.36,10,.36,rust,Math.PI/2);
    if(z< -60&&z> -80||Math.abs(z+165)<16)continue;
    b.box(-17.39,6.71,z,.43,.77,10,black);
    b.box(-17.3,6.5,z,.66,.12,10,brass);
    b.box(-17.21,4.91,z-4.7,.81,4.12,.77,steel);
    b.box(-16.75,5,z-4.7,.17,.52,.31,i%2?warning:amber);
  }
  for(const s of signs){
    const a=acc(-14,-110);
    a.box(-14.5+s*.93,3.09,-110,.13,.17,67,steel);
    for(let i=0;i<16;i++){
      const v=-141+i*4;
      a.box(-14.5,3.049,v,3.36,.077,.31,rust);
      a.box(-14.5+s*1.81,6.77,v,.12,.17,3.86,i%5?iron:warning);
    }
  }
  // Cast iron buttresses between the long aisle and the flooded west wall.
  for(const v of [-23,-47,-106,-126,-188,25]){
    world.box(-11.85,3,v,.74,4.48,.84,0,iron,true,MAT_METAL);
    const a=acc(-12,v);
    for(const h of [3.19,5.78,6.69])a.box(-11.85,h,v,1.04,.19,1.06,h>5?brass:black);
  }
}

function ticketHall({world,acc}:FrostWorks,z:number){
  const a=acc(0,z),tint=z>0?patina:red;
  // Twin vaulted entries open onto a terrazzo island with a suspended
  // clock and the original paired fare gates at the platform edge.
  for(const s of signs){
    canopy(a,0,z+7.79*s,4.01,5.86,tint);
    canopy(a,9.22,z+6.69*s,1.57,5.77,iron);
    pendant(a,7.97,z+6.08*s);
    pendant(a,7.97,z+15.49*s);
    // Twin coats of oxidised copper and a spalled rail conduit.
    const pipe=7.96,v=z+s*9.06;
    a.prim(UNIT.cyl6,pipe,6.9,v,.37,18.13,.37,rust,Math.PI/2);
    a.prim(UNIT.cyl6,pipe-.17,6.57,v,.19,18.13,.19,tint,Math.PI/2);
    for(let i=-2;i<3;i++)
      a.prim(UNIT.cyl6,pipe,6.9,v+i*3.88,.49,.19,.49,i%2?brass:black,Math.PI/2);
    luggage(a,7.89,3,z+s*10.78,s>0?wood:red);
    luggage(a,7.98,3,z+s*11.77,patina);
    for(const j of signs){
      const x=3.81*j,v=z+s*5.46;
      world.box(x,3,v,.66,1.01,2.15,0,tint,true,MAT_METAL);
      a.box(x,4.06,v,.79,.12,2.21,brass);
      a.box(x,4.18,v+s*.57,.39,.16,.47,iron);
      a.box(x,4.27,v+s*.56,.23,.05,.31,ice);
      a.box(x,6.63,v,.06,1.67,.06,black);
      a.prim(UNIT.cyl,x,5.79,v,.59,.97,.59,amber);
      a.prim(UNIT.cyl,x,5.23,v,.77,.19,.77,tint);
      a.prim(UNIT.cyl,x,6.26,v,.77,.21,.77,brass);
    }
    const u=10.41;
    a.box(u,4.82,z+s*1.75,.37,3.58,.33,tint);
    a.box(u,5.87,z+s*1.75,.49,.19,.52,brass);
  }
  a.box(10.41,6.04,z,.43,.32,3.71,tint);
  a.box(10.41,5.83,z,.18,.12,2.76,amber);
  world.box(10.46,3,z,.56,1.31,.72,0,tint,true,MAT_METAL);
  a.box(10.46,4.38,z,.61,.11,.74,brass);
  a.prim(UNIT.cyl,10.46,4.51,z,.32,.25,.32,black);
  for(const s of signs){
    a.box(s*3.28,3.07,z,2.04,.091,15.49,0x98765c);
    a.box(s*3.28,3.125,z,.18,.05,15.49,bone);
    for(let j=-4;j<=4;j++)a.box(s*3.28,3.126,z+j*1.64,.54,.046,.54,brass,0,.79);
  }
  a.box(0,7,z,.16,.99,.19,black);
  a.prim(UNIT.cyl16,0,6.25,z,1.47,.52,1.47,brass,Math.PI/2);
  for(const s of signs){
    a.prim(UNIT.cyl16,0,6.25,z+s*.29,1.26,.08,1.26,black,Math.PI/2);
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      a.box(.53*Math.sin(t),6.25+.53*Math.cos(t),z+s*.37,.074,.13,.045,amber,0,0,-t);
    }
    a.box(.19*s,6.33,z+s*.39,.47,.081,.064,ice,0,0,s*.41);
    a.box(-.11*s,6.08,z+s*.39,.066,.48,.067,ice,0,0,-.59*s);
  }
}

function substation({world,acc}:FrostWorks){
  const {x,z}=frostPower,a=acc(x,z);
  for(let i=-2;i<=2;i++){
    const u=x-2.43,v=z+i*2.26;
    world.box(u,3,v,1.37,2.78,2.08,0,i?iron:patina,true,MAT_METAL);
    a.box(u+.73,5.65,v,.12,.19,2,brass);
    for(const j of signs){
      a.prim(UNIT.cyl,u+.79,5.11,v+j*.39,.57,.12,.57,bone,0,0,Math.PI/2);
      a.box(u+.88,5.11,v+j*.39,.08,.073,.43,black,.67*j);
      a.prim(UNIT.cyl,u,6.55,v+j*.49,.24,1.86,.24,j>0?rust:steel);
    }
    for(let k=0;k<5;k++)a.box(u+.72,3.44+.13*k,v,.14,.066,1.68,black);
  }
  a.box(x-1.61,4.32,z,.22,.63,.91,black);
  a.box(x-1.42,4.24,z,.43,.21,.63,red,0,0,-.52);
  a.box(x-1.27,4.12,z,.12,.21,.92,brass);
  for(const v of [-9,34]){
    const g=acc(-14,v);
    world.box(-14,3,v,1.51,1.07,5.34,0,patina,true,MAT_WOOD);
    g.box(-14,4.13,v,1.74,.14,5.66,wood);
    for(const s of signs){
      g.box(-14,4.72,v+s*1.29,1.04,1.19,.94,iron);
      g.box(-13.45,4.86,v+s*1.29,.16,.63,.72,black);
      for(let j=0;j<3;j++)g.box(-13.35,4.91-j*.1,v+s*1.29,.056,.054,.35,ice);
      luggage(g,-12,3,v+3*s,s>0?red:wood);
    }
  }
}

export function stations(city:FrostWorks){
  galleries(city);
  for(const p of frostRailStops)ticketHall(city,p.z);
  substation(city);
}
