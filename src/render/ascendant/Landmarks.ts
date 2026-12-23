import { Color, Matrix4 } from 'three/webgpu';
import { type GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, shade, transformSince, type V3 } from '../creatures/Sculpt';

const gold=0xffbd43, cream=0xffedc8, basalt=0x393747, dark=0x222135, oak=0x76442d;
const scarlet=0xcf2535, blue=0x2952a0, jade=0x158985, frost=0xf6fcff, steel=0x778598;
const glass=new Color(2.6,1.18,.18), fire=new Color(4,.38,.045), ice=new Color(.29,2,2.6);
const both=[-1,1], quarter=Math.PI/4;

/** Make each miniature around its own foundation. Only transform its new vertices,
 * so a whole collection of sites can share the terrain's draw call. */
function place(a:GeoAcc,start:number,x:number,y:number,z:number,size:number,angle:number) {
  const matrix=new Matrix4().makeRotationY(angle).multiply(new Matrix4().makeScale(size,size,size));
  transformSince(a,start,matrix.setPosition(x,y,z));
}

function flag(a:GeoAcc,x:number,y:number,z:number,c:number,size=1) {
  a.box(x,y+.47*size,z,.054*size,size,.054*size,oak);
  a.prim(UNIT.ico,x,y+size,z,.16*size,.19*size,.16*size,gold);
  const start:V3=[x,y+.96*size,z],end:V3=[x,y+.46*size,z];
  fin(a,start,end,[x+.97*size,y+.85*size,z+.15*size],.066*size,c);
  fin(a,[x,y+.63*size,z],end,[x+.93*size,y+.51*size,z-.07*size],.058*size,c);
}

function courtyard(a:GeoAcc,c:number,w=4.45,d=2.8) {
  a.box(0,.02,0,w,.36,d,shade(c,.69));
  a.box(0,.22,0,w+.11,.14,d+.1,c);
  for(let i=0;i<3;i++) a.box(0,.035+.044*i,d*.5+.37-i*.16,1.27-i*.08,.095+i*.09,.19,shade(c,1+i*.07));
}

function lamp(a:GeoAcc,x:number,z:number,h:number,c=gold) {
  a.box(x,h*.5,z,.1,h,.1,basalt);
  a.box(x,h,z,.22,.08,.22,c);
  a.box(x,h+.17,z,.17,.27,.17,glass);
  a.prim(UNIT.cone4,x,h+.42,z,.47,.28,.47,c,0,quarter);
}

function hall(a:GeoAcc,x:number,z:number,w:number,d:number,h:number,stone:number,roof:number) {
  const rise=w*.51;
  a.box(x,h/2,z,w,h,d,stone);
  a.prim(UNIT.prism,x,h+rise*.5,z,w*1.17,rise,d+.25,roof);
  a.box(x,h+rise,z,.095,.09,d+.38,shade(roof,1.35));
  for(const s of both){
    a.box(x+s*w*.5,h,z,.08,.1,d+.27,oak);
    for(const side of both){
      const face=z+side*d/2;
      a.box(x+s*w*.28,h*.62,face,.13*w,.26*h,.07,glass);
      a.box(x+s*w*.46,h*.52,face,.075,h,.106,oak);
      a.box(x+s*w*.29,h+rise*.5,face+side*.135,w*.81,.073,.072,shade(roof,.68),0,0,-s*.717);
    }
    for(const stripe of [.3,.61])a.box(x+s*w*.585*stripe,h+rise*(1-stripe),z,.085,.06,d+.28,shade(roof,.86),0,0,-s*.717);
  }
  a.box(x,h,z,w*1.12,.09,d+.29,oak);
  a.box(x,h*.28,z+d/2,w*.25,h*.56,.08,oak);
}

/** Tapered courses give spires, furnaces and stepped beacons an individually
 * readable profile at the scale where individual window mullions disappear. */
function courses(a:GeoAcc,x:number,z:number,levels:number[][],n=8) {
  for(let i=1;i<levels.length;i++){
    const [low,bottom]=levels[i-1], [high,top,c]=levels[i];
    loft(a,[ring('y',[x,low,z],bottom,bottom,n,{rot:Math.PI/n}),
      ring('y',[x,high,z],top,top,n,{rot:Math.PI/n})],c,{capEnd:i===levels.length-1});
  }
}

