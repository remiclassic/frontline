import { Color } from 'three/webgpu';
import { loft, plate, ring, type V3 } from '../render/creatures/Sculpt';
import { UNIT, type GeoAcc } from './Geo';
import { MAT_METAL, MAT_WOOD } from './Colliders';
import type { FrostWorks } from './FrostfallWorks';
import { hollowTraffic } from './HollowTraffic';
import { hollowMarket } from './HollowMarket';
import { buildStreetFinish, Finish, finish, hangingLamp, winterElm, winterSpruce } from './FrostfallStreetArt';

const iron=0x435263,ink=0x242d3d,copper=0xa75a30,teal=0x3b756f,gilt=0xe5a245,ice=0xe0eafa;
const signs=[-1,1],lantern=new Color(2.95,1.41,.33);
const frost=0xc3d6e9,red=0xac422f,wood=0x734632,slate=0x718397;
const stop=new Color(3.18,.23,.06);

// Rounded windward shoulder, then a sharp crest blown away from the wall.
function drift(a:GeoAcc,x:number,z:number,w:number,d:number,h:number){
  const sections=[[0,-.08,1],[.11,h*.53,.82],[.18,h*.91,.44]];
  loft(a,sections.map(([k,y,r])=>ring('y',[x+w*k,8+y,z-d*k],w*r,d*r,9,
    {jitter:.25,seed:Math.round(z+173*x),lift:i=>Math.sin(i*5+x)*.061})),
    (_,n)=>n.y>.49?ice:frost,{capEnd:[x+w*.24,8+h,z-d*.11]});
}

/** The old cast columns carry power on one side of an intersection, a
 * signal on the other. Bent finials mark the last stretch of the line. */
function junction({col,acc,random}:FrostWorks,x:number,z:number){
  const a=acc(x,z),arm=7.87;
  const h=(i:number)=>14.93-.95*(1-(i/4)**2);
  // The last signal has lost its overhead wire. Preserve the clock sightline.
  if(x!==100 || z!==-242)for(let i=-4;i<4;i++){
    const dy=h(i+1)-h(i),dx=arm/4;
    a.box(x+(i+.5)*dx,h(i)+dy/2,z,Math.hypot(dx,dy)+.013,.071,.072,ink,0,0,Math.atan2(dy,dx));
  }
  for(const s of signs){
    const u=x+s*arm;
    col.addCyl(u,z,.22,8,15.14,MAT_METAL);
    const shape=[[8,.36],[8.37,.37],[8.45,.29],[9.37,.22],[9.51,.13],[14.42,.11],[14.61,.25],[14.79,.17]];
    loft(a,shape.map(([y,r])=>ring('y',[u,y,z],r,r,6)),p=>p.y>14.5||p.y<8.41?teal:ink);
    a.prim(UNIT.cyl6,u,15.04,z,.57,.76,.57,s<0&&random()<.35?slate:lantern);
    a.prim(UNIT.cone,u,15.66,z,.94,.61,.94,teal);
    a.box(u,12.87,z,.32,.18,.32,gilt);
    if(s===1){
      a.box(u-2.07,13.74,z,4.39,.19,.22,iron);
      a.box(u-.98,13.16,z,2.24,.14,.17,iron,0,0,-.49);
      a.box(u-3.41,13,z,.68,1.61,.52,ink);
      a.box(u-3.41,13.83,z,.77,.12,.69,ice);
      for(let j=-1;j<=1;j++){
        a.prim(UNIT.cyl,u-3.41,13+j*.47,z,.36,.68,.36,j===1?stop:j?teal:copper,Math.PI/2);
      }
    }else{
      a.box(u+.86,14.48,z,1.99,.13,.12,ink);
      hangingLamp(a,u+1.64,14.48,z,.74);
      a.box(u+.37,12.31,z,2.21,.68,.15,teal);
      for(const j of signs)a.box(u+1,12.31+j*.09,z,.41,.107,.24,ice,0,0,-j*.61);
      a.box(u+.41,12.31,z,.95,.089,.23,ice);
    }
    drift(a,u,z,1.31+random(),1.27+random(),.59+random()*.43);
  }
}

/** A curved, pressed-metal roof and torn route diagram. The bench doubles
 * as a landing for the frosted row of lost property. */
