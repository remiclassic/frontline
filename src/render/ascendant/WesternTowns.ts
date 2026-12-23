import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from '../../world/Geo';
import { fin, loft, ring, shade, type V3 } from '../creatures/Sculpt';

const gold = 0xffc04c, stone = 0xa28770, cream = 0xffe7b8, wall = 0xf2cf98;
const wood = 0x573223, dark = 0x302c38, brick = 0xb04b2e, slate = 0x334d6a;
const signal = 0xe42627, blue = 0x144aa1, white = 0xf7ffff;
const glass = new THREE.Color(2.7,1.38,.32);
const sides = [-1,1];
type Animate = (t:number)=>void;

export function westernMesh(a:GeoAcc, material:THREE.Material) {
  const mesh = new THREE.Mesh(a.build(),material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Marker buildings use a common local ground plane. Keep the silhouette
 * distinct at chart scale and bring out the woodwork on approach. */
function town(id:string, group:THREE.Group, mat:THREE.Material, animations:Animate[]) {
  const a = new GeoAcc();
  const snow = id==='frostwatch'||id==='frost';
  const south = id==='sunstone'||id==='dust';
  const facade = south?0xffd594:snow?0xe8e2dc:wall;
  const roof = id==='oakheart'?0xb61d22:id==='frostwatch'?0xd14d1d:id==='sunstone'?0xb44218:slate;
  const disk = (x:number,y:number,z:number,d:number,h:number,c:number|THREE.Color) =>
    a.prim(UNIT.cyl,x,y,z,d,h,d,c,0,Math.PI/8);
  function flag(x:number,y:number,z:number,color:number,s=1) {
    a.box(x,y+.47*s,z,.055*s,1.33*s,.055*s,wood);
    a.prim(UNIT.ico,x,y+1.16*s,z,.17*s,.24*s,.17*s,gold);
    const f = new GeoAcc();
    f.box(.39,0,0,.78,.46,.038,color);
    for(const i of sides)fin(f,[.77,0,0],[.77,i*.23,0],[1.16,i*.24,0],.034,color);
    f.box(.11,0,0,.048,.46,.049,gold);
    f.box(.43,0,0,.21,.21,.05,cream,0,0,.785);
    const cloth=westernMesh(f,mat);
    cloth.position.set(x,y+.865*s,z);
    cloth.scale.setScalar(s);
    group.add(cloth);
    animations.push(t=>{cloth.rotation.set(.07*Math.cos(5*t+z),.25*Math.sin(t*3+x),.095*Math.sin(4*t+x))});
  }
  function gate(x:number,y:number,z:number,s:number) {
    a.box(x,y+.31*s,z,.64*s,.62*s,.09,stone);
    a.prim(UNIT.cyl,x,y+.61*s,z,.64*s,.09,.64*s,stone,Math.PI/2);
    a.box(x,y+.28*s,z+.05,.44*s,.56*s,.08,dark);
    a.prim(UNIT.cyl,x,y+.56*s,z+.05,.44*s,.08,.44*s,dark,Math.PI/2);
    a.box(x,y+.86*s,z+.08,.12*s,.15*s,.065,gold);
  }
  function tower(x:number,z:number,h:number,d:number,c:number,mast=false) {
    disk(x,h*.5-.07,z,d,h+.14,facade);
    disk(x,.18,z,d*1.16,.38,stone);
    disk(x,h-.11,z,d*1.17,.27,stone);
    disk(x,h-.03,z,d*1.22,.085,cream);
    disk(x,h-.79,z,d*1.04,.09,gold);
    for(let i=0;i<6;i++) {
      const t=i*Math.PI/3;
      a.box(x+Math.sin(t)*d*.471,h-.52,z+Math.cos(t)*d*.471,.14,.36,.065,dark,0,t);
    }
    a.prim(UNIT.cone,x,h+d*.65,z,d*1.55,d*1.36,d*1.55,c);
    a.prim(UNIT.cone,x,h+d*1.25,z,d*.28,d*.35,d*.28,gold);
    if(mast)flag(x,h+d*1.38,z,id==='frost'?blue:signal,.95);
  }
  function house(x:number,z:number,w:number,d:number,h:number,tiles:number) {
    a.box(x,h/2-.05,z,w,h+.1,d,facade);
    a.box(x,.1,z,w+.09,.22,d+.08,stone);
    const pitch=w*.56;
    a.prim(UNIT.prism,x,h+pitch/2,z,w*1.21,pitch,d+.31,tiles);
    a.prim(UNIT.prism,x,h+pitch*.225,z+d/2+.165,w*.65,pitch*.52,.04,cream);
    a.box(x,h+pitch,z,.1,.07,d+.36,gold);
    a.box(x,h,z,w*1.15,.12,d+.26,wood);
    a.box(x,h*.32,z+d/2,.23,h*.66,.07,wood);
    for(const i of sides) {
      a.box(x+i*w*.44,h*.5,z+d/2,.08,h,.08,wood);
      a.box(x+i*w*.282,h*.57,z+d/2,w*.18,.29,.094,dark);
      a.box(x+i*w*.282,h*.57,z+d/2+.052,w*.103,.2,.03,glass);
      a.box(x+i*w*.5,h*.58,z,.075,.28,d*.24,dark);
    }
    a.box(x-w*.32,h+.24,z-d*.2,.21,pitch+.21,.21,brick);
    a.box(x-w*.32,h+.36+pitch/2,z-d*.2,.28,.09,.28,cream);
  }
  function wheel(x:number,y:number,z:number,r:number,wind:boolean) {
    const blades=new GeoAcc();
    for(let i=0;i<(wind?4:8);i++) {
      const t=i*Math.PI/(wind?2:4);
      const spoke=(d:number,width:number,len:number,depth:number,paint:number)=>
        blades.box(Math.sin(t)*r*d,Math.cos(t)*r*d,0,width*r,len*r,depth*r,paint,0,0,-t);
      spoke(.5,.065,1,.12,wood);
      if(wind) {
        spoke(.71,.258,.62,.07,cream);
        for(const j of [.44,.68,.97])spoke(j,.277,.031,.095,wood);
      }else spoke(.93,.804,.18,.38,0x935127);
    }
    blades.prim(UNIT.cyl,0,0,.1,.3,.3,.3,gold,Math.PI/2);
    const moving=westernMesh(blades,mat);
    moving.position.set(x,y,z);
    group.add(moving);
    animations.push(t=>{moving.rotation.z=t*(wind?.64:-.56)});
  }
  function chimney(x:number,z:number,h:number) {
    disk(x,h*.5,z,.48,h,brick);
    for(const k of [.26,.77,.97])disk(x,h*k,z,.57,.14,cream);
    disk(x,h+.025,z,.37,.07,dark);
    const steam=new GeoAcc();
    for(let k=0;k<6;k++){
      const size=.22+k*.066;
      steam.prim(UNIT.ico,k*.17,k*.178,.12*Math.sin(k),size*1.35,size,size,shade(0xc7c0b0,.75+k*.05));
    }
    const cloud=westernMesh(steam,mat);
    cloud.position.set(x,h+.18,z);
    cloud.castShadow=false;
    group.add(cloud);
    animations.push(t=>{cloud.rotation.z=.15*Math.sin(1.7*t);cloud.scale.y=1+.12*Math.cos(2*t)});
  }
  if(id==='oakheart'||id==='frostwatch'||id==='sunstone') {
    const rise = south?1.06:snow?1.34:1.19;
    a.box(0,.02,0,5.3,.34,3.43,stone);
    a.box(0,.23,0,5.22,.14,3.37,cream);
    for(const s of sides) {
      a.box(0,rise/2,s*1.45,4.39,rise,.33,facade);
      a.box(0,rise,s*1.45,4.43,.14,.42,stone);
      for(let k=-5;k<=5;k++)a.box(k*.363,rise+.16,s*1.45,.21,.23,.32,cream);
      a.box(s*2.26,rise/2,0,.32,rise,2.98,stone);
      for(let k=-3;k<=3;k++)a.box(s*2.26,rise+.1,k*.38,.31,.2,.23,cream);
      tower(s*2.25,1.43,rise+.54,.76,roof);
      tower(s*2.25,-1.39,rise+.86,.83,roof);
      a.box(s*.64,rise*.6,1.66,.28,.83,.05,roof);
      a.box(s*.64,rise*.65,1.71,.13,.13,.04,gold,0,0,.785);
    }
    gate(0,.05,1.64,rise);
    a.box(0,.055,1.89,1.15,.17,.53,stone);
    if(south) {
      a.box(0,1.22,-.34,2.66,2.44,1.59,wall);
      a.box(0,2.42,-.34,2.78,.22,1.72,gold);
      a.prim(UNIT.dome,0,2.46,-.34,2.05,2.67,1.98,0xd7741c);
      disk(0,3.81,-.34,.23,.32,gold);
      flag(0,3.94,-.34,signal);
      for(const s of sides)tower(s*1.48,.42,2.52,.63,roof);
    }else{
      house(-.42,-.24,1.92,1.72,2.08,roof);
      tower(.72,-.68,snow?3.05:2.75,1.13,roof,true);
      tower(-1.24,.15,2.27,.61,roof);
    }
  }else if(id==='iron'){
    a.box(0,.055,0,5.2,.31,3.2,0x696373);
    a.box(.06,.95,-.49,3.5,1.64,1.77,0xad5432);
    for(let i=0;i<3;i++)a.prim(UNIT.prism,i*1.12-1.07,1.95,-.49,1.18,.61,2.07,slate);
    for(let i=0;i<6;i++)a.box(i*.48-1.34,1.32,.42,.22,.42,.07,glass);
    a.box(-.56,.52,.81,3.56,.95,1.29,0xc96936);
    a.box(-.56,1,.81,3.65,.14,1.38,slate);
    for(let i=0;i<5;i++)a.box(i*.6-1.74,.57,1.46,.31,.54,.06,dark);
    chimney(1.92,-.62,3.81);chimney(1.94,.26,2.68);
    disk(-2,1.08,-.66,.83,2.1,slate);
    disk(-2,1.84,-.66,.89,.17,gold);
    a.prim(UNIT.cone,-2,2.35,-.66,.99,.61,.99,0x466b7c);
    for(let i=0;i<2;i++)a.box(0,.09,1.72+i*.32,5.37,.1,.07,dark);
    for(let i=0;i<16;i++)a.box(i*.337-2.53,.04,1.88,.16,.09,.57,wood);
  }else if(id==='coast'){
    house(-1.04,-.12,1.44,1.08,1.06,slate);
    house(.12,.72,1.23,1.01,.82,brick);
    const x=1.12,z=-.59;
    disk(x,1.43,z,1.01,2.96,cream);
    for(const y of [1.26,2.17])disk(x,y,z,1.04,.49,signal);
    disk(x,2.89,z,1.38,.19,slate);
    disk(x,3.29,z,.85,.65,glass);
    for(let i=0;i<8;i++)a.box(x+.45*Math.sin(.785*i),3.28,z+.45*Math.cos(.785*i),.055,.71,.055,wood);
    a.prim(UNIT.cone,x,3.93,z,1.24,.72,1.24,signal);
    flag(x,4.22,z,blue,.72);
    for(let i=0;i<14;i++)a.box(-.84,.055,1.17+i*.257,1.12,.17,.24,i%2?0x985127:0xb67b4c);
    for(let i=0;i<4;i++)for(const s of sides)disk(-.84+s*.52,-.15,1.25+i*1.08,.16,1.03,wood);
  }else if(id==='valley'){
    house(.71,.22,1.74,1.52,1.13,brick);
    house(1.82,-.76,1.18,1.05,.85,brick);
    disk(-1.18,1.11,-.36,1.16,2.38,cream);
    a.prim(UNIT.cone,-1.18,2.69,-.36,1.68,.97,1.68,brick);
    wheel(-1.18,2.08,.44,1.62,true);
  }else if(id==='alpine'){
    house(-.53,.1,2.26,1.79,1.53,slate);
    house(1.12,-.62,1.11,1.06,1,slate);
    a.box(1.14,.58,.25,1.44,1.26,1.21,stone);
    wheel(1.15,.71,1.02,.8,false);
    flag(-.47,2.78,0,0xf28a25,.83);
  }else{
    house(-.73,-.48,1.86,1.32,1.1,snow?brick:0xcb611c);
    house(.9,.36,1.42,1.19,.82,snow?slate:0xe57d26);
    if(snow)tower(.75,-.89,1.97,.71,brick,true);
    else {
      for(const s of sides)a.box(-1.15+s*.61,.92,1.08,.18,2.16,.22,wood,0,0,s*.15);
      a.box(-1.15,2.03,1.08,1.63,.21,.28,wood);
      a.box(-1.15,.52,1.08,.82,.18,.78,stone);
      a.box(-1.15,.63,1.08,.61,.07,.58,0x3da9ad);
      flag(-1.62,2.1,1.08,signal,.75);
    }
  }
  group.add(westernMesh(a,mat));
}

/** Small sailing boats riding the tide off Broken Coast. */
function boat(mat:THREE.Material,color:number) {
  const a=new GeoAcc();
  loft(a,[ring('y',[0,-.1,0],.82,.26,8),ring('y',[0,.25,0],1.22,.48,8)],wood,{capEnd:true});
  loft(a,[ring('y',[0,.23,0],1.23,.49,8),ring('y',[0,.32,0],1.23,.49,8)],gold);
  a.box(0,1.31,0,.069,2.19,.069,wood);
  fin(a,[.05,.61,0],[.05,2.16,0],[.91,.51,0],.17,white);
  fin(a,[-.05,.61,0],[-.05,1.98,0],[-.95,.49,0],.14,cream);
  fin(a,[0,2.13,0],[0,2.41,0],[.57,2.25,0],.06,color);
  return westernMesh(a,mat);
}

export function settlements(root:THREE.Group,mat:THREE.Material,sites:Record<string,V3>) {
  const animations:Animate[]=[];
  for(const [id,point] of Object.entries(sites)) {
    const group = new THREE.Group();
    group.name=id;
    group.position.set(...point);
    group.rotation.y=id==='dust'?-.23:id==='alpine'?.16:id==='iron'?-.08:id==='frost'?.22:0;
    town(id,group,mat,animations);
    root.add(group);
  }
  for(const [x,z,s,yaw] of [[5.12,99.32,1,-.45],[7.24,103.3,1.21,.18],[3.49,95.09,.73,-.7]]) {
    const hull = boat(mat,x<5?blue:signal);
    hull.scale.setScalar(s);
    root.add(hull);
    animations.push(t=>{
      hull.position.set(x+.41*Math.sin(t*.55+x),.07+.048*Math.sin(1.91*t+x),z+.25*Math.cos(t*.29+x));
      hull.rotation.set(.07*Math.sin(t*.61+x),yaw+.12*Math.sin(t*.45+z),.05*Math.sin(t*.95+z));
    });
  }
  return (t:number)=>animations.forEach(animate=>animate(t));
}
