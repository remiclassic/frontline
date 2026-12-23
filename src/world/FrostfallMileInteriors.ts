import { Color } from 'three/webgpu';
import { UNIT,type GeoAcc } from './Geo';
import type { FrostLot } from './FrostfallAddresses';

const fur=0xe7d9bd,velvet=0x862b33,teal=0x225d65,gold=0xda9847,walnut=0x5a3228;
const onyx=0x292734,brass=0xb5834e,silver=0x94a8b5,warm=new Color(2.77,1.49,.51);
const both=[-1,1];

/** Gem-cut bezels and the minute hands are separate so each clock
 * can tell the time of its own port. */
function clock(a:GeoAcc,x:number,y:number,z:number,hour:number){
  for(const [r,t,c] of [[1.39,0,onyx],[1.28,.07,brass],[1.12,.14,fur]])
    a.prim(UNIT.cyl16,x,y,z+t,r,.12,r,c,Math.PI/2);
  for(let j=0;j<12;j++){
    const t=j*Math.PI/6;
    a.box(x+.479*Math.sin(t),y+.479*Math.cos(t),z+.21,.039,j%3?.073:.13,.039,onyx,0,0,-t);
  }
  const angle=hour*Math.PI/6;
  a.box(x+.157*Math.sin(angle),y+.157*Math.cos(angle),z+.244,.062,.325,.04,onyx,0,0,-angle);
  a.box(x-.107,y+.167,z+.244,.041,.418,.041,velvet,0,0,.57);
  a.prim(UNIT.cyl,x,y,z+.291,.112,.082,.112,brass,Math.PI/2);
}
function exchange(a:GeoAcc){
  for(let j=-1;j<=1;j++){
    const x=-9.88+j*1.53;
    a.box(x,1.68,-4.27,1.47,3.21,.191,walnut);
    for(const s of both)a.box(x+.661*s,1.65,-4.11,.086,3.25,.18,brass);
    clock(a,x,2.45,-4.12,2+4*j);
    a.box(x,1.01,-4.13,1.07,1.32,.13,onyx);
    for(let k=0;k<5;k++){
      const y=.536+k*.229;
      a.box(x-.19,y,-4.048,.54,.119,.05,k%2?teal:velvet);
      for(let l=0;l<3;l++)a.box(x+.158+l*.126,y,-4.041,.067,.112,.044,k%3?fur:gold);
    }
  }
  a.box(-9.88,3.326,-4.37,5.07,.168,.83,brass);
  a.box(-9.88,3.21,-3.97,4.81,.067,.14,warm);
}
function outfitter(a:GeoAcc){
  const x=-9.87;
  a.box(x,1.143,-4.37,5.09,.153,1.55,walnut);
  a.box(x,1.011,-3.68,4.91,.086,.14,brass);
  // Curved blades, leather boots with eyelets and a stack of gift boxes.
  for(let i=-2;i<=2;i++){
    const u=x+i*.939,z=-4.07,c=i%2?teal:velvet;
    a.box(u,1.286,z,.768,.076,.063,silver);
    a.box(u+.399,1.324,z,.157,.065,.063,silver,0,0,.457);
    for(const j of both)a.box(u+.215*j,1.391,z,.075,.201,.053,silver);
    a.prim(UNIT.ico1,u,1.592,z,.798,.347,.38,c);
    a.box(u-.133,1.81,z,.394,.519,.36,c);
    a.prim(UNIT.cyl,u-.133,2.065,z,.459,.111,.432,fur);
    for(let k=0;k<3;k++)a.box(u-.012,1.742+.097*k,z+.19,.164,.036,.038,fur,0,0,.16);
    a.box(u,.511,-3.67,.691,.778,.084,c);
    a.box(u,.511,-3.609,.154,.778,.058,brass);
  }
  for(let i=0;i<8;i++){
    const u=x+(i-3.5)*.591,c=i%3?velvet:teal;
    a.box(u,1.987,-4.91,.371,3.05,.112,c,0,0,.068);
    a.prim(UNIT.ico,u-.117,3.487,-4.861,.383,.211,.149,c);
    a.box(u,2.729,-4.833,.389,.163,.092,fur,0,0,.59);
  }
}
function salon(a:GeoAcc){
  // Glass display plinths carry the last evening collection, from a
  // fitted velvet coat to a full pleated skirt and gilt brooch.
  a.box(-10.92,.488,-4.53,7.056,.16,2.292,brass);
  for(let i=-2;i<=2;i++){
    const x=-10.92+i*1.367,z=-4.53,c=[teal,velvet,fur,velvet,teal][i+2];
    a.prim(UNIT.cyl,x,.644,z,1.187,.17,1.187,onyx);
    a.prim(UNIT.cyl,x,1.189,z,.097,1.23,.095,brass);
    a.prim(UNIT.cone,x,1.402,z,i%2?.992:1.264,1.406,.944,c);
    a.prim(UNIT.ico1,x,2.051,z,.788,1.115,.497,c);
    a.prim(UNIT.cyl,x,1.817,z,.661,.108,.478,brass);
    for(const s of both){
      a.prim(UNIT.ico1,x+s*.388,2.06,z,.27,.841,.362,c,0,0,s*.222);
      a.box(x+s*.116,2.252,z+.231,.136,.46,.136,i?fur:velvet,0,0,-s*.49);
    }
    a.prim(UNIT.ico,x,2.1,z+.277,.128,.177,.109,gold);
    a.prim(UNIT.ico1,x,2.668,z,.45,.491,.456,onyx);
    a.prim(UNIT.cyl,x,2.801,z,.751,.101,.71,i?fur:velvet,0,0,.092*i);
    a.prim(UNIT.cyl,x,2.917,z,.471,.228,.459,c,0,0,.092*i);
    a.box(x,3.611,z,.172,.219,.182,onyx);
    a.prim(UNIT.cyl,x,3.482,z,.439,.121,.438,warm);
  }
  for(const s of both){
    a.box(-10.92+s*3.455,1.976,-4.53,.143,3.028,2.138,brass);
    a.box(-10.92,.654,-4.53+s*1.114,7.056,.079,.074,warm);
  }
}
function lounge(a:GeoAcc){
  a.prim(UNIT.cyl16,-9.344,.054,-3.75,4.072,.045,5.812,velvet);
  a.prim(UNIT.cyl16,-9.344,.081,-3.75,3.824,.024,5.512,brass);
  a.prim(UNIT.cyl16,-9.344,.101,-3.75,3.593,.021,5.226,velvet);
  a.prim(UNIT.cyl,-9.744,.322,-3.94,.176,.617,.175,brass);
  a.prim(UNIT.cyl,-9.744,.672,-3.94,.797,.21,.797,onyx);
  for(const s of both){
    const x=-9.388+s*1.366;
    a.prim(UNIT.cyl,x,.092,-6.21,.711,.13,.711,onyx);
    a.prim(UNIT.cyl,x,1.171,-6.21,.129,2.172,.132,brass);
    a.prim(UNIT.ico1,x,2.31,-6.21,.719,.719,.721,warm);
    a.prim(UNIT.dome,x,2.311,-6.21,1.145,.998,1.147,teal);
    for(let i=0;i<5;i++)a.box(x+s*(i-2)*.279,1.829,-6.941,.332,3.626,.341,i%2?velvet:0x571e29);
  }
  for(let i=0;i<6;i++){
    a.box(-10.24+.43*i,.053,1.773+.384*Math.cos(i),.382,.026,.523,fur,0,i*.197);
  }
}
function freight(a:GeoAcc){
  // A belt sorter with satin rollers and two tied wool bales.
  for(let i=0;i<14;i++)a.prim(UNIT.cyl,-11.899+.318*i,.98,-4.33,.287,1.61,.287,silver,Math.PI/2);
  for(const s of both){
    const z=-4.33+.843*s;
    a.box(-9.84,.772,z,4.593,.489,.126,onyx);
    for(let i=0;i<11;i++)a.box(-11.903+.417*i,.791,z+s*.071,.178,.418,.039,gold,0,0,-.536);
    const x=-9.84+s*1.219;
    a.box(x,1.597,-4.33,1.337,.959,1.092,s===1?teal:walnut);
    for(const j of both)a.box(x+.337*j,1.597,-4.33,.131,.982,1.113,fur);
    a.box(x,1.575,-3.755,.41,.322,.048,fur);
  }
  for(let i=0;i<3;i++)a.box(-9.836+(i-1)*.247,1.219,-4.33,.201,.167,.817,i?walnut:teal);
}
function bullion(a:GeoAcc){
  const x=-9.86;
  for(let j=0;j<4;j++){
    const y=.241+.781*j;
    a.box(x,y,-3.887,5.023,.134,1.471,brass);
    for(let i=-4;i<=4;i++)for(let row=0;row<2;row++){
      const u=x+.434*i+row*.086;
      a.box(u,y+.21+.229*row,-3.656,.388,.195,.826,row?brass:gold);
      a.box(u,y+.21+.229*row,-3.234,.171,.053,.027,walnut);
    }
  }
  for(const j of both){
    a.box(x+2.383*j,1.72,-3.43,.275,3.47,.411,onyx);
    a.box(x+2.38*j,1.72,-3.18,.101,3.47,.118,gold);
  }
  a.box(x,3.42,-3.8,5.177,.264,1.519,onyx);
  a.box(x,3.262,-3.282,4.693,.114,.169,warm);
  for(let j=-6;j<=6;j++)a.prim(UNIT.cyl6,x+.367*j,1.68,-3.083,.066,3.394,.067,onyx);
}
export function mileDetails(a:GeoAcc,b:FrostLot){
  switch(b.id){
    case 'fm-exchange':exchange(a);break;
    case 'fm-outfit':outfitter(a);break;
    case 'fm-mall':salon(a);break;
    case 'fm-suites':lounge(a);break;
    case 'fm-parcel':freight(a);break;
    case 'fm-trust':bullion(a);break;
  }
}