function spire(a:GeoAcc,x:number,z:number,r:number,h:number,rise:number,wall:number,roof:number) {
  courses(a,x,z,[[.01,r*1.36],[.53,r*1.26,shade(wall,.7)],[.64,r,wall],[h-.27,r,wall],
    [h-.13,1.2*r,shade(wall,.78)],[h,r*1.2,wall],[h,1.49*r,gold],[h+.08,1.49*r,gold],
    [h+rise*.32,r,roof],[h+rise*.32,r*1.14,shade(roof,.75)],[h+rise*.36,r*1.1,shade(roof,.81)],
    [h+rise*.8,r*.313,shade(roof,1.11)],[h+rise,.034,roof]]);
  a.prim(UNIT.ico,x,h+rise,z,.18,.28,.18,gold);
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2;
    a.box(x+Math.sin(t)*r*.92,h-.56,z+Math.cos(t)*r*.92,.36*r,.36,.064,dark,0,t);
    a.box(x+Math.sin(t)*r*.97,h-.54,z+Math.cos(t)*r*.97,.23*r,.29,.055,glass,0,t);
  }
}

function arch(a:GeoAcc,x:number,z:number,base:number,leg:number,r:number,t:number,d:number,stone:number,n=11) {
  const R=r+t/2;
  for(const s of both){
    a.box(x+s*R,base+leg*.5,z,t,leg,d,stone);
    a.box(x+s*R,base+leg,z,t+.15,.15,d+.13,shade(stone,1.18));
    a.box(x+s*R,base+.17,z,t+.16,.34,d+.16,shade(stone,.79));
  }
  for(let i=0;i<n;i++){
    const u=Math.PI*((i+.5)/n-.5), key=i===(n-1)/2;
    a.box(x+Math.sin(u)*R,base+leg+Math.cos(u)*R,z,2*(r+t)*Math.tan(Math.PI*.5/n),
      key?t*1.46:t,d+(key?.13:.024*(i%2)),key?gold:i%2?stone:shade(stone,.88),0,0,-u);
  }
}

function valen(a:GeoAcc) {
  const stone=0xe8bd89;
  courtyard(a,stone);
  hall(a,.1,-.4,1.86,1.72,2.55,stone,blue);
  for(const s of both){
    spire(a,s*1.51,-.78,.443,2.81+s*.5,1.25,cream,blue);
    spire(a,s*1.65,.88,.375,1.8,1.04,stone,blue);
    a.box(s*.99,.8,.94,1.3,1.12,.66,cream);
    for(let i=0;i<3;i++)a.box(s*(.6+i*.36),1.48,1.14,.23,.25,.33,stone);
    a.box(s*1.04,.98,1.3,.33,.8,.07,scarlet);
    a.box(s*1.04,1.07,1.35,.17,.17,.045,gold,0,0,quarter);
    lamp(a,s*.74,1.38,.72);
  }
  spire(a,-.48,-.85,.52,3.67,1.44,cream,blue);
  arch(a,0,1.13,.27,.71,.39,.22,.58,stone);
  a.box(0,.82,.83,.98,1.19,.23,oak);
  for(let i=-2;i<=2;i++)a.box(i*.155,.79,.97,.042,1.12,.06,dark);
  flag(a,-.48,5.1,-.85,scarlet,1.03);
}

