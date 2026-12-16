import { hash2, mulberry32, TAU } from '../core/math';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';
import { limb, polar } from './Botany';
import { lantern, type Frame } from './CampDetails';
import { MAT_STONE, MAT_WOOD, type ColliderWorld } from './Colliders';
import { UNIT, type GeoAcc } from './Geo';
import { roadDist } from './Layout';
import type { NavGrid } from './NavGrid';
import { pilgrimTree } from './PilgrimTree';
import { pilgrimWatch } from './PilgrimWatch';
import { pilgrimVerge } from './PilgrimVerge';
import { blossomTree } from './Orchard';
import { shopPoint as point } from './Shopfittings';
import { rosette, spires } from './BorderPlants';
import { FINISH } from './Finishes';

interface Approach {
  h:(x:number,z:number)=>number;
  acc:(x:number,z:number)=>GeoAcc;
  frame:(x:number,z:number,yaw:number)=>Frame;
  col:ColliderWorld;
  nav:NavGrid;
  plant:(type:string,x:number,y:number,z:number,s:number,sy:number,yaw:number,r:number,g:number,b:number)=>void;
}

const schist=[0x6a6162,0x817976,0x655e56,0x908478,0x787375,0x817067];
const moss=[0x74803c,0x5d712e,0x879141,0x596338];
const oak=0x5f3c2c;

/** Split faces, broken corners and moss hanging off the downhill lip.
 * The same cross section works for crags and dressed retaining wall blocks. */
function slab(a:GeoAcc,x:number,y:number,z:number,w:number,d:number,h:number,turn:number,
  seed:number,cut=false,green=true) {
  const rand=mulberry32(seed);
  const c=Math.cos(turn),s=Math.sin(turn), lean=(rand()-.5)*(cut?.066:.32);
  const rough=cut?.08:.35;
  const point=(u:number,v:number,t:number):V3=>[x+(u+lean*t)*w*c+v*d*s,y+t*h,z+v*d*c-(u+lean*t)*w*s];
  const outline=[[-.5,-.35],[-.46,.41],[-.3,.5],[.38,.48],[.5,.29],[.49,-.32],[.31,-.5],[-.35,-.48]];
  const foot:V3[]=[],mid:V3[]=[],rim:V3[]=[];
  for(const [u,v] of outline) {
    const r=1+rough*(rand()-.5), k=r*(.95-rand()*rough);
    foot.push(point(u*r,v*r,-.28));
    mid.push(point(u*r,v*r,.82-rough*rand()));
    rim.push(point(u*k,v*k,1-rough*rand()*.65));
  }
  const color=schist[Math.floor(rand()*schist.length)], cap=green?moss[seed%4]:color;
  const peak=point(.09,-.06,1.01);
  for(let j=0;j<8;j++){
    const i=(j+1)%8, tone=.64+.45*rand();
    tri(a,foot[j],foot[i],mid[i],color,tone*.81);
    tri(a,foot[j],mid[i],mid[j],color,tone);
    tri(a,mid[j],mid[i],rim[j],color,tone*1.17);
    tri(a,rim[j],mid[i],rim[i],green&&rand()>.56?cap:color,tone);
    tri(a,rim[j],rim[i],peak,cap,.88+.28*rand());
    if(!green || !cut && w<1.2 || j%3===seed%3)continue;
    // Small pockets of saxifrage follow the upper seam, not the ground grid.
    const p=rim[j], q=rim[i];
    for(let k=0;k<(cut?3:7);k++) {
      const t=hash2(k,j,seed), u=p[0]+(q[0]-p[0])*t, v=p[2]+(q[2]-p[2])*t;
      const y0=p[1]+(q[1]-p[1])*t;
      const dir=Math.atan2(v-z,u-x)+Math.sin(7*k)*1.27;
      const l=(cut?.09:.22)*(.68+hash2(seed,k,31));
      const root=polar(dir,-l*.24,y0+.016,u,v);
      const tip=polar(dir,l,y0+l*(k%3===0?.96:-.91),u,v);
      const color=[0x95a83a,0x576e32,0xb0a33f,0x7e932b][(seed+k)%4];
      for(const side of [-1,1]){
        const edge=polar(dir+side*.81,l*.52,y0-.18*l,u,v);
        tri(a,root,tip,edge,color,side>0?.83:1.23);
        tri(a,tip,root,edge,color,.71);
      }
    }
  }
}

