import * as T from 'three/webgpu';
import type { FieldWeapon } from '../../sim/FieldCaches';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, shade, type V3 } from '../creatures/Sculpt';
import { closed, metres } from './Tailoring';
import { markSurface } from './Surfaces';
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
  const ceramic=a.pos.length;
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
    // A glazed crest folds back over the temple. The dark incision and
    // irregular gold line run across the raised part of each ceramic scale.
    for(let i=0;i<3;i++){
      const x=s*(64+i*4),y=53-i*18,z=-697+i*3;
      const tip:V3=[s*(110-i*5),100-i*28,z+79-i*6];
      fin(a,[x,y+6,z],[x,y-29,z-22],tip,24,0xe78a39);
      fin(a,[x+s*9,y+3,z+3],[x+s*10,y-23,z-16],tip,17,i===1?0xc34825:body);
      fin(a,[x+s*17,y-5,z+10],[x+s*17,y-9,z+9],
        [tip[0]-s*5,tip[1]-10,tip[2]-12],4,0xffca66);
    }
    // The pupil is a deep slit within a brighter iris.
    a.prim(UNIT.ico,s*75,34,-731,6,20,8,black,.26);
    a.prim(UNIT.ico,s*78,40,-734,4,6,5,0xfff7c2);
    for(let j=0;j<3;j++) {
      const z=-682-j*32;
      fin(a,[s*12,70-j*5,z],[s*46,47-j*5,z-7],[s*44,82-j*6,z+47],16,j===0?gold:body);
    }
  }
  band(a,-813,48,34,body);
  band(a,-829,50,14,gold);
  band(a,-837,39,7,black);
  band(a,-842,31,6,coal);
  markSurface(a,ceramic,'enamel');
}

/** A bell of deep blue enamel with silver flutes and a suspended crystal. */
function bell(a:GeoAcc) {
  const {body,dark}=fieldArms.shatterbell;
  const ceramic=a.pos.length;
  turn(a,[[-436,30],[-478,52],[-492,59],[-540,48],[-574,54],[-602,43]],body);
  markSurface(a,ceramic,'enamel');
  const flutes=a.pos.length;
  band(a,-469,52,19,dark);
  band(a,-485,64,16,ice);
  band(a,-504,58,12,frost);
  for(let j=0;j<8;j++){
    const t=(j+.5)*Math.PI/4, x=Math.cos(t),y=Math.sin(t);
    // Open windows between flutes reveal the crystal and its darker back.
    const rib=(z:number,r:number,w:number,h:number):V3[]=>[
      [x*r-y*w,11+y*r+x*w,z],[x*(r+h),11+y*(r+h),z],
      [x*r+y*w,11+y*r-x*w,z],[x*(r-h),11+y*(r-h),z],
    ];
    loft(a,[rib(-557,46,17,10),rib(-591,56,22,11),rib(-626,69,13,7),
      rib(-660,89,15,10),rib(-672,94,20,9)],(_,n)=>
      n.x*x+n.y*y<0?dark:n.x*y-n.y*x>.1?0x7d9ccc:ice,closed);
    fin(a,[x*56,11+y*56,-566],[x*61,11+y*61,-605],[x*91,11+y*91,-527],20,ice);
    a.prim(UNIT.ico,x*67,11+y*67,-598,16,16,43,frost);
  }
  band(a,-603,44,6,dark);
  const lip=(z:number,r:number)=>ring('z',[0,11,z],r,r,16);
  loft(a,[lip(-655,90),lip(-667,102),lip(-675,99),lip(-681,91),lip(-675,85),
    lip(-655,84),lip(-655,90)],(p,n)=>n.z<-.4?ice:p.z<-663?0x6487c6:dark);
  markSurface(a,flutes,'metal');
  const crystal=a.pos.length;
  loft(a,[[-618,1],[-643,27],[-669,47],[-686,42],[-714,.5]]
    .map(([z,r])=>ring('z',[0,11,z],r,r,6,{rot:Math.PI/6})),
    (_,n)=>n.y>.4?0xdbfaff:n.x>.32?0x46c2ef:n.y<-.44?0x4459cf:0x869dfa,closed);
  markSurface(a,crystal,'crystal');
}

/** The gilt cracks and the light caught in the bell respond to the same
 * steps as the dial. Store only this short run of luminous vertex colours. */
function chargeInlay(a:GeoAcc,fire:boolean){
  const first=a.vertexCount;
  for(const s of [-1,1]){
    if(fire){
      const seam=[[61,19,-766],[66,7,-746],[65,11,-724],[68,-3,-707],[76,5,-680]];
      for(let i=1;i<seam.length;i++){
        const [x,y,z]=seam[i-1],[u,v,w]=seam[i];
        fin(a,[s*x,y-3,z],[s*x,y+3,z],[s*u,v,w],5,0xff8733);
      }
      a.prim(UNIT.ico,s*67,10,-724,8,11,10,coal);
    }else{
      a.prim(UNIT.ico,s*26,11,-671,36,27,48,frost);
      for(let i=0;i<4;i++){
        const t=(i+.5)*Math.PI/4;
        a.prim(UNIT.ico,s*100*Math.sin(t),11+100*Math.cos(t),-670,13,13,17,frost);
      }
    }
    // Echo the same colours beside the dial, visible from first person.
    a.prim(UNIT.ico,s*13,52,fire?185:134,14,10,48,fire?coal:frost);
  }
  const lit=a.col.slice(first*3);
  return (attr:T.BufferAttribute|T.InterleavedBufferAttribute,level:number)=>{
    const k=.19+.81*level;
    for(let i=0;i<lit.length;i+=3)attr.setXYZ(first+i/3,k*lit[i],k*lit[i+1],k*lit[i+2]);
  };
}

/** The enamel gauge fills clockwise. The four large marks each stand for
 * one pulse. Only a step change repaints the first-person geometry. */
function chargeDial(a:GeoAcc,id:FieldWeapon,z:number) {
  const fire=id==='emberwake', {body,dark,trim}=fieldArms[id], core=fire?coal:frost;
  const illuminate=chargeInlay(a,fire);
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
    illuminate(attr,next/steps);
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
  const wrap=a.pos.length;
  a.box(0,0,(join+end)/2,fire?60:54,fire?76:70,join-end,0x67372a);
  for(let z=join-16;z>end;z-=28)a.box(0,4,z,fire?61:55,fire?72:66,16,dark);
  markSurface(a,wrap,'hide');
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