function northborn(a:GeoAcc) {
  const slate=0x425469, stone=0xc6d5dc;
  courtyard(a,steel);
  arch(a,0,.3,.21,1.25,.64,.4,1,stone);
  for(const s of both){
    const x=s*1.4,h=s>0?2.8:3.53;
    a.box(x,h/2,0,1.16,h,1.8,stone);
    a.box(x,.65,0,1.38,.81,2,steel);
    a.box(x,h-.17,0,1.28,.33,1.91,slate);
    a.prim(UNIT.prism,x,h+.48,0,1.67,1.18,2.17,slate);
    a.prim(UNIT.prism,x,h+.86,0,.91,.68,2.25,frost);
    a.box(x,h-1.08,.92,.49,1.25,.09,0x225c81);
    a.box(x,h-1.14,.987,.24,.24,.045,cream,0,0,quarter);
    for(const t of both){
      a.box(x+t*.49,h*.5,.92,.12,h-.42,.22,slate);
      a.box(x+t*.33,h-.52,0,.79,.19,2.09,slate);
      a.box(x,h+1.1,t*1.1,.1,.8,.14,oak,t*.57);
      for(const p of both)a.box(x+t*.58,h-1.17,p*.51,.11,.51,.24,glass);
      a.box(x+t*.42,1.01,1.12,.25,1.8,.37,steel,-.14);
      a.box(x+t*.41,h+.55,1.04,.94,.1,.21,gold,0,0,-t*.95);
    }
    lamp(a,x-s*.64,1.1,1.18,slate);
    flag(a,x,h+1.16,0,s>0?scarlet:blue,.81);
  }
}

function frostfall(a:GeoAcc) {
  courtyard(a,steel);
  // The old tram terminal, clock and apartment corners are visible above the snow.
  for(const [x,z,w,h,c] of [[0,-.48,1.28,4.12,0x47769a],[-1.32,-.5,1,2.34,0x865d58],
    [1.41,-.6,1.07,3.13,0x7494a7],[-1.58,.66,.88,1.35,0x6899a8],[1.06,.55,.96,1.97,0xa6593d]]){
    a.box(x,h*.5,z,w,h,1.2,c);
    a.box(x,h,z,w+.1,.18,1.34,frost);
    if(x!==0){
      a.box(x-w*.24,h+.18,z,.21,.55,.23,steel);
      a.box(x-w*.24,h+.49,z,.29,.09,.29,frost);
    }
    for(const s of both) {
      a.box(x+s*(w/2-.05),h*.5,z,.14,h,1.3,0xbbcece);
      for(let j=0;j<h-1;j++){
        a.box(x+s*w*.18,.7+j*.79,z+.605,w*.18,.41,.045,j%3===1?glass:dark);
        a.box(x+s*w*.495,.7+j*.79,z,.07,.43,.56,j%3===2?glass:dark);
        a.box(x+s*w*.5,.46+j*.79,z,.13,.065,.74,frost);
      }
    }
  }
  a.box(0,4.31,-.48,.87,.41,.83,steel);
  a.prim(UNIT.cone4,0,4.85,-.48,1.42,.78,1.4,blue,0,quarter);
  a.box(0,5.44,-.48,.068,.76,.068,gold);
  a.prim(UNIT.cyl,0,3.58,.153,.75,.11,.75,glass,Math.PI/2);
  a.box(.115,3.58,.219,.28,.05,.054,dark);
  a.box(0,3.68,.219,.054,.235,.054,dark);
  hall(a,-.18,.85,1.05,.96,1.14,steel,frost);
  for(const x of [-1.92,1.91])a.box(x,1.32,-1.05,.31,2.86,.27,steel);
  for(const s of both)lamp(a,s*.84,1.36,1.12,0x63444c);
}

function tundra(a:GeoAcc) {
  courtyard(a,0xc1d4e3);
  hall(a,-1.28,.19,1.23,1.99,1.24,0xa64535,frost);
  hall(a,1.52,-.23,.99,1.8,1.14,steel,frost);
  courses(a,.13,-.32,[[0,1],[.6,.91,steel],[2.16,.83,0xb2d0db],[2.23,.97,gold],[2.53,.97,blue],
    [2.61,1.02,frost],[3.18,.94,0x4799b9],[3.61,.52,0x58a7ba],[3.71,.08,frost]],12);
  for(let i=0;i<8;i++){
    const u=i*quarter;
    a.box(.13+.85*Math.sin(u),1.5,-.32+.85*Math.cos(u),.36,.71,.08,dark,0,u);
    a.box(.13+.885*Math.sin(u),1.58,-.32+.885*Math.cos(u),.17,.47,.05,glass,0,u);
  }
  const angle=Math.PI*.29;
  for(const [r,length,h,c] of [[.27,1.27,1.04,blue],[.18,.98,1.97,cream],[.31,.27,2.43,gold],[.22,.09,2.57,dark]]){
    a.prim(UNIT.cyl,.13+h*Math.sin(angle),3.04+h*Math.cos(angle),-.32,2*r,length,2*r,c,0,0,-angle);
  }
  a.box(-1.59,2.3,-.52,.1,4.5,.1,steel);
  a.box(-1.59,3.81,-.52,1.3,.1,.11,scarlet);
  for(const s of both){
    a.box(-1.59+s*.46,4.04,-.52,.085,.49,.085,cream);
    lamp(a,s*.61,1.16,.8,blue);
  }
  flag(a,-1.59,4.43,-.52,scarlet,.74);
}

