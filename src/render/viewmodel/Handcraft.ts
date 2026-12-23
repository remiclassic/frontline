import { Color } from 'three/webgpu';
import type { ArsenalItem } from '../../core/Arsenal';
import type { GeoAcc } from '../../world/Geo';
import { fine, loft, mix, quad, ring, shade, tri, type V3 } from '../creatures/Sculpt';
import { markSurface, markInlay } from './Surfaces';
import { closed } from './Tailoring';

// Profiles are drawn in the Z,Y plane, in the same millimetres as Equipment.
// The X coordinate always points out of the decorated face. Both sides of a
// piece can be seen at the turntable and during the handover between paws.
type Point = [z:number,y:number];
const ink=0x182032, brass=0xe3a354, honey=0xffdb8e, pearl=0xf3f5e4, silver=0xc8dfef;

/** Faceted enamel with a rolled edge. A zero inset builds the two halves of
 * one sculpted solid. Small raised motifs can also sit on an existing face. */
function relief(a:GeoAcc,side:number,inset:number,depth:number,outline:Point[],
                face:number,edge:number,cut=.13) {
  let z=0,y=0;
  for(const p of outline){z+=p[0];y+=p[1];}
  z/=outline.length;y/=outline.length;
  const section=(x:number,k:number):V3[]=>outline.map(([u,v])=>[side*x,v+(y-v)*k,u+(z-u)*k]);
  const bevel=Math.min((depth-inset)*.5,2.6);
  const start=a.pos.length;
  loft(a,[section(inset,0),section(depth-bevel,0),section(depth,cut)],(p,n)=>
    Math.abs(n.x)>.999?face:
    Math.abs(p.x)<depth-bevel?shade(face,.58):shade(edge,n.y>.25?1.19:n.y<-.25?.72:1),
    {capStart:inset>0,capEnd:true});
  markSurface(a,start,'enamel');
}

function oval(z:number,y:number,w:number,h:number,n=10,rot=0):Point[] {
  return Array.from({length:n},(_,i)=>{
    const t=rot+i*Math.PI*2/n;
    return [z+w*Math.cos(t),y+h*Math.sin(t)];
  });
}

/** Narrow inlaid lines follow the outside face, including sloping facets. */
function line(a:GeoAcc,side:number,width:number,color:number,points:V3[]) {
  const start=a.pos.length;
  for(let i=1;i<points.length;i++){
    const [x,y,z]=points[i-1],[u,v,w]=points[i];
    const scale=side*width/(2*Math.hypot(w-z,v-y));
    const dy=(w-z)*scale,dz=(y-v)*scale;
    quad(a,[side*x,y+dy,z+dz],[side*u,v+dy,w+dz],[side*u,v-dy,w-dz],[side*x,y-dy,z-dz],color);
  }
  markInlay(a,start,.76);
  markSurface(a,start,'metal');
}
function trace(a:GeoAcc,side:number,x:number,width:number,color:number,points:Point[]){
  line(a,side,width,color,points.map(([z,y])=>[x,y,z]));
}

/** The dark seat, metal lip, translucent-looking crown and light-catching
 * facets are contiguous. No extra transparent meshes or overlapping caps. */
function jewel(a:GeoAcc,s:number,x:number,z:number,y:number,w:number,h:number,
               color:number,trim=brass,n=8) {
  const d=Math.min(w,h)*.36;
  const cut=(offset:number,k:number)=>ring('x',[s*(x+offset*d),y,z],w*k,h*k,n);
  const edge=cut(.35,.88),seat=cut(.42,.7),crown=cut(1.1,.43);
  const bezel=a.pos.length;
  loft(a,[cut(-.42,.94),cut(0,1),edge],(_,normal)=>shade(trim,normal.y>.2?1.29:normal.y<-.1?.67:1));
  loft(a,[edge,seat],ink);
  markSurface(a,bezel,'metal');
  const stone=a.pos.length;
  loft(a,[seat,crown],(p,normal)=>p.y>y+h*.4?mix(color,pearl,.66):normal.y<-.22?
    shade(color,.52):p.z>z?shade(color,1.23):color);
  loft(a,[crown,cut(1.2,.38)],shade(color,1.15),{capEnd:true});
  markSurface(a,stone,'crystal');
}

// A small punch on the near face repeats the profile's theme from the
// player's perspective. The enamel sits inside a contrasting metal border.
function maker(a:GeoAcc,profile:Point[],dye:number,trim:number,dz=0,dy=0) {
  const start=a.pos.length;
  const layer=(z:number,k:number):V3[]=>profile.map(([x,y])=>[x*k,28+y*k+dy,z+dz]);
  loft(a,[layer(30,.9),layer(32,1),layer(33,.82)],trim);
  loft(a,[layer(33,.82),layer(33.4,.69)],ink,{capEnd:true});
  markSurface(a,start,'metal');
  const enamel=a.pos.length;
  loft(a,[layer(33.5,.58),layer(34,.41)],(_,n)=>n.y>.25?shade(dye,1.54):dye,{capEnd:true});
  markSurface(a,enamel,'enamel');
}

/** The close-up camera sees the top ribbon and the end punch together.
 * Keep a continuous painted margin between them and the outer silhouette. */
