import * as T from 'three/webgpu';
import {UNIT,sharedMat,release} from '../world/Geo';
import {MechForge,crest,gold,brass,bronze,ivory,steel,nickel,coal,half,sides} from '../render/MechForge';
import {ring,loft,shade} from '../render/creatures/Sculpt';
import {ornament} from './Ornaments';
import type {MountRecord} from './FieldBook';

const oxhide=0x874024, welt=0xd58144, black=0x202333;
const colours=[0x128886,0xb83334,0x554997,0x348245];
function mesh(parent:T.Object3D,a:MechForge,x=0,y=0,z=0){
 const m=new T.Mesh(a.build(),sharedMat);
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
// Graduated hammered shells. Warm worn edges and a dark belly below the fold.
function shell(a:MechForge,axis:'y'|'z',rows:number[][],base:number){
 loft(a,rows.map(([y,z,w,h])=>ring(axis,[0,y,z],w,h,12)),
   (p,n)=>shade(base,.84+.14*n.y+.055*n.x+.045*Math.sin(p.z*18)),{capStart:true,capEnd:true});
}
function hub(a:MechForge,x:number,y:number,z:number,diam:number,c:number){
 a.prim(UNIT.cyl16,x,y,z,diam,.053,diam,c,0,0,half);
}
function frame(dye:number){
 const a=new MechForge();
 shell(a,'z',[[1.08,-.68,.13,.17],[1.05,-.51,.298,.312],[1.02,-.27,.28,.256],
   [1.02,.1,.244,.205],[1.04,.38,.29,.265],[1.03,.55,.265,.236],[1.025,.673,.157,.145]],steel);
 // Split saddle, rolled cantle and stitched rear valance.
 shell(a,'z',[[1.27,-.29,.21,.079],[1.25,-.18,.274,.064],[1.235,.12,.28,.07],
   [1.294,.28,.258,.106],[1.297,.33,.224,.08]],oxhide);
 a.plate(0,1.315,.322,.462,.1,.053,welt,-.26);
 a.plate(0,1.03,.655,.323,.37,.061,dye,-.105);
 a.plate(0,.882,.686,.319,.039,.052,gold,-.105);
 crest(a,'stag',0,1.046,.704,.266);
 a.disc(0,1.204,.67,.086,.04,gold);
 // Twin saddlebags and the roller straps on the croup.
 for(const s of sides){
   a.plate(s*.245,1.094,.495,.209,.284,.292,oxhide,.08,0,-s*.123);
   a.plate(s*.25,1.179,.496,.233,.124,.314,welt,.08,0,-s*.123);
   a.plate(s*.253,1.127,.649,.059,.207,.034,bronze);
   a.plate(s*.253,1.099,.676,.075,.055,.02,gold);
   a.rivet(s*.253,1.099,.688,.028,coal);
   a.beam(s*.24,1.255,-.22,s*.335,.711,-.23,.043,oxhide);
   a.plate(s*.339,.707,-.23,.181,.039,.154,brass);
   a.prim(UNIT.cyl16,s*.167,1.307,.474,.189,.046,.189,bronze,0,0,half);
   hub(a,s*.306,1.303,.474,.145,ivory);
   hub(a,s*.331,1.303,.474,.096,dye);
   hub(a,s*.343,1.303,.474,.041,gold);
 }
 a.prim(UNIT.cyl16,0,1.305,.474,.177,.572,.177,dye,0,0,half);
 return a;
}
function head(dye:number){
 const a=new MechForge();
 shell(a,'y',[[-.083,0,.229,.209],[.124,-.057,.188,.196],[.38,-.161,.118,.162],[.535,-.158,.136,.143]],bronze);
 for(let i=0;i<4;i++){
   const y=.026+i*.11,z=-.04-i*.037,r=.225-.023*i;
   shell(a,'y',[[y,z,r,r],[y+.024,z,r+.005,r+.005],[y+.116,z-.033,r-.026,r-.025]],i===0?gold:i===3?brass:dye);
 }
 shell(a,'z',[[.586,-.018,.082,.103],[.58,-.146,.18,.197],[.56,-.261,.155,.168],
   [.468,-.416,.119,.124],[.423,-.532,.099,.082]],brass);
 shell(a,'z',[[.445,-.43,.111,.093],[.432,-.505,.119,.104],[.423,-.556,.091,.07]],black);
 a.plate(0,.682,-.301,.092,.124,.04,ivory,.58,0,.785);
 for(const s of sides){
   for(const [x,r,c] of [[.15,.143,bronze],[.168,.116,gold],[.18,.088,black],[.19,.059,0x63f1d4],[.198,.022,ivory]])
     hub(a,x*s,.568,-.25,r,c);
   a.plate(s*.153,.647,-.256,.083,.046,.182,ivory,.28,0,-.16*s);
   a.prim(UNIT.ico1,s*.209,.692,-.092,.115,.312,.094,dye,.45,.1,-s*.99);
   a.prim(UNIT.ico1,s*.213,.693,-.119,.065,.221,.07,brass,.45,.1,-s*.99);
   // Crown arches away from the rider. Cap each tine in polished ivory.
   const tine=(x:number,y:number,z:number,u:number,v:number,w:number,r:number,c=gold)=>
     a.beam(s*x,y,z,s*u,v,w,r,c,true);
   tine(.106,.697,-.164,.192,.831,-.136,.079,bronze);
   tine(.192,.831,-.136,.369,.932,-.08,.062);
   tine(.369,.932,-.08,.46,1.092,-.046,.045);
   tine(.46,1.092,-.046,.471,1.18,-.094,.028,ivory);
   tine(.207,.85,-.13,.245,1.006,-.192,.045);
   tine(.245,1.006,-.192,.23,1.076,-.223,.027,ivory);
   tine(.341,.912,-.09,.424,.98,-.207,.039);
   tine(.424,.98,-.207,.445,1.017,-.276,.024,ivory);
   a.beam(.14*s,.52,-.179,.234*s,.247,.115,.028,oxhide,true);
   a.beam(.234*s,.247,.115,.197*s,.268,.259,.026,bronze,true);
 }
 return a;
}
function leg(parent:T.Group,x:number,z:number,dye:number){
 const sign=Math.sign(x),a=new MechForge(),b=new MechForge();
 shell(a,'y',[[0,0,.108,.157],[-.13,0,.109,.148],[-.29,0,.077,.085],[-.46,0,.062,.063]],dye);
 for(const [dx,r,c] of [[.089,.237,bronze],[.124,.2,gold],[.139,.162,black],[.15,.104,brass],[.165,.048,ivory]])
   hub(a,dx*sign,0,0,r,c);
 for(const i of [-1,1])a.beam(0,-.214,.072*i,0,-.473,.031*i,.041,i===1?gold:nickel,true);
 a.prim(UNIT.cyl16,0,-.5,0,.155,.158,.155,bronze,0,0,half);
 hub(a,.072*sign,-.5,0,.102,gold);
 b.beam(0,0,0,0,-.431,0,.082,nickel,true);
 b.beam(0,-.23,0,0,-.445,0,.119,black,true);
 for(const y of [-.11,-.244,-.391])b.prim(UNIT.cyl,0,y,0,.136,.045,.136,brass);
 shell(b,'y',[[-.396,0,.06,.063],[-.445,-.024,.09,.113],[-.507,-.034,.089,.124]],coal);
 b.plate(0,-.474,-.13,.129,.042,.049,gold);
 const hip=mesh(parent,a,x,1,z),knee=mesh(hip,b,0,-.5,0);
 return {hip,knee,z};
}
export class StagRig {
 readonly root=new T.Group();
 readonly neck:T.Mesh;
 private legs:ReturnType<typeof leg>[]=[];
 constructor(tack?:MountRecord){
  const c=colours[tack?.dye??0];
  mesh(this.root,frame(c));
  this.neck=mesh(this.root,head(c),0,1.105,-.501);
  for(const z of [-.425,.425])for(const s of sides)this.legs.push(leg(this.root,s*.243,z,c));
  if(tack?.charm!==undefined){
   const token=ornament(tack.charm,2.3);
   token.position.set(0,1.232,.75);this.root.add(token);
  }
 }
 // Solve two half-metre links to each hoof, opposing fore and hind knees.
 pose(phase:number,travel:Float64Array,amplitude:number,bob:number,kneel:number,time:number){
  this.neck.rotation.x=-kneel*.93+.04*Math.sin(time*2)+bob*1.2;
  for(let j=0;j<4;j++){
   const {hip,knee,z}=this.legs[j],p=phase+((j===0||j===3)?0:Math.PI);
   const h=1+bob-kneel*.27-travel[j]-Math.max(0,Math.sin(p))*.243*amplitude;
   const reach=.396*Math.cos(p)*amplitude;
   const bend=Math.acos(Math.min(1,Math.hypot(h,reach)))*Math.sign(z);
   hip.rotation.x=Math.atan2(reach,h)-bend;
   knee.rotation.x=2*bend;
  }
 }
 dispose(){
  this.root.removeFromParent();release(this.root);
  this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
 }
}
