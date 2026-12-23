import {UNIT} from '../world/Geo';
import type {lodgeArt} from './LodgeArt';
import {gear,rim,machineShop} from './IronwildMechanics';
import {ironwildPalette} from './IronwildKit';
import {finish} from './IronwildArchitecture';
import {hewn} from './Heroic';
import {furnishings} from './IronwildProps';

const {iron,brass,steel,gold,ink}=ironwildPalette;
const oak=0x874326,olive=0x61663b,cream=0xffda83,sides=[-1,1],pi=Math.PI;

// Assemblies use local +Z as the service face. No separate scene nodes.
export function motorTools(art:ReturnType<typeof lodgeArt>){
  const {a,b,bar,line,kit,turn,tier,pin,lamp}=art,{disc}=kit;
  function cog(x:number,y:number,z:number,r:number,teeth:number){
    const n=a.vertexCount;
    gear(art,{radius:r,bore:r*.48,thickness:r*.25,teeth,spokes:6,hub:r*.24,hubDepth:r*.48,
      bevel:r*.035,toothWidth:.55,spokeWidth:r*.146,seed:3,reinforced:r>.5});
    turn(n,x,y,z);
  }
  function truck(x:number,y:number,z:number,k:number){
    const plate=(u:number,v:number,w:number,h:number,c=cream,d=0)=>
      bar(x+u*k,y+v*k,z+d*k,w*k,h*k,.047*k,c,0,finish.brass);
    plate(0,-.048,1.065,.19);
    plate(-.202,.122,.345,.341);
    plate(-.209,.17,.224,.142,0x47272a,.024);
    plate(.279,.086,.49,.159);
    for(const s of sides){
      disc(x+s*.341*k,y-.146*k,z+.041*k,.289*k,.074*k,ink);
      disc(x+s*.341*k,y-.146*k,z+.085*k,.196*k,.052*k,cream);
      disc(x+s*.341*k,y-.146*k,z+.117*k,.074*k,.035*k,iron);
    }
  }
  function plans(){
    const n=a.vertexCount;
    bar(0,1.95,0,2.46,1.67,.17,0x193958,0,finish.plain);
    for(const s of sides){
      b(s*1.23,1.427,0,.163,2.91,.246,oak,0,hewn(1,s));
      b(0,1.95+s*.837,0,2.76,.174,.264,oak,0,hewn(0,s));
      b(s*1.08,.662,-.35,.128,1.54,.165,oak,0,hewn(1,s),.53);
      for(const t of sides)pin(s*1.22,1.95+t*.831,.136,.124);
      bar(0,1.95+s*.697,.098,2.142,.019,.015,cream);
      bar(s*1.07,1.95,.098,.019,1.4,.015,cream);
      b(s*.708,1.237,.238,.143,.773,.143,0xe4bd7c,pi/2,UNIT.cyl);
    }
    // Truck side elevation: stepped hood, glazed cab, open bed and chassis.
    const path=[[-.9,-.12],[-.9,.085],[-.68,.105],[-.58,.39],[-.24,.39],[-.24,.025],[.89,.025],[.89,-.12],[-.9,-.12]];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      line(x,y+1.96,u,v+1.96,.127,.024,cream);
    }
    for(const x of [-.61,-.324])line(x,2.08,x,2.277,.127,.017,cream);
    for(const y of [2.08,2.277])line(-.61,y,-.324,y,.127,.017,cream);
    for(const x of [-.61,.55]){
      rim(a,x,1.786,.141,.174,.148,.023,cream,.004,16);
      disc(x,1.786,.146,.078,.029,cream);
      line(x,1.38,x,1.598,.122,.016,cream);
    }
    line(-.88,1.463,.88,1.463,.126,.018,cream);
    for(let i=0;i<7;i++)line(-.154+i*.16,1.994,-.154+i*.16,1.885,.123,.015,cream);
    bar(0,1.109,.175,2.62,.103,.42,brass);
    line(.25,2.434,.881,2.434,.112,.043,gold);
    line(.881,2.434,.881,2.167,.112,.043,gold);
    turn(n,5.84,0,1.46,-.72);
    tier(n,1);
  }
  function wheel(x:number,y:number,z:number){
    disc(x,y,z,.979,.324,ink);
    for(let j=0;j<16;j++){
      const t=j*pi/8;
      bar(x+.477*Math.cos(t),y+.477*Math.sin(t),z,.094,.151,.359,0x353441,t,finish.iron);
    }
    disc(x,y,z+.167,.637,.079,olive);
    rim(a,x,y,z+.224,.293,.208,.067,steel,.012,12);
    disc(x,y,z+.264,.226,.128,iron);
  }
  function workshop(){
    const {bench}=machineShop(art),{crate}=furnishings(a,kit);
    bench(-4.27,-3.73);
    // Retaining cleats secure rows of spare parts above the left service area.
    for(const y of [1.35,2.21,3.04]){
      const first=a.vertexCount;
      b(0,y,0,2.84,.149,.614,oak,0,hewn(0,Math.round(y*5)));
      for(const s of sides)b(s*1.18,y-.212,0,.102,.46,.464,iron);
      for(let j=-2;j<=2;j++){
        const x=j*.506;
        b(x,y+.332,.015,.449,.473,.459,j%2?olive:0x723724,0,hewn(1,j,true));
        bar(x,y+.416,.262,.46,.067,.055,iron);
        pin(x,y+.364,.284,.077);
      }
      turn(first,-6.32,0,-2.955,pi/2);
      tier(first,2);
    }
    for(const s of sides)crate(4.217+s*.61,.065,-3.67);
    plans();
    let n=a.vertexCount;
    // Wall tool rail and screw vise with sliding jaw.
    b(-4.36,2.16,-4.38,3.5,.23,.219,oak);
    for(let j=0;j<5;j++){
      const x=-5.83+j*.384;
      b(x,1.924,-4.209,.079,.59,.092,j%2?steel:oak,.075*j,hewn(1,j));
      if(j%2)rim(a,x,2.203,-4.2,.119,.064,.09,steel,.009,8);
      else b(x,2.182,-4.209,.309,.158,.16,iron,0,hewn(0,j,true));
    }
    b(-3.72,1.263,-3.1,.579,.156,.475,iron);
    for(const s of sides)b(-3.72+s*.187,1.405,-3.1,.162,.309,.435,steel,0,hewn(1,1,true));
    b(-3.62,1.314,-3.1,.091,.998,.091,brass,pi/2,UNIT.cyl);
    bar(-3.17,1.314,-3.1,.054,.438,.054,iron);
    // Brass priming pump on a transport can, beside two reserve cans.
    for(let i=0;i<3;i++){
      const x=-5.06+i*.33;
      b(x,1.442,-3.54,.306,.489,.233,i===1?0x963224:olive,0,hewn(1,i,true));
      b(x,1.716,-3.54,.124,.101,.124,brass,0,UNIT.cyl);
      if(i===0){
        b(x,1.859,-3.54,.071,.29,.071,steel,0,UNIT.cyl);
        b(x+.087,2.014,-3.54,.396,.067,.069,iron,.18);
      }
    }
    lamp(-5.27,1.525,-3.11,.87);
    tier(n,2);
    // Service trolley with a screw jack and twin trestles.
    n=a.vertexCount;
    for(const y of [.292,.828])b(-5.75,y,2.14,1.38,.16,.87,0x933425,0,hewn(0,2,true));
    for(const s of sides){
      const x=-5.75+s*.554;
      for(const t of sides){
        disc(x,.159,2.14+t*.33,.25,.132,ink);
        bar(x,.652,2.14+t*.33,.095,.919,.095,iron);
        line(x+t*.162,.91,x,1.26,2.13,.087,steel);
      }
      bar(x,1.255,2.13,.22,.08,.198,brass);
    }
    b(-5.75,1.18,2.13,.332,.49,.332,iron,0,UNIT.cyl);
    b(-5.75,1.534,2.13,.147,.271,.147,steel,0,UNIT.cyl);
    b(-5.75,1.688,2.13,.284,.09,.284,brass,0,UNIT.cyl);
    line(-5.75,1.08,-5.38,1.768,2.28,.067,iron);
    tier(n,2);
    n=a.vertexCount;
    for(const s of sides){
      b(s*.62,.848,0,.137,1.71,.315,oak);
      wheel(s*.558,1.023,.233);
    }
    for(const y of [.422,1.616])b(0,y,0,2.5,.171,.389,iron);
    turn(n,-6.29,0,-.37,pi/2);
    tier(n,1);
    // Coupled pinion and main wheel held by the two bearing pedestals.
    n=a.vertexCount;
    b(5.04,.19,4.18,2.46,.274,1.1,oak);
    b(5.04,.374,4.18,2.28,.166,1.03,iron);
    b(5.04,.846,3.984,1.97,.82,.54,olive,0,hewn(0,3,true));
    for(const [x,y,r,t] of [[4.61,1.168,.712,14],[5.553,.89,.403,8]]){
      b(x,.753,4.118,.435,.765,.583,steel,0,hewn(1,3,true));
      disc(x,y,4.257,.426,.843,iron);
      cog(x,y,4.57,r,t);
      disc(x,y,4.797,.189,.183,steel);
    }
    tier(n,1);
    cog(4.624,2.111,-4.267,.719,14);
    cog(-2.264,2.634,-4.372,.592,12);
  }
  return {cog,truck,workshop};
}