function ribbon(a:GeoAcc,id:string,tint:number,trim:number) {
  const start=a.pos.length;
  const contour=(y:number,w:number,z0:number,z1:number):V3[]=>[
    [0,y,z0],[-w,y,z0+14],[-w,y,z1-11],[0,y,z1],[w,y,z1-11],[w,y,z0+14]
  ];
  loft(a,[contour(49.5,10,-153,10),contour(51,9,-152,9)],trim,{capEnd:true});
  loft(a,[contour(51.1,7,-146,5),contour(51.4,6,-145,4)],mix(ink,tint,.37),{capEnd:true});
  const count=id==='bluejay'?2:id==='minnow'?5:3;
  const diamonds=a.pos.length;
  const jewel=(x:number,z:number,rx:number,rz:number,color:number)=>{
    const d=(y:number,t:number):V3[]=>[[x-rx*t,y,z],[x,y,z-rz*t],[x+rx*t,y,z],[x,y,z+rz*t]];
    loft(a,[d(51.4,1),d(52.7,.74)],color,{capEnd:[x,53.2,z]});
  };
  for(let i=0;i<count;i++){
    const z=-22-92*i/(count-1);
    jewel(0,z,5,i%2?8:12,id==='rosehip'?0xf05574:id==='minnow'?0x96e9d2:i%2?pearl:trim);
  }
  markInlay(a,diamonds);
  markSurface(a,start,'metal');
}

// The silhouettes below read along X in the Armory. Mount a matching
// inset along Z too, so the maker's colours survive the narrower hand view.
function signet(a:GeoAcc,y:number,z:number,w:number,h:number,color:number,metal:number,n=6) {
  const edge=(d:number,k:number)=>ring('z',[0,y,z+d],w*k,h*k,n);
  const start=a.pos.length;
  loft(a,[edge(-8,.77),edge(-1,1),edge(2,.85)],(_,v)=>v.y<-.3?shade(metal,.64):metal);
  loft(a,[edge(2,.85),edge(2.5,.68)],ink);
  markSurface(a,start,'metal');
  const stone=a.pos.length;
  loft(a,[edge(2.5,.68),edge(6,.45)],(_,v)=>v.y<-.25?shade(color,.57):v.x<-.2?
    mix(pearl,color,.53):color,{capEnd:[0,y,z+7.5]});
  markSurface(a,stone,'crystal');
}

function minnow(a:GeoAcc,s:number,tint:number) {
  const sea=mix(0x08786e,tint,.24),foam=0x8de4cd,night=0x143948;
  // A broad V of open air between the two lobes of the tail.
  relief(a,s,0,14,[[5,23],[29,47],[73,66],[65,49],[41,24]],sea,foam);
  relief(a,s,0,14,[[5,26],[40,25],[64,5],[71,-12],[32,1]],sea,foam);
  trace(a,s,14.1,2.8,foam,[[28,30],[46,45],[62,56]]);
  trace(a,s,14.1,2.8,foam,[[28,20],[45,12],[61,-2]]);
  relief(a,s,16,21,[[-174,27],[-161,43],[-119,49],[-63,47],[24,35],[44,24],
    [19,15],[-102,1],[-138,-6],[-165,8]],sea,night,.1);
  relief(a,s,0,15,[[-149,0],[-134,8],[-87,5],[-65,-31],[-101,-26],[-132,-14]],night,foam);
  relief(a,s,15,17,[[-135,3],[-96,3],[-76,-24],[-99,-19]],sea,foam);
  if(fine()){
    // Offset rows of overlapping nacre catch a succession of highlights.
    for(let i=0;i<6;i++)for(let j=0;j<(i<4?2:1);j++){
      const z=-21-i*17-j*7, y=i>=4?30-j*13:28-j*11;
      const sheen=mix(foam,pearl,(i+j)%3*.23);
      relief(a,s,20.5,21.6+.17*i,[[z-14,y+5],[z-2,y+7],[z+6,y+3],
        [z+8,y-1],[z+4,y-6],[z-12,y-6]],j?sea:sheen,j?foam:pearl,.2);
    }
    trace(a,s,21.4,1.7,foam,[[-140,41],[-127,31],[-126,19],[-137,5]]);
    trace(a,s,17.1,1.7,foam,[[-119,-1],[-90,-17]]);
  }
  jewel(a,s,22,-151,26,11,11,0x061628,pearl);
  if(fine())relief(a,s,25.5,27,oval(-153,28,1.8,1.8,5),pearl,pearl);
}

function rosehip(a:GeoAcc,s:number,tint:number) {
  const bloom=mix(0xcd395d,tint,.17),roseGold=0xffb18f;
  relief(a,s,16,20,[[-171,23],[-151,43],[-107,46],[-65,42],[-8,18],[-55,9],[-134,4]],0x6c2339,roseGold);
  // Broad curved petal tips remain distinct even when seen as a shadow.
  for(const i of [-1,1,0]){
    const t=i*.94,c=Math.cos(t),d=Math.sin(t);
    const petal=(u:number,v:number):Point=>[-118+u*c+v*d,8+u*d-v*c];
    const x=i?18:20;
    relief(a,s,0,x,[[0,-13],[14,1],[23,26],[24,38],[18,51],[8,57],[-6,58],
      [-17,51],[-23,40],[-21,26],[-14,1]].map(([p,q])=>petal(p,q)),
      i?bloom:shade(bloom,1.13),roseGold,.1);
    trace(a,s,x+.24,2,roseGold,[petal(0,13),petal(-3,28),petal(0,49)]);
    if(fine())for(const k of [-1,1]){
      trace(a,s,x+.32,1.4,roseGold,[petal(-3,28),petal(9*k,34),petal(14*k,42)]);
    }
  }
  for(const i of [-1,1]){
    relief(a,s,19,22,oval(-118+i*22,24,19,20),shade(bloom,.86),roseGold);
    trace(a,s,22.2,1.8,roseGold,[[-118+i*14,18],[-118+i*26,37]]);
  }
  jewel(a,s,22,-118,9,24,24,0xa00a39,roseGold,10);
  trace(a,s,20.2,3,roseGold,[[-76,25],[-52,24],[-26,19]]);
  relief(a,s,19,21.6,[[-62,25],[-51,36],[-30,38],[-41,25]],0x4a8a62,roseGold);
}

