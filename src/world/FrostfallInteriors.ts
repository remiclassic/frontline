import { Color } from 'three/webgpu';
import { MAT_WOOD } from './Colliders';
import { UNIT,type GeoAcc } from './Geo';
import type { FrostWorks } from './FrostfallWorks';
import { freightLift,frostFixtures,type FrostLot } from './FrostfallAddresses';
import { mileDetails } from './FrostfallMileInteriors';

const steel=0x576575,metal=0x293039,wood=0x794530,lightWood=0xaf7451;
const brass=0xcb9351,linen=0xf3ddba,green=0x215750,wine=0x8d2831,blue=0x356482;
const amber=new Color(2.68,1.26,.34),mint=new Color(.36,1.61,1.82);
const both=[-1,1];

export function buildVenue({world,acc}:FrostWorks,b:FrostLot){
  const a=acc(b.x,b.z),{x,z}=b,W=b.w/2;
  if(b.levels>1){
    const h=b.levels*4,u=x-W;
    world.dyn.ladders.push({x:u-.68,z,y0:8,y1:8+h+.04,yaw:-Math.PI/2});
    for(const s of both){
      a.box(u-.4,8.62+h/2,z+s*.52,.13,h+1.24,.14,brass);
      for(let i=0;i<=b.levels;i++)a.box(u-.28,8+i*4,z+s*.52,.58,.24,.22,metal);
      a.box(u-.18,8+h+1.23,z+s*.52,.61,.13,.14,brass);
    }
    for(let i=1;i<=b.levels*9;i++)a.box(u-.43,8+i*4/9,z,.11,.088,1.08,i%9?steel:brass);
  }
  world.box(x+2.56,8,z-4.65,.58,.98,1.57,0,wood,true,MAT_WOOD);
  const solid=(u:number,v:number,w:number,h:number,d:number,c=wood)=>
    world.box(x+u,8,z+v,w,h,d,0,c,true,MAT_WOOD);
  if(b.id==='cinema'){
    solid(-9.7,4.63,.96,1.13,1.27,metal);
    solid(-9.84,-6.39,5.14,3.29,.26,metal);
  }else if(b.id==='ward'||b.id==='fm-suites'){
    solid(-W+.87,-3.94,.99,1.25,2.55,wood);
    if(b.id==='ward')solid(-9.97,-6.33,4.73,2.71,.18,green);
  }else if(b.id==='hs-hotel'){
    solid(3,2.7,1.14,1.07,4.91,wood);
  }else if(b.id!=='aid'&&b.id!=='hs-refuge'){
    solid(-W+.76,3.7,.72,1.03,1.89,b.kind==='lab'?steel:wood);
  }
  // The west alcoves are outside the shared stairs, exits and centre
  // routes. Essential obstacles remain even if a room unloads behind you.
  if(b.id==='vault')solid(-10.64,-4.92,5.66,3.63,1.14,steel);
  if(b.id==='dispatch')solid(-10.95,-4.01,6.98,1.05,.64,metal);
  if(b.id==='arcade')solid(-9.51,-3.83,3.71,.36,1.52,wine);
  if(b.id==='fm-outfit')solid(-9.87,-4.37,4.91,1.11,1.37,wood);
  if(b.id==='fm-exchange')solid(-9.88,-4.63,4.81,2.91,.68,metal);
  if(b.id==='fm-mall')solid(-10.92,-4.53,6.94,.46,2.18,green);
  if(b.id==='fm-parcel')solid(-9.84,-4.33,4.53,.91,1.63,steel);
  if(b.id==='fm-trust')solid(-9.86,-4.94,4.92,3.48,1.83,metal);
}

