import { Color } from 'three/webgpu';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import type { DistrictSite } from './District';
import { UNIT, type GeoAcc } from './Geo';
import { gonfalon } from './WonderCraft';
import { beam, frame, bucketWheel, drive, floorMedallion, oreRail, smelter, quayside, relayDetails, type Frame, type Pigment } from './WorksCraft';

const {PI,sin,cos,hypot,atan2}=Math;
const tau=PI*2, sides=[-1,1];
const iron=0x343442, steel=0x506176, bronze=0x9f602e, brass=0xe2a349, gold=0xffcc68;
const oak=0x6d3e26, salt=0xdec098, red=0x962f39, pine=0x165e63, white=0xf1f7ff;
const lamp=new Color(2.31,1.062,.242), ember=new Color(2.73,.435,.078), frost=new Color(.286,1.51,2.34);

/** A closed footprint, including the low edge of a sloping bank. Keep
 * the hull in the same coordinate frame as the timber work. */
function lot(s:DistrictSite,x:number,z:number,w:number,d:number,h:number,yaw=0) {
  if(!s.clear(x,z,w+1.44,d+1.44,yaw))return;
  const c=cos(yaw),sn=sin(yaw), levels=[s.h(x,z)];
  for(const i of sides)for(const j of sides){
    const u=w*i*.5,v=d*j*.5;
    levels.push(s.h(x+u*c+v*sn,z+v*c-u*sn));
  }
  const top=Math.max(...levels),bottom=Math.min(...levels)-.94;
  const f=frame(s.acc(x,z),x,top,z,yaw);
  f.box(0,(bottom-top)/2,0,w,top-bottom+.17,d,0x6c6164);
  f.box(0,.215,0,w+.21,.49,d+.214,0x99857d);
  s.solid(x,bottom,z,w,h+top-bottom,d,yaw);
  s.reserve(x,z,w/2+.59,d/2+.58,yaw);
  return f;
}

function lanternTower(f:Frame,h:number,paint:number,cold=false) {
  const {drum,box,p,a,yaw}=f;
  drum(0,h*.5,0,3.79,h,cold?steel:salt);
  for(const y of [1.35,h*.38,h*.72,h-.57]){
    drum(0,y,0,4.101,.88,paint);
    drum(0,y+.49,0,4.166,.19,cold?white:brass);
  }
  drum(0,h,0,4.74,.7,iron);
  drum(0,h+.422,0,4.91,.237,cold?white:gold);
  drum(0,h+2.684,0,3.188,4.34,cold?frost:lamp);
  drum(0,h+4.8,0,4.23,.457,iron);
  a.prim(UNIT.cone,...p(0,h+6.593,0),9.21,3.652,9.21,cold?white:paint,0,yaw);
  drum(0,h+8.256,0,.23,3.11,brass);
  box(2.14,h+9.053,0,4.361,1.097,.131,paint);
  for(let i=0;i<8;i++){
    const t=tau*i/8,point=(r:number,y:number)=>p(sin(t)*r,y,cos(t)*r);
    const right=(r:number,y:number)=>p(sin(t+PI/4)*r,y,cos(t+PI/4)*r);
    a.box(...point(3.141,h+2.67),.44,4.472,.44,iron,0,yaw+t);
    a.box(...point(3.574,h*.55),1.115,3.01,.345,iron,0,yaw+t);
    a.box(...point(3.805,h*.55),.548,2.317,.197,lamp,0,yaw+t);
    beam(a,point(3.4,h-2.198),point(4.518,h-.249),.456,bronze);
    beam(a,point(4.518,h+.427),point(4.518,h+1.497),.103,iron);
    beam(a,point(4.518,h+1.497),right(4.518,h+1.497),.145,brass);
    a.box(...point(3.677,h*.463),1.47,.24,.578,oak,0,yaw+t);
    a.box(...point(3.498,h*.178),1.413,3.212,.362,iron,0,yaw+t);
    a.box(...point(3.677,h*.178),1.194,2.803,.272,i%2===0?oak:paint,0,yaw+t);
    a.box(...point(3.835,h*.178),1.271,.204,.228,bronze,0,yaw+t);
    if(i%2===0)gonfalon(a,point(3.754,h*.921),t+yaw,1.906,3.531,paint,'spire');
  }
}

/** High customs stores have a usable loading lane in front. Recessed
 * shutters, strapped cargo doors, and the hoist belong to the same bay. */