function blueJay(a:GeoAcc,s:number,tint:number) {
  const blue=mix(0x2157be,tint,.23);
  // The clipped tail and the two longest feathers break three edges.
  relief(a,s,0,16,[[-170,11],[-110,20],[-62,9],[-111,-31],[-141,-31],[-165,-13]],ink,silver);
  relief(a,s,16,18,[[-166,4],[-105,-9],[-116,-22],[-146,-22]],pearl,blue);
  relief(a,s,17,21,[[-171,22],[-151,45],[-94,42],[17,29],[30,16],[-89,1],[-154,8]],ink,silver,.09);
  for(const k of [0,1]){
    const x=22+2*k;
    const plume=(u:number,v:number):Point=>k?[-126+u*166,15+u*41+v]:[-153+u*147,19+58*u+v];
    const shape=[plume(0,-4),plume(.28,-14),plume(.64,-12),plume(.94,-4),
      plume(1,5),plume(.89,8),plume(.5,10),plume(.18,7)];
    relief(a,s,13,x,shape,blue,ink,.09);
    for(const [u,col] of [[.41,ink],[.51,pearl],[.61,ink],[.8,pearl]]){
      relief(a,s,x-.5,x+.8,[plume(u,-10),plume(u+.07,-9),plume(u+.13,7),
        plume(u+.065,8)],col,col,.06);
    }
    trace(a,s,x+1,1.75,silver,[plume(.09,-3),plume(.46,-2),plume(.93,2)]);
  }
  jewel(a,s,22,-152,22,11,10,0x183977,silver,6);
}

function fox(a:GeoAcc,s:number,x:number,z:number,y:number,size:number,color:number) {
  const at=(u:number,v:number):Point=>[z+u*size,y+v*size];
  relief(a,s,x,x+2.2,[at(-1,.32),at(0,.62),at(1,.32),at(0,-1)],color,honey);
  for(const k of [-1,1]){
    relief(a,s,x,x+2.3,[at(.34*k,.32),at(.86*k,1),at(.89*k,.22)],color,honey);
    trace(a,s,x+2.42,size*.15,ink,[at(.55*k,.17),at(.19*k,-.13)]);
  }
}

function p9(a:GeoAcc,s:number,tint:number){
  const leather=0x82442d;
  relief(a,s,0,14,[[16,43],[42,43],[42,32],[56,32],[56,11],[41,1],[15,10]],ink,brass);
  relief(a,s,17,21,[[-167,13],[-151,42],[-53,42],[-36,31],[-51,13]],mix(ink,tint,.32),brass);
  relief(a,s,0,15,[[-165,4],[-102,5],[-109,-20],[-133,-34],[-157,-18]],leather,brass);
  relief(a,s,15,19,[[-156,-1],[-111,-1],[-116,-15],[-133,-25],[-151,-15]],ink,honey);
  relief(a,s,18,22,[[-62,44],[-18,44],[-18,18],[-39,3],[-62,18]],leather,brass);
  fox(a,s,22,-40,27,14,brass);
  if(fine()){
    trace(a,s,21.15,2,honey,[[-149,36],[-80,36],[-66,27]]);
    for(let i=0;i<6;i++)trace(a,s,21.15,1.4,0xdd9863,[[-148+i*13,21],[-142+i*13,21]]);
    jewel(a,s,19,-133,-11,7,7,tint,honey,4);
  }
}

function copperhead(a:GeoAcc,s:number,tint:number) {
  const copper=mix(0xe47741,tint,.14),shadow=0x492328;
  relief(a,s,0,19,[[-174,19],[-151,49],[-98,46],[-52,10],[-61,-16],
    [-85,-31],[-111,-39],[-147,-48],[-165,-39],[-172,-13]],shadow,copper,.11);
  relief(a,s,18.5,22,[[-168,19],[-148,41],[-108,40],[-68,11],[-76,-8],[-102,-23],
    [-143,-36],[-159,-27]],copper,0xffbc78);
  for(let i=0;i<4;i++){
    const z=-148+i*18,y=i*6-12;
    relief(a,s,21,23.3,[[z-9,y],[z,y+9],[z+9,y],[z,y-11]],i%2?0x933d2c:shadow,honey,.22);
    if(fine())trace(a,s,23.4,1.3,copper,[[z-4,y],[z,y+4],[z+4,y]]);
  }
  trace(a,s,19.3,3,honey,[[-157,-37],[-145,-42],[-114,-34],[-84,-23]]);
  relief(a,s,17,20,[[-105,36],[2,42],[23,25],[-12,12],[-84,20]],shadow,copper);
  trace(a,s,20.2,2.6,copper,[[-75,27],[-40,31],[8,24]]);
  jewel(a,s,23,-141,20,17,13,0xffbf30,copper,6);
  trace(a,s,28.9,3,shadow,[[-142,25],[-140,15]]);
}

function silverclaw(a:GeoAcc,s:number,tint:number) {
  const night=mix(0x172954,tint,.21);
  for(const [i,z] of [-167,-134,-101].entries()){
    const h=[42,66,32][i],bright=i===1?silver:pearl;
    relief(a,s,0,15,[[z,14],[z+28,14],[z+20,-h*.55],[z+4,-h*.83],
      [z-15,-h],[z-4,-h*.46]],bright,0x718095,.23);
    trace(a,s,15.15,2.5,0x7392b5,[[z+10,-3],[z+9,-h*.39],[z-4,-h*.77]]);
  }
  relief(a,s,17,21,[[-173,26],[-137,47],[-78,41],[-19,26],[-79,6],[-131,-8],[-165,3]],night,silver);
  for(let i=0;i<3;i++){
    const z=-67+i*13;
    trace(a,s,21.2,4,i===1?pearl:silver,[[z-9,33],[z,20]]);
  }
  jewel(a,s,22,-126,20,30,20,0x193588,silver,12);
}

/** A curved frame with a genuine opening. The four rings of each cross
 * section turn through the open arc, keeping the inside bevel continuous. */
