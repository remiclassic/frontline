import { Color, InstancedMesh, Matrix4 } from 'three/webgpu';
import { loft, plate, ring, type V3 } from '../render/creatures/Sculpt';
import { worldMat } from '../render/Look';
import { strandedVehicle } from './HollowTraffic';
import { railLayer } from './FrostRailLayer';
import { Finish as T, FrostFinishes } from './FrostFinishes';
import { garageSkin, mileSkin, taxiGlass } from './FrostMileSkin';
import { MAT_METAL } from './Colliders';
import { UNIT } from './Geo';
import type { FrostWorks } from './FrostfallWorks';
import { frostGarageLift, frostGarageRamp } from './Frostfall';

const ash=0x667482,iron=0x353d4e,ink=0x18273a,steel=0x8492a4,gold=0xe6a038,marble=0xd9c9ac;
const verdigris=0x34726f,red=0x963e38,snow=0xd6e6ef;
const warm=new Color(2.64,1.25,.33),cyan=new Color(.29,1.64,2.37);
const pair=[-1,1];

function viaduct({world,acc,nav}:FrostWorks){
  // Keep the original rail overhead, opening the five old goods gates.
  for(const z of [-100,-50,0,50,100]){
    const a=acc(-184,z);
    world.box(-184,13.69,z,4,.45,16,0,iron,true,MAT_METAL);
    a.box(-184,13.65,z,5.22,.19,16.18,verdigris);
    for(const s of pair){
      const v=z+7.33*s;
      world.box(-184,8,v,5.37,6.29,1.34,0,ash);
      nav.blockRect(-184,v,2.69,.67,0,false);
      a.box(-184,8.69,v,5.57,1.38,1.47,iron);
      a.box(-184,12.53,v,5.62,.28,1.67,gold);
      a.box(-184,13.07,z+5.49*s,4.94,.52,3.53,verdigris,.49*s);
      for(const t of pair){
        a.box(-184+2.81*t,10.77,v,.13,2.68,.51,ink);
        a.box(-184+2.89*t,10.77,v,.08,2.26,.27,z?warm:cyan);
      }
      a.box(-184+s*2.44,14.71,z,.37,1.26,7.77,verdigris);
      a.box(-184+s*2.66,15.29,z,.19,.11,7.93,gold);
      for(let j=0;j<3;j++)a.box(-184+s*2.67,14.68,z+(j-1)*.74,.18,.8,.23,marble);
    }
    for(let i=-2;i<=2;i++)a.box(-184+i*1.23,13.33,z,.24,.18,3.64,warm);
  }
  for(const z of [-75,-25,25,75]){
    world.box(-184,8,z,4,6,34,0,iron);
    nav.blockRect(-184,z,2,17,0,false);
    const a=acc(-184,z);
    for(let i=-1;i<=1;i++){
      a.box(-184,11,z+i*9.28,5.28,6.51,1.23,ash);
      a.box(-184,13.21,z+i*9.28,5.51,.31,1.42,marble);
    }
  }
  // Enclose the extension without disturbing gates or player approaches.
  for(const z of [-110,110]){
    world.box(-235,8,z,106,7.45,3.7,0,ash);
    nav.blockRect(-235,z,53,1.85,0,false);
    const a=acc(-235,z);
    a.box(-235,15.59,z,106,.36,4.27,snow);
    for(let i=-5;i<=5;i++){
      a.box(-235+i*9.91,11.73,z,1.79,8.11,4.61,iron);
      a.box(-235+i*9.91,14.27,z,1.91,.43,4.84,gold);
    }
  }
  world.box(-286,8,0,4,7.45,220,0,iron);
  nav.blockRect(-286,0,2,110,0,false);
  for(let i=-10;i<=10;i++){
    const z=10*i,a=acc(-286,z);
    a.box(-286,15.53,z,4.36,.32,10,snow);
    a.box(-283.94,11.56,z,.41,7.61,1.01,ash);
    a.box(-283.74,13.74,z,.31,.57,1.16,red);
  }
}