/** The stone walls step down towards breaks where footpaths cross the verge.
 * A single solid per section keeps the masonry seams traversable. */
function wall(w:Approach,x:number,z:number,n:number,angle:number,seed:number) {
  const c=Math.cos(angle), s=-Math.sin(angle), length=n*.88;
  const at=(t:number)=>[x+c*t,z+s*t] as const;
  const y=w.h(x,z), a=w.acc(x,z);
  for(let k=0;k<3;k++) {
    const count=n+(k%2), spacing=length/count;
    for(let j=0;j<count;j++){
      const [u,v]=at((j-(count-1)/2)*spacing), key=seed+k*100+j;
      const cap=k===2;
      if (cap && (j===0||j===n-1)) continue;
      const bottom=w.h(u,v)-.12+k*.336;
      slab(a,u,bottom,v,spacing*.99,cap?.735:.65,cap?.26:.36,angle,key,true,cap||j%4===0);
    }
  }
  w.col.addBox(x,z,length/2,.32,angle,y-.32,y+.79,MAT_STONE);
  w.nav.blockRect(x,z,length/2,.32,angle,false);
}

function signpost(w:Approach,x:number,z:number,side:number,flag:boolean) {
  const f=w.frame(x,z,Math.PI/2), a=w.acc(x,z);
  const y=flag?4.94:3.66, end=flag?1.826:1.376;
  const [,,gold]=FINISH.brass;
  // Clad the established poles. Their physical footprints and the width of
  // the road remain the same, even where carts pass under the lanterns.
  f.box(0,-.29,0,.188,(flag?4.66:3.33)+.48,.188,oak,true,MAT_WOOD);
  f.box(0,.047,0,.305,y+.27,.292,FINISH.timber[1],false);
  f.box(0,-.124,0,.631,.669,.624,FINISH.slate[1],false);
  f.box(0,.537,0,.692,.129,.696,FINISH.limestone[1],false);
  f.box(0,.663,0,.511,.251,.512,FINISH.slate[0],false);
  for(const h of [.877,1.763,y-.507,y+.083]) {
    f.box(0,h,0,.368,.135,.364,FINISH.brass[1],false);
    for(const t of [-1,1])a.prim(UNIT.ico,...point(f,t*.101,h+.069,-.193),.053,.058,.035,FINISH.iron[0]);
  }
  f.box(side*(end-.553)*.5,y-.157,0,end+.553,.189,.199,FINISH.timber[0],false);
  f.beam(0,y-1.119,side*1.102,y-.114,0,.127,oak);
  f.box(0,y+.252,0,.462,.127,.467,gold,false);
  a.prim(UNIT.cone4,...point(f,0,y+.49,0),.736,.294,.736,FINISH.iron[0],0,Math.PI/4);
  for(const u of [-.502,.327,end-.089]){
    f.box(side*u,y-.183,0,.091,.244,.264,gold,false);
  }
  const hanger=flag?-.349:1.041;
  f.box(side*hanger,y-.631,0,.044,.513,.044,FINISH.iron[0],false);
  lantern(f,hanger*side,y-1.269,0,1.512);
  if(flag){
    f.banner(.931*side,y-.243,-.148,1.371,FINISH.lacquer[1]);
    for(const u of [.277,1.574])f.box(u*side,y-.301,-.122,.117,.323,.176,gold,false);
  }
}

