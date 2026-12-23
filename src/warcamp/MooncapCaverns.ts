import * as T from 'three/webgpu';
import {GeoAcc,UNIT} from '../world/Geo';
import {KeepPlan} from './KeepPlan';
import type {CavernStop} from '../core/MooncapTrade';

export const stops:Record<Exclude<CavernStop,'watch'>,{x:number;z:number;name:string}>={
  bed:{x:-3.6,z:4,name:'Mooncap beds'},market:{x:3.6,z:4,name:'Regional markets'},
  dock:{x:0,z:-7,name:'Broken Coast · Shipping berth'},
  west:{x:-11,z:0,name:'The Heel House'},east:{x:11,z:0,name:'The Drowned Office'},
  stairs:{x:0,z:7.7,name:'Return to the Muckhole'}
};
export function cavernStop(x:number,z:number){
  return (Object.keys(stops) as (keyof typeof stops)[]).find(k=>Math.hypot(x-stops[k].x,z-stops[k].z)<2);
}
export class CavernPlan extends KeepPlan{
  override floor(){return -18;}
  override blocked(x:number,_y:number,z:number,r=.34){
    const u=Math.abs(x);
    const hall=u<5-r&&z<8.5-r&&z> -4.7+r;
    const tunnels=u<11.35-r&&Math.abs(z)<2.15-r;
    const pier=u<1.45-r&&z> -7.55+r&&z< -3;
    return !(hall||tunnels||pier)||u>3.15-r&&Math.abs(z-4)<1.32+r;
  }
}
const rock=0x36405b,wood=0x784731,gold=0xe5a549,teal=0x1c716a,red=0xb13e37;
export function pierWatch(){
  const a=new GeoAcc();
  for(const s of [-1,1]){
    a.box(s*.16,.25,0,.22,.5,.32,0x392638);
    a.prim(UNIT.cone,s*.27,1.68,0,.28,.42,.23,0xc98a59);
    a.box(s*.34,.89,0,.19,.52,.31,0x30578a);
  }
  a.prim(UNIT.cyl,0,.78,0,.62,.83,.57,0x204c80);
  a.prim(UNIT.cyl,0,.66,0,.65,.1,.6,0xffb741);
  a.prim(UNIT.ico1,0,1.43,0,.8,.75,.73,0xcd8a55);
  a.prim(UNIT.cyl,0,1.62,0,.84,.13,.79,0x234470);
  a.prim(UNIT.ico1,0,1.31,.34,.42,.22,.24,0xffe5bf);
  for(const s of [-1,1])a.box(s*.15,1.45,.31,.07,.09,.07,0x241322);
  a.box(0,1.63,.41,.133,.133,.03,0xffce60,0,0,.78);
  a.box(.4,.69,.19,.13,.18,.32,0xcd8a55);
  a.box(.4,.52,.38,.24,.33,.24,0xffd660);
  for(const y of [.35,.69])a.box(.4,y,.38,.3,.06,.3,0x392638);
  return new T.Mesh(a.build(),new T.MeshLambertMaterial({vertexColors:true}));
}
export function buildCavern(){
  const scene=new T.Scene(),a=new GeoAcc(),glow=new GeoAcc();
  scene.background=new T.Color(0x0b1429);
  scene.fog=new T.FogExp2(0x10192e,.039);
  let seed=43;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const stone=(x:number,z:number)=>{
    for(let i=0;i<4;i++)a.prim(UNIT.ico1,x,1.7*i+.35,z,1.6+rand(),2.9,1.7+rand(),i%2?rock:0x474661,rand(),rand());
  };
  function cap(x:number,y:number,z:number,k:number,c:number){
    a.prim(UNIT.cyl,x,y+k*.37,z,k*.21,k*.76,k*.21,0xb6cdd2);
    glow.prim(UNIT.ico1,x,y+k*.72,z,k,.43*k,k,c);
    for(let i=0;i<5;i++)glow.prim(UNIT.ico,x+Math.cos(i*1.257)*k*.26,y+k*.894,z+Math.sin(i*1.257)*k*.26,k*.095,k*.065,k*.095,0xfff2c8);
  }
  a.box(0,-.32,1.9,11,.64,13.4,rock).box(0,-.32,0,24,.63,4.65,rock);
  a.box(0,6.3,0,27,.6,26,rock).box(0,-.65,-9,15,.25,9,0x096179);
  for(let i=0;i<95;i++){
    const x=rand()*24-12,z=rand()*20-11;
    a.prim(UNIT.cone,x,5.77,z,1+rand(),1+rand()*3,1+rand(),rock,Math.PI);
  }
  for(let i=-5;i<=5;i++){stone(i,9.4);stone(i,-12);}
  for(let i=0;i<85;i++)glow.box(rand()*10-5,-.515,-5-rand()*6,.15+rand()*.7,.01,.035,i%3?0x156579:0x51b5bd);
  for(const s of [-1,1]){
    for(let i=-11;i<=8;i++)if(Math.abs(i)>2)stone(s*5.98,i);
    for(let i=6;i<=12;i++)for(const side of [-1,1])stone(s*i,3.13*side);
    for(let i=-2;i<=2;i++)stone(s*12.42,i);
    for(const z of [-4,-2.6,2.55,6.5,7.8])for(let j=0;j<5;j++)cap(s*(4.65-rand()*.58),0,z+rand()*.55,.35+rand()*1.18,j%2?0x71e6ef:0x9885ff);
    for(const u of [5.2,8.6,11.4]){
      for(const side of [-1,1])a.box(s*u,1.85,side*2,.32,3.7,.28,wood);
      a.box(s*u,3.59,0,.4,.38,4.53,wood);
      glow.prim(UNIT.cyl,s*u,2.91,0,.25,.56,.25,0xffbb53);
    }
    for(let i=0;i<15;i++)a.box(s*(4.1+i*.49),.014,0,.46,.028,2.8,i%2?wood:0x573633);
    const cloth=s<0?red:teal;
    a.box(s*11.38,2.05,0,.09,2.81,2.58,cloth);
    for(const side of [-1,1])a.box(s*11.31,2,side*1.15,.05,2.7,.065,gold);
    for(let j=-7;j<=7;j++)glow.box(s*11.25,2.41+.56*Math.sin(j*.31),.53*Math.cos(j*.31),.09,.18,.14,0xffc45c,j*.31);
    a.box(s*11.12,.55,0,.92,1.1,2,wood).box(s*11.12,1.12,0,1,.12,2.13,gold);
    a.box(s*10.94,1.21,0,.5,.07,.74,0xffdfaa);
    for(let j=0;j<4;j++)a.box(s*10.94,1.25,j*.14-.24,.34,.01,.025,rock);
    for(const z of [-1.53,1.53])for(let i=0;i<3;i++){
      a.prim(UNIT.cyl,s*(9.65+i*.85),.52,z,.8,1.04,.8,wood);
      for(const y of [.12,.84])a.prim(UNIT.cyl,s*(9.65+i*.85),y,z,.85,.075,.85,cloth);
    }
    for(const z of [-7.5,-5,-3])a.prim(UNIT.cyl,s*1.52,.24,z,.24,1.38,.24,wood);
    a.box(s*.88,1.9,8.37,.21,3.8,.21,wood);
  }
  for(let i=0;i<11;i++)a.box(0,.2+i*.32,8.37,1.85,.1,.17,gold);
  for(let j=0;j<14;j++)a.box(0,.03,-3-j*.34,3,.06,.32,wood);
  // A shallow-draft packet boat tied broadside to the pier.
  for(let i=0;i<5;i++)a.box(0,-.41+i*.17,-8.94,4.6+i*.55,.17,1.1+i*.22,i===4?gold:teal);
  a.prim(UNIT.cyl,0,2.55,-9,.16,4.9,.16,wood);
  for(let i=0;i<15;i++)a.box(.16+i*.115,2.73,-9+Math.sin(i*.21)*.29,.13,3.4-i*.18,.09,i%4?0xffd598:red);
  for(const x of [-1.98,-1.15,2.1])a.box(x,.73,-8.9,.7,.7,.76,wood);
  for(let i=0;i<24;i++)cap(-3.55-rand()*.87,0,3+rand()*2,.45+rand()*1.5,i%3?0x24dedc:0xa28cff);
  a.box(4,.57,4,1.6,1.14,2.52,wood);
  for(const z of [2.78,5.22])a.box(4.4,1.63,z,.14,3.26,.14,wood);
  for(let i=0;i<9;i++)a.box(3.84,3,2.73+i*.32,2.15,.15,.32,i%2?gold:red,0,0,.22);
  for(let i=0;i<3;i++){
    const z=3.16+i*.84;
    a.box(3.7,1.19,z,.92,.1,.71,0xffdfa6);
    glow.prim(UNIT.ico1,4.05,1.43,z,.34,.43,.34,[0x3eeadd,0xffb95d,0xb494ff][i]);
  }
  // Inlaid compass and worn slate lead from the lift to the pier.
  for(let i=-5;i<=5;i++)for(let j=-4;j<=8;j++){
    if(Math.abs(i)>=4&&Math.abs(j)<2)continue;
    a.box(i,.008,j,.982,.016,.98,[0x454c64,0x505369,0x414962][Math.floor(rand()*3)]);
  }
  for(const [d,y,c] of [[4.1,.024,gold],[3.96,.031,teal],[3.76,.038,rock]])
    a.prim(UNIT.cyl16,0,y,0,d,.012,d,c);
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    a.box(1.6*Math.sin(t),.05,1.6*Math.cos(t),i%4?.07:.16,.01,i%4?.25:.52,gold,0,t);
    if(i%2===0)a.box(.76*Math.sin(t),.06,.76*Math.cos(t),.12,.014,1.1,i===8?red:gold,0,t);
  }
  a.prim(UNIT.cyl16,0,.076,0,.64,.02,.64,teal);
  for(const s of [-1,1]){
    for(let j=0;j<16;j++)a.box(s*(1.29+rand()*.08),.024,2.37+j*.36,.085,.012,.21,gold);
    for(const z of [-2.25,2.25]){
      a.box(s*4.85,2.51,z,.85,1.77,.06,s<0?red:teal);
      for(const y of [1.69,3.34])a.box(s*4.85,y,z,.89,.07,.1,gold);
      for(const q of [-1,1])glow.box(s*4.85,2.53+q*.118,z,.44,.067,.085,0xffcc73,0,0,-s*q*.61);
    }
    for(const z of [-7.5,-5,-3]){
      a.prim(UNIT.cyl,s*1.52,.7,z,.34,.12,.34,gold);
      glow.prim(UNIT.cyl,s*1.52,.9,z,.19,.33,.19,0xffbb64);
    }
    for(let j=0;j<14;j++){
      const x=s*(1.8+rand()*2.8),z=-4.42+rand()*.44,k=.19+rand()*.56;
      a.prim(UNIT.ico1,x,k*.18,z,k*1.3,k,k,0x3e4357);
    }
    a.box(s*1.38,2.3,-9,.045,5.72,.045,0xd6bd93,0,0,s*.51);
    for(let i=0;i<3;i++)a.box(s*(2.25+i*.33),.53+i*.15,-8.94,.38,.35,1.86,wood);
  }
  a.box(-.54,4.74,-9,1.1,.46,.065,red);
  a.box(-.66,4.74,-8.95,.27,.27,.04,gold,0,0,.785);
  const group=new T.Group();
  group.position.y=-18;
  group.add(new T.Mesh(a.build(),new T.MeshLambertMaterial({vertexColors:true})),
    new T.Mesh(glow.build(),new T.MeshBasicMaterial({vertexColors:true})));
  scene.add(group,new T.HemisphereLight(0xbdcdff,0x957383,1.32));
  for(const [x,z,c] of [[-3,4,0x32faff],[3,4,0xffbe65],[0,-6,0x9ddfff],[0,0,0xffd49b],[-9,0,0xff9141],[9,0,0xffbc5d]]){
    const lamp=new T.PointLight(c,z===-6?89:34,9);
    lamp.position.set(x,2.6,z);group.add(lamp);
  }
  return scene;
}
