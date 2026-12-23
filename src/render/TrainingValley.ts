import * as THREE from 'three/webgpu';
import { clamp, hash2, mulberry32, smoothstep, vnoise } from '../core/math';
import type { Drill } from '../core/Training';
import { GeoAcc, UNIT } from '../world/Geo';
import { venueMat } from './Look';
import {botanical} from '../world/Botanical';
import {botanicalMaterial} from '../world/BotanicalMaterial';
import {sculptedFields} from '../world/BotanicalProfiles';
import { treeModel, type Species } from '../world/Forest';
import { tri } from './creatures/Sculpt';

export type District = Drill['group'];
// Ground centre, rotation about Y, clearing radius and label offset toward the camera.
export const grounds: Record<District, [number,number,number,number,number]> = {
  Squad: [-33,-25,.29,13,10], Roles: [0,-29,-.14,14,10], Medical: [30,-23,-.28,12,9],
  Tools: [-33,13,.36,12,10], Basics: [-2,-3,-.04,14.2,13],
  Vehicles: [25,18,0,12,10], Logistics: [-8,31,-.24,13,10],
};

const roads = [
  [[-32,-24],[-25,-18],[-18,-11],[-17,0],[-19,7],[-26,14],[-32,17]],
  [[-31,-23],[-26,-18],[-16,-19],[-10,-21],[-6,-21],[0,-21],[14,-17],[23,-17],[30,-21]],
  [[0,-24],[-1,-14]],
  [[30,-18],[25,-12],[19,-9],[14,-3],[11,-3]],
  [[18,-7],[28,-4],[38,-6],[57,-6],[70,-14]],
  [[-32,17],[-23,20],[-20,23],[-17,21],[-12,19],[-6,14],[-2,10],[4,8],[7,9],[13,14],[15,20],[8,26],[3,27],[-5,31]],
  [[-28,18],[-22,27],[-20,33],[-11,39],[-4,40],[4,36],[6,30],[3,27]],
  [[-13,38],[-19,41],[-24,51],[-32,54]],
  [[-16,1],[-10,11],[-6,14]],
  [[13,14],[16,11],[18,8],[16,1],[12,-2]],
  [[15,20],[22,24],[28,23]],
  [[-22,-16],[-20,-4],[-18,-1]],
];
const lanes = roads.flatMap(line => line.slice(1).map(([x,z],i) => {
  const [u,v]=line[i],dx=x-u,dz=z-v;
  return {u,v,dx,dz,len:dx*dx+dz*dz};
}));
function distanceToRoad(x:number,z:number) {
  let d=1000;
  for(const {u,v,dx,dz,len} of lanes) {
    const a=x-u,b=z-v, k=clamp((a*dx+b*dz)/len,0,1);
    d=Math.min(d,(a-dx*k)**2+(b-dz*k)**2);
  }
  return Math.sqrt(d);
}

// A narrow stream runs under the bridge and opens out into the landing basin.
function bank(z:number) {
  return 42 + 2.6*Math.sin(z*.23) - 13*smoothstep(0,18,z) - 12*smoothstep(25,41,z)
    + 1.8*(vnoise(z*.22,0,12)-.5);
}
function farBank(z:number) {return 52+2*Math.sin(z*.36)+21*smoothstep(-2,18,z)}
function shore(x:number,z:number) {return Math.max(bank(z)-x,x-farBank(z))}
function edge(x:number,z:number) {
  return Math.max((-z-36)*.95,Math.abs(x)-44,(z-44)*.55,0);
}
function ground(x:number,z:number) {
  const slope=edge(x,z);
  const hill=smoothstep(0,16,slope)*(5+vnoise(x/15,z/12,44)*11);
  const s=shore(x,z);
  return s<0 ? Math.max(-3,s*.91) : hill*smoothstep(1,6,s);
}

const palette = {
  pine:0x526f36, sun:0x9da843, meadow:0x799539, shade:0x466532,
  dirt:0xcfa167, dust:0xe2bd7c, sand:0xd2bf83,
};
const clearings=Object.values(grounds);
function clearing(x:number,z:number) {
  let distance=100;
  for(const [u,v,,r] of clearings)distance=Math.min(distance,Math.hypot(x-u,z-v)-r);
  return distance;
}

