import * as THREE from 'three/webgpu';
import type { MapDef } from './MapDef';
import { GeoAcc, UNIT } from './Geo';
import { highlandWonders } from './HighlandWonders';
import { crownWonders } from './CrownWonders';
import { wildWonders } from './WildWonders';
import { marchWonders } from './MarchWonders';
import { ravenChapel } from './RavenChapel';
import { reachSkyline } from './ReachWonders';
import { arenaSkyline } from './MechWorks';
import { worldMat } from '../render/Look';
import { hash2 } from '../core/math';
import { tri, quad, type V3 } from '../render/creatures/Sculpt';
import { standard } from './CampDetails';
import type { TrenchSurvey } from './MarchTerrain';

export interface WonderSite {
  map: MapDef;
  h: (x: number, z: number) => number;
  acc: (x: number, z: number) => GeoAcc;
  /** Ornament on a single building or strung between two supports. */
  adorn?: (x:number,z:number,otherX?:number,otherZ?:number)=>GeoAcc;
  vista: GeoAcc;
  /** Animate the part of the skyline added since this vertex. Coordinates are in world space. */
  move?: (first:number, pose:(seconds:number, matrix:THREE.Matrix4)=>void) => void;
  smoke: (x: number, y: number, z: number, kind: 'stack' | 'steam' | 'chimney' | 'wreck', support?: {x:number;z:number}) => void;
}

type Motion = {first:number; end:number; pose:(seconds:number, matrix:THREE.Matrix4)=>void};