function shelter(city:FrostWorks,x:number,z:number,damaged:boolean){
  const {world,nav,acc}=city;
  const a=acc(x,z),paint=damaged?red:teal;
  const roof=(front:number):V3[]=>{
    const points:V3[]=[];
    for(let i=0;i<=8;i++){
      const t=Math.PI*(i/8-.5);
      points.push([x+3.7*front,10.93+.89*Math.cos(t)-(damaged?.46*(1+front):0),z+1.89*Math.sin(t)]);
    }
    return points;
  };
  const left=roof(-1),right=roof(1);
  for(let i=0;i<8;i++)plate(a,[left[i],left[i+1],right[i+1],right[i]],[0,1,0],.17,
    i>0&&i<7?ice:paint,ink,paint);
  for(const s of signs){
    const u=x+s*3.28,h=damaged&&s>0?2.24:3.18;
    world.box(u,8,z-.95,.18,h,.18,0,iron,true,MAT_METAL);
    a.box(u,8+h-.19,z,.19,.23,3.16,ink);
    for(const t of signs)a.box(u,8+h-.78,z+t*.62,.14,1.66,.14,iron,-.74*t);
  }
  world.box(x,8,z-1,6.46,1.28,.18,0,paint,true,MAT_METAL);
  const v=z-.896;
  finish(city,damaged?Finish.Brick:Finish.Bus,[x-3.21,9.25,v],[x+3.21,9.25,v],[x+3.21,8.04,v],[x-3.21,8.04,v]);
  for(const t of signs){
    const u=x+2.2*t;
    finish(city,t===1?Finish.Transit:Finish.Freight,[u+.8,10.91,z-1.12],[u-.8,10.91,z-1.12],[u-.8,9.11,z-1.12],[u+.8,9.11,z-1.12]);
  }
  if(!damaged)hangingLamp(a,x,11.72,z,.68);
  nav.blockRect(x,z-.59,3.28,.69,0,false);
  world.box(x,8.43,z-.26,5.52,.19,.77,0,wood,true,MAT_WOOD);
  for(const s of signs){
    a.box(x+s*1.88,8.25,z-.26,.27,.5,.71,iron);
    a.box(x+s*2.42,8.75,z-.39,.11,.12,1.26,iron);
    const u=x+s*2.19;
    a.box(u,10,z-1,1.7,1.89,.21,ink);
    a.box(u,10,z-.87,1.51,1.72,.06,0xc9b7a1);
    for(let i=0;i<5;i++)a.box(u+s*(i%2)*.12,9.49+.21*i,z-.82,1.07,.073,.05,i===3?red:teal,0,0,i%2?0:-s*.23);
    drift(a,x+3.12*s,z-.6,1.91,1.18,.76);
  }
  for(let i=-1;i<=1;i++){
    const u=x+i*.97,h=.47+.26*(i+1);
    a.box(u,8.62+h/2,z-.29,.88,h,.61,i===0?red:i===1?teal:copper);
    a.box(u,8.64+h,z-.29,.29,.12,.14,ink);
    for(const s of signs)a.box(u+.23*s,8.62+h/2,z-.29,.06,h+.02,.64,gilt);
  }
}

function trees({acc,col,random}:FrostWorks){
  for(const z of [-125,-175,-225])for(const x of [-159,-109,-57,-9,9,58,109,158]){
    if((z===-125&&x===58)||(z===-175&&x===158))continue;
    const v=z+random()*7.34-3.67,s=.73+random()*.53;
    const bare=x===9||random()<.42,angle=random()*6.28;
    if(bare)winterElm(acc(x,v),x,v,s,angle);
    else winterSpruce(acc(x,v),x,v,s,angle);
    col.addCyl(x,v,.21*s,8,8+4*s,MAT_WOOD);
    const a=acc(x,v);
    drift(a,x,v,1.19,2.48,1.07);
    if(Math.abs(x)>10 && random()<.57){
      const u=x+(x<0?1:-1),q=v-3.96;
      col.addCyl(u,q,.25,8,9.03,MAT_METAL);
      a.prim(UNIT.cyl,u,8.53,q,.41,.94,.41,red);
      a.prim(UNIT.cyl,u,8.67,q,.29,.89,.29,red,0,0,Math.PI/2);
      a.prim(UNIT.cyl,u,9,q,.57,.16,.57,ink);
      a.prim(UNIT.ico,u,9.15,q,.66,.32,.63,ice);
    }
  }
}

/** The runnel beneath the eastern arcade froze mid-cascade. Broken
 * curtains of ice hang between tiers above the old copper basin. */
function fountain({world,acc,nav,random}:FrostWorks,x:number,z:number){
  const a=acc(x,z);
  world.cyl(x,8,z,4.64,.93,slate);
  nav.blockRect(x,z,4.64,4.64,0,false);
  for(const [y,r] of [[8.96,4.74],[10.92,2.93],[12.39,1.71]]){
    const shape=[[-.68,.49],[-.32,.88],[-.16,.96],[-.14,1],[.08,1],[.11,.88],[.04,.79]];
    loft(a,shape.map(([h,k])=>ring('y',[x,y+h,z],r*k,r*k,16)),
      p=>p.y>y?ice:p.y>y-.16?copper:teal,{capEnd:true});
    if(r>4)continue;
    for(let i=0;i<23;i++){
      const t=i*Math.PI*2/23,drop=.28+random()*1.43;
      a.prim(UNIT.cone4,x+Math.cos(t)*r,y-drop/2,z+Math.sin(t)*r,.46,drop,.38,frost,Math.PI);
    }
  }
  world.cyl(x,8.93,z,.65,4.59,teal);
  a.prim(UNIT.ico1,x,13.92,z,1.57,1.63,1.57,gilt);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    drift(a,x+4.67*Math.cos(t),z+4.67*Math.sin(t),1.74,1.54,.76+random()*.5);
  }
}