function arch(a:GeoAcc,s:number,outside:Point[],inside:Point[],depth:number,body:number,lip:number){
  const sections=outside.map(([z,y],i):V3[]=>{
    const [u,v]=inside[i],dx=u-z,dy=v-y;
    return [[0,y,z],[s*depth*.77,y,z],[s*depth,y+.22*dy,z+.22*dx],
      [s*depth,y+.84*dy,z+.84*dx],[s*depth*.7,v,u],[0,v,u]];
  });
  for(let i=1;i<sections.length;i++){
    const prev=sections[i-1],next=sections[i];
    const colors=[shade(body,.63),shade(body,1.14),body,lip,shade(lip,.67)];
    for(let j=0;j<5;j++){
      if(s>0)quad(a,prev[j],prev[j+1],next[j+1],next[j],colors[j]);
      else quad(a,prev[j],next[j],next[j+1],prev[j+1],colors[j]);
    }
  }
}

function pebble(a:GeoAcc,s:number,tint:number) {
  const stone=mix(0x566478,tint,.20),pale=0xeff4d6;
  const outside=oval(-119,-21,55,46,18),inside=oval(-123,-31,22,17,18);
  arch(a,s,[...outside,outside[0]],[...inside,inside[0]],19,stone,pale);
  relief(a,s,17,21,oval(-103,24,68,22,14),stone,0x91a7b7);
  trace(a,s,21.2,3.5,pale,[[-85,43],[-93,32],[-104,24],[-106,15],[-115,4]]);
  trace(a,s,19.1,3.5,pale,[[-115,5],[-130,-2],[-149,-14],[-161,-29]]);
  trace(a,s,21.3,1.6,pale,[[-104,24],[-98,21],[-90,13]]);
  jewel(a,s,21,-53,27,9,8,mix(tint,0x249c91,.7),silver);
}

function brassJack(a:GeoAcc,s:number,tint:number) {
  const royal=mix(0x182859,tint,.12);
  relief(a,s,0,19,[[-174,12],[-146,12],[-146,-39],[-174,-39]],ink,brass);
  relief(a,s,0,19,[[-132,9],[-83,9],[-83,-52],[-132,-52]],0x694125,brass);
  relief(a,s,16,21,[[-164,42],[-2,42],[-15,14],[-137,5]],royal,brass);
  relief(a,s,0,24,oval(-112,0,54,54,8,Math.PI/8),brass,honey,.09);
  relief(a,s,24,26,oval(-112,0,42,42,8,Math.PI/8),royal,0x854d22,.09);
  // A painted jester with a three-point cap and two flecks of gold.
  relief(a,s,26,27,[[-132,6],[-93,6],[-97,-13],[-112,-27],[-128,-13]],honey,brass);
  for(let i=-1;i<=1;i++){
    const z=-112+i*13;
    relief(a,s,26.5,28,[[z-7,5],[z+7,5],[z+i*8,i?20:28]],i?brass:pearl,brass);
    if(fine())jewel(a,s,28,z+i*8,i?20:28,3,3,honey,brass,4);
  }
  for(const k of [-1,1])trace(a,s,27.4,3,royal,[[-112+k*14,-2],[-112+k*5,-7]]);
  trace(a,s,27.4,2,royal,[[-118,-13],[-113,-16],[-105,-13]]);
}

export function sidearm(a:GeoAcc,item:ArsenalItem,tint:number) {
  for(const s of [-1,1]){
    // Open, bevelled finger loop. Its centre is also the flourish pivot.
    arch(a,s,[[-77,-6],[-80,-29],[-77,-46],[-67,-57],[-53,-61],[-42,-58]],
      [[-68,-6],[-72,-28],[-69,-42],[-63,-50],[-52,-54],[-43,-53]],
      6,ink,mix(brass,tint,.28));
    // Follow the sloping leather panel. Keep this flush with the wood so
    // that the fingertips still clear it on the smallest character.
    const dye=mix(ink,tint,.52);
    relief(a,s,17,18.1,[[-17,-27],[-6,-19],[10,-26],[24,-90],[12,-101],[-1,-91]],dye,brass);
    if(fine()){
      trace(a,s,18.25,1.4,honey,[[-10,-32],[1,-84],[11,-93],[18,-84],[7,-32]]);
      jewel(a,s,18.2,4,-54,6,10,item.color,brass,4);
    }
    switch(item.id){
      case 'pistol': p9(a,s,tint);break;
      case 'copperhead': copperhead(a,s,tint);break;
      case 'silverclaw': silverclaw(a,s,tint);break;
      case 'pebble': pebble(a,s,tint);break;
      case 'minnow': minnow(a,s,tint);break;
      case 'rosehip': rosehip(a,s,tint);break;
      case 'brassjack': brassJack(a,s,tint);break;
      case 'bluejay': blueJay(a,s,tint);break;
    }
  }
  if(fine())ribbon(a,item.id,tint,item.id==='minnow'||item.id==='bluejay'||item.id==='silverclaw'?silver:brass);
  if(item.id==='minnow')maker(a,[[-13,1],[-5,6],[5,6],[13,1],[5,-6],[-5,-6]],0x51e6bf,pearl,11,-3);
  else if(item.id==='rosehip')maker(a,oval(0,0,11,12,8),0xcb3054,0xffb18f);
  else if(item.id==='bluejay')maker(a,[[-12,-2],[0,10],[12,-2],[0,-11]],0x3166d6,silver);
  else if(item.id==='pistol')maker(a,[[-10,8],[10,8],[7,-2],[0,-10],[-7,-2]],item.color,brass,25,-6);
  else maker(a,oval(0,0,11,12,item.id==='brassjack'?8:6),item.color,
    item.id==='pebble'||item.id==='silverclaw'?silver:brass);
}

