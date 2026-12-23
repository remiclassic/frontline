import * as THREE from 'three/webgpu';
import type { BeastId } from '../../core/Hunts';
import { GeoAcc, UNIT } from '../../world/Geo';
import { hash, loft, ring, shade, type Paint, type V3 } from './Sculpt';

/**
 * The same neck, shoulder and hip stations as the encounter volumes. Forward is -Z.
 * Everything on one bone is baked into a single coloured mesh at construction.
 */
const bone = 0xffedc6, coal = 0x221b23, moss = 0x89932b;
const flint = 0x615d63, basalt = 0x383746, ochre = 0xb7764a;
const snow = 0xe5f4ff, slate = 0x4c618e, ice = 0x52d7ff;
const sides = [-1, 1];
type Section = [z: number, y: number, width: number, top: number, bottom: number];

function trunk(a: GeoAcc, sections: Section[], paint: number | Paint) {
  loft(a, sections.map(([z,y,w,h,d],i)=>ring('z',[0,y,z],w,h,12,
    {below:d,jitter:.046,seed:i})),paint,{capStart:true,capEnd:true});
}

// Broad roots with an offset, chipped tip. The facets follow the direction
// of growth, including on the swept-back ice quills and the lower canines.
function thorn(a: GeoAcc, base: V3, tip: V3, width: number, color: number, gem=false, flat=1) {
  const start = new THREE.Vector3(...base), end = new THREE.Vector3(...tip);
  const dir = end.clone().sub(start).normalize();
  const u = new THREE.Vector3(Math.abs(dir.x)>.8 ? 0 : 1,0,Math.abs(dir.x)>.8 ? 1 : 0).cross(dir).normalize();
  const v = new THREE.Vector3().crossVectors(u,dir);
  const band = (t:number,w:number) => Array.from({length:5},(_,i):V3=>{
    const p = i*1.256637+.42;
    return start.clone().lerp(end,t).addScaledVector(u,Math.sin(p)*w*flat).addScaledVector(v,Math.cos(p)*w).toArray();
  });
  const n = a.vertexCount;
  loft(a, [band(0,width*.88),band(gem ? .62 : .34,width*(gem ? .84 : .71))],(p,n)=>{
    const lit = n.y*.16-n.z*.08+n.x*.05;
    return shade(color,1+lit+(gem ? (n.dot(dir)>.42 ? .62 : n.x*.22) : 0));
  },{capStart:true,capEnd:tip});
  if (gem) {
    // Lighter mineral seams within the crystal read even in the shade.
    for (let i=n*3;i<a.col.length;i++) a.col[i]*=1.48;
  }
}

function crag(a: GeoAcc,x:number,y:number,z:number,w:number,h:number,d:number,color:number,seed=1) {
  const start = hash(seed)*.51;
  const layer = (dy:number,r:number,i:number)=>ring('y',[x,y+dy*h,z],w*r,d*r,6,
    {rot:start+i*.15,jitter:.21,seed:seed+i,lift:k=>h*.26*(hash(k+seed)-.5)});
  loft(a,[layer(-.9,.61,1),layer(-.26,1,2),layer(.59,.93,3),layer(.91,.61,4)],
    (p,n)=>shade(color,1+n.y*.16+n.x*.04+(hash(Math.floor(p.z*9))-.5)*.19),
    {capStart:true,capEnd:[x+.18*w,y+h,z]});
}

function crystal(a:GeoAcc,s:number,x:number,y:number,z:number,k:number,c:number) {
  thorn(a,[x,y,z],[x+s*k*.6,y+1.6*k,z+.7*k],k*.43,c,true);
  thorn(a,[x,y,z],[x+s*k*1.1,y+.79*k,z+.51*k],k*.34,c,true);
  thorn(a,[x,y,z-.1],[x+s*k*.05,y+k*.97,z-k*.34],k*.31,c,true);
}

function lichen(a:GeoAcc,x:number,y:number,z:number,k:number,s:number) {
  crag(a,x,y,z,.74*k,.17*k,.68*k,moss,x+3);
  for(let i=0;i<6;i++) {
    const t=i*1.05;
    thorn(a,[x,y,z],[x+Math.sin(t)*k,y-.66*k*hash(i+x),z+Math.cos(t)*k],.31*k,
      i%2 ? 0x9ea732 : 0xbac343, false,.54);
  }
  thorn(a,[x+s*.37*k,y,z],[x+s*1.12*k,y-.83*k,z-.21*k],.21*k,0x717d27,false,.64);
}

