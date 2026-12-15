import { Color } from 'three/webgpu';
import { loft, ring, type V3 } from '../render/creatures/Sculpt';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { frostResearch, frostUndercroft, frostVaultLift } from './Frostfall';
import type { FrostWorks } from './FrostfallWorks';

const iron=0x314255,ink=0x14202d,steel=0x61717d,red=0xa8372a,umber=0x775945;
const teal=0x2f766d,patina=0x538779,brass=0xe9a33d,clay=0xa95b3a,ivory=0xe5d0a9;
const amber=new Color(2.85,1.29,.28),heat=new Color(3.17,.33,.07),cool=new Color(.28,1.49,2.53);
const warning=new Color(2.78,.22,.07);
const sides=[-1,1];

function handwheel(a:GeoAcc,x:number,y:number,z:number,r:number){
  a.prim(UNIT.cyl,x,y,z,r*.42,.33,r*.42,red,0,0,Math.PI/2);
  for(let j=0;j<10;j++){
    const t=j*Math.PI/5;
    a.box(x,y+Math.cos(t)*r,z+Math.sin(t)*r,.13,.14,r*.72,red,t);
    if(j%2)a.box(x,y+.5*r*Math.cos(t),z+.5*r*Math.sin(t),.08,r,.08,red,t);
  }
}

function drainage({world,col,acc}:FrostWorks){
  const x=-14.53,z=-36.25,a=acc(x,z);
  // A real, recessed water channel below a grated inspection deck. Leave
  // a continuous accessible path across the sewer with solid footing.
  world.box(-11.36,2.76,z,2.92,.24,17.5,0,steel);
  world.box(-17.44,.13,z,.47,3.02,13,0,ink);
  for(const s of sides){
    world.box(x,.19,z+s*6.11,5.47,2.92,.41,0,iron);
    a.prim(UNIT.cyl,x,1.61,z+s*5.82,2.42,.56,2.42,patina,Math.PI/2);
    a.prim(UNIT.cyl,x,1.61,z+s*5.42,2.01,.33,2.01,ink,Math.PI/2);
    for(let i=-2;i<=2;i++)a.box(x+i*.34,1.58,z+s*5.17,.066,1.9,.11,steel);
    // Short unbroken rail sections on either side of the grating.
    world.box(-11.87,3.97,z+s*3.81,.126,.13,5.55,0,brass,true,MAT_METAL);
    world.box(x,3.97,z+s*1.08,5.36,.13,.13,0,brass,true,MAT_METAL);
    for(let j=0;j<5;j++){
      a.box(-11.87,3.54,z+s*(j*1.31+1.07),.13,1.14,.14,iron);
      a.box(-12.32-j,3.54,z+s*1.08,.13,1.14,.14,iron);
    }
    for(const k of [-1,1]){
      a.prim(UNIT.cyl,-16.73,3.41,z+s*(3.39+k*.52),.62,5.31,.62,k===1?clay:steel);
      a.prim(UNIT.cyl,-16.73,5.13,z+s*(3.39+k*.52),.85,.23,.85,brass);
    }
    a.box(-17.04,1.35,z+s*2.94,.14,.11,3.89,cool);
    a.box(-12.89,2.23,z+s*3.09,.14,.14,4.23,amber);
    for(const u of [-16.49,-13.2])a.box(u,2.83,z,.16,.22,2.28,iron);
  }
  col.addBox(x,z,2.6,1.04,0,2.88,3,MAT_METAL);
  for(let i=-9;i<=9;i++)a.box(x+i*.27,2.96,z,.16,.09,2.24,steel);
  for(let i=-3;i<=3;i++)a.box(x,2.93,z+i*.32,5.11,.068,.091,iron);
  a.box(x,.52,z,5.45,.08,12.13,0x215661);
  for(let i=-6;i<=6;i++){
    const v=z+i*.81;
    a.box(x+.81*Math.sin(i*3),.575,v,.53+.25*Math.cos(i),.026,.034,0x619794,0,.19*i);
    a.prim(UNIT.ico,x-.62*Math.sin(i*5),.557,v,.9,.042,.31,i%3?0x2b7176:0x569c9e);
  }
  // Flood control and the return fan on the retaining wall.
  a.prim(UNIT.cyl16,-17.14,4.79,z,3.23,.56,3.23,patina,0,0,Math.PI/2);
  a.prim(UNIT.cyl16,-16.82,4.79,z,2.97,.19,2.97,ink,0,0,Math.PI/2);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    a.box(-16.69,4.79+.74*Math.cos(t),z+.74*Math.sin(t),.13,1.18,.38,steel,t+.41);
  }
  handwheel(a,-16.31,4.27,z,.62);
}