function heartlands(a:GeoAcc) {
  const stone=0xe9dfc5, tile=0x348177;
  courtyard(a,stone,4.46,2.11);
  hall(a,0,-.37,1.78,1.88,1.85,cream,tile);
  spire(a,0,-.44,.65,3.72,1.71,frost,tile);
  for(const s of both){
    spire(a,s*1.63,-.49,.43,2.44,1.35,stone,tile);
    spire(a,s*.95,.27,.35,1.95,1.15,cream,tile);
  }
  for(let i=-1;i<=1;i++)arch(a,i*1.45,1.15,0,.42,.53,.22,.73,stone,7);
  a.box(0,1.26,1.15,4.86,.18,.83,cream);
  for(const s of both)a.box(0,1.41,1.15+s*.39,4.92,.14,.13,stone);
  for(const x of [-2.12,-.74,.74,2.12]){
    a.box(x,1.52,1.15,.24,.64,.84,stone);
    a.prim(UNIT.ico,x,1.98,1.15,.28,.45,.28,gold);
  }
}

function durn(a:GeoAcc) {
  courtyard(a,steel);
  const ore=0xc6823f;
  // Counterweights flank the mountain gallery doors.
  for(const s of both){
    for(let i=0;i<3;i++){
      const h=3.88-.76*i,x=s*(1.24+.4*i);
      a.box(x,h/2,-.17,.53,h,2.12-i*.46,basalt);
      a.box(x,h-.28,-.17,.64,.31,2.26-i*.46,steel);
      a.box(x,h-.58,-.17,.64,.08,2.29-i*.46,ore);
      a.box(x,h*.56,.91-i*.23,.21,h*.51,.09,glass);
      a.box(x,h*.31,1.06-i*.23,.37,h*.66,.35,steel,-.22);
    }
    a.box(s*.48,1.37,.57,.92,2.35,.47,dark);
    a.box(s*.18,1.17,.83,.11,1.86,.11,ore);
    for(let i=0;i<4;i++)a.box(s*.56,.67+i*.5,.86,.7,.08,.12,ore);
  }
  a.box(0,2.18,-.37,2,4.19,1.63,basalt);
  for(let j=0;j<3;j++)a.box(0,4.29+j*.11,-.37,1.87-j*.46,.17,1.48-j*.35,steel);
  a.box(0,3.46,.46,1.43,1.43,.51,ore,0,0,quarter);
  a.box(0,3.46,.75,.96,.96,.17,dark,0,0,quarter);
  for(let i=0;i<8;i++){
    const t=i*quarter;
    a.box(Math.sin(t)*.48,3.46+Math.cos(t)*.48,.9,.23,.38,.21,gold,0,0,-t);
  }
  a.prim(UNIT.cyl,0,3.46,.89,.88,.18,.88,ore,Math.PI/2);
  a.prim(UNIT.cyl,0,3.46,1,.43,.26,.43,glass,Math.PI/2);
  for(let j=0;j<6;j++) a.box(0,.316,1+j*.2,1.46,.067,.086,oak);
  for(const s of both) a.box(s*.59,.37,1.3,.13,.11,1.19,ore);
}

