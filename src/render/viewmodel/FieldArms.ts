import * as T from 'three/webgpu';
import type { FieldWeapon } from '../../sim/FieldCaches';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, shade } from '../creatures/Sculpt';
import { closed, metres } from './Tailoring';
import type { Model } from './Equipment';

/** The field finds have their own silhouettes and grips, outside the kit catalogue. */
export const fieldArms = {
  emberwake: { id:'emberwake', family:'field', color:0xff8424, trim:0xf5b44e, body:0xa43123, dark:0x40222a },
  shatterbell: { id:'shatterbell', family:'field', color:0x53eaff, trim:0xddeaf4, body:0x3758ad, dark:0x1d254a },
} as const;

const black=0x211923, gold=fieldArms.emberwake.trim, ice=fieldArms.shatterbell.trim;
const coal=new T.Color(2.5,.47,.036), frost=new T.Color(.14,1.82,2.65);

/** Sections run from the shoulder towards the world-facing tip. */
function turn(a:GeoAcc,profile:number[][],paint:number) {
  loft(a,profile.map(([z,r])=>ring('z',[0,11,z],r,r,12)),(_,n)=>
    n.y<-.35?shade(paint,.68):n.z>.5?shade(paint,1.16):paint,closed);
}
function band(a:GeoAcc,z:number,r:number,depth:number,color:number|T.Color){
  a.prim(UNIT.cyl,0,11,z,r*2,depth,r*2,color,Math.PI/2);
}

/** A little fired-clay dragon. Its gold eyebrows, cheeks and crown frame
 * an exposed ember. Keep the profile low along the very centre of the head. */
function dragon(a:GeoAcc) {
  const {body,dark}=fieldArms.emberwake;
  turn(a,[[-543,33],[-578,52],[-659,46],[-682,59],[-719,60],[-822,43]],dark);
  for(let j=0;j<5;j++){
    const z=-570-j*22;
    band(a,z,57-j*1.6,15,j%2?body:gold);
    band(a,z-10,54-j*1.6,5,coal);
  }
  for(const s of [-1,1]){
    fin(a,[s*44,48,-692],[s*56,-14,-709],[s*94,104,-574],30,gold);
    fin(a,[s*54,44,-688],[s*56,-16,-737],[s*79,50,-627],27,body);
    a.prim(UNIT.ico,s*45,21,-734,49,83,156,body,.28);
    a.prim(UNIT.ico,s*65,32,-730,12,34,58,black,.3);
    a.prim(UNIT.ico,s*70,34,-730,10,23,39,coal,.32);
    fin(a,[s*68,47,-695],[s*70,62,-715],[s*62,34,-790],14,gold);
    fin(a,[s*37,-5,-736],[s*43,8,-764],[s*53,-61,-805],26,0xffdf94);
    a.prim(UNIT.ico,s*61,32,-665,20,31,41,coal);
    for(let j=0;j<3;j++) {
      const z=-682-j*32;
      fin(a,[s*12,70-j*5,z],[s*46,47-j*5,z-7],[s*44,82-j*6,z+47],16,j===0?gold:body);
    }
  }
  band(a,-813,48,34,body);
  band(a,-829,50,14,gold);
  band(a,-837,39,7,black);
  band(a,-842,31,6,coal);
}

/** A bell of deep blue enamel with silver flutes and a suspended crystal. */
function bell(a:GeoAcc) {
  const {body,dark}=fieldArms.shatterbell;
  turn(a,[[-436,30],[-478,52],[-492,59],[-540,48],[-604,62],[-670,94]],body);
  band(a,-469,52,19,dark);
  band(a,-485,64,16,ice);
  band(a,-504,58,12,frost);
  for(let j=0;j<8;j++){
    const t=(j+.5)*Math.PI/4, x=Math.cos(t),y=Math.sin(t);
    fin(a,[x*64,11+y*64,-600],[x*60,11+y*60,-665],[x*105,11+y*105,-668],21,ice);
    fin(a,[x*56,11+y*56,-566],[x*61,11+y*61,-605],[x*91,11+y*91,-527],20,ice);
    a.prim(UNIT.ico,x*67,11+y*67,-612,23,23,62,frost);
  }
  band(a,-658,98,14,dark);
  band(a,-669,102,14,ice);
  band(a,-677,89,5,dark);
  band(a,-681,70,6,frost);
  a.prim(UNIT.ico,0,11,-683,106,106,62,0x86e9ff);
}

/** The enamel gauge fills clockwise. The four large marks each stand for
 * one pulse. Only a step change repaints the first-person geometry. */
