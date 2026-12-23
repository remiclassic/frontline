import { reliefs } from './IronwildReliefs';
import { hewn, turned } from './Heroic';
import { GeoAcc, UNIT } from '../world/Geo';
import { standard } from '../world/CampDetails';
import { loft, ring, tri } from '../render/creatures/Sculpt';
import { finish } from './IronwildArchitecture';
import { architectureKit, ironwildPalette } from './IronwildKit';
const {oak,heart,dark,ink,iron,steel,brass,gold,red}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
export function furnishings(a:GeoAcc,kit:ReturnType<typeof architectureKit>){
  const {b,disc,rod,strap}=kit;
  function crate(x:number,y:number,z:number){
    b(x,y+.332,z,1.01,.612,.778,heart);
    b(x,y+.675,z,1.056,.209,.858,oak,0,hewn(0,2));
    for(const t of sides){
      b(x+t*.383,y+.38,z,.132,.828,.932,iron,0,hewn(1,2,true,true));
      b(x,y+.37+t*.292,z+.391,1.08,.134,.108,oak);
      rod(x+t*.345,y+.133,x,y+.421,z+.411,.099,oak);
      disc(x+t*.383,y+.674,z+.469,.089,.052,gold);
    }
    b(x,y+.581,z+.449,.185,.218,.097,brass);
    standard(a,x,y+.62,z+.48,0,.32,red);
  }
  function shield(x:number,y:number,z:number){
    const kite=(d:number,k:number):[number,number,number][]=>[
      [0,.535],[.408,.37],[.46,.058],[.327,-.272],[0,-.566],
      [-.327,-.272],[-.46,.058],[-.408,.37]
    ].map(([u,v])=>[x+u*k,y+v*k,z+d]);
    loft(a,[kite(-.09,.92),kite(-.026,1),kite(.046,.984)],iron,{capStart:true});
    loft(a,[kite(.046,.984),kite(.101,.925),kite(.112,.806)],gold);
    loft(a,[kite(.112,.806),kite(.12,.65)],red,{capEnd:true});
    for(const [u,v,w] of kite(.119,.891))disc(u,v,w,.061,.057,steel);
    standard(a,x,y+.32,z+.129,0,.46,red);
  }
  function barrel(x:number,z:number,r:number,height:number){
    const section=(u:number,w:number)=>ring('y',[x,.043+height*u,z],r*w,r*w,12);
    const course=[[0,.78],[.092,.853],[.344,.978],[.557,1],[.81,.938],[1,.807]];
    loft(a,course.map(([u,w])=>section(u,w)),(_,n)=>n.x>.44?0x885037:heart,{capEnd:true});
    for(const [u,w] of [[.075,.858],[.455,1],[.895,.91]]){
      turned(a,'y',x,.043+height*u,z,[[-.05,r*w],[-.032,r*w+.026],[.03,r*w+.026],[.049,r*w]],12,iron);
    }
    // Staves share a curved backing. Only expose their front and the two
    // rebated sides, with ends buried in the binding hoops.
    for(let j=0;j<12;j++){
      const ang=j*pi/6;
      const strip=(u:number,w:number)=>[-.255,-.205,.205,.255].map((d,i):[number,number,number]=>{
        const radius=r*w+(i===1||i===2?.027:0);
        return [x+Math.sin(ang+d)*radius,.043+height*u,z+Math.cos(ang+d)*radius];
      });
      for(const [u,v,w,q] of [[.117,.417,.877,.997],[.494,.851,1,.927]]){
        const low=strip(u,w),high=strip(v,q);
        for(let t=0;t<3;t++){
          const tone=t===1?(j%3?oak:0x996444):heart;
          tri(a,low[t],low[t+1],high[t],tone);
          tri(a,high[t],low[t+1],high[t+1],tone);
        }
      }
    }
    b(x,.055+height,z,1.55*r,.024,1.55*r,heart,0,UNIT.cyl);
  }
  function armor(x:number,z:number,c:number){
    b(x,1.52,z,.114,1.56,.118,heart);
    const body=(h:number,r:number,d:number)=>ring('y',[x,h,z],r,d,10);
    loft(a,[body(1.29,.191,.149),body(1.562,.239,.193),body(1.809,.333,.238),
      body(1.986,.248,.195),body(2.02,.159,.149)],c,{capEnd:true});
    b(x,1.815,z+.177,.598,.484,.289,c,0,reliefs.cuirass,0,finish.steel);
    b(x,1.756,z+.317,.143,.155,.057,gold,0,reliefs.socket);
    b(x,1.527,z,.493,.066,.427,dark,0,UNIT.cyl);
    strap(x,1.528,z+.218,.115,.095,.041);
    for(const s of sides){
      turned(a,'y',x+s*.354,1.842,z,[[-.033,.227,.28],[.07,.25,.315],[.185,.207,.257],[.257,.093,.141]],8,c);
      rod(x,1.717,x+s*.244,1.901,z+.202,.079,brass);
      for(let j=0;j<2;j++)b(x+s*(.363+j*.016),1.855-j*.081,z,.397-j*.053,.118,.527-j*.031,j?iron:brass,s*.29,UNIT.cyl);
      b(x+s*.326,1.699,z,.192,.33,.232,iron,s*.143,UNIT.cyl);
      b(x+s*.357,1.513,z,.221,.221,.249,c,-s*.172,UNIT.ico);
      b(x+s*.133,1.135,z,.214,.398,.27,iron,0,UNIT.cyl6);
      b(x+s*.133,.995,z+.049,.233,.152,.373,dark);
      rod(x,1.63,x+s*.256,1.78,z+.21,.044,brass);
    }
    for(let j=0;j<3;j++)b(x,1.26+j*.113,z,.565-j*.035,.148,.46,j?iron:brass,0,UNIT.cyl);
    loft(a,[body(2.046,.187,.179),body(2.331,.222,.206),body(2.437,.156,.156),
      body(2.5,.048,.049)],c,{capEnd:true});
    b(x,2.331,z,.466,.04,.439,brass,0,UNIT.cyl);
    b(x,2.227,z+.185,.347,.09,.075,ink);
    b(x,2.222,z+.172,.423,.326,.159,c,0,reliefs.visor,0,finish.steel);
    b(x,2.191,z+.259,.058,.201,.052,brass,0,reliefs.blade);
  }
  return {crate,shield,barrel,armor};
}
