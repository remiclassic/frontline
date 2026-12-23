import { Color } from 'three/webgpu';
import { hash2 } from '../core/math';
import { CULTURE } from '../render/creatures/Culture';
import { loft, mix, quad, ring, shade, tri, type V3 } from '../render/creatures/Sculpt';
import { lantern, type Frame } from './CampDetails';
import { MAT_STONE, MAT_WOOD, type ColliderWorld } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { FINISH } from './Finishes';
import { masonry, spire } from './Keep';
import type { ObjectiveDef } from './Layout';
import type { NavGrid } from './NavGrid';
import { market } from './Settlement';
import { carvedGable, tileRoof } from './BuildingFinish';
import { cottageInterior } from './CottageInterior';
import { displayShelf, guildSign, shopPoint as point, type Trade } from './Shopfittings';
import { cascade } from './Orchard';
import type { WorldBuilder } from './WorldBuilder';

const oak = 0x875334, beam = 0x513021, brass = 0xe8ad54, slate = 0x3e5267;
const red = CULTURE.nwc.primary, glass = new Color(2.85, 1.31, .29);
const amber = new Color(1.975,.76,.187), dusk = new Color(1.748,.667,.244), shut = 0x344052;
const sides = [-1, 1];
type Plot = [x:number, z:number, degrees:number, width:number, depth:number,
  eave:number, rise:number, plaster:number, roof:number, cloth?:number, guild?:Trade];
type GroundFrame = Frame & { yaw:number; groundedBox:Frame['box'] };

// The north row steps back with the turn to Orchard Gate. Leave the two
// approaches to the arch open and a separate cut through the southern yards.
const plots:Plot[] = [
  [-178, 14, 137, 11.8, 8.8, 5.95, 4.3, 0xcca779, slate, red, 'mill'],
  [-163, 12, 172, 9.1, 8, 5.2, 2.6, 0xd2ae81, 0x773d2c, 0x336761],
  [-149, 6, 148, 10.3, 9.2, 5.96, 6.17, 0xe8d5af, 0x495972, 0xb97932, 'fruit'],
  [-135, 4, 169, 8.6, 6.8, 3.6, 3.4, 0xe6ccaa, 0x8f4936],
  [-121, -2, 148, 10.4, 8.1, 5.32, 2.85, 0xcdb086, 0x683d33, red],
  [-177, 56, 32, 9.7, 8.7, 5.4, 5.77, 0xe7cfae, 0x415465, 0x326660, 'medic'],
  [-163, 55, 8, 11, 8.4, 5.36, 3.47, 0xdabb8f, 0x394353, red],
  [-151, 58, 13, 7.6, 7.3, 4.3, 3.3, 0xe2c7a5, 0x7d4532],
  [-121, 37, 64, 11.9, 9.2, 6, 5.13, 0xdac2a0, slate, red, 'inn'],
  [-117, 51, 72, 8.6, 8.2, 4.4, 3.2, 0xc79b73, 0x684035],
  [-139, 76, 28, 8.4, 7, 3.5, 3.2, 0xd8ba8a, 0x7c402e],
  [-158, -7, 156, 8.6, 7, 4.4, 3.8, 0xe3c9a8, 0x70422f],
];

/** Staggered laps sit on the original roof prism. The narrow visible gaps
 * reveal its dark underlay. The last course ends at the breakaway bay. */
function shingles(a:GeoAcc, p:(x:number,y:number,z:number)=>V3, hw:number, h:number,
  rise:number, front:number, back:number, color:number, seed:number) {
  const rows=Math.ceil(Math.hypot(hw,rise)/.565), n=Math.ceil((back-front)/.627);
  const step=(back-front)/n;
  for(const s of sides) {
    for(let row=0;row<rows;row++) {
      const lap=row/rows, eave=(row+1)/rows;
      const at=(t:number,z:number,lift:number)=>p(s*hw*t,h+rise*(1-t)+lift,z);
      for(let i=0;i<n+row%2;i++) {
        const lo=Math.max(front,front+(i-.5*(row%2))*step);
        const hi=Math.min(back,front+(i+1-.5*(row%2))*step);
        const k=hash2(i,row,s*seed);
        const l=s>0?lo+.009:hi-.009, r=s>0?hi-.009:lo+.009;
        const hue=mix(color,0x9eb1c5,.064+k*.26);
        const y=.101+.033*k;
        quad(a,at(lap,l,.042),at(lap,r,.042),at(eave,r,y),at(eave,l,y),shade(hue,.86+.15*hash2(i,seed,row)));
        // A short dark edge on the exposed ends. Shorter slopes use the
        // same underlay with a painted joint rather than extra faces.
        if(row===rows-1 || i===0) {
          quad(a,at(eave,l,y),at(eave,r,y),at(eave,r,0),at(eave,l,0),shade(color,.7));
        }
      }
    }
  }
}

/** Fold each leaf around its midrib. Clusters follow a common trail, with
 * the lighter leaves on the exposed side of the vine. */
function vines(f:Frame,a:GeoAcc,x:number,y:number,z:number,width:number,drop:number,seed:number) {
  const p=(u:number,v:number,d:number)=>point(f,u,v,d);
  const n=Math.ceil(width*3.35);
  for(let i=0;i<n;i++) {
    const origin=x+((i+.5)/n-.5)*width;
    const length=drop*(.25+.9*hash2(i,seed,32));
    const leaves=Math.ceil(length/.183)+2;
    for(let j=0;j<leaves;j++) {
      const h=hash2(i,j,seed), k=j/leaves;
      const u=origin+.13*Math.sin(k*5+seed+i), v=y+.14-length*k;
      const d=z-.21*h, r=.175*(1.37-k*.69), sign=j%2?1:-1;
      const tip=p(u+.93*r*sign,v-1.49*r,d-.06);
      const foot=p(u-.35*r*sign,v+.29*r,d);
      const left=p(u-.79*r,v-.61*r-.4*sign*r,d-.15);
      const right=p(u+.79*r,v-.61*r+.4*sign*r,d-.076);
      const tint=mix(0x3a562e,0xa5ac3d,h*.75+.17*(1-k));
      tri(a,foot,tip,left,tint,.76);
      tri(a,foot,right,tip,tint);
    }
  }
}

