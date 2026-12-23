import {timberGate} from './Fortifications';
import {academy,academyPreview} from './Academy';
import { installMill, millFooting } from './Windmill';
import { motorGarage } from './MotorGarage';
import {engineersYard} from './EngineersYard';
import {buildAcorn} from './Acorn';
import { buildBarracks } from './Barracks';
import { infirmary } from './Infirmary';
import { ironwild } from './Ironwild';
import { worldWind } from '../render/LivingWorld';
import { markStreet } from '../render/StreetDetail';
import * as THREE from 'three/webgpu';
import { GREEN_VALLEY } from '../world/maps';
import type { MapDef } from '../world/MapDef';
import type { WorldBuilder } from '../world/WorldBuilder';
import { type Frame, hearth, lantern, lookout, aidSign } from '../world/CampDetails';
import { windmill, millWheel } from '../world/Settlement';
import { tileRoof } from '../world/BuildingFinish';
import { buildHall } from './Hall';
import { flowingFlag } from '../world/Standards';
import { blossomTree } from '../world/Orchard';
import { GeoAcc, UNIT } from '../world/Geo';
import { type PathBed } from '../world/ForestFloor';
import { type ColliderWorld, MAT_METAL, MAT_WOOD } from '../world/Colliders';
import { CULTURE } from '../render/creatures/Culture';
import { shade, quad, tri, type V3 } from '../render/creatures/Sculpt';
import { lands,skerries } from '../render/ascendant/Coasts';
import { hash2 } from '../core/math';
import { BUILDING_OFFSET, CROWN_GATE, site, type Place } from './Places';
import { avenue } from './Avenue';
import { citadel } from './Citadel';
import { huntingLodge } from './HuntingLodge';
import { foundry } from './Foundry';
import { GATHER_SITES } from './GatherSites';

// Dirt tracks and the survey map terminate at the same walk-up points.
function approach(id:string) {
  const {x,z}=site(id);
  return [x,z];
}

/** Deliberately outside the playable map registry. Battle HQ anchors are off
 * stage so the battlefield's attendant crews don't occupy the social plaza. */
export const CAMP_MAP: MapDef = {
  ...GREEN_VALLEY, id: 'warcamp', name: 'The Warcamp', size: 400,
  description: 'Golden Crown headquarters in the high valley.',
  biome: 'Woodland settlement',
  terrain: {
    ...GREEN_VALLEY.terrain, base: 1.8, amp: 12, border: 96, peakLine: 41,
    river: { x: 116, a1: 6, f1: Math.PI/40, a2: 3, f2: Math.PI/80, p2: Math.PI/2, ford: 65 },
    hills: [
      { x: -74, z: -112, h: 31, r: 39 }, { x: 74, z: -148, h: 52, r: 43 },
      { x: -132, z: 91, h: 25, r: 39 }, { x: 5, z: 89, h: 9, r: 26 },
    ],
  },
  hq: [{x:-248,z:0},{x:248,z:0}], koth: 0,
  objectives: [{ id:'A', name:'Footbridge', x:116, z:-40, r:7, site:'bridge' }],
  modes: [], fields: [], props: [], trenches: [], vehicles: [],
  roads: [
    [[-45,137],[-12,97],[5,64],[0,43],[0,23],[0,0],approach('command')],
    // Keep the side gates straight through the shop rows. Skirt the hearth
    // on its southern rim, clear of the four benches.
    [[-72,10],[-51,5],[-34,1],[-14,1],[-12.4,4.4],[-8,5.3],[-3.6,4.4],[0,1],[31,1],approach('motor')],
    [approach('barracks'),[-12,7.6],[0,7.4],[12,7.6],approach('tavern')],
    [approach('armory'),[-15,-8],[0,-7],[15,-8],approach('hall')],
    [approach('tailor'),[0,18],approach('market')],
    // Side lanes stay outside the stone foundations of the royal stair.
    [[-15,-8],[-15,-14],approach('infirmary')],
    [[15,-8],[15,-14],[15,-18],approach('workshop')],
    [[15,-18],approach('lodge')],
    [approach('training'),[-42,3],[-41,14],[-34,22],[-34,41],[-49,67],[-95,83],[-131,72]],
    [[-41.3,11],approach('gym')],
    // Foxglove Walk branches off the west lane beyond the gym.
    [[-34,22],[-39,26],[-47,33],[-61,33],[-61,28]],
    // Stay east of the Academy stall until the path clears its front corner.
    [[-111,-107],[-85,-78],[-36,-58],[-31.5,-39],[-32,-32],[-32,-10],[-32,-4],[-34,1]],
    [[-28,1],[-28,-13.5],[-25,-15],[-25,-24]],
    [[31,1],[32,-13],[31.3,-19],[31.3,-31],[32,-37.4],[49,-37.4],[52,-41],[87,-40],[109,-40],[135,-40],[147,-69]],
    [[32,-13],approach('mechs'),approach('motor')],
    [[87,-40],[95,-5],[93,29],[86,38],[78,38.6],[65,45],[26,43],[0,43]],
  ],
  palette: { grassA:0x798a48, grassB:0xaabd62, dirt:0xc59b6d, dirtDark:0x947052, rockHi:0xcab598 },
  paint: [
    {x:0,z:0,r:16,key:'village'}, {x:0,z:-20,r:11,key:'hq'},
    {x:-42,z:-20,r:16,key:'farm'}, {x:63,z:0,r:34,key:'hq'},
  ],
  vegetation: {...GREEN_VALLEY.vegetation, forest:.449, hay:false, lone:.042},
  lighting: {sun:0xfff5e7,sky:0xfffbef,fog:.9,exposure:1.045},
};