function undercroft({world,acc}:FrostWorks){
  const {x,z}=frostUndercroft,a=acc(x,z);
  // Braided power leads hung with found bottles mark the warm refuge.
  a.box(x,3.055,z,7.12,.09,13.86,red);
  for(const s of sides){
    a.box(x+s*3.19,3.108,z,.14,.03,13.36,ivory);
    a.box(x,3.11,z+s*6.41,6.48,.03,.13,ivory);
    for(let j=-4;j<=4;j++)a.box(x+j*.61,3.128,z+s*5.85,.36,.018,.36,brass,0,.79);
    for(const t of sides){
      const v=z+4.09*s+t*1.89;
      a.prim(UNIT.cyl,-15.1,4.49,v,.13,3.01,.13,umber);
      a.prim(UNIT.cyl,-17.04,4.49,v,.13,3.01,.13,umber);
    }
    for(const h of [3.38,4.67]){
      const v=z+s*4.09;
      world.box(-16.08,h,v,1.88,.17,3.61,0,umber,true,MAT_WOOD);
      a.box(-16.05,h+.26,v,1.79,.23,3.47,ivory);
      a.box(-16.01,h+.4,v+s*.57,1.78,.13,2.12,s>0?patina:clay);
      a.box(-16.08,h+.48,v-1.26*s,1.09,.21,.69,ivory);
    }
    // Patterned canvas privacy flaps pulled aside over the beds.
    for(let i=0;i<5;i++){
      a.box(-15.93,5.85,z+s*(2.43+i*.86),2.73,.16,.87,i%2?clay:ivory,0,0,-.13);
      a.prim(UNIT.cone4,-14.65,5.53,z+s*(2.43+i*.86),.29,.48,.93,i%2?clay:ivory,Math.PI);
    }
    const v=z+s*7.69;
    world.box(-14.13,3,v,4.59,.94,1.01,0,umber,true,MAT_WOOD);
    a.box(-14.13,3.99,v,4.72,.14,1.12,ivory);
    for(let i=0;i<6;i++)a.prim(UNIT.cyl,-15.93+i*.71,4.34,v,.39,.53,.39,i%2?steel:teal);
    a.prim(UNIT.cyl,-14,5.51,v,.46,.77,.46,amber);
    a.box(-14,6.65,v,.077,1.71,.08,iron);
    for(let j=0;j<10;j++){
      const t=j/10,h=6.81-.78*Math.sin(Math.PI*t);
      a.box(-17.29+1.14*j,h,v,1.19,.047,.047,ink,0,0,-.21*Math.cos(t*Math.PI));
      a.prim(UNIT.ico,-17.29+1.14*j,h-.21,v,.27,.42,.26,j%3?amber:heat);
    }
  }
  const u=-15.95;
  world.cyl(u,3,z,.68,.95,iron,true,MAT_METAL);
  for(const h of [3.21,3.81])a.prim(UNIT.cyl,u,h,z,1.41,.12,1.41,ink);
  for(let i=-1;i<=1;i++){
    a.prim(UNIT.ico,u+i*.28,4.25,z,.58,1.68-Math.abs(i)*.64,.69,heat,0,0,.24*i);
    a.prim(UNIT.ico,u+i*.26,4.13,z+.12,.49,.91,.59,amber,0,0,-.19*i);
  }
  world.pendants.push({x:u,y:4.19,z,fire:true});
}