function garage({world,acc,nav}:FrostWorks){
  const x=frostGarageRamp.x,a=acc(x,35);
  // Keep the freight building and its intersecting road at street level.
  world.box(x,7.48,36.25,35,.52,57.5,0,ash);
  world.box(x,3,8.75,30,4.48,2.5,0,iron);
  world.box(x,3.012,37,30,.022,54,0,ash,false);
  const passage={
    between:(p:{x:number;z:number},q:{x:number;z:number})=>
      Math.abs(p.z-q.z)<.5?[]:[{x,z:p.z},{x,z:q.z}],
    exit:(p:{x:number;z:number})=>[{x,z:p.z},{x,z:63},{x,z:93.5}],
  };
  world.dyn.indoor.add({x,y:3,z:37.5,w:30.3,d:55.3,yaw:0,gallery:false,passage});
  world.dyn.indoor.add({x,y:3,z:65,w:9.1,d:50,yaw:0,gallery:false,passage,
    ramps:{rise:5,length:25,positive:true}});
  for(const s of pair){
    world.box(x+s*16.25,3,36.25,2.5,4.48,57.5,0,iron);
    world.box(x+s*10.04,3,64.57,10.06,4.48,.86,0,iron);
    world.box(x+s*12.5,3,66.25,10,5,2.5,0,ash);
    world.box(x+s*6,3,77.5,3,5.14,25,0,ash);
    world.box(x+s*4.81,8,77.5,.62,1.09,25,0,iron);
    nav.blockRect(x+s*4.8,77.5,.69,12.5,0,false);
    const b=acc(x,76);
    b.box(x+s*4.82,9.11,77.5,.71,.17,25.2,snow);
    b.box(x+s*4.82,10.33,89,.51,4.61,.52,verdigris);
    b.box(x+s*4.82,12.69,89,.67,.49,.71,cyan);
    a.box(x+s*14.93,3.34,37.21,.16,.19,53.78,s>0?gold:red);
    a.box(x+s*3.55,3.047,36,.17,.04,51,marble);
    for(let i=0;i<5;i++){
      const z=15+i*10.91,u=x+s*9.77;
      world.box(u,3,z,.89,4.48,.94,0,steel);
      a.box(u,4.59,z,.96,.86,1.01,s<0?gold:red);
      a.box(u,6.89,z,1.53,1.14,1.53,iron);
      a.box(x+s*3.19,7.31,z,.59,.24,3.27,iron);
      a.box(x+s*3.19,7.14,z,.32,.13,3.02,i===3?ink:i===1?cyan:warm);
      a.prim(UNIT.cyl,x+s*4.79,6.82,z,.71,.27,.71,iron,Math.PI/2);
      a.prim(UNIT.cyl,x+s*4.17,6.86,z,.53,.19,.53,gold,Math.PI/2);
      a.box(x+s*6.62,3.041,z,5.62,.025,.12,marble);
      a.box(x+s*12.33,3.041,z,4.15,.025,.12,marble);
    }
    a.prim(UNIT.cyl,x+s*4.17,6.86,37,.42,53,.42,red,Math.PI/2);
    a.prim(UNIT.cyl,x+s*4.79,6.82,37,.56,53,.56,steel,Math.PI/2);
    for(let i=0;i<13;i++){
      const z=66+i*1.83;
      b.box(x+s*4.43,4.27+.2*(z-65),z,.21,.27,.73,i%2?warm:marble,-.197);
    }
    b.box(x+s*.55,12.26,89,1.63,.28,.12,cyan,0,0,s*.67);
  }
  nav.blockRect(x,77.5,3.81,11.51,0,false);
  const entry=acc(x,89);
  entry.box(x,12.22,89,9.75,1.37,.5,iron);
  entry.box(x,12.98,89,9.97,.15,.87,snow);
  const lift=frostGarageLift[1];
  world.box(lift.x,3,lift.z-1.4,3.16,3.38,.42,0,steel,true,MAT_METAL);
  for(const s of pair)a.box(lift.x+s*.62,4.64,lift.z-1.11,1.18,2.87,.23,iron);
  a.box(lift.x,6.23,lift.z-1.09,1.84,.19,.31,warm);
}

