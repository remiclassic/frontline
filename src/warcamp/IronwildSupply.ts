import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {standard} from '../world/CampDetails';
import {hewn,turned} from './Heroic';
import {architectureKit,ironwildPalette} from './IronwildKit';
import {Architecture,cutBlock,finish} from './IronwildArchitecture';
import {loft,ring,transformSince,type V3} from '../render/creatures/Sculpt';

const {oak,heart,dark,brass,gold,iron,steel,red}=ironwildPalette;
const sides=[-1,1],pi=Math.PI,hide=0x502d27,linen=0xd8ae73;

export function supplyKit(a:GeoAcc,kit:ReturnType<typeof architectureKit>){
  const {b,disc,rod}=kit;
  function loop(x:number,y:number,z:number,r:number,t:number,c:number,squash=1){
    const pts=Array.from({length:12},(_,i)=>{
      const q=i*pi/6;
      return ring('x',[0,0,0],t,t,5).map(([,u,v]):V3=>
        [x+Math.sin(q)*(r+u),y+Math.cos(q)*(r+u)*squash,z+v]);
    });
    loft(a,[...pts,pts[0]],c);
  }
  // Hollow chest with a barrel-vaulted lid, rotating around the rear hinges.
  function chest(x:number,y:number,z:number,open=false){
    const floor=y+.058;
    b(x,floor,z,1.25,.112,.763,dark);
    for(const t of sides){
      b(x+t*.558,y+.285,z,.107,.491,.742,heart);
      for(let j=0;j<3;j++)b(x,y+.151+j*.147,z+t*.345,1.208,.142,.086,j===1?heart:oak);
      for(const s of sides){
        b(x+s*.539,y+.285,z+t*.359,.164,.526,.119,brass,0,hewn(1,s,true,true));
        for(const h of [.143,.437])disc(x+s*.54,y+h,z+t*.423,.055,.039,iron);
      }
      b(x,y+.501,z+t*.368,1.297,.086,.107,iron);
      b(x+t*.396,y+.515,z-.423,.196,.093,.115,brass);
      const first=a.vertexCount;
      loop(0,0,0,.131,.026,brass,.598);
      transformSince(a,first,new T.Matrix4().makeRotationY(t*pi/2).setPosition(x+t*.633,y+.262,z));
    }
    const lid=a.vertexCount;
    const section=(u:number,k:number)=>Array.from({length:9},(_,j):V3=>{
      const q=j*pi/8;
      return [u,.229*k*Math.sin(q),.396+.404*k*Math.cos(q)];
    });
    loft(a,[section(-.629,.907),section(-.561,1),section(.561,1),section(.629,.907)],0x813f2e,{capStart:true,capEnd:true});
    for(const s of sides)for(const u of [.328,.561])
      loft(a,[section(s*u-.053,1.036),section(s*u+.053,1.036)],u>.5?gold:iron);
    b(0,.022,.783,1.277,.068,.075,brass);
    transformSince(a,lid,new T.Matrix4().makeRotationX(open?-1.203:0).setPosition(x,y+.523,z-.396));
    b(x,y+.385,z+.431,.237,.231,.063,brass,0,hewn(1,0,true,true));
    disc(x,y+.398,z+.481,.126,.057,iron);
    b(x,y+.362,z+.511,.035,.068,.015,dark);
    standard(a,x-.314,y+.45,z+.416,0,.21,red);
    if(open)for(let j=-1;j<=1;j++)b(x+j*.306,y+.42,z,.292,.221,.537,j?0x354d61:red,0,cutBlock(4+j),0,finish.cloth);
  }

  function sack(x:number,y:number,z:number){
    const first=a.vertexCount;
    loft(a,[[0,.178],[.082,.258],[.243,.279],[.419,.204],[.492,.069],[.577,.145]].map(([h,r],i)=>
      ring('y',[x+.032*Math.sin(i*1.5),y+h,z],r,r*.822,9,{rot:.117*i})),linen,{capStart:true,capEnd:true});
    if(a instanceof Architecture)a.weave(first,x,y);
    b(x-.013,y+.491,z,.207,.059,.191,hide,.086,UNIT.cyl);
    disc(x+.03,y+.458,z+.106,.071,.081,brass);
  }
  function bedroll(x:number,y:number,z:number,c:number){
    turned(a,'x',x,y+.159,z,[[-.421,.129],[-.358,.173],[-.173,.152],[0,.176],[.192,.154],[.357,.17],[.428,.12]],10,c);
    for(const t of sides){
      b(x+t*.218,y+.16,z,.331,.073,.323,hide,pi/2,UNIT.cyl);
      b(x+t*.218,y+.161,z+.167,.072,.074,.028,brass);
    }
  }
  function pack(x:number,y:number,z:number){
    b(x,y+.321,z,.648,.613,.391,0x475543,0,cutBlock(7),0,finish.cloth);
    b(x,y+.481,z+.175,.609,.23,.119,hide,0,cutBlock(6));
    for(const t of sides){
      b(x+t*.153,y+.209,z+.216,.259,.246,.164,0x885239,0,cutBlock(9),0,finish.leather);
      b(x+t*.161,y+.394,z+.263,.062,.353,.046,hide);
      b(x+t*.161,y+.354,z+.297,.094,.059,.032,brass);
      b(x+t*.339,y+.24,z,.137,.328,.261,hide,0,cutBlock(5));
    }
    bedroll(x,y+.609,z,0x723443);
  }
  function rope(x:number,y:number,z:number){
    for(let j=0;j<4;j++)loop(x+j*.023,y+.014*Math.sin(j),z+.019*j,.152+.011*j,.022,j%2?0xce873e:0xe1a353,1.52);
    b(x,y+.238,z+.035,.109,.182,.147,hide);
    rod(x+.128,y+.172,x+.227,y-.283,z+.042,.037,linen);
  }
  function flask(x:number,y:number,z:number){
    turned(a,'y',x,y,z,[[0,.093],[.04,.147],[.201,.162],[.274,.072],[.337,.057]],9,0x44716e);
    b(x,y+.154,z,.331,.062,.331,hide,0,UNIT.cyl);
    b(x,y+.355,z,.143,.075,.143,brass,0,UNIT.cyl);
  }
  function ledger(x:number,y:number,z:number){
    for(const s of sides){
      b(x+s*.171,y+.042,z,.353,.049,.448,hide,s*.147);
      b(x+s*.171,y+.077,z,.324,.047,.417,0xffdda1,s*.147);
      for(let i=0;i<5;i++)b(x+s*.167,y+.106,z+.061*i-.129,i===4?.117:.233,.012,.013,heart,s*.147);
    }
    b(x,y+.104,z+.118,.027,.021,.311,red);
  }
  function scrolls(x:number,y:number,z:number){
    for(let j=0;j<3;j++){
      const h=y+.079+(j===2?.134:0),v=z+(j===2?0:j*.169-.084);
      b(x,h,v,.161,.704,.161,0xffdda1,pi/2,UNIT.cyl);
      b(x-.075,h,v,.17,.056,.17,red,pi/2,UNIT.cyl);
      for(const s of sides)b(x+s*.353,h,v,.085,.01,.085,0x915528,pi/2,UNIT.cyl);
    }
  }
  function counter(x:number,z:number,right:boolean){
    const width=right?3.18:3.434;
    b(x,.479,z,width,.834,1.075,heart);
    for(let j=0;j<9;j++)b(x+(j-4)*width/9,.463,z+.549,width/9-.009,.694,.093,j%2?oak:0x714536);
    for(const t of sides){
      b(x,.471+t*.352,z+.606,width+.074,.133,.124,heart,0,hewn(0,t));
      for(const u of sides){
        const v=x+u*(width/2-.063);
        b(v,.452,z+t*.531,.192,.961,.224,oak,0,hewn(1,u));
        for(const h of [.101,.853]){
          b(v,h,z+t*.546,.258,.171,.259,right?brass:iron,0,hewn(1,0,true,true));
          disc(v,h,z+t*.695,.081,.068,gold);
        }
      }
      if(right)rod(x+t*.256,.167,x+t*1.422,.784,z+.648,.128,oak);
      else for(const h of [.319,.627]){
        const u=x+t*.743;
        b(u,h,z+.612,1.211,.257,.059,dark);
        b(u,h,z+.654,1.136,.217,.041,oak);
        disc(u,h,z+.701,.09,.056,brass);
      }
    }
    for(let j=-1;j<=1;j++)b(x,.941,z+j*.426,width+.112,.14,.434,oak,0,hewn(0,j));
    b(x,.866,z+.658,width,.111,.088,right?brass:iron);
    for(const t of sides)b(x+t*1.097,.862,z+.711,.079,.094,.031,steel);
  }
  return {chest,sack,bedroll,pack,rope,flask,ledger,scrolls,counter};
}