function vault({world,acc}:FrostWorks){
  const {x,z}=frostResearch,lift=frostVaultLift[1],a=acc(x,z);
  // A maintenance dogleg hides the door from the public landing. Pressure
  // doors retract into both sides of the wall, leaving the opening clear.
  for(const s of sides){
    const v=-67.5+s*2.18;
    a.box(-17.65,5.18,v,1.38,4.36,.44,steel);
    a.box(-17.65,4.86,v,1.45,.57,.58,brass);
    a.box(-17.65,6.63,v,1.53,.17,.63,warning);
    a.box(lift.x+s*.62,4.56,lift.z+1.13,1.19,3.1,.24,iron);
    a.box(lift.x+s*1.31,4.56,lift.z+1.12,.22,3.24,.38,steel);
    a.box(lift.x+s*.62,5.29,lift.z+1,.53,.39,.071,ink);
    a.box(lift.x+s*.13,4.59,lift.z+.98,.064,3.01,.09,brass);
  }
  world.box(lift.x,3,lift.z+1.22,2.64,3.09,.28,0,iron,true,MAT_METAL);
  a.box(lift.x,6.19,lift.z+1.13,2.98,.31,.48,steel);
  a.box(lift.x,6.19,lift.z+.83,1.39,.15,.13,cool);
  a.box(-17.65,7.04,-67.5,1.68,.83,5.05,iron);
  a.box(-17.65,6.61,-67.5,1.19,.12,3.28,warning);
  for(let i=0;i<10;i++){
    const v=-83.58+i*2.07;
    a.box(-25,3.033,v,14.5,.061,2.026,i%2?0x738996:0x80959c);
    a.box(-24,3.078,v,.096,.042,1.12,brass);
    for(const s of sides)a.box(-24+s*2.63,7.21,v,.34,.17,1.47,i%4?cool:steel);
  }
  for(let i=0;i<4;i++){
    const u=-30.65,v=-82.1+i*5.47;
    world.cyl(u,3,v,1.27,4.48,0x295060,true,MAT_METAL);
    for(const h of [3.33,6.95]){
      a.prim(UNIT.cyl16,u,h,v,2.86,.64,2.86,steel);
      a.prim(UNIT.cyl16,u,h+.28,v,2.89,.081,2.89,i===2?warning:cool);
    }
    for(const s of sides){
      a.prim(UNIT.cyl,u+.87,5.26,v+s*.91,.18,3.26,.18,iron);
      a.box(u+1.23,5.33,v+s*.41,.11,2.82,.18,i===2?red:patina);
    }
    a.prim(UNIT.ico1,u+1.17,5.42,v,.51,1.69,.64,i===2?ink:0x82969a);
  }
  world.box(x-1.69,3,z,1.15,1.12,2.58,0,ink,true,MAT_METAL);
  a.box(x-1.69,4.19,z,1.17,.16,2.71,steel);
  a.box(x-1.99,4.79,z,.26,1.22,1.94,ink,0,0,.17);
  for(let j=0;j<5;j++)a.box(x-1.82-.019*j,4.53+.12*j,z-.31,.19,.04,.91-.13*(j%3),cool);
  for(let j=0;j<6;j++)a.box(x-1.38,4.31,z-.84+j*.28,.42,.081,.187,j%3?steel:warning);
  for(let i=0;i<5;i++){
    const v=-78+i*1.49;
    a.prim(UNIT.cyl,-18.21,6.63,v,.57,1.51,.57,iron,Math.PI/2);
    a.box(-18.25,4.46,v,.84,2.84,1.43,teal);
    for(let j=0;j<5;j++)a.box(-18.69,5.43-j*.12,v,.096,.046,1.09,ink);
  }
}

/** Rockfall and an abandoned control room beside the wet galleries. */
function collapse({world,acc,random}:FrostWorks){
  for(const z of [-186,48]){
    const a=acc(-14,z);
    world.box(-15,3,z,3.8,1.42,7.48,0,iron);
    for(let i=0;i<34;i++){
      const u=-16.79+random()*4.93,v=z+(random()-.5)*9.68;
      a.prim(UNIT.ico,u,3.41+random()*1.49,v,1.34+random(),.85+random(),1.82+random(),
        i%3?steel:iron,.46*i,.72*i,.18*i);
    }
    for(let i=0;i<3;i++)a.box(-14+i,5.63,z+i*1.22,.24,4.35,.37,clay,.47+i*.18,0,.13);
    for(let i=0;i<5;i++){
      const u=-13.44+.87*Math.cos(i),v=z+Math.sin(i)*2.13;
      const points:V3[][]=[[0,.22],[.4,.53],[1.1,.46],[1.42,.21]].map(([h,r])=>
        ring('y',[u,4.07+h,v],r,r*.83,7,{jitter:.21,seed:i*51}));
      loft(a,points,i%2?0x744731:0x914437,{capEnd:true});
      a.prim(UNIT.ico,u+.2,5.13,v,.32,.58,.31,warning);
    }
  }
}
export function railRooms(city:FrostWorks){
  drainage(city);
  undercroft(city);
  vault(city);
  collapse(city);
}
