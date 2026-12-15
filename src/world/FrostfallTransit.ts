import {Color} from 'three/webgpu';
import {UNIT} from './Geo';
import {frostPassage,interchanges} from './FrostPassage';
import {frostGrade} from './Frostfall';
import {stations} from './FrostStation';
import {railRooms} from './FrostRailRooms';
import {railSigns} from './FrostRailSigns';
import {railBatches} from './FrostRailLayer';
import {railSkin} from './FrostRailSkin';
import {railLight} from './FrostRailLight';
import type {FrostWorks} from './FrostfallWorks';

const iron=0x2d3b4a, copper=0xae542e, teal=0x297079, steel=0x677485;
const tile=0xc5b490, brass=0xd89a49, snow=0xe6effb, black=0x172537;
const light=new Color(3.22,1.51,.36),red=new Color(3.24,.21,.05);
const ends=[-1,1];
const signs=ends,slate=steel,ink=iron,pearl=tile,ice=new Color(.31,1.69,2.34),lamp=light,frost=snow;

const openBay=(z:number,margin=0)=>interchanges.some(([v,w])=>Math.abs(z-v)<w/2+margin);

/** Bridge every terrain cut with a two-sided solid deck. A road, ramp and
 * maintenance aisle can occupy different levels in a single street. */
function structure({world,acc}:FrostWorks){
  const room=(x:number,z:number,w:number,d:number)=>
    world.dyn.indoor.add({x,y:3,z,w,d,yaw:0,gallery:false,passage:frostPassage});
  room(-11,-75,13.58,260.5);
  room(9.75,-75,11.1,260.5);
  room(-25,-73.75,15.58,23);
  const slab=(x:number,z:number,w:number,d:number)=>world.box(x,7.48,z,w,.52,d,0,0x657a87);
  const wall=(x:number,z:number,w:number,d:number)=>world.box(x,3,z,w,4.48,d,0,iron);
  slab(12.5,-75,10,265);
  slab(-13.75,-75,12.5,265);
  slab(-27.5,-73.75,15,27.5);
  wall(16.25,-75,2.5,265);
  wall(-33.75,-73.75,2.5,27.5);
  for(const z of [-86.25,-61.25])wall(-26.25,z,12.5,2.5);
  // The west wall has a single unmarked door into the institute basement.
  wall(-18.75,-146.25,2.5,122.5);
  wall(-17.5,-77.5,.5,15);
  wall(-17.5,-63.75,.5,2.5);
  wall(-18.75,-2.5,2.5,120);
  for(const v of [-206.25,56.25]){
    wall(11.25,v,7.5,2.5);
    wall(-12.5,v,10,2.5);
  }
  for(const s of ends){
    // These abutments also enclose the hidden route below North Gate.
    for(const z of [-117.5,-72.5])world.box(s*6,3,z,3,5.12,25,0,steel);
    world.box(s*6,3,-95,3,5,20,0,iron);
    for(const [lo,hi] of [[-210,-130],[-60,60]]){
      let edge=lo;
      for(const [z,w] of interchanges){
        if(z<lo||z>hi)continue;
        const a=acc(s*6,z),start=z-w/2;
        wall(s*6,(start+edge)/2,3,start-edge);
        edge=z+w/2;
        a.box(s*6,7.13,z,3.17,.76,w,teal);
        a.box(s*6,6.74,z,2.74,.09,w,brass);
        for(const t of ends){
          const v=z+t*(w/2-.29);
          a.box(s*6,4.95,v,3.46,3.9,.62,steel);
          a.box(s*6,6.54,v,3.72,.39,.96,brass);
          a.box(s*6,4.12,v,3.72,.31,.92,tile);
        }
        a.box(s*6,6.69,z,1.74,.1,.44,light);
      }
      wall(s*6,(hi+edge)/2,3,hi-edge);
    }
  }
}

