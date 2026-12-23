import {MotorHall,garageWash} from './MotorFinish';
import {garageRanges} from './MotorRanges';
import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {standard} from '../world/CampDetails';
import {MAT_STONE,MAT_WOOD} from '../world/Colliders';
import {lodgeArt} from './LodgeArt';
import {Architecture,finish,cutBlock} from './IronwildArchitecture';
import {hewn} from './Heroic';
import {ironwildPalette} from './IronwildKit';
import {ceremony} from './IronwildCeremony';
import {rim,machineShop} from './IronwildMechanics';
import {motorTools} from './MotorTools';
import type {Workshop,Inscribe} from './Settlement';

const oak=0x884427,heart=0x572821,red=0xad232a,blue=0x30465f;
const {iron,gold,brass}=ironwildPalette,sides=[-1,1],pi=Math.PI;

// The lower vertical course is completely embedded in the mortar bed on
// internal slabs. Keep the top bevels and all exposed perimeter blocks.
const pavers=new WeakMap<T.BufferGeometry,T.BufferGeometry>();
function garagePaver(tile:T.BufferGeometry){
  const found=pavers.get(tile);
  if(found)return found;
  const g=new T.BufferGeometry(),p=tile.attributes.position;
  const positions:number[]=[];
  for(let i=0;i<p.count;i+=3){
    if(Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))<.33)continue;
    for(let j=i;j<i+3;j++)positions.push(p.getX(j),p.getY(j),p.getZ(j));
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  pavers.set(tile,g);
  return g;
}