function binding(a:GeoAcc,tint:number,hide=0x632f24) {
  const start=a.pos.length;
  const section=(y:number,r:number)=>ring('y',[0,y,0],r,r,10);
  loft(a,[section(-151,15),section(-134,18),section(-70,16),section(-15,18),section(3,17)],hide,closed);
  for(let i=0;i<7;i++){
    const wrap=(h:number,r:number)=>ring('y',[0,-133+i*17+h,0],r,r,10,{lift:(_,t)=>5*Math.sin(t)});
    loft(a,[wrap(0,17.2),wrap(2,18.5),wrap(14,18.5),wrap(16,17.2)],
      (_,n)=>n.y>.35?shade(hide,1.18):n.y<-.35?shade(hide,.56):i%3===1?tint:hide);
  }
  markSurface(a,start,'hide');
  const metal=a.pos.length;
  for(const y of [-143,-8]){
    loft(a,[section(y-7,18),section(y-4,23),section(y+4,23),section(y+7,18)],
      (_,n)=>n.y>.1?honey:n.y<-.1?shade(brass,.63):brass,closed);
  }
  markSurface(a,metal,'metal');
  markInlay(a,metal,.58);
  loft(a,[section(-177,7),section(-163,21),section(-149,17)],
    (_,n)=>n.y<-.4?shade(tint,.71):tint,closed);
}

// Each row controls the outline and the position of the central ridge.
type Facet = [height:number,left:number,right:number,ridge:number,depth:number];

/** Split an ice face along the narrow edge visible at rest. The crest is a
 * second, smaller crystal grown directly out of the shoulder. */
function frostCrest(a:GeoAcc,outline:Facet[]) {
  const crystal=a.pos.length;
  const section=(x:number,y:number,z:number,w:number,h:number)=>ring('z',[x,y,z],w,h,8);
  for(const s of [-1,1]){
    loft(a,[section(s*10,28,39,11,13),section(s*19,41,66,10,19),
      section(s*28,68,72,1,1)],(_,n)=>n.x*s<0?0xb4f4ff:n.y<0?0x4b77ac:0x7fb9e5,closed);
  }
  const jewel=(z:number,r:number)=>section(0,34,z,r,r*1.21);
  loft(a,[jewel(59,15),jewel(74,21),jewel(89,18),jewel(92,15)],(_,n)=>
    n.z>.9?0xadddff:n.y<-.2?0x143261:0x486cbb,closed);
  loft(a,[jewel(92,14),jewel(95,11),jewel(98,7)],(_,n)=>n.y<-.16?0x16628a:0x5faafe,{capEnd:true});
  markSurface(a,crystal,'crystal');
  const bright=a.col.length;
  for(const k of [-1,1]){
    tri(a,[-3*k,34,100],[3*k,34,100],[0,34+k*14,99],pearl);
    tri(a,[0,34+k*3,101],[0,34-k*3,101],[k*10,34,99],pearl);
  }
  // The edge thread travels over the crooked outline. It is narrow in the
  // turntable view and runs the length of the crystal from the paw's angle.
  const vein=outline.slice(1,-1).map(([y,,z,,w])=>ring('y',[0,y,z],w*.245,1.7,6));
  loft(a,vein,pearl,closed);
  const light=new Color(.47,1.35,1.8);
  for(let i=bright;i<a.col.length;i+=3)light.toArray(a.col,i);
}

function facets(a:GeoAcc,s:number,rows:Facet[],palette:number[]){
  const sections=rows.map(([h,l,r,k,t]):V3[]=>[
    [0,h,l],[s*t*.61,h,l+(k-l)*.27],[s*t,h,k],[s*t*.64,h,r+(k-r)*.25],[0,h,r]
  ]);
  for(let i=1;i<sections.length;i++){
    const lo=sections[i-1],hi=sections[i];
    for(let j=0;j<4;j++){
      const color=shade(palette[j],i%3===1?.91:i%3===2?1.12:1);
      if(s>0)quad(a,lo[j],hi[j],hi[j+1],lo[j+1],color);
      else quad(a,lo[j],lo[j+1],hi[j+1],hi[j],color);
    }
  }
}

function winterblade(a:GeoAcc,s:number,tint:number) {
  const mist=0xdefeff,ice=0x90d8fb,blue=mix(0x284892,tint,.25);
  const outline:Facet[]=[
    [2,-30,29,4,12],[67,-45,56,-8,15],[132,-37,44,6,14],
    [175,-47,38,-7,15],[268,-33,43,10,13],[335,-31,36,-3,12],
    [397,-23,17,4,9],[418,-12,18,2,8],[491,9,9,9,0]
  ];
  if(s>0)frostCrest(a,outline);
  const edge=a.pos.length;
  facets(a,s,outline,[mist,0x55a5e0,0x97dbf9,0x5599e3]);
  markSurface(a,edge,'crystal');
  // A broken crystal has a staggered shoulder on each side.
  relief(a,s,0,17,[[-68,18],[-64,54],[-44,127],[-24,67],[-19,19]],blue,ice,.19);
  relief(a,s,0,17,[[14,13],[42,67],[65,91],[69,30],[39,12]],0x438cca,mist,.2);
  relief(a,s,0,18,[[-97,47],[-63,19],[16,0],[0,26],[-45,45]],blue,mist,.17);
  relief(a,s,0,18,[[0,5],[26,31],[87,57],[74,24],[36,8]],blue,mist,.17);
  jewel(a,s,18,0,21,25,31,0x25b8f1,mist,6);
  const core:V3[]=outline.slice(0,-1).map(([y,,,z,x])=>[x+.35,y,z]);
  const from=a.col.length;
  line(a,s,4.3,mist,core);
  if(fine()){
    for(const [i,p] of [[1,1],[2,-1],[3,1],[4,-1],[5,1]] as const){
      const [x,y,z]=core[i];
      line(a,s,2.65,mist,[[x,y,z],[x-.75,y+15,z+10*p],[x-4,y+32,z+24*p]]);
    }
  }
  const light=new Color(.48,1.45,1.8);
  for(let i=from;i<a.col.length;i+=3)light.toArray(a.col,i);
}