function sunDial(a:GeoAcc) {
  const sand=0xe8a052;
  courtyard(a,sand);
  courses(a,0,.17,[[0,1.49],[.49,1.49,0x965435],[.57,1.36,cream],[.71,1.32,gold],
    [.76,1.25,0x18567a]],16);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    a.box(Math.sin(t)*1.03,.78,.17+Math.cos(t)*1.03,.09,.08,i%4?.24:.45,gold,0,t);
  }
  a.prim(UNIT.cone4,0,1.72,.17,.54,2.07,.54,gold,0,quarter);
  for(const s of both){
    const x=s*1.74;
    a.box(x,1.45,-.44,.78,2.92,.88,sand);
    a.box(x,2.82,-.44,1,.22,1,cream);
    a.box(x,3.04,-.44,.81,.41,.85,0x944930);
    a.prim(UNIT.cone4,x,3.6,-.44,1.27,.74,1.27,gold,0,quarter);
    a.box(x,1.81,.013,.29,1.45,.08,0x0d6283);
    a.box(x,1.84,.072,.19,.19,.07,gold,0,0,quarter);
    for(const z of [.52,1.18]) {
      a.box(x,.98,z,.32,1.83,.32,cream);
      a.box(x,1.83,z,.44,.17,.44,gold);
    }
    a.box(x,2.06,.83,.54,.28,1.34,sand);
    a.box(x,2.24,.83,.32,.08,1.32,0x146886);
  }
  // The pole of the celestial dial rises through two inclined meridian rings.
  a.box(0,2,-.95,.44,3.92,.51,sand);
  for(const s of both){
    const start=a.vertexCount;
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8;
      a.box(1.24*Math.sin(t),1.24*Math.cos(t),0,.51,.126,.15,s>0?gold:0xf7dc84,0,0,-t);
    }
    place(a,start,0,4,-.95,1,s*.76);
  }
  a.prim(UNIT.ico1,0,4,-.95,.92,.92,.92,glass);
}

function lightHouse(a:GeoAcc) {
  const x=-.46,z=-.31;
  courtyard(a,0x9f7960);
  courses(a,x,z,[[.1,1.09],[.62,.98,steel],[.76,.8,cream],[1.44,.76,cream],
    [2.02,.71,scarlet],[2.82,.63,cream],[3.36,.57,scarlet],[3.84,.5,cream],[4,.88,basalt],
    [4.13,.88,cream],[4.16,.52,basalt]]);
  a.prim(UNIT.cyl,x,4.51,z,.92,.77,.92,glass,0,Math.PI/8);
  for(let i=0;i<8;i++){
    const t=i*quarter;
    a.box(x+.77*Math.sin(t),4.29,z+.77*Math.cos(t),.064,.32,.064,basalt,0,t);
    a.box(x+.716*Math.sin(t+quarter/2),4.45,z+.716*Math.cos(t+quarter/2),.64,.06,.06,basalt,0,t+quarter/2);
    if(!(i%2))a.box(x+.46*Math.sin(t),4.54,z+.46*Math.cos(t),.084,.78,.084,basalt,0,t);
  }
  a.prim(UNIT.cone,x,5.24,z,1.44,.74,1.44,scarlet);
  a.prim(UNIT.ico,x,5.61,z,.23,.37,.23,gold);
  for(let i=0;i<3;i++)a.box(x,1.26+i,z+.74-.08*i,.21,.36,.08,dark);
  hall(a,1.12,-.38,1.17,1.46,1.12,cream,scarlet);
  for(let i=0;i<3;i++){
    const bx=-1.61+.43*i;
    a.prim(UNIT.cyl6,bx,.521,1.06,.43,.48,.43,oak);
    for(const h of [.38,.67])a.prim(UNIT.cyl6,bx,h,1.06,.47,.073,.47,basalt);
  }
  lamp(a,-1.86,-.14,1.08);
  for(let i=0;i<9;i++)a.box(.17+i*.235,.34,1.29,.225,.14,1.1,i%2?0xaf6843:0xcf9457);
  for(const p of [.16,1.1,2.05])for(const side of both) {
    a.prim(UNIT.cyl6,p,.37,1.31+side*.49,.16,.93,.16,oak);
    a.prim(UNIT.cyl6,p,.76,1.31+side*.49,.175,.09,.175,cream);
  }
  flag(a,1.13,1.63,-.43,blue,.89);
}