/** Indexed, unevenly painted terrain. Keep the floor level along the paths and inside each yard. */
function terrain() {
  const pos:number[]=[], col:number[]=[], index:number[]=[];
  const c=new THREE.Color(), mix=new THREE.Color();
  const w=180, h=164, step=.86;
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++) {
    const x=(i-w/2)*step, z=(j-h/2)*step;
    const noise=vnoise(x*.37,z*.37,7)-.5, s=shore(x,z);
    const drift=vnoise(.117*x,.117*z,5), lane=distanceToRoad(x,z)+noise*.75;
    const d=clearing(x,z);
    c.set(palette.pine).lerp(mix.set(palette.sun),.24+.76*drift)
      .lerp(mix.set(palette.meadow),vnoise(.24*x,.24*z,31)*.55)
      .lerp(mix.set(palette.shade),smoothstep(3,12,d)*.47)
      .lerp(mix.set(palette.dirt),.78*(1-smoothstep(-3.2,0,d+noise*2)))
      .lerp(mix.set(palette.dirt),1-smoothstep(1.5,2.85,lane))
      .lerp(mix.set(palette.dust),1-smoothstep(.25,1.85,lane))
      .lerp(mix.set(palette.sand),1-smoothstep(.45,2.25,s+noise));
    c.multiplyScalar(1+noise*.17+(hash2(i,j,14)-.5)*.11);
    pos.push(x,ground(x,z)-.028,z); col.push(c.r,c.g,c.b);
    if(i<w&&j<h){
      const n=j*(w+1)+i;
      index.push(n,n+w+1,n+1,n+1,n+w+1,n+w+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.computeVertexNormals();
  return g;
}

function bridge(a:GeoAcc) {
  const z=-6, level=(x:number)=>.19+1.75*Math.sin((x-37)*Math.PI/20);
  for(let i=0;i<25;i++){
    const x=37.4+i*.8, y=level(x), angle=Math.atan((level(x+.4)-level(x-.4))/.8);
    a.box(x,y,z,.78,.29,4.8,i%3===0?0xb57241:0xce9054,0,0,angle);
    for (const sign of [-1,1]) {
      const v=z+2.04*sign;
      for(const k of [-.38,1.54])a.box(x,y+k,v,.84,.3,.3,0x794322,0,0,angle);
      if(i%4===0) {
        a.box(x,y+.64,v,.44,2.45,.44,0x5a3426);
        a.box(x,y+1.87,v,.54,.25,.54,0xe5ac50);
      }
    }
  }
}

function brook(root:THREE.Group) {
  const a=new GeoAcc(), ripples=new GeoAcc(), random=mulberry32(148);
  for(let z=-70;z<70;z+=2)for(let x=7;x<77;x+=2){
    const depth=-shore(x,z);
    if(depth < -4)continue;
    const t=hash2(x,z,47);
    tri(a,[x,0,z],[x,0,z+2],[x+2,0,z],0xffffff,.95+t*.08);
    tri(a,[x+2,0,z],[x,0,z+2],[x+2,0,z+2],0xffffff,.99+t*.09);
    if(depth>.6 && random()<(depth<3?.9:.25)){
      const u=x+random(),v=z+random();
      ripples.box(u,.04,v,.2+random()*1.34,.024,.04+random()*.13,random()<.4?0xcbfff1:0x6ec8cc,0,random()*.24);
    }
  }
  // Blend along the actual bank while retaining the gentle facets of the surface.
  const geo=a.build(), {position,color}=geo.attributes;
  const tint=new THREE.Color(), turquoise=new THREE.Color(0x249798), deep=new THREE.Color(0x166d89);
  for(let i=0;i<position.count;i++){
    const depth=-shore(position.getX(i),position.getZ(i));
    tint.setHex(0x79d1b6).lerp(turquoise,smoothstep(0,4.8,depth))
      .lerp(deep,smoothstep(3.1,12,depth)).multiplyScalar(color.getX(i));
    color.setXYZ(i,tint.r,tint.g,tint.b);
  }
  const water=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32}));
  water.position.y=-.6;
  water.receiveShadow=true;
  const foam=new THREE.Mesh(ripples.build(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72}));
  water.add(foam);
  root.add(water);
  return (t:number)=>{
    foam.position.set(.42*Math.sin(t*.86),0,1.2*Math.sin(.72*t));
    foam.material.opacity=.64+.19*Math.sin(t*2);
  };
}