export interface Workshop {
  /** Atlas scenery never updates the playable avenue's contact surfaces. */
  miniature?:boolean;
  nav?:import('../world/NavGrid').NavGrid;
  world: Pick<WorldBuilder,'scenery'|'pendants'|'smokers'|'grass'|'box'|'tent'> & {veg?:WorldBuilder['veg']};
  col: { [K in 'addBox'|'addCyl']:(...args:Parameters<ColliderWorld[K]>)=>void };
  frame(x:number,z:number,yaw:number):Frame;
  acc(x:number,z:number):GeoAcc;
  plant(type:string,x:number,y:number,z:number,s:number,sy:number,ry:number,r:number,g:number,b:number):void;
  paths: PathBed[];
}

const {primary: crimson, primaryD: wine} = CULTURE.nwc;
const timber=0x844932, oak=0xab693d, dark=0x4a2c26, gold=0xf2b044, plaster=0xffdc9f;
const slate=0x335865, iron=0x3a4242, stone=0x9d8971;
const glass = new THREE.Color(2.8,1.52,.39);
const sides = [-1,1];

export type Inscribe = (f:Frame, text:string, x:number, y:number, z:number, width:number, mount?:'foundry'|'crown') => void;

/** Cedar signboards share one canvas atlas and a single draw. The wooden
 * frames are part of the district mesh, so their shadows are cheap. */
function signboards(world:Workshop['world']) {
  const lettering:{ text:string; corners:V3[]; mount?:'foundry'|'crown' }[]=[];
  const inscribe:Inscribe=(f,text,x,y,z,width,mount)=>{
    const h=width*.19;
    // The Lodge has a carved structural lintel of its own.
    if(!mount&&text!==site('lodge').name){
      f.box(x,y-h/2,z,width+.14,h+.14,.16,dark,false);
      for (const t of sides) {
        f.box(x,y+t*(h*.5+.015)-.023,z+.08,width+.18,.046,.07,gold,false);
        f.box(x+t*width*.39,y,z,.051,h*.91,.046,iron,false);
      }
    }
    const corner=(u:number,v:number):V3=>{
      const [a,b]=f.w(x+u*width,z+.089);
      return [a,f.y0+y+v*h,b];
    };
    lettering.push({text,mount,corners:[corner(-.5,-.5),corner(.5,-.5),corner(.5,.5),corner(-.5,.5)]});
  };
  const finish=()=>{
    if(typeof document==='undefined')return;
    const sheet=document.createElement('canvas');
    sheet.width=1024; sheet.height=Math.pow(2,Math.ceil(Math.log2(Math.ceil(lettering.length/2)*128)));
    const ctx=sheet.getContext('2d');
    if(!ctx)return;
    ctx.fillStyle='#291f1c';ctx.fillRect(0,0,sheet.width,sheet.height);
    ctx.textAlign='center';ctx.textBaseline='middle';
    const positions:number[]=[],uv:number[]=[];
    lettering.forEach(({text,corners,mount},index)=>{
      const x=index%2*512,y=Math.floor(index/2)*128;
      const legend=text.toUpperCase();
      ctx.font='bold '+Math.min(65,Math.floor(785/legend.length))+'px Georgia, serif';
      const lodge=legend===site('lodge').name.toUpperCase();
      if(academyPreview&&legend==='TRAINING GROUNDS'&&mount==='foundry'){
        const face=ctx.createLinearGradient(0,y,0,y+128);
        face.addColorStop(0,'#27181d');face.addColorStop(.4,'#653b29');face.addColorStop(1,'#2a1c23');
        ctx.fillStyle=face;ctx.fillRect(x,y,512,128);
        for(let j=0;j<49;j++){
          const u=x+((j*107)%427),v=y+16+(j*19)%96;
          ctx.fillStyle=j%2?'#d19a563b':'#1b0c1580';
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+39,v+2);ctx.lineTo(u+78,v-1);
          ctx.lineTo(u+48,v+5);ctx.fill();
        }
        ctx.font='bold 57px Georgia, serif';
        ctx.fillStyle='#1a0e18';ctx.fillText(legend,x+258,y+71,477);
        ctx.strokeStyle='#28191a';ctx.lineWidth=4;ctx.strokeText(legend,x+256,y+66,477);
      }else if(import.meta.env.DEV && mount==='crown'){
        const wood=ctx.createLinearGradient(0,y+15,0,y+113);
        for(const [t,color] of [[0,'#28151a'],[.12,'#865232'],[.2,'#42201c'],[.78,'#5a3023'],[.9,'#28181c'],[1,'#b17b43']] as const)wood.addColorStop(t,color);
        ctx.fillStyle=wood;ctx.fillRect(x,y,512,128);
        for(let i=0;i<17;i++){
          const u=x+6+i*113%367,v=y+24+i*29%77;
          ctx.fillStyle=i%3?'#2411168c':'#d38a4e70';
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+47,v-3);
          ctx.lineTo(u+128,v+1);ctx.lineTo(u+42,v+2);ctx.fill();
        }
        ctx.font='bold 64px Georgia, serif';
        ctx.fillStyle='#1f1013';ctx.fillText(legend,x+259,y+71,462);
        ctx.strokeStyle='#261116';ctx.lineWidth=5;ctx.strokeText(legend,x+256,y+66,462);
        ctx.fillStyle='#ffd688';ctx.fillText(legend,x+256,y+66,462);
        ctx.fillStyle='#ffefc9';ctx.fillText(legend,x+256,y+64,462);
      }else if(mount==='foundry'){
        const face=ctx.createLinearGradient(0,y,0,y+128);
        face.addColorStop(0,'#231a20');face.addColorStop(.46,'#482620');face.addColorStop(1,'#2b191a');
        ctx.fillStyle=face;ctx.fillRect(x,y,512,128);
        ctx.fillStyle='#19121b';ctx.fillText(legend,x+258,y+70,477);
        ctx.strokeStyle='#201319';ctx.lineWidth=3;ctx.strokeText(legend,x+256,y+66,477);
      }else if(lodge){
        const wood=ctx.createLinearGradient(0,y,0,y+128);
        wood.addColorStop(0,'#41251a');wood.addColorStop(.34,'#754424');
        wood.addColorStop(.71,'#63371f');wood.addColorStop(1,'#402117');
        ctx.fillStyle=wood;ctx.fillRect(x,y,512,128);
        for(let i=0;i<9;i++){
          const u=x+12+(i*151)%393,v=y+22+10*i;
          ctx.fillStyle=i%2?'#351d1655':'#df9f543f';
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+53,v-2);
          ctx.lineTo(u+104,v+1);ctx.lineTo(u+47,v+.6);ctx.fill();
        }
        ctx.fillStyle='#31160e';ctx.fillText(legend,x+258,y+70,477);
        ctx.strokeStyle='#442115';ctx.lineWidth=3;ctx.strokeText(legend,x+256,y+66,477);
      }else if(legend==='THE COPPER ACORN'){
        ctx.fillStyle='#23141c';ctx.fillRect(x,y,512,128);
        ctx.fillStyle='#92532b';ctx.fillText(legend,x+257,y+70,477);
        ctx.strokeStyle='#603025';ctx.lineWidth=2;ctx.strokeText(legend,x+256,y+67,477);
        ctx.fillStyle='#fff2cc';ctx.fillText(legend,x+256,y+65,477);
        ctx.lineWidth=1;
      }
      if(mount!=='crown'){ctx.fillStyle='#ffebba';ctx.fillText(legend,x+256,y+66,477);}
      ctx.strokeStyle='#bf8944';ctx.lineWidth=3;if(!lodge&&!mount)ctx.strokeRect(x+8,y+21,496,86);
      for(const i of [0,1,2,0,2,3]){
        positions.push(...corners[i]);
        uv.push((x+(i===1||i===2?510:2))/sheet.width,1-(y+(i<2?113:15))/sheet.height);
      }
    });
    const tex=new THREE.CanvasTexture(sheet);
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const material=new THREE.MeshBasicMaterial({map:tex});
    material.addEventListener('dispose',()=>tex.dispose());
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const signs=new THREE.Mesh(geo,material);
    signs.name='Warcamp • cedar shop signs';
    world.scenery.add(signs);
  };
  return {inscribe,finish};
}