function customs(f:Frame,w:number,d:number,h:number,cloth:number) {
  const {a,p,box,yaw,rod}=f;
  box(0,h/2,0,w,h,d,cloth===red?0x927061:0xd8bc8e);
  box(0,h-.43,0,w+.44,.91,d+.48,oak);
  box(0,h*.39,0,w+.28,.39,d+.29,0x806658);
  a.prim(UNIT.prism,...p(0,h+2,0),d+1.15,4.11,w+.99,cloth===red?0x424553:0xac4935,0,yaw+PI/2);
  box(0,h+3.991,0,w+1.24,.29,.264,oak);
  box(-w*.354,h+3.421,-1.31,1.09,5.127,1.23,0x7f6558);
  box(-w*.354,h+5.86,-1.31,1.374,.407,1.45,salt);
  const edge=d*.5;
  for(const t of sides){
    const v=t*edge;
    for(let i=-2;i<=2;i++){
      const u=i*w*.176;
      box(u,h*.683,v,1.41,2.491,.32,oak);
      box(u,h*.683,v+t*.18,.995,2.068,.116,i===0||i===t?lamp:0x426172);
      box(u,h*.677,v+t*.318,1.56,.166,.239,oak);
      box(u,h*.683-1.27,v+t*.236,1.794,.218,.557,salt);
      if(i%2===0)box(u,h*.187,v,2.222,h*.381,.337,oak);
    }
    box(t*(w*.5-.192),h*.5,0,.612,h,d+.744,oak);
    box(t*w*.499,h*.683,0,.412,3.17,3.703,oak);
    box(t*w*.51,h*.683,0,.314,2.611,3.266,0xe8ac55);
    box(t*w*.522,h*.678,0,.214,3,.21,oak);
    box(t*w*.5,h+1.4,0,.37,2.992,.397,oak);
    for(const k of sides){
      box(t*w*.406,h*.733,k*(edge+.267),.248,h*.449,.364,oak);
      box(t*w*.243,h*.146,k*(edge+.273),.336,h*.302,.446,oak);
      box(t*w*.243,h*.327,k*(edge+.943),.184,.143,1.771,oak);
    }
    box(t*w*.243,h*.382,edge+.956,w*.463,.112,1.967,cloth,.217);
    box(t*w*.243,h*.363,edge+.956,.638,.135,1.984,salt,.217);
    box(t*w*.243,h*.281,edge+1.87,w*.471,.241,.191,cloth);
    rod([t*w*.5,h+.152,-d*.441],[t*w*.5,h+2.98,0],.37,oak);
    rod([t*w*.5,h+.152,d*.441],[t*w*.5,h+2.98,0],.37,oak);
  }
  box(0,h-.863,edge+1.47,.261,.362,3.67,oak);
  rod([0,h-3.255,edge],[0,h-.811,edge+2.294],.237,oak);
  box(0,h-1.955,edge+2.92,.112,2.419,.13,iron);
  box(0,h-3.262,edge+2.92,.504,.543,.534,brass);
  gonfalon(a,p(w*.31,h-.93,edge+.381),yaw,2.846,h*.627,cloth,'spire');
}

/** A moored coastal packet. Hull sections taper in both plan and elevation.
 * Only the waterline hull is solid. Rigging and billowed canvas share it. */
function packet(s:DistrictSite,x:number,z:number,cloth:number,yaw:number) {
  const {a,rod,p,box,drum}=frame(s.acc(x,z),x,0,z,yaw);
  const outline=[[-9,-2.5],[-3,-3.23],[4,-2.83],[8,-1.809],[11,0],[8,1.809],[4,2.83],[-3,3.23],[-9,2.5]];
  const hull=(y:number,k:number)=>outline.map(([u,v])=>p(u*k,y+u*u*.006,v*k));
  const planks=hull(2.146,1);
  loft(a,[hull(-1.32,.68),hull(.561,.897),planks],oak,{capEnd:true});
  loft(a,[hull(.488,.902),hull(.909,.949)],cloth);
  for(const h of [1.087,2.107,2.918]) {
    const line=hull(h,h<2?.966:1);
    for(let i=0;i<line.length;i++){
      beam(a,line[i],line[(i+1)%line.length],h>2.6?.117:.202,h===2.107?gold:iron);
      if(h>2.6)beam(a,planks[i],line[i],.122,oak);
    }
  }
  s.solid(x,-1,z,16.8,3.34,5.617,yaw);
  box(-6.443,3.248,0,4.454,1.71,4.267,oak);
  box(-6.443,4.117,0,4.691,.248,4.601,cloth);
  for(const t of sides){
    for(let j=0;j<3;j++)box(-7.974+j*1.5,3.612,t*2.16,.745,.502,.129,lamp);
    rod([-.418,15,0],[-3.39,2.35,t*3.047],.053,iron);
    rod([-.418,15,0],[5.168,2.6,t*2.65],.053,iron);
  }
  rod([8,2.742,0],[14.36,5.449,0],.251,oak);
  rod([-.418,16.33,0],[14.36,5.449,0],.074,iron);
  for(const [u,h,w] of [[-.418,17.33,8.602],[6.32,10.917,4.108]]){
    drum(u,1+h/2,0,.177,h-2,oak);
    drum(u,h-1.72,0,.377,.397,brass);
    box(u-1.471,h-.436,0,2.933,.861,.064,cloth);
    for(const j of [0,1]){
      const dy=(h-6)*.5,top=h-1.493-j*dy,b=w*(j===0?.381:.5);
      const sail=(i:number,t:number)=>p(u+(i/2-1)*b*(1+t*.117),top-t*(dy-.212),
        (i/2-1)*b*.246+.118+1.122*sin(t*PI));
      beam(a,sail(0,0),sail(4,0),.151,oak);
      for(let i=0;i<4;i++)for(let k=0;k<3;k++){
        const l=sail(i,k/3),r=sail(i+1,k/3),d=sail(i,(k+1)/3),e=sail(i+1,(k+1)/3);
        const col=(i===0||i===3)&&j===0?cloth:0xffdfae;
        quad(a,l,d,e,r,col);quad(a,l,r,e,d,col);
      }
    }
  }
}

