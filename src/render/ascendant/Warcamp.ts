import * as THREE from 'three/webgpu';
import { clamp, hash2, mulberry32, polyDist, smoothstep, vnoise } from '../../core/math';
import { CAMP_MAP, type Workshop } from '../../warcamp/Settlement';
import { GeoAcc, UNIT } from '../../world/Geo';
import { mix, ring, shade, tri, type V3 } from '../creatures/Sculpt';
import { path, walkingCompany } from '../TrainingResidents';
import { campBuildings } from './CampBuildings';
import { westernMesh } from './WesternTowns';

// Metres in the playable valley, before Western's vertical exaggeration.
export const campMetre=.016;
export const campFloor=4;
const edge=(x:number,z:number)=>Math.hypot((x/98)**2,(z/74)**2);
export function campCut(x:number,z:number){
  return smoothstep(1.04,.65,edge(x,z));
}

// The royal stair and plateau have the same grade as world/Layout. The
// mountain slopes outside the palisade taper into Valen's lower resolution mesh.
function grade(x:number,z:number){
  const stair=clamp((-z-10)/7.5,0,1)*smoothstep(10,7.5,Math.abs(x))*smoothstep(-42.5,-35,z);
  const rim=edge(x,z);
  const ridge=smoothstep(-44,-63,z)*(6+12*vnoise(x*.05,z*.06,48));
  const hill=smoothstep(.49,.88,rim)*(1.5+6*vnoise(x*.066,z*.066,33)+ridge);
  return campFloor+3.75*stair+hill-(hill+11)*smoothstep(.89,1.21,rim);
}

function valleyFloor(a:GeoAcc,compact:boolean){
  const {roads,palette}=CAMP_MAP;
  const rnd=mulberry32(614);
  const face=(p:V3,q:V3,r:V3)=>{
    const x=(p[0]+q[0]+r[0])/3,z=(p[2]+q[2]+r[2])/3;
    const d=polyDist(roads,x,z);
    const grass=mix(palette.grassA!,palette.grassB!,vnoise(x*.145,z*.145,22));
    const plaza=Math.min(Math.hypot(x+8,z)-4.6,Math.hypot(x*.74,z+6)-6.1);
    const wear=Math.min(d-(Math.abs(x)<4?3.7:1.75),plaza);
    const dirt=mix(palette.dirtDark!,palette.dirt!,.23+.76*vnoise(x*.35,z*.35,84));
    const ground=mix(dirt,grass,smoothstep(-.6,1.25,wear+rnd()-.5));
    const frost=smoothstep(.65,1.08,edge(x,z)) * smoothstep(-45,12,x);
    tri(a,p,q,r,mix(ground,0xbac7cd,frost),.87+.21*rnd());
  };
  const step=compact?2.3:1.55;
  let last:V3[]=[];
  for(let j=0;j<=Math.ceil(174/step);j++){
    const row:V3[]=[];
    for(let i=0;i<=Math.ceil(228/step);i++){
      const x=-114+(i+rnd()*.47)*step,z=-87+(j+rnd()*.47)*step;
      const v:V3=[x,grade(x,z),z];
      if(i&&j&&edge(x,z)<1.37){
        face(last[i-1],row[i-1],v);
        face(last[i-1],v,last[i]);
      }
      row.push(v);
    }
    last=row;
  }
}