function pennant(w: Workshop, x:number, y:number, z:number, size:number) {
  const cloth=flowingFlag(crimson,x+z,true);
  cloth.position.set(x,y,z);cloth.scale.setScalar(size);
  w.world.scenery.add(cloth);
}

function command(w:Workshop, sign:Inscribe) {
  const p=site('command'), x=p.x, z=p.z-3.35, a=w.acc(x,z);
  const f=w.frame(x,z,0);
  // The same chart as the full atlas, inlaid into the table.
  f.box(0,.063,0,3.76,.87,2.17,timber,true,MAT_WOOD);
  f.box(0,.872,0,3.91,.17,2.29,dark,false);
  f.box(0,1.042,0,3.73,.015,2.13,0x094967,false);
  for (const t of sides) {
    for (let i=-4;i<=4;i++) {
      f.box(i*.391,.144,t*1.084,.365,.69,.038,shade(timber,.927+hash2(i,t,32)*.132),false);
    }
    f.box(0,.183,t*1.11,3.612,.084,.061,dark,false);
    f.box(0,.773,t*1.11,3.612,.084,.061,gold,false);
  }
  for (const t of sides){
    f.box(t*1.877,1.025,0,.079,.081,2.3,gold,false);
    f.box(0,1.025,t*1.099,3.759,.081,.08,gold,false);
    for (const s of sides) {
      f.box(t*1.765,.066,s*1.008,.21,.901,.24,dark,false);
      lantern(f,t*1.758,1.086,s*.98,.68);
    }
  }
  const east=(u:number)=>(u-83.6)*.021, south=(v:number)=>(v-58.81)*.017;
  const sea=f.y0+1.058;
  for(const land of lands){
    const coast=land.shore.map(([u,v])=>new THREE.Vector2(east(u),south(v)));
    const h=sea+.022+land.height*.009;
    const top:V3[]=coast.map(p=>[x+p.x,h,z+p.y]);
    for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(coast,[])){
      tri(a,top[i],top[k],top[j],land.tone[i%land.tone.length]);
    }
    for(let i=0;i<top.length;i++){
      const b=top[i],d=top[(i+1)%top.length];
      const low:V3=[b[0],sea-.007,b[2]],end:V3=[d[0],sea-.007,d[2]];
      if(THREE.ShapeUtils.isClockWise(coast))quad(a,b,d,end,low,land.rock);
      else quad(a,d,b,low,end,land.rock);
    }
    const u=east(land.site[0]),v=south(land.site[1]);
    a.prim(UNIT.cyl6,x+u,h+.026,z+v,.066,.055,.066,gold);
    a.prim(UNIT.cone4,x+u,h+.08,z+v,.09,.06,.09,crimson);
    if(land.id==='valen'){
      f.cyl(u,1.09,v,.016,.31,dark,false);
      f.box(u+.067,1.34,v,.14,.084,.014,crimson,false);
      f.cyl(u,1.395,v,.028,.035,gold,false);
    }
  }
  for(const [u,v,r] of skerries)a.prim(UNIT.ico,x+east(u),sea,z+south(v),r*.033,.037,r*.026,0x89ad65);
  for(const [u,v] of [[51,23],[57,21],[62,18],[67,20],[87,62],[92,61],[98,64],[103,66],[132,18],[136,21],[131,47],[137,51]]){
    const px=x+east(u),pz=z+south(v);
    a.prim(UNIT.cone4,px,sea+.098,pz,.158,.185,.137,slate,0,.41);
    a.prim(UNIT.cone4,px,sea+.163,pz,.054,.063,.048,v>40?gold:0xfff5dd,0,.41);
  }
}