function sunken(a:GeoAcc) {
  const stone=0xcfc6a1, moss=0x739246;
  courtyard(a,stone);
  for(let i=-1;i<=1;i++)arch(a,i*1.43,.91,.23,1.07,.48,.25,.41,stone,9);
  a.box(-.37,2.04,.91,3.84,.23,.56,stone);
  for(let i=0;i<6;i++)a.box(-1.92+i*.6,2.16,.91,.55,.1,.6,i%3?moss:cream,.02,i*.035,i*.05);
  spire(a,-1.28,-.63,.63,2.96,1.68,stone,jade);
  for(const x of [.16,1.35,1.87]){
    const h=x===1.35?2.6:1.16;
    a.prim(UNIT.cyl6,x,h/2,-.69,.51,h,.51,stone,0,0,x===1.35?-.083:0);
    a.box(x+.05,h,-.69,.63,.23,.64,moss,.13,.22,-.05);
  }
  for(let i=0;i<3;i++)a.box(.16+i*.57,.47,.12,.55,.52,.64,stone,.3*i,.8*i,.6);
  for(const [u,v] of [[.92,.3],[-1.91,1.14],[-.44,-1.16],[1.73,-.41]]){
    a.prim(UNIT.ico,u,.37,v,.76,.33,.49,moss);
    a.prim(UNIT.ico,u-.1,.42,v+.14,.44,.44,.45,0x98ad42);
  }
}

function forestTemple(a:GeoAcc) {
  const wall=0xe6e6bf;
  a.prim(UNIT.cyl,0,.15,0,4.17,.5,3.16,0x55836c);
  a.prim(UNIT.cyl,0,.44,0,4.05,.15,3,wall);
  for(let i=0;i<6;i++){
    const t=(i+.5)*Math.PI/3,x=1.62*Math.sin(t),z=1.04*Math.cos(t),h=2.13-.54*Math.cos(t);
    spire(a,x,z,.39,h,1.19,wall,jade);
    const start=a.vertexCount;
    // Folded, gilded leaf brackets grow out of the sanctuary.
    for(const side of both) {
      fin(a,[0,.44,1.38],[0,h,1.34],[side*.41,h+.54,1.82],.22,side>0?0x47764c:gold);
    }
    place(a,start,0,0,0,1,t);
  }
  spire(a,0,0,.73,3.37,2.44,cream,0x158c9d);
  for(let i=0;i<6;i++){
    const u=i*Math.PI/3;
    a.box(.68*Math.sin(u),2.26,.68*Math.cos(u),.13,1.67,.09,ice,0,u);
  }
}

function sanctuary(a:GeoAcc) {
  courtyard(a,basalt);
  for(let i=0;i<5;i++)a.box(0,.44+i*.22,.79-i*.24,2.16-i*.14,.33,1.04,steel);
  for(const s of both){
    for(const t of both){
      const x=s*1.55,z=t*.92,h=t>0?2.48:4;
      courses(a,x,z,[[0,.63],[.75,.54,basalt],[.86,.55,gold],[h-.51,.32,dark],[h-.36,.49,gold],
        [h-.26,.49,scarlet],[h-.15,.34,basalt],[h+.6,.039,basalt]],4);
      a.box(x,h*.54,z+.292,.11,h*.55,.12,fire,-.068);
    }
  }
  arch(a,0,-.78,.92,1.94,1.13,.28,.61,steel);
  a.box(0,4.28,-.78,.77,.77,.78,gold,0,0,quarter);
  a.box(0,4.28,-.78,.53,.53,.82,fire,0,0,quarter);
  courses(a,0,.09,[[1.31,.31],[2,.33,basalt],[2.37,.82,0xa64925],[2.5,.86,gold]]);
  a.prim(UNIT.ico,0,2.9,.09,1.28,1.69,1.28,fire);
  a.prim(UNIT.ico,0,2.91,.09,.91,1.33,.91,glass);
}