/** Projecting upper floor of a merchant's house. Build during house.trim so
 * the shop, chimney, sign and cloth all fall with their supporting shell. */
function shop(f:Frame, a:GeoAcc, plot:Plot, yaw:number, cloth:number) {
  const [, , ,w,d,h,rise,wall,roof,,guild] = plot;
  const hw=w/2, hd=d/2, face=-hd-.49, west=Math.cos(yaw)>0 ? -1 : 1;
  const frontage=guild==='mill'||guild==='medic';
  const light=(bay:number)=>hash2(plot[0],plot[1],bay);
  const p=(x:number,y:number,z:number)=>point(f,x,y,z);
  const b=(x:number,y:number,z:number,sx:number,sy:number,sz:number,c:number|Color)=>
    f.box(x,y,z,sx,sy,sz,c,false);
  if(guild) shingles(a,p,hw+.4,h,rise,-hd-.462,d*.3+.394,roof,plot[0]+plot[1]);

  // Limewash weathers in broad patches in the bays between timbers.
  for(const s of sides) {
    const lengths=[0,.28,.47,.568,1];
    for(let i=0;i<lengths.length-1;i++) {
      const left=(hw+.36)*lengths[i],right=(hw+.36)*lengths[i+1];
      const q=(u:number,t:number)=>p(s*u,h+t*rise*(1-u/(hw+.36)),face);
      const color=shade(wall,.82+light(s*(i+92))*.195);
      const l=s>0?left:right,r=s>0?right:left;
      quad(a,q(l,0),q(l,.87),q(r,.87),q(r,0),color);
      quad(a,q(l,.87),q(l,1),q(r,1),q(r,.87),shade(color,.86));
    }
  }
  b(0,2.89,-hd-.16,w+.19,h-2.89,.61,wall);
  b(0,2.77,face,w+.46,.27,.32,beam);
  b(0,h-.19,face,w+.88,.25,.29,beam);
  b(0,h,face-.08,.18,rise,.22,beam);
  if(guild) {
    b(0,h+rise+.089,-d*.1,.255,.205,d*.8+1.19,shade(roof,1.08));
    b(0,h+rise-.12,face-.237,.247,.609,.234,beam);
    b(0,h+rise+.287,face-.232,.31,.109,.321,brass);
    f.prism(0,h+rise+.38,face-.237,.397,.351,.373,roof);
  }
  for(const s of sides) {
    f.beam(0,h+rise,s*(hw+.46),h,face-.14,.31,beam);
    f.beam(0,h+rise+.097,s*(hw+.46),h+.097,face-.297,.087,0xb27d50);
    f.beam(0,h+rise+.205,s*(hw+.46),h+.205,face-.151,.132,shade(roof,1.08));
    f.beam(s*(hw+.45),h,s*(hw+.92),h-.13,face-.14,.285,beam);
    f.beam(s*(hw-.25),h,s*.25,h+rise*.79,face-.127,.172,oak);
    b(s*hw*.47,h,face-.06,.16,rise*.536,.17,oak);
    // Sunk tie rods and pin heads catch the light at the joins.
    for(const u of [.28,.72,.96]) {
      const x=s*hw*u;
      b(x,h-.257,face-.161,.19,.358,.071,0x393439);
      b(x,h-.112,face-.205,.093,.089,.044,brass);
    }
    f.beam(0,h+.032,s*(hw+.42),h+.032,face-.176,.064,0xb27b45);
    const side=s*(hw+.08);
    b(side,.4,0,.22,h-.4,.21,beam);
    for(const y of [.39,2.74,h-.24]) b(side,y,0,.23,.21,d+.53,beam);
    for(const end of sides) {
      b(side,.4,end*(hd-.15),.21,h-.4,.25,beam);
      const x=s*(hw+.16), z=end*d*.21;
      b(x,3.28,z,.16,1.58,1.29,beam);
      b(x+s*.09,3.44,z,.07,1.25,1.03,end===1?shut:dusk);
      b(x+s*.13,3.41,z,.09,1.35,.082,oak);
      b(x+s*.14,4.1,z,.09,.093,1.1,oak);
      b(x,3.23,z,.52,.135,1.63,oak);
      const run=hd-1.62;
      a.box(...p(side,1.58,end*(1.41+run*.5)),.19,Math.hypot(run,2.13),.17,
        oak,Math.atan2(end*run,2.13),yaw);
    }
    b(s*(hw-.12),.29,-hd-.116,.27,h-.24,.29,beam);
    b(s*1.13,.074,-hd-.111,.19,2.79,.22,beam);
    const x=s*hw*.6;
    b(x,.71,-hd-.05,1.96,1.56,.2,beam);
    b(x,.84,-hd-.154,1.65,1.23,.068,s===west ? amber : light(4)>.56?shut:dusk);
    b(x,1.47,-hd-.214,1.76,.093,.092,oak);
    b(x,.71,-hd-.24,2.13,.15,.51,oak);
    b(x,2.132,-hd-.178,2.16,.177,.32,oak);
    b(x,2.304,-hd-.218,2.19,.061,.36,0xb87c4e);
    for(const m of sides) b(x+m*.289,.72,-hd-.19,.091,1.51,.11,oak);
    if(guild && (guild==='medic' || s===west)) {
      // Herb boxes sit under the display sill, outside the swinging doors.
      b(x,.37,face-.061,1.99,.364,.464,oak);
      b(x,.662,face-.091,2.037,.11,.492,0xb97b41);
      for(const e of sides) b(x+e*.74,.344,face-.132,.107,.422,.47,0x53453c);
      for(let j=-3;j<=3;j++) {
        const u=x+j*.254;
        a.prim(UNIT.ico,...p(u,.835,face-.134),.42,.31+light(61+j)*.37,.47,j%2?0x687831:0x4e7135);
        if(j%2) a.prim(UNIT.ico,...p(u,1.069,face-.271),.16,.14,.16,guild==='medic'?0xaf89dc:0xf0b14e);
      }
    }
    f.beam(s*(hw-.25),3.01,s*hw*.76,h-.15,face-.091,.19,oak);
    f.beam(s*(hw-.25),h-.26,s*hw*.785,3.081,face-.143,.109,oak);
    for(const u of [.975,.26]) b(s*u*hw,2.91,face-.06,.19,h-2.96,.21,beam);
    b(s*hw*.28,h+.01,face-.054,.149,rise*.705,.141,oak);
    b(s*hw*.568,h+.01,face-.054,.126,rise*.439,.14,oak);
    // Weathered foundation stones beneath each display.
    for(let i=0;i<5;i++) {
      const len=(hw-1.12)/5;
      b(s*(1.1+(i+.5)*len),.075,-hd-.115,len-.039,.46,.16,i%2?0x9b8671:0x867565);
    }
  }
  for(const n of [-1,0,1]) {
    const x=n*w*.275;
    if(frontage && !n) {
      // The first two trades along the road have hanging painted boards
      // in the middle bay instead of a third identical upper window.
      for(const t of sides) {
        b(t*.875,4.341,face-.372,.054,.831,.051,brass);
        b(t*.875,5.122,face-.166,.124,.155,.627,beam);
        f.beam(t*1.448,4.806,t*1.006,5.203,face-.176,.098,oak);
      }
      guildSign(f,a,0,4.047,face-.342,-1,1.49,shade(cloth,.56),guild);
      continue;
    }
    const lit=light(n+11);
    b(x,3.28,face-.103,1.45,1.58,.19,beam);
    b(x,3.4,face-.205,1.17,1.28,.054,lit<.52?shut:lit<.8?dusk:amber);
    b(x,3.33,face-.253,.099,1.41,.074,oak);
    b(x,4.14,face-.246,1.23,.094,.084,oak);
    b(x,3.2,face-.188,1.69,.151,.55,oak);
    b(x,4.791,face-.19,1.72,.159,.426,beam);
    b(x,4.941,face-.24,1.78,.056,.51,0xb97e51);
    b(x,3.318,face-.421,1.62,.055,.103,0xb37c48);
    for(const s of sides) {
      const closed=lit<.21, u=x+s*(closed?.319:.92), z=face-(closed?.332:.133);
      b(u,3.39,z,closed?.613:.41,1.32,.129,shade(cloth,.81));
      for(const y of [3.56,4.41]) b(u,y,z-.066,closed?.61:.42,.101,.084,oak);
      b(x+s*.65,3.317,face-.256,.105,1.47,.173,oak);
      if(!closed) f.beam(u-.15,3.66,u+.15,4.41,z-.086,.071,oak);
    }
    if(frontage) {
      const zi=face-.429;
      b(x,3.102,zi,1.842,.323,.508,oak);
      b(x,3.355,zi,1.944,.096,.569,FINISH.timber[2]);
      for(const t of sides)b(x+t*.72,3.071,zi,.088,.368,.538,FINISH.iron[0]);
      for(let j=-3;j<=3;j++) {
        const u=x+j*.242;
        a.prim(UNIT.ico,...p(u,3.467+.114*light(j+42),zi-.084),.419,.399,.452,
          j%2?FINISH.fern[0]:FINISH.fern[1],0,j);
        const flower=guild==='medic'?(j%2?0xc17cd9:0xf1bdec):j%2?0xe16149:0xffb537;
        a.prim(UNIT.ico,...p(u,3.558+.129*light(j+43),zi-.212),.241,.218,.214,flower,0,j);
      }
      vines(f,a,x+.463*n,3.492,zi-.294,.844,.569,plot[0]+n);
    }
  }
  if(guild) {
    const end=guild==='medic'?west:-west;
    vines(f,a,end*(hw-.421),h-.095,face-.224,1.39,2.57,plot[0]);
    vines(f,a,end*(hw-1.579),h-.093,face-.214,1.08,.73,plot[1]);
  }
  if(guild==='mill') {
    // An iron hoist wheel over the flour loft. A pair of oak braces
    // carries the axle out past the eaves on the approach side.
    const y=h+1.62, z=face-1.12;
    for(const s of sides) {
      b(.57*s,y-.31,face-.63,.21,.27,1.67,oak);
      a.box(...p(.57*s,y-.92,face-.47),.18,1.73,.18,beam,-.83,yaw);
    }
    const hub=(depth:number,size:number,d:number,c:number)=>
      a.prim(UNIT.cyl16,...p(0,y,depth),size,d,size,c,Math.PI/2,yaw);
    hub(face-.8,.63,1.62,0x34363b);
    hub(z-.46,.88,.22,brass);
    hub(z-.61,.46,.16,beam);
    for(let i=0;i<20;i++){
      const t=i*Math.PI/10, u=Math.cos(t), v=Math.sin(t);
      a.box(...p(1.74*u,y+1.74*v,z),.27,.58,.47,0x414048,0,yaw,t);
      a.box(...p(1.87*u,y+1.87*v,z-.25),.075,.603,.077,0xaf7854,0,yaw,t);
      if(i%2===0) a.box(...p(.91*u,y+.91*v,z),1.51,.158,.25,0x604331,0,yaw,t);
    }
  } else {
    b(0,h+.28,face-.19,1.36,1.42,.19,beam);
    b(0,h+.43,face-.3,1.06,1.1,.07,rise>4?amber:shut);
    b(0,h+.36,face-.36,.125,1.26,.077,oak);
    b(0,h+.95,face-.36,1.19,.105,.082,oak);
    b(0,h+.21,face-.24,1.68,.15,.49,oak);
  }
  if(guild==='fruit' || guild==='inn') {
    // A loft balcony, supported by short diagonal braces.
    const wide=w*.61;
    b(0,3.14,face-.8,wide,.21,1.57,oak);
    b(0,3.98,face-1.53,wide+.1,.12,.151,beam);
    for(let i=0;i<=12;i++) b((i/12-.5)*wide,3.27,face-1.53,.119,.79,.147,i%3?oak:beam);
    for(const s of sides) {
      const x=s*wide/2;
      b(x,3.98,face-.808,.143,.123,1.49,beam);
      b(x,3.27,face-.79,.121,.79,.144,oak);
      b(x*.67,3.45,face-1.66,1.77,.33,.37,oak);
      vines(f,a,x*.67,3.73,face-1.799,1.65,.704,73*s);
      for(let i=-3;i<=3;i++) {
        const u=x*.67+i*.236;
        a.prim(UNIT.ico,...p(u,3.82,face-1.702),.39,.45,.43,i%2?0x526234:0x778435);
        if(i%2===0) a.prim(UNIT.ico,...p(u,4.035,face-1.77),.21,.2,.216,guild==='fruit'?0xea8752:0xffdfa6);
      }
    }
  }
  if(guild==='medic' || guild==='inn' || guild==='fruit') {
    // Short cross gables cut into the west slope in front of the breakable
    // roof section. The dormer face is visible from the arrival road.
    const side=west*hw*.821, v=-hd*.42, y=h+rise*.253, r=side-west*1.41;
    b(r,y-.21,v,2.84,1.86,2.03,shade(wall,.92));
    f.prism(r,y+1.64,v,2.69,1.21,3.32,shade(roof,.76),Math.PI/2);
    shingles(a,(u,h,z)=>p(r+z,h,v-u),1.345,y+1.64,1.21,-1.66,1.66,roof,plot[1]);
    b(side+west*.013,y+.033,v,.15,1.29,1.26,beam);
    b(side+west*.092,y+.16,v,.057,1.02,1.013,guild==='inn'?dusk:shut);
    b(side+west*.17,y+.171,v,.12,1.031,.113,oak);
    b(side+west*.154,y+.647,v,.129,.106,1.14,oak);
    b(side,y-.11,v,.61,.181,1.73,beam);
    for(const s of sides) b(side,y-.19,v+s*.98,.18,1.85,.175,oak);
    b(side+west*.21,y+1.52,v,.21,.177,2.55,beam);
  }

  // Slung canvas, cut and hemmed in narrow strips. Give the underside its
  // own darker colour since the street camera walks under the entire awning.
  const span=w*.42, reach=2.85;
  const hem=(x:number,t:number,drop=0)=>p(x,3.03-.59*t-.186*Math.sin(Math.PI*t)-drop
    +.055*t*Math.cos(3.5*x)-.134*t*(1-x*x/(span*span)),face-t*reach-.027*Math.sin(x*3.47)*t);
  for(let i=0;i<11;i++) {
    const l=span*(2*i/11-1), r=l+span*2/11;
    const color=(frontage?i%2:i%3)===1 ? FINISH.canvas[1] : mix(cloth,0xeac19c,.079+.104*light(i+47));
    for(let j=0;j<3;j++) {
      const u=j/3, v=(j+1)/3;
      quad(a,hem(l,u),hem(r,u),hem(r,v),hem(l,v),shade(color,.97+.028*j));
      quad(a,hem(l,u),hem(l,v),hem(r,v),hem(r,u),shade(color,.7));
    }
    const middle=(l+r)*.5;
    for(const t of sides) {
      const u=t<0?l:middle,v=t<0?middle:r;
      const lo=t<0?.191:.313,hi=t<0?.313:.191;
      const left=hem(u,1,lo),right=hem(v,1,hi);
      quad(a,hem(u,1),hem(v,1),right,left,shade(color,.882));
      quad(a,left,right,hem(v,1,hi+.047),hem(u,1,lo+.047),FINISH.brass[2]);
    }
  }
  // The centre of the awning sags between the two brackets.
  for(const s of sides) {
    f.beam(0,2.19,s*span,2.364,face-reach+.087,.114,beam);
    a.box(...p(s*span,2.683,face-reach*.5),.111,.123,Math.hypot(reach,.59),oak,-.204,yaw);
    a.box(...p(s*span,2.187,face-.641),.137,.143,2.37,beam,.406,yaw);
    if(guild){
      const x=s*1.498,z=face-.791;
      b(x,2.238,z,.061,.553,.067,FINISH.iron[0]);
      b(x,2.733,face-.428,.137,.144,1.066,oak);
      lantern(f,x,1.724,z,1.289);
      b(s*span,2.223,face-reach,.236,.242,.243,oak);
      b(s*span,2.256,face-reach-.13,.148,.174,.036,brass);
    }
  }

  // Signboards face arriving travellers. A commandeered shop now wears a
  // field hospital cross over the brewer's round wooden board.
  const u=west*(hw-.54), v=face-1.93;
  b(u,5.02,face-1.11,.144,.155,2.66,beam);
  for(const s of sides) b(u,4.53,v+s*.32,.061,.56,.06,brass);
  const board=(radius:number,depth:number,color:number)=>
    a.prim(UNIT.cyl16,...p(u,3.951,v),radius*2,depth,radius*2,color,0,yaw,Math.PI/2);
  board(.821,.156,beam); board(.745,.192,brass); board(.659,.222,cloth);
  if(guild==='medic') {
    b(u,3.46,v,.29,.98,.28,0xffedc2);
    b(u,3.82,v,.29,.28,.98,0xffedc2);
  } else if(guild==='fruit') {
    for(const s of sides) a.prim(UNIT.ico,...p(u,3.79,v+s*.158),.43,.59,.49,red,0,yaw);
    a.box(...p(u,4.19,v+.07),.28,.149,.41,0x405833,-.44,yaw);
  } else {
    // Three ears of grain on the bakers' and brewers' boards.
    for(let i=-1;i<=1;i++) a.box(...p(u,3.916,v+i*.2),.248,.81,.116,0xffd57d,i*.41,yaw);
  }
  if (cloth===red) {
    // Paired brick pots just inside the fixed gable.
    const x=west*w*.24,z=-hd+1.03;
    b(x,h+rise*.25,z,.76,rise*.75+.28,.954,0x7a4938);
    for(let j=0;j<7;j++) {
      const tint=shade(0xad654d,.74+.26*light(j+38));
      const width=j%2?.29:.47;
      b(x+(.354-width/2),h+rise+.056-j*.239,z-.48,width,.204,.067,tint);
      b(x-.285,h+rise+.056-j*.239,z-.304,.227,.204,.437,shade(tint,.91));
    }
    b(x,h+rise+.143,z,.86,.121,1.08,0xb48361);
    b(x,h+rise+.24,z,.92,.19,1.17,0x463837);
    for(const s of sides) {
      f.cyl(x,h+rise+.4,z+s*.24,.189,.59,0x8d4931,false);
      f.cyl(x,h+rise+.94,z+s*.24,.22,.11,0x5a3e37,false);
    }
  }
}