function harbour(s:DistrictSite) {
  const o=s.map.objectives.find(o=>o.site==='harbour')!;
  const {x,z}=o,torn=s.map.id==='shattered', cloth=torn?red:pine;
  const q=s.h(x,z);
  quayside(s,x,z,torn);
  // The customs court rises above the old dock on the landward side of
  // the road. Paired signal towers on either headland flank the cranes.
  for(const t of sides) {
    const wing=lot(s,x+t*47,z+13.199,8,8,torn?16:21);
    if(wing)lanternTower(wing,torn?16:21,cloth);
    for(let j=0;j<2;j++){
      const h=10+((t===1)===(j===0)?4:0);
      const f=lot(s,x+t*(29+j*23),z-21-j*9,17,10,h,-.196*t);
      if(f)customs(f,17,10,h,cloth);
    }
  }
  const front=lot(s,x-35,z+10.35,9.27,7.08,8.3,.046);
  if(front)customs(front,9.27,7.08,8.3,cloth);
  // Broad coaster and mooring lines ride below the loading cranes.
  const sx=x+(torn?29:13),sz=z+(torn?43:44),angle=torn?-.436:-1.042;
  packet(s,sx,sz,cloth,angle);
  const pier=frame(s.acc(x,z),x,q,z);
  for(const t of sides){
    const u=23+t*4;
    beam(pier.a,pier.p(u,.169,26.418),[sx+t*5*cos(angle)-2.549*sin(angle),2.903,sz-t*5*sin(angle)-2.549*cos(angle)],.071,oak);
  }
  // Salt-stained rock shelves below the tower, well below the cart lane.
  for(let i=0;i<12;i++){
    const u=-58+2.348*i,v=24.1+3.26*cos(i*1.14),h=s.h(x+u,z+v);
    const high=Math.max(.1,h)+.38;
    pier.a.prim(UNIT.ico,x+u,Math.max(-.561,h-.29),z+v,5.831,3.73,4.881,i%2?0x695f67:0x7e787c,0,i*.714);
    if(h>0)s.solid(x+u,h-1.63,z+v,3.594,2.781,3.071,0);
    if(i%3===0&&h>0)pier.a.prim(UNIT.ico,x+u,high+.41,z+v,2.223,1.429,2.24,0x82903f);
  }
}

/** Horizontal service ways have a running pipe, a lattice two beams
 * deep and a protected bank of lights. Supports are supplied by callers. */
function truss(a:GeoAcc,start:V3,end:V3,paint:number,light:Pigment,depth=2.7) {
  const [x,y,z]=start, [u,,v]=end, length=hypot(u-x,v-z), n=Math.ceil(length/4.8);
  const {box,p,rod}=frame(a,(x+u)/2,y,(z+v)/2,atan2(z-v,u-x)),run=length/n;
  for(const t of sides){
    box(0,1.43*t,0,length,.411,depth+.31,iron);
    box(0,1.42*t,0,length,.133,depth+.492,paint);
    for(let i=0;i<n;i++){
      const u=i*run-length/2,h=i%2?1.362:-1.362;
      rod([u,h,t*depth*.48],[u+run,-h,t*depth*.48],.262,paint);
      if(i%2===0)box(u+run*.5,-1.725,t*depth*.431,run*.742,.222,.341,light);
    }
  }
  a.prim(UNIT.cyl,...p(0,.132,0),1.273,length,1.273,0x655462,0,atan2(z-v,u-x),PI/2);
  for(let i=-1;i<=1;i++)box(i*length*.374,.128,0,.671,3.245,depth+.789,paint);
}

function stack(f:Frame,u:number,bottom:number,v:number,h:number,paint:number,heat:Pigment) {
  const {drum}=f;
  drum(u,bottom+h*.4,v,1.533,h*.805,iron);
  drum(u,bottom+h*.85,v,1.269,h*.31,steel);
  for(const k of [.193,.648,.791,.964])drum(u,bottom+k*h,v,k>.817?1.47:1.672,.554,paint);
  drum(u,bottom+h-.819,v,1.415,.298,heat);
  drum(u,bottom+h+.04,v,1.068,.174,0x211d29);
}

/** Furnace house with raised clerestory, window banks and driven wheels.
 * The same units can sit on a new foundation or an existing warehouse. */