function houseControls(a:GeoAcc,b:FrostLot){
  const D=b.d/2;
  // A switch plate and an enamel handle on the inside entrance pier.
  a.box(2.365,1.35,D-.37,.37,.51,.13,metal);
  a.box(2.365,1.26,D-.47,.15,.24,.11,linen,.24);
  // Brass edging round the door. Different silhouettes help distinguish
  // filing cabinets, tills and low chests from a distance.
  const filing=b.kind!=='shop'&&b.kind!=='home',c=filing?steel:lightWood;
  for(const s of both)a.box(2.84,1.33,-1.64+s*1.11,.09,2.68,.13,brass);
  a.box(2.84,2.68,-1.64,.09,.16,2.35,brass);
  a.box(2.51,1.03,-4.65,.74,.107,1.72,filing?metal:wood);
  for(let i=0;i<3;i++){
    const y=.22+i*.305;
    a.box(2.238,y,-4.65,.108,.28,1.51,c);
    for(const s of both){
      a.box(2.167,y,-4.65+s*.39,.055,.067,.26,brass);
      if(filing)a.box(2.16,y+.072,-4.65+s*.39,.037,.054,.28,linen);
    }
  }
  if(b.kind==='shop'){
    a.box(2.43,1.19,-4.6,.41,.27,.86,green);
    a.box(2.58,1.43,-4.6,.24,.39,.76,green,0,0,.26);
    a.box(2.46,1.44,-4.6,.04,.18,.59,metal,0,0,.26);
    for(let i=-2;i<=2;i++)a.box(2.26,1.35,-4.6+i*.13,.112,.052,.093,linen);
  }else{
    for(let j=0;j<4;j++)a.box(2.46,1.1+j*.031,-4.25,.54,.032,.56,j===0?wine:linen,0,j*.132);
    a.box(2.31,1.243,-4.21,.28,.037,.045,brass,0,-.28);
  }
  // Smoked bronze lift doors with a floor indicator. The Aurora Vault
  // landing has a striped freight door connected to the lower lab.
  if(b.levels<2)return;
  const vault=freightLift(b.id),x=vault?5.46:4.87;
  for(let f=0;f<(vault?1:b.levels);f++){
    const y=f*4;
    a.box(x,y+1.58,-6,3.04,3.16,.172,metal);
    for(const s of both){
      a.box(x+s*.612,y+1.38,-6.1,1.19,2.75,.087,vault?wine:steel);
      a.box(x+s*1.31,y+1.48,-6.145,.155,2.96,.073,brass);
      a.box(x+s*.163,y+1.45,-6.154,.07,.83,.068,metal);
      a.box(x+s*.966,y+1.41,-6.163,.22,.32,.092,metal);
      a.box(x+s*.966,y+1.41,-6.23,.118,.11,.069,brass);
      if(vault){
        for(let j=0;j<4;j++)a.box(x+s*(.257+j*.252),y+.49,-6.166,.13,.56,.039,brass,0,0,s*.36);
      }
    }
    if(vault)a.box(x,y+2.97,-6.143,.94,.11,.12,mint);
    for(let i=0;i<=f;i++)a.box(x-.91+.128*i,y+2.95,-6.18,.063,.171,.085,linen);
    a.box(x,y+.034,-6.33,2.91,.039,.83,steel);
    for(const j of both)a.box(x+.13*j,y+.072,-6.72,.37,.02,.068,brass,0,-.61*j);
  }
}

function apparatus(a:GeoAcc,b:FrostLot){
  const x=-b.w/2+.77,z=3.7;
  const q=frostFixtures.find(t=>t.lot===b.id&&['terminal','tap','radio'].includes(t.kind));
  if(!q)return;
  a.box(x,1.07,z,.87,.12,2.02,q.kind==='tap'?linen:lightWood);
  for(const j of both){
    a.box(x+.38,.53,z+j*.47,.078,.85,.85,wood);
    a.box(x+.44,.79,z+j*.47,.11,.06,.27,brass);
  }
  if(q.kind==='tap'){
    a.box(x,1.14,z,.64,.041,1.51,steel);
    a.box(x,1.17,z,.49,.039,1.33,metal);
    for(const j of both){
      a.prim(UNIT.cyl6,x-.29,1.44,z+j*.34,.087,.61,.087,brass);
      a.box(x-.136,1.71,z+j*.34,.39,.089,.09,brass);
      a.prim(UNIT.cyl6,x+.019,1.64,z+j*.34,.087,.14,.087,brass);
      a.prim(UNIT.cyl6,x-.23,1.46,z+j*.34,.174,.084,.174,j>0?wine:blue,0,0,Math.PI/2);
    }
    a.box(x-.32,2.46,z,.17,1.2,1.66,wood);
    a.box(x-.219,2.46,z,.056,1.03,1.48,0x88a8b1);
    return;
  }
  if(q.kind==='terminal'){
    a.box(x,1.51,z,.49,.79,1.21,metal);
    a.box(x+.26,1.52,z,.053,.65,1.08,green);
    for(let i=0;i<5;i++)a.box(x+.29,1.28+i*.107,z,.022,.029,.41+Math.sin(i)*.27,mint);
    a.box(x+.42,1.17,z,.23,.067,.96,metal);
    for(let j=-3;j<=3;j++)a.box(x+.42,1.219,z+.123*j,.14,.077,.097,linen);
    return;
  }
  const tint=b.kind==='home'?wine:b.kind==='depot'?metal:green;
  a.box(x,1.484,z,.56,.69,1.27,tint);
  a.box(x+.29,1.49,z,.045,.54,1.11,lightWood);
  for(let i=0;i<6;i++)a.box(x+.332,1.49,z-.45+i*.094,.055,.47,.048,metal);
  a.box(x+.335,1.64,z+.31,.057,.13,.39,linen);
  for(const j of both){
    a.prim(UNIT.cyl,x+.37,1.377,z+.314+j*.095,.153,.115,.153,metal,0,0,Math.PI/2);
    a.box(x,1.91,z+j*.3,.081,.19,.068,metal);
  }
  a.box(x,2.006,z,.08,.069,.65,metal);
  a.box(x,2.19,z-.57,.033,.85,.03,steel,-.22);
}

