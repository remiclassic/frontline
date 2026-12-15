import { Color, Matrix4 } from 'three/webgpu';
import type { ArsenalItem } from '../../core/Arsenal';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fine, loft, mix, quad, ring, shade, transformSince, type V3 } from '../creatures/Sculpt';
import { closed } from './Tailoring';
import { markSurface } from './Surfaces';

const brass=0xe8ac53, gilt=0xffe296, bronze=0x885027, night=0x211e36, silver=0xdceeff;
const arcLight=new Color(.5,1.34,2.15), violetLight=new Color(1.27,.78,2.27);
const honey=new Color(2.26,1.12,.23), coal=new Color(2.38,.24,.055);
const dew=new Color(.25,1.92,1.42), pearl=new Color(1.41,1.87,2.32), rose=new Color(2.37,.31,.68);

// Draw in local profile, +u toward the player, +v up, x outward from the
// centre. Each station gives the half-width of a form and its relief.
type Point=[u:number,v:number,width:number,x:number];
type Jewel=number|Color;

/** Cut a curved relief with two broad faces, narrow bright bevels and a
 * raised spine. A fine strip of glass can follow the spine continuously. */
function relief(a:GeoAcc,path:Point[],depth:number,face:number,edge:number,vein?:Jewel){
  const sections:V3[][]=[], inlay:V3[][]=[];
  const detailed=fine(),start=a.pos.length;
  for(let i=0;i<path.length;i++){
    const [u,v,w,x]=path[i],prev=path[Math.max(0,i-1)],next=path[Math.min(i+1,path.length-1)];
    const du=next[0]-prev[0],dv=next[1]-prev[1],inv=1/Math.hypot(du,dv);
    const point=(out:number,across:number):V3=>[x+out,v+du*inv*across,u-dv*inv*across];
    const d=Math.min(depth,w*1.4);
    sections.push(detailed?[point(-d*.7,-w*.8),point(0,-w),point(d*.62,-w*.77),
      point(d,0),point(d*.62,w*.77),point(0,w),point(-d*.7,w*.8)]:
      [point(0,-w),point(d,0),point(0,w),point(-d*.7,0)]);
    if(detailed&&vein!==undefined){
      const b=Math.min(2.35,w*.21);
      inlay.push([point(d+.65,-b),point(d+.65,b)]);
    }
  }
  const shadow=shade(face,.51),low=shade(face,.72),high=shade(face,1.19);
  loft(a,sections,(_,n)=>n.x<-.2?shadow:n.x<.67?edge:n.y<-.09?low:n.y>.16?high:face,
    {capStart:path[0][2]>2,capEnd:path[path.length-1][2]>2});
  markSurface(a,start,face===brass?'metal':'enamel');
  if(detailed&&vein!==undefined){
    const from=a.col.length;
    for(let i=1;i<inlay.length;i++)quad(a,inlay[i-1][0],inlay[i-1][1],inlay[i][1],inlay[i][0],
      typeof vein==='number'?vein:0xffffff);
    if(typeof vein!=='number')for(let j=from;j<a.col.length;j+=3)vein.toArray(a.col,j);
  }
}

/** A convex rose cut, with a narrow dark line between the stone and bezel. */
function stone(a:GeoAcc,x:number,y:number,z:number,r:number,face:number,light:Color,n=8,ratio=1){
  if(!fine()){
    a.prim(UNIT.ico,x,y,z,r,r*2,r*2*ratio,face);
    return;
  }
  const start=a.pos.length;
  const cut=(out:number,size:number,twist=0)=>ring('x',[x+out*r,y,z],size*r*ratio,size*r,n,{rot:twist});
  loft(a,[cut(-.28,.84),cut(-.09,1),cut(.12,.70)],
    (_,m)=>m.x>.8?gilt:m.y<-.2?bronze:brass,{capStart:true});
  markSurface(a,start,'metal');
  const facets=a.pos.length;
  loft(a,[cut(.12,.70),cut(.35,.46,Math.PI/n)],
    (_,m)=>m.x<.45?night:m.y<-.2?shade(face,.56):m.y>.32?shade(face,1.32):face,
    {capEnd:[x+.48*r,y+.07*r,z]});
  a.prim(UNIT.ico,x+.455*r,y,z,r*.18,r*.52,r*.41*ratio,light,0,0,0,0);
  markSurface(a,facets,'crystal');
}