/** A curled briar, a coronet and an open thistle cup. Each has a different
 * negative space beside the paw and a separate sweep through the tip. */
function briar(a:GeoAcc,s:number,tint:number){
  const green=mix(0x42865a,tint,.31);
  facets(a,s,[[0,-14,18,0,10],[38,-19,31,6,12],[89,-24,48,15,11],
    [148,-3,52,29,10],[197,34,45,40,5],[218,34,34,34,0]],
    [pearl,0x627779,0xafcba8,0x52725a]);
  const thorn=(r:number):Point[]=>Array.from({length:10},(_,i)=>{
    const t=i*Math.PI*.17;
    return [-40+r*Math.cos(t),23+r*Math.sin(t)];
  });
  const spine=thorn(28),inner=thorn(12);
  spine[9]=inner[9]=[-29,3];
  arch(a,s,spine,inner,12,green,honey);
  relief(a,s,0,14,[[-18,-9],[-24,22],[4,37],[38,23],[56,5],[29,1]],green,brass);
  relief(a,s,0,15,[[8,18],[26,56],[48,72],[77,69],[65,40],[38,21]],0x5c9347,honey);
  trace(a,s,15.15,2.5,0xffd87c,[[21,28],[43,49],[68,64]]);
  for(const k of [0,1])trace(a,s,15.25,1.7,0x224b32,[[38+12*k,44+10*k],[38+11*k,57+6*k]]);
  jewel(a,s,15,2,13,14,22,0xd87f2d,honey,6);
  if(s>0)signet(a,54,73,13,15,0xdb7541,honey,4);
}

function sabre(a:GeoAcc,s:number,tint:number) {
  const enamel=mix(0xb6293e,tint,.18);
  facets(a,s,[[0,-22,23,3,10],[68,-23,32,8,11],[164,-11,38,15,10],
    [280,4,60,35,10],[353,17,81,53,9],[412,51,93,74,7],[473,97,97,97,0]],
    [pearl,0x7194b1,0xc3d8e7,honey]);
  // Swept ribbon of beaten gold terminating in a small red enamel drop.
  arch(a,s,[[33,-161],[70,-131],[91,-74],[88,-24],[71,14],[37,33]],
    [[13,-144],[51,-119],[70,-73],[70,-30],[55,1],[32,15]],12,brass,honey);
  trace(a,s,12.2,3.7,enamel,[[39,-144],[61,-125],[81,-73],[80,-27],[63,9],[38,24]]);
  relief(a,s,0,18,[[-78,16],[-55,5],[-22,-9],[49,-3],[73,22],[14,27],[-30,30]],brass,honey);
  for(let i=-1;i<=1;i++){
    const z=i*34;
    relief(a,s,0,15,[[z-14,17],[z+14,17],[z+12*i,i?52:72]],brass,honey,.19);
    jewel(a,s,15,z+10*i,i?40:57,5,8,enamel,honey,4);
  }
  relief(a,s,18,21,oval(0,14,31,24,8),enamel,honey,.16);
  fox(a,s,21,0,14,18,honey);
  jewel(a,s,15,24,-150,15,13,enamel,honey);
  if(s>0){
    signet(a,-59,91,15,22,enamel,honey);
    for(const k of [-1,1]){
      const curve=[[k*4,-133,68],[k*6,-108,83],[k*5,-76,92],[k*5,-28,89],[k*3,4,76]];
      loft(a,curve.map(([x,y,z])=>ring('y',[x,y,z],2.4,2,4)),enamel,closed);
    }
  }
}

function dirk(a:GeoAcc,s:number,tint:number) {
  const leaf=mix(0x347575,tint,.22),violet=0x9742be;
  facets(a,s,[[0,-18,18,0,10],[84,-22,22,0,11],[112,-28,28,0,13],
    [186,-15,15,0,10],[272,0,0,0,0]],[pearl,0x959cce,0xbdd3f0,silver]);
  for(const k of [-1,1]) {
    for(const j of [0,1,2]){
      const x=11+j*1.4,z=k*(67-15*j);
      relief(a,s,0,x,[[k*9,3],[k*(42-7*j),23],[z,46+j*23],
        [k*(21-6*j),45+j*4],[k*4,22]],j===1?0x4d9268:leaf,silver,.19);
      if(fine())trace(a,s,x+.22,1.8,silver,[[k*(25-3*j),27+j*4],[z*.83,42+16*j]]);
    }
    relief(a,s,0,16,[[k*2,-5],[k*17,-3],[k*39,23],[k*28,34],[0,14]],leaf,silver);
    trace(a,s,16.3,1.6,honey,[[k*9,5],[k*29,23]]);
  }
  jewel(a,s,17,0,33,22,34,violet,silver,8);
  jewel(a,s,18,0,-156,10,14,violet,silver,6);
  if(s>0)signet(a,40,60,12,14,violet,silver,6);
}

/** Polished heartwood between wrapped leather and the silhouette above.
 * The grain twists by less than the surrounding brass edging. */
function stem(a:GeoAcc,h:number,tint:number) {
  const oak=mix(0x97512b,tint,.15);
  const section=(y:number,r:number)=>ring('y',[0,y,0],r,r,10);
  const wood=a.pos.length;
  loft(a,[section(-4,17),section(25,19),section(h*.51,15),section(h-37,20),section(h,17)],
    (p,n)=>Math.abs(n.z)>.85?shade(oak,.69):p.z>0?shade(oak,1.12):oak,closed);
  markSurface(a,wood,'timber');
  const metal=a.pos.length;
  for(const y of [11,h-36]){
    loft(a,[section(y-9,19),section(y-6,23),section(y+7,23),section(y+10,19)],
      (_,n)=>Math.abs(n.y)>.2?brass:shade(tint,.68),closed);
  }
  markSurface(a,metal,'metal');
  if(fine())for(const s of [-1,1]){
    line(a,s,2.3,0x653322,[[18.4,24,1],[15.65,h*.38,-4],[14.7,h*.51,-3],[18.8,h-47,2]]);
    line(a,s,1.6,0xe28a4b,[[18,25,4],[15.2,h*.46,2],[14.8,h*.51,4],[17.5,h-52,7]]);
  }
  signet(a,11,22,10,9,tint,honey,4);
}