function chargeDial(a:GeoAcc,id:FieldWeapon,z:number) {
  const fire=id==='emberwake', {body,dark,trim}=fieldArms[id], core=fire?coal:frost;
  band(a,z+4,46,5,trim);
  band(a,z+8,41,4,black);
  band(a,z+12,24,6,trim);
  band(a,z+16,21,4,dark);
  if(fire){
    for(const s of [-1,1])fin(a,[0,-4,z+22],[s*13,9,z+22],[s*13,s<0?21:16,z+22],6,body);
    loft(a,[[0,-3,4],[-3,7,10],[2,15,6],[0,28,.3]].map(([x,y,r])=>
      ring('y',[x,y,z+24],r,r*.4,7)),0xffb43c,closed);
    a.prim(UNIT.ico,0,5,z+29,11,16,4,0xffedd1);
  }else{
    a.box(0,11,z+22,21,21,5,body,0,0,Math.PI/4);
    a.prim(UNIT.ico,0,11,z+25,15,27,5,core);
    for(const s of [-1,1])a.box(s*11,11,z+25,8,8,3,trim,0,0,Math.PI/4);
  }
  const from=a.vertexCount, steps=fire?16:4, off=new T.Color(0x483a40);
  for(let j=0;j<steps;j++){
    const angle=(j/(steps-1)-.5)*Math.PI*1.52;
    a.prim(UNIT.box,33*Math.sin(angle),11+33*Math.cos(angle),z+12,fire?5.5:14,fire?10:11,3,
      core,0,0,-angle+(fire?0:Math.PI/4),0);
  }
  const span=(a.vertexCount-from)/steps;
  let last=steps;
  return (geometry:T.BufferGeometry,fraction:number)=>{
    const next=Math.ceil(T.MathUtils.clamp(fraction,0,1)*steps);
    if(next===last)return;
    const attr=geometry.getAttribute('color'), color=next>last?core:off;
    for(let i=from+span*Math.min(next,last);i<from+span*Math.max(next,last);i++)
      attr.setXYZ(i,color.r,color.g,color.b);
    attr.needsUpdate=true;
    last=next;
  };
}

/** From above, both pieces carry the same jewelled spine as the case.
 * The open arches leave the aiming dot clear at full zoom. */
export function fieldModel(id:FieldWeapon,a:GeoAcc,material:T.Material):Model {
  const fire=id==='emberwake', {dark,body,trim}=fieldArms[id], core=fire?coal:frost;
  const tail=fire?258:201, join=fire?-293:-252, end=fire?-558:-455;
  turn(a,[[tail,42],[tail-22,44],[107,29],[53,52],[join+32,52],[join,37]],dark);
  band(a,tail-6,46,16,body);
  band(a,tail-22,44,7,trim);
  band(a,62,54,16,trim);
  band(a,-88,54,18,body);
  for(const s of [-1,1]){
    // Paired lacquered guards, stepped scrollwork and the lit inlay.
    a.prim(UNIT.ico,s*37,10,-124,74,94,291,body);
    for(let j=0;j<4;j++){
      const z=-46-j*39;
      fin(a,[s*32,49,z-62],[s*67,18,z-52],[s*80,39,z+34],17,j%2?trim:body);
      a.box(s*71,14,z-28,12,38,12,core,-.28);
    }
    for(const z of [-208,-100,14]){
      a.prim(UNIT.cyl,s*49,4,z,33,42,33,trim,0,0,Math.PI/2);
      a.prim(UNIT.ico,s*71,4,z,17,22,22,core);
    }
    a.box(s*35,98,-124,9,71,23,trim,0,0,-s*.10);
    a.box(s*28,145,-124,9,35,23,body,0,0,s*.74);
    a.box(s*36,115,-111,6,21,5,core);
    fin(a,[0,50,65],[s*26,32,69],[s*16,54,tail-24],12,trim);
  }
  a.box(0,61,-124,76,15,34,dark);
  a.box(0,159,-124,38,9,23,trim);
  a.box(0,45,(tail+63)/2,16,18,tail-63,body);
  a.prim(UNIT.ico,0,55,tail-62,32,15,48,core);
  a.box(0,0,(join+end)/2,fire?60:54,fire?76:70,join-end,0x67372a);
  for(let z=join-16;z>end;z-=28)a.box(0,4,z,fire?61:55,fire?72:66,16,dark);
  for(const s of [-1,1]){
    a.box(s*(fire?30:27),24,(join+end)/2,4,5,join-end,trim);
    a.box(s*(fire?30:27),14,(join+end)/2,3,8,join-end,body);
  }
  a.box(0,39,(join+end)/2,28,9,join-end,trim);
  a.box(0,45,(join+end)/2,9,5,join-end,core);
  if(fire)dragon(a);else bell(a);

  const dial=chargeDial(a,id,tail);
  const mesh=new T.Mesh(metres(a),material);
  mesh.name=id;
  mesh.frustumCulled=false;
  const b=new GeoAcc(),magPos=new T.Vector3(0,-.031,-.15);
  const orb=fire?[[0,43],[-20,58],[-87,55],[-111,41]]:[[0,48],[-16,52],[-57,53],[-124,8]];
  loft(b,orb.map(([y,r])=>ring('y',[0,y,0],r,r,8)),body,closed);
  for(const [y,d,c] of [[-10,117,trim],[-27,120,dark],[-43,118,trim],[-61,114,core]] as const)
    b.prim(UNIT.cyl,0,y,0,d,11,d,c);
  b.prim(UNIT.ico,0,-100,0,fire?86:44,52,fire?86:44,core);
  const mag=new T.Mesh(metres(b),material);
  mag.position.copy(magPos);
  mesh.add(mag);
  return {base:id,melee:false,mesh,mag,magPos,magEdge:new T.Vector3(-.045,-.11,0),
    setCharge:fraction=>dial(mesh.geometry,fraction),
    muzzle:new T.Vector3(0,.011,fire?-.845:-.714),sight:new T.Vector3(0,.126,-.124),dot:true};
}