/** The repeating miniature near the player tilts towards the lens, so its
 * colour and facets survive in first person as well as on the turntable. */
function shoulder(a:GeoAcc,item:ArsenalItem,wide:number,end:number,face:number,light:Color){
  const pulse=item.family==='launcher';
  const x=wide*.5;
  relief(a,[[-67,24,3,x-1],[-35,27,10,x+3],[6,29,13,x+4],[43,25,17,x+8],
    [70,19,9,x+1],[end-36,5,1,24]],6,mix(night,face,.34),brass,face);
  const mark=a.vertexCount;
  if(pulse){
    for(const s of [-1,1]){
      relief(a,[[-14,0,2,0],[-12,s*13,4,2],[0,s*20,4,3],[15,s*20,1,6]],4,brass,gilt);
    }
  }else{
    for(let j=0;j<3;j++){
      relief(a,[[0,0,4,-2],[11,9-j*10,6,2],[25,19-j*14,4,3],[37-j*4,25-j*16,.5,4]],
        4,j===1?face:mix(face,night,.34),gilt,j===1?light:undefined);
    }
  }
  stone(a,5,0,0,15,face,light,pulse?6:8,.86);
  transformSince(a,mark,new Matrix4().makeRotationY(-.38).setPosition(x+11,37,40));

  // One enamel relief inset into the otherwise dark panel. Echo the three
  // Hunt gifts with a split crest, a bud, or fanned feathers.
  const gap=item.variant%3, panel=a.vertexCount;
  const base=x+2,accent=pulse?brass:silver;
  for(const s of [-1,1]){
    relief(a,[[-234,8*s,1,base],[-194,15*s,5,base+1],[-160,22*s,7,base+2],
      [-121,18*s,5,base+1],[-83,6*s,1,base]],4,mix(face,night,.35),accent);
    if(pulse||gap===0)relief(a,[[-184,-3*s,3,base+3],[-153,9*s,7,base+4],[-118,3*s,.7,base+5]],
      4,face,brass);
    else if(gap===1)relief(a,[[-177,0,4,base+2],[-150,11*s,8,base+4],[-130,0,1,base+6]],4,face,gilt);
    else relief(a,[[-163,0,4,base+4],[-132,6*s,7,base+6],[-103,10*s,1,base+5]],4,face,silver);
  }
  stone(a,base+9,0,-164,16,face,light,pulse?6:4);
  // Shorter bodies end sooner. Keep the enamel flush on the flat panel.
  if(item.base==='smr')transformSince(a,panel,new Matrix4().makeScale(1,1,.72).setPosition(0,0,-22));
}

/** A small inset on the end grain facing the player. The central glass
 * against dark leather makes a visible point of light even at low resolution. */
function heel(a:GeoAcc,item:ArsenalItem,end:number,face:number,light:Color){
  const pulse=item.family==='launcher',z=65+1.07*(end-65);
  const shape=(d:number,w:number,h:number)=>ring('z',[0,0,z+d],w,h,pulse?6:4);
  let start=a.pos.length;
  loft(a,[shape(-1,18,31),shape(2,19,32),shape(3,16,28)],(_,m)=>m.y<-.2?bronze:gilt);
  markSurface(a,start,'metal');
  start=a.pos.length;
  loft(a,[shape(3,16,28),shape(3.5,12,22),shape(4,8,13)],
    (_,m)=>Math.abs(m.x)>.3?mix(night,face,.42):face,{capEnd:true});
  markSurface(a,start,'enamel');
  a.prim(UNIT.ico,0,0,z+5,13,23,5,light,0,0,0,0);
  if(!pulse)for(const s of [-1,1])
    a.prim(UNIT.ico,s*9,6,z+4,5,18,3,gilt,0,0,-s*.62);
}