function gardens(a:GeoAcc,compact:boolean):Workshop['plant']{
  const rnd=mulberry32(452);
  const plant:Workshop['plant']=(type,x,y,z,s,sy,rot)=>{
    const green=mix(0x1e532a,0x70912e,rnd());
    if(type==='fir'||type==='pine'){
      const h=s*sy*(type==='fir'?7.3:8.2);
      a.box(x,y+h*.23,z,s*.46,h*.52,s*.46,0x683b1e,0,rot);
      for(let k=0;k<3;k++){
        const r=h*(.275-k*.044);
        const base=ring('y',[x,y+h*(.17+k*.19),z],r,r,6,{rot:rot+k*.32,jitter:.22,seed:x+k});
        const top:V3=[x,y+h*(.62+k*.19),z];
        for(let j=0;j<base.length;j++)tri(a,base[(j+1)%base.length],base[j],top,shade(green,.72+.17*k));
      }
    }else if(type==='wisteria'){
      a.box(x,y+1.7*s,z,.57*s,3.64*s,.55*s,0x613221,0,rot);
      for(let i=0;i<9;i++)a.prim(UNIT.ico,x+s*1.55*Math.cos(i*2.4),y+s*(3.3+1.73*rnd()),z+s*1.61*Math.sin(i*2.4),
        2.75*s,2.26*s,2.73*s,mix(0x944e9c,0xf5a3cb,rnd()),0,i);
    }else{
      const r=s*(type==='flower'?.19:type==='fern'?.55:1.29);
      a.prim(UNIT.ico,x,y+.29*r,z,r,r*sy,r,type==='flower'?0xffb933:green,0,rot);
    }
  };
  // A belt of hemlock below the pass, between the viaduct and Frostline.
  for(let i=0;i<132;i++){
    const x=rnd()*139-69,z=-46-rnd()*23;
    if(edge(x,z)>.99||polyDist(CAMP_MAP.roads,x,z)<3.4)continue;
    plant('fir',x,grade(x,z)-1,z,.85+1.53*rnd(),1,6*rnd(),1,1,1);
  }
  // Leave the gate approaches and the sightline down the avenue open.
  for(let i=0;i<(compact?320:530);i++){
    const x=rnd()*194-97,z=rnd()*146-73;
    const d=edge(x,z);
    if(d<.45||d>.99||polyDist(CAMP_MAP.roads,x,z)<4.4||z>0&&Math.abs(x)<18)continue;
    const y=grade(x,z);
    if(rnd()<.28){
      const r=1+rnd()*3;
      a.prim(UNIT.ico,x,y,z,r,r*.93,r*1.39,0x8c8876,rnd(),rnd());
    }else plant('fir',x,y-.45,z,.54+1.2*rnd(),1,6*rnd(),1,1,1);
  }
  for(let i=0;i<(compact?670:1440);i++){
    const x=rnd()*128-64,z=rnd()*87-44;
    if(polyDist(CAMP_MAP.roads,x,z)<2.72||Math.hypot(x+8,z)<5.63||Math.abs(x)<3.84)continue;
    const h=.15+rnd()*.36,y=grade(x,z)-.025;
    for(let k=-1;k<=1;k++){
      const u=x+k*.08;
      tri(a,[u-.084,y,z],[u+.062,y,z+.03],[u+k*.25,y+h*rnd()+.12,z],k?0x6d9129:0xbcc049);
    }
    if(hash2(i,1,36)>.8)a.prim(UNIT.ico,x,y+h,z,.19,.14,.19,i%2?0xffde68:0xfff3da);
  }
  return plant;
}

function campFires(root:THREE.Group,fires:ReturnType<typeof campBuildings>){
  const a=new GeoAcc();
  for(let j=0;j<8;j++){
    const theta=2.4*j,r=.39*Math.sqrt(j/8),h=1.47-1.68*r;
    a.prim(UNIT.cone,r*Math.cos(theta),h*.43,r*Math.sin(theta),.42,h,.39,
      j%2?0xffab1f:0xff6013,.18*Math.cos(theta),0,.17*Math.sin(theta));
  }
  a.prim(UNIT.ico,0,.22,0,.93,.55,.91,0xffed7b);
  const flames=new THREE.InstancedMesh(a.build(),new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),fires.length);
  flames.name='Hearth and stair braziers';
  root.add(flames);
  const pose=new THREE.Matrix4();
  return (t:number)=>{
    fires.forEach(({x,y,z},i)=>{
      const pulse=.86+.15*Math.sin(7*t+i)+.08*Math.sin(13*t+i*2);
      const s=z===0?1:.83;
      pose.makeScale(s,s*pulse,s).setPosition(x,y-.28,z);
      flames.setMatrixAt(i,pose);
    });
    flames.instanceMatrix.needsUpdate=true;
  };
}

