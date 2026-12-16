import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { SceneryBatch } from '../render/SceneryBatch';
import { quad, shade, tri, type V3 } from '../render/creatures/Sculpt';
import type { Frame } from './CampDetails';
import { UNIT, type GeoAcc } from './Geo';
import type { MapDef } from './MapDef';

const sides=[-1,1];

export function templePalette(map:MapDef) {
  const snow=map.weather.precip==='snow', ash=map.id==='emberfall';
  const stone=snow?0x626f85:ash?0x564143:0x607669;
  const cap=snow?0xc0d6df:ash?0xb67859:0x9ea981;
  const trim=snow?0x263852:ash?0x3d2934:0x224643;
  const gold=ash?0xee8b32:0xddad59;
  const glass=snow?new Color(.33,2.12,2.75):ash?new Color(3.29,.66,.09):new Color(.28,2.34,1.48);
  return {snow,ash,stone,cap,trim,gold,glass};
}

/** The stair widths, treads, passage and platform heights come from the
 * existing shrine. All relief sits on solid risers or above the lintel. */
export function templeFinish(f:Frame,a:GeoAcc,map:MapDef,
  layout:{tiers:number;height:number;radius:number;step:number;slot:number;rise:number;run:number;count:number}) {
  const {tiers,height,radius,step,slot,rise,run,count}=layout;
  const {snow,ash,stone,cap,trim,gold,glass}=templePalette(map);
  const top=tiers*height, roof=top+3.6;
  const p=(x:number,h:number,z:number):V3=>{
    const [u,v]=f.w(x,z);
    return [u,h+f.y0,v];
  };
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|Color)=>f.box(x,y,z,w,h,d,c,false);
  const gem=(x:number,y:number,z:number,r:number,c:number|Color)=>
    a.box(...p(x,y,z),r,r,.115,c,0,0,Math.PI/4);
  // Running bond on the four retaining walls. Split the north and south
  // faces at the existing stair, and keep the stone caps below foot level.
  for(let k=0;k<tiers;k++) {
    const r=radius-step*k, y=k*height, first=a.vertexCount;
    for(const s of sides) {
      const wall=(left:number,right:number,side:boolean)=>{
        const pos=(u:number,h:number)=>side?p(s*(r+.021),y+h,-s*u):p(s*u,y+h,s*(r+.021));
        for(let row=0;row<3;row++) {
          const low=row*.474+.011, high=low+.446, start=left-(row%2)*.697;
          for(let i=0;start+i*1.394<right-.056;i++) {
            const x=start+i*1.394, l=Math.max(x,left)+.017, t=Math.min(x+1.394,right)-.017;
            const c=shade(stone,.844+.299*hash2(i+k*17,row,s*59));
            quad(a,pos(l,low),pos(t,low),pos(t,high),pos(l,high),c);
          }
        }
      };
      wall(-r,r,true);
      wall(-r,-slot,false);
      wall(slot,r,false);
      // Broad weathered flagstones break the horizontal decks into two
      // courses. Leave the centre of the stairs and each carved cap bare.
      for(let j=0;j<2;j++) {
        const edge=r-.124-j*.996;
        const pave=(left:number,right:number,side:boolean)=>{
          const count=Math.ceil((right-left)/1.75), unit=(right-left)/count;
          const pos=(u:number,v:number)=>side?p(s*v,y+height+.014,-s*u):p(s*u,y+height+.014,s*v);
          for(let i=0;i<count;i++) {
            const l=left+i*unit+.018, rightEdge=l+unit-.036;
            const paint=shade(stone,.929+.282*hash2(i+k*19,j,s*47));
            quad(a,pos(l,edge),pos(rightEdge,edge),pos(rightEdge,edge-.951),pos(l,edge-.951),paint);
          }
        };
        pave(-r+step,r-step,true);
        pave(slot,r-.126,false);
        pave(-r+.126,-slot,false);
      }
    }
    if(a instanceof SceneryBatch)a.markCladding(first);
    for(const s of sides){
      b(s*r,y+1.396,0,.177,.201,2*r+.115,cap);
      for(const t of sides) {
        const u=s*(slot+.456), z=t*(r+.117);
        b(s*(r+slot)*.5,y+1.402,t*r,r-slot,.192,.201,cap);
        b(s*(r+slot)*.5,y+1.265,t*r,r-slot,.107,.154,trim);
        b(s*(r-.206),y+.043,t*(r-.189),.61,1.346,.617,shade(stone,1.163));
        b(u,y+.019,z,.784,1.369,.229,trim);
        b(u,y+.123,z+t*.106,.526,1.117,.104,stone);
        gem(u,y+.684,z+t*.207,.449,gold);
        gem(u,y+.684,z+t*.262,.291,k%2?glass:trim);
        b(u,y+1.329,z,.898,.221,.391,cap);
      }
    }
  }
  for(const s of sides) {
    const first=a.vertexCount;
    for(let i=0;i<count;i++) {
      const face=(u:number,h:number)=>p(s*u,rise*i+h,s*(radius-i*run+.029));
      for(let j=0;j<4;j++) {
        const u=j-2;
        quad(a,face(u+.015,.021),face(u+.985,.021),face(u+.985,.31),face(u+.015,.31),
          shade(stone,1.065+.273*hash2(i,j,99)));
      }
      quad(a,face(-2,.314),face(2,.314),face(2,.391),face(-2,.391),i%4===3?gold:cap);
      for(const t of sides) {
        const x=t*1.589, z=s*(radius-(i+.5)*run);
        quad(a,p(x-.075,rise*(i+1)+.011,z+.267),p(x+.075,rise*(i+1)+.011,z+.267),
          p(x+.075,rise*(i+1)+.011,z-.267),p(x-.075,rise*(i+1)+.011,z-.267),gold);
      }
    }
    if(a instanceof SceneryBatch)a.markCladding(first);
  }
  // Paired fluted piers and faceted inlays. Offset the plinths outwards
  // so the inside face stays exactly at the original 70 cm clearance.
  for(const t of sides) {
    for(const h of [0,2.479]) {
      b(t*1.339,top+h,0,1.267,.32,1.361,cap);
      b(t*1.35,top+h+.089,0,1.289,.091,1.427,gold);
    }
    for(const s of sides) {
      const x=t*1.2;
      b(x,top+.32,s*.525,.837,2.161,.153,trim);
      for(const u of sides)b(x+u*.339,top+.32,s*.614,.116,2.174,.147,cap);
      b(x,top+.459,s*.622,.071,1.894,.101,gold);
      gem(x,top+1.412,s*.697,.451,gold);
      gem(x,top+1.412,s*.788,.319,glass);
      b(t*1.725,top+.31,s*.349,.153,2.171,.138,cap);
      f.beam(t*2.24,roof-.019,t*1.277,roof-.741,s*1.089,.177,trim);
    }
    b(0,roof-.719,t*1.209,3.616,.552,.11,trim);
    for(let j=-3;j<=3;j++)gem(j*.47,roof-.444,t*1.328,j===0?.412:.192,j%2?gold:glass);
  }
  b(0,roof-.197,0,4.631,.211,2.926,cap);
  b(0,roof-.338,0,4.164,.137,2.72,gold);
  // The carved sunbird already owns the jungle skyline.
  if(map.id==='jungle')return;
  for(const t of sides) {
    const x=t*1.87;
    b(x,roof,0,.495,.634,.518,trim);
    b(x,roof+.54,0,.636,.145,.653,gold);
    a.prim(UNIT.cone4,...p(x,roof+1.187,0),.83,1.034,.83,cap,0,Math.PI/4);
    if(snow) {
      f.prism(x,roof+.026,0,.964,.543,3.197,trim);
      for(const s of sides) for(let j=0;j<5;j++){
        const u=t*(1.552+j*.16), h=roof-.17;
        tri(a,p(u+s*.076,h,s*1.48),p(u-s*.075,h,s*1.48),p(u,h-.297-hash2(j,t,22)*.392,s*1.512),cap);
      }
    }
    for(const s of sides) {
      f.beam(t*1.628,roof+.037,t*.071,roof+1.806,s*.329,.195,trim);
      f.beam(t*1.671,roof+.139,t*.087,roof+1.941,s*.341,.091,gold);
      if(!snow) {
        f.beam(t*1.233,roof+.459,t*2.225,roof+1.475,s*.343,.198,cap);
        f.beam(t*1.792,roof+1.026,t*1.817,roof+1.795,s*.342,.13,gold);
      }
    }
  }
  // A split lancet framing a faceted sky crystal in the mountain chapel.
  b(0,roof+.011,0,1.178,.186,1.064,trim);
  a.prim(UNIT.ico,...p(0,roof+.791,0),.819,1.391,.812,glass);
  a.prim(UNIT.cyl,...p(0,roof+1.852,0),.495,.411,.495,gold);
  a.prim(UNIT.cone,...p(0,roof+2.811,0),.704,1.827,.716,ash?gold:cap);
}
