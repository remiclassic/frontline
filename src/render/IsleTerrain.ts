import * as THREE from 'three/webgpu';
import { mulberry32, TAU } from '../core/math';
import { GeoAcc, UNIT } from '../world/Geo';
import type { MapDef } from '../world/MapDef';
import { region, type Region } from './Atmosphere';
import { quad, transformSince, tri, type V3 } from './creatures/Sculpt';
import { landmark } from './IsleLandmarks';

type Landmark = Parameters<typeof landmark>[1];
type Random = () => number;

// Basalt, sunlit fracture, turf, trees, light in the stone.
const strata: Record<Region, number[]> = {
  meadow: [0x46415c, 0x92796d, 0xa8cb4f, 0x205946, 0x45ffde],
  forest: [0x343658, 0x72697d, 0x76c567, 0x144348, 0xa8ff69],
  marsh:  [0x35254c, 0x705681, 0x468b80, 0x173344, 0x59eaff],
  frost:  [0x344971, 0x77afc2, 0xd7faff, 0x204459, 0x69edff],
  sea:    [0x41415a, 0xac8670, 0x8dc665, 0x197061, 0x44fff4],
  sand:   [0x783e48, 0xd77d44, 0xffcb6c, 0x80502f, 0xffbf43],
  cinder: [0x332639, 0x874444, 0xc56132, 0x302939, 0xff5512],
  city:   [0x353649, 0x736779, 0xadb360, 0x273d47, 0xffb546],
};

/** Each top has its own outline. The rock shears towards an off-centre
 * keel and splits into smaller blades under the shelf. Local +Z faces in. */
