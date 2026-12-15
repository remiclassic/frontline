import { Color } from 'three/webgpu';
import { keepsake,keepsakes } from '../core/FrostLife';
import { frostBuildings } from './Frostfall';
import type { FrostHomeDisplay } from './FrostfallAddresses';
import { frostLantern } from './FrostfallArchitecture';
import { UNIT,type GeoAcc } from './Geo';
import type { FrostWorks } from './FrostfallWorks';
import { MAT_WOOD } from './Colliders';
import { Finish, finish, hangingLamp, snowBank } from './FrostfallStreetArt';

const wood=0x80432b,cask=0xab6940,walnut=0x503127,wine=0xa63433,gold=0xe5ac56;
const pine=0x235350,teal=0x3d8382,linen=0xf6dfb4,snow=0xc9dbe6,metal=0x303948;
const ember=new Color(2.68,1.16,.22),ice=new Color(.41,1.76,2.48);
const sides=[-1,1];

function heater(a:GeoAcc,x:number,y:number,z:number,h:number){
  for(const s of sides)for(const j of sides)a.box(x+.33*s,y+.12,z+.33*j,.085,.24,.085,metal);
  a.prim(UNIT.cyl,x,y+.69,z,1.09,1.06,1.09,metal);
  a.prim(UNIT.cyl,x,y+.68,z+.04,1.06,.57,1.06,ember);
  for(const t of [.16,.39,.99,1.21])a.prim(UNIT.cyl,x,y+t,z,1.16,.091,1.16,t===.39?gold:walnut);
  for(let i=-3;i<=3;i++)a.box(x+Math.sin(i*.32)*.55,y+.69,z+Math.cos(i*.32)*.55,.044,.61,.041,metal);
  a.prim(UNIT.cyl,x,y+(h+1.19)/2,z-.18,.32,h-1.19,.32,metal);
  for(let j=0;j<3;j++)a.prim(UNIT.cyl,x,y+1.41+j*.77,z-.18,.38,.096,.38,cask);
  a.prim(UNIT.cyl,x-.15,y+1.42,z+.17,.45,.39,.44,teal);
  a.prim(UNIT.dome,x-.15,y+1.61,z+.17,.48,.22,.47,metal);
}

/** The two tram sheds face one another. The tavern faces the square.
 * Stalls and their goods leave both gates and the central path clear. */