function lampPost(f:Frame, x:number,z:number, side:number) {
  f.box(x,0,z,.234,3.38,.227,timber,true,MAT_WOOD);
  f.box(x,-.11,z,.39,.65,.39,stone,false);
  f.box(x+side*.32,3.146,z,1.24,.148,.19,dark,false);
  f.beam(x,2.62,x+side*.52,3.14,z,.109,oak);
  f.hang?.(x+side*.735,3.146,z,.61);
  for (const h of [.54,2.58,3.31]) f.box(x,h,z,.28,.107,.28,gold,false);
}

function plaza(w:Workshop,sign:Inscribe) {
  const {world,frame,acc}=w;
  const x0=site('fire').x;
  const f=frame(x0,0,0), a=acc(x0,0);
  hearth(a,x0,f.y0+.08,0);
  f.cyl(0,0,0,.89,.217,0x4d2e22,true);
  f.cyl(0,0,0,.43,.53,0x702b13,true);
  world.pendants.push({x:x0,y:f.y0+.72,z:0,fire:true});
  // Wedge-shaped flagstones meet the old circular curb. Stagger the
  // joints between courses, opening a little more of the joint at the toe.
  for(let course=0;course<8;course++) {
    const r=1.565+course*.402, n=16+4*course, delta=Math.PI*2/n;
    const point=(angle:number,radius:number):V3=>[x0+radius*Math.sin(angle),f.y0+.024,radius*Math.cos(angle)];
    for(let i=0;i<n;i++){
      const theta=(i+course*.5)*delta, hi=theta+delta-.023/r;
      const tint=shade(course===6?0x846350:0xb8a791,.881+.217*hash2(i,course,11));
      quad(a,point(theta,r),point(theta,r+.379),point(hi,r+.379),point(hi,r),tint);
    }
  }
  for (let i=0;i<52;i++) {
    const angle=i*Math.PI/26, c=Math.cos(angle),s=Math.sin(angle);
    for(const r of [1.36,5,5.44]) {
      a.box(x0+r*s,f.y0+.013,r*c,r*.116,.058,.393,i%13===0?gold:shade(stone,.869+hash2(i,2,3)*.345),0,angle);
    }
    if (i%13===0) a.box(x0+5.21*s,f.y0+.038,5.21*c,.46,.059,.46,0xffcb63,0,angle+.785);
  }
  for (const t of sides) {
    for (const s of sides) {
      const seat=frame(x0+t*2.69,s*2.69,t*s*.785);
      seat.box(0,.398,0,2.26,.112,.51,oak,true,MAT_WOOD);
      for(const v of sides) seat.box(.842*v,0,0,.212,.42,.372,dark,false);
    }
    for(const z of [-9.5,9.5]) lampPost(frame(0,0,0),t*10.22,z,-t);
  }
  const p=site('board'), b=frame(p.x,p.z-BUILDING_OFFSET.board,p.yaw);
  for (const t of sides) b.box(t*1.48,0,0,.216,2.837,.213,timber,true,MAT_WOOD);
  b.box(0,.627,0,3.05,1.817,.149,dark,true,MAT_WOOD);
  b.prism(0,2.81,0,1.15,.45,3.947,crimson,Math.PI/2);
  sign(b,p.name,0,2.566,.101,2.86);
  for(let j=-2;j<=2;j++){
    const x=j*.544, y=1.045+hash2(j,2,24)*.219;
    b.box(x,y,0.087,.472,.842,.037,j%2?plaster:0xffefc7,false);
    b.cyl(x,y+.737,.13,.032,.056,crimson,false);
    for(let i=0;i<6;i++) b.box(x,y+.128+i*.071,.108,.308*hash2(j,i,91)+.072,.021,.014,timber,false);
  }
}