function bellTower(f:GroundFrame,a:GeoAcc,nav:NavGrid) {
  const [x,z]=f.w(0,0);
  f.groundedBox(0,-.38,0,4.25,9.94,4.25,0xb5a082,true);
  nav.blockRect(x,z,2.125,2.125,f.yaw);
  for(const h of [.35,4.24,9.32,12.79]) f.box(0,h,0,4.77,.35,4.77,beam,false);
  for(const s of sides) {
    for(const e of sides) {
      f.box(s*2,.55,e*2,.34,12.36,.34,oak,false);
      f.beam(s*2.06,11.67,s*.94,12.91,e*2,.187,beam);
      for(let i=0;i<7;i++) {
        const w=i%2?.69:.46;
        f.box(s*(2.234-w*.5),-.09+i*.56,e*2.061,w,.53,.39,i%2?0x9d917f:0xcaba9e,false);
      }
      f.beam(s*2,8.11,s*.71,9.49,e*2.168,.183,oak);
      f.box(s*1.47,3.13,e*2.306,.14,.13,.87,beam,false);
      lantern(f,s*1.47,2.43,e*2.63,1.6);
    }
    f.banner(0,8.96,s*2.271,2.32,red);
    f.box(s*2.16,5.48,0,.177,2.14,1.09,beam,false);
    f.box(s*2.26,5.6,0,.09,1.83,.72,glass,false);
    f.box(s*2.3,6.64,0,.11,.135,.92,oak,false);
  }
  // Orders requisitioning the market hang under the town bell.
  for(let j=0;j<5;j++) f.box(0,1.01+j*.337,-2.206,2.23,.318,.13,oak,false);
  for(const s of sides) {
    f.box(s*.47,1.2+(s+1)*.061,-2.28,.77,1.18,.036,s<0?0xcba46c:0xe5cea0,false);
    for(let j=0;j<4;j++) f.box(s*.47,1.61+j*.146,-2.307,.47-(j%2)*.18,.033,.033,beam,false);
    f.box(s*.47,1.419,-2.329,.15,.121,.061,red,false);
  }
  f.box(0,2.671,-2.28,2.45,.136,.58,beam,false);
  f.box(0,4.52,0,4.41,.18,4.41,0xd0bc9f,false);
  f.box(0,9.69,0,4.44,.184,4.44,brass,false);
  // Flared bell with a raised lip. Leave the gantry open so its profile
  // reads against the sky from either branch of the trading street.
  const bell=(h:number,r:number)=>ring('y',[x,f.y0+h,z],r,r,12);
  loft(a,[bell(10.639,1.212),bell(10.863,1.147),bell(11.167,.897),bell(11.882,.658),
    bell(12.137,.619),bell(12.378,.264)],FINISH.brass[1],{capEnd:true});
  loft(a,[bell(10.626,1.235),bell(10.741,1.222)],FINISH.gold[2]);
  loft(a,[bell(11.093,.991),bell(11.183,.929)],FINISH.gold[1]);
  f.cyl(0,10.437,0,.124,1.609,beam,false);
  a.prim(UNIT.ico,...point(f,0,10.43,0),.53,.553,.53,brass);
  for(const t of sides) {
    f.box(0,12.848,t*2.379,4.758,.109,.127,brass,false);
    f.box(t*2.379,12.848,0,.127,.109,4.758,brass,false);
    for(const s of sides) {
      f.box(s*2,9.844,t*2,.498,.292,.483,beam,false);
      f.box(s*2,10.087,t*2,.512,.105,.513,brass,false);
      f.box(s*2,12.601,t*2,.53,.227,.533,brass,false);
      f.box(s*2.192,5.133,t*1.987,.127,3.78,.19,beam,false);
    }
  }
  f.box(0,12.35,0,.29,.32,4.11,beam,false);
  spire(a,x,f.y0+13.23,z,3.58,6.63,{...masonry('rain'),roof:slate});
}