function matinee(a:GeoAcc){
  const x=-9.84,z=-6.11;
  a.box(x,1.95,z-.13,5.39,2.68,.157,metal);
  a.box(x,1.95,z-.04,4.88,2.29,.048,0x756962);
  for(let i=-9;i<=9;i++)a.box(x+.29*i,3.37,z+.16,.34,.47+.15*Math.cos(i*.67),.29,i%2?wine:0x662533);
  for(const j of both){
    for(let i=0;i<3;i++){
      a.box(x+j*(2.57+i*.193),1.67,z+.21,.241,3.34,.42,i%2?wine:0x702432,0,0,j*.058);
      a.box(x+j*(2.57+i*.193),1.12,z+.21,.245,.15,.44,brass);
    }
    for(let row=0;row<3;row++)for(let seat=0;seat<2;seat++){
      const u=x+j*(1.18+seat*.93),v=-3.55+row*1.83;
      a.box(u,.32,v,.25,.65,.32,metal);
      a.box(u,.57,v,.83,.19,.81,wine);
      a.box(u,1.01,v+.357,.83,.91,.21,wine,.105);
      a.prim(UNIT.cyl,u,1.43,v+.41,.816,.22,.286,wine,Math.PI/2);
      a.box(u,.86,v+.51,.25,.074,.052,brass);
      a.box(u+j*.456,.811,v,.105,.11,.706,lightWood);
    }
  }
  // A pair of film reels and a turned brass lens, aimed at the stage.
  a.box(-9.7,1.36,4.63,.66,.64,1.11,steel);
  for(const j of both){
    const v=4.63+j*.449;
    a.prim(UNIT.cyl16,-9.7,1.95,v,.86,.27,.86,metal,0,0,Math.PI/2);
    a.prim(UNIT.cyl16,-9.87,1.95,v,.78,.093,.78,brass,0,0,Math.PI/2);
    for(let k=0;k<6;k++)a.prim(UNIT.cyl6,-9.925,1.95+Math.sin(k*1.047)*.245,v+Math.cos(k*1.047)*.245,.164,.048,.164,metal,0,0,Math.PI/2);
  }
  a.prim(UNIT.cyl,-9.7,1.47,3.92,.34,.42,.34,brass,Math.PI/2);
  a.prim(UNIT.cyl,-9.7,1.47,3.69,.27,.05,.27,blue,Math.PI/2);
}

function school(a:GeoAcc){
  a.box(-9.97,1.81,-6.2,4.94,2.25,.136,wood);
  a.box(-9.97,1.81,-6.11,4.76,2.07,.063,green);
  a.box(-9.97,.69,-6.04,4.89,.115,.41,wood);
  // Chalk timetable and children's drawing of a little house in the snow.
  for(let i=0;i<5;i++)a.box(-11,1.34+i*.278,-6.062,1.39+Math.cos(i)*.36,.036,.029,linen);
  for(const j of both){
    a.box(-8.92+j*.422,1.61,-6.051,.041,.87,.024,linen);
    a.box(-8.92+j*.241,2.19,-6.051,.59,.042,.024,linen,0,0,-j*.69);
    a.box(-8.92,1.66+j*.455,-6.051,.85,.042,.024,linen);
  }
  a.prim(UNIT.cyl,-8.05,2.42,-6.046,.34,.036,.34,brass,Math.PI/2);
  for(let row=0;row<3;row++)for(const s of both){
    const x=-9.93+s*1.37,z=.11+row*1.85;
    a.box(x,.76,z,1.63,.14,.776,lightWood);
    for(const j of both)a.box(x+j*.68,.355,z,.084,.71,.56,metal);
    a.box(x+.24,.86,z,.52,.055,.412,(row+s)%2?wine:linen,0,.13*row);
    a.box(x,.436,z+.67,.75,.099,.581,wood);
    a.box(x,.735,z+.936,.75,.58,.12,wood);
    a.box(x,.21,z+.67,.41,.43,.43,metal);
  }
  uprightPiano(a,-12.27,wood);
}
function uprightPiano(a:GeoAcc,x:number,paint:number){
  a.box(x,1.23,-3.94,.61,1.27,2.61,paint);
  a.box(x,1.9,-3.94,.76,.139,2.72,lightWood);
  a.box(x+.56,1.19,-3.94,.51,.157,2.62,metal);
  for(let i=0;i<26;i++){
    const v=-5.1+i*.093;
    a.box(x+.56,1.292,v,.38,.064,.084,linen);
    if(i%7!==2&&i%7!==6)a.box(x+.48,1.346,v+.041,.215,.081,.053,metal);
  }
  for(const j of both)a.box(x+.344,1.654,-3.94+j*.227,.04,.41,.45,linen,0,.12*j,-.142);
}