function motorPool(city:FrostWorks,street:FrostFinishes){
  const {world,nav,col,acc}=city,basement=railLayer(city,'garage');
  const underground=new FrostFinishes();
  garageSkin(underground);
  const rows=[
    [[-275,20.44,1.53],[-255,31.4,-1.6],[-275,42.33,1.51],[-255,53.4,-1.31]],
    [[-255,20.8,-1.66],[-275,31.67,1.65],[-255,42.51,-1.42],[-275,53.25,1.49]],
    [[-193.8,86,.12],[-194.3,-40,3.22],[-249.1,-82,-.17],[-239.17,65,2.87]],
  ];
  for(const [i,cars] of rows.entries()){
    const upper=i===2,y=upper?8:3;
    const {geometry,w,h,d}=strandedVehicle(i===0?0:3,upper);
    const mesh=new InstancedMesh(geometry,worldMat,cars.length);
    mesh.name=upper?'Frozen Mile · last cabs':'Argent Garage · night convoy';
    const matrix=new Matrix4();
    for(const [j,[x,z,yaw]] of cars.entries()){
      taxiGlass(upper?street:underground,x,y,z,yaw);
      mesh.setMatrixAt(j,matrix.makeRotationY(yaw).setPosition(x,y,z));
      col.addBox(x,z,w,d,yaw,y,y+h+.12,MAT_METAL);
      if(upper)nav.blockRect(x,z,w,d,yaw,false);
      const a=acc(x,z);
      a.prim(UNIT.ico,x,y+.045,z,2.91*w,.056,2.33*d,ink,0,yaw);
      if(upper)a.prim(UNIT.ico,x+.78,y,z+.81,2.26,1.37,4.86,snow,0,yaw);
    }
    mesh.castShadow=mesh.receiveShadow=upper;
    mesh.computeBoundingSphere();mesh.computeBoundingBox();
    (upper?world.scenery:basement).add(mesh);
  }
  const a=acc(-265,29);
  world.box(-267,3,29,1.12,1.11,1.4,0,verdigris,true,MAT_METAL);
  a.box(-267,4.17,29,1.23,.13,1.52,gold);
  for(let i=0;i<5;i++)a.box(-266.89,4.25+i*.028,29,.55,.034,.74,marble,0,i*.17);
  a.box(-267.27,4.7,29.57,.14,.91,.14,iron);
  a.box(-267,5.13,29.57,.72,.11,.21,iron);
  a.box(-266.85,5.06,29.57,.36,.07,.19,warm);
  const mesh=underground.mesh('Argent Garage · lower deck');
  if(mesh)basement.add(mesh);
}

/** The surviving winter gardens commemorate the airmail guild. Copper
 * wings flare out from a lattice globe, visible over the carriage roofs. */
function memorial({world,acc,nav,plant}:FrostWorks){
  const x=-265,z=-75,a=acc(x,z);
  world.cyl(x,8,z,6.5,1.07,iron);
  nav.blockRect(x,z,6.5,6.5,0,false);
  const plinth=[[8.94,6.71],[9.21,6.52],[9.32,6.51],[9.37,5.72],[9.67,3.66],[10.39,2.21],
    [10.55,2.39],[11.01,2.26],[11.3,1.47],[13.11,1.06]];
  loft(a,plinth.map(([y,r])=>ring('y',[x,y,z],r,r,16)),p=>p.y>11?verdigris:p.y<9.23?gold:p.y<9.44?snow:marble,{capEnd:true});
  const centre=15.86;
  a.prim(UNIT.ico1,x,centre,z,4.12,4.12,4.12,cyan);
  for(let i=0;i<5;i++){
    const az=i*Math.PI/5;
    for(let j=0;j<16;j++){
      const t=j*Math.PI/8,r=3*Math.sin(t);
      a.box(x+r*Math.sin(az),centre+3*Math.cos(t),z+r*Math.cos(az),.17,.16,1.22,
        i%2?gold:verdigris,t,az);
    }
  }
  for(const s of pair){
    for(let i=0;i<6;i++){
      const u=x+s*(1.41+i*.62),v=z+i*.47-1.72;
      const wing:V3[]=[[u,12+i*.31,v],[u+s*2.23,13.4+i*.5,v],
        [u+s*5.16,18.51+i*.91,v],[u+s*1.18,16.16+i*.53,v]];
      plate(a,s>0?wing:wing.reverse(),[0,0,1],.26,i%2?gold:verdigris);
    }
    for(const t of pair){
      const u=x+10.41*s,v=z+10.96*t;
      plant('snowpine',u,7.94,v,1.17,1.08,.31*t,.91,.93,1.09);
      a.prim(UNIT.ico,u,8.07,v,7.74,2.34,4.73,snow);
    }
  }
}

