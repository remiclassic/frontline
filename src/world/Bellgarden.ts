import { Color } from 'three/webgpu';
import { hash2, TAU } from '../core/math';
import { loft, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { limb } from './Botany';
import { MAT_METAL, MAT_STONE, MAT_WOOD, type ColliderWorld } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import type { NavGrid } from './NavGrid';
import type { WonderSite } from './Wonders';

const sides = [-1, 1], quarter = Math.PI/2;
const cream = 0xf3d8ad, sandstone = 0xc8a783, shale = 0x665c5b, cedar = 0x502831;
const red = 0xc44630, dark = 0x193e43, jade = 0x247975, mint = 0x5da797;
const gold = 0xffc85c, bronze = 0xc27b37, lamp = new Color(2.8,1.4,.31);

function lantern(a:GeoAcc, x:number, y:number, z:number) {
  a.prim(UNIT.cyl,x,y-.55,z,.09,1.1,.09,cedar)
    .prim(UNIT.cyl,x,y-1.5,z,.79,1.1,.79,red)
    .prim(UNIT.cyl,x,y-1.5,z,.82,.66,.82,lamp)
    .prim(UNIT.cyl,x,y-2.34,z,.12,.72,.12,red);
  for (const s of sides) a.box(x,y-1.5+s*.54,z,.78,.14,.78,bronze);
}

/** Courses of glazed tiles run up from a swept eave to a short ridge.
 * Each edge shares its corners with the next, even on long cloister roofs. */
function roof(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,h:number,distant=false) {
  const rise = Math.min(w,d)*.065;
  const end = Math.min(w,d)*.44;
  for (let face=0;face<4;face++) {
    const t=quarter*face, c=Math.cos(t), s=Math.sin(t);
    const width=face%2?d:w, depth=face%2?w:d;
    const point=(u:number,v:number,drop=0):V3=>{
      const lx=(width/2-end*v)*u, lz=depth/2-end*v;
      return [x+lx*c+lz*s,y+h*v*(.35+.65*v)+rise*u**4*(1-v)-drop,z+lz*c-lx*s];
    };
    const count=distant?6:Math.max(8,Math.ceil(width/.82));
    for (let i=0;i<count;i++) {
      const u=2*i/count-1, v=2*(i+1)/count-1;
      quad(a,point(u,0,.44),point(v,0,.44),point(v,0,.11),point(u,0,.11),cedar);
      quad(a,point(u,0,.11),point(v,0,.11),point(v,0),point(u,0),gold);
      tri(a,point(v,0,.44),point(u,0,.44),[x,y-.44,z],cedar);
      for (const p of [0,.5]) {
        quad(a,point(u,p),point(v,p),point(v,p+.5),point(u,p+.5),i%3===0?0x286763:jade);
        if(!distant||i===0)limb(a,point(u,p),point(u,p+.5),i===0?.16:.09,i===0?.14:.075,i===0?bronze:mint);
      }
    }
    a.prim(UNIT.ico,...point(-1,0),.48,.94,.48,gold);
  }
  a.box(x,y+h,z,w-2*end+.15,.32,d-2*end+.15,dark);
}

/** The other monasteries climb the wooded bluffs beyond the garden wall.
 * Keep the open saddles at the ends of the valley clear for incoming ships. */
function terraces(site:Omit<WonderSite,'vista'>) {
  const greens=[0x235e53,0x468065,0x80a55b], blossom=[0xae4964,0xed7892,0xffb4ad];
  function grove(x:number,y:number,z:number,r:number,pink:boolean) {
    const a=site.acc(x,z), palette=pink?blossom:greens;
    limb(a,[x,y-.4,z],[x+.46,y+r*.92,z],r*.12,r*.046,cedar,5);
    for(let j=0;j<9;j++){
      const t=j*2.4+x, spread=(1-j/11)*r*.64;
      a.prim(UNIT.ico,x+spread*Math.cos(t),y+r*(.62+j*.078),z+spread*Math.sin(t),
        r*(1.31-j*.044),r*.78,r, palette[Math.floor(j/3)],.17,t);
    }
  }
  for(const side of sides){
    for(let i=-9;i<=9;i++){
      const x=i*11, z=side*(67+hash2(i,side,91)*14), a=site.acc(x,z);
      const h=8+hash2(i,side,92)*14+8*Math.sin(i*.82+side);
      const y=site.h(x,z);
      for(let j=0;j<4;j++){
        const px=x+j*3-4, pz=z+j*side*2.2, height=h*(.77+j*.09)+hash2(j,i,12)*5;
        a.prim(UNIT.ico,px,y+height*.17,pz,17,2*height,24,
          [0x777277,0x998989,0x887d7c,0x867979][j],0,i+j*.21,.12);
        grove(px,y+height*.82,pz,5+hash2(i,j,52)*4,(i+j)%5===0);
      }
      const px=x+3*Math.sin(i), pz=side*(49+hash2(i,side,13)*8);
      grove(px,site.h(px,pz),pz,6+hash2(i,side,16)*7,(i+side)%3!==0);
      for(let j=0;j<4;j++)a.prim(UNIT.ico,x+j*3-5,y+.61,side*(47+j),9,
        5+hash2(j,i,71)*6,9,greens[j%3],0,i);
    }
    for(const [x,z,h] of [[-62,58,12],[24,66,26],[85,55,21]]){
      const px=x*side,pz=z*side,a=site.acc(px,pz),y=site.h(px,pz);
      a.box(px,y+(h-.4)/2,pz,14,h-.4,14,shale);
      for(let j=0;j<3;j++){
        const w=14-2*j, top=y+h+5.3*j;
        a.box(px,top+2,pz,w,4.8,w,cream)
          .box(px,top+2.7,pz,w+.16,1.8,w+.16,dark)
          .box(px,top+3.84,pz,w+.74,.97,w+.74,red);
        roof(a,px,top+4.52,pz,w+5,w+5,3.71,true);
      }
      a.prim(UNIT.cone,px,y+h+21,pz,1.97,6.18,1.97,gold);
    }
    for(let j=-5;j<=5;j++){
      const x=side*(84+5*Math.sin(j)),z=8*j;
      grove(x,site.h(x,z),z,7+hash2(j,side,34)*5,j%3===0);
    }
  }
}

function bell(a:GeoAcc,y:number,z:number) {
  const ring=(h:number,r:number)=>Array.from({length:24},(_,i):V3=>
    [Math.sin(i*TAU/24)*r,y+h,z+Math.cos(i*TAU/24)*r]);
  loft(a,[[5,3.2],[5.3,3.34],[5.8,2.85],[6.6,2.49],[9.3,2.22],[9.94,1.9],[10.4,.86]]
    .map(([h,r])=>ring(h,r)),bronze,{capStart:true,capEnd:true});
  a.prim(UNIT.ico1,0,y+4.95,z,1.46,1.75,1.46,dark)
    .prim(UNIT.cyl,0,y+10.92,z,1.2,1.41,1.2,cedar);
  for (const [h,r,thick,color] of [[5.26,3.43,.19,gold],[5.85,2.96,.2,dark],[6.52,2.62,.17,gold],
    [8.99,2.34,.38,jade],[9.22,2.37,.14,gold],[10.32,1.27,.3,gold]]) {
    a.prim(UNIT.cyl16,0,y+h,z,r*2,thick,r*2,color);
  }
  for (let i=0;i<12;i++) {
    const t=i*TAU/12;
    for (const [r,w,color] of [[2.38,.93,dark],[2.52,.58,gold],[2.62,.27,red]]) {
      a.box(r*Math.sin(t),y+7.7,z+r*Math.cos(t),w,w,.21,color,0,t,quarter/2);
    }
  }
}

/** Potted trees twist up from the coping before branching above the paths. */
function tree(a:GeoAcc,x:number,y:number,z:number,bloom:boolean) {
  const leaf=bloom?[0xc05269,0xff8995,0xffbca7]:[0x206456,0x47875f,0x91b653];
  const elbow:V3=[x+.47,y+3.6,z-.58], crown:V3=[x-.36,y+6.4,z+.2];
  limb(a,[x,y,z],elbow,.93,.61,cedar,8);
  limb(a,elbow,crown,.7,.42,cedar,8);
  for (let i=0;i<9;i++) {
    const t=i*2.4+x, len=5.6-i*.46, dx=Math.cos(t)*len, dz=Math.sin(t)*len;
    const fork:V3=[x+dx*.63,y+4.6+i*.56,z+dz*.63];
    const tip:V3=[x+dx,fork[1]+1.5,z+dz];
    limb(a,i<4?elbow:crown,fork,.39,.23,cedar,6);
    limb(a,fork,tip,.26,.11,cedar,5);
    for(let j=0;j<6;j++){
      const u=2.4*j+t, r=j>0?1.82:0;
      a.prim(UNIT.ico,tip[0]+Math.sin(u)*r,tip[1]+(j%3)*.63,tip[2]+Math.cos(u)*r,
        4.85-j*.27,2.44,3.54,leaf[j%3],.14,u);
    }
  }
}

export function buildBellgarden(site:Omit<WonderSite,'vista'>, col:ColliderWorld, nav:NavGrid) {
  terraces(site);
  const y=site.h(0,0), a=site.acc(0,0);
  function solid(x:number,z:number,w:number,d:number,h:number,color:number,mat=MAT_STONE,cap=0) {
    // Keep collision at the finished height, with just the cap visible on top.
    a.box(x,y+(h-cap-.2)/2,z,w,h-cap+.2,d,color);
    col.addBox(x,z,w/2,d/2,0,y-.2,y+h,mat);
    nav.blockRect(x,z,w/2,d/2,0);
  }
  function canopy(x:number,z:number,w:number,d:number,bottom:number,h:number) {
    roof(a,x,y+bottom,z,w,d,h);
    col.addBox(x,z,w/2,d/2,0,y+bottom-.44,y+bottom+h+.16,MAT_WOOD);
  }
  function post(x:number,z:number,h:number,w:number) {
    solid(x,z,w,w,h,red,MAT_WOOD);
    a.box(x,y+.56,z,w+.24,1.12,w+.24,shale);
    for (const level of [1.1,1.36,h-.89]) a.box(x,y+level,z,w+.17,.15,w+.17,gold);
    a.box(x,y+h-.55,z,w+.73,.53,w+.73,dark);
  }
  function hall(x:number,z:number,w:number,d:number,h:number) {
    solid(x,z,w,d,h,cream);
    a.box(x,y+.58,z,w+.13,1.2,d+.13,shale)
      .box(x,y+1.25,z,w+.22,.21,d+.22,sandstone)
      .box(x,y+h-.61,z,w+.36,.83,d+.36,red);
    for(const sx of sides)for(const sz of sides) {
      a.box(x+sx*(w/2-.18),y+h/2,z+sz*(d/2-.18),.56,h,.56,cedar);
    }
    for(let i=0;i<4;i++){
      const t=i*quarter, c=Math.cos(t), s=Math.sin(t), r=(i%2?w:d)/2;
      const pane=(u:number,v:number,offset:number,width:number,height:number,color:number)=>
        a.box(x+u*c+(r+offset)*s,y+v,z-u*s+(r+offset)*c,width,height,.13,color,0,t);
      const span=(i%2?d:w)-1.72;
      pane(0,h-2.28,0,span,2.34,cedar);
      for (let j=-2;j<=2;j++) pane(j*span/5,h-2.28,.04,span*.17,1.74,dark);
      for (const side of sides) pane(0,h-2.28+side*.93,.12,span+.3,.11,bronze);
      pane(0,h-3.48,.15,span+.68,.23,red);
      // Vines spill over a different corner of each window ledge.
      const end=hash2(x,z,i)>.5?1:-1;
      for(let j=0;j<8;j++){
        const u=end*(span*.48-.43*j), length=.26+hash2(x+i,z,j)*(2.3-.25*j);
        const px=x+u*c+(r+.23)*s, pz=z-u*s+(r+.23)*c;
        a.prim(UNIT.ico,px,y+h-3.25,pz,1.23,.87,.86,j%3?0x477848:0x698f49,0,t)
          .prim(UNIT.ico,px,y+h-3.21-length*.44,pz,.53,length,.46,0x3c6949,0,t);
        if(j%2===0) a.prim(UNIT.ico,px,y+h-3.26-length*.78,pz,.31,length*.47,.33,0xd09cb9);
      }
    }
    canopy(x,z,w+2.8,d+2.8,h+.21,2.43);
  }
  function screen(x:number,z:number,w:number,d:number,h:number,paint:number) {
    solid(x,z,w,d,h,paint,MAT_STONE,.16);
    a.box(x,y+.3,z,w+.1,.64,d+.1,shale)
      .box(x,y+h-.27,z,w+.24,.34,d+.24,cedar)
      .box(x,y+h-.08,z,w+.37,.16,d+.37,bronze);
    for (const side of sides) {
      for (const [offset,size,color] of [[0,1.57,cedar],[.08,1.22,gold],[.16,.84,paint]]) {
        a.box(x+side*(w/2+offset),y+h*.54,z,.13,size,size,color,quarter/2);
      }
      for (const end of sides) a.box(x+side*w/2,y+h/2,z+end*(d/2-.21),.18,h-.42,.19,bronze);
    }
  }
  function planter(x:number,z:number,flower:boolean) {
    solid(x,z,6,6,1.17,shale);
    a.box(x,y+.95,z,6.22,.27,6.22,sandstone).box(x,y+1.16,z,5.69,.12,5.69,0x506945);
    tree(a,x,y+1,z,flower);
    col.addCyl(x,z,.94,y+1.17,y+7,MAT_WOOD);
    col.addCyl(x,z,6.5,y+6,y+15,MAT_WOOD);
    for(let i=0;i<20;i++){
      const t=i*TAU/20;
      a.prim(UNIT.ico,x+Math.cos(t)*2.54,y+1.34,z+Math.sin(t)*2.54,1.34,
        .69+hash2(i,x,4)*1.25,1.31,i%3?0x72a455:0x9cbe66,0,t);
    }
  }

  // Warm paving through mid. The inlaid ring follows the playable capture radius.
  for(let i=-18;i<18;i++)for(let j=-16;j<16;j++){
    if(Math.abs(i+.5)>5 && Math.abs(j+.5)>4)continue;
    const x=i*2+1, z=j*2+1, h=y+.019;
    quad(a,[x-.98,h,z+.98],[x+.98,h,z+.98],[x+.98,h,z-.98],[x-.98,h,z-.98],
      [0xc6ab8e,0xd2b799,0xd8be9d,0xdac1a5][Math.floor(hash2(i,j,23)*4)]);
  }
  const radius=site.map.objectives[site.map.koth].r;
  for (let i=0;i<64;i++){
    const t=i*TAU/64, s=Math.sin(t), c=Math.cos(t);
    for (const [r,w,color] of [[radius,.39,jade],[radius-.31,.14,gold],[4.21,.28,bronze]]) {
      a.box(s*r,y+.021,c*r,r*.097,.034,w,color,0,t);
    }
    if(i%4===0) a.box(11*s,y+.042,11*c,.68,.036,.68,gold,0,t+quarter/2);
  }

  // The belfry is a shortcut, open on all four sides even at the lip of the bell.
  for(const side of sides){
    for(const z of [-6,-14]){
      const x=6*side, front=z>-10?1:-1, face=z+front*1.04;
      post(x,z,12.3,1.94);
      lantern(a,side*4.7,y+11.81,z);
      a.box(x,y+6.4,face,1.53,7.68,.11,dark)
        .box(x,y+2.57,face,1.07,1.07,.11,dark,0,0,quarter/2);
      for(const edge of sides) {
        a.box(x+.69*edge,y+6.4,face+.07*front,.067,7.57,.068,gold)
          .box(x+edge*1.6,y+10.02,z,.61,3.22,.61,cedar,0,0,-edge*.74);
      }
      for(let i=0;i<6;i++) a.box(x,y+6.54,face+.086*front,.12,1.46,.08,gold,0,0,i*Math.PI/6);
      a.prim(UNIT.ico,x,y+6.54,face+.17*front,.68,.68,.26,lamp);
    }
    a.box(6*side,y+11.55,-10,1.52,1.24,11.7,cedar)
      .box(0,y+11.55,-10+side*4,15.28,1.24,1.52,red);
    // Low brass offering beds leave an open line between the gate and bell.
    const x=6*side;
    solid(x,6,3.76,2.68,1.04,shale);
    a.box(x,y+.84,6,3.89,.18,2.81,bronze).box(x,y+1.02,6,3.41,.1,2.46,0x626e46);
    for(let i=0;i<20;i++){
      const u=x+3*(hash2(i,x,14)-.5),v=6+2*(hash2(i,x,15)-.5);
      a.prim(UNIT.ico,u,y+1.14,v,.78,.48,.6,i%3?0x649653:0x89b25c,0,i);
      if(i%2) a.prim(UNIT.ico,u,y+1.36,v,.31,.29,.27,i%3?0xff908a:cream);
    }
  }
  bell(a,y,-10);
  col.addCyl(0,-10,3.38,y+4.69,y+11.6,MAT_METAL);
  col.addCyl(0,-10,.73,y+4.08,y+5,MAT_METAL);
  canopy(0,-10,18,14,12.2,2.8);
  for(let i=0;i<2;i++){
    const h=14.5+i*4.5, w=10-i*3;
    a.box(0,y+h+.81,-10,w,2.29,w-1,red).box(0,y+h+1.34,-10,w+.22,.74,w-.78,dark);
    canopy(0,-10,w+4,w+2,h+2.18,2.62);
  }
  a.prim(UNIT.cone,0,y+26,-10,1.5,4.82,1.5,gold);
  col.addBox(0,-10,5,4.5,0,y+10.91,y+23.85,MAT_WOOD);
  col.addCyl(0,-10,.74,y+23.8,y+28.41,MAT_METAL);

  for (const side of sides) {
    // Leave both shoulders of the central screens open. Stagger the inner
    // screens to break straight sightlines without funnelling the whole squad.
    for(const end of sides) hall(side*18,end*14,12,12,6.6);
    screen(22*side,0,3.6,5.6,3.48,jade);
    screen(12*side,-side*5.25,4,5.5,2.56,red);
    screen(42*side,0,3.4,4.4,3.34,red);
    screen(30*side,-18,6,3.5,2.81,jade);
    for (const end of sides) {
      planter(side*54,end*26,end>0);
      screen(34*side,end*30,4,7,2.8,end<0?red:jade);
    }
  }

  // North cloister. A continuous roof and two prayer screens shelter the crossing.
  canopy(0,-28,52,11,5.8,2.18);
  for (const side of sides) {
    for (const z of [-26,-30]) {
      for (const x of [6,14,22]) post(x*side,z,5.71,.98);
      for (let x=2;x<=22;x+=4) lantern(a,x*side,y+5.52,z+(z+28)*.82);
    }
    screen(14*side,-28,3.6,5,3.59,red);
  }

  // South moon gate. The curved opening frames the blossom court beyond.
  for (const side of sides){
    solid(side*8.35,14,7.5,2,8,jade);
    for (const face of sides) lantern(a,side*6.6,y+7.7,14+1.4*face);
  }
  const arc=(i:number,r:number,face:number):V3=>{
    const t=i*Math.PI/16;
    return [Math.cos(t)*r,y+2.25+Math.sin(t)*r,14+face*1.01];
  };
  const top=(i:number,face:number):V3=>[arc(i,4.6,face)[0],y+8,14+face*1.01];
  for(let i=0;i<16;i++){
    quad(a,arc(i,4.6,1),top(i,1),top(i+1,1),arc(i+1,4.6,1),jade);
    quad(a,arc(i+1,4.6,-1),top(i+1,-1),top(i,-1),arc(i,4.6,-1),jade);
    quad(a,arc(i,4.6,1),arc(i+1,4.6,1),arc(i+1,4.6,-1),arc(i,4.6,-1),dark);
    for(const side of sides)limb(a,arc(i,4.6,side),arc(i+1,4.6,side),.19,.19,gold,6);
    const [x1,h1]=arc(i,4.6,1), [x2,h2]=arc(i+1,4.6,1);
    col.addBox((x1+x2)/2,14,(x1-x2)/2,1,0,(h1+h2)/2,y+8);
  }
  canopy(0,14,24,4.2,8.14,1.25);
  planter(0,30,true);
  for(const side of sides){
    const x=side*16;
    solid(x,30,9,6,1.14,shale,MAT_STONE,.18);
    a.box(x,y+.92,30,9.2,.32,6.2,sandstone).box(x,y+1.13,30,8.49,.1,5.46,0x33999b);
    for(let i=0;i<18;i++){
      const u=x+7.4*(hash2(i,x,4)-.5), v=30+4.7*(hash2(i,x,5)-.5);
      a.prim(UNIT.cyl,u,y+1.18,v,.79,.048,.79,0x57864d);
      if(i%3===0)a.prim(UNIT.ico,u,y+1.32,v,.45,.36,.45,0xff9e99);
    }
  }

  // Seal the play space with tiled garden walls and corner prayer houses.
  for (const side of sides) {
    for(const end of sides) hall(66*side,36*end,12,12,end>0?10:13);
    for (const axis of [0,1]){
      const x=axis?side*72:0, z=axis?0:side*42;
      const w=axis?2:124, d=axis?64:2;
      solid(x,z,w,d,5.5,cream);
      a.box(x,y+.69,z,w+.15,1.43,d+.15,shale)
        .box(x,y+5.16,z,w+.24,.56,d+.24,red)
        .box(x,y+5.65,z,w+1.04,.48,d+1.04,dark);
      const n=axis?3:6;
      for(let i=-n;i<=n;i++) a.box(x+(axis?0:i*10),y+2.77,z+(axis?i*10:0),
        axis?2.41:.54,5.6,axis?.54:2.41,cedar);
    }
  }
}