export function frostSettlement(city:FrostWorks){
  const {world,nav,acc}=city;
  const a=acc(0,118);
  // The Stove. Scalloped eaves, bottles arranged in shallow
  // shelves, casks, a row of taps and the embossed brass foot rail.
  const x=-4.5;
  world.box(x,8,126.93,5.21,1.08,.8,0,wood,true,MAT_WOOD);
  nav.blockRect(x,126.93,2.61,.4,0,false);
  a.box(x,9.12,126.93,5.52,.14,1.02,cask);
  a.box(x,8.24,126.36,5.33,.088,.086,gold);
  finish(city,Finish.Oak,[x+2.6,9.07,126.512],[x-2.6,9.07,126.512],[x-2.6,8,126.512],[x+2.6,8,126.512]);
  finish(city,Finish.Wood,[x-2.76,9.195,126.42],[x+2.76,9.195,126.42],[x+2.76,9.195,127.44],[x-2.76,9.195,127.44]);
  finish(city,Finish.Oak,[x+3.35,11.9,130.17],[x-3.35,11.9,130.17],[x-3.35,8,130.17],[x+3.35,8,130.17]);
  a.box(x,9.94,130.31,6.74,4,.26,walnut);
  a.box(x,12.15,128.02,7.22,.39,5.42,wood,-.12);
  a.box(x,12.42,128.02,7.42,.21,5.55,snow,-.12);
  for(const s of sides){
    const px=x+3.17*s;
    world.box(px,8,126,.29,3.97,.29,0,walnut,true,MAT_WOOD);
    a.box(px-s*.49,11.27,126,.17,1.68,.26,wood,0,0,-s*.68);
    frostLantern(a,px,10.9,125.66,.69);
    a.prim(UNIT.cyl16,x+s*2.27,8.76,129.44,1.42,1.53,1.42,cask);
    for(let j=-1;j<=1;j++)a.prim(UNIT.cyl16,x+s*2.27,8.79+j*.57,129.44,1.49,.082,1.49,metal);
  }
  for(let i=0;i<15;i++){
    const u=x+(i-7)*.47;
    a.box(u,11.69,125.47,.467,.54,.21,i%2?wine:linen);
    a.prim(UNIT.cone4,u,11.38,125.47,.66,.23,.26,i%2?wine:linen,Math.PI);
    if(i<2||i>12)continue;
    a.box(x+(i-7)*.439,8.65,126.523,.033,.79,.056,cask);
    for(let row=0;row<2;row++){
      const y=9.49+row*.83;
      a.prim(UNIT.cyl6,u,y+.29,129.92,.24,.49,.24,(row+i)%2?pine:wine);
      a.prim(UNIT.cyl6,u,y+.59,129.92,.13,.17,.13,teal);
      a.box(u,y+.24,129.8,.16,.19,.037,linen);
    }
  }
  for(const y of [9.48,10.31,11.14])a.box(x,y,129.99,5.72,.12,.49,cask);
  for(let i=0;i<4;i++){
    const u=x+1.26+i*.28;
    a.prim(UNIT.cyl6,u,9.58,126.94,.105,.78,.105,gold);
    a.prim(UNIT.cyl6,u,9.74,126.81,.12,.29,.12,metal,Math.PI/2);
    a.prim(UNIT.ico,u,9.99,126.94,.18,.21,.19,i%2?wine:pine);
    a.prim(UNIT.cyl,u-3.3,9.32,126.91,.246,.28,.246,linen);
    a.prim(UNIT.cyl,u-3.3,9.46,126.91,.208,.022,.208,walnut);
  }
  // The old kitchen and dispensary now share their counters with
  // Mara and Kit. Coils, a sewing machine and rolls of cloth frame them.
  for(const s of sides){
    const tint=s<0?wine:teal;
    const u=s*12.86;
    a.box(u,9.79,118,.41,3.58,6.48,walnut);
    for(let j=0;j<4;j++)a.box(u-s*.3,8.71+j*.82,118,.64,.09,6.52,cask);
    for(let j=0;j<7;j++)for(let k=0;k<3;k++){
      const z=115.38+j*.87,y=9.06+k*.82;
      if(s<0){
        a.prim(UNIT.cyl,u+.36,y,z,.57,.74,.57,[teal,linen,wine,gold][(j+2*k)%4],0,0,Math.PI/2);
        a.prim(UNIT.cyl6,u+.75,y,z,.24,.055,.24,walnut,0,0,Math.PI/2);
      }else{
        a.box(u-.4,y,z,.61,.58,.71,(j+k)%2?tint:metal);
        a.box(u-.71,y,z,.058,.122,.34,gold);
      }
    }
    for(const j of sides){
      const v=118+j*2.66;
      a.box(s*9.68,10.21,v,.15,1.91,.15,cask);
      a.box(s*9.68,11.13,v,.49,.14,.26,gold);
      frostLantern(a,s*9.47,10.79,v,.51);
    }
  }
  a.box(-9.48,9.36,120.08,.78,.16,1.12,metal);
  a.box(-9.48,9.74,120.49,.34,.74,.35,metal);
  a.box(-9.48,9.99,120.09,.38,.32,.95,metal);
  a.prim(UNIT.cyl,-9.48,9.98,120.64,.54,.15,.54,gold,Math.PI/2);
  a.box(-9.48,9.66,119.77,.051,.45,.065,gold);
  for(let i=0;i<3;i++){
    const z=119.69+.36*i;
    a.prim(UNIT.cyl,9.62,9.65,z,.73,.29,.73,metal,Math.PI/2);
    a.prim(UNIT.cyl,9.62,9.65,z,.47,.32,.47,gold,Math.PI/2);
  }
  // A community table beside the rear gate doubles as a meeting place.
  finish(city,Finish.Wine,[2.77,8.019,124.91],[8.05,8.019,124.91],[8.05,8.019,129.08],[2.77,8.019,129.08]);
  for(let i=-2;i<=2;i++)a.box(5.44,8.87,127+i*.32,4.33,.14,.31,i%2?wood:cask);
  finish(city,Finish.Wood,[3.28,8.949,126.21],[7.6,8.949,126.21],[7.6,8.949,127.79],[3.28,8.949,127.79]);
  world.box(5.44,8,127,4.28,.81,1.5,0,walnut,true,MAT_WOOD);
  nav.blockRect(5.44,127,2.14,.75,0,false);
  for(const s of sides){
    a.box(5.44,8.44,127+s*1.39,3.72,.15,.48,wood);
    for(const j of sides)a.box(5.44+j*1.39,8.22,127+s*1.39,.24,.44,.44,metal);
    a.box(5.44+s*.9,8.99,127,.72,.081,.53,linen,0,.26*s);
    const u=5.44+s*1.56,v=127-s*.39;
    a.prim(UNIT.cyl,u,9.01,v,.45,.12,.45,teal);
    a.prim(UNIT.cyl,u,9.06,v,.51,.049,.51,linen);
    a.prim(UNIT.cyl,u,9.085,v,.43,.025,.43,wood);
    a.prim(UNIT.ico,u+.24*s,9.02,v+s*.39,.36,.15,.21,gold);
  }
  frostLantern(a,5.44,9.885,127,.63);
  // Tethered quilts, a gutter-fed cistern and a vegetable frame live
  // above the footpath, using the existing tram depot gallery for support.
  for(let i=-6;i<7;i++){
    const x=i*1.36,h=.85+.45*Math.sin(i*3.72),v=119.71;
    if(i%4===0){hangingLamp(a,x,15.62,v,.72);continue;}
    const cloth=[Finish.Wine,Finish.Teal,Finish.Canvas,Finish.Indigo][(i+7)%4];
    finish(city,cloth,[x-.6,15.64,v],[x+.62,15.64,v],[x+.56,15.61-h,v-.16],[x-.63,15.5-h,v-.32]);
  }
  for(const side of sides){
    const u=side*8.61,v=115.37;
    a.box(u,13.47,v,1.87,.23,2.11,walnut);
    a.prim(UNIT.cyl16,u,14.74,v,1.78,2.34,1.78,pine);
    for(const y of [13.71,14.33,15.68,15.89])a.prim(UNIT.cyl16,u,y,v,1.83,.096,1.83,metal);
    a.prim(UNIT.cone,u,16.09,v,1.92,.39,1.92,metal);
    a.prim(UNIT.cyl6,u,17.09,v,.147,1.86,.147,cask);
    a.prim(UNIT.cyl6,u+side*.53,18.01,v,.165,1.15,.165,cask,0,0,Math.PI/2);
    snowBank(a,u,16,v,2.01,2.02,.47);
    const x=side*13.5;
    a.box(x,15.09,111.79,4.14,.33,.57,cask);
    a.box(x,15.32,111.79,4.23,.14,.63,walnut);
    for(let i=0;i<9;i++){
      const t=x+i*.44-1.78;
      for(const q of sides)a.prim(UNIT.ico,t+q*.14,15.54,111.78,.32,.66,.35,i%2?pine:0x54774f,0,.36,-q*.77);
    }
  }
}