/** The shared central setting is recessed below the more colourful stones.
 * Each side starts at the centre plane, so no caps face each other. */
function setting(a:GeoAcc,z:number,r:number,x:number,face:number){
  const section=(offset:number,k:number)=>ring('x',[offset,0,z],r*k,r*k,8);
  loft(a,[section(0,.76),section(x*.68,1),section(x,.74)],
    (_,n)=>n.y<-.33?shade(face,.55):n.x>.2?bronze:face,{capEnd:true});
}

function kingsguard(a:GeoAcc){
  // A gilt coronet with an amber lantern hanging in the central arch.
  setting(a,0,37,39,0x632130);
  relief(a,[[-92,23,2,27],[-75,-19,13,34],[-48,-44,15,41],[0,-50,14,43],
    [48,-44,15,41],[75,-19,13,34],[92,23,2,27]],10,0x8a2837,brass,gilt);
  for(const s of [-1,1]){
    relief(a,[[0,-52,9,46],[43*s,-36,10,47],[66*s,-10,16,40],[71*s,25,11,36],
      [91*s,70,.9,45]],10,brass,gilt,0x7c292b);
    relief(a,[[63*s,8,6,38],[39*s,21,9,39],[16*s,42,11,38],[0,84,1,40]],7,0xedac45,gilt);
    stone(a,48,1,64*s,13,0xb94431,honey,4);
  }
  stone(a,42,66,0,19,0xa5343b,honey,4,.79);
  stone(a,41,0,0,31,0xe47f16,honey,6,.8);
  relief(a,[[-27,-61,2,46],[0,-85,10,42],[27,-61,2,46]],7,brass,gilt,honey);
}

function starfall(a:GeoAcc){
  // Unequal crescents leave the sky open on both sides of the broken star.
  setting(a,0,19,40,0x314e97);
  relief(a,[[22,93,1,51],[57,81,7,48],[79,60,13,42],[91,30,16,36],[93,-3,15,32],
    [79,-36,12,35],[54,-58,7,41],[22,-66,1,50]],10,0xd89749,gilt,0x613953);
  relief(a,[[-26,-98,1,48],[-64,-75,10,37],[-87,-46,15,33],[-95,-13,17,30],
    [-86,19,14,33],[-60,48,10,38],[-28,60,1,51]],10,0xc87d39,gilt,0x633558);
  for(let i=0;i<6;i++){
    const theta=.16+i*Math.PI/3, r=[68,63,47,77,55,51][i];
    const ray=(k:number,width:number,x:number):Point=>[Math.sin(theta)*k,Math.cos(theta)*k,width,x];
    relief(a,[ray(18,7,36),ray(30,12,40),ray(r*.77,6,45),ray(r,.95,49)],
      8,i%2?0x559fe3:0x93e4f6,silver,arcLight);
  }
  stone(a,41,0,0,20,0x4689da,arcLight,6);
  for(const s of [-1,1]){
    stone(a,46,s*30,s*90,10,0x28355f,arcLight,4);
    a.prim(UNIT.ico,49,s*62,s*23,8,14,8,gilt);
  }
}

function cindercone(a:GeoAcc){
  setting(a,-16,45,44,0x5a1c28);
  // The rough basalt plates are deliberately uneven across the split.
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const height=s*[76,52,94][j]+(s<0?-9:0),u=45-44*j;
      relief(a,[[71-j*32,0,13,19],[u+11,height*.32,27,28+j*7],[u-12,height*.71,23-j*3,42+j*5],
        [u-25,height,4+j*3,49+j*3]],14,j===1?0x673541:0x343042,0xa6513b,j===1?0xff9671:coal);
    }
    relief(a,[[107,0,1,12],[66,20*s,13,29],[34,38*s,15,48],[-6,42*s,.7,62]],10,0x412c35,bronze);
  }
  stone(a,57,0,-16,34,0xc23a18,coal,5,1.24);
}