function mill(f:Frame,w:number,d:number,h:number,paint:number,heated:boolean,tall:number) {
  const {a,p,box,yaw,rod}=f, glow=heated?ember:lamp;
  box(0,h*.5,0,w,h,d,heated?0x854037:0x61525b);
  box(0,h-.37,0,w+.567,.831,d+.558,iron);
  box(0,h*.523,0,w+.621,.49,d+.617,iron);
  box(0,h*.554,0,w+.691,.191,d+.69,paint);
  box(0,h*.754,0,w+.16,h*.257,d+.16,0x342d3b);
  box(0,h+1.116,.238,w*.761,2.624,d*.645,steel);
  box(0,h+1.278,.236,w*.789,1.264,d*.677,glow);
  box(0,h+2.517,.238,w*.844,.437,d*.732,iron);
  for(const t of sides){
    // Sloping lintels and shuttered vents interrupt the blank gable walls.
    const vent=t*(w*.5+.11);
    box(vent,h*.31,0,.39,h*.27,d*.59,iron);
    for(let j=-1;j<=1;j++)box(vent+t*.24,h*(.315+j*.073),0,.24,h*.04,d*.53,bronze,.094);
    box(vent,h*.479,0,1.151,.32,d*.74,paint);
    box(vent,h*.13,0,.91,.47,d*.81,steel);
    for(const v of sides){
      rod([t*(w*.5+.38),h*.52,v*d*.43],[t*(w*.5+.38),h*.956,v*d*.07],.234,iron);
    }
    for(let j=-2;j<=2;j++){
      box(j*w*.168,h*.764,t*d*.502,w*.134,h*.201,.333,j%2?0xd78442:glow);
      box(j*w*.142,h+1.32,.231+t*d*.343,.218,2.151,.277,iron);
    }
    for(const sign of sides){
      box(t*w*.486,h*.5,sign*d*.49,.677,h,.681,iron);
      box(t*w*.485,h*.23,sign*d*.48,.889,h*.461,.973,paint);
      box(t*w*.5,h*.757,sign*d*.253,.36,h*.191,d*.328,glow);
      box(t*w*.314,h*.267,sign*d*.501,.65,h*.566,.747,iron);
      box(t*w*.316,h*.348,sign*d*.507,.966,.279,.982,brass);
    }
    box(0,h*.237,t*d*.504,w*.536,h*.47,.393,iron);
    for(let i=-2;i<=2;i++)box(i*w*.093,h*.26,t*(d*.5+.241),w*.062,h*.232,.13,heated?0xfc7724:0x997158);
    box(0,h*.757,t*(d/2+.218),w*.963,.187,.15,iron);
  }
  if(tall>0)for(const t of sides)stack(f,t*w*.226,h+2,.19,tall*(t>0?.719:1),paint,glow);
  gonfalon(a,p(0,h-.968,d*.5+.512),yaw,w*.223,h*.529,red,'wheel');
}

function millRow(s:DistrictSite,x:number,z:number,w:number,d:number,h:number,yaw:number,tall:number,hot:boolean) {
  const f=lot(s,x,z,w,d,h+2.248,yaw);
  if(f)mill(f,w,d,h,hot?bronze:brass,hot,tall);
  return f;
}

function loadingBridge(s:DistrictSite,x:number,z:number,span:number,hot:boolean) {
  const t=span/2;
  if(!s.clear(x,z-t,8.66,8.66,0)||!s.clear(x,z+t,8.66,8.66,0))return false;
  const base=Math.max(s.h(x,z-t),s.h(x,z+t)), h=base+(hot?17.22:13.271);
  for(const k of sides){
    const y=s.h(x,z+t*k),f=lot(s,x,z+t*k,6.938,6.92,h+3.42-y,-k*PI/2);
    if(!f)continue;
    const height=h-f.p(0,0,0)[1];
    mill(f,6.932,6.917,height,hot?bronze:brass,hot,k===1?13.56:0);
  }
  const a=s.acc(x,z);
  truss(a,[x,h,z-t],[x,h,z+t],hot?bronze:brass,hot?ember:lamp,4.117);
  a.box(x,h,z,5.307,4.731,5.052,iron).box(x,h,z,5.534,3.732,5.255,bronze);
  const spoke=frame(a,x-2.836,h,z,-PI/2);
  for(let k=0;k<10;k++) {
    const t=tau*k/10;
    spoke.box(2.055*sin(t),2.055*cos(t),0,.629,.813,.414,iron,0,-t);
    spoke.box(.91*sin(t),.91*cos(t),.298,.239,1.974,.243,gold,0,-t);
  }
  a.prim(UNIT.cyl16,x-3.004,h,z,4.142,.392,4.142,iron,0,0,PI/2);
  a.prim(UNIT.cyl,x-3.297,h,z,1.319,.368,1.319,lamp,0,0,PI/2);
  s.solid(x,h-1.753,z,4.441,3.582,span,0);
  return true;
}

function ironWard(s:DistrictSite) {
  // Keep a continuous vehicle route on the working railway. These nooks
  // sit outside the approach road and the entrances to the town blocks.
  for(const [x,z,w,d,h,t] of [[-39,-20,9,8,8,12],[-43,10,8,8,11,14],[-56,-19,10,9,9,18],
      [-13,-25,8,7,12,16],[15,-25,11,8,11,15],[21,4,8,7,8,13],
      [63,-33,10,14,12,20],[88,13,12,11,15,15],[87,-18,16,10,11,22]]){
    millRow(s,x,z,w,d,h,x<0?-.217:-PI/2,t,false);
  }
  for(const [x,z] of [[35,-8],[44,-6],[53,-5],[61,-2]]){
    if(!loadingBridge(s,x,z,27,false))continue;
    // The first clear pair of loaded bays carry the railway winding wheel.
    const y=Math.max(s.h(x,z-13.5),s.h(x,z+13.5))+13.271,a=s.acc(x,z);
    drive(frame(a,x-4.51,y,z,-PI/2),6.46,false);
    for(const t of sides){
      beam(a,[x,y+1,z+t*11],[x,y+6.21,z+t*1.57],.963,bronze);
      beam(a,[x,y+5.83,z+t*1.57],[x-4.51,y,z],.892,iron);
    }
    break;
  }
  oreRail(s,-47,-7.4,PI/2-.19,52,.0092);
  for(const side of sides){
    const f=lot(s,-30+side*5.72,side<0?-13.35:5.07,1.42,1.42,8.1);
    if(!f)continue;
    f.drum(0,3.94,0,.323,7.76,iron);
    for(const v of sides){
      f.box(0,6.44+v*.74,0,.89,.64,3.28,steel);
      f.box(0,6.44+v*.74,0,.93,.44,2.88,v===1?lamp:ember);
      f.rod([0,4.25,0],[0,5.6,v*1.28],.23,brass);
    }
  }
}