function cat(a:GeoAcc,x:number,y:number,z:number){
  a.prim(UNIT.ico1,x,y+.19,z,.65,.37,.41,0xbb6134);
  for(let j=-1;j<=1;j++)a.prim(UNIT.ico,x+.124*j,y+.21,z,.083,.359,.419,walnut);
  a.prim(UNIT.ico1,x-.28,y+.41,z+.08,.39,.36,.38,0xd8824a);
  for(const s of sides){
    a.prim(UNIT.cone4,x-.28+s*.12,y+.59,z+.08,.16,.21,.19,0x683524);
    a.prim(UNIT.ico,x-.28+s*.09,y+.44,z+.245,.056,.065,.045,0x171622);
    a.prim(UNIT.ico,x-.22+s*.1,y+.08,z+.18,.13,.1,.21,linen);
  }
  for(let i=0;i<5;i++)a.prim(UNIT.ico,x+.12+.25*Math.cos(i*.72),y+.117,z+.24*Math.sin(i*.72),.19,.12,.19,i%2?walnut:cask);
}

/** The cabinet is shallow enough for the entrance to stay passable.
 * Multiple streets share the same memento, so show one model of each. */
function cabinet(a:GeoAcc,x:number,y:number,z:number,found:readonly string[]){
  const collection=new Set(found.map(keepsake));
  a.box(x+.27,y+1.02,z,.129,2.04,3.99,pine);
  for(const s of sides)a.box(x,y+1.02,z+s*1.998,.68,2.04,.126,wood);
  for(let i=0;i<4;i++){
    a.box(x,y+.663*i,z,.72,.085,4.17,wood);
    a.box(x-.359,y+.663*i,z,.04,.042,4.16,gold);
    if(i<3)a.box(x,y+.58+.663*i,z,.092,.061,3.84,ember);
  }
  keepsakes.forEach((name,i)=>{
    if(!collection.has(name))return;
    const h=y+.051+.663*Math.floor(i/4),v=z+(i%4-1.5)*.94;
    switch(i){
      case 0: // blue glass songbird
        a.prim(UNIT.ico1,x,h+.18,v,.26,.31,.41,0x428bbc);
        a.prim(UNIT.ico1,x,h+.333,v+.134,.21,.22,.22,0x6bb8dc);
        a.prim(UNIT.cone4,x,h+.314,v+.25,.108,.164,.091,gold,Math.PI/2);
        a.prim(UNIT.ico,x,h+.22,v-.208,.16,.111,.33,0x235b7e,.43);
        break;
      case 1: // gilt tram ticket
      case 6: // pressed flower
      case 11: // enamel house number
        a.box(x,h+.247,v,.088,.491,.632,gold);
        a.box(x-.055,h+.252,v,.038,.412,.551,i===11?0x265f8f:linen);
        if(i===6){
          a.box(x-.091,h+.211,v,.043,.294,.029,pine,.45);
          a.prim(UNIT.ico,x-.097,h+.31,v+.047,.066,.155,.152,wine);
        }else if(i===11){
          for(const s of sides)a.box(x-.091,h+.246,v+s*.068,.047,.232,.039,linen);
        }else for(let k=-1;k<=1;k++)a.box(x-.091,h+.242+.092*k,v,.047,.032,k?.365:.23,wine);
        break;
      case 2: // chipped cup
      case 7: // painted tea tin
        a.prim(UNIT.cyl,x,h+.184,v,.412,.356,.412,i===2?linen:teal);
        a.prim(UNIT.cyl,x,h+.36,v,.421,.042,.421,i===2?walnut:gold);
        a.prim(UNIT.cyl,x,h+.202,v,.425,.041,.425,i===2?pine:linen);
        if(i===2)a.prim(UNIT.ico,x,h+.2,v+.23,.108,.184,.224,linen);
        break;
      case 3: // wool fox
      case 10: { // porcelain stag
        const c=i===3?cask:linen;
        a.prim(UNIT.ico1,x,h+.204,v,.297,.248,.437,c);
        a.prim(UNIT.ico1,x,h+.318,v-.189,.201,.197,.216,c);
        for(const s of sides){
          a.prim(UNIT.cone4,x+s*.072,h+.425,v-.186,.094,.135,.095,c);
          a.box(x,h+.085,v+s*.138,.086,.169,.081,c);
        }
        break;
      }
      case 4: // observatory key
        a.prim(UNIT.cyl,x,h+.089,v,.512,.178,.512,walnut);
        a.box(x,h+.247,v,.087,.112,.383,gold);
        a.box(x,h+.319,v-.136,.091,.16,.085,gold);
        a.prim(UNIT.cyl6,x,h+.246,v+.226,.263,.121,.263,gold,0,0,Math.PI/2);
        break;
      case 5: // snow globe
        a.prim(UNIT.cyl,x,h+.063,v,.376,.126,.376,walnut);
        a.prim(UNIT.ico1,x,h+.309,v,.408,.407,.408,0x84b8c6);
        a.prim(UNIT.cone4,x-.161,h+.264,v,.214,.287,.19,snow);
        break;
      case 8: // wind-up train
        a.box(x,h+.216,v,.284,.211,.616,wine);
        for(const j of sides)a.prim(UNIT.cyl,x,h+.096,v+.157*j,.192,.311,.192,metal,0,0,Math.PI/2);
        a.box(x,h+.367,v-.16,.289,.195,.193,gold);
        a.prim(UNIT.cyl6,x,h+.382,v+.144,.117,.166,.117,metal);
        break;
      case 9: // lighthouse
        a.prim(UNIT.cyl6,x,h+.191,v,.246,.382,.246,linen);
        a.prim(UNIT.cyl6,x,h+.175,v,.252,.103,.252,wine);
        a.prim(UNIT.cyl6,x,h+.406,v,.254,.11,.254,ember);
        a.prim(UNIT.cone,x,h+.489,v,.347,.126,.347,wine);
        break;
    }
  });
}