/** Local +Z points out to the street. Clear centre aisles and porches let
 * the same interaction point work from inside and outside the shop. */
function lodge(w:Workshop, p:Place, sign:Inscribe, roof:number, height:number, rise:number, half=4.8) {
  const f=w.frame(p.x,p.z,p.yaw),a=w.acc(p.x,p.z);
  const v=-BUILDING_OFFSET.lodge;
  const [cx,cz]=f.w(0,v), s=Math.abs(Math.sin(p.yaw)),c=Math.abs(Math.cos(p.yaw));
  w.paths.push([cx,cz,(half+.31)*c+4.54*s,(half+.31)*s+4.54*c]);
  const b=(x:number,y:number,z:number,width:number,h:number,d:number,c:number|THREE.Color)=>f.box(x,y,z,width,h,d,c,false);
  const tile=p.id==='lodge'?0x976347:p.id==='hall'?0xc7b894:p.id==='workshop'?0xc08450:plaster;
  const front=-1.22;
  f.box(0,-.217,v,half*2+.44,.259,8.4,stone,false);
  for(let i=0;i<19;i++) b(0,.04,v+(i-9)*.438,half*2,.02,.42,i%2===0?oak:0x925639);
  f.box(0,0,v-4,2*half,height,.26,tile,true);
  for(const t of sides) {
    const x=t*half;
    f.box(x,0,v,.27,height,8,tile,true);
    const panel=half-2.59;
    f.box(t*(half-panel/2),0,front,panel,height,.29,tile,true);
    for (const u of [x,2.58*t]) {
      f.box(u,0,front+.14,.31,height+.19,.362,dark,false);
      b(u,0,front+.14,.51,.637,.48,stone);
      for (const y of [.739,2.372,height-.16]) b(u,y,front+.14,.36,.146,.421,gold);
      f.beam(u,height-1.3,u-t*.99,height,front+.231,.164,timber);
    }
    const c=t*(half+2.63)*.5;
    for (const y of [.332,1.223,2.53]) b(c,y,front+.17,panel,.16,.19,timber);
    b(c,1.295,front+.19,panel*.72,1.13,.151,dark);
    b(c,1.361,front+.25,panel*.57,.987,.097,glass);
    b(c,1.303,front+.32,.092,1.189,.092,timber);
    b(c,1.831,front+.32,panel*.689,.086,.083,timber);
    for(let j=0;j<4;j++) {
      const z=v-3+j*2;
      b(x,0,z,.407,height,.21,dark);
      b(x*.965,.32,z,.174,.292,1.984,timber);
      b(x*1.035,2.16,z,.238,1.394,.961,timber);
      b(x*1.046,2.31,z,.181,1.081,.725,glass);
      b(x*1.06,2.21,z,.122,1.262,.076,dark);
      b(x*1.06,2.8,z,.122,.081,.894,dark);
      f.beam(x,height-1.54,x-t*1.568,height,z,.193,timber);
    }
    b(x,height-.374,v,.57,.483,9.802,dark);
    f.hang?.(t*2.275,height-.202,front+.21,height-2.616);
    // Eaves project over the arcade. Each ridge has two courses of trim.
    for(const z of [front+.638,v-4.867]){
      f.beam(t*(half+.844),height-.102,0,height+rise+.07,z,.298,dark);
      f.beam(t*(half+.865),height+.13,0,height+rise+.294,z,.092,gold);
      f.beam(t*(half*.656),height,t*.12,height+rise*.819,z-.04,.149,timber);
      b(t*half*.45,height,z-.05,.159,rise*.52,.137,timber);
    }
  }
  b(0,height-.289,front+.141,half*2+.877,.336,.524,dark);
  b(0,height-.107,v-3,half*2,.138,.234,dark);
  f.prism(0,height-.01,v,half*2+1.56,rise,9.858,roof);
  tileRoof(a,(u,y,z)=>point(f,u,y,z),half+.78,height-.01,rise,v-4.928,v+4.928,roof,Math.round(cx+cz*29));
  w.col.addBox(...f.w(0,v),half+.78,4.928,p.yaw,f.y0+height-.01,f.y0+height+rise,MAT_WOOD);
  // Paired eyebrow dormers on the street-facing slope of the two lodges.
  if(p.id==='barracks'||p.id==='tavern'){
    const side=p.id==='tavern'?1:-1;
    for(const z of [-3.17,-6.167]){
      const d=w.frame(...f.w(side*(half-.994),z),p.yaw+side*Math.PI/2);
      const h=height+rise*.237;
      d.box(0,h,-.741,1.347,1.081,1.719,plaster,false);
      d.box(0,h+.192,.148,1.151,.827,.14,dark,false);
      d.box(0,h+.253,.233,.921,.697,.052,glass,false);
      d.box(0,h+.191,.277,.095,.845,.072,timber,false);
      d.box(0,h+.532,.279,.983,.085,.069,timber,false);
      d.box(0,h+.117,.216,1.531,.108,.236,timber,false);
      d.prism(0,h+1.018,-.887,1.796,.782,2.477,shade(roof,.819));
      for(const t of sides) {
        d.beam(t*.896,h+1.013,0,h+1.78,.387,.114,oak);
        d.box(.592*t,h+.094,.177,.083,1.001,.116,dark,false);
      }
    }
  }
  b(0,height+rise-.081,v,.234,.236,10.226,timber);
  b(0,height,front+.598,.171,rise,.156,dark);
  b(0,height+rise-.263,front+.56,.177,.911,.188,timber);
  a.prim(UNIT.ico,...point(f,0,height+rise+.62,front+.56),.38,.727,.38,gold);
  sign(f,p.name,0,height-.324,front+.573,4.449);
  if(p.id!=='lodge')f.banner(0,height+rise*.78,front+1.135,Math.min(1.74,rise*.523),crimson);
  f.banner(0,height-.62,v-3.61,1.94,crimson);
  f.hang?.(0,height-.08,v-3,.84);
  return f;
}

