import { quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { Frame } from './CampDetails';
import { FINISH } from './Finishes';
import { type GeoAcc, UNIT } from './Geo';

export type Trade='mill'|'medic'|'fruit'|'inn';
const sides=[-1,1], [wood,oak,honey]=FINISH.timber, [,,gold]=FINISH.brass;

export function shopPoint(f:Frame,x:number,y:number,z:number):V3 {
  const [u,v]=f.w(x,z);
  return [u,y+f.y0,v];
}

/** Chamfered shop signs are solid pieces of the district or house mesh.
 * The raised icons are cut from flat brass sheet, with no text texture. */
export function guildSign(f:Frame,a:GeoAcc,x:number,y:number,z:number,side:number,
  size:number,enamel:number,trade:Trade) {
  const p=(u:number,h:number,d:number)=>shopPoint(f,x+size*side*u,y+size*h,z+size*side*d);
  const panel=(scale:number,d:number,c:number)=>{
    const rim=[[-.84,-.34],[.84,-.34],[.993,-.184],[.993,.184],[.84,.34],[.461,.34],
      [0,.552],[-.461,.34],[-.84,.34],[-.993,.184],[-.993,-.184]];
    const edge=(i:number,v:number)=>p(rim[i][0]*scale,rim[i][1]*scale,v);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      tri(a,p(0,0,d),edge(i,d),edge(j,d),c);
      if(scale===1) {
        quad(a,edge(i,0),edge(j,0),edge(j,d),edge(i,d),wood);
        tri(a,p(0,0,0),edge(j,0),edge(i,0),wood);
      }
    }
  };
  panel(1,.096,gold);
  panel(.921,.102,enamel);
  const cut=(x:number,y:number,u:number,v:number,h:number,k:number,c:number=gold)=>{
    const b=p(u,v,.114),d=p(h,k,.114),flip=(u-x)*(k-y)<(h-x)*(v-y);
    tri(a,p(x,y,.114),flip?d:b,flip?b:d,c);
  };
  for(const t of sides) {
    cut(t*.351,.059,t*.828,.007,t*.423,-.009);
    cut(t*.351,-.093,t*.644,-.06,t*.37,-.05);
    cut(t*.69,.092,t*.627,.147,t*.69,.204);
    cut(t*.69,.092,t*.747,.147,t*.69,.204);
    if(trade==='mill') {
      for(let j=0;j<3;j++) {
        const h=j*.123-.207;
        cut(0,h,t*.031,h+.105,t*.207,h+.172);
        cut(0,h,t*.207,h+.172,t*.112,h+.033);
      }
      cut(0,.184,t*.06,.243,0,.373);
    } else if(trade==='medic') {
      cut(0,.092,t*.26,.092,t*.11,-.073);
      cut(0,.092,0,-.196,t*.11,-.073);
      cut(0,-.103,t*.173,-.21,0,-.21);
      cut(0,.134,t*.113,.266,t*.212,.279);
      cut(0,.134,t*.15,.149,t*.212,.279);
    } else if(trade==='fruit') {
      cut(0,.161,t*.235,.117,t*.181,-.117);
      cut(0,.161,0,-.196,t*.181,-.117);
      cut(0,.204,t*.217,.317,t*.152,.193);
    } else {
      cut(0,.177,t*.178,.177,t*.143,-.164);
      cut(0,.177,0,-.164,t*.143,-.164);
      cut(0,.232,t*.174,.232,t*.127,.341,FINISH.canvas[2]);
    }
  }
}

/** Display trays are mounted above the existing front row of produce.
 * The shelf and feet stay inside the counter and never extend the hull. */
export function displayShelf(f:Frame,a:GeoAcc,yaw:number,side:number,trade:Trade,cloth:number) {
  const z=-side*.34;
  f.box(0,1.253,z,2.821,.084,.446,oak,false);
  f.box(0,1.298,z+side*.214,2.89,.107,.059,honey,false);
  for(const t of sides) {
    f.box(t*1.313,.965,z,.104,.324,.296,wood,false);
    f.box(t*1.612,1.989,side*.534,.188,.111,.203,gold,false);
    f.box(t*1.609,.077,side*.531,.203,.196,.214,honey,false);
  }
  for(let j=-3;j<=3;j++) {
    const u=j*.371;
    if(trade==='medic'||trade==='inn') {
      const col=trade==='inn'?(j%2?0x864226:0x9f5d2b):(j%2?0x258c80:0x6c4b72);
      const h=j%2?.343:.449;
      f.cyl(u,1.331,z,.112,h,col,false);
      f.cyl(u,1.329+h,z,.067,.142,honey,false);
      f.cyl(u,1.416,z,.118,.131,FINISH.canvas[1],false);
    } else {
      const bread=trade==='mill';
      const c=bread?(j%2?0xf1aa4f:0xc68336):j%2?0xdf5526:0xd29c26;
      a.prim(UNIT.ico,...shopPoint(f,u,1.453,z),.396,bread?.262:.38,.435,c,0,yaw);
      if(bread)for(const t of sides) {
        a.box(...shopPoint(f,u+t*.06,1.539,z),.037,.048,.24,FINISH.canvas[1],0,yaw+.37);
      } else a.prim(UNIT.ico,...shopPoint(f,u+.034,1.618,z),.14,.058,.138,FINISH.fern[1],0,yaw,.47);
    }
  }
  f.box(0,.394,side*.689,1.006,.486,.043,cloth,false);
  f.box(0,.444,side*.718,1.027,.05,.021,gold,false);
  guildSign(f,a,0,3.047,side*.363,side,.837,wood,trade);
  f.box(0,3.026,side*.23,.136,.15,.387,oak,false);
}