/** Cosmetic additions never change colliders or the navigation graph.
 * Keep the middle aisle, the bed approaches and the stairs accessible. */
export function displaySettlement(a:GeoAcc,yard:readonly string[],home?:FrostHomeDisplay,found:readonly string[]=[]){
  if(yard.includes('heat'))for(const j of sides){
    heater(a,j*8.18,8,112.13,5.2);
    a.prim(UNIT.cone,j*8.18,13.28,111.95,.69,.42,.69,walnut);
  }
  if(yard.includes('market'))for(const s of sides){
    for(let i=0;i<8;i++){
      const x=s*(8.29+i*.72);
      a.box(x,11.94,111.14,.718,.22,3.02,i%2?gold:pine,-.23);
      a.box(x,11.37,109.67,.718,.53,.13,i%2?gold:pine);
      if(i%2)frostLantern(a,x,10.76,109.74,.54);
    }
    for(let j=0;j<4;j++){
      const u=s*(9.29+j*1.38);
      a.box(u,8.58,112,1.34,1.12,1.36,cask);
      for(let k=-1;k<=1;k++)a.prim(UNIT.cyl,u+k*.403,9.32,112,.389,.871,.389,k===0?pine:k>0?wine:gold,Math.PI/2);
    }
  }
  if(yard.includes('power'))for(const s of sides){
    a.box(s*6.71,14.86,105.55,.24,1.69,.24,metal);
    a.prim(UNIT.dome,s*6.71,15.63,105.55,.69,.74,.69,ice);
    for(let j=0;j<12;j++){
      const x=s*(.24+j*.5);
      a.box(x,12.37+.024*x*x,116,.52,.04,.05,metal,0,0,x*.048);
      a.prim(UNIT.ico,x,12.23+.024*x*x,116,.19,.24,.19,j%3?ember:ice);
    }
  }
  if(yard.includes('hall')){
    a.prim(UNIT.prism,5.44,13.04,127,8.61,2.32,6.19,wine);
    for(const j of sides){
      a.box(5.44+j*2.16,13.22,127,5.02,.24,6.52,snow,0,0,-j*.49);
      for(const s of sides){
        a.box(5.44+j*3.75,9.96,127+s*2.75,.29,3.97,.29,wood);
        frostLantern(a,5.44+j*3.51,11.21,127+s*2.46,.92);
      }
    }
    a.box(5.44,11.96,127,8.64,.2,6.21,cask);
  }
  if(!home)return;
  const b=frostBuildings.find(b=>b.id===home.id);
  if(!b||b.kind!=='home'||home.floor<0||home.floor>=b.levels)return;
  const {x,z}=b,y=8+home.floor*4,w=b.w/2;
  const has=(item:string)=>home.decor.includes(item);
  if(has('rug')){
    a.box(x,y+.075,z+2.91,3.44,.027,4.61,wine);
    for(const s of sides){
      a.box(x+s*1.51,y+.095,z+2.91,.14,.021,4.43,gold);
      a.box(x,y+.095,z+2.91+s*2.06,3.23,.021,.12,gold);
    }
    for(let i=0;i<4;i++)a.box(x,y+.098+i*.004,z+2.91,1.67-i*.35,.006,1.67-i*.35,i%2?pine:gold,0,.785);
  }
  if(has('lamp')){
    for(const s of sides){
      a.prim(UNIT.cyl6,x+s*1.19,y+3.4,z+3.68,.03,.63,.03,walnut);
      frostLantern(a,x+s*1.19,y+2.81,z+3.68,.62);
    }
  }
  if(has('stove'))heater(a,x+w-1.42,y,z-5.16,3.74);
  if(has('gallery'))cabinet(a,x+2.85,y+1.24,z+2.73,found);
  if(has('bed')){
    a.box(x+w-2.48,y+.91,z+2.8,1.99,.17,1.69,pine);
    for(let i=0;i<7;i++)a.box(x+w-3.31+i*.28,y+1.003,z+2.8,.084,.037,1.66,i%2?teal:gold);
    a.box(x+w-.95,y+.979,z+2.8,.64,.27,1.34,linen,0,0,.16);
    for(const j of sides){
      a.prim(UNIT.cyl,x+w-.567,y+.96,z+2.8+.876*j,.128,1.88,.128,metal);
      a.prim(UNIT.ico,x+w-.567,y+1.934,z+2.8+.876*j,.192,.18,.192,gold);
    }
    a.box(x+w-.567,y+1.784,z+2.8,.113,.131,1.878,metal);
    for(let j=-3;j<=3;j++)a.box(x+w-.567,y+1.201,z+2.8+j*.229,.089,1.15,.086,metal);
  }
  if(has('cat'))cat(a,x+w-2.18,y+.89,z-2.92);
  if(has('guest')){
    const u=x+w-2.54,v=z+2.01;
    a.prim(UNIT.ico1,u,y+1.44,v,.79,1.04,.57,teal);
    a.prim(UNIT.ico1,u,y+2.03,v,.63,.64,.61,walnut);
    a.prim(UNIT.ico1,u,y+2.04,v-.17,.51,.52,.43,linen);
    for(const s of sides){
      a.prim(UNIT.ico,u+s*.12,y+2.09,v-.36,.081,.091,.057,metal);
      a.prim(UNIT.ico,u+s*.21,y+.61,v-.26,.37,1.14,.39,metal);
      a.prim(UNIT.ico1,u+s*.37,y+1.32,v-.19,.29,.78,.32,teal,.61);
      a.prim(UNIT.ico,u+s*.22,y+2.27,v,.23,.29,.23,cask);
    }
    a.prim(UNIT.cyl,u,y+1.77,v,.67,.221,.63,wine);
    a.box(u+.17,y+1.51,v-.287,.21,.57,.09,wine);
  }
}
