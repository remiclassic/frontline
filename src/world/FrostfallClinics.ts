import { Color } from 'three/webgpu';
import { loft,quad,type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import { frostLantern } from './FrostfallArchitecture';
import type { frostBuildings } from './Frostfall';

type Lot=typeof frostBuildings[number];
const enamel=0xe1d5ba,dark=0x272830,wood=0x814733,copper=0xc78b54;
const lead=0x667483,wine=0x943733,mint=0x5c907f,glass=0x394550,teal=0x225556;
const both=[-1,1];
const bulb=new Color(2.62,1.22,.38),red=new Color(2.37,.22,.09);

// A half-ellipse at either end of the nurses' station. The desk, cornice
// and grille share this profile. Face the broad side toward the main aisle.
function outline(y:number,r:number):V3[]{
  const path:V3[]=[];
  for(const s of both)for(let i=0;i<=6;i++){
    const angle=i*Math.PI/6;
    path.push([3.12+s*r*Math.cos(angle),y,2.71+s*(1.68+r*Math.sin(angle))]);
  }
  return path;
}
function reception(a:GeoAcc,shelter:boolean) {
  const body=shelter?teal:wood;
  loft(a,[outline(.05,.63),outline(.16,.63),outline(.24,.54),outline(1.01,.54)],body);
  loft(a,[outline(.98,.58),outline(1.04,.75),outline(1.16,.75),outline(1.2,.68)],enamel,
    {capStart:true,capEnd:true});
  loft(a,[outline(2.47,.73),outline(2.58,.82),outline(3.38,.82),outline(3.47,.89)],enamel,{capStart:true});
  loft(a,[outline(3.44,.91),outline(3.57,.95)],copper,{capEnd:true});
  for(let i=-6;i<=6;i++){
    const z=2.71+i*.27;
    a.box(2.559,.59,z,.046,.73,.039,copper);
    a.box(2.292,2.99,z,.018,.78,.012,lead);
  }
  a.box(2.834,1.82,2.74,.15,1.31,3.47,glass);
  for(let i=0;i<4;i++){
    const z=1.44+i*.84;
    a.box(2.721,1.82,z,.078,1.21,.79,i===1?0xab8864:0x607373);
    a.box(2.631,1.81,z,.09,.065,.82,dark);
  }
  for(const s of both){
    a.box(2.707,1.83,2.7+s*1.78,.33,1.3,.18,body);
    a.box(2.515,2.44,2.71+s*1.18,.21,.058,1.64,bulb);
    a.box(2.232,2.98,2.71,.059,s===1?.21:.73,s===1?.73:.21,shelter?teal:wine);
  }
  // Open register with an upturned stamp, brass counter bell and loose
  // admission forms tucked against the broken glass.
  for(const s of both){
    a.box(2.568,1.235,3.34+s*.137,.29,.041,.272,enamel,0,0,.09);
    for(let i=0;i<4;i++)a.box(2.48+i*.05,1.267,3.34+s*.137,.017,.014,.19,wood);
  }
  a.prim(UNIT.cyl6,2.59,1.237,2.51,.26,.07,.26,dark);
  a.prim(UNIT.dome,2.59,1.278,2.51,.23,.26,.23,copper);
  a.prim(UNIT.cyl6,2.59,1.424,2.51,.06,.058,.06,wood);
  a.box(2.62,1.284,1.59,.13,.145,.27,wine,0,.16,.19);
  // An open triage file, coloured tabs and a wind-up telephone with
  // a brass dial. Both rest on the curved end of the receiving desk.
  const x=2.97,z=4.488;
  a.box(2.54,1.231,3.959,.317,.047,.446,teal,0,-.18);
  for(let i=0;i<3;i++){
    a.box(2.54,1.266+i*.016,3.956,.292,.015,.386,enamel,0,i*.04-.19);
    a.box(2.386,1.274+i*.016,3.867+i*.077,.086,.017,.064,i%2?teal:wine);
  }
  for(let i=0;i<5;i++)a.box(2.458+i*.042,1.31,3.942,.013,.009,.214+(i%2)*.052,lead,0,-.11);
  a.box(x,1.262,z,.431,.121,.62,dark);
  a.box(x+.03,1.398,z,.363,.239,.515,teal,0,0,.268);
  a.prim(UNIT.cyl16,x-.114,1.466,z,.245,.043,.245,copper,0,0,.781);
  a.prim(UNIT.cyl,x-.141,1.489,z,.104,.051,.104,dark,0,0,.781);
  a.prim(UNIT.cyl,x+.065,1.638,z,.084,.519,.089,dark,Math.PI/2);
  for(const j of both){
    a.prim(UNIT.cyl,x+.066,1.593,z+j*.237,.183,.141,.189,dark);
    a.prim(UNIT.cyl,x+.066,1.537,z+j*.237,.191,.032,.194,copper);
    a.box(x+.063,1.527,z+j*.154,.063,.215,.055,wood);
  }
  for(let i=0;i<8;i++){
    const t=i*.785;
    a.prim(UNIT.ico,x-.136+Math.sin(t)*.062,1.488+Math.sin(t)*.062,z+Math.cos(t)*.089,.031,.03,.03,dark);
  }
  // Faded paint and missing edging along the tiled soffit.
  for(const h of [2.633,3.313])a.box(2.265,h,2.71,.041,.051,3.44,copper);
  for(let i=0;i<9;i++){
    const v=1.172+i*.382,w=i===5?.079:.191;
    a.box(2.271,2.708+(i%3)*.264,v,.029,.037,w,lead);
  }
  if(shelter){
    for(const h of [1.3,1.52,1.74])a.box(2.94,h,4.52,.41,.19,.43,h===1.52?mint:wine);
    frostLantern(a,2.52,2.61,.58,.8);
  }
}

// Pressed metal backs and cantilevered legs, one missing seat and a
// wheelchair pulled out into the space beside the benches.
function waitingRoom(a:GeoAcc,x:number,shelter:boolean){
  for(const side of both){
    const z=side*3.3;
    for(let i=-1;i<=1;i++){
      const v=z+.97*i;
      if(i===1&&side===-1&&!shelter)continue;
      a.box(x-.34,1.01,v,.13,.95,.82,lead,0,0,.15);
      a.box(x-.25,1.01,v,.13,.8,.76,shelter?wine:teal,0,0,.15);
      a.box(x,.56,v,.84,.14,.84,shelter?wood:mint);
      a.box(x+.04,.78,v+.45,.41,.091,.058,lead);
    }
    for(const j of both){
      a.box(x,.27,z+j*.92,.094,.56,.14,dark);
      a.box(x,.052,z+j*.92,.86,.09,.17,lead);
    }
    a.box(x,.44,z,.28,.12,2.84,dark);
  }
  for(const j of both){
    a.prim(UNIT.cyl16,x,.47,j*.46,.99,.092,.99,dark,Math.PI/2);
    a.prim(UNIT.cyl16,x,.47,j*.516,.79,.055,.79,lead,Math.PI/2);
    for(let k=0;k<4;k++)a.box(x,.47,j*.555,.76,.041,.043,dark,0,0,.785*k);
    a.prim(UNIT.cyl,x+.51,.19,j*.39,.34,.082,.34,dark,Math.PI/2);
    a.box(x-.39,.947,j*.36,.08,.87,.085,lead,0,0,.1);
    a.box(x-.49,1.39,j*.36,.27,.085,.085,lead);
    a.box(x,.88,j*.36,.69,.069,.092,enamel);
  }
  a.box(x,.645,0,.79,.13,.72,wine);
  a.box(x-.32,.971,0,.121,.7,.66,wine,0,0,.1);
  a.box(x+.56,.26,0,.34,.058,.59,lead);
  a.box(x+.32,.47,0,.06,.45,.41,lead,0,0,.47);
}

function treatment(a:GeoAcc,x:number,y:number,v:number,operating:boolean){
  // Curved rails, a wheeled trolley, an oxygen cylinder, and a camera arm
  // terminating in a multi-lens surgical lamp.
  for(const j of both){
    a.box(x,y+1.18,v+.82*j,2.58,.057,.062,lead);
    for(let k=-1;k<=1;k++)a.box(x+k*1.1,y+.94,v+.82*j,.045,.48,.053,lead);
  }
  a.prim(UNIT.cyl,x-1.3,y+.65,v+1.08,.39,1.27,.39,mint);
  a.prim(UNIT.dome,x-1.3,y+1.27,v+1.08,.39,.39,.39,enamel);
  a.box(x-1.3,y+1.51,v+1.08,.18,.136,.23,copper);
  a.box(x+1.54,y+1.33,v,.23,1.69,1.82,enamel);
  a.box(x+1.37,y+1.69,v,.13,.66,1.31,dark);
  for(let j=0;j<7;j++)a.box(x+1.29,y+1.69,v-.47+j*.15,.04,.04,.227,0x89c997,0,0,0);
  if(operating){
    a.prim(UNIT.cyl,x+.53,y+3.37,v,.12,.83,.12,lead);
    a.box(x,y+2.94,v,1.21,.136,.14,lead,0,0,.26);
    a.prim(UNIT.dome,x-.56,y+2.66,v,1.36,.87,1.36,lead);
    a.prim(UNIT.cyl16,x-.56,y+2.59,v,1.36,.17,1.36,enamel);
    for(let j=0;j<7;j++){
      const t=j*Math.PI/3;
      a.prim(UNIT.cyl6,x-.56+(j?.44*Math.sin(t):0),y+2.49,v+(j?.44*Math.cos(t):0),.31,.07,.31,j%3?bulb:dark);
    }
  }
}

export function clinicDetails(a:GeoAcc,b:Lot,floor:number) {
  const y=floor*4,W=b.w/2,D=b.d/2,shelter=b.id==='hs-refuge';
  const full=b.id==='aid'||shelter;
  if(full&&!floor){
    reception(a,shelter);
    waitingRoom(a,-W+1.18,shelter);
    // Bent sign brackets, twin copper steam pipes and a fluted screen
    // in the unused corner beside the entrance. The fabric is draped
    // over its rail and split into two uneven tails.
    for(const j of both){
      a.prim(UNIT.cyl6,-2.164+j*.117,3.437,0,.111,D*1.9,.111,j>0?copper:lead,Math.PI/2);
      a.prim(UNIT.cyl6,-2.164+j*.117,3.437,-4.04,.161,.111,.158,dark,Math.PI/2);
      a.box(-2.164+j*.117,3.535,1.95,.133,.456,.027,lead);
    }
    const u=-2.81,v=1.77;
    a.box(u,2.893,v,.081,.077,2.25,lead);
    for(let i=0;i<11;i++){
      const q=v+.181*(i-5.5);
      const p=(k:number,top:boolean):V3=>[u+(i+k)%2*.17+(top?0:.074),
        top?2.903:.58+.22*Math.cos((i+k)*.46)+((i+k)===4?.37:0),q+k*.181];
      quad(a,p(1,false),p(0,false),p(0,true),p(1,true),i%2?mint:teal);
      quad(a,p(0,false),p(1,false),p(1,true),p(0,true),i%2?mint:teal);
      a.prim(UNIT.cyl6,u,2.94,q,.057,.16,.069,copper);
    }
    a.box(-2.224,.098,1.141,.411,.106,.33,enamel,0,.198);
    for(let i=0;i<4;i++)a.prim(UNIT.cyl6,-2.141+i*.083,.22,1.18,.079,.17,.082,i===1?copper:teal);
  }
  // Frame the ward with a curtain rail and a recovered row of bed lamps.
  for(const s of both){
    const v=s===1?2.8:-3;
    if(full)treatment(a,W-2,y,v,floor>0&&!shelter);
    a.box(-3.07,y+3.14,1.61*s,.19,.38,3.22,lead);
    a.box(-3.07,y+2.94,1.61*s,.21,.061,2.74,s===1?bulb:0x8ca4b4);
    a.box(1.85,y+3.49,s*D*.48,.34,.37,D-.55,dark);
    a.box(1.83,y+3.3,s*D*.48,.38,.081,D-.55,lead);
    for(let i=0;i<5;i++)a.box(1.82,y+3.21,s*(i*1.54+.78),.51,.113,.12,wood);
    a.box(0,y+3.61,4.06*s,6.49,.16,.19,lead);
    a.box(-5,y+3.52,7.08*s,3.42,.26,.52,lead);
    a.box(-5,y+3.37,7.08*s,3.11,.067,.27,bulb);
    // Faded tiled dado, frost and little bed curtains.
    a.box(W-4.1,y+3.55,v,.12,.12,3.85,lead);
    for(let j=0;j<5;j++)a.box(W-4.09+(j%2)*.051,y+2.32,v+.71+j*.24,
      .09,2.46,.37,j%2?mint:0x789d8b,0,j%2?.38:-.38);
  }
  if(!full)return;
  // Bottles and paperwork in a glazed pharmacy cupboard.
  a.box(4.94,y+1.58,-5.5,3.12,2.76,.48,teal);
  for(let i=0;i<3;i++){
    const h=y+.87+i*.65;
    a.box(4.94,h,-5.14,3.12,.09,.38,enamel);
    for(let j=0;j<7;j++){
      const x=3.71+j*.41;
      a.prim(UNIT.cyl6,x,h+.25,-5.12,.235,.38,.235,(i+j)%2?wood:mint);
      a.prim(UNIT.cyl6,x,h+.488,-5.12,.16,.09,.16,enamel);
      a.box(x,h+.25,-5.01,.15,.14,.025,enamel);
    }
  }
  for(const s of both){
    const v=s*6.91;
    a.prim(UNIT.cyl,0,y+3.27,v,.07,.91,.07,dark);
    a.prim(UNIT.dome,0,y+2.88,v,.85,.58,.85,copper);
    a.prim(UNIT.cyl,0,y+2.87,v,.58,.082,.58,bulb);
  }
}