function furnaceWard(s:DistrictSite) {
  for(const [x,z] of [[33,-71],[29,-92],[-23,-66],[20,-114]]){
    const f=lot(s,x,z,14.1,14.1,38.2,-.48);
    if(!f)continue;
    smelter(f);
    break;
  }
  oreRail(s,-37,31,1.77,69,-.0128);
  oreRail(s,-54,20.33,1.968,86,-.0149);
  // The freight shed doors face the yard. Metal shipping frames and
  // angled load straps break up the plain sides of the original wagons.
  for(const [X,Z,angle] of [[-36,21,PI*.5],[-6,22,1.62],[-54,18,0],[35,-20,0],[56,12,PI*.5]]){
    const f=frame(s.acc(X,Z),X,s.h(X,Z),Z,angle);
    for(const t of sides){
      for(const H of [.16,2.52])f.box(t*1.26,H,0,.162,.211,6.32,iron);
      for(const u of [-2.96,0,2.96])f.box(t*1.26,1.32,u,.195,2.63,.26,bronze);
      for(const k of sides) {
        f.rod([t*1.29,.27,0],[t*1.29,2.43,2.92*k],.143,brass);
      }
      f.box(0,1.33,2.97*t,2.79,2.69,.23,iron);
      f.box(0,1.39,3.12*t,2.37,2.11,.17,bronze);
    }
  }
  // The great press already owns the two gate sheds. Add the still house
  // beyond it, then build a continuous race of flues over the transfer road.
  const flues:V3[]=[];
  for(const [x,z,w,d,h,t] of [[-19,-61,13,10,18,21],[4,-28,14,11,22,17],[25,-30,15,10,19,19],
      [31,-62,14,12,16,15],[61,-25,12,12,12,24]]){
    const f=millRow(s,x,z,w,d,h,-.351,t,true);
    if(!f)continue;
    const from=flues.at(-1),to=f.p(0,h*.821,0);
    if(from&&hypot(from[0]-to[0],from[2]-to[2])<72){
      from[1]=to[1]=Math.min(from[1],to[1]);
      truss(s.acc(x,z),from,to,bronze,ember);
    }
    flues.push(to);
  }
  // An insulated steam line runs from the front stack to the two boilers.
  // Wrap their original solid bodies, preserving the storage yard lanes.
  const plant=frame(s.acc(4,34),4,s.h(4,34),34);
  for(const y of [1.72,6.785,12.983,18.448,22.552]){
    plant.drum(0,y,0,1.523,.437,iron);
    plant.drum(0,y+.303,0,1.502,.161,brass);
  }
  for(let i=0;i<8;i++) {
    const t=tau*i/8;
    plant.box(sin(t)*1.256,6.991,cos(t)*1.256,.211,11.711,.228,bronze);
  }
  const pipeY=plant.p(0,9.762,0)[1];
  truss(plant.a,[4,pipeY,34],[23,pipeY,32],bronze,ember);
  for(const [x,z] of [[14,30],[23,32]]) {
    const vat=frame(s.acc(x,z),x,s.h(x,z),z);
    vat.drum(0,4.113,0,3.414,6.828,iron);
    vat.drum(0,4.272,0,3.54,3.642,0x813d2e);
    vat.drum(0,8.072,0,2.973,2.473,bronze);
    vat.drum(0,7.226,0,3.274,.774,ember);
    for(const y of [1.32,2.754,5.158,6.887])vat.drum(0,y,0,3.724,.303,brass);
    for(let i=0;i<8;i++){
      const t=tau*i/8;
      vat.box(sin(t)*3.445,4.134,cos(t)*3.445,.344,5.458,.344,iron);
    }
  }
  for(const t of sides) {
    // Rivet bays and mirrored downpipes tied to the original shed walls.
    const x=t*24,z=t===1?12:-6,y=s.h(x,z),w=t===1?16:18;
    const {box,drum}=frame(s.acc(x,z),x,y,z);
    for(const sign of sides){
      box(0,5.155,sign*6.04,w,.746,.49,iron);
      for(let j=-3;j<=3;j++) {
        const u=j*w/7;
        box(u,3.847,sign*6.114,w*.119,1.438,.442,j%2?0xf49b3d:ember);
        box(u+.061*w,2.676,sign*6.274,.239,5.391,.54,bronze);
      }
      box(0,1.014,sign*6.097,w,1.729,.33,0x503641);
      for(const k of sides)drum(k*w*.455,2.583,sign*6.248,.363,5.174,iron);
    }
  }
}