function arcades({world,acc,nav}:FrostWorks,street:FrostFinishes){
  // Tall lamps and long spans of lights distinguish the shopping street
  // from the utility signals on the other side of the viaduct.
  for(const x of [-200,-244])for(const z of [-88,-62,-32,12,37,75]){
    const a=acc(x,z);
    for(const s of pair){
      const u=x+s*6.62;
      world.cyl(u,8,z,.22,6.75,verdigris);
      a.prim(UNIT.cyl,u,8.51,z,.83,1.02,.83,iron);
      for(const y of [9.03,12.43,14.51])a.prim(UNIT.cyl,u,y,z,.72,.18,.72,gold);
      for(const t of pair){
        a.box(u+t*.45,13.55,z,.14,1.56,.17,gold,0,0,-t*.62);
        a.prim(UNIT.cyl6,u+t*.89,14.58,z,.53,1.24,.53,warm);
        a.prim(UNIT.cone,u+t*.89,15.47,z,.79,.63,.79,verdigris);
      }
      a.prim(UNIT.ico,u,15.74,z,.64,1.88,.64,cyan);
      a.prim(UNIT.ico,u,8.14,z,2.14,1.08,3.62,snow);
      const arm=u-s*1.37;
      a.box(arm,13.82,z,2.97,.14,.16,verdigris);
      a.box(arm,13.91,z,2.98,.087,.19,snow);
      a.prim(UNIT.ico,arm-1.41*s,13.86,z,.31,.49,.31,gold);
      for(const t of pair){
        street.face(T.Banner,arm,11.99,z+.026*t,2.01,3.68,t,1.02,1.81);
        a.prim(UNIT.cyl6,u+t*.89,14,z,.68,.17,.68,iron);
        a.prim(UNIT.cyl6,u+t*.89,15.15,z,.76,.19,.76,gold);
      }
      for(const t of pair)street.quad(T.Gutter,[u-s*.55,8.165,z+2.03*t],
        [0,0,-s*4.1],[-s*1.98,-.18,0],.78,1.41);
      if(z===12||z===-62){
        world.box(u,8,z-4.61,.92,.67,4.76,0,marble);
        nav.blockRect(u,z-4.61,.46,2.38,0,false);
        a.box(u+s*.34,8.97,z-4.61,.23,.76,4.74,verdigris,.0,.0,-s*.16);
        for(const t of pair)a.box(u,8.84,z-4.61+t*2.19,1.04,.34,.11,gold);
      }
    }
    // A winged Art Deco star over the two approaches to the arcade.
    // Leave the carriageway and the roof crossings completely open.
    if(x===-244&&(z===37||z===-62)){
      const y=15.33;
      a.prim(UNIT.cyl16,x,y,z,3.52,.53,3.52,gold,Math.PI/2);
      a.prim(UNIT.cyl16,x,y,z,3.19,.61,3.19,verdigris,Math.PI/2);
      a.prim(UNIT.cyl16,x,y,z,.97,.97,.97,warm,Math.PI/2);
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6;
        a.box(x+.92*Math.sin(t),y+.92*Math.cos(t),z,.115,i%2?.75:1.26,.77,i%2?gold:warm,0,0,-t);
      }
      for(const s of pair){
        for(let j=0;j<4;j++){
          const w=5.48-j*.73,h=15.2-.52*j;
          a.box(x+s*(1.13+w*.5),h,z,w,.45,.47,j%2?verdigris:iron,0,0,.26*s);
          a.box(x+s*(1.13+w*.5),h+.13,z,w,.13,.54,j%2?warm:gold,0,0,.26*s);
        }
        a.box(x+s*3.77,16.04,z,5.67,.17,.61,snow,0,0,.26*s);
      }
    }
    if(z===12||z===-32||z===75){
      const h=(i:number)=>14.78-1.42*Math.sin(Math.PI*i/12);
      for(let i=0;i<12;i++){
        const u=x-6.62+i*1.103,v=h(i),dy=h(i+1)-v;
        a.box(u+.55,v+dy*.5,z,Math.hypot(1.11,dy),.055,.054,iron,0,0,Math.atan2(dy,1.103));
        if(i)a.prim(UNIT.ico,u,v-.41,z,.29,.87,.29,i%3?warm:cyan);
      }
    }
  }
}

export function frozenMile(city:FrostWorks){
  const street=new FrostFinishes();
  viaduct(city);
  garage(city);
  motorPool(city,street);
  memorial(city);
  arcades(city,street);
  mileSkin(city,street);
}