export function beastTorso(a:GeoAcc,id:BeastId,smoothBack=false) {
  if (id==='stonemaw') {
    crag(a,0,-1,0,1.77,1.46,1.44,basalt);
    crag(a,0,.5,.18,2.43,2.05,1.54,basalt,5);
    for (const s of sides) {
      crag(a,s*1.09,1.52,.11,1.74,1.39,1.64,flint,9+s);
      crag(a,s*.95,.61,-1.01,1.39,1.13,.78,0x776d69,5+s);
      crag(a,s*.66,-.65,-1.02,.82,.7,.6,flint,7+s);
      for(let k=0;k<3;k++){
        const y=k*.55;
        thorn(a,[s*.19,y-.49,-1.57],[s*(1.5+.18*k),y+.22,-1.59],.13,0xffac21,true);
      }
      crystal(a,s,s*.95,1.95,1.38,.98,0xffab29);
      lichen(a,s*1.49,2.7,.33,1.05,s);
    }
    return;
  }
  if (id==='thornback') {
    trunk(a,[[-2.4,.36,1.19,1.13,1.37],[-1,.21,2.16,1.97,1.94],[.44,0,2.1,2,1.78],
      [2.08,-.06,1.68,1.6,1.51],[3.23,-.12,1.05,.98,.95],[3.52,-.15,.35,.37,.42]],
      (p,n)=>n.y<-.2 ? 0x4e302b : p.y>.42 ? 0x51352c : 0x78422d);
    for(let i=0;i<5;i++){
      const z=i*.98-1.57, y=2.1-i*.18;
      crag(a,0,y-.4,z,1.21,.7,1.02,i%2 ? 0x79462e : 0x583626,i+2);
      thorn(a,[0,y,z],[0,y+1.31-.12*i,z+.77],.51,0x9d6a47);
      if(i<3)lichen(a,.36,y+.19,z,.83,1);
      for(const s of sides){
        crag(a,s*1.37,y-1.34,z,.78,.88,.93,0x895138,12+i+s);
        thorn(a,[s*1.39,y-1.19,z],[s*(2.43-i*.1),y-.24,z+.98],.46,0xa86c3f);
        thorn(a,[s*1.42,y-1.36,z],[s*(2.39-i*.12),y-1.81,z+.88],.71,0x643b2c);
      }
    }
  } else {
    trunk(a,[[-2.54,.94,1,1.11,1.44],[-1.37,.55,1.65,1.63,1.87],[0,.49,1.3,1.42,1.55],
      [1.11,.39,1,1.23,1.04],[2.36,.35,1.28,1.4,1.46],[3.04,.33,.81,.89,.95]],
      (p,n)=>n.y<-.28 ? snow : p.y>.55 ? 0x768cb4 : 0xabbae0);
    if(smoothBack)return;
    for(let i=0;i<5;i++){
      const z=i*.87-1.85, y=1.79-.13*i, k=1.09-.105*i;
      thorn(a,[0,y,z],[0,y+1.7*k,z+1.38*k],.64*k,i%2 ? 0x86dfff:ice,true);
      for(const s of sides) {
        thorn(a,[s*.67,y-.22,z],[s*(1.47-i*.06),y+.71*k,z+1.26*k],.56*k,0xbcd6ef);
        thorn(a,[s*.96,y-1.03,z],[s*(1.66-i*.06),y-.49,z+1.29*k],.54*k,0xcfdcf2);
        thorn(a,[s*.79,y-1.02,z-.34],[s*1.44,y-1.68,z+.94*k],.65*k,0x99acd2);
      }
    }
  }
}

export function beastShoulder(a:GeoAcc,id:BeastId,s:number) {
  if (id==='stonemaw'){
    crag(a,0,0,0,1.76,1.55,1.84,0x746965,3+s);
    crag(a,s*.76,-.13,-.9,.84,.87,.91,0x938478,5+s);
    crystal(a,s,s*.26,1.02,.03,1.29,0xffb12e);
    crystal(a,s,s*.93,.49,-.64,.71,0xffb83e);
    lichen(a,-s*.41,1.33,-.44,1.02,s);
  }else if(id==='thornback'){
    crag(a,0,0,0,1.04,1.39,1.38,0x71452f,7+s);
    for (let i=0;i<3;i++){
      const z=i*.72-.89;
      crag(a,s*.53,.04,z,.59,1.02,.77,i%2 ? 0x9f6040 : 0x805033,3+i);
      const k=hash(7+i+s);
      thorn(a,[s*.54,.6,z],[s*(1.45+i*.22),1.66-k*.61,z+.44+k*.4],.52,0xc38048);
      thorn(a,[s*.67,.12,z-.24],[s*1.21,-1.28+k*.45,z+.79],.58,i%2 ? 0x8e5434 : 0x62352a);
      lichen(a,s*.57,1.19,z,.84,s);
    }
  }else{
    crag(a,0,.12,0,.76,1.24,1.34,slate);
    for(let i=0;i<4;i++){
      const y=-.67+.51*i, k=hash(i+s);
      thorn(a,[s*.19,y,-.59],[s*1.19,y+.54+k*.46,1.29-k*.58],.63,i%2 ? 0x8ccae9 : 0xcfeaff,true);
      thorn(a,[s*.2,y,-.53],[s*.86,y-.41-k*.76,.12+k*.37],.64,0xe7f5ff);
    }
    crystal(a,s,s*.14,.78,.14,1.19,ice);
  }
}

