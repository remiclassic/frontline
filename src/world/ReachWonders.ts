import * as THREE from 'three/webgpu';
import { hash2, TAU } from '../core/math';
import { MAT_STONE, type ColliderWorld } from './Colliders';
import type { DynamicWorld } from './Dynamic';
import { GeoAcc, UNIT } from './Geo';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const granite=0x6f6970, ash=0x888189, rim=0xb8a591, slate=0x394057;
const brass=0xd69c51, iron=0x373344, red=0x922f33, blue=0x235579;
const gold=new THREE.Color(3.2,1.47,.31), ice=new THREE.Color(.46,1.94,2.44);
const stones=[0x827675,0x766e69,0x968983,0x766e74,0x95857d];
const east=Math.PI*.5;

/** Open geared halo. Deliberately leaves the sky visible between the spokes. */
function wheel(w:WonderSite, x:number, y:number, z:number, radius:number, speed:number) {
  const a=w.vista, first=a.vertexCount;
  for(let i=0;i<24;i++) {
    const angle=i*TAU/24, c=Math.cos(angle), s=Math.sin(angle);
    a.box(x,y+radius*c,z+radius*s,radius*.13,radius*.111,radius*.276,i%2?brass:0xa46335,angle);
    a.box(x,y+radius*c*1.09,z+radius*s*1.09,radius*.125,radius*.115,radius*.122,iron,angle);
    a.box(x-radius*.066,y+radius*c,z+radius*s,.1,radius*.04,radius*.167,i%3===0?ice:gold,angle);
    if(i%3===0) a.box(x,y+radius*c*.53,z+radius*s*.53,radius*.1,radius*.88,radius*.063,slate,angle);
  }
  a.prim(UNIT.cyl16,x,y,z,radius*.46,radius*.29,radius*.46,brass,0,0,east)
    .prim(UNIT.cyl,x,y,z,radius*.34,radius*.34,radius*.34,iron,0,0,east)
    .prim(UNIT.ico1,x,y,z,radius*.48,radius*.3,radius*.3,ice);
  w.move?.(first,(t,m)=>{
    const u=speed*t, c=Math.cos(u), s=Math.sin(u);
    m.makeRotationX(u).setPosition(0,y-y*c+z*s,z-z*c-y*s);
  });
}

/** Spires, counterweights and the moving clock form one uninterrupted
 * skyline batch. Smaller ornaments live in their own 100 m terrain sectors. */
export function reachSkyline(w:WonderSite) {
  const a=w.vista;
  for(const side of [-1,1]) {
    // Cradle high enough to read over the heads of the camp's infantry.
    const z=side<0?-53:31;
    for(const x of [-620,-590]) {
      for(const d of [-1,1]) a.box(x+3.4*d,49,z,1.3,36,1.7,iron)
        .box(x+3.4*d,38,z,2.2,11,2.6,granite);
      for(let i=0;i<5;i++)a.box(x,35+i*6.86,z,.7,9.45,.65,0x7c5540,0,0,i%2?.79:-.79);
      a.box(x,66,z,10,1.5,5,iron).box(x,67,z,9,.47,4,brass)
        .box(x,68.2,z,6,2.3,2.8,slate).box(x-3.1,68.3,z,.26,.91,1.3,gold);
    }
    a.box(-605,63,z,41,2.5,2.5,slate).box(-605,64.26,z,41,.27,2.65,brass);
    for(let i=0;i<4;i++) {
      const p=z-side*(i*4+2);
      a.box(-590,66,p,2.8,1.3,4.1,i%2?brass:iron);
    }
    a.box(-590,61,z-side*17,.28,11,.28,iron).box(-590,55,z-side*17,1.34,1.9,1.34,brass);
    // Flanking keeps on the iron curtain. Smaller lancets around a central spire.
    for(const [x,p,h,r] of [[380,20,43,8],[380,56,32,7],[244,54,39,8],[607,53,56,10],[-442,104,45,8]]) {
      const y=w.h(x,p*side)-2, z=p*side;
      a.prim(UNIT.cyl,x,y+h/2,z,r*2,h,r*2,granite,0,.3927)
        .prim(UNIT.cyl,x,y+h-1,z,r*2.23,3,r*2.23,rim,0,.3927)
        .prim(UNIT.cyl,x,y+h+3,z,r*1.69,6,r*1.69,iron,0,.3927)
        .prim(UNIT.cone,x,y+h+r*1.39,z,r*2.46,r*1.95,r*2.46,slate)
        .prim(UNIT.cone4,x,y+h+r*2.38,z,r*.29,7,r*.29,brass)
        .prim(UNIT.ico,x,y+h+r*2.38+3,z,.84,1.34,.84,gold);
      for(let i=0;i<8;i++) {
        const t=i*TAU/8, u=Math.sin(t)*r, v=Math.cos(t)*r;
        a.box(x+u*.785,y+h+3,z+v*.785,r*.355,3,r*.113,i%3?gold:0xba6e39,0,t);
        if(i%2===0) a.prim(UNIT.cone,x+u*.92,y+h+3,z+v*.92,r*.39,7,r*.39,slate);
      }
    }
    // Steam flues and Gothic windows opposite the sanctuary gears.
    for(const [x,p,y,h] of [[-42,49,31,29],[-36,49,31,22],[613,39,58,42],[602,41,58,29]]) {
      if(side>0 && x<0) continue;
      const z=p*side;
      a.prim(UNIT.cyl,x,y+h/2,z,4,h,4,iron).prim(UNIT.cyl,x,y+h,z,4.68,1.21,4.68,brass);
      w.smoke(x,y+h+.65,z,'stack');
    }
    a.box(608,87,side*33,9,59,9,ash).box(608,113,side*33,12,2,12,brass)
      .prim(UNIT.cone4,608,124,side*33,13,23,13,slate,0,.78)
      .box(608,107,side*23,5,5,29,granite,side*.42);
  }
  a.box(380,89,0,8,8,26,granite).box(380,93,0,9,1.3,27,rim);
  wheel(w,374.5,91,0,6.1,.114);
  wheel(w,605,109,0,22,.071);
  wheel(w,610,109,0,13,-.122);
}