/** A masonry conduit with a broad vaulted soffit. The lower profile
 * follows the span, keeping enough clearance for vehicles below it. */
function arcade(a:GeoAcc,from:V3,to:V3,cold:boolean) {
  const [x,y,z]=from,[u,,v]=to,L=hypot(u-x,v-z);
  const {p,box}=frame(a,(x+u)*.5,y,(z+v)*.5,atan2(z-v,u-x));
  const stone=cold?0x53648b:0xab9070, trim=cold?0xc2dfef:0xead0a1;
  box(0,.149,0,L,.621,3.615,stone);
  box(0,.61,0,L,.336,3.847,trim);
  box(0,1.698,0,L,.461,1.438,cold?frost:0x25c9dc);
  const n=16;
  for(let j=0;j<n;j++){
    const at=(i:number,depth:number,offset=0)=>p(-L*.49*cos(PI*i/n),-6.769+5.354*sin(PI*i/n)+offset,depth);
    quad(a,at(j,1.49),at(j,-1.49),at(j+1,-1.49),at(j+1,1.49),steel);
    for(const t of sides) {
      const l=t===1?j:j+1,r=l+t;
      const upper=(k:number)=>p(-L*.49*cos(PI*k/n),0,t*1.49);
      quad(a,at(l,t*1.49),at(r,t*1.49),upper(r),upper(l),stone);
      quad(a,at(l,t*1.518),at(r,t*1.518),at(r,t*1.518,.716),at(l,t*1.518,.716),j%2?trim:stone);
      if(j%2===1)box((j-n*.5)*L/n,1.246,t*1.388,.411,1.946,.527,cold?steel:brass);
    }
  }
  for(const t of sides)box(0,2.264,t*1.385,L,.235,.307,cold?white:brass);
}

/** Brass meridian instruments are perched inside opening domes. On
 * Starfrost, the lens peers out of a snow-covered blue enamel cupola. */
function observatory(f:Frame,h:number,cold:boolean) {
  const {p,a,yaw,box,drum}=f, paint=cold?0x28446d:pine,trim=cold?white:gold;
  drum(0,h/2,0,5.316,h,cold?0x677897:0xc0a47f);
  for(const y of [1.358,h*.53,h-.353]){
    drum(0,y,0,5.611,.947,paint);
    drum(0,y+.571,0,5.771,.269,trim);
  }
  drum(0,h+.885,0,5.07,1.119,iron);
  a.prim(UNIT.dome,...p(0,h+1.436,0),10.83,10.64,10.83,cold?0xd8e6f1:paint);
  for(let i=0;i<8;i++){
    const t=tau*i/8;
    const at=(r:number,y:number)=>p(r*sin(t),y,r*cos(t));
    a.box(...at(4.961,h*.746),2.096,h*.293,.571,paint,0,yaw+t);
    a.box(...at(5.272,h*.746),1.352,h*.224,.295,i%2===0?lamp:frost,0,yaw+t);
    a.box(...at(5.462,h*.746),.207,h*.252,.24,bronze,0,yaw+t);
    a.box(...at(5.053,h*.263),1.052,h*.534,.612,paint,0,yaw+t);
    a.box(...at(5.254,h*.325),.328,h*.265,.417,trim,0,yaw+t);
    for(let j=0;j<4;j++){
      const arc=(n:number)=>at(5.434*cos(n*PI/8),h+1.431+5.382*sin(n*PI/8));
      beam(a,arc(j),arc(j+1),.244,cold?steel:brass);
    }
  }
  for(const [d,r,len,c] of [[5.947,1.111,7.32,iron],[8.917,1.481,1.363,brass],[9.633,1.138,.212,frost]] as const)
    a.prim(UNIT.cyl,...p(0,h+3+d*.348,d*.937),r*2,len,r*2,c,1.216,yaw);
  box(0,h+7.698,0,.251,3.201,.251,brass);
  a.prim(UNIT.ico,...p(0,h+9.42,0),1.16,1.351,1.16,trim);
}