/** A wicker hamper with a bound rim and the last apples of the harvest. */
function hamper(f:Frame,a:GeoAcc,x:number,y:number,z:number,fruit:number) {
  for(let i=0;i<6;i++) f.cyl(x,y+i*.087,z,.29+i*.024,.088,i%2?0xab743c:0x714729,false);
  for(let i=0;i<5;i++) {
    const t=i*Math.PI*.4;
    a.prim(UNIT.ico,...point(f,x+.224*Math.sin(t),y+.54,z+.224*Math.cos(t)),.25,.256,.24,fruit);
  }
  a.prim(UNIT.ico,...point(f,x,y+.62,z),.287,.27,.28,0xcb8c25);
}

/** Shippers have left one laden wagon and its shafts in the trading yard. */
function appleCart(f:GroundFrame,a:GeoAcc,nav:NavGrid) {
  const [x,z]=f.w(0,0);
  nav.blockRect(x,z,1.07,1.45,f.yaw,false);
  f.box(0,.28,0,1.84,1.02,2.88,beam,true,MAT_WOOD);
  f.box(0,.645,0,2.23,.197,3.11,oak,false);
  for(const s of sides) {
    f.box(s*.66,.54,-2.56,.136,.148,2.48,oak,false);
    for(let i=0;i<3;i++) {
      f.box(s*.961,.86+i*.178,0,.141,.148,3.08,i===1?oak:0x98633a,false);
      f.box(0,.86+i*.178,s*1.46,1.86,.148,.139,oak,false);
    }
    for(const end of sides) f.box(s*.981,.699,end*1.399,.179,.788,.177,beam,false);
    const wheel=(y:number,v:number)=>point(f,s*1.179,y+.716,v+.24);
    a.prim(UNIT.cyl,...wheel(0,0),.31,.56,.31,brass,0,f.yaw,Math.PI/2);
    for(let i=0;i<12;i++) {
      const t=i*Math.PI/6;
      a.box(...wheel(.683*Math.cos(t),.683*Math.sin(t)),.213,.12,.374,0x443533,t,f.yaw);
      if(i%2===0) a.box(...wheel(0,0),.124,1.31,.084,0xa67241,t*.5,f.yaw);
    }
    for(let i=-1;i<=1;i++) hamper(f,a,s*.446,1.29,.873*i,i===0?0x789332:0xb92d26);
  }
}

