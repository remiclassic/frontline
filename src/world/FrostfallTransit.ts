import {Color} from 'three/webgpu';
import {UNIT} from './Geo';
import {frostGrade} from './Frostfall';
import type {FrostWorks} from './FrostfallWorks';

const iron=0x2d3b4a, copper=0xae542e, teal=0x297079, steel=0x677485;
const tile=0xc5b490, brass=0xd89a49, snow=0xe6effb, black=0x172537;
const light=new Color(3.22,1.51,.36),red=new Color(3.24,.21,.05);
const ends=[-1,1];

/** Hollow Station shares the terrain cut with the original line. Two
 * opposing ramps meet above ground in the covered Exchange crossing. */
export function frostTransit({world,acc,nav}:FrostWorks){
  const z0=-170;
  world.dyn.indoor.add({x:0,y:3,z:z0,w:9,d:130,yaw:0,gallery:false,ramps:{length:25,rise:5}});
  world.box(0,7.48,z0,15,.52,80,0,0x586574);
  const a=acc(0,z0);
  // Tram bed, a worn drainage grating and a pair of brass platform edges.
  a.box(0,3.012,z0,4,.018,80,black);
  for(let i=-26;i<=26;i++)a.box(0,3.02,z0+i*1.5,3.9,.05,.22,i%2?0x615151:steel);
  for(const s of ends){
    world.box(s*6,3,z0,3,4.48,80,0,iron);
    a.box(s*3.26,3.025,z0,2.44,.055,80,steel);
    a.box(s*2.14,3.066,z0,.13,.03,80,brass);
    a.box(s*1.39,3.041,z0,.12,.067,80,steel);
    a.box(s*4.46,4.98,z0,.09,1.45,80,teal);
    a.box(s*4.4,5.8,z0,.11,.09,80,tile);
    a.box(s*4.15,8.02,z0,.15,.05,80,tile);
    for(const y of [4.38,6.05,6.42]){
      a.prim(UNIT.cyl,s*3.92,y,z0,y<5?.5:.245,80,y<5?.5:.245,y<5?copper:brass,Math.PI/2);
    }
    for(let j=-5;j<=5;j++){
      const z=z0+j*8,b=acc(0,z);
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
      for(let j=0;j<10;j++){
        const z=z0+end*(41.25+j*2.5),y=frostGrade(0,z)-.3;
        world.box(s*6,y,z,3,8.1-y,2.5,0,steel);
      }
      world.box(s*4.8,8,rim-12.5*end,.6,1.02,25,0,teal);
      nav.blockRect(s*4.8,rim-12.5*end,1,12.5,0,false);
      const b=acc(0,rim);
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
  const b=acc(0,-98);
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