function forge(a:GeoAcc) {
  const copper=0xc96e35;
  courtyard(a,basalt);
  hall(a,-.05,.38,2.41,1.56,1.47,0x716574,basalt);
  arch(a,0,1.17,.21,.69,.52,.16,.21,copper);
  a.box(0,.74,1.19,.97,1.02,.11,fire);
  for(const s of both){
    for(const b of both){
      const x=s*(1.32+b*.44),z=b*.74-.25,h=3.44-b*.9+s*.3;
      courses(a,x,z,[[0,.59],[.6,.56,basalt],[1.24,.48,0x875345],[1.36,.49,copper],[h-.75,.32,basalt],
        [h-.63,.46,copper],[h-.34,.46,basalt],[h-.28,.4,0xff9124],[h,.42,dark]]);
      a.prim(UNIT.ico,x,h+.12,z,.63,.77,.63,fire);
      a.prim(UNIT.ico,x+.09,h+.42,z,.27,.52,.27,glass);
      for(const side of both)a.box(x+side*.13,h-.92,z+.35,.12,.44,.104,glass,-.06);
    }
    for(let i=0;i<3;i++)a.box(s*.8,.74+i*.24,1.19,.28,.11,.09,glass);
    const x=s*1.8;
    a.prim(UNIT.cyl,x,.87,.94,.23,1.32,.23,copper,Math.PI/2);
    for(const z of [.76,1.26])a.prim(UNIT.cyl,x,.87,z,.31,.09,.31,steel,Math.PI/2);
    a.prim(UNIT.cyl,x,.48,1.5,.23,.99,.23,copper);
    a.box(x,.88,1.51,.35,.27,.28,steel);
  }
}

function marsh(a:GeoAcc) {
  const wall=0x4a505a;
  courtyard(a,wall);
  hall(a,0,-.32,1.99,1.79,1.74,wall,0x194a54);
  arch(a,0,.87,.23,.9,.63,.16,.32,steel);
  for(const s of both){
    const x=s*1.53,h=s>0?3.17:2.42;
    a.box(x,(h-.82)/2,0,.97,h-.82,1.03,wall);
    a.box(x,h-.82,0,1.15,.1,1.14,steel);
    for(const i of both) {
      a.box(x+i*.22,(h-.73)/2,.527,.13,.74,.04,glass);
      for(const j of both)a.box(x+i*.45,h-.3,j*.43,.118,1.13,.11,dark);
    }
    courses(a,x,0,[[h-.68,.35],[h-.59,.34,gold],[h-.55,.27,0xc88831],
      [h-.22,.21,gold],[h-.1,.072,0xc88831]]);
    a.prim(UNIT.ico,x,h-.72,0,.17,.27,.17,gold);
    a.box(x,h+.16,0,1.24,.26,1.21,wall);
    a.prim(UNIT.cone4,x,h+1.08,0,1.88,1.99,1.88,0x204455,0,quarter);
    flag(a,x,h+1.96,0,0x6b436a,.81);
  }
  for(let i=-1;i<=1;i++)a.box(i*.28,.97,.599,.124,i===0?1.14:.71,.079,glass);
  for(const s of both) {
    lamp(a,s*1.38,1.04,1.02,steel);
    a.box(s*1.5,.48,-.94,1.23,.11,.07,oak);
    for(let j=0;j<3;j++)a.box(s*(1.05+.47*j),.5,-.94,.16,.6+.11*j,.14,oak);
  }
}

function skyGate(a:GeoAcc) {
  const stone=0xe8dcc3;
  courtyard(a,stone);
  arch(a,0,-.46,.24,2.39,1.22,.46,.82,stone,15);
  arch(a,0,-.46,.24,2.39,1.11,.12,.9,gold,15);
  for(const s of both){
    for(const i of both) {
      const x=s*(1.93+i*.18),z=i*.96+.12,h=1.37+s*.52-i*.72;
      a.prim(UNIT.cyl,x,h/2,z,.48,h,.48,stone,0,.4);
      a.box(x,h,z,.53,.16,.59,cream,.04,.15,s*.11);
      a.box(x,h-.21,z,.49,.13,.46,gold,0,.15);
      a.box(x,.39,z,.67,.36,.68,steel);
    }
    a.box(s*1.43,1.8,.004,.25,.85,.1,jade);
    a.box(s*1.43,1.91,.058,.151,.151,.071,gold,0,0,quarter);
    for(let i=0;i<3;i++)a.box(s*(.82+.27*i),.44,1.07,.38,.33,.52,stone,.12,-.57*i,.15*i);
  }
  a.box(0,4.29,-.46,.63,.63,.92,gold,0,0,quarter);
  a.box(0,4.29,-.46,.39,.39,1,ice,0,0,quarter);
  for(let i=-1;i<=1;i++){
    a.box(0,.303,.37+i*.64,.39,.041,.39,gold,0,quarter);
    a.box(0,.329,.37+i*.64,.24,.025,.24,jade,0,quarter);
  }
}