function dewburst(a:GeoAcc){
  setting(a,5,42,40,0x154455);
  // Three curved leaves with narrow wet rims cup a pendulous drop.
  relief(a,[[97,0,2,23],[70,26,14,30],[37,56,22,41],[-2,68,16,51],[-61,64,1,64]],11,
    0x328278,0xafe9a3,dew);
  relief(a,[[-99,0,4,25],[-63,-18,16,33],[-30,-53,19,42],[7,-71,16,47],[57,-82,1,66]],
    12,0x216657,0xabe098,dew);
  relief(a,[[95,0,3,19],[73,-24,16,31],[50,-40,17,44],[17,-55,11,60],[-25,-53,1,68]],
    9,0x7dbb58,0xdeec83,0xeaf6af);
  stone(a,42,0,5,43,0x1db8bb,dew,9,.81);
  a.prim(UNIT.ico,44,9,-55,24,32,26,0x8ce0e0);
  a.prim(UNIT.ico,51,15,-54,16,12,10,pearl);
}

function moonpool(a:GeoAcc){
  setting(a,-17,30,33,0x2a4580);
  relief(a,[[-56,83,.8,61],[10,84,11,49],[52,61,21,44],[74,24,27,36],[71,-26,25,37],
    [40,-67,18,45],[-3,-81,10,61],[-59,-66,1,72]],13,0x394089,silver,pearl);
  relief(a,[[-94,0,1,28],[-74,-23,7,33],[-49,-39,9,47],[-17,-44,10,53],
    [17,-39,5,53],[38,-27,1,49]],7,0x4188ac,silver,arcLight);
  stone(a,37,0,-17,30,0xc7d4ff,pearl,10);
  for(let j=0;j<3;j++)a.prim(UNIT.ico,55+j*3,31+j*11,-50-j*8,11-j*2,12-j*2,11-j*2,silver);
}

function flarefin(a:GeoAcc){
  setting(a,-39,32,40,0x902d3c);
  for(const s of [-1,1]){
    const sail=s>0?0xea6445:0xbe3e52;
    relief(a,[[-75,0,5,21],[-47,s*24,23,34],[2,s*47,33,43],[48,s*54,23,58],
      [76,s*(s>0?96:74),1,73]],10,sail,0xffb266,brass);
    relief(a,[[-52,0,3,27],[-25,26*s,13,51],[20,35*s,16,64],[74,34*s,1,84]],7,
      0xed9554,0xffdf8d,honey);
    relief(a,[[-82,0,2,18],[-61,s*27,6,33],[0,s*75,6,52],[46,s*77,1,58]],5,0xb93835,brass);
  }
  stone(a,55,0,-39,31,0xeb4047,coal,8,1.07);
}

function sunshard(a:GeoAcc){
  setting(a,4,41,41,0xb14d1a);
  for(let j=0;j<10;j++){
    const theta=j*Math.PI/5+.17,r=[98,80,102,75,93,70,102,82,88,63][j];
    const ray=(length:number,w:number,x:number):Point=>
      [Math.sin(theta)*length,Math.cos(theta)*length,w,x];
    relief(a,[ray(28,9,25),ray(47,17,34),ray(r*.83,11,42),ray(r,1,55)],11,
      j%2?0xfb9a29:0xc66522,gilt,j%2?honey:0x813921);
  }
  stone(a,45,0,4,40,0xfcb83f,honey,10);
}