/** Concentric arcs give the impression of growth rings without adding
 * narrow nested solids for each cut in the face. */
function timber(a:GeoAcc,s:number,h:number,tint:number) {
  const heart=0xb7602c,green=mix(0x315842,tint,.32);
  relief(a,s,0,25,[[64,h-28],[65,h+31],[18,h+35],[-52,h+55],
    [-111,h+95],[-144,h+44],[-150,h-24],[-126,h-102],[-96,h-106],[-38,h-46],[0,h-28]],ink,silver,.12);
  relief(a,s,25,27,[[-4,h+25],[-50,h+42],[-105,h+77],[-128,h+34],[-133,h-24],
    [-111,h-89],[-93,h-83],[-41,h-37],[-5,h-22]],green,brass,.07);
  for(const r of [60,77,98,115]){
    const arc:Point[]=[];
    for(let i=0;i<=8;i++){
      const t=(i-4)*.167;
      arc.push([-Math.cos(t)*r,h-4+Math.sin(t)*r]);
    }
    trace(a,s,27+r*.003,r===98?4:2,r===98?brass:0xa38552,arc);
  }
  relief(a,s,23,30,oval(0,h,39,39,10),heart,brass,.11);
  for(const r of [13,23,29]){
    trace(a,s,30.1,2,0x71321c,oval(-3,h-3,r,r*.91,14));
  }
  jewel(a,s,30,0,h,8,8,honey,ink,6);
  trace(a,s,25.3,4,honey,[[48,h+24],[48,h-21]]);
  if(s>0)signet(a,h,65,18,18,heart,brass,10);
}

function hatchet(a:GeoAcc,s:number,h:number,tint:number) {
  const verdigris=mix(0x278e82,tint,.19),copper=0xe98449;
  relief(a,s,0,21,[[40,h-16],[40,h+30],[-55,h+43],[-103,h+68],[-134,h+39],
    [-121,h-62],[-66,h-34],[4,h-19]],verdigris,copper,.19);
  relief(a,s,21,23,[[-122,h-53],[-132,h+38],[-103,h+66],[-98,h+51],
    [-110,h+27],[-105,h-42]],copper,0xffcd83);
  for(const k of [-1,0,1]){
    relief(a,s,21,22,[[-83,h+k*27-6],[-80,h+k*27+7],[-30,h+k*9]],0xb96c40,honey);
  }
  relief(a,s,21,25,oval(1,h+5,31,30,6),0x215547,copper);
  jewel(a,s,25,1,h+5,15,19,copper,honey,4);
  if(s>0)signet(a,h+6,40,15,19,verdigris,copper,4);
}

function badger(a:GeoAcc,s:number,h:number,tint:number) {
  const soot=mix(0x2d2832,tint,.23);
  relief(a,s,0,21,[[-161,h-92],[-115,h+7],[-65,h+33],[1,h+40],[5,h-20],
    [-70,h-22],[-102,h-43]],soot,silver,.14);
  relief(a,s,0,20,[[-10,h+31],[48,h+42],[91,h+21],[123,h-37],[62,h-11],[-6,h-17]],soot,brass,.14);
  trace(a,s,21.3,8,pearl,[[-29,h+14],[-74,h+13],[-108,h-6],[-143,h-62]]);
  trace(a,s,20.25,7,pearl,[[22,h+15],[59,h+20],[93,h+3],[111,h-20]]);
  for(const k of [-1,1])relief(a,s,5,24,oval(k*35,h+32,14,17,8),soot,brass);
  relief(a,s,3,26,[[-58,h+10],[-25,h+39],[24,h+39],[57,h+10],[40,h-20],
    [0,h-45],[-43,h-18]],soot,brass);
  for(const k of [-1,1]){
    relief(a,s,26,28,[[k*44,h+14],[k*49,h-6],[k*18,h-29],[k*14,h-13]],pearl,0xb3a795);
    jewel(a,s,28,k*20,h+5,8,5,0xdd8b23,ink,6);
  }
  relief(a,s,26,29,[[-15,h+35],[15,h+35],[5,h-22],[-5,h-22]],pearl,silver);
  jewel(a,s,29,0,h-26,12,9,ink,0x584542,6);
  if(s>0){
    const crest:V3[]=[[0,h-41,117],[0,h+2,93],[0,h+23,62],[0,h+40,40]];
    loft(a,crest.map(([x,y,z])=>ring('y',[x,y,z],5,3,4)),pearl,closed);
  }
}

function moonhook(a:GeoAcc,s:number,h:number,tint:number) {
  const outside:Point[]=[],inside:Point[]=[];
  // Both arcs taper to a common point at the horns. Leave the centre open.
  for(let i=0;i<=22;i++){
    const t=i/22,angle=2.15+t*5.1;
    const z=-27+Math.cos(angle)*110,y=h-11+Math.sin(angle)*100;
    const w=Math.sin(Math.PI*t);
    outside.push([z,y]);
    inside.push([z-w*(Math.cos(angle)*46+11),y-w*(Math.sin(angle)*47+9)]);
  }
  // The loop's two lower ends face down in the armory display.
  arch(a,s,outside,inside,16,mix(0x245a89,tint,.25),silver);
  const arc=outside.map(([z,y],i):Point=>[z+(inside[i][0]-z)*.67,y+(inside[i][1]-y)*.67]);
  trace(a,s,16.1,2.6,pearl,arc.slice(1,-1));
  for(const i of [4,8,12,16,19]){
    const [z,y]=arc[i];
    jewel(a,s,16.4,z,y,i===12?9:5,i===12?9:5,pearl,silver);
  }
  relief(a,s,0,21,[[20,h-26],[48,h-16],[71,h+9],[57,h+37],[4,h+19],[-17,h-6]],0x2f4a71,honey);
  jewel(a,s,21,31,h+1,19,19,0xade6f2,silver);
  if(s>0){
    for(const i of [15,18,21]){
      const [z,y]=outside[i];
      signet(a,y,z+1,i===18?12:7,i===18?13:7,0xc0f7ff,silver,6);
    }
  }
}