export function beastTail(a:GeoAcc,id:BeastId) {
  if(id==='frostfang'){
    trunk(a,[[0,0,.37,.52,.53],[1.21,-.43,.59,.68,.74],[2.16,-1,.61,.66,.59],[3.18,-1.28,.48,.52,.53],[4,-1.15,.08,.08,.06]],
      (p,n)=> p.z>2.7||n.y<-.28 ? snow : p.y>-.54 ? slate : 0x879bc3);
    for (let i=0;i<3;i++)for(const s of sides){
      thorn(a,[s*.17,-i*.37,.98+.66*i],[s*.78,-i*.36-.39,2.35+i*.67],.47,i>0 ? snow : 0xbfdaee);
    }
  }else{
    loft(a,[
      ring('z',[0,0,0],.17,.17,6),ring('z',[0,.22,.7],.11,.11,6),
      ring('z',[.38,.42,.97],.13,.12,6),ring('z',[.59,.25,1.3],.18,.19,6)
    ],0x78452d,{capEnd:[.58,-.29,1.76]});
  }
}

// Neck pivot sits behind the eyes. The upper palate belongs to the skull, the
// tongue and small lower canines follow the independently hinged mandible.
export function beastHead(a:GeoAcc,id:BeastId) {
  const wolf=id==='frostfang', stone=id==='stonemaw';
  const fur=wolf ? 0x9aafd2 : 0x8d4f32, inner=wolf ? 0x485474 : 0x49272a;
  if(stone){
    crag(a,0,.28,0,1.52,1.26,1.22,basalt);
    crag(a,0,.36,-.61,1.18,.79,.81,flint,6);
    crag(a,0,.12,-1.21,.61,.52,.57,0x8c7763);
    crag(a,0,-.52,-.99,1.17,.99,.51,coal);
  }else{
    trunk(a,[[1.19,0,1.28,1.18,1.19],[.1,.14,1.51,1.29,1.1],[-.74,.12,1.29,1.07,.92],
      [-1.21,.08,.82,.59,.65],[-1.46,-.09,.58,.35,.36]],(p,n)=>n.y<-.32 ? inner : fur);
    if(wolf){
      trunk(a,[[-.61,-.07,.82,.54,.48],[-1.37,-.07,.59,.31,.29],[-2.09,-.11,.49,.27,.24],[-2.4,-.07,.31,.19,.21]],
        (p,n)=>n.y<.35 ? snow : 0xa7bada);
      crag(a,0,-.01,-2.35,.48,.25,.32,0x1b2436);
    }else{
      trunk(a,[[-.79,-.13,.76,.58,.58],[-1.54,-.24,.76,.54,.49],[-1.98,-.21,.73,.45,.45]],0xb46a4b);
      trunk(a,[[-1.85,-.24,.75,.5,.5],[-2.13,-.27,.83,.45,.44],[-2.23,-.29,.67,.37,.36]],
        (p,n)=>n.y>.35 ? 0xe39176 : 0xc27061);
    }
    a.prim(UNIT.ico1,0,-.51,-.89,1.52,1,1.15,coal);
  }
  for (const s of sides){
    if(stone){
      crag(a,s*1.1,-.1,-.62,.57,.91,.71,0x786966,s+2);
      thorn(a,[s*1.22,.14,-.8],[s*1.28,-1.18,-1.19],.57,flint);
    } else {
      const len=wolf ? 2.64 : 1.66;
      const reach=wolf ? 1.55 : 1.96;
      thorn(a,[s*.85,.84,.16],[s*reach,len,.46],.72,inner,false,.58);
      thorn(a,[s*.88,.84,-.03],[s*reach*.97,len-.17,.17],.54,wolf ? 0xa5c9ef : 0x995348,false,.56);
      thorn(a,[s*.91,.84,-.14],[s*reach*.96,len-.31,.1],.34,wolf ? 0x383d5e : 0x562421,false,.57);
      for(let i=0;i<4;i++){
        const y=.58-.41*i, k=hash(71+i);
        thorn(a,[s*.96,y,-.69],[s*(2.05-i*.11),y+(wolf ? .24-k*.63 : -.12-k*.72),1.1-i*.16],.63,
          wolf ? (i%2 ? snow : 0xb8cbe4) : (i%2 ? 0x71432c : 0x58372b));
        thorn(a,[s*.97,y,-.71],[s*(1.7-k*.38),y-.51-k*.69,.39-k*.52],.47,wolf ? snow : 0xa05e3f);
      }
      if(!wolf){
        a.prim(UNIT.ico1,s*.33,-.29,-2.23,.39,.33,.12,0x421e20,.22,0,-s*.52);
        // A broad rooted tusk with a sharp, inward-turning tip.
        const arc=(x:number,y:number,z:number,r:number,angle:number)=>
          Array.from({length:8},(_,i):V3=>{
            const v=i*Math.PI/4,u=r*Math.cos(v);
            return [s*(x-u*Math.sin(angle)),y+u*Math.cos(angle),z+r*Math.sin(v)];
          });
        loft(a,[arc(.64,-.56,-1.28,.46,-.21),arc(1.28,-.71,-1.5,.41,0),
          arc(1.85,-.56,-1.65,.36,.53),arc(2.17,-.02,-1.73,.31,1.32),arc(2.14,.68,-1.81,.18,1.85)],
        (p,n)=>p.y<-.42 ? 0xe5c283 : bone,{capEnd:[s*1.79,1.37,-1.76]});
      }
    }
    // A hard diagonal brow over a recessed, dark eye.
    a.prim(UNIT.ico1,s*.79,.27,-1.19,.91,.46,.49,coal,0,-s*.43,s*.41);
    thorn(a,[s*.32,.31,-1.25],[s*1.7,.99,-.88],.36,stone ? 0x998472:wolf ? snow:ochre);
    thorn(a,[s*.49,.01,-1.19],[s*1.46,.34,-1.08],.17,stone ? flint:wolf ? snow:ochre);
    const teeth=stone ? 0xfada7f:bone;
    for (let k=0;k<3;k++){
      const x=s*(stone ? .87-k*.25 : wolf ? .49-k*.02 : .57-k*.07);
      const z=stone ? -1.41-.11*k : wolf ? -1.74+.31*k : -1.64+.25*k;
      const y=stone ? -.04:wolf ? -.22 : -.4;
      thorn(a,[x,y,z],[x*.89,y-(k===0 ? .81 : .47),z+.02],k===0 ? .22 : .14,teeth);
    }
  }
}