function briarstar(a:GeoAcc){
  setting(a,0,23,31,0x6c3636);
  for(const s of [-1,1]){
    // One strand ducks behind the other, then rolls across its face.
    relief(a,[[-92,0,5,24],[-58,47*s,11,42],[-16,64*s,10,64],[29,46*s,9,48],
      [73,21*s,11,29],[98,0,2,23]],8,0x477141,0xbfd25d,s>0?dew:0xf7ce71);
    relief(a,[[-61,0,5,25],[-30,-37*s,8,32],[14,-63*s,10,45],[51,-56*s,8,66],
      [71,-31*s,6,59],[62,-9*s,1,50]],8,0x854938,0xe29f59,0x512d36);
    relief(a,[[-71,37*s,6,36],[-57,57*s,9,43],[-63,84*s,1,61]],6,0x587f44,0xbdd575);
    relief(a,[[24,54*s,7,46],[46,64*s,8,57],[70,79*s,1,68]],6,0x728b4d,0xd4d563);
  }
  for(let j=0;j<5;j++){
    const u=Math.sin(j*Math.PI*.4),v=Math.cos(j*Math.PI*.4);
    relief(a,[[9*u,9*v,7,32],[20*u,20*v,11,37],[41*u,41*v,1,45]],8,0xf9b33d,gilt);
  }
  stone(a,41,0,0,16,0x92c744,dew,5);
}

function beastbreaker(a:GeoAcc){
  // Broken shield. The two halves follow the zigzag seam at different depths.
  setting(a,0,46,37,0x4b2630);
  for(const s of [-1,1]){
    relief(a,[[s*22,54,21,38],[s*30,35,25,42],[s*25,2,26,44],
      [s*19,-27,17,45],[s*3,-58,2,47]],11,s>0?0xe1a03e:0x9f6227,gilt);
    relief(a,[[s*11,-39,6,31],[s*44,-32,17,40],[s*70,-7,16,43],[s*79,34,10,46],
      [s*(s>0?65:97),s>0?93:62,1,51]],12,0xead6af,0xfff5d5,0xad7e54);
    a.prim(UNIT.ico,55,35,31*s,12,17,17,gilt);
  }
  relief(a,[[0,58,2,52],[-8,26,6,55],[7,11,5,57],[-3,-10,4,56],[5,-24,3,54],
    [1,-57,1,49]],4,night,bronze,honey);
}

function frostfang(a:GeoAcc){
  setting(a,0,41,41,0x1e3856);
  relief(a,[[-95,0,6,24],[-70,18,17,30],[-30,24,26,39],[31,17,22,35],[88,3,3,24]],13,
    0x214064,silver,0x57b5f3);
  for(let j=0;j<4;j++){
    const u=-55+34*j, x=35+4*j,drop=[84,64,99,71][j];
    relief(a,[[u,35,12,x],[u+8,15,22,x+5],[u+3,-28,15,x+12],[u-18,-drop,1,x+23]],
      10,j%2?0x77bbef:0xa1e9ff,silver,arcLight);
  }
  relief(a,[[-76,35,1,39],[-35,41,10,46],[3,34,14,55],[38,41,9,53],[76,33,.8,44]],
    7,0x2f557e,silver);
  stone(a,58,18,4,27,0x277ae6,arcLight,6,.79);
}

function stormwing(a:GeoAcc){
  // Broad swept flights, an overlapping row of coverts and the short fan
  // around the eye. The offset of the tips also opens the wing in plan.
  relief(a,[[-121,0,1,11],[-95,0,15,17],[-63,0,24,21],[-27,0,22,22],[37,0,12,15],[66,0,2,11]],
    17,night,brass);
  const flights:Point[][]=[
    [[-43,5,9,21],[-14,25,23,33],[28,48,21,50],[78,74,16,76],[118,118,.8,93]],
    [[-42,3,12,23],[5,14,24,39],[52,29,19,59],[98,44,14,82],[132,69,1,102]],
    [[-37,0,11,25],[6,0,22,43],[48,-3,19,65],[87,0,14,88],[122,19,1,109]],
    [[-42,0,8,23],[0,-14,18,43],[42,-31,16,61],[77,-37,12,79],[103,-35,1,94]],
    [[-44,-2,13,23],[-8,-26,16,40],[25,-51,15,55],[54,-68,10,68],[79,-77,1,76]]
  ];
  for(let j=0;j<flights.length;j++){
    relief(a,flights[j],9,[0x7553c5,0x503f9a,0x6747ba,0x423786,0x5543a2][j],0xb8b5ff,violetLight);
  }
  for(let j=0;j<4;j++){
    const p=1.5-j;
    relief(a,[[-62,0,9,33],[-35,12*p,18,48],[4,24*p,13,64],[38-Math.abs(p)*7,32*p,.8,74]],
      7,j%2?0x9874eb:0x8d92ef,silver,0x493575);
  }
  for(const s of [-1,1]){
    relief(a,[[-92,0,4,18],[-72,21*s,10,36],[-48,27*s,10,53],[-21,21*s,7,64],[-4,11*s,.9,68]],
      7,0x6a469e,gilt);
  }
  stone(a,61,0,-47,29,0x7668e7,violetLight,8,.89);
}