function point(f:Frame,x:number,y:number,z:number):V3 {
  const [u,v]=f.w(x,z);
  return [u,f.y0+y,v];
}

function chimney(w:Workshop,f:Frame,x:number,z:number,h:number){
  f.box(x,0,z,1.124,h,1.191,stone,true);
  f.box(x,h-.581,z,1.28,.158,1.33,dark,false);
  f.box(x,h-.066,z,1.429,.252,1.49,timber,false);
  const [u,v]=f.w(x,z);
  w.world.smokers.push({x:u,y:f.y0+h+.197,z:v,kind:'chimney'});
}

function banquet(w:Workshop,f:Frame) {
  const [u,v]=f.w(0,0),a=w.acc(u,v);
  f.box(0,0,0,2.569,.73,.87,timber,true,MAT_WOOD);
  f.box(0,.73,0,2.781,.11,1.136,oak,false);
  for (const t of sides) {
    f.box(0,.412,t*.983,2.56,.103,.421,timber,true,MAT_WOOD);
    for(const s of sides) {
      f.box(t*.889,0,s*.984,.183,.437,.312,dark,false);
      const x=t*(s===1?.886:.517);
      f.cyl(x,.84,s*.336,.096,.197,0xb66a37,false);
      f.cyl(x,1.012,s*.336,.102,.032,plaster,false);
    }
    f.cyl(t*.65,.842,0,.224,.038,plaster,false);
    a.prim(UNIT.ico,...point(f,t*.659,.949,0),.328,.194,.28,t===1?0xc03927:gold);
  }
  lantern(f,0,.851,0,.85);
}

function shops(w:Workshop,sign:Inscribe){
  const {frame}=w;
  buildAcorn(w,sign);
  // Outdoor supper table beside the tavern, off the cross street.
  banquet(w,frame(23.5,18,Math.PI/2));
  ironwild(w,sign);
  buildBarracks(w,sign);
  buildHall(w,sign);
  const hunts=site('lodge');
  huntingLodge(w,frame(hunts.x,hunts.z,hunts.yaw),sign);
}

function services(w:Workshop,sign:Inscribe) {
  const {world,frame,acc}=w;
  // The deck and its exercisers are animated together in Gym. Keep the
  // step, mats and rear wall solid even when that view is out of range.
  const gym=site('gym'), deck=frame(gym.x,gym.z,gym.yaw);
  const block=(x:number,z:number,hw:number,hd:number,h:number)=>
    w.col.addBox(...deck.w(x,z),hw,hd,gym.yaw,deck.y0,deck.y0+h,MAT_WOOD);
  block(0,-3,4.5,3,.13);
  block(0,-4.1,4.5,1.9,3.5);
  block(0,-1.59,1.02,.7,2.45);
  for(const side of sides)block(side*3.19,-1.55,1.01,.86,2.45);
  sign(deck,gym.name,0,3.19,-5.38,3.74);
  w.paths.push([...deck.w(0,-3),3.5,5]);
  const med=site('infirmary');
  engineersYard(w,sign);
  if(!w.miniature) infirmary(w,sign);
  else {
    world.tent(med.x,med.z-BUILDING_OFFSET.tent,med.yaw,plaster,'medic',crimson);
    aidSign(frame(med.x-3.74,med.z-2.48,0),acc(med.x,med.z));
    sign(frame(med.x,med.z,0),med.name,0,2.811,-2.84,2.472);
  }
  for (const id of ['training','motor']) {
    if(id==='training'&&academyPreview&&!w.miniature&&GeoAcc.geometryEnabled){academy(w,sign);continue;}
    const p=site(id),f=frame(p.x,p.z,p.yaw);
    for(const t of sides) {
      f.box(t*4.1,0,-1,.34,4.962,.36,timber,true);
      f.box(t*4.1,4.7,-1,.47,.279,.533,gold,false);
      f.beam(t*4.1,2.678,t*2.624,4.122,-1,.231,oak);
      f.hang?.(t*3.896,3.494,-.774,1.012);
    }
    f.box(0,4.004,-1,9.789,.279,.529,dark,false);
    sign(f,p.name,0,4.12,-.575,5.481);
  }
  // The back wall of the shared range in Practice stays up during races.
  w.col.addBox(-42,-33.7,8,.155,0,4,8,MAT_WOOD);
  motorGarage(w,sign);
}

/** Split the palisade into short braces, with a single collision slab for
 * each run. Side wickets give access to both practice fields and the bridge. */