function reactorCampus(s:DistrictSite) {
  floorMedallion(s,-8,-74,27.7,'meridian');
  // Ceramic bus bars and field coils on the three original substations.
  for(const x of [-16,-10,-4]){
    const f=frame(s.acc(x,-40),x,s.h(x,-40),-40);
    for(const k of sides) {
      f.box(0,1.43,k*1.24,3.03,2.91,.27,pine);
      for(let j=-2;j<=2;j++)f.box(j*.54,1.42,k*1.439,.286,2.01,.128,j===0?frost:brass);
      f.drum(k*.84,4.29,0,.41,2.52,steel);
      for(let j=0;j<3;j++)f.drum(k*.84,3.68+j*.661,0,.54,.33,frost);
      f.a.prim(UNIT.ico,...f.p(k*.84,5.63,0),.84,1.31,.84,gold);
    }
  }
  const y=s.h(-8,-74)+16.37;
  for(const t of sides) {
    const x=-8+t*46;
    const towers:V3[]=[];
    for(const z of [-104,-72,-42]){
      const f=lot(s,x,z,10.22,10.22,18.97,-t*.657);
      if(!f)continue;
      const top=y+4.276-f.p(0,0,0)[1];
      observatory(f,top,false);
      const thisEnd:V3=[x,y,z],last=towers.at(-1);
      if(last)arcade(f.a,last,thisEnd,false);
      if(z===-72)arcade(f.a,thisEnd,[-8+t*9,y,-74],false);
      towers.push(thisEnd);
    }
  }
  // Extend the actual turbine hall in the same language as the orrery.
  // Roof fittings stop before the removable eastern breach panel.
  const f=frame(s.acc(26,-70),26,s.h(26,-70),-70,PI/2);
  f.box(0,10.34,0,30.28,.347,13.454,pine);
  for(let j=-2;j<=2;j++){
    const u=5.972*j;
    f.drum(u,11.863,-.614,1.927,2.611,steel);
    f.drum(u,13.11,-.614,2.13,.469,brass);
    f.drum(u,13.506,-.614,1.89,.326,frost);
    f.a.prim(UNIT.dome,...f.p(u,13.553,-.614),3.985,4.16,3.985,pine);
    for(const t of sides){
      if(t===-1)f.box(u,7.514,6.643,4.752,3.811,.609,pine);
      f.box(u+t*1.04,7.543,7.019,1.185,2.947,.324,frost);
    }
  }
  for(const t of sides){
    f.box(t*14.882,5.048,0,.752,10.267,13.437,brass);
    f.box(t*14.967,5.029,0,.742,9.917,12.39,pine);
    f.box(t*15.191,5.027,0,.556,8.893,10.842,0xbba180);
  }
  gonfalon(f.a,f.p(-15.613,9.411,0),0,4.782,6.838,pine,'wheel');
}

function titanBorough(s:DistrictSite) {
  oreRail(s,-52,24,1.34,105,.0047);
  // New lofts and crane houses rest on existing intact industrial shells,
  // never on the bombed-out laundry. The rooflines fall with their owners.
  const ends:V3[]=[];
  for(const [x,z] of [[-19,5],[20,3],[69,5],[25,46],[87,32]]){
    const home=s.shells.find(k=>k.x===x&&k.z===z);
    if(!home)continue;
    const a=s.adorn?.(x,z)??s.acc(x,z);
    const f=frame(a,x,home.y+home.h,z,home.yaw);
    if(x===20)bucketWheel(s,x,home.y+home.h,z);
    const h=x===-19?6.714:x===20?10.927:8.44;
    mill(f,home.w-.841,home.d-1.143,h,brass,false,x===20?8.314:0);
    if(z>12)continue;
    f.box(0,h+3.766,0,3.84,5.441,4.547,iron);
    f.box(0,h+5.226,0,4.232,1.19,4.887,lamp);
    f.box(0,h+6.231,0,4.347,.866,5.106,bronze);
    ends.push([x,home.y+home.h+h+4.3,z]);
  }
  for(let k=1;k<ends.length;k++){
    const u=ends[k-1],v=ends[k],h=Math.min(u[1],v[1]);
    const a=s.adorn?.(u[0],u[2],v[0],v[2])??s.acc(u[0],u[2]);
    truss(a,[u[0],h,u[2]],[v[0],h,v[2]],brass,lamp);
  }
  // Heavy cross-road bridge stands clear of the playable underpass.
  for(const x of [116,128,138])if(loadingBridge(s,x,9,32,false))break;
}

/** The two mech arenas retain the exact paired foundations used by the
 * operations board. All cross-lane silhouettes begin above mech height. */