function bank(a:GeoAcc){
  // A two-tonne strongroom door buried in a wall of deposit boxes.
  const x=-10.64,z=-4.32;
  for(const j of both){
    for(let i=0;i<2;i++)for(let row=0;row<8;row++){
      const u=x+j*(1.914+i*.585),y=.34+row*.41;
      a.box(u,y,z,.531,.37,.11,row%3?metal:0x384655);
      a.box(u,y+.04,z+.087,.21,.077,.059,brass);
    }
    a.box(x+j*1.645,1.86,z+.04,.13,3.66,.26,brass);
  }
  for(const [diameter,depth,c] of [[3.29,.17,metal],[3.06,.31,brass],[2.87,.44,steel],[2.34,.51,metal],[2.13,.58,steel]])
    a.prim(UNIT.cyl16,x,1.79,z+depth/2,diameter,depth,diameter,c,Math.PI/2);
  for(let j=0;j<12;j++){
    const t=j*Math.PI/6,u=Math.cos(t),v=Math.sin(t);
    a.prim(UNIT.cyl6,x+1.309*u,1.79+1.309*v,z+.46,.144,.164,.144,metal,Math.PI/2);
    a.box(x+.79*u,1.79+.79*v,z+.61,.362,.083,.122,brass,0,0,t);
    if(j%2===0)a.box(x+.31*u,1.79+.31*v,z+.72,.57,.109,.09,metal,0,0,t);
  }
  a.prim(UNIT.cyl16,x,1.79,z+.71,.56,.18,.56,brass,Math.PI/2);
  for(const j of both){
    a.prim(UNIT.cyl,x+1.51,1.79+j*.64,z+.44,.34,.69,.34,metal);
    a.box(x+1.49,1.79+j*.64,z+.48,.63,.37,.25,brass);
  }
  for(let k=0;k<7;k++){
    const u=x-1.46+k*.45;
    a.box(u,.067,-2.39+Math.sin(k)*.52,.378,.041,.573,linen,0,k*.91);
    if(k<3)a.box(u,.167,-2.1,.429,.268,.32,0x977033,0,.34);
  }
}
function dispatch(a:GeoAcc){
  // The booking counter still has its steel grille and two carousels
  // for confiscated keys. Numbered cells look out through the grille.
  const x=-10.95;
  a.box(x,1.11,-4.01,7.13,.17,.99,wood);
  for(let i=-10;i<=10;i++){
    if(Math.abs(i)>2)a.prim(UNIT.cyl6,x+.341*i,2.43,-4.01,.082,2.63,.082,steel);
    else a.prim(UNIT.cyl6,x+.341*i,3.04,-4.01,.082,1.45,.082,steel);
  }
  for(const y of [2.3,3.57])a.box(x,y,-4.01,7.09,.113,.132,metal);
  for(const j of both){
    const u=x+j*2.39;
    a.box(u,2.49,-6.94,1.86,2.04,.16,wood);
    for(let i=0;i<4;i++)for(let row=0;row<3;row++){
      const v=u+.396*(i-1.5),h=1.951+row*.63;
      a.box(v,h,-6.83,.292,.469,.039,linen,0,0,.076*(i-row));
      a.prim(UNIT.ico,v,h+.067,-6.792,.153,.173,.054,steel);
    }
    a.prim(UNIT.cyl6,x+j*1.33,1.55,-3.68,.19,.77,.19,steel);
    a.prim(UNIT.dome,x+j*1.33,1.93,-3.68,.52,.47,.52,j===1?blue:wine);
    a.prim(UNIT.cyl,x+j*.61,2.01,-6.99,.14,3.49,.14,steel);
    a.box(x+j*.32,3.12,-6.99,.54,.49,.17,linen);
  }
  a.box(x,1.268,-3.72,1.111,.114,.413,steel);
  a.box(x,.57,-3.68,1.51,.594,.096,blue);
  for(let j=0;j<3;j++)a.box(x,.57,-3.62,.47,.117,.097,brass,0,0,j*1.047);
  a.prim(UNIT.cyl6,x,.57,-3.586,.286,.115,.286,steel,Math.PI/2);
}
function arcade(a:GeoAcc){
  // Three mannequins on an island plinth in the old department store.
  for(let i=0;i<3;i++){
    const x=-10.73+i*1.22,z=-3.83,c=[green,blue,wine][i];
    a.prim(UNIT.cyl,x,.51,z,.14,.31,.14,metal);
    for(const j of both){
      a.prim(UNIT.cyl6,x+.149*j,.91,z,.23,.94,.24,wood);
      a.prim(UNIT.ico1,x+.408*j,1.611,z,.271,.839,.321,c,0,0,j*.22);
      a.prim(UNIT.ico,x+.507*j,1.192,z,.22,.19,.23,linen);
    }
    a.prim(UNIT.ico1,x,1.617,z,.819,1.14,.531,c);
    a.prim(UNIT.cyl6,x,1.503,z,.719,.12,.557,metal);
    a.prim(UNIT.ico1,x,2.248,z,.478,.537,.491,linen);
    a.prim(UNIT.cyl,x,2.419,z,.68,.078,.68,wood,0,0,.12*i);
    a.prim(UNIT.cyl,x,2.554,z,.44,.264,.44,c);
    a.prim(UNIT.cyl,x,1.985,z,.58,.179,.53,brass);
    if(i===1)a.prim(UNIT.cone,x,1.03,z,1.1,1.49,.83,c);
  }
  a.box(-9.51,3.62,-3.83,4.71,.14,.66,metal);
  for(let j=-1;j<=1;j++)a.prim(UNIT.cyl,-9.51+1.22*j,3.48,-3.83,.41,.16,.41,amber);
}
function hotel(a:GeoAcc){
  // Curved porter's desk, key hooks and a two-tier chandelier.
  const z=2.7;
  for(const s of both){
    a.prim(UNIT.cyl,3,.547,z+s*2.44,1.123,1.06,1.129,wood);
    a.prim(UNIT.cyl,3,1.135,z+s*2.44,1.389,.142,1.389,lightWood);
    a.prim(UNIT.cyl,3,1.071,z+s*2.44,1.312,.084,1.313,brass);
  }
  a.box(3,1.131,z,1.39,.15,4.89,lightWood);
  a.box(3,1.051,z,1.32,.074,4.89,brass);
  a.prim(UNIT.dome,2.704,1.221,z,.26,.28,.26,brass);
  a.prim(UNIT.cyl,2.704,1.388,z,.087,.105,.087,metal);
  for(let i=0;i<15;i++)a.box(2.407,.541,z+(i-7)*.301,.106,.76,.079,lightWood);
  // Inlaid guest book and reading lamp in the last occupied lobby.
  a.box(2.81,1.239,4.241,.669,.044,.972,wine);
  for(const j of both){
    a.box(2.81,1.287,4.241+j*.221,.549,.062,.426,linen,.078*j);
    for(let i=0;i<7;i++)a.box(2.621+i*.063,1.323,4.241+j*.214,.017,.008,.315-(i%3)*.047,wood,.078*j);
    a.box(2.78,1.296,4.241+j*.464,.068,.037,.063,brass);
  }
  a.prim(UNIT.cyl6,2.51,1.322,4.15,.033,.458,.033,metal,1.571,.13);
  const x=3.347;
  a.prim(UNIT.cyl,x,1.255,3.624,.352,.077,.352,brass);
  a.prim(UNIT.cyl,x,1.556,3.624,.061,.561,.062,brass);
  a.prim(UNIT.cyl,x,1.861,3.624,.144,.241,.144,wood);
  a.prim(UNIT.cyl,x,1.957,3.624,.042,.539,.042,brass,Math.PI/2);
  a.prim(UNIT.dome,x,1.977,3.624,.422,.42,.611,green);
  a.prim(UNIT.cyl,x,1.968,3.624,.355,.037,.531,amber);
  a.prim(UNIT.cyl6,3.359,1.799,3.894,.012,.359,.011,brass);
  a.prim(UNIT.ico,3.359,1.621,3.894,.046,.069,.05,brass);
  a.box(4.914,1.84,-5.65,3.37,2.72,.24,wood);
  for(let row=0;row<4;row++)for(let i=0;i<6;i++){
    const x=3.632+i*.512,y=.84+row*.667;
    a.box(x,y,-5.488,.462,.581,.077,metal);
    if((i+row)%4===0)continue;
    a.box(x,y+.11,-5.431,.22,.16,.058,brass);
    a.box(x,y-.07,-5.378,.07,.261,.045,linen,0,0,.17*(row-2));
  }
  a.prim(UNIT.cyl,0,3.42,4.44,.084,.61,.084,brass);
  for(let j=0;j<2;j++){
    const y=3.18-j*.34,r=1.12-j*.51;
    a.prim(UNIT.cyl16,0,y,4.44,2*r,.109,2*r,brass);
    for(let i=0;i<10;i++)a.prim(UNIT.ico,Math.cos(i*.628)*r,y-.131,4.44+Math.sin(i*.628)*r,.216,.341,.216,amber);
  }
}