function rampart(w:Workshop,x:number,z:number,yaw:number,len:number){
  const f=w.frame(x,z,yaw),a=w.acc(x,z), n=Math.ceil(len/.487);
  f.box(0,0,0,len,2.28,.393,dark,true,MAT_WOOD);
  for(let j=0;j<n;j++) {
    const u=((j+.5)/n-.5)*len, h=2.62+hash2(j,x,z)*.327;
    const colour=shade(timber,.849+hash2(j,z,x)*.316);
    f.box(u,0,0,len/n-.018,h,.46,colour,false);
    a.prim(UNIT.cone4,...point(f,u,h+.318,0),.662,.651,.632,colour,0,yaw+Math.PI/4);
  }
  for(const t of sides) for(const h of [.73,2.04]) f.box(0,h,t*.247,len,.173,.142,dark,false);
}

function gatehouse(w:Workshop,sign:Inscribe) {
  // Recess the gate behind the wall at z=32. Leave the full five-metre
  // camera boom and the descending arrival shot clear of the eaves.
  const {x,z:gateZ,yaw}=CROWN_GATE;
  const f=w.frame(x,gateZ,yaw);
  for (const t of sides) {
    const x=6.87*t;
    rampart(w,t*20.664,32,0,23);
    f.box(t*9.063,0,2.72,.475,4.77,2.298,timber,true,MAT_WOOD);
    rampart(w,t*30,-18,Math.PI/2,30);
    rampart(w,t*30,16,Math.PI/2,24);
    {
      const z=32, x=27*t;
      const tower=w.frame(x,z,Math.PI);
      lookout(tower,w.acc(x,z),Math.PI,crimson,false);
      tower.box(0,0,0,4,9.81,4,dark,true,MAT_WOOD);
      pennant(w,x,tower.y0+16.89,z,.817);
    }
    f.box(x,0,0,4.75,8.114,4.198,timber,true,MAT_WOOD);
    for(let j=-3;j<=3;j++){
      f.box(x+j*.649,0,0,.587,8.03,4.255,j%2?oak:timber,false);
    }
    for (const h of [.32,2.73,5.117,7.929]) f.box(x,h,0,5.14,.288,4.626,dark,false);
    f.prism(x,8.154,0,5.39,2.513,5.39,wine);
    tileRoof(w.acc(x,gateZ),(u,y,z)=>point(f,x+u,y,z),2.695,8.154,2.513,-2.693,2.693,wine,t*41);
    f.box(x,10.61,0,.178,2.402,.192,dark,false);
    pennant(w,x,f.y0+12.33,gateZ,.95);
    for(const s of sides){
      const z=s*2.446;
      f.box(t*4.524,0,z,.527,8.772,.534,dark,true,MAT_WOOD);
      f.beam(t*4.551,3.66,t*2.164,6.005,z,.472,timber);
      f.banner(x,7.95,z,3.96,crimson);
      lantern(f,t*4.547,2.1,s*2.928,1.861);
      f.box(t*4.534,2.061,s*2.67,.483,.123,.871,timber,false);
      f.box(t*4.551,3.281,z,.611,.267,.613,gold,false);
    }
  }
  f.box(0,5.9,0,10.15,1.151,5.189,dark,true,MAT_WOOD);
  f.prism(0,7.01,0,5.657,1.531,10,crimson,Math.PI/2);
  tileRoof(w.acc(x,gateZ),(u,y,z)=>point(f,z,y,-u),2.8285,7.01,1.531,-4.996,4.996,crimson,234);
  sign(f,'Crown Gate',0,6.383,2.655,5.41);
  sign(w.frame(0,gateZ,0),'The Warcamp',0,6.383,2.655,5.41);
}

function footbridge(w:Workshop) {
  const bridge=CAMP_MAP.objectives[0];
  const {x,z}=bridge,y=2.15;
  const f=w.frame(x,z,0),b=y-f.y0;
  const a=w.acc(x,z);
  f.box(0,b-.32,0,34,.32,4.32,dark,true,MAT_WOOD);
  for(let i=-37;i<=37;i++){
    const u=i*34/75;
    f.box(u,b,0,34/75-.016,.043,4.133,shade(oak,.83+.29*hash2(i,1,76)),false);
  }
  for (const t of sides){
    f.box(0,b-1.06,t*1.74,34,.839,.343,dark,false);
    f.box(0,b+.924,t*2.073,34,.169,.182,timber,true,MAT_WOOD);
    f.box(0,b+.57,t*2.073,34,.192,.183,oak,false);
    for(let i=-4;i<=4;i++){
      const u=i*4.112;
      f.box(u,b-4,t*2.073,.34,5.227,.339,dark,true,MAT_WOOD);
      f.box(u,b+1.181,t*2.073,.44,.11,.439,gold,false);
      if(i%2===0)lantern(f,u,b+1.3,t*2.073,1.214);
      if (i<4) for(const s of sides) {
        f.beam(u+2.056+s*1.879,b-.863,u+2.056-s*1.879,b-2.82,t*2.081,.216,oak);
      }
    }
    for(const s of sides){
      const u=s*10.29;
      a.prim(UNIT.cyl,...point(f,u,b-.832,t*1.58),.35,5.311,.35,timber);
    }
  }
}

import { campPlants } from '../world/BotanicalProfiles';
import { crownBed } from './CrownBed';