function shelf(a:GeoAcc, rng:Random, area:Region, depth:number, detailed:boolean, rugged:boolean, feature?:Landmark) {
  const [basalt,stone,grass,tree,accent] = strata[area];
  const dry = area==='sand'||area==='cinder';
  const n = detailed ? 24 : 14, lean = (rng()-.5)*1.19;
  const turf:V3[]=[], rim:V3[]=[], flank:V3[]=[], base:V3[]=[];
  const point:V3=[lean,-depth,-.08];
  for(let i=0;i<n;i++){
    const t=TAU*i/n, r=.8+rng()*.31+.11*Math.sin(3*t);
    const x=r*Math.sin(t), z=r*Math.cos(t)*.49;
    const y=.024+rng()*.072+.06*Math.cos(t*3), h=.14+rng()*.19;
    turf.push([x,y,z]);
    rim.push([x*1.026,y-.019-rng()*.055,z*1.026]);
    flank.push([x*(.69+rng()*.32)+lean*h,-h*depth,z*.9]);
    base.push([x*(.29+rng()*.32)+lean*.61,-depth*(.39+rng()*.42),z*.53]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    tri(a,[0,.054,0],turf[i],turf[j],grass,.79+rng()*.26);
    quad(a,turf[i],rim[i],rim[j],turf[j],grass);
    tri(a,base[i],point,base[j],basalt,.52);
    if (!detailed || i>n/4 && i<n*.75) {
      quad(a,rim[i],flank[i],flank[j],rim[j],rng()<.65?stone:basalt);
      tri(a,flank[i],base[i],base[j],basalt,.7+rng()*.44);
      tri(a,flank[i],base[j],flank[j],rng()<.32?stone:basalt,.69);
      continue;
    }
    // Staggered, cleaved slabs split off along a common fault. Keep a
    // darker face under each ledge and inset small veins of glowing ore.
    const p=rim[i], q=rim[j], v=base[i], w=base[j];
    const k=rng(), scale=.63+k*.73;
    const tip:V3=[v[0]+lean*.16, v[1]*scale, v[2]+.07];
    const end:V3=[tip[0]+(q[0]-p[0])*(.16+rng()*.5),tip[1]+rng()*.14,tip[2]-.04];
    const edge:V3=[p[0]*(1-k)+q[0]*k+lean*.09,-depth*(.06+k*.33),p[2]*(1-k)+q[2]*k+.045];
    tri(a,p,edge,q,k<.29?basalt:stone,.54+rng()*.57);
    tri(a,p,tip,edge,basalt,.67+rng()*.58);
    const ore=i%4===0;
    const b:V3=ore ? [edge[0]*.88+q[0]*.12,edge[1]*.88+q[1]*.12,edge[2]*.88+q[2]*.12] : edge;
    tri(a,b,end,q, k<.52 ? stone : basalt,.62+rng()*.43);
    if(ore)tri(a,edge,end,b,accent,2.6);
    tri(a,edge,tip,end,basalt,.58);
    quad(a,v,tip,p,flank[i],basalt);
    quad(a,q,end,w,flank[j],basalt);
    quad(a,w,end,tip,v,basalt);
  }
  if(feature) {
    const start=a.vertexCount;
    landmark(a,feature,accent);
    if(rugged && feature==='keep') {
      // A wall and a cluster of lower roofs give scale to the four tall
      // turrets. Bury the foundations in the uneven crown of the island.
      const wall=area==='sea' ? 0xd9c2a6 : 0xab9884;
      const slate=area==='city' ? 0x414765 : 0x72302a;
      a.box(.052,.01,.115,.81,.176,.076,wall)
        .box(.052,.105,.115,.83,.025,.089,stone);
      for(const x of [-.335,-.266,.274,.367,.432]){
        const h=.133+.038*Math.sin(x*39);
        a.box(x,h*.5-.05,.05,.091,h+.1,.124,wall)
          .prim(UNIT.prism,x,h+.024,.05,.106,.055,.14,slate);
      }
    }
    const scale=rugged && detailed ? 1.14 : 1;
    transformSince(a,start,new THREE.Matrix4().makeScale(scale,scale,scale).setPosition(-.1,.116,.065));
  }
  // Tree height and density give a scale cue across the intervening void.
  const count=detailed ? 21 : 12;
  const clearing=feature==='abbey' || rugged && feature==='keep' ? .5 : .29;
  for(let i=0;i<count;i++){
    const x=(i/count-.5)*1.49+rng()*.075, z=rng()*.17+.035;
    if(feature && Math.abs(x+.1)<clearing) continue;
    const h=(.16+rng()**2*.38)*(1.12-Math.abs(x)*.47)*(rugged ? .69 : 1);
    if(dry) {
      if (rugged) {
        // The dry shelves carry split columns instead of conifers.
        const lean=.17*Math.sin(12*x);
        a.box(x,h*.36,z,.089,h,.084,tree,0,x,lean)
          .prim(UNIT.cone4,x-lean*h*.5,h*.93,z,.116,h*.36,.111,stone,0,x+.74,lean);
      } else a.prim(UNIT.ico,x,h*.36,z,.13,h,.12,tree,0,.4,-.24);
    } else {
      const yaw=rng();
      a.prim(UNIT.cone4,x,h*.43,z,h*.49,h,h*.46,tree,0,yaw);
      if (detailed) {
        const crown=area==='frost'?0x91babb:tree;
        a.prim(UNIT.cone4,x,h*.69,z,h*.44,h*.68,h*.45,crown,0,yaw+.53);
        a.prim(UNIT.cone4,x,h*.95,z,h*.31,h*.58,h*.33,crown,0,yaw);
      }
    }
  }
  return turf[2];
}

/** Broken rock, cut flat on one end. Two offset tips give each chip a
 * different lean without uploading an instance transform every frame. */
function fragment(a:GeoAcc,rng:Random,x:number,y:number,z:number,size:number,rock:number) {
  const skew=rng()*1.5-.75, height=.29+rng()*.97;
  const top:V3=[x+skew*size*.58,y+size*height*.51,z];
  const end:V3=[x-skew*size*.57,y-size*height*.77,z];
  const ring:V3[]=[];
  for(let i=0;i<5;i++){
    const t=i*TAU/5, w=(.29+rng()*.42)*size;
    ring.push([x+w*Math.sin(t),y+size*(rng()*.19-skew*Math.sin(t)*.34),z+w*Math.cos(t)]);
  }
  for(let i=0;i<5;i++){
    const p=ring[i],q=ring[(i+1)%5];
    tri(a,top,p,q,rock);
    tri(a,end,q,p,rock,.68);
  }
}

// A smaller satellite, a distant bank and a curved wake of loose stones
// break up each silhouette. Bearings are clockwise from the northern road.
// Keep an opening over Warcamp's sunset pass at -40 degrees.
const groups = [
  // bearing, range, height, half width, rock depth, pitch, bank, wake direction
  [  0, 632, 302, 116, .78, .33, -.05, -1],
  [ 65, 530, 360,  74, 1.7,-.21,  .42,  1],
  [105, 735, 280, 147, .54, .43,  .09, -1],
  [183, 560, 261,  82, 1.1, .19, -.25,  1],
  [251, 715, 386, 149, .94, .36,  .09,  1],
  [305, 570, 224,  54, 1.3, .03, -.43, -1],
];

export interface IsleAnchor { x:number; y:number; z:number; width:number; depth:number; phase:number; speed:number; amp:number }

/** One opaque batch and a second, small set of tapering strips for spray.
 * Give every vertex of an island the same motion, including its falls. */
export function buildIsles(map:MapDef) {
  let seed=map.terrain.seed;
  for(const c of map.id) seed=Math.imul(seed,31)+c.charCodeAt(0);
  const rng=mulberry32(seed), shape=mulberry32(seed+173), area=region(map,map.weather.precip);
  const [rock,stone,,,accent]=strata[area];
  const a=new GeoAcc(), motion:number[]=[];
  const kingsfall=map.id==='kingsfall';
  const rugged=!kingsfall && map.id!=='warcamp' && map.id!=='frostfall';
  const centers:IsleAnchor[]=[], satellites:IsleAnchor[]=[];
  const spray=new GeoAcc(), flow:number[]=[], sway:number[]=[];
  const rotation=map.id==='valley'?98:map.id==='warcamp'?25:map.id==='frost'?109:360*rng();
  const dry=area==='sand'||area==='cinder';
  const signature:Landmark=area==='frost'||area==='cinder'?'spire':
    area==='marsh'||area==='sand'||area==='forest'?'gate':'keep';
  const features:(Landmark|undefined)[]=[signature,undefined,'gate',undefined,'spire',undefined];
  const tag=(target:number[], batch:GeoAcc, phase:number, speed:number, amp:number)=>{
    while(target.length<batch.pos.length)target.push(phase,speed,amp);
  };
  const frame=new THREE.Matrix4();
  function island(angle:number,r:number,y:number,w:number,d:number,pitch:number,roll:number,
    detailed:boolean, feature?:Landmark, waterfall=false){
    const first=a.vertexCount;
    // Local detail changes must not move the other islands or their trails.
    const lip=shelf(a,mulberry32(shape()*0x100000000),area,d,detailed,rugged,feature);
    frame.makeRotationFromEuler(new THREE.Euler(pitch,-angle,roll,'YXZ'))
      .scale(new THREE.Vector3(w,w,w)).setPosition(Math.sin(angle)*r,y,-Math.cos(angle)*r);
    transformSince(a,first,frame);
    const phase=shape()*TAU, speed=.08+shape()*.08, amp=detailed?3.4:5.1;
    if(r<1000 && y<700){
      const {x,z}=new THREE.Vector3().setFromMatrixPosition(frame);
      (detailed?centers:satellites).push({x,y,z,width:w,depth:d*w,phase,speed,amp});
    }
    tag(motion,a,phase,speed,amp);
    const front=Math.cos(angle), side=Math.sin(angle);
    // Wind pushes fine veils across the lower cliffs. They share the same
    // draw and UVs as the streams, with a separate opacity profile.
    if(detailed){
      for(let i=0;i<3;i++){
        const dx=(i===1?-.69:.58)*w, length=w*(1.1-i*.17);
        const center=y-w*d*(.42+i*.29), thickness=w*(.23-i*.052);
        const point=(u:number,v:number):V3=>{
          const x=dx+u*length, z=r-w*.68;
          return [side*z+front*x,center+thickness*v,side*x-front*z];
        };
        const p=point(-1,1), q=point(-1,-1), l=point(1,-1), b=point(1,1);
        tri(spray,p,q,l,0xffffff); tri(spray,p,l,b,0xffffff);
        flow.push(0,0,1,0,1,1,1,1,1,0,0,1,1,1,1,1,0,1);
      }
      tag(sway,spray,phase,speed,amp);
    }
    if(!waterfall)return;
    // Sample the actual lip after banking. Gravity stays vertical even on
    // a tilted shelf. Split the sheet into fine streamers as it evaporates.
    const start=new THREE.Vector3(...lip).applyMatrix4(frame);
    for(let j=0;j<5;j++){
      const width=(j===0?.039:.008+shape()*.014)*w;
      const offset=j===0?0:(j-2.5)*w*.037;
      const height=w*(.99+shape()*.68);
      const sample=(t:number,u:number):V3=>{
        const out=w*(.007+.21*Math.sqrt(t)), x=offset+u*width*(1-.61*t)+w*.13*t*t;
        return [start.x+front*x-side*out,start.y-t*height,start.z+side*x+front*out];
      };
      for(let k=0;k<8;k++){
        const t=k/8, next=(k+1)/8;
        const p=sample(t,-1), q=sample(t,1), l=sample(next,-1), b=sample(next,1);
        const tint=dry?accent:j===0?0x75def2:0xe1faff;
        tri(spray,p,l,b,tint); tri(spray,p,b,q,tint);
        flow.push(0,t,0,0,next,0,1,next,0,0,t,0,1,next,0,1,t,0);
      }
    }
    tag(sway,spray,phase,speed,amp);
  }
  const wakes:number[][]=[];
  for(const [i,[bearing,range,h,w,d,pitch,bank,dir]] of groups.entries()){
    const offset=i===0?0:(rng()-.5)*21;
    // Raise the western spur above the full solar disc as seen from the gate.
    const pass=map.id==='warcamp' && i===5;
    // The Pilgrim road faces east. Keep the waterfall on its left shoulder
    // and the linked abbey just right of the gate, clear of the sun.
    const abbey=kingsfall && i===3, cascade=kingsfall && i===2;
    // Leave an open saddle above the high ward and market clock.
    const direction=map.id==='valley' && i===0 ? 75 : abbey ? 99 : cascade ? 43 : rotation+bearing+offset;
    const angle=(pass ? -23 : direction)*TAU/360;
    const y=(pass ? 308 : abbey ? 286 : h)+(rng()-.5)*29;
    if (abbey || cascade) {
      island(angle,range,y,w,d,.06,abbey ? -.025 : .035,true,abbey ? 'abbey' : 'keep',cascade);
    } else island(angle,range,y,w,d,pitch,bank,true,features[i],i%2===0);
    island(angle+dir*(.28+rng()*.072),range+78,y+(i%2===0 ? -44 : abbey ? -3 : 50),w*.32,
      .58+rng()*1.1,pitch*.5,-bank*1.8,false);
    // Keep consuming the same seeded layout when the far shelf is
    // hand-placed, so the rest of the skyline keeps its bearings.
    if(i!==5) {
      const rear=[angle-dir*(.29+rng()*.25),1080+rng()*130,431+rng()*420,
        99+rng()*102,.43+rng()*.78,.23+rng()*.34,(rng()-.5)*.38] as const;
      if(abbey) island(68*TAU/360,1060,578,109,.55,.05,.035,false,'keep');
      else island(...rear,false);
    }
    wakes.push([angle,range,y,w,dir]);
  }
  // A high outcrop comes into view when looking up from the valley floor.
  // Smaller shards climb towards it, above the ordinary horizon silhouettes.
  const high=(rotation+137)*TAU/360;
  island(high,507,828,204,.97,-.19,-.34,true);
  wakes.push([high,507,828,204,-1]);
  // Pack the largest pieces first. Lower detail retains the silhouettes
  // and a few rocks tracing each arc without a separate buffer or rebuild.
  const chips:V3[]=[];
  for(const [angle,range,y,w,dir] of wakes){
    const rise=129+rng()*210;
    for(let j=0;j<42;j++){
      const t=(j+rng())/42, theta=angle+dir*(.04+t*.84+(rng()-.5)*.095);
      const r=range+145*t+(rng()-.5)*141, lift=y-w*.7+Math.pow(t,1.6)*rise+(rng()-.5)*w*.64;
      // A gap in the wake leaves the morning light behind the mooring.
      if (kingsfall && theta>1.83 && theta<2.54 && j%5!==0) continue;
      chips.push([theta,lift,r]);
    }
  }
  let core=0;
  for(let pass=0;pass<2;pass++){
    for(const [i,[theta,lift,r]] of chips.entries()){
      const large=i%4===0;
      if(large!==(pass===0))continue;
      const size=(large?13+rng()**2*23:2.5+rng()**2*15)*(rugged ? .6 : 1);
      fragment(a,shape,Math.sin(theta)*r,lift,-Math.cos(theta)*r,size,i%3?rock:stone);
      tag(motion,a,rng()*TAU,.14+rng()*.24,3+rng()*7);
    }
    if(pass===0)core=a.vertexCount;
  }
  const earth=a.build(), falls=spray.build();
  earth.setAttribute('drift',new THREE.Float32BufferAttribute(motion,3));
  falls.setAttribute('drift',new THREE.Float32BufferAttribute(sway,3));
  falls.setAttribute('flow',new THREE.Float32BufferAttribute(flow,3));
  return {earth,falls,core,centers,satellites};
}