export function beastEyes(a:GeoAcc,id:BeastId) {
  for (const s of sides) {
    const color=id==='frostfang' ? new THREE.Color(.12,2.5,4) : new THREE.Color(3,1.15,.04);
    a.prim(UNIT.ico1,s*.79,.235,-1.389,.6,.22,.11,color,0,-s*.43,s*.45);
    a.prim(UNIT.ico,s*.72,.219,-1.451,.21,.15,.06,0xffffff,0,-s*.43,s*.45);
  }
}

export function beastCrown(a:GeoAcc,id:BeastId) {
  for(const s of sides){
    if(id==='stonemaw'){
      crag(a,s*.57,.99,-.44,.93,.66,.93,0x897e6e,s+5);
      crystal(a,s,s*.92,1.06,-.1,.79,0xfda822);
      lichen(a,s*.69,1.53,-.81,.81,s);
    }else if(id==='frostfang'){
      thorn(a,[s*.46,.91,-.58],[s*1.01,1.82,1.15],.61,0xa2d4f9,true);
      thorn(a,[s*.34,.87,-.64],[s*1.61,1.41,.42],.51,0x6486ac);
      thorn(a,[s*.28,.84,-.76],[s*1.29,1.54,-.11],.33,snow);
    }else{
      crag(a,s*.57,1.04,-.1,.9,.67,1.07,0x724329,4+s);
      thorn(a,[s*.24,.77,-.84],[s*1.33,1.27,-1.26],.51,0x965437);
      thorn(a,[s*.44,1.19,-.59],[s*.83,2.44,-.27],.46,0xad6c3d);
      lichen(a,s*.52,1.71,-.69,.97,s);
      thorn(a,[s*.54,1.61,-.95],[s*1.08,.86,-1.49],.34,moss);
    }
  }
  thorn(a,[0,1.36,-.49],[0,.17,-1.49],.46,id==='frostfang' ? ice:id==='stonemaw' ? 0xffcd67:ochre,id!=='thornback');
}