function pagoda(a:GeoAcc) {
  const lacquer=0xbf3527;
  courtyard(a,0xb9a399);
  for(let i=0;i<4;i++) {
    const h=1.16+i*.94,r=1.62-i*.218;
    a.box(0,h-.44,0,r*1.21,.89,r*1.04,cream);
    for(const x of both)for(const z of both){
      a.box(x*r*.66,h-.42,z*r*.57,.145,.93,.145,lacquer);
      a.box(x*r*.3,h-.39,z*r*.52,.31,.45,.084,dark);
      a.box(x*r*.3,h-.39,z*(r*.52+.04),.21,.34,.068,glass);
    }
    a.box(0,h-.08,0,r*1.65,.15,r*1.51,lacquer);
    // Four upswept corners alternate with the low centre of each roof edge.
    const tier=(width:number,y:number,lift:number):V3[]=>Array.from({length:8},(_,j)=>{
      const x=Math.round(Math.sin(quarter*j)),z=Math.round(Math.cos(quarter*j));
      return [x*width,y+(j%2?lift:0),z*width*.92];
    });
    const edge=tier(r,h+.04,.27),lip=tier(r,h+.12,.27);
    loft(a,[edge,lip],gold,{capStart:true});
    loft(a,[lip,tier(r*.69,h+.24,.18),tier(r*.29,h+.53,.04)],i%2?0x195266:jade,{capEnd:true});
    for(let j=1;j<8;j+=2)a.prim(UNIT.ico,...lip[j],.16,.36,.16,gold);
  }
  a.prim(UNIT.cone,0,4.96,0,.39,1.27,.39,gold);
  a.prim(UNIT.ico,0,5.35,0,.25,.25,.25,gold);
  for(const x of both){
    a.box(x*1.96,.87,.73,.2,1.34,.2,lacquer);
    a.box(x*1.96,1.59,.73,.41,.4,.41,glass);
    a.prim(UNIT.cone4,x*1.96,1.98,.73,.89,.53,.89,jade,0,quarter);
    a.box(x*1.22,.63,1.31,1.19,.073,.088,lacquer);
    for(let i=0;i<5;i++)a.box(x*(.72+i*.24),.45,1.31,.071,.46,.07,lacquer);
  }
}

const sites:Record<string,(a:GeoAcc)=>void>={
  valen, northborn, frostreach:frostfall, 'great-tundra':tundra, heartlands, durn,
  'southern-expanse':sunDial, 'wreckers-coast':lightHouse, 'sunken-vale':sunken,
  eldren:forestTemple, 'forbidden-peaks':sanctuary, ashkin:forge, 'black-marsh':marsh,
  'shattered-isles':skyGate, jadewind:pagoda,
};

export function landmark(a:GeoAcc,id:string,x:number,y:number,z:number,scale=1):void {
  const model=sites[id];
  if(!model)return;
  const start=a.vertexCount;
  model(a);
  place(a,start,x,y,z,scale,Math.sin(x*.51+z*.11)*.23);
}

export function village(a:GeoAcc,x:number,y:number,z:number,scale=1):void {
  const start=a.vertexCount;
  const brick=Math.sin(x*19+z*13)>0;
  for(const [u,v,w,h,c] of [[-.52,.32,.76,.65,brick?0xba4429:blue],[.49,.08,.72,.54,0xc27132],
    [-.12,-.45,.64,1.04,brick?0x395682:0xb13227]]){
    a.box(u,h*.5-.07,v,w,h+.14,w*.96,cream);
    a.prim(UNIT.prism,u,h+.21,v,w+.18,.48,w+.2,c);
    a.box(u,h*.41,v+w*.49,.18,.37,.067,oak);
    a.box(u+w*.3,h*.63,v+w*.49,.14,.18,.056,glass);
    a.box(u-w*.26,h+.32,v-.12,.13,.49,.14,steel);
  }
  place(a,start,x,y,z,scale,Math.sin(x-z)*.55);
}