function stonemaw(a:GeoAcc){
  // Separate upper and lower arcs with receding facets inside the jaw.
  setting(a,68,38,33,0x394148);
  for(const s of [-1,1]){
    const grey=s>0?0x819894:0x566b6d;
    relief(a,[[84,0,14,23],[60,32*s,32,38],[17,53*s,27,43],
      [-39,57*s,23,49],[-86,46*s,20,57]],17,grey,0xb7c9bc,pearl);
    for(let j=0;j<3;j++){
      const u=1-j*37+(s>0?0:16),tip=(j===2?11:25)*s;
      relief(a,[[u,62*s,12,53],[u-5,44*s,15,58],[u-12,tip,.9,61]],
        9,0xd2c6a8,0xffe9b1);
    }
  }
  stone(a,53,0,64,25,0x708c84,pearl,5);
}

function emberdrake(a:GeoAcc){
  setting(a,-27,43,36,0x81232a);
  for(const s of [-1,1]){
    relief(a,[[-41,19*s,11,28],[-14,43*s,21,33],[26,56*s,16,42],
      [62,52*s,9,54],[94,70*s,.8,69]],12,s>0?0xeb9b47:0xbe6736,gilt,0x603544);
    for(let j=0;j<3;j++){
      const u=31-j*36,x=30+j*7;
      relief(a,[[u-29,0,6,x],[u-8,21*s,24,x+8],[u+18,27*s,12,x+12],[u+38,17*s,1,x+15]],
        8,j%2?0xa53033:0xda4c26,0xffac48,j%2?undefined:coal);
    }
  }
  stone(a,57,0,-39,30,0xe73120,coal,7,.83);
}

function galefeather(a:GeoAcc){
  setting(a,-63,25,28,0x1d6967);
  // The long principal plume curls around an open centre.
  relief(a,[[-78,-13,6,27],[-44,-50,18,43],[4,-61,20,59],[61,-44,20,74],
    [83,-9,18,78],[66,34,15,77],[33,58,11,73],[-16,65,1,66]],11,
    0x35b6b5,0xbdf6da,dew);
  for(let j=0;j<4;j++){
    const u=-56+j*26, x=39+j*9;
    relief(a,[[u,-43,4,x],[u+16,-53,12,x+8],[u+37,-45,10,x+15],[u+54,-28+j*4,1,x+16]],
      6,j%2?0x488eac:0x80ece1,silver);
  }
  relief(a,[[-79,-7,3,28],[-74,22,11,34],[-55,43,12,43],[-13,54,1,54]],7,0x427b89,gilt);
  stone(a,41,-3,-61,22,0x37c6c8,dew,7);
}

function thornback(a:GeoAcc){
  setting(a,0,41,33,0x623630);
  for(let j=0;j<4;j++){
    const u=46-j*38,x=31+j*6,tip=[69,94,76,60][j];
    relief(a,[[u,-48,1,x],[u-14,-15,27,x+7],[u-13,15,28,x+8],
      [u,35,18,x+10],[u+29,tip,1,x+18]],12,j%2?0x648534:0x396138,0xbdcb62,honey);
    relief(a,[[u-11,0,3,x+20],[u+3,10,5,x+18],[u+12,20,1,x+14]],3,0x75432a,gilt,honey);
  }
  relief(a,[[-74,-14,3,54],[-34,-28,10,67],[0,-31,12,63],[42,-23,9,55],[79,-18,1,41]],
    8,0x8a4d2a,0xc38e55);
  stone(a,71,-13,-33,21,0xbaa236,honey,6);
}