function subway({world,acc,nav}:FrostWorks,surface:FrostWorks['acc']) {
  // The carriageway above is a solid ceiling from either side.
  world.box(0,7.48,0,15,.52,120,0,0x667a88);
  world.dyn.indoor.add({x:0,y:3,z:0,w:9.1,d:170,yaw:0,gallery:false,ramps:{length:25,rise:5},passage:frostPassage});
  for(let i=-39;i<=39;i++)acc(0,i*1.5).box(0,3.022,i*1.5,4.24,.052,.34,i%3?0x694d42:iron);
  for(const s of signs){
    acc(0,0).box(s*3.41,3.028,0,2.13,.071,120,slate);
    acc(0,0).box(s*2.47,3.078,0,.12,.035,120,brass);
    for(let i=-5;i<=5;i++){
      const a=acc(s*4,i*10);
      if(openBay(i*10,1))continue;
      for(let j=-1;j<=1;j++)a.box(s*4.036,5.54+j*.25,i*10+2,.07,.08,1.76-((j+i)%3)*.18,pearl);
      a.box(s*4.046,4.89,i*10+2,.07,.16,1.77,brass);
      a.box(s*3.5,6.61,i*10,.21,.2,10,iron);
    }
  }
  for(const s of signs) {
    const a=acc(0,0);
    a.box(s*3.95,6.92,0,.34,.37,120,brass);
    a.box(s*1.69,3.04,0,.15,.09,120,iron);
    surface(0,0).box(s*4.16,8.02,0,.16,.046,120,pearl);
    for(let i=-5;i<=5;i++) {
      const z=i*10;
      const batch=acc(s*4,z);
      if(openBay(z,1))continue;
      batch.box(s*4.32,5.24,z,.32,4.51,.66,slate);
      batch.box(s*2.65,7.34,z,.32,.27,3.47,i%3===0?lamp:ice);
      batch.box(s*4.18,5.22,z,.26,.42,.81,brass);
      batch.box(s*4.1,5.21,z+2,.07,1.34,2.33,i%2?slate:teal);
      if(i%3===0)world.box(s*3.78,3,z-2.5,1.23,1.22,2.7,0,0x6a523e);
    }
    for(const side of signs){
      if(side===1)world.box(s*6,3,72.5,3,5.12,25,0,slate);
      world.box(s*4.8,8,side*72.5,.62,1.05,25,0,iron);
      nav.blockRect(s*4.8,side*72.5,1,12.5,0,false);
      const end=surface(s*4,side*60);
      end.box(s*4.8,9.05,side*72.5,.78,.14,25.14,frost);
      world.box(s*4.8,8,side*84,.77,4.71,.77,0,teal);
      end.box(s*4.8,12.89,side*84,.66,.55,.68,ice);
    }
    const end=surface(0,s*84);
    end.box(0,12.48,s*84,9.42,1.24,.56,ink);
    for(const j of signs) end.box(.43*j,12.46,s*84.34,1.27,.29,.17,ice,0,0,j*.62);
    end.box(0,13.14,s*84,10.64,.16,1.02,frost);
    // Don't route cross-street traffic down the open ramp.
    nav.blockRect(0,s*72,3.8,11,0,false);
  }
}

/** Hollow Station shares the terrain cut with the original line. Two
 * opposing ramps meet above ground in the covered Exchange crossing. */