function rail(w:Approach,x:number,z:number,count:number,angle:number) {
  const a=w.acc(x,z);
  let last:V3|undefined;
  for(let i=0;i<=count;i++){
    const px=x+Math.cos(angle)*i*2.34,pz=z+Math.sin(angle)*i*2.34,y=w.h(px,pz);
    const tip=y+.96+.31*hash2(i,x);
    a.box(px,(y+tip)/2-.1,pz,.168,tip-y+.28,.174,oak,0,-angle,.14*hash2(i,z));
    a.box(px,tip-.16,pz,.199,.083,.196,0x3d302c,0,-angle);
    if(last){
      const [u,v,t]=last;
      for(const drop of [.21,.66]) {
        const edge=tip-drop-(i===count&&drop<.3?.43:0);
        a.box((px+u)*.5,(v-drop+edge)*.5,(t+pz)*.5,2.52,.144,.11,drop<.3?0x815439:oak,
          0,-angle,Math.atan2(edge-(v-drop),2.34));
      }
      w.col.addBox((px+u)/2,(pz+t)/2,1.17,.086,-angle,Math.min(y,v-1.2)-.15,Math.max(tip,v)-.16,MAT_WOOD);
    }
    last=[px,tip,pz];
  }
}

/** Flowering foxgloves pick up the colour of the wisteria at foot height. */
function spire(a:GeoAcc,x:number,y:number,z:number,seed:number,scale:number) {
  const t=seed*2.4;
  const u=Math.cos(t),v=Math.sin(t);
  const tone=seed%4===0?0xf0d6ad:seed%2?0xac75d9:0x7d55c2;
  const p=(s:number):V3=>[x+u*.16*s*s,y+scale*s,z+v*.16*s*s];
  limb(a,p(-.03),p(.98),.016,.009,0x455625,3);
  for(let j=0;j<7;j++){
    const b=t+j*2.4, [px,py,pz]=p(.46+j*.09), r=(.114-j*.009)*scale;
    const edge:V3=[px+Math.cos(b)*r,py-r*.4,pz+Math.sin(b)*r];
    const l:V3=[edge[0]-Math.sin(b)*r*.5,py-r,edge[2]+Math.cos(b)*r*.5];
    const h:V3=[edge[0]+Math.sin(b)*r*.5,py-r,edge[2]-Math.cos(b)*r*.5];
    const top:V3=[px,py+r*.54,pz];
    tri(a,top,edge,l,tone,1.24); tri(a,top,h,edge,tone);
    tri(a,top,l,h,tone,.74);
  }
}

/** Tapered bluebells rise through the short grass in small groups. */
function bluebells(w:Approach) {
  const rand=mulberry32(2113);
  for(const [x,z,span] of [
    [-235,30.7,1.1],[-233,32.15,.75],[-231,29.17,1.02],[-228,31.14,.73],
    [-225,30.84,.95],[-218,30.11,.84],[-214,30.68,.61],[-204,31.39,.69],
    [-235,41,.63],[-231,41.09,.89],[-227,42.71,.82],[-224,42,1],
    [-217,41.72,.68],[-211,42.2,.97],[-203,40.61,.66],[-188,42,.74],
  ]){
    const a=w.acc(x,z);
    for(let j=0;j<7;j++){
      const u=x+rand()*1.75, v=z+rand()-.48;
      const height=(.62+rand()*.67)*span, t=j*2.4;
      if(roadDist(u,v)<3.55) continue;
      const y=w.h(u,v);
      const p=(k:number)=>polar(t,height*.129*k,y+height*k,u,v);
      limb(a,p(-.05),p(1),.013,.007,0x5e7a39,3);
      for(let n=0;n<5;n++){
        const turn=t+n*2.4, l=.25+.23*hash2(n,j,25);
        const base=p(-.03), tip=polar(turn,l*.63,y+l*.84,u,v);
        const edge=polar(turn+1.1,l*.21,y+l*.31,u,v);
        tri(a,base,edge,tip,0x58792e);
        tri(a,base,tip,edge,0x849442);
      }
      for(let k=0;k<9;k++) {
        const dir=t+k*2.4, at=.48+.062*k, l=(.092-.0052*k)*span;
        const [px,py,pz]=p(at);
        const c=k>6?0xd4b2fa:j%3===1?0x8852e0:j%3===2?0x7479d2:0xb684de;
        const toe=polar(dir,l,py-l*.52,px,pz);
        const left=polar(dir+.64,l*.85,py-l,px,pz), right=polar(dir-.64,l*.85,py-l,px,pz);
        const top=p(at+.052);
        tri(a,top,left,toe,c,1.35);
        tri(a,top,toe,right,c);
        tri(a,top,right,left,c,.76);
        tri(a,left,right,toe,0x925dad,.75);
      }
    }
  }
}