/** Preserve a single draw and update only the animated ranges. Rebuild from rest to avoid drift. */
function clockwork(g:THREE.BufferGeometry, parts:Motion[]) {
  if (!parts.length) return;
  const position = g.getAttribute('position') as THREE.BufferAttribute;
  const normal = g.getAttribute('normal') as THREE.BufferAttribute;
  const moving=parts.map(part=>({...part,
    p:position.array.slice(3*part.first,3*part.end),n:normal.array.slice(3*part.first,3*part.end)}));
  position.setUsage(THREE.DynamicDrawUsage);
  normal.setUsage(THREE.DynamicDrawUsage);
  if(g.boundingSphere)g.boundingSphere.radius+=48;
  const delta=new THREE.Matrix4(), v=new THREE.Vector3();
  let elapsed=0, last=0;
  return (dt:number) => {
    elapsed+=dt;
    if(elapsed-last<1/30)return;
    last=elapsed;
    position.clearUpdateRanges();
    normal.clearUpdateRanges();
    for(const {first,pose,p,n} of moving) {
      pose(elapsed,delta.identity());
      for(let i=0,j=first;i<p.length;i+=3,j++) {
        v.fromArray(p,i).applyMatrix4(delta);
        position.setXYZ(j,v.x,v.y,v.z);
        v.fromArray(n,i).transformDirection(delta);
        normal.setXYZ(j,v.x,v.y,v.z);
      }
      position.addUpdateRange(first*3,p.length);
      normal.addUpdateRange(first*3,n.length);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

/** Tall silhouettes share one batch, independent of the distance tiers for street furniture. */
export function fieldWonders(group: THREE.Group, site: Omit<WonderSite,'vista'>) {
  const vista = new GeoAcc();
  const parts:Motion[]=[];
  const scene:WonderSite = { ...site, vista, move:(first,pose)=>parts.push({first,end:vista.vertexCount,pose}) };
  highlandWonders(scene);
  crownWonders(scene);
  wildWonders(scene);
  marchWonders(scene);
  if (site.map.id==='ravenspike') ravenChapel(scene);
  if (site.map.id==='titans-reach') reachSkyline(scene);
  if (site.map.id==='starfrost'||site.map.id==='brassworks') arenaSkyline(scene);
  if (!vista.vertexCount) return;
  const mesh = new THREE.Mesh(vista.build(), worldMat);
  mesh.name = 'Skyline · ' + site.map.name;
  mesh.matrixAutoUpdate = false;
  mesh.receiveShadow = true;
  const skyline = new THREE.Group();
  skyline.add(mesh);
  group.add(skyline);
  return clockwork(mesh.geometry,parts);
}

const gold = 0xfbc35d, brass = 0xb5793d, timber = 0x502c25;
const glass = new THREE.Color(3.15,1.62,.43);
const slate = [0x796b67,0x927e73,0x907663,0xa59280,0x968478];
const sand = [0xbe9062,0xb17a4d,0xe2b887,0xcf9d70,0xb88a6b];
const frost = [0xa4a4aa,0xb6b6c1,0x8b8997,0xdadae9,0x9b959c];
const cinder = [0x504349,0x675260,0x875346,0x635558,0x594550];

/** Shallow pools above the river level. Each local basin clips its own waterline. */
export function craterPools(w:Omit<WonderSite,'vista'>,survey:TrenchSurvey) {
  for (const [index,{x,z,r}] of survey.pits.entries()) {
    const a=w.acc(x,z), y=w.h(x,z);
    const surface=y+Math.min(.31,.047*r);
    const point=(i:number,d:number):V3=>[x+Math.sin(i*Math.PI/9)*d,surface,z+Math.cos(i*Math.PI/9)*d];
    for(let i=0;i<18;i++){
      const noise=hash2(i,index,490);
      const p=point(i,r*.53),q=point(i+1,r*.53);
      for(const v of [p,q]) {
        if (w.h(v[0],v[2])<surface) {
          v[0]=x+(v[0]-x)*.66; v[2]=z+(v[2]-z)*.66;
        }
      }
      tri(a,[x,surface,z],p,q,0x567580,.82+noise*.23);
      const [u,,v]=point(i,r*(.76+noise*.31));
      if(survey.distance(u,v)<3.8)continue;
      const b=.26+.83*hash2(i,index,491);
      a.prim(UNIT.ico,u,w.h(u,v)-b*.026,v,1.68*b,b*(.45+noise*.63),b,i%2?0x644f43:0x564236,.15,i*2.4,noise);
      if(i%4===0) {
        const [px,,pz]=point(i,r*(.16+.13*noise));
        a.box(px,surface+.012,pz,.29+noise*.55,.012,.054,0x97b8ba,0,.043*i);
        const [tx,,tz]=point(i+.37,r*1.02);
        if(survey.distance(tx,tz)>4) a.box(tx,w.h(tx,tz)+.037,tz,.24,.16,1.2+noise*1.55,0x4b3229,.22,i*1.37,.18);
      }
    }
  }
}

/** The plaza follows the actual heightfield, including rolled corners of the HQ pad. */
function causeway(w: Omit<WonderSite,'vista'>, x:number, z:number, sign:number) {
  const { map, h } = w;
  const snow = map.weather.precip==='snow', dry = map.weather.precip==='dust';
  const hues = map.id==='emberfall' ? cinder : snow ? frost : dry ? sand : slate;
  const stone = (u:number, v:number, width:number, length:number, i:number) => {
    const px=x+u*sign,pz=z+v;
    const y=h(px,pz);
    if(y<.14) return;
    const a=w.acc(px,pz);
    const point=(dx:number,dz:number):V3 => {
      const tx=px+width*dx,tz=pz+length*dz;
      return [tx,h(tx,tz)+.027,tz];
    };
    const tone=hues[Math.floor(hash2(i,2,615)*5)], nick=.09+hash2(i,3,615)*.23;
    const rim=[point(-.5,-.5+nick),point(-.5,.41),point(-.37,.5),point(.5-nick,.5),
      point(.5,.5-nick),point(.5,-.39),point(.38,-.5),point(-.5+nick,-.5)];
    for(let j=0;j<8;j++){
      const p=rim[j],q=rim[(j+1)%8];
      tri(a,p,q,[px,y+.05,pz],tone,1-.05*hash2(j,i,22));
      const lower=([tx,ty,tz]:V3):V3=>[px+(tx-px)*1.085,ty-.052,pz+(tz-pz)*1.065];
      quad(a,p,lower(p),lower(q),q,0x634d43);
    }
  };
  for(let k=0;k<37;k++) {
    const u=k*.67-4;
    for(let j=-3;j<=3;j++) {
      const i=7*k+j, t=hash2(k,j,117);
      if (t<.05+Math.abs(j)*.027+Math.max(0,u-14)*.105) continue;
      stone(u,j*.75+(k%2-.5)*.36+(t-.5)*.05,.62,.643+.072*t,i);
    }
  }
  // Ragged little drifts of flowers, ice crystals or desert succulents just above the verge.
  for(let k=0;k<50;k++) {
    const side=k%2?1:-1, tx=x+sign*(hash2(k,3,45)*19-3), tz=z+side*(2.65+hash2(k,9,7)*1.14);
    if(h(tx,tz)<.15) continue;
    const a=w.acc(tx,tz);
    for(let j=0;j<9;j++){
      const yaw=j*2.4,r=.09+.31*hash2(j,k,588),dx=Math.cos(yaw),dz=Math.sin(yaw);
      const px=tx+r*dx,pz=tz+r*dz,y=h(px,pz);
      const height=.084+r*.54;
      const base:V3=[px-dz*.052,y-.037,pz+dx*.052], tip:V3=[px+dx*.124,y+height,pz+dz*.124];
      const edge:V3=[px+dz*.052,y-.037,pz-dx*.052];
      const hue=snow?0xb6d7ec:dry?0xcd844d:j%3===0?0xaaaf4a:0x648139;
      tri(a,base,tip,edge,hue);tri(a,edge,tip,base,hue,.81);
      if(j===2||j===6) a.prim(UNIT.ico,...tip,.119,.079,.121,snow?0xf4f7ff:k%3===0?0xfff3c2:k%3===1?0xf9bb35:0xe2582e);
    }
  }
}

/** A double string of signal pennants hangs between the existing sentry towers.
 * Keep the full road, the parking bays and the overhead lane for tall vehicles open. */
export function departure(w: Omit<WonderSite,'vista'>, x:number, z:number, sign:number, cloth:number, trim:number) {
  if (w.map.id !== 'kingsfall' || sign < 0) causeway(w,x,z,sign);
  const tx=x+15*sign;
  const y0=w.h(tx,z-25)+9.35, y1=w.h(tx,z+25)+9.35;
  for(const s of [-1,1]) {
    const tz=z+25*s, y=s<0?y0:y1,a=w.adorn?.(tx,tz)??w.acc(tx,tz);
    a.prim(UNIT.cyl,tx,y+1.15,tz,.25,2.81,.25,timber);
    for(const dy of [.49,1.91,2.52])a.prim(UNIT.cyl,tx,y+dy,tz,.37,.13,.37,gold);
    a.prim(UNIT.ico,tx,y+2.89,tz,.59,.92,.59,glass);
    a.prim(UNIT.cone,tx,y+3.59,tz,.58,1.02,.58,trim);
    standard(a,tx-sign*2.41,y-1.16,tz,-sign*Math.PI/2,2.37,cloth);
  }
  const height=(s:number)=>y0+(y1-y0)*(s/50+.5)+2.36-3.22*(1-s*s/625);
  const line=w.adorn?.(tx,z-25,tx,z+25);
  for(let j=-20;j<20;j++) {
    const u=1.25*j,v=u+1.25, mid=z+(u+v)*.5, a=line??w.acc(tx,mid);
    const low=height(u),high=height(v),delta=high-low;
    a.box(tx,(low+high)/2,mid,.051,.052,Math.hypot(1.25,delta)+.02,timber,-Math.atan2(delta,1.25));
    const flag=(color:number) => {
      const p:V3=[tx,low+delta*.12,z+u+.15],q:V3=[tx,high-delta*.12,z+v-.15];
      const tip:V3=[tx-.21*sign,(high+low)/2-1.28,z+u+.84];
      tri(a,p,q,tip,color);tri(a,q,p,tip,color,.91);
    };
    if(j%5===0 && Math.abs(j)!==5){
      a.prim(UNIT.cyl,tx,low-.31,z+u,.055,.68,.055,timber);
      a.prim(UNIT.ico1,tx,low-1.05,z+u,.623,.862,.623,glass);
      for(const t of [-1,1])a.prim(UNIT.cyl,tx,low-1.05+t*.379,z+u,.47,.135,.47,brass);
    }
    if (Math.abs(Math.abs(j+.5)-5)>1) flag(j%2?cloth:trim);
  }
  for(const s of [-1,1]) {
    const off=s*6.25,y=height(off);
    const a=line??w.acc(tx,z+off);
    a.prim(UNIT.cyl,tx,y-.4,z+off,.072,.86,.072,brass);
    standard(a,tx,y-.78,z+off,-sign*Math.PI/2,1.59,cloth);
  }
}

/** A gilt compass rose surrounds each pole, with the long tip pointing north. */
export function waystone(a: GeoAcc,x:number,y:number,z:number) {
  for (const [dy,r,h,c] of [[.124,.419,.25,0x716256],[.257,.365,.102,brass],[.4,.224,.26,timber],[.56,.246,.065,gold],
    [8.21,.238,.31,brass],[8.42,.34,.123,timber],[8.53,.296,.104,gold],[9.24,.287,.099,brass]]) {
    a.prim(UNIT.cyl,x,y+dy,z,2*r,h,2*r,c);
  }
  a.prim(UNIT.cyl,x,y+8.883,z,.463,.621,.463,glass);
  a.prim(UNIT.cone,x,y+9.58,z,.684,.69,.684,gold);
  for(let j=0;j<8;j++){
    const angle=j*Math.PI/4, point=(u:number,v:number,h:number):V3=>[x+Math.sin(angle)*u+Math.cos(angle)*v,y+h,z-Math.cos(angle)*u+Math.sin(angle)*v];
    const length=j===0?1.98:j%2===0?1.58:1.01;
    const tip=point(length,0,.052),base=point(.38,0,.064);
    tri(a,base,point(.65,.194,.03),tip,gold);
    tri(a,base,tip,point(.65,-.194,.03),brass);
    if(j%2===0) {
      const [x1,y1,z1]=point(.218,0,8.89);
      a.box(x1,y1,z1,.045,.67,.045,timber);
    }
  }
}