// The same small articulated figures as the training map. These are
// illustrative patrols only. They never advance the player's camp clock.
function patrols(root:THREE.Group,material:THREE.Material){
  const cast=new THREE.Group();
  root.add(cast);
  cast.position.y=campFloor;
  const post=(x:number,y:number,z:number,yaw:number)=>(t:number,actor:THREE.Group)=>{
    actor.position.set(x,y,z);
    actor.rotation.y=yaw+.14*Math.sin(.91*t+x);
    return {distance:0,moving:0};
  };
  const walkers=walkingCompany(cast,material,'Warcamp residents',1.92,[
    ['fox',post(3.1,0,23.5,2.55)],
    ['stag',post(-3.07,3.8,-18.65,2.91)],['fox',post(3.07,3.8,-18.65,3.37)],
    ['rabbit',post(-3.48,0,-9.05,2.75)],['beaver',post(3.48,0,-9.05,3.53)],
    ['owl',post(5.28,0,4.65,.04)],
    ['fox',path([[-2.3,28],[-2.3,-5.5]],1.44,13)],
    ['rabbit',path([[1.35,7.4],[1.35,18.5],[10.9,18.5]],1.62,4.2)],
    ['beaver',path([[-14,-6.6],[-6.4,-6.6],[-4.8,-4.8]],1.23,5)],
    ['stag',path([[14,-6.1],[9,-5.8],[3.3,-5]],1.37,2.2)],
  ]);
  // Moving feet use the cast's contact shadows. The terrain shadow is cached.
  cast.traverse(o=>{o.castShadow=false});
  return {cast,...walkers};
}

// Keep a single building mesh. At chart scale a tile or cobble covers
// less than a pixel. Draw the largest faces first and add detail in place.
function masonry(a:GeoAcc,material:THREE.Material){
  const mesh=westernMesh(a,material);
  const geo=mesh.geometry;
  const p=geo.attributes.position;
  const u=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3();
  const bands:number[][]=[[],[],[]];
  for(let i=0;i<p.count;i+=3){
    u.fromBufferAttribute(p,i);
    v.fromBufferAttribute(p,i+1).sub(u);
    w.fromBufferAttribute(p,i+2).sub(u);
    const area=v.cross(w).lengthSq();
    bands[area>1?0:area>.003?1:2].push(i,i+1,i+2);
  }
  const index=new Uint32Array(p.count);
  let offset=0;
  const ends=bands.map(b=>{index.set(b,offset);return offset+=b.length});
  geo.setIndex(new THREE.BufferAttribute(index,1));
  return {mesh,ends};
}

export function buildCamp(material:THREE.Material,compact:boolean){
  const ground=new GeoAcc(),buildings=new GeoAcc();
  valleyFloor(ground,compact);
  const trim=new THREE.Group();
  const lights=campBuildings(trim,grade,gardens(ground,compact),buildings);
  const burn=campFires(trim,lights);
  const company=patrols(trim,material);
  const {mesh,ends}=masonry(buildings,material);
  mesh.name='warcamp';
  const terrain=westernMesh(ground,material);
  terrain.name='High valley';
  mesh.add(terrain,trim);
  const sails=trim.getObjectByName('Flax sails');
  function update(t:number,pixels:number){
    mesh.geometry.setDrawRange(0,ends[pixels<.44?0:pixels<1.75?1:2]);
    trim.visible=pixels>.41;
    company.cast.visible=pixels>2.4;
    if(company.cast.visible)company.update(t);
    if(trim.visible)burn(t);
    if(sails)sails.rotation.z=.483+t*sails.userData.spinSpeed;
  }
  return {mesh,update,dispose:company.dispose};
}