function stadium(s:DistrictSite,ice:boolean) {
  const y=s.h(0,0);
  floorMedallion(s,0,0,25.83,ice?'stars':'press');
  relayDetails(s,ice);
  for(const t of sides) {
    if(ice){
      // New optical galleries on the long west and east bastions.
      const x=44*t,z=4*t,roof=s.h(x,z)+6;
      const f=frame(s.acc(x,z),x,roof,z,-t*PI/2);
      f.box(0,2.218,0,23.44,4.643,10.775,steel);
      f.box(0,3.111,0,23.51,1.996,10.898,0x255779);
      f.box(0,4.613,0,24.46,.367,11.584,white);
      for(let k=-3;k<=3;k++)for(const side of sides){
        f.box(k*3.25,3.172,side*5.413,2.941,1.526,.177,k%2?lamp:frost);
        f.box(k*3.25,1.017,side*5.391,.444,2.011,.852,0x233452);
      }
      observatory(frame(f.a,x,roof+4.647,z,-t*PI/2),8.974,true);
      const other=frame(s.acc(t*69,-48*t),69*t,s.h(69*t,-48*t)+9,-48*t,t*2.22);
      observatory(other,10.23,true);
      const a:V3=[x,y+17.464,z],b:V3=[36*t,y+17.464,-49*t],c:V3=[69*t,y+17.464,-48*t];
      // Place the intermediate finial over the corner relay. Keep the
      // chamber and the moving centre ring clear of added structure.
      const relay=frame(s.acc(b[0],b[2]),b[0],s.h(b[0],b[2])+10,b[2]);
      relay.drum(0,5,0,2.681,10.356,steel);
      relay.drum(0,9,0,2.823,2.228,frost);
      relay.a.prim(UNIT.cone,...relay.p(0,12.591,0),7.218,5.376,7.218,white);
      arcade(f.a,a,b,true);
      arcade(other.a,b,c,true);
    } else {
      const x=44*t,z=t*28;
      const near=frame(s.acc(x,z),x,s.h(x,z)+5,z,-t*PI/2);
      mill(near,14.73,11.76,10.932,brass,true,14.34);
      const far=frame(s.acc(80*t,-42*t),80*t,s.h(80*t,-42*t)+7,-42*t,-t*PI/2);
      mill(far,16.68,15.615,8.862,bronze,true,16.824);
      // The press runs to two sets of elevated rolling mills. A separate
      // twin feed line leads out to the kiln, above the north flank.
      const h=near.p(0,9.439,0)[1];
      truss(near.a,[x,h,z],[50*t,h,-19*t],brass,ember,4.3);
      truss(far.a,[50*t,h,-19*t],[80*t,h,-42*t],bronze,ember,3.7);
      truss(near.a,[x,h,z],[83*t,h,47*t],bronze,lamp,3.7);
      for(const [u,v] of [[50,-19],[83,47]]){
        const base=s.h(t*u,t*v)+9;
        const pipe=frame(s.acc(t*u,t*v),u*t,base,v*t);
        pipe.box(0,(h-base)/2,0,3.771,Math.max(1,h-base+1),3.984,iron);
        pipe.box(0,h-base,0,5.934,4.721,5.028,bronze);
        pipe.box(0,h-base,0,6.017,2.431,5.155,ember);
        pipe.box(0,h-base+2.176,0,6.477,.731,5.754,brass);
      }
    }
  }
}

function iceRail(s:DistrictSite) {
  // Side sheds beyond the existing train hall. Keep the centre of the
  // dock free for the overhead crane and the airship approaches.
  const y=s.h(0,0);
  floorMedallion(s,0,0,10.9,'dock');
  // Striped copper coils around the dockmaster's cabin. Frost-glass
  // fins drip below the covered monorail across the back of the yard.
  const f=frame(s.acc(0,-24),0,y,-24);
  for(const t of sides){
    const u=3.34*t;
    f.drum(u,11.85,.61,.531,7.83,bronze);
    for(const h of [9.1,10.1,12.2,13.2,15.2])f.drum(u,h,.61,.709,.39,frost);
    f.rod([u,15.72,.61],[2.17*t,17.99,.61],.642,iron);
    for(let i=0;i<14;i++){
      const X=t*(6.35+i*3.17);
      const h=1.31+.692*sin(i*1.49);
      f.box(X,12.448,-8.2,3.19,.72,3.624,steel);
      f.box(X,12.852,-8.2,3.21,.375,3.82,white);
      f.a.prim(UNIT.cone,...f.p(X,12.21-h*.5,-6.64),.439,h,.49,0x97dcfa,PI);
      if(i%3)continue;
      f.rod([X,5.09,-17.9],[X,12.3,-8.2],.582,0xd27c22);
      f.box(X,11.921,-6.49,1.91,.616,.708,frost);
    }
  }
  for(const t of sides) {
    const x=84*t,z=-4*t;
    const f=frame(s.acc(x,z),x,y+13.5,z,-t*PI/2);
    for(const k of sides) {
      const u=t*k*17.64;
      f.box(u,4.141,0,17.694,8.416,17.622,0x345177);
      f.box(u,5.741,0,17.89,3.762,17.78,0x182e46);
      f.box(u,8.272,0,18.89,.719,18.354,white);
      for(let j=-2;j<=2;j++){
        f.box(u+3.413*j,5.641,8.958,2.88,2.367,.352,j%2?frost:lamp);
        f.box(u+3.413*j,2.073,8.957,.509,4.345,.716,0xcf7334);
      }
      gonfalon(f.a,f.p(u,4.82,9.19),f.yaw,3.681,5.553,0x244376,'star');
      stack(f,u,8.51,0,k===t?13:8,0xd35b37,frost);
      const wing=frame(s.acc(54*t,33*k),54*t,y+11,33*k);
      wing.box(0,2.817,-k*4.629,18.786,5.726,4.478,steel);
      wing.box(0,5.847,-k*4.629,19.631,.418,4.958,white);
      wing.box(0,3.313,-k*6.912,18.967,2.911,.492,0x2f465c);
      for(let j=-3;j<=3;j++)wing.box(j*2.654,3.238,-k*7.186,2.02,1.89,.34,j%3?0x41939c:lamp);
      truss(wing.a,[x,y+16.93,z+t*u],[54*t,y+16.93,33*k],0xd98727,frost);
    }
  }
}

export function worksDistricts(site:DistrictSite,vista:GeoAcc) {
  switch(site.map.id) {
    case 'medcoast':case 'shattered':harbour(site);break;
    case 'iron':ironWard(site);break;
    case 'blackhammer':furnaceWard(site);break;
    case 'reactor':reactorCampus(site);break;
    case 'titans-reach':titanBorough(site);break;
    case 'starfrost':case 'brassworks':stadium(site,site.map.id==='starfrost');break;
    case 'rimeworks':iceRail(site);break;
  }
}