/** A cut-stone gutter traces the stalls, ending at each cart crossing.
 * Stone tops stay within a boot sole of the road. */
function gutters(w:Approach) {
  const rand=mulberry32(1332);
  for(const [x,z,ex,ez] of [
    [-191,31.43,-174,31.43],[-189,40.61,-155,40.68],[-171,31.5,-152,31.45],
    [-149,30.75,-125,18.6],[-143,37.38,-120,25.98],[-123,17.75,-111,11.94]
  ]){
    const turn=Math.atan2(z-ez,ex-x), n=Math.ceil(Math.hypot(ex-x,ez-z)/.87);
    for(let i=0;i<n;i++) {
      const t=(i+.5)/n, px=x+(ex-x)*t, pz=z+(ez-z)*t;
      if(roadDist(px,pz)<3.25 || rand()<.105)continue;
      const a=w.acc(px,pz), y=w.h(px,pz);
      a.box(px,y-.019,pz,.79+rand()*.044,.132+.051*rand(),.33+rand()*.11,schist[i%6],0,turn+(rand()-.5)*.07);
      if(rand()>.63) a.prim(UNIT.ico,px+.17,y+.028,pz+.32,.24,.13,.22,0x947f69,0,t*14);
    }
  }
}

export function pilgrimApproach(w:Approach) {
  const {acc,h,plant,col,nav}=w;
  const rng=mulberry32(3607);
  gutters(w);
  pilgrimVerge(h,plant);
  bluebells(w);
  const perch=h(-222,49);
  pilgrimTree(acc(-222,49),-222,perch,49);
  col.addCyl(-222,49,1.29,perch-.75,perch+6.2,MAT_WOOD).trunk=true;
  nav.blockRect(-222,49,1.24,1.24,0,false);
  const beacon=h(-170,-22);
  pilgrimWatch(acc(-170,-22),-170,beacon,-22,.67);
  col.addCyl(-170,-22,3.42,beacon-1.6,beacon+13,MAT_STONE);
  nav.blockRect(-170,-22,3.4,3.4,0,false);

  // Bands of exposed schist follow the steep side of the beacon hill.
  // Tuck their feet into the existing cliff and keep the path below clear.
  const hill=mulberry32(8107);
  for(let j=0;j<27;j++) {
    const x=-193+j*1.57, z=-11.57-hill()*7.48, y=h(x,z);
    if(roadDist(x,z)<5.7 || y<9.4 || Math.hypot(x+170,z+22)<4.8)continue;
    slab(acc(x,z),x,y-3.71,z,2.33+hill()*3.81,3.68,4.1+hill()*.34,hill(),330+j);
    if(j%3===0)plant('fir',x,y-.33,z,.46+.37*hill(),1,j,.85,.84,.74);
    for(let k=0;k<4;k++) {
      const u=x+hill()*3-1, v=z+hill()*2;
      plant('bush',u,h(u,v)-.36,v,.82+hill()*1.47,.8,k+j,.97,1,.78);
    }
  }

  // Keep both forks and the vehicle park open between the dry stone banks.
  wall(w,-227,29.6,6,-.09,63);
  wall(w,-223,44.45,8,-.13,96);
  wall(w,-215,28.4,5,.24,117);
  wall(w,-196,44.66,7,-.18,157);
  wall(w,-188,27,5,.52,209);
  // The old orchard frames the first two stalls. Both trunks stay inside
  // existing boulders on the far side of the retaining walls.
  blossomTree(acc(-187,17),-187,h(-187,17),17,1.17,-1.34,'apple');
  blossomTree(acc(-191,49),-191,h(-191,49),49,.94,1.74,'cherry');
  rail(w,-226,25,4,-.36);
  rail(w,-198,46.3,3,.41);
  rail(w,-198,24,3,-.29);
  rail(w,-224,28,3,-.28);
  signpost(w,-215.6,42.38,1,true);
  signpost(w,-214,42,1,false);
  signpost(w,-192,29.7,-1,false);
  signpost(w,-187,43,1,true);

  const crags = [
    [-227,45.8,2.4,1.1],[-224,45,2.9,1.23],[-219.7,45.6,3.6,1.84],[-217,46.2,2.33,1.15],
    [-214,46,2.23,.92],[-228,26.5,2.53,1.25],[-221,24.6,2.6,1.06],[-215,26,2.39,.94],
    [-195,52,3.69,1.68],[-191,49,4.87,2.01],[-190,46,2.43,.86],[-187,17,3,1.76],
    [-181,-17,7,4.92],[-173,-16,7,5.34],[-166,-17.4,5,4.4],[-181,-23,7,4.8],[-156,-23,8,3.7],
    [-180,-13.6,4,3.1],[-177,-12.5,4,2.98],[-173,-12.7,5,3.08],[-169,-13.4,4,3.3],
    [-182,81,6,3.4],[-176,80,7,3.7],[-171,82,8,4.3],
    [-188,-14,6.3,3.62],[-185,-12,5,2.6],[-187,-7.5,4,2.1],[-184,-6,3,1.93],
    [-174,-9.4,2.94,1.29],[-191,-5,2.9,1.15],[-229.5,28.7,1.5,.61],
    [-228.4,43.6,1.13,.57],[-225.7,42.8,1.4,.67],[-212,43.3,1.5,.79],
  ];
  for(const [x,z,r,high] of crags) {
    const y=h(x,z),a=acc(x,z);
    const embed=r>4?high:high*.36;
    slab(a,x,y-embed,z,r,r*.79,high*.87+embed,rng()*.7,Math.floor(rng()*10000));
    col.addCyl(x,z,r*.39,y-high*.73,y+high*.72,MAT_STONE);
    if(r>3) nav.blockRect(x,z,r*.34,r*.34,0,false);
    for(let j=0;j<5;j++){
      const t=rng()*TAU, k=r*(.125+rng()*.14), u=x+r*.48*Math.cos(t),v=z+r*.44*Math.sin(t);
      const base=r>4?k:.13;
      slab(a,u,h(u,v)-base,v,k,k*.78,base+k*.37,t,441+j,false,j%3!==0);
    }
  }
  // Fallen apple bough at the foot of the ancient tree.
  const trunk=acc(-225,45);
  const root:V3=[-223,perch+.13,46.1], fork:V3=[-226,h(-226,44.8)+.46,44.8];
  limb(trunk,root,fork,.54,.38,0x503126,9);
  limb(trunk,fork,[-229.3,h(-229.3,43.2)+.33,43.2],.385,.26,0x563727,9,0xb28150);
  limb(trunk,fork,[-226.54,fork[1]+.71,44.1],.21,.076,0x513226,7,0xcdab71);
  // Lichen and tiers of amber shelf fungus on the decaying wood.
  for(let j=0;j<17;j++){
    const t=j/17, u=fork[0]-3.3*t, v=fork[2]-1.6*t;
    const y=fork[1]*(1-t)+(h(-229.3,43.2)+.33)*t;
    const k=hash2(j,67);
    trunk.prim(UNIT.ico,u,y+.32-.12*t,v,.18+.38*k,.16,.28+.14*k,moss[j%4],0,t*5);
    if(j%3!==0)continue;
    for(let n=0;n<3;n++)trunk.prim(UNIT.ico,u-.076*n,y+.11*n,v-.31+.038*n,
      .39-.05*n,.086,.27,0xbd6630,-.15,j,-.21);
  }

  // The foreground uses persistent clumps and the existing distance-thinned
  // cover field together. Low keeps the border even with grass switched off.
  for(const side of [-1,1]) for(let i=0;i<108;i++){
    const x=-232+48*rng(), z=36+side*(4.35+rng()*4.51), y=h(x,z);
    if(roadDist(x,z)<4.1 || x < -230 && side===1)continue;
    const a=acc(x,z);
    if(i%3===0)plant('fern',x,y-.03,z,.95+.83*rng(),.95,rng()*TAU,.83,.88,.63);
    if(i%6===0)plant('hartfern',x,y-.08,z,.69+rng()*.65,.85,i,.98,1,.74);
    if(i%5===0) for(let j=0;j<4;j++){
      const u=x+rng()*.85,v=z+rng()*.61;
      spire(a,u,h(u,v),v,i+j,.48+rng()*.55);
    }
    for(let j=0;j<4;j++){
      const u=x+rng()*.95,v=z+side*rng();
      const kind=j%2?'grass':'flower', b=rng();
      plant(kind,u,h(u,v)-.02,v,.58+.59*b,1.08,TAU*rng(),1,.91+b*.22,kind==='flower'?1.12:.61);
    }
  }
  // Compact banks of colour at the orchard's edge survive Low's grass cut.
  for(const side of [-1,1])for(const centre of [-232,-223,-211,-201,-194,-186]){
    for(let j=0;j<4;j++) {
      const x=centre+j*.66, z=36+side*(3.62+.64*Math.sin(x*1.31));
      if(roadDist(x,z)<3.17)continue;
      const a=acc(x,z),y=h(x,z),s=.51+.33*hash2(j,centre);
      rosette(a,x,y-.04,z,s,x,j===1?FINISH.maple:FINISH.fern,j===1);
      if(j%2===0)spires(a,x,y,z,s+.06,j===0?0xb279e0:0xed90bf);
    }
  }
  // Broken setts collect along the shoulder outside the laid courses.
  for(let j=0;j<52;j++){
    const x=-242+rng()*61, side=j%2?1:-1, z=36+side*(2.91+.78*rng());
    const a=acc(x,z);
    if(roadDist(x,z)<1.97)continue;
    const size=.12+.44*rng();
    for(let k=0;k<3;k++){
      const u=x+rng()*.52,v=z+rng()*.52*side,s=size*(1-k*.24);
      a.prim(UNIT.ico,u,h(u,v)+.005,v,s,.03+s*.14,s*.82,schist[(j+k)%6],.03,k+j,.02);
    }
  }
  for(let j=0;j<320;j++){
    const x=-242+rng()*63, sign=j%2?1:-1, z=36+sign*(2.41+rng()*2.23);
    if(roadDist(x,z)<2.06)continue;
    const s=.055+Math.pow(rng(),2)*.33;
    acc(x,z).prim(UNIT.ico,x,h(x,z)+.021,z,s,s*.38,s*.69,shade(schist[j%6],.86+.27*rng()),0,j*2.4);
  }
  // A few clusters of conifers mark the shoulder of the ridge.
  for(const [x,z,scale] of [
    [-223,9,1.4],[-218,4,1.24],[-218,-4,1.32],[-211,-3,.9],
    [-224,-13,1.48],[-210,-12,1.56],[-213,-19,1.81],[-206,-21,1.34],[-204,-9,1.18],
    [-199,-23,1.61],[-198,-15,1.21],[-187,-19,.91],[-179,-11,.69],[-184,-9,.81],
    [-176,-30,1.48],[-182,-25,1.15],[-161,-27,1.4],[-159,-19,1.05],[-148,-26,1.31],
    [-193,58,1.13],[-196,54,.79],[-188,66,1.39],[-182,83,1.53],[-174,84,1.62]
  ]){
    if(roadDist(x,z)<5.55) continue;
    const y=h(x,z);
    plant('fir',x,y-.14,z,scale,1.11,rng()*TAU,.85,.85,.77);
    col.addCyl(x,z,.29*scale,y-.38,y+6*scale,MAT_WOOD).trunk=true;
  }
}