function rosehart(a:GeoAcc){
  setting(a,0,32,35,0x82304c);
  for(const s of [-1,1]){
    relief(a,[[0,-38,7,29],[43*s,-16,13,35],[70*s,15,11,47],
      [76*s,50,8,55],[65*s,91,.8,62]],9,0xffdba4,0xfff0cc,0xc79565);
    relief(a,[[49*s,-10,6,40],[52*s,25,7,42],[36*s,53,1,49]],7,0xebbb87,gilt);
    relief(a,[[72*s,29,7,51],[91*s,51,6,53],[101*s,73,1,56]],6,0xfcd197,gilt);
    relief(a,[[6*s,-38,7,38],[20*s,-19,16,48],[31*s,9,14,56],[24*s,37,.8,64]],
      9,0xeb6082,0xffc0a1,rose);
    relief(a,[[3*s,-39,6,38],[26*s,-49,11,43],[46*s,-48,8,44],[72*s,-37,.7,59]],
      8,0x57865e,0xb8cd74);
  }
  stone(a,55,5,0,32,0xe3507c,rose,7,.77);
}

function nightglider(a:GeoAcc){
  setting(a,-65,27,35,0x1c2145);
  // The receding tips of the shorter vanes scallop the trailing edge.
  for(let j=0;j<5;j++){
    const u=[107,75,96,60,73][j],v=[82,31,-4,-33,-82][j];
    relief(a,[[-72,5-j*3,12,28],[-26,v*.44,22,44],[28,v*.66,24,60],
      [u-19,v*.75,12,72],[u,v,.7,90]],9,j%2?0x424884:0x282960,
      0x787dd2,j%2?0x9e89cf:0x5362bb);
    if(fine())for(let k=0;k<3;k++)a.prim(UNIT.ico,54+8*k,v*(.44+k*.11),-26+k*27,6,8-k,6,
      k===1?pearl:violetLight);
  }
  relief(a,[[-91,0,2,28],[-54,32,11,39],[-8,59,10,57],[51,68,7,77],[108,84,1,91]],
    7,0x878bcf,silver);
  stone(a,50,0,-67,24,0x5d58cb,violetLight,5);
}

function cragbell(a:GeoAcc){
  setting(a,0,23,32,0x3a3440);
  for(const s of [-1,1]){
    relief(a,[[s*95,-45,7,25],[s*75,-14,21,30],[s*78,26,14,38],
      [s*61,s===1?92:66,1,48]],14,0x876458,0xb78d68);
    relief(a,[[s*87,28,7,34],[s*52,42,10,42],[s*13,40,6,43]],7,0x804329,brass);
  }
  relief(a,[[0,35,16,38],[0,13,30,44],[0,-20,33,47],[0,-49,49,52]],17,
    0xc77c3c,gilt,0x75391c);
  relief(a,[[-49,-48,6,56],[-18,-54,9,65],[-7,-47,6,68],[2,-55,7,69],
    [19,-59,8,65],[52,-48,4,55]],6,0x6e402c,gilt,honey);
  stone(a,51,-68,0,17,0xac5e35,honey,6);
  stone(a,43,39,0,14,0xe69442,honey,4);
}

function bloodbloom(a:GeoAcc){
  setting(a,0,39,36,0x8e1b3c);
  for(let j=0;j<5;j++){
    const t=j*Math.PI*.4+.2;
    const petal=(r:number,w:number,x:number,tilt=0):Point=>[Math.sin(t+tilt)*r,Math.cos(t+tilt)*r,w,x];
    relief(a,[petal(8,6,23),petal(41,23,36),petal(65,31,49,.08),petal(82,21,61,.12),
      petal(89,4,72,.15)],13,j%2?0x9f163b:0xd52743,0xff8787,rose);
    relief(a,[petal(10,4,37),petal(26,13,46,.34),petal(36,11,56,.45),petal(43,1,63,.49)],
      7,0xed4b46,gilt);
  }
  stone(a,56,0,0,25,0xd61545,rose,8);
}