export function trainingValley(root:THREE.Group, compact:boolean) {
  const floor=new THREE.Mesh(terrain(),venueMat);
  floor.receiveShadow=true;
  root.add(floor);
  const current=brook(root);
  const random=mulberry32(93247), details=new GeoAcc();
  bridge(details);
  const rock=(x:number,z:number,size:number)=>{
    const tone=random()>.55?0x908776:0x766e61;
    details.prim(UNIT.ico1,x,Math.max(-.82,ground(x,z))-.21,z,size*1.28,size*(.8+random()*.64),size,tone,random(),random()*6);
  };
  for(let i=0;i<340;i++){
    const x=random()*134-67,z=random()*124-62;
    if(edge(x,z)>3 && distanceToRoad(x,z)>4 && shore(x,z)>-1 && clearing(x,z)>2)
      rock(x,z,2+random()*6.3);
  }
  for(let z=-50;z<55;z+=1.7+random()*2.8){
    if(Math.abs(z+6)<3|| (z>9&&z<31))continue;
    rock(bank(z)+random()*2-1,z,.9+random()*2.5);
    rock(farBank(z)+random()*2-1,z,.8+random()*2.8);
  }

  const groves=new Map<Species,THREE.Matrix4[]>();
  const saplings:Array<[number,number]>=[];
  const species:Species[]=['cedar','pine','fir','pine','maple','oak','birch'];
  for(let i=0;i<3100;i++){
    const x=random()*132-66,z=random()*124-62;
    const d=clearing(x,z);
    if(d<1.8||shore(x,z)<1.85||distanceToRoad(x,z)<3.15)continue;
    if(saplings.some(([px,pz])=>(px-x)**2+(pz-z)**2<13.5))continue;
    if(edge(x,z)<2 && d<4.5 && random()<.63)continue;
    saplings.push([x,z]);
    const kind=species[Math.floor(random()*species.length)];
    const h=(.63+random()*.65)*(d<5?.69:1)*(z>34?.73:1);
    const size=h*(.78+.25*random());
    const m=new THREE.Matrix4().makeRotationY(random()*Math.PI*2);
    m.scale(new THREE.Vector3(size,h,size)).setPosition(x,ground(x,z)-.15,z);
    if(!groves.has(kind))groves.set(kind,[]);
    groves.get(kind)!.push(m);
  }
  let seed=12;
  for(const [kind,trees] of groves) {
    const band=compact?2:1;
    const upgraded=sculptedFields&&kind!=='crownpine'?kind:undefined;
    const model=upgraded?botanical(upgraded,band,seed++,kind==='maple','mature',false,false,true)
      :treeModel(kind,band,kind==='maple',seed++);
    const mesh=new THREE.InstancedMesh(model,upgraded?botanicalMaterial(upgraded,band,compact):venueMat,trees.length);
    trees.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }

  // Pebbles on the cart tracks and wildflowers at the clearings' edges.
  for(let i=0;i<4600;i++) {
    const x=random()*114-57,z=random()*98-49;
    if(shore(x,z)<.9||clearing(x,z)<-.5||edge(x,z)>0)continue;
    const road=distanceToRoad(x,z);
    if(road<2.1) {
      if(random()>.56)details.prim(UNIT.ico,x,.014,z,.18+random()*.42,.075,.15+random()*.26,random()<.5?0xb6814d:0xf8db9d,0,random()-.5);
      continue;
    }
    const flower=random()<.22;
    const tint=flower?(random()>.5?0xffdd70:0xfffada):random()<.55?0x85a337:0xc1bb4e;
    for(let k=0;k<3;k++){
      const X=x+random()*.85,Z=z+random()*.85,h=.14+random()*.34;
      tri(details,[X,0,Z],[X+.26,0,Z],[X+random()*.44,h,Z+.15],0x617e22);
      if(flower)details.prim(UNIT.ico,X+.12,h,Z+.1,.25,.2,.25,tint);
      else tri(details,[X+.1,0,Z],[X+.27,0,Z],[X+.37,h*.83,Z-.07],tint);
    }
  }
  const props=new THREE.Mesh(details.build(),venueMat);
  props.castShadow=props.receiveShadow=true;
  root.add(props);
  return current;
}