export function beastJaw(a:GeoAcc,id:BeastId) {
  const wolf=id==='frostfang', stone=id==='stonemaw';
  const length=stone ? 1.17 : wolf ? 1.69 : 1.43;
  const width=stone ? .98 : wolf ? .44 : .62;
  trunk(a,[[.16,-.22,width*1.19,.33,.43],[-length*.79,-.26,width,.28,.23],[-length,-.22,width*.74,.22,.18]],
    (p,n)=>n.y>.55 ? 0x461d29 : stone ? flint : wolf ? snow : 0x83452d);
  a.prim(UNIT.ico1,0,-.055,-length*.61,width*1.42,.32,length*.78,stone ? 0xb34920 : 0xad4b5b);
  for(const s of sides){
    thorn(a,[s*width*.79,-.22,-length*.85],[s*width*.85,.39,-length*.92],.15,stone ? 0xf2bc53 : bone);
    if(stone)crag(a,s*.56,-.38,-.89,.48,.46,.51,0x85786c,s+4);
  }
}

// Leg segments are one metre long in bind space. The IK solver scales only
// their longitudinal axis. Front and rear legs have different muscle tapers.
export function beastLeg(a:GeoAcc,id:BeastId,front:boolean,upper:boolean) {
  if(id==='stonemaw'){
    crag(a,0,-.43,0,upper ? 1.07 : .92,.72,1,upper ? basalt : flint,upper ? 9 : 1);
    crag(a,0,-.16,-.53,.86,.49,.62,upper ? flint : 0x8a7b70,5);
    thorn(a,[-.37,-.39,-.98],[.43,-.61,-.87],.14,0xffb032,true);
    return;
  }
  const wolf=id==='frostfang';
  const w=(upper ? .79 : .44)*(wolf ? .81 : 1)*(front ? 1 : 1.09);
  const top=wolf ? 0x778db3 : 0x69402f, bottom=wolf ? 0xc3d7f0 : 0x452d28;
  loft(a,[ring('y',[0,.26,0],w*.79,w,8),ring('y',[0,-.21,0],w,1.19*w,8),
    ring('y',[0,-.82,0],w*.71,.77*w,8),ring('y',[0,-1.08,0],w*.54,.62*w,8)],upper ? top:bottom,
    {capStart:true,capEnd:true});
  thorn(a,[0,-.18,w*.61],[0,-.81,w*1.51],w*.57,upper ? bottom:top);
  if(wolf && !upper)crystal(a,1,0,-.7,.18,.4,ice);
}

export function beastFoot(a:GeoAcc,id:BeastId) {
  if(id==='stonemaw'){
    crag(a,0,.45,-.22,1.01,.53,1.3,basalt,1);
    for(let i=-1;i<=1;i++)crag(a,i*.61,.34,-1.02,.42,.36,.69,flint,6+i);
  }else if(id==='frostfang'){
    a.prim(UNIT.ico1,0,.34,-.12,1.14,.74,1.58,0xcadff0);
    for(let i=-1;i<=1;i++){
      a.prim(UNIT.ico1,i*.36,.24,-.63,.48,.52,.8,snow);
      thorn(a,[i*.35,.29,-.75],[i*.39,.08,-1.21],.13,slate);
    }
  }else{
    for(const s of sides){
      crag(a,.23*s,.37,-.16,.31,.41,.72,0x38272a,7);
      thorn(a,[s*.23,.41,-.5],[s*.32,.1,-1],.23,0x241d20);
    }
  }
}

export function stoneArm(a:GeoAcc,s:number,upper:boolean) {
  if(upper){
    crag(a,0,-.48,0,1.27,.71,1.19,basalt);
    crag(a,0,-.81,0,1.16,.51,1.12,flint,5);
  }else{
    crag(a,0,-.51,0,1.42,.63,1.36,flint,3+s);
    crag(a,0,-.94,-.19,1.34,.4,1.41,basalt);
    for(let k=-1;k<=1;k++) {
      crag(a,k*.69,-1.17,-.62,.42,.37,.68,0x746862,6+k);
      thorn(a,[k*.69,-1.24,-.71],[k*.69,-1.6,-.91],.34,0x948475);
    }
    crystal(a,s,s*.72,-.47,-.84,.75,0xffa323);
    lichen(a,s*.8,-.13,.1,.77,s);
  }
}
