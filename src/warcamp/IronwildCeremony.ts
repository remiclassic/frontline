import {GeoAcc,UNIT} from '../world/Geo';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {Architecture,finish} from './IronwildArchitecture';
import {turned} from './Heroic';
import {furnishings} from './IronwildProps';
import {reliefs} from './IronwildReliefs';

const {ink,heart,gold,brass,red,iron,lit,hot}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
type Kit=ReturnType<typeof architectureKit>;

// All profiles append to the caller's district, including the metalwork.
export function ceremony(a:GeoAcc,kit:Kit){
  const {b,rod,disc,stone}=kit;
  const {shield}=furnishings(a,kit);
  function laurel(x:number,y:number,z:number,k:number){
    for(const s of sides)for(let j=0;j<6;j++){
      const t=j*.21,u=x+s*k*Math.sin(t),v=y+k*(1-Math.cos(t));
      rod(u,v,x+s*k*Math.sin(t+.23),y+k*(1-Math.cos(t+.23)),z,.032*k,gold);
      for(const h of sides){
        const angle=t+.63*h;
        b(u+s*k*.132*Math.cos(angle),v+k*.132*Math.sin(angle),z+.012,.29*k,.101*k,.05*k,
          h>0?gold:0xffcd65,s*angle,UNIT.ico,0,finish.brass);
      }
    }
  }
  function display(j:number){
    const metal=[gold,0xc5cedb,0xcb794b][j],shadow=[brass,iron,0x803e2c][j];
    stone(0,.17,0,1.24,.25,1.24,j);
    b(0,.73,0,1.06,.96,1.06,heart);
    for(const s of sides)for(const t of sides)b(.49*s,.745,.49*t,.119,.947,.119,brass);
    b(0,.762,.537,.87,.694,.073,ink);
    b(0,.762,.581,.686,.446,.057,brass);
    for(const s of sides)rod(s*.062,.75,s*.146,.878,.636,.046,red);
    b(0,.762,.612,.612,.373,.033,shadow);
    disc(0,.76,.651,.243,.064,metal);
    for(const s of sides)for(const h of sides)disc(s*.245,.762+h*.117,.647,.044,.038,gold);
    for(const h of [.322,1.133])b(0,h,0,1.156,.081,1.156,gold);
    stone(0,1.248,0,1.249,.153,1.249,9+j);
    const first=a.vertexCount;
    const spin=(points:number[][],c:number)=>turned(a,'y',0,1.33,0,points,12,c);
    spin([[0,.32],[.06,.342],[.106,.291],[.157,.208]],ink);
    spin([[.109,.244],[.161,.254],[.208,.131],[.292,.084],[.359,.123],[.415,.092]],metal);
    const lip=[.39,.335,.257][j],top=[.975,.841,.946][j];
    spin([[.367,.097],[.422,.196],[.502,j===1?.31:.24],[top-.122,lip*.91],[top,lip],[top+.041,lip],
      [top+.042,lip-.041],[top-.039,lip-.063],[.524,.143]],metal);
    spin([[top-.069,lip],[top-.047,lip+.019],[top-.012,lip+.01]],shadow);
    for(const s of sides){
      const pts=[[lip*.82,top-.125],[lip+.099,top-.048],[lip+.178,top-.11],[lip+.117,.609],[.175,.46]];
      for(let i=1;i<pts.length;i++)rod(s*pts[i-1][0],1.33+pts[i-1][1],s*pts[i][0],1.33+pts[i][1],0,.059,metal);
    }
    disc(0,1.33+top-.206,lip*.868,.191,.058,shadow);
    b(0,1.33+top-.207,lip*.868+.045,.088,.109,.039,gold,pi/4);
    if(a instanceof Architecture)a.tierSince(first,0);
  }
  function brazier(x:number,z:number){
    turned(a,'y',x,.08,z,[[0,.35],[.136,.35],[.2,.26],[.74,.192],[.83,.29],[.9,.193],[1,.29],[1.19,.437],[1.25,.431]],8,iron);
    for(const [h,r] of [[.27,.289],[.913,.298],[1.327,.443]])turned(a,'y',x,h,z,[[-.036,r],[.028,r],[.052,r*.934]],8,gold);
    for(let i=-2;i<=2;i++){
      const u=x+i*.131,h=i===0?.71:.34+.166*Math.cos(i*4);
      b(u,1.311+h*.33,z,.24,h,.243,hot,-i*.194,UNIT.ico);
      b(u,1.343+h*.32,z+.086,.148,h*.75,.138,lit,-i*.137,UNIT.cone);
    }
  }
  // A cast wolf in the camp cuirass, with a raised sword and a heater shield.
  function champion(){
    const bronze=0xba7339,light=0xffc768;
    for(let i=0;i<3;i++)stone(0,.185+.218*i,0,2.22-i*.269,.237,1.28-i*.107,i+8);
    b(0,.981,0,1.49,.61,.99,ink);
    laurel(0,.803,.532,.413);
    b(0,1.306,0,1.75,.12,1.093,gold);
    turned(a,'y',0,1.373,0,[[0,.73],[.127,.649],[.19,.548]],10,bronze);
    for(const s of sides){
      const x=s*.25;
      b(x,1.635,.071,.286,.224,.442,bronze,0,UNIT.ico);
      turned(a,'y',x,1.719,0,[[-.087,.1],[.089,.117],[.314,.16],[.39,.112],[.676,.183]],7,gold);
      b(x,2.067,.127,.246,.268,.16,light,0,reliefs.socket);
      b(s*.449,2.919,0,.487,.386,.555,gold,-s*.224,UNIT.ico);
      b(s*.447,2.964,.04,.443,.274,.533,light,-s*.224,UNIT.ico);
    }
    turned(a,'y',0,2.343,0,[[-.18,.476,.34],[.13,.31,.211],[.52,.458,.274],[.697,.263,.207]],9,bronze);
    b(0,2.764,.155,.849,.623,.372,gold,0,reliefs.cuirass,0,finish.brass);
    for(const s of sides){
      rod(s*.341,2.932,0,2.74,.362,.038,light);
      rod(s*.212,2.668,0,2.567,.32,.052,bronze);
      b(s*.218,2.287,.209,.211,.303,.108,gold,s*.128,UNIT.ico);
    }
    b(0,2.798,.39,.181,.216,.062,light,pi/4);
    b(0,2.428,.225,.645,.103,.111,ink);
    b(0,2.43,.301,.153,.168,.071,gold,0,reliefs.socket);
    b(0,3.289,0,.619,.641,.547,gold,0,UNIT.ico);
    for(const s of sides){
      b(s*.208,3.55,-.031,.218,.388,.19,gold,-s*.203,UNIT.cone);
      b(s*.134,3.317,.228,.137,.058,.071,ink,s*.295,UNIT.ico);
      b(s*.155,3.388,.224,.238,.083,.103,light,s*.299,UNIT.ico);
      b(s*.231,3.19,.085,.19,.392,.224,bronze,s*.382,UNIT.ico);
    }
    b(0,3.202,.247,.341,.222,.341,light,0,UNIT.ico);
    b(0,3.248,.389,.143,.095,.099,ink,0,UNIT.ico);
    rod(-.435,2.898,-.693,3.197,0,.219,bronze);
    rod(-.694,3.155,-.773,3.561,0,.187,gold);
    b(-.778,3.539,0,.246,.256,.236,light,0,UNIT.ico);
    rod(-.821,3.277,-.72,3.918,.014,.113,bronze);
    b(-.82,3.303,0,.142,.142,.142,light,0,UNIT.ico);
    rod(-1.038,3.846,-.455,3.751,0,.082,gold);
    b(-.637,4.306,0,.203,1.205,.111,light,-.19,UNIT.ico);
    rod(.423,2.879,.672,2.568,0,.227,bronze);
    shield(.663,2.544,.238);
  }
  return {display,brazier,champion,laurel};
}