function acorn(a:GeoAcc,h:number,tint:number) {
  const shell=mix(0xb96523,tint,.17),cap=0x5e3623;
  const round=(z:number,r:number)=>ring('z',[0,h,z],r,r,14);
  loft(a,[round(-131,9),round(-118,26),round(-82,59),round(-51,73),round(11,80),
    round(55,72),round(95,43)],(p,n)=>n.y>.46?shade(shell,1.24):n.y<-.4?
    shade(shell,.65):p.z<-100?shade(shell,.79):shell,closed);
  const lip=(z:number,r:number,k:number)=>ring('z',[0,h,z],r,r,24,{lift:(_,t)=>k*Math.cos(12*t)});
  loft(a,[lip(11,79,7),lip(17,91,8),lip(29,91,8),lip(43,88,0)],(_,n)=>
    n.z<-.45?honey:n.z>.05?cap:brass);
  loft(a,[round(39,87),round(72,78),round(102,50),round(113,16)],
    (_,n)=>n.y>.2?shade(cap,1.17):cap,closed);
  loft(a,[round(105,17),round(119,23),ring('z',[0,h+12,135],15,14,14)],cap,closed);
  if(fine())for(let row=0;row<2;row++)for(let j=0;j<12;j++){
    const t=(j+row*.5)*Math.PI/6,r=row?70:86,z=row?77:44;
    const p=(q:number,u:number,v:number):V3=>[u*Math.cos(t+q),h+u*Math.sin(t+q),v];
    const tip=p(0,r+4,z-16),ridge=p(0,r+9,z+5),heel=p(0,r-(row?22:8),z+25);
    const left=p(-.26,r,z+8),right=p(.26,r,z+8);
    tri(a,tip,right,ridge,0xb56f2e);
    tri(a,tip,ridge,left,0x8a4f23);
    tri(a,ridge,right,heel,0x9d5629);
    tri(a,ridge,heel,left,0x6a3a25);
  }
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      line(a,s,3.3,0xffb757,[[28,h+9*k,-117],[55,h+22*k,-82],[71,h+24*k,-51],[79,h+21*k,10]]);
    }
    jewel(a,s,80,-16,h,22,27,tint,honey,6);
  }
}

function rowan(a:GeoAcc,s:number,h:number,tint:number) {
  const cobble=mix(0x434458,tint,.25);
  for(const k of [-1,1]){
    const cheek=(z:number,w:number,y:number,x:number,color:number,rim:number)=>{
      const c=k*z;
      relief(a,s,0,x,[[c-w,h-y+9],[c-w+8,h-y],[c+w-8,h-y],[c+w,h-y+10],
        [c+w,h+y-10],[c+w-10,h+y],[c-w+8,h+y],[c-w,h+y-7]],color,rim,.13);
    };
    cheek(84,36,69,48,cobble,0x8e919b);
    cheek(53,14,75,53,ink,brass);
    cheek(125,13,58,42,0x686573,silver);
    trace(a,s,48.2,4,0x9d9ba1,[[k*111,h+48],[k*87,h+23],[k*92,h+2],[k*78,h-17]]);
  }
  relief(a,s,0,54,[[-50,h-50],[-50,h+52],[0,h+76],[50,h+52],[50,h-50],[0,h-65]],0x5a2819,brass);
  trace(a,s,54.2,5,honey,[[-27,h+39],[-9,h+18],[5,h+11],[33,h-31]]);
  for(const k of [-1,1]){
    relief(a,s,54,57,[[0,h+16],[k*8,h+37],[k*36,h+48],[k*28,h+27]],0x79904c,honey);
    jewel(a,s,56,k*16,h-3,15,15,0xbc1931,brass);
  }
  jewel(a,s,57,0,h-26,16,16,0xe12733,brass);
  if(s>0){
    // Three polished berries echoed in relief on the visible end.
    for(const k of [-1,1])signetAt(k*13,h+8);
    signetAt(0,h-14);
    function signetAt(x:number,y:number) {
      const start=a.pos.length;
      const section=(z:number,r:number)=>ring('z',[x,y,z],r,r,8);
      loft(a,[section(136,10),section(141,12),section(143,9)],honey);
      loft(a,[section(143,9),section(148,5)],(_,n)=>n.y>.2?0xff4d32:0xa41322,{capEnd:true});
      markSurface(a,start,'enamel');
    }
  }
}

export function meleeModel(a:GeoAcc,item:ArsenalItem,tint:number) {
  const {id}=item;
  binding(a,tint,id==='winterblade'?0x31445e:id==='briar'?0x853821:0x592b20);
  const h=id==='hatchet'?180:id==='moonhook'?278:323;
  if(['timber','hatchet','acorn','rowan','moonhook','badger'].includes(id))stem(a,h,tint);
  if(id==='acorn'){acorn(a,h,tint);return;}
  for(const s of [-1,1]){
    switch(id){
      case 'winterblade': winterblade(a,s,tint);break;
      case 'briar': briar(a,s,tint);break;
      case 'sabre': sabre(a,s,tint);break;
      case 'dirk': dirk(a,s,tint);break;
      case 'timber': timber(a,s,h,tint);break;
      case 'hatchet': hatchet(a,s,h,tint);break;
      case 'badger': badger(a,s,h,tint);break;
      case 'moonhook': moonhook(a,s,h,tint);break;
      case 'rowan': rowan(a,s,h,tint);break;
    }
  }
}