/** Apartment kitchens, reading rooms and laundries rotate by address
 * and storey. The furniture sits along the west partition. */
function flats(a:GeoAcc,b:FrostLot){
  const x=-b.w/2+.798;
  for(let i=0;i<b.levels;i++){
    if(!i&&b.id==='fm-suites')continue;
    const y=i*4,z=-2.21,n=Math.abs(3*b.x+b.z+i)%3;
    if(n===0){
      a.box(x,y+1.36,z,.74,2.71,3.66,wood);
      for(let row=0;row<4;row++){
        const h=y+.271+row*.593;
        a.box(x+.34,h,z,.26,.071,3.54,lightWood);
        for(let j=0;j<10;j++){
          const width=.238+Math.cos(row+j)*.071;
          a.box(x+.33,h+.288,z+(j-4.5)*.336,.22,.451,width,[linen,wine,green,blue][(row+j+i)%4],j===9?.126:0);
        }
      }
    }else if(n===1){
      a.box(x,y+.56,z,.85,1.09,3.871,green);
      a.box(x,y+1.13,z,.961,.124,3.971,linen);
      for(let j=0;j<4;j++){
        const v=z+(j-1.5)*.962;
        a.box(x,y+2.495,v,.633,.963,.91,wood);
        a.box(x+.356,y+2.491,v,.068,.872,.821,lightWood);
        a.box(x+.407,y+2.301,v+.22,.056,.249,.059,brass);
        a.prim(UNIT.cyl6,x,y+1.37,v,.361,.339,.372,j%2?metal:wine);
        a.prim(UNIT.cyl6,x,y+1.557,v,.389,.066,.386,steel);
      }
    }else{
      a.box(x+.045,y+2.67,z,.061,.057,5.1,metal);
      for(let j=-3;j<=3;j++){
        const v=z+j*.67;
        a.box(x,y+2.11,v,.139,1.17+.22*Math.cos(j),.623,j%3?linen:blue,.07*(j%3),.13*j);
        a.box(x+.04,y+2.651,v,.18,.156,.1,lightWood);
      }
      for(const j of both){
        a.box(x,y+.623,z+j*.694,.932,1.22,1.291,steel);
        a.prim(UNIT.cyl,x+.467,y+.649,z+j*.694,.962,.144,.962,metal,0,0,Math.PI/2);
        a.prim(UNIT.cyl,x+.57,y+.649,z+j*.694,.698,.111,.698,blue,0,0,Math.PI/2);
      }
    }
  }
}
export function venueDetails(a:GeoAcc,b:FrostLot){
  houseControls(a,b);
  apparatus(a,b);
  if(b.kind==='home')flats(a,b);
  if(b.id==='cinema')matinee(a);
  else if(b.id==='ward')school(a);
  else if(b.id==='vault')bank(a);
  else if(b.id==='dispatch')dispatch(a);
  else if(b.id==='arcade')arcade(a);
  else if(b.id==='hs-hotel')hotel(a);
  else if(b.id.startsWith('fm-')){
    if(b.id==='fm-suites')uprightPiano(a,-b.w/2+.73,metal);
    mileDetails(a,b);
  }
}