/** A swallow-tailed standard with a paw in pale gold, facing the advancing line. */
function heraldry(a:GeoAcc,x:number,y:number,z:number,r:number,color:number) {
  a.box(x,y,z,.21,2.74*r,1.45*r,color).box(x,y+1.38*r,z,.45,.13*r,1.84*r,brass);
  for(const s of [-1,1]) {
    a.box(x-.11,y,z+s*.657*r,.06,2.7*r,.064*r,brass)
      .box(x,y-1.37*r,z+s*.4*r,.17,.53*r,.53*r,color,.785);
    a.prim(UNIT.cyl,x-.146,y+.2*r,z+s*.31*r,.202*r,.09,.247*r,0xffdb8a,0,0,east);
    a.prim(UNIT.cyl,x-.146,y+.42*r,z+s*.123*r,.215*r,.09,.274*r,0xffdb8a,0,0,east);
  }
  a.prim(UNIT.cyl,x-.15,y-.09*r,z,.49*r,.09,.62*r,0xffdb8a,0,0,east);
}

export function reachFortifications(w:Omit<WonderSite,'vista'>, col:ColliderWorld, nav:NavGrid, dyn:DynamicWorld) {
  const solid=(x:number,y:number,z:number,width:number,height:number,depth:number,color:number,block=true)=>{
    w.acc(x,z).box(x,y+height*.5,z,width,height,depth,color);
    col.addBox(x,z,width*.5,depth*.5,0,y,y+height,MAT_STONE);
    if(block)nav.blockRect(x,z,width*.5,depth*.5,0);
  };
  for (const s of [-1,1]) {
    for(const [x,z,h,r] of [[380,20,43,8],[380,56,32,7],[244,54,39,8],[607,53,56,10],[-442,104,45,8]]) {
      const y=w.h(x,z*s)-2, a=w.acc(x,z*s);
      col.addCyl(x,z*s,r*.94,y-4,y+h+6,MAT_STONE);
      nav.blockRect(x,z*s,r*.89,r*.89,0);
      for(let i=0;i<8;i++) {
        const theta=TAU*(i+.5)/8, u=x+Math.sin(theta)*r, v=z*s+Math.cos(theta)*r;
        a.box(u,y+h*.42,v,r*.19,h*.89,r*.18,ash,0,theta)
          .box(u,y+h*.87,v,r*.26,.56,r*.29,rim,0,theta);
        a.box(x+(u-x)*.93,y+h*.76,z*s+(v-z*s)*.93,.62,3,.68,iron,0,theta);
      }
      for (const f of [.18,.49,.87])a.prim(UNIT.cyl,x,y+h*f,z*s,2.1*r,.73,2.1*r,ash,0,.3927);
      heraldry(a,x-r-1.25,y+h*.55,z*s,r*.61,x<0?blue:red);
    }
    // Supports outside the dormant beast's footprint, and an avenue of lamps.
    const z=s<0?-53:31;
    for(const x of [-620,-590]) {
      for (const d of [-1,1]) col.addBox(x+3.4*d,z,1.1,1.3,0,31,66,MAT_STONE);
      nav.blockRect(x,z,4.5,1.3,0);
      heraldry(w.acc(x,z),x-4.84,50,z,3.6,blue);
    }
    for (const x of [-631,-618,-602,-584,-565,-543]) {
      if(s<0 && x<=-565)continue; // Keep the repair bay's footpath clear.
      const v=s*8.6, a=w.acc(x,v), y=w.h(x,v);
      a.box(x,y+1.82,v,.22,3.7,.22,iron).box(x,y+3.57,v,.34,.17,.34,brass)
        .box(x,y+3.91,v,.36,.59,.36,gold).prim(UNIT.cone4,x,y+4.36,v,.82,.37,.82,iron,0,.785);
      if (x===-618||x===-543)heraldry(a,x-.11,y+2.32,v+s*.69,.84,blue);
    }
    // Abutments, older fractured ribs and a collapsed span below the new road.
    for(const d of [-1,1]) {
      const x=-205+d*25, z=s*10.8, a=w.acc(x,z);
      solid(x,-5,z,5,37,5,granite);
      a.box(x,31.9,z,6,1.2,6,rim).box(x,32.62,z,3.23,.4,3.23,iron);
      a.box(x,27,z,6,1.95,5.5,slate).box(x,22,z,5.44,.83,5.44,ash);
      a.box(x-d*5,23,z,14,2.65,2.4,slate,0,0,d*.61);
      for(let i=0;i<7;i++) a.prim(UNIT.ico1,x-d*(i*2+4),1+hash2(i,s,d)*3,z+s*i*.7,
        8,7,6,stones[i%5],i*.2,i*.6,.53);
      a.box(x,33.18,z,2.31,.74,2.33,ash).box(x,33.59,z,2.44,.15,2.43,brass)
        .prim(UNIT.cyl,x,34,z,1.26,.82,1.26,iron).prim(UNIT.ico1,x,34.78,z,1.23,1.23,1.23,ice);
      col.addBox(x,z,1.64,1.64,0,32,34.5,MAT_STONE);
      // Steel braces punched through the old pier and a half-unwound hoist.
      for(const side of [-1,1]) a.box(x-d*3.2,21,z+side*1.33,.62,18,.73,0x725141,0,0,d*.32);
      for(let i=0;i<4;i++) a.box(x-d*(7+i*.93),24-i*.65,z,1.24,.45,3.5,ash,0,0,d*.6);
    }
    // Survey each shear face independently, so the broken basalt shelves
    // taper back into the saddle instead of jutting through the road.
    for(let i=0;i<30;i++){
      const z=-155+i*7.15;
      if(Math.abs(z)<17)continue;
      let x=-205;
      while(Math.abs(x+205)<46 && w.h(x,z)<13)x+=s*.5;
      const h=13+15*hash2(i,s,2), a=w.acc(x,z);
      a.prim(UNIT.cyl6,x,h*.5-1,z,6+hash2(i,12,s)*6,h+2,10,stones[i%5],.04,hash2(i,1,s),s*-.09)
        .prim(UNIT.ico,x-s*3,.6,z,9,4+hash2(i,s,54)*7,10,granite,.16,i*.9);
      if(i%3===1)a.prim(UNIT.ico,x-s*1.2,h-.49,z,7,2.9,7,0x697343,.08,i*.1);
    }
    // A steel lintel over the gallery. The walls continue below the raised
    // pavement, leaving the full sunken passage walkable end to end.
    solid(2,27.6,-27+s*3.66,48,4.8,.76,ash);
    for(let i=0;i<9;i++) {
      const x=-20+i*5.5,a=w.acc(x,-27);
      a.box(x,29.83,-27+s*3.1,.28,3.49,.28,iron)
        .box(x,31.12,-27+s*2.8,.16,.92,.16,brass,s*.85);
      if(i%2===0) a.box(x,30.52,-27+s*2.89,.21,.33,.21,gold);
    }
    // Fluted hanging supports and a 27 m curtain with a terrace on either side.
    for(const j of [1,2,3]) {
      const p=s*j*12, a=w.acc(208,p);
      solid(205,30,p,5,30.3,3,granite);
      a.box(204,56,p,8,2,4,rim).box(202,54,p,1.6,3,2.6,slate)
        .box(202,38,p,1.4,6,2.3,ash).box(201,42,p,.47,.38,.98,gold);
      if(j!==1)heraldry(a,201.7,48,p,3.3,red);
    }
    // The iron gate's flanking walls end before the switchback route.
    solid(380,55,s*39,7,27,54,granite,false);
    const a=w.acc(380,s*39);
    for(let i=0;i<18;i++) {
      const p=s*(13.5+i*3);
      a.box(380,82.77,p,7.61,2.11,1.35,ash);
      for(let j=0;j<10;j++) a.box(376.3,60.14+2.27*j,p,.59,2.23,2.96,stones[(j+i)%5]);
      if(i%3===0)a.box(376,69,p,1.5,23,1.4,ash).box(376,80,p,2.2,1,2.2,rim);
    }
    a.box(380,81.5,39*s,8.7,1.2,54,rim);
    // The forecourt arches take their scale from the adjacent pilasters.
    const port=w.acc(551,s*34);
    for(const d of [-1,1]){
      const p=s*34+d*6.5;
      port.box(551,59.57,p,6.32,1.23,5.33,granite)
        .box(551,72,p,6.61,1.16,5.45,slate)
        .box(551,72.66,p,6.78,.22,5.54,brass)
        .prim(UNIT.cone4,551,79,p,6.48,5,6.48,slate,0,.785);
      for (const side of [-1,1]) port.box(551+side*3.12,66,p,.24,10.9,2.47,granite)
        .box(551+side*3.29,66,p,.19,7.56,.34,ice);
    }
    port.box(551,74.36,s*34,6.88,.41,18.63,brass).box(551,75.59,s*34,6.94,.67,18.65,iron)
      .prim(UNIT.cyl,551,74.6,s*34,4.15,7.18,4.15,slate,0,0,east)
      .prim(UNIT.cyl,551,74.6,s*34,3.6,7.41,3.6,brass,0,0,east)
      .box(551,74.6,s*34,7.72,1.85,1.85,ice,.785);
    for (let i=0;i<4;i++) {
      const x=579+i*15, p=s*33;
      solid(x,58,p,7,15,7,granite);
      const b=w.acc(x,p);
      for(let j=0;j<4;j++) {
        const t=TAU*j*.25;
        b.box(x+3.53*Math.sin(t),66,p+3.53*Math.cos(t),2.53,12,.37,slate,0,t)
          .box(x+3.8*Math.sin(t),66,p+3.8*Math.cos(t),.38,9,.23,ice,0,t);
      }
      b.box(x,73.8,p,8,1.6,8,rim).box(x,75,p,7,.73,7,brass)
        .prim(UNIT.cone4,x,80,p,8.1,11,8.1,slate,0,.785);
    }
    col.addBox(608,s*33,4.5,4.5,0,58,115,MAT_STONE);
    for (const x of [613,602]) col.addCyl(x,s*(x===613?39:41),2,58,86,MAT_STONE);
  }
  // A bronze dial under the revolving machine marks the sanctuary floor.
  const dial=w.acc(610,0);
  for(let i=0;i<32;i++){
    const theta=TAU*i/32, u=Math.sin(theta), v=Math.cos(theta);
    dial.box(610+u*15,59.029,v*15,2.89,.062,2.45,i%2?granite:slate,0,theta)
      .box(610+u*15.68,59.068,v*15.68,2.87,.021,.26,brass,0,theta)
      .box(610+u*14.56,59.069,v*14.56,i%4===0?1.72:.43,.03,.34,i%4?rim:ice,0,theta);
    if(i%4===0)dial.box(610+u*10.7,59.033,v*10.7,.26,.075,6.3,brass,0,theta)
      .box(610+u*7.62,59.057,v*7.62,1.45,.06,1.45,slate,0,theta+.785);
  }
  dial.prim(UNIT.cyl16,610,59.026,0,11,.061,11,brass)
    .prim(UNIT.cyl16,610,59.067,0,10.2,.027,10.2,slate)
    .prim(UNIT.cyl,609,59.09,0,3.2,.034,4.4,rim);
  for(const s of [-1,1])dial.prim(UNIT.cyl,610.7,59.09,2.39*s,1.65,.038,1.43,rim)
    .prim(UNIT.cyl,612.31,59.09,.96*s,1.89,.038,1.54,rim);
  solid(2,31.53,-27,48,.57,7.3,granite,false);
  solid(210,29,0,10,30,82,granite,false);
  col.addBox(380,0,4,13,0,85,93,MAT_STONE);
  const wall=w.acc(210,0);
  for(let i=-13;i<=13;i++)wall.box(205,45.2,i*3,.35,27.33,2.95,stones[Math.abs(i)%5]);
  wall.box(205,58.28,0,1.33,1.41,82,rim).box(205,38,0,1.16,.84,82,ash);
  // The ladder terminates at a lip on the parapet. The climber's top-out
  // projects to the upper surface rather than back down the heightfield.
  for(const z of [-30,30]) {
    for(const s of [-1,1])wall.box(204.18,45.74,z+s*.47,.184,27.6,.164,iron);
    for(let j=0;j<76;j++)wall.box(204.05,32.32+j*.351,z,.12,.097,1.14,brass);
    col.addBox(204.75,z,.43,1,0,58.29,59,MAT_STONE);
    dyn.ladders.push({x:203.77,z,yaw:-east,y0:32,y1:59});
  }
}