function skylark(a:GeoAcc){
  setting(a,0,28,34,0x37619b);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const u=s*(89-j*20),v=64+14*j;
      relief(a,[[0,-15,7,23],[s*35,5+8*j,18,34+j*3],[u*.85,v*.53,14,51+j*3],
        [u,v,.8,77+j*3]],8,j%2?0xcce8f3:0x80b4e3,silver,j%2?arcLight:0x4e8cba);
    }
    relief(a,[[76*s,-7,1,30],[51*s,-23,10,36],[22*s,-33,13,48],[0,-71,.7,56]],
      8,0x5983b6,gilt);
  }
  stone(a,49,0,0,33,0x518dd4,arcLight,6,.76);
}

type Motif={sculpt:(a:GeoAcc)=>void;light:Color;enamel?:number};
const motifs:Record<string,Motif>={
  kingsguard:{sculpt:kingsguard,light:honey,enamel:0xb82e36},
  starfall:{sculpt:starfall,light:arcLight,enamel:0x457bcb},
  cindercone:{sculpt:cindercone,light:coal,enamel:0xba4524},
  dewburst:{sculpt:dewburst,light:dew,enamel:0x249e93},
  moonpool:{sculpt:moonpool,light:pearl,enamel:0x656abb},
  flarefin:{sculpt:flarefin,light:coal,enamel:0xd84836},
  sunshard:{sculpt:sunshard,light:honey,enamel:0xf59a28},
  briarstar:{sculpt:briarstar,light:dew,enamel:0x729944},
  beastbreaker:{sculpt:beastbreaker,light:honey},
  frostfang:{sculpt:frostfang,light:arcLight},
  stormwing:{sculpt:stormwing,light:violetLight},
  stonemaw:{sculpt:stonemaw,light:pearl},
  emberdrake:{sculpt:emberdrake,light:coal},
  galefeather:{sculpt:galefeather,light:dew},
  thornback:{sculpt:thornback,light:honey},
  rosehart:{sculpt:rosehart,light:rose},
  nightglider:{sculpt:nightglider,light:violetLight},
  cragbell:{sculpt:cragbell,light:honey},
  bloodbloom:{sculpt:bloodbloom,light:rose},
  skylark:{sculpt:skylark,light:arcLight}
};

export function enchanted(a:GeoAcc,item:ArsenalItem,wide:number,end:number,front:number,length:number,tint:number):void {
  const span=length-front, centre=front+span*.52;
  const {sculpt,light,enamel}=motifs[item.id];
  // Inset enamel shoulders collect the tips of the openwork. Nothing
  // extends back into the forward paw's contact patch.
  const caps=a.pos.length;
  for(const direction of [-1,1]){
    const start=direction===1?front:length;
    const section=(d:number,r:number)=>ring('z',[0,11,-start-d*direction],r,r,10);
    loft(a,[section(0,19),section(9,31),section(22,35),section(38,31),section(50,17)],
      (_,n)=>n.z*direction<-.42?bronze:n.z*direction>.32?brass:mix(night,tint,.37),closed);
  }
  markSurface(a,caps,'metal');
  if(fine())heel(a,item,end,enamel??item.color,light);
  for(const side of [-1,1]){
    const start=a.vertexCount;
    sculpt(a);
    const scale=Math.min(1.35,span/215);
    transformSince(a,start,new Matrix4().makeScale(1,Math.min(1,Math.max(.85,scale)),scale).setPosition(0,11,-centre));
    if(fine())shoulder(a,item,wide,end,enamel??item.color,light);
    if(side<0)transformSince(a,start,new Matrix4().makeScale(-1,1,1));
  }
}