/** Ropes tie adjacent stalls together on the same side of the road.
 * Both anchors are permanent, unlike the destructible houses behind them. */
function bunting(a:GeoAcc,start:V3,end:V3,n:number) {
  const at=(t:number):V3=>[
    start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t-3.62*t*(1-t),
    start[2]+(end[2]-start[2])*t,
  ];
  for(let i=0;i<n;i++) {
    const [x,y,z]=at(i/n), [u,v,w]=at((i+1)/n);
    const run=Math.hypot(u-x,w-z);
    a.box((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(run,v-y)+.014,.038,.039,
      beam,0,Math.atan2(z-w,u-x),Math.atan2(v-y,run));
    const l=at((i+.14)/n),r=at((i+.86)/n),tip=at((i+.53)/n);
    tip[1]-=.63+.23*Math.sin(i*3.77);tip[2]+=.12;
    const cloth=[red,0xe9b451,0xffe7bc,0x2e685c][i%4];
    if(i%5===2) {
      const [u,h,v]=at((i+.5)/n);
      a.box(u,h-.12,v,.045,.3,.045,beam)
        .prim(UNIT.cyl,u,h-.5,v,.44,.48,.44,glass)
        .prim(UNIT.cone,u,h-.19,v,.65,.24,.65,red)
        .prim(UNIT.cyl,u,h-.76,v,.49,.093,.49,brass);
      continue;
    }
    tri(a,l,r,tip,cloth); tri(a,r,l,tip,cloth,.83);
  }
}

export function pilgrimMarket(world:WorldBuilder, frame:(x:number,z:number,yaw:number)=>GroundFrame,
  acc:(x:number,z:number)=>GeoAcc, nav:NavGrid, o:ObjectiveDef) {
  for(const plot of plots) {
    const [x,z,degrees,w,d,h,roofH,wall,roof,cloth]=plot, yaw=degrees*Math.PI/180;
    world.house(x,z,w,d,yaw,{h,roofH,wall,roof,dw:1.82,
      trim:f=>{
        const a=acc(x,z);
        cottageInterior(a,f,w,d,h,1.82,2.2,d*.2,cloth??red,Math.abs(x+z),'kingsfall');
        if(cloth)return shop(f,a,plot,yaw,cloth);
        tileRoof(a,(u,v,t)=>point(f,u,v,t),w/2+.4,h,roofH,-d/2-.395,d*.3+.389,roof,x+z);
        carvedGable(f,a,w,d,h,roofH,x<-140?0x416962:0x834238,brass);
      }});
  }
  bellTower(frame(-135,44,1.38),acc(-135,44),nav);
  world.flagpole(o.x+3.5,o.z-2.5,null);
  // A pitched roof shelters the old well on the edge of the cattle court.
  const well=frame(-156,26,.87);
  well.cyl(0,-.15,0,1.42,1.03,0x918475,true,MAT_STONE);
  well.cyl(0,.86,0,1.56,.24,0xc4ad8f,false);
  well.cyl(0,1.09,0,1.21,.02,0x344346,false);
  for(const s of sides) well.box(s*1.263,.95,0,.179,1.82,.178,oak,false);
  well.box(0,2.47,0,3.39,.169,.166,beam,false);
  well.box(0,1.18,0,.069,1.37,.068,oak,false);
  well.prism(0,2.63,0,3.94,1.25,3.36,slate);
  const stones=acc(-156,26);
  shingles(stones,(x,y,z)=>point(well,x,y,z),1.97,2.63,1.25,-1.68,1.68,slate,108);
  well.box(0,3.931,0,.193,.147,3.83,oak,false);
  well.box(0,2.694,1.731,.126,1.217,.128,beam,false);
  vines(well,stones,-1.25,2.65,-1.784,1.04,.85,176);
  for(const s of sides) {
    well.beam(s*1.96,2.61,0,3.91,s*1.69,.16,oak);
    well.beam(-s*1.96,2.61,0,3.91,s*1.69,.16,oak);
    well.box(0,2.55,s*1.69,4.08,.156,.178,oak,false);
    well.box(s*1.94,2.581,0,.18,.147,3.62,oak,false);
    well.box(s*1.352,2.146,s*.551,.103,.155,1.16,oak,false);
    lantern(well,s*1.352,1.617,s*1.038,1.31);
  }
  for(let row=0;row<3;row++) for(let i=0;i<12;i++) {
    const angle=(i+row*.5)*Math.PI/6;
    const q=point(well,1.39*Math.sin(angle),.16+row*.305,1.39*Math.cos(angle));
    stones.box(...q,.731,.283,.177,i%3?0xafa090:0x81776d,0,angle+well.yaw);
  }
  well.cyl(0,1.16,0,.246,.278,oak,false);
  well.cyl(0,1.38,0,.257,.08,beam,false);
  appleCart(frame(-158,21,-1.19),acc(-158,21),nav);

  let mast:V3|undefined;
  for(const [x,z,yaw,cloth] of [
    [-178,25,.12,red],[-170,24.6,-.21,0xca8639],[-146,18,-.21,red],
    [-138,15,-.39,0x347368],[-122,8,-.29,red],[-177,46,.39,0x317267],
    [-165,45,.09,red],[-154,48,.28,0xac6831],[-131,34,1.31,red],
  ]) {
    const table=frame(x,z,yaw), a=acc(x,z);
    market(table,a,yaw,mix(cloth,0xf1ce9f,.186));
    nav.blockRect(x,z,1.72,.61,yaw,false);
    for(const s of sides) {
      for(let j=-2;j<=2;j++) {
        table.box(j*.642,.137,s*.61,.598,.65,.079,j%2?0x976135:0x83502a,false);
      }
      table.box(0,.213,s*.674,3.39,.129,.079,beam,false);
    }
    const side=z>36?-1:1;
    const trade=x===-178?'mill':x===-177?'medic':x===-146?'fruit':x===-131?'inn':undefined;
    if(trade)displayShelf(table,a,yaw,side,trade,cloth);
    if (x===-178 || x===-177 || x===-146) {
      const [u,h,v]=point(table,-.85,1.02,side*.69);
      cascade(a,u,h,v,1.18,yaw+(side<0?Math.PI:0),.61,x===-177?'lilac':'apple');
    }
    hamper(table,a,1.239,0,side*.925,x%2?0xb6382c:0x93a33e);
    lantern(table,-1.54,1.69,side*.58,1.39);
    table.box(-1.54,2.248,side*.58,.071,.433,.074,beam,false);
    const first=x===-178 || x===-177 || x===-146;
    if(first || x===-170 || x===-165 || x===-138) {
      table.box(0,2.44,0,.127,2.63,.127,oak,false);
      table.cyl(0,5.01,0,.134,.19,brass,false);
      const end=point(table,0,4.93,0);
      if(first) mast=end;
      else if(mast) bunting(a,mast,end,x===-165 ? 14 : 9);
    }
  }
  // The low walls retain their individual destruction states and colliders.
  // Only the rooted plants at the roadside survive an entire wall falling.
  for(const [x,z,u,v] of [[-183,28,-175,28.7],[-167,27.4,-161,25.9],
      [-180,43,-174,42.7],[-144,42,-140,43]]) {
    const first=world.dyn.sections.length;
    world.stoneWall(x,z,u,v);
    for(const segment of world.dyn.sections.slice(first))
      segment.color=mix(0x574e4a,0x8a8076,hash2(segment.id,x,86));
    const n=Math.ceil(Math.hypot(x-u,z-v)*2.1), side=z>36?-1:1;
    for(let i=0;i<n;i++) {
      const t=(i+.48)/n, k=hash2(i,x,17);
      if(k<.22) continue;
      const px=x+t*(u-x), pz=z+t*(v-z)+side*(.36+k*.175);
      const a=acc(px,pz), y=frame(px,pz,0).y0;
      for(let j=0;j<9;j++) {
        const angle=j*2.4+k, c=Math.cos(angle), s=Math.sin(angle);
        const r=k*(.12+.29*hash2(j,x,51));
        const tip:V3=[px+c*r,y+.23+k*.39-r*.53,pz+s*r];
        const root:V3=[px,y-.047,pz];
        const mid:V3=[px+c*r*.38,y+.124+k*.183,pz+s*r*.38];
        const color=mix(0x45522a,0x9aab46,hash2(j,i,x));
        for(const m of sides) {
          const edge:V3=[mid[0]+m*s*.079,mid[1]-.051,mid[2]-m*c*.079];
          tri(a,root,m>0?tip:edge,m>0?edge:tip,color,m>0?.72:1);
        }
      }
      if(i%4===1) {
        a.box(px,y+.21,pz,.024,.58,.024,0x475828);
        a.prim(UNIT.ico,px,y+.51,pz,.21,.133,.197,i%3?0xffdcaf:0xcf6643);
      }
    }
  }
  world.sandbags(-163,43,-158,44);
  world.sandbags(-143,20.8,-138,18.9);
  world.crates(-170,45,4);
  world.crates(-152,20,3);
  world.barrels(-163,21.4);
  world.wreck(-132,12,.82);
}

/** The toll arch is always open. The moving gate and the Three Bells beyond
 * it still belong entirely to the siege. Keep the centre of the skyline low
 * to reveal the bell from the market as the street turns north. */
export function pilgrimArch(f:GroundFrame,a:GeoAcc,nav:NavGrid,col:ColliderWorld) {
  const p=(x:number,y:number,z:number)=>point(f,x,y,z);
  const span=6.7, pier=4.8, halfDepth=3.05, spring=9.8, rise=4.45;
  const high=spring+rise, crown=15.64, stone=0x8f8374, pale=0xc7b595, dark=0x645e5b;
  const blocks=[0x948b81,0x918779,0xac9d86,0x988d7c,0xa29685,0x938575];
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:number|Color)=>
    f.box(x,y,z,w,h,d,c,false);
  // Coursed stone with staggered end cuts around each corner. The bottom
  // courses have a worn top bevel and fine moss stains around the jambs.
  function facing(x:number,z:number,dx:number,dz:number,width:number,base:number,rows:number) {
    const q=(u:number,y:number,out=0)=>p(x+dx*u-dz*out,y,z+dz*u+dx*out);
    const seed=Math.round(x*7+z*15);
    for(let j=0;j<rows;j++) {
      const y=base+j*.8, count=Math.round(width/1.55), step=width/count;
      for(let i=0;i<count+(j%2);i++) {
        const l=Math.max(-width*.5,(i-.5*(j%2))*step-width*.5)+.018;
        const r=Math.min(width*.5,(i+1-.5*(j%2))*step-width*.5)-.018;
        const noise=hash2(j,i,seed);
        const weather=Math.max(0,1-j*.173)*(.47+.39*noise);
        const swatch=mix(blocks[Math.floor(hash2(i,j,seed)*blocks.length)],0x5f643f,weather);
        const bevel=j<8?.07:0;
        quad(a,q(l,y,bevel),q(r,y,bevel),q(r,y+.762-bevel,bevel),q(l,y+.762-bevel,bevel),swatch);
        if(bevel) quad(a,q(l,y+.762-bevel,bevel),q(r,y+.762-bevel,bevel),
          q(r,y+.762),q(l,y+.762),shade(swatch,1.126));
      }
    }
  }
  for(const s of sides) {
    const center=s*(span+pier/2);
    f.groundedBox(center,-.86,0,pier,18.32,halfDepth*2,dark,true,MAT_STONE);
    nav.blockRect(...f.w(center,0),pier/2,halfDepth,f.yaw);
    vines(f,a,center+s*1.72,9.76,-halfDepth-.32,1.28,s<0?2.84:1.59,s*971);
    for(const end of sides) {
      const z=end*(halfDepth+.039), edge=center+end*(pier/2+.043);
      facing(center,z,end,0,pier,-.69,22);
      facing(edge,0,0,-end,halfDepth*2,-.69,22);
      // Narrow recessed lights below each projecting parapet.
      for(const u of [-1.21,0,1.21]) {
        b(center+u,13.97,z,.62,1.63,.12,0x3b3430);
        b(center+u,14.16,z+end*.065,.26,1.22,.067,u===0?glass:0x1d2932);
        b(center+u,13.92,z,.78,.16,.45,pale);
        b(center+u,15.53,z,.85,.27,.32,pale);
        b(center+u,16.18,z,.46,.72,.78,stone);
      }
      b(edge,13.6,0,.13,1.87,.64,0x383333);
      b(edge+end*.058,13.83,0,.053,1.38,.25,glass);
      b(center,12.86,z,.54,.66,.71,oak);
      f.banner(center,13.2,z+end*.48,3.66,red);
      b(center,5.14,z,.42,.54,1.31,beam);
      b(center,4.74,z+end*.55,.117,.69,.102,brass);
      lantern(f,center,3.87,z+end*.55,1.97);
      for(const u of sides) {
        // Alternating shallow quoins on the exposed corners.
        for(let i=0;i<9;i++) {
          const width=i%2?.53:.91;
          b(center+u*(pier-width+.09)*.5,.16+1.1*i,z,width,1.07,.24,i%2?0xb2a089:0xbcad99);
        }
      }
    }
    for(const [y,h,lip,color] of [
      [.03,.79,.21,stone],[.82,.28,.29,pale],[9.58,.38,.22,pale],[13.45,.25,.19,pale],
      [16.81,.48,.35,stone],[17.29,.28,.49,pale],
    ]) b(center,y,0,pier+lip*2,h,halfDepth*2+lip*2,color);
    for(const end of sides) {
      for(const i of [-1,0,1]) {
        const x=center+i*2.16,z=end*2.91;
        b(x,17.56,z,1.23,1.39,1.19,stone);
        b(x,18.94,z,1.37,.23,1.34,pale);
      }
      for(const i of sides) {
        const x=center+end*2.16;
        b(x,17.56,i*.98,1.23,1.39,1.19,stone);
        b(x,18.94,i*.98,1.37,.23,1.34,pale);
      }
    }
  }
  // A barrel vault closed by two spandrels. The outside ring is made of
  // alternating tapered stones with a deeper, brass-faced keystone.
  const arch=(t:number,z:number,band=0)=>p((span+band)*Math.sin(t),spring+(rise+band)*Math.cos(t),z);
  const count=17, step=Math.PI/count;
  for(let i=0;i<count;i++) {
    const l=i*step-Math.PI/2, r=l+step, key=i===8;
    quad(a,arch(l,-halfDepth),arch(r,-halfDepth),arch(r,halfDepth),arch(l,halfDepth),i%2?dark:0x736a60);
    for(const s of sides) {
      const t=s>0?l:r,u=s>0?r:l;
      const z=s*halfDepth, band=key?1.3:.88;
      const toTop=(v:number)=>p(span*Math.sin(v),high,z);
      quad(a,arch(t,z),arch(u,z),toTop(u),toTop(t),stone);
      const w=z+s*(key?.43:.24);
      quad(a,arch(t,w),arch(u,w),arch(u,w,band),arch(t,w,band),key?0xe9c480:i%2?pale:0xb09e88);
      quad(a,arch(t,z),arch(u,z),arch(u,w),arch(t,w),dark);
      quad(a,arch(t,w,band),arch(u,w,band),arch(u,z,band),arch(t,z,band),stone);
    }
  }
  f.box(0,high,0,2*span,crown-high,2*halfDepth,stone,true,MAT_STONE);
  // Fit short collision strips above the passage to follow the vaulted
  // underside without blocking the truck lane with a rectangular lintel.
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const left=span*Math.sin(i*Math.PI/12),right=span*Math.sin((i+1)*Math.PI/12);
      const top=spring+rise*Math.cos((i+.5)*Math.PI/12);
      col.addBox(...f.w(s*(left+right)/2,0),(right-left)/2,halfDepth,f.yaw,f.y0+top,f.y0+high,MAT_STONE);
    }
    b(0,crown-.29,s*halfDepth,span*2,.35,.49,pale);
    for(let i=-3;i<=3;i++) {
      const x=i*1.94,z=s*(halfDepth-.3);
      b(x,crown,z,1.09,.98,.89,stone);
      b(x,crown+.98,z,1.23,.22,1.06,pale);
    }
    a.box(...p(0,14.87,s*(halfDepth+.48)),.8,.8,.18,brass,0,f.yaw,Math.PI/4);
    a.box(...p(0,14.87,s*(halfDepth+.58)),.48,.48,.13,red,0,f.yaw,Math.PI/4);
  }
}