export function frostTransit(city:FrostWorks){
  const {under,finish}=railBatches(city);
  structure(under);
  subway(under,city.acc);
  stations(under);
  railRooms(under);
  railSigns(city);
  railSkin(city);
  railLight(city);
  const {world,acc,nav}=under;
  const z0=-170;
  world.dyn.indoor.add({x:0,y:3,z:z0,w:9.1,d:130,yaw:0,gallery:false,ramps:{length:25,rise:5},passage:frostPassage});
  world.box(0,7.48,z0,15,.52,80,0,0x586574);
  const a=acc(0,z0);
  // Tram bed, a worn drainage grating and a pair of brass platform edges.
  a.box(0,3.012,z0,4,.018,80,black);
  for(let i=-26;i<=26;i++)a.box(0,3.02,z0+i*1.5,3.9,.05,.22,i%2?0x615151:steel);
  for(const s of ends){
    a.box(s*3.26,3.025,z0,2.44,.055,80,steel);
    a.box(s*2.14,3.066,z0,.13,.03,80,brass);
    a.box(s*1.39,3.041,z0,.12,.067,80,steel);
    city.acc(0,z0).box(s*4.15,8.02,z0,.15,.05,80,tile);
    for(const y of [6.05,6.42]){
      a.prim(UNIT.cyl,s*3.92,y,z0,y<5?.5:.245,80,y<5?.5:.245,y<5?copper:brass,Math.PI/2);
    }
    for(let j=-5;j<=5;j++){
      const z=z0+j*8,b=acc(0,z);
      if(openBay(z,1))continue;
      b.box(s*4.19,4.73,z,.58,3.46,.59,j%3?tile:teal);
      b.box(s*4.07,3.48,z,.84,.91,.83,iron);
      b.box(s*4.07,6.09,z,.9,.27,.76,brass);
      b.prim(UNIT.cyl16,s*3.92,4.38,z+1,.66,.26,.66,steel,Math.PI/2);
      for(let k=0;k<6;k++){
        const t=(k+.5)*Math.PI/12;
        b.box(s*Math.cos(t)*4.1,6+Math.sin(t)*1.43,z,.19+.91*Math.sin(t),.22,.52,
          k===5?brass:steel,0,0,-s*Math.atan2(Math.cos(t)*1.43,Math.sin(t)*4.1));
      }
      b.box(s*3.47,6.22,z,.15,.79,.15,black);
      b.prim(UNIT.cyl,s*3.47,5.86,z,.36,.64,.36,j%3?light:red);
      for(const h of [5.51,6.21])b.prim(UNIT.cyl,s*3.47,h,z,.51,.08,.51,iron);
      for(let k=0;k<7;k++)b.box(s*4.44,3.73,z+.55+k,.09,1.04,.958,(j+k)%5?tile:0x918675);
      if(j%3===1){
        b.prim(UNIT.cyl16,s*3.53,4.85,z+1.9,.96,.15,.96,copper,0,0,Math.PI/2);
        for(let k=0;k<8;k++)b.box(s*3.42,4.85,z+1.9,.08,.079,.84,brass,k*Math.PI/8);
      }
    }
    // Retaining walls follow the 2.5 m terrain samples. Keep the central
    // 9 m strip clear at every elevation, also when the chart points upstairs.
    for(const end of ends){
      const rim=z0+65*end;
      if(end===-1)world.box(s*6,3,-222.5,3,5.1,25,0,steel);
      world.box(s*4.8,8,rim-12.5*end,.6,1.02,25,0,teal);
      nav.blockRect(s*4.8,rim-12.5*end,1,12.5,0,false);
      const b=city.acc(0,rim);
      b.box(s*4.8,9.05,rim-12.5*end,.72,.16,25,snow);
      b.box(s*4.8,10.3,rim,.41,4.6,.51,iron);
      b.prim(UNIT.cyl,s*4.8,12.77,rim,.47,.61,.47,light);
      b.box(s*2.4,12.7,rim,4.86,.18,.25,teal);
      for(let i=0;i<7;i++){
        const z=rim-end*(1+i*3.5),y=frostGrade(0,z);
        b.box(s*4.22,y+1,z,.1,2.07,.13,iron);
        b.box(s*4.22,y+2,z,.16,.15,.22,light);
      }
    }
    nav.blockRect(0,z0+52.5*s,3.8,11.5,0,false);
  }
  // Riveted truss, coloured clerestory and a station clock at the district seam.
  finish();
  const b=city.acc(0,-98);
  for(const s of ends){
    const x=s*6.67;
    world.box(x,8,-98,.8,8.65,.82,0,iron);
    b.box(x,8.9,-98,1.21,1.8,1.21,steel);
    b.box(x,12.38,-98,.99,.19,.98,brass);
    b.box(s*5.79,12.04,-98,2.35,.24,.49,teal,0,0,-s*.74);
    b.prim(UNIT.cyl16,x,16.98,-98,.53,1.34,.53,light);
    for(let j=0;j<5;j++)b.box(s*(1.41+j),15.13,-98,.61,1.76,.19,j%2?teal:brass,0,0,s*.25);
  }
  for(const y of [12.78,15.83])b.box(0,y,-98,14.55,.28,.65,iron);
  b.box(0,16.04,-98,14.9,.17,.84,snow);
  b.prim(UNIT.cyl16,0,16.28,-98,3.46,.55,3.46,brass,Math.PI/2);
  for(const s of ends){
    b.prim(UNIT.cyl16,0,16.28,-98+.3*s,3.08,.12,3.08,black,Math.PI/2);
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      b.box(Math.sin(t)*1.27,16.28+Math.cos(t)*1.27,-98+.39*s,.09,.25,.05,light,0,0,-t);
    }
    b.box(s*.46,16.65,-98+.42*s,1.43,.12,.06,light,0,0,s*.64);
    b.box(-s*.36,16.14,-98+.42*s,1.04,.12,.06,light,0,0,s*.38);
  }
}