function gardens(w:Workshop) {
  const {plant,frame,acc,world}=w;
  const f=frame(0,0,0);
  function tree(x:number,z:number,kind:string,size:number,bed=false) {
    const y=w.frame(x,z,0).y0;
    if(kind==='fir' && bed && x>0 && world.veg && typeof document!=='undefined' &&
        GeoAcc.geometryEnabled && !new URLSearchParams(location.search).has('legacyFir')){
      plant('crownpine',x,y+.155,z,size,1.09,hash2(x,z,89)*6.28,.988,1.039,.976);
      w.col.addCyl(x,z,.277*size,y-.03,y+3.922*size,MAT_WOOD);
      const garden=crownBed(navigator.maxTouchPoints>0);
      garden.position.set(x,y,z);
      world.scenery.add(garden);
      return;
    }
    plant(kind,x,y-.061,z,size,1.09,hash2(x,z,89)*6.28,.988,1.039,.976);
    if(kind!=='bush')w.col.addCyl(x,z,.277*size,y-.03,y+3.922*size,MAT_WOOD);
    if(!bed)return;
    const a=acc(x,z);
    a.prim(UNIT.cyl16,x,y+.09,z,2.497,.213,2.497,0x75503a);
    for(let j=0;j<16;j++) {
      const theta=j*Math.PI/8,c=Math.cos(theta),s=Math.sin(theta);
      a.box(x+1.238*s,y+.131,z+1.238*c,.482,.281,.274,j%2===0?stone:0xb9a47d,0,theta);
      const r=.61+hash2(x,j,z)*.416,px=x+r*s,pz=z+r*c;
      if(j%2===0)plant('fern',px,y+.177,pz,.788,.693,theta,.966,1.36,.88);
      plant('flower',px,y+.178,pz,1.061,.96,theta,2.29,j%2?.65:1.614,.381);
    }
  }
  for(const s of sides) {
    if(s===1) {
      tree(12.74,15.47,'bush',1.02,true);
      const bed=w.frame(12.74,15.47,0);
      if(campPlants.has('lilac') && world.veg && !w.miniature && GeoAcc.geometryEnabled){
        plant('lilac',12.74,bed.y0,15.47,.81,1,-.6,1,1,1);
      }else{
        const crown=acc(12.74,15.47), start=crown.vertexCount;
        blossomTree(crown,12.74,bed.y0,15.47,.81,-.6,'lilac');
        markStreet(crown,start,'tree',bed.y0,.127*worldWind.branchInfluence);
      }
      w.col.addCyl(12.74,15.47,.3,bed.y0,bed.y0+3.9,MAT_WOOD);
    }
    tree(s*12.483,-11.426,'fir',s===1?.785:.481,true);
    if(s<0) tree(-20.57,-17.684,'pine',1.057);
    else tree(24.5,-25,'pine',1.057);
    tree(s*12.47,28.485,'pine',1.411);
    tree(s*23.9,26.337,'wisteria',1.303);
  }
  for(const x of [-55,-64,-73,-83,36,44,52,64,74,83]) {
    for (const t of sides) {
      // Keep the courtyard, main sign and balcony sight lines open.
      if(t===1 && x<=-55 && x>=-73)continue;
      const z=t*(35.628+hash2(x,t,72)*.938);
      tree(x,z,'fir',1.042+hash2(x,t,3)*.804);
    }
  }
  const mill=frame(-63,-18,.825);
  if(!w.miniature){
    millFooting(w.col,w.nav,-63,mill.y0,-18,.825,mill.y0-.42,mill.y0+8.968,MAT_METAL);
    const districts='districts' in world&&Array.isArray(world.districts)?world.districts:[];
    installMill(world.scenery,districts,-63,mill.y0,-18,.825,7.886,3.862);
    return;
  }
  mill.cyl(0,0,0,2.33,8.968,plaster,true);
  windmill(mill,acc(-63,-18),.825);
  world.scenery.add(millWheel(...point(mill,0,7.886,3.862),.825,false));
}

/** Shared by the playable valley and its scale model in Valen. */
export function buildCourtyard(w: Workshop) {
  const {inscribe,finish}=signboards(w.world);
  citadel(w,inscribe);
  command(w,inscribe);
  plaza(w,inscribe);
  shops(w,inscribe);
  services(w,inscribe);
  foundry(w,inscribe);
  if(!w.miniature && (import.meta.env.VITE_IRONWILD_RC==='1'||(import.meta.env.DEV && typeof location!=='undefined' && new URLSearchParams(location.search).has('fort')))) timberGate(w,inscribe);
  else gatehouse(w,inscribe);
  gardens(w);
  avenue(w,inscribe);
  finish();
}

export function buildSettlement(w: Workshop & {world: WorldBuilder}) {
  const {world,paths}=w;
  buildCourtyard(w);
  footbridge(w);
  for(const p of GATHER_SITES){
    if(p.deck!==undefined)continue;
    const y=w.frame(p.cx,p.cz,0).y0;
    if(p.source!=='herb')w.col.addCyl(p.cx,p.cz,.79,y-.08,y+(p.source==='wood'?3.45:1.14),MAT_WOOD);
    paths.push([p.cx,p.cz,1.33,1.33]);
  }
  paths.push([0,0,9,10],[0,-21,9,6],[65,0,19,32],[-42,-20,10,16]);
  paths.push([-62,23,13,11.5]);
  world.radioTower(82,43);
}