/** The tram company timekeeper, stopped at five to ten. A hollow bronze
 * bell hangs between four piers directly over the last outbound street. */
function lastBell({world,acc,nav}:FrostWorks) {
  const x=100,z=-264,a=acc(x,z);
  const faceLight=new Color(1.07,.61,.21);
  for(const s of signs){
    const u=x+6.5*s;
    world.box(u,8,z,2.3,7.4,4.7,0,iron);
    nav.blockRect(u,z,1.15,2.35,0,false);
    a.box(u,8.63,z,2.95,1.26,5.18,ink);
    a.box(u,9.27,z,3.04,.18,5.32,ice);
    a.box(u,14.54,z,3.07,1.45,5.48,teal);
    a.box(u,15.32,z,3.16,.22,5.54,ice);
    a.prim(UNIT.cyl,u,16.05,z,1.27,1.31,1.27,gilt);
    a.prim(UNIT.cone,u,17.32,z,1.79,1.51,1.79,teal);
    a.prim(UNIT.ico,u,18.07,z,.45,.67,.45,lantern);
    for(const t of signs){
      a.box(u,11.55,z+2.4*t,.95,4.23,.18,ink);
      a.box(u,11.58,z+2.54*t,.34,3.56,.13,lantern);
      a.box(x+4.22*s,12.81,z+1.95*t,3.44,.51,.48,copper,0,0,-s*.68);
      a.box(x+2.02*s,17.34,z+t*1.84,.53,5.11,.53,teal);
      a.box(x+2.02*s,18.97,z+t*1.84,.73,.33,.73,gilt);
    }
  }
  world.box(x,13.51,z,11,1.56,4.72,0,teal);
  a.box(x,15.17,z,11.5,.27,4.95,ice);
  const profile=[[15.87,1.51],[16.06,1.53],[16.4,1.1],[17.4,.86],[17.68,.72],[17.87,.15]];
  loft(a,profile.map(([y,r])=>ring('y',[x,y,z],r,r,16)),p=>p.y<16.1||p.y>17.5?gilt:copper,{capEnd:true});
  a.prim(UNIT.cyl,x,17.61,z,.24,3.94,.24,ink);
  a.prim(UNIT.ico,x,15.72,z,.62,.64,.62,gilt);
  a.box(x,19.55,z,5.37,.48,5.31,iron);
  a.prim(UNIT.cyl,x,21.27,z,5.38,3.23,5.38,teal);
  for(const s of signs){
    const face=z+s*2.72;
    a.prim(UNIT.cyl16,x,21.27,face,3.63,.36,3.63,gilt,Math.PI/2);
    a.prim(UNIT.cyl16,x,21.27,face+s*.21,3.27,.08,3.27,faceLight,Math.PI/2);
    for(let i=0;i<12;i++){
      const r=i*Math.PI/6;
      a.box(x+1.41*Math.sin(r),21.27+1.41*Math.cos(r),face+s*.34,.15,i%3?.22:.39,.09,ink,0,0,-r);
    }
    for(const [r,len] of [[Math.PI/6,1.24],[Math.PI/2.88,.86]])
      a.box(x-s*len*.5*Math.sin(r),21.27+len*.5*Math.cos(r),face+s*.37,.18,len,.12,ink,0,0,s*r);
    a.prim(UNIT.cyl,x,21.27,face+s*.44,.35,.15,.35,copper,Math.PI/2);
  }
  loft(a,[[22.76,3.4],[23.21,3.04],[24.9,1.17],[26.54,.72],[27.2,.38]].map(([y,r])=>
    ring('y',[x,y,z],r,r,8)),p=>p.y<23.14?ice:teal,{capStart:true,capEnd:true});
  a.prim(UNIT.cone,x,28.45,z,.66,3.91,.66,gilt);
  a.prim(UNIT.ico,x,30.46,z,.63,.86,.63,lantern);
}

export function hollowStreets(city:FrostWorks) {
  hollowTraffic(city);
  hollowMarket(city);
  lastBell(city);
  for(const x of [-150,-100,-50,50,100,150])for(const z of [-142,-192,-242])junction(city,x,z);
  shelter(city,86,-262,false);
  shelter(city,114,-262,true);
  shelter(city,-122,-256,true);
  shelter(city,-32,-257,false);
  fountain(city,165,-175);
  trees(city);
  buildStreetFinish(city);
}