export function motorGarage(w:Workshop,sign:Inscribe){
  const f=w.frame(38,13,pi);
  w.paths.push([38,13,7,5]);
  const solid=(x:number,z:number,l:number,d:number,h:number,y=0,mat=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,pi,f.y0+y,f.y0+y+h,mat);
  for(const s of sides){
    solid(s*6.83,0,.3,10,5.24);
    solid(s*2.799,4.96,.382,.381,5.412);
    for(const t of sides)solid(s*4.217+t*.614,-3.671,1.178,.834,.889,-.128,MAT_WOOD);
  }
  solid(0,-4.87,13.8,.344,5.24);
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'MOTOR POOL',0,5.53,6.39,5.04);
  const a=w.miniature?w.acc(38,13):new MotorHall(),start=a.vertexCount;
  const art=lodgeArt(a),{b,bar,turn,tier,stone,lamp,kit,pin}=art;
  const {disc,roof}=kit;
  const {cog,truck,workshop}=motorTools(art);
  const beam=(x:number,y:number,z:number,l:number,h:number,d:number,r=0,c=oak)=>
    b(x,y,z,l,h,d,c,r,hewn(l>h&&l>d?0:h>d?1:2,Math.round(x*7+z*3),false,z<4.4||Math.min(l,h,d)<.18));
  const collar=(x:number,y:number,z:number,d:number,c=iron)=>
    b(x,y,z,d,.22,d,c,0,hewn(1,0,true,true),0,finish.iron);

  bar(0,2.65,-4.87,13.8,5.3,.344,0xac7146,0,finish.planks);
  for(const z of [-4.87,5.04]){
    b(0,6.44,z,14.4,2.53,.37,heart,0,UNIT.prism,0,finish.planks);
    beam(0,5.22,z,14.68,.56,.65);
  }
  for(const s of sides){
    bar(s*6.83,2.61,0,.3,5.22,10,0x894128,0,finish.planks);
    beam(s*6.74,5.06,0,.6,.56,11.4);
    for(const u of [2.96,6.73]){
      beam(s*u,2.91,4.96,u>4?.84:.61,4.86,.68,0,0x77341f);
      bar(s*u,.45,4.96,u>4?1.22:.71,.9,.87,0x55505a);
    }
    for(const z of [-4.8,-2.42,0,2.42])beam(s*6.76,2.63,z,.53,5.32,.56);
    beam(s*3.77,4.3,4.96,2.19,.36,.42,s*.8);
    beam(s*5.92,4.3,4.96,2.19,.36,.42,-s*.8);
    beam(s*2.11,4.47,4.96,1.99,.37,.43,-s*.76);
  }
  beam(0,5.46,5.92,5.73,1.23,.78,0,heart);
  bar(0,6.85,5.99,2.46,2.12,.73,red,0,finish.planks);
  for(const s of sides)beam(s*.68,7.85,6.09,1.62,.24,.71,-s*.39,brass);
  // Underside remains in the skyline and structural shadow pass.
  for(const s of sides)bar(s*3.73,6.297,0,7.84,.183,11.22,0x583321,-s*.305,finish.planks);
  cog(0,6.94,6.55,.91,12);
  rim(a,0,6.94,6.795,.699,.558,.176,brass,.035,24);
  disc(0,6.94,6.8,1.133,.21,0x392024);
  truck(0,6.91,6.94,.89);
  tier(start,0);
  const skyline=a.vertexCount-start;
  const secondary=a.vertexCount;
  for(const y of [.42,3.88])beam(0,y,-4.55,13.43,.31,.24,0,heart);
  tier(secondary,1);
  roof(7.46,7.62,.315,5.67,-5.55,9,17);
  // Back elevation faces the return lane. Pair louvred air intakes above
  // a boarded central panel with the same braced bays as the service face.
  for(let j=-4;j<=4;j++)stone(j*1.5,.34,-5.025,1.53,.72,.52,j+8);
  for(let j=-2;j<=2;j++)beam(j*3.26,2.85,-5.068,.365,4.65,.32,0,heart);
  for(const y of [.78,3.02,4.77])beam(0,y,-5.14,13.73,.282,.29);
  for(const s of sides){
    for(const x of [1.63,4.89]){
      beam(s*x,1.889,-5.135,3.495,.239,.255,s*(x>3?.624:-.624),heart);
      bar(s*x,3.912,-5.076,2.709,1.422,.16,0x241f29,0,finish.iron);
      for(let j=0;j<5;j++)b(s*x,3.373+j*.262,-5.238,2.716,.146,.31,blue,0,UNIT.box,.337,finish.iron);
      for(const t of sides)beam(s*x+t*1.343,3.91,-5.25,.132,1.47,.244,0,brass);
    }
    for(let j=-1;j<=1;j++){
      const n=a.vertexCount;
      beam(0,2.62,0,4.79,.234,.211,j===0?-.99:.99,heart);
      turn(n,s*7.006,0,j*2.41,s*pi/2);
    }
  }
  for(const z of [-4.42,-2.32,0,2.32,4.63]){
    for(const s of sides)beam(s*3.39,6.17,z,7.33,.36,.32,-s*.305,heart);
    beam(0,5.18,z,13.54,.38,.36);
  }
  for(const s of sides){
    beam(s*3.08,2.6,-4.54,.41,5.2,.35);

    for(const u of [2.96,6.73]){
      const x=s*u,d=u>4?1.39:.79;
      for(let j=0;j<2;j++)stone(x,.24+j*.465,4.96,d,.48,1.06,j+Math.round(u*10));
      collar(x,1,4.96,d*.99,brass);
      collar(x,4.8,4.96,u>4?.98:.78);
      for(const y of [1.01,4.8])disc(x,y,5.477,.119,.107,gold);
    }
    for(let j=-2;j<=2;j++){
      const z=j*2.34;
      stone(s*6.82,.31,z,.79,.64,2.35,j+5);
      collar(s*6.76,4.64,z,.656);
    }
    const n=a.vertexCount;
    standard(a,s*6.73,4.18,5.52,0,1.59,ironwildPalette.red);
    for(let i=n*3;i<a.pos.length;i+=3){
      const u=a.pos[i]-s*6.73;
      a.pos[i+2]+=.11*Math.abs(u);
      a.pos[i+1]=4.18+(a.pos[i+1]-4.18)*1.29;
    }
    if(a instanceof Architecture)a.banner(n,s*6.73,4.18,1.59);
    b(s*6.73,4.18,5.604,.134,1.97,.134,gold,pi/2,UNIT.cyl);
    for(const t of sides){
      disc(s*6.73+t*.87,4.18,5.52,.227,.36,brass);
      pin(s*2.61,5.53+t*.44,6.51,.146);
    }
    beam(s*1.19,6.91,6.39,.104,1.92,.13,0,gold);
    beam(0,5.53+s*.56,6.435,5.58,.135,.181,0,gold);
    const lights=a.vertexCount;
    b(s*4.59,4.61,4.92,.079,.8,.079,iron);
    lamp(s*4.59,4.03,4.92,1.57);
    lamp(s*4.45,2.83,-4.03,1.13);
    beam(s*4.45,3.47,-4.03,.085,1.13,.085);
    tier(lights,1);
    for(const z of [-2,1]){
      const x=s*4.65;
      bar(x,6.349,z,.92,.78,1.37,iron,0,finish.iron);
      for(let j=0;j<3;j++)b(x,6.52+j*.14,z,1.06,.103,1.51,blue,-s*.11,hewn(2,j,true));
    }
  }
  ceremony(a,kit).laurel(0,6.105,6.65,.906);
  let n=a.vertexCount;
  machineShop(art).hoist();
  turn(n,0,2.03,5.07);
  tier(n,2);
  // Load-bearing rail continues out to the walls above the hook.
  beam(0,5.44,.19,13.55,.32,.42,0,iron);
  bar(0,-.09,0,14,.224,10.56,0x55474a,0,finish.stone);
  for(let i=-4;i<=4;i++)for(let j=-3;j<=4;j++){
    if(j===4&&Math.abs(i)>3)continue;
    const k=(i+5)*13+j;
    const tile=cutBlock(k,false,true);
    b(i*1.55,j===4?-.051:-.034,j*1.49,1.555,.168,1.488,
      [0x98847b,0xac9789,0x897e7c,0x978982][k%4],0,j===4||Math.abs(i)===4||j===-3?tile:garagePaver(tile),0,finish.stone,1);
  }

  for(const s of sides){
    const markings=a.vertexCount;
    for(let j=-2;j<=3;j++){
      bar(s*1.66,.058,j*1.49,.089,.011,1.18,0xd8aa54);
      bar(s*1.01,.059,j*1.49,.316,.009,1.44,0x706362);
    }
    tier(markings,1);
    const plants=a.vertexCount;
    for(let j=0;j<9;j++){
      const x=s*(5.54+j*.205),z=5.7+.25*Math.sin(j*25);
      b(x,.066,z,.32,.18,.36,j%2?0x667130:0x778538,0,UNIT.ico);
      for(let k=-1;k<=1;k++)b(x+k*.064,.154,z,.047,.357,.068,0x869937,-k*.56,UNIT.ico);
      if(j%3===0)for(let k=-1;k<=1;k++)b(x+k*.054,.32,z,.1,.069,.113,0xb78af4,k*.5,UNIT.ico);
    }
    for(let j=0;j<4;j++)b(s*(4+j*.16),.057,-2.58+.12*Math.sin(j),.43,.007,.22,0x57494b,0,UNIT.cyl);
    tier(plants,2);
  }
  workshop();
  if(a instanceof MotorHall)a.shadeGarage();
  turn(start,38,f.y0,13,pi);
  if(a instanceof Architecture){
    const mesh=a.mesh(true),g=mesh.geometry;
    garageWash(mesh,f.y0);
    mesh.name='Motor Pool';
    // Write opaque depth before shading the district behind the bay.
    mesh.renderOrder=-1;
    garageRanges(mesh,skyline);
    g.userData.detailScale=.68;
    g.userData.lowDetailScale=.46;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
  }
}
