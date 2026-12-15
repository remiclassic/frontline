import {loft,type V3} from '../render/creatures/Sculpt';
import {MAT_METAL} from './Colliders';
import {snowBank} from './FrostfallStreetArt';
import {Art,type StreetSheet} from './FrostSceneArt';
import type {FrostWorks} from './FrostfallWorks';
import {UNIT} from './Geo';

const signs=[-1,1];
const iron=0x44464b,rust=0x784638,ochre=0xb78039,brass=0xb68445,ink=0x1d2732,steel=0x89887d;
const ivory=0xe1cf9f,snow=0xe0eef6,red=0xaf4831,glass=0x304050;

/** The interurban cars still have their line numbers, folding access
 * doors, twin trolley shoes and a roof buried in wind-packed snow. */
function interurban(city:FrostWorks,sheet:StreetSheet,x:number,z:number,yaw:number,variant:number){
  const {col,nav}=city,a=city.acc(x,z),f=sheet.at(x,z);
  const c=Math.cos(yaw),s=Math.sin(yaw),w=1.27,d=5.18;
  function p(u:number,y:number,v:number):V3{return [x+u*c+v*s,8+y,z+v*c-u*s];}
  const beam=(u:number,y:number,v:number,b:number,h:number,l:number,color:number,slope=0)=>
    a.box(...p(u,y,v),b,h,l,color,slope,yaw);
  const shell=(y:number,u:number,v:number):V3[]=>{
    const r=Math.min(.34,u*.27);
    return [p(-u+r,y,-v),p(u-r,y,-v),p(u,y,-v+r),p(u,y,v-r),
      p(u-r,y,v),p(-u+r,y,v),p(-u,y,v-r),p(-u,y,-v+r)];
  };
  const paint=variant===2?0x983e32:ochre;
  loft(a,[shell(.35,w-.1,d-.21),shell(.57,w,d),shell(1.53,w,d),shell(2.9,w,d),
    shell(3.05,w-.075,d-.09),shell(3.23,w-.31,d-.31)],
    q=>q.y>10.92?iron:q.y>9.56?paint:q.y<8.57?ink:paint,{capEnd:true,capStart:true});
  beam(0,.309,0,2.12,.511,9.58,ink);
  for(const side of signs){
    const u=w*side;
    beam(u,1.4,0,.098,.11,9.72,ivory);
    beam(u,2.93,0,.13,.15,9.77,iron);
    // A wooden folding door below the overhead conductors.
    const door=side*3.08;
    beam(u,1.65,door,.079,2.41,1.63,rust);
    beam(side*(w+.11),.46,door,.26,.17,1.72,iron);
    for(const t of signs){
      beam(u+side*.064,1.63,door+t*.37,.068,2.24,.65,0x936142);
      beam(u+side*.106,2.08,door+t*.37,.05,1.06,.51,ink);
      beam(u+side*.146,1.28,door+t*.19,.049,.42,.068,brass);
      const wheel=t*3.49;
      a.prim(UNIT.cyl,...p(u*.91,.47,wheel),1.04,.39,1.04,ink,0,yaw,Math.PI/2);
      a.prim(UNIT.cyl6,...p(u*1.082,.47,wheel),.62,.082,.62,steel,0,yaw,Math.PI/2);
      a.prim(UNIT.cyl6,...p(u*1.128,.47,wheel),.31,.11,.31,iron,0,yaw,Math.PI/2);
    }
    for(let i=0;i<9;i++){
      const v=(i-4)*1.069;
      if(Math.abs(v-door)<.95)continue;
      beam(u,2.156,v,.072,1.31,1.006,glass);
      beam(u+side*.048,2.52,v,.042,.066,1.03,ink);
      const panel=(tile:Art,b:number,h:number,off:number)=>
        f.quad(tile,p(u*1.042,h,v+off),p(u*1.042,h,v-off),p(u*1.042,b,v-off),p(u*1.042,b,v+off),1,1.24);
      if(i===0||i===4||i===8||(i+variant)%3===1)panel(Art.Glass,1.53,2.79,.494);
      else f.quad(Art.Glass,p(u*1.042,2.79,v+.494),p(u*1.042,2.79,v-.494),
        p(u*1.042,1.53,v-.494),p(u*1.042,1.53,v+.494),1,.81,.025,0,.46,1);
      panel(variant===2?Art.Rust:Art.Ochre,.566,1.354,.537);
      if((i+variant)%4===0){
        f.quad(Art.Ice,p(u*1.064,3.009,v+.54),p(u*1.064,3.009,v-.54),
          p(u*1.064,2.58,v-.54),p(u*1.064,2.58,v+.54),2);
      }
    }
    const front=side*d;
    beam(0,1.43,front,1.94,.075,.13,ivory);
    beam(0,.485,front,2.36,.22,.31,iron);
    beam(0,.248,front-.08*side,2.08,.25,.21,ink);
    beam(0,.421,front+.17*side,.54,.23,.31,ink);
    const end=(tile:Art,u:number,y:number,b:number,h:number,offset:number,bri=1.12)=>{
      const v=front+side*offset;
      f.quad(tile,p(u-side*b*.5,y+h*.5,v),p(u+side*b*.5,y+h*.5,v),
        p(u+side*b*.5,y-h*.5,v),p(u-side*b*.5,y-h*.5,v),1,bri);
    };
    end(Art.Ochre,0,.99,1.84,.81,.015);
    end(Art.Grate,0,1.01,.82,.37,.04);
    end(Art.Rust,0,.485,2.34,.211,.161);
    end(Art.Grate,0,.241,2.05,.225,.059);
    for(const t of signs)beam(t*.849,.271,front+.055*side,.15,.37,.14,iron);
    beam(0,2.98,front,1.78,.48,.28,ink);
    end(Art.Route,0,2.98,1.67,.395,.158,1.83);
    beam(0,3.25,front,1.86,.11,.38,snow);
    for(const t of signs){
      const u=t*.475;
      beam(u,2.119,front,.883,1.182,.064,glass);
      if(t>0)end(Art.Glass,u,2.12,.866,1.19,.047);
      else f.quad(Art.Glass,p(u+side*.43,2.704,front+side*.047),p(u-side*.43,2.704,front+side*.047),
        p(u-side*.43,1.536,front+side*.047),p(u+side*.43,1.536,front+side*.047),1,1.52,.031,0,.52,1);
      beam(u,1.74,front+side*.081,.625,.041,.069,ink);
      beam(u-.27*t,1.64,front+side*.089,.051,.23,.056,steel);
      a.prim(UNIT.cyl6,...p(t*.731,1.047,front),.421,.22,.421,iron,Math.PI/2,yaw);
      a.prim(UNIT.cyl6,...p(t*.731,1.047,front+side*.131),.29,.057,.29,side===1?ivory:red,Math.PI/2,yaw);
    }
    const root=p(side*.4,3.42,0);
    beam(side*.4,3.42,0,.21,.35,2.43,iron);
    for(const t of signs){
      const v=t*.51;
      beam(side*.4,3.891,v,.089,.106,1.393,ink,t*.726);
    }
    beam(side*.4,4.29,0,.14,.124,.79,rust);
    const drift=p(u,0,side*3.05);
    snowBank(a,drift[0],8.037,drift[2],1.43,4.86,.415,yaw);
    const lip=p(u*.7,.02,side*5.14);
    snowBank(a,lip[0],8.019,lip[2],1.67,1.39,.344,yaw);
    snowBank(a,root[0],11.168,root[2]+.08,1.39,8.4,.23,yaw);
  }
  beam(0,4.42,0,1.95,.133,.19,iron);
  snowBank(a,x,11.12,z,2.73,10.21,.354,yaw);
  col.addBox(x,z,w+.09,d+.09,yaw,8,11.38,MAT_METAL);
  nav.blockRect(x,z,w+.09,d+.09,yaw,false);
}

export function tramCars(city:FrostWorks,sheet:StreetSheet){
  // The center lanes remain open. Stop short of both metro approaches
  // and leave the blind corners by Mercy Ward and Tallow Mansions clear.
  interurban(city,sheet,-8.34,-74.15,-.019,0);
  interurban(city,sheet,16.74,55.32,Math.PI/2+.014,1);
  interurban(city,sheet,-45.16,-161.7,.062,2);
  interurban(city,sheet,-249.5,25,-.015,3);
}
