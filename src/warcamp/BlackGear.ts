import * as T from 'three/webgpu';
import type {ArsenalId} from '../core/BlackArsenal';
import {GeoAcc,UNIT,release,sharedMat} from '../world/Geo';
import {tri,type V3} from '../render/creatures/Sculpt';
import type {GearSockets} from './CarriedGear';

type Piece=Exclude<ArsenalId,'raven'>;
const steel=0x333e4b, coal=0x10151f, edge=0x96a9b7, brass=0xb78845, bone=0xf0dcaf, red=0xb02025;
const sides=[-1,1];
// All dimensions in millimetres. The display faces +Z.
function mask(a:GeoAcc){
  a.prim(UNIT.ico1,0,-8,0,189,115,154,coal)
    .prim(UNIT.ico1,0,7,30,169,90,112,steel)
    .prim(UNIT.ico,0,-15,67,142,66,43,coal);
  for(const s of sides){
    a.box(s*94,-1,-41,32,61,143,steel,0,-s*.34,.16*s)
      .box(s*88,12,12,38,52,61,edge,0,s*.5,-s*.37)
      .box(s*54,27,64,81,15,14,bone,0,s*.38,s*.29)
      .prim(UNIT.ico1,s*67,14,55,65,27,43,coal,0,s*.56,s*.27)
      .box(s*62,14,78,36,6,5,red,0,s*.56,s*.27)
      .box(s*11,12,85,13,28,9,coal,0,0,-s*.32)
      .prim(UNIT.ico,s*109,0,-6,16,16,16,brass);
    for(let i=0;i<3;i++){
      a.box(s*(8+i*15),-23,88-i*i,8,21+i*5,11,bone,0,s*i*.12,s*.08*i);
    }
    a.prim(UNIT.cone,s*57,-31,74,21,71,19,bone,Math.PI,0,-s*.15);
  }
}
function pauldron(a:GeoAcc){
  for(let i=2;i>=0;i--){
    const y=46-i*61,x=i*21;
    a.prim(UNIT.ico1,x,y,0,321-i*38,180,351-i*30,steel)
      .prim(UNIT.ico1,x,y+10,0,322-i*38,176,352-i*30,i===1?0x711622:coal)
      .prim(UNIT.ico1,x,y-11,0,306-i*38,152,350-i*30,brass);
    for(const s of sides)a.prim(UNIT.ico,x+53,y,s*(157-i*15),22,22,22,brass);
  }
  for(let i=0;i<3;i++){
    const x=69+i*26,z=(i-1)*93;
    a.prim(UNIT.ico1,x,107,z,67,56,70,brass)
      .prim(UNIT.cone,x+23,145,z,53,i===1?128:96,53,edge,0,0,-.52);
  }
  for(const s of sides)a.box(21,47,s*173,47,47,7,brass,0,0,.785)
    .box(21,47,s*178,31,31,6,red,0,0,.785);
}
function sabre(a:GeoAcc){
  a.prim(UNIT.ico1,0,123,0,55,47,48,brass).box(0,62,0,31,119,29,coal)
    .box(0,0,0,177,17,31,brass,0,0,.09).box(0,-15,0,83,39,27,steel);
  for(let i=0;i<7;i++)a.box(0,16+i*14,0,34,7,32,i===3?brass:red,0,0,.22);
  for(const s of sides){
    a.prim(UNIT.ico,s*86,s*8,0,30,29,32,brass)
      .box(0,0,s*19,29,29,9,red,0,0,.785);
    const f=(p:number[],q:number[],r:number[],c:number)=>{
      const v=(p:number[]):V3=>[p[0],p[1],p[2]*s];
      const d=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      tri(a,v(p),v(d*s>0?q:r),v(d*s>0?r:q),c);
    };
    const l=[-34,-29,0],m=[-14,-29,10],r=[40,-29,0],u=[-20,-263,0],v=[-2,-206,9],w=[11,-231,6],tip=[47,-163,0];
    f(l,m,u,edge);f(m,v,u,edge);f(m,r,v,steel);f(r,tip,v,steel);f(v,tip,w,0x56697c);
    a.box(-8,-102,10,5,119,2,brass,0,0,.07);
  }
}
function tags(a:GeoAcc){
  for(const s of sides){
    for(let i=0;i<11;i++)a.prim(UNIT.ico,s*(78-i*7),-9*i,0,10,11,11,i%2?edge:steel);
    const x=s*20,y=-134+s*10,z=s*6;
    a.box(x,y,z,49,82,8,coal,0,0,s*.23).box(x,y,z+4,44,77,5,s>0?edge:brass,0,0,s*.23);
    for(let i=0;i<4;i++)a.box(x+(i-1)*s*2,y+9-i*9,z+8,29-i*3,4,2,steel,0,0,s*.23);
    a.prim(UNIT.ico,x-s*7,y+27,z+8,12,12,8,coal);
  }
}
function cape(a:GeoAcc){
  // Pleated standard with separate torn ends, reverse lining and gilded central chevron.
  const ends=[697,762,721,866,788,921,842,704,780,688];
  for(let i=0;i<9;i++){
    const at=(j:number,y:number):V3=>[(j-4.5)*(48+y*.017),-y,y*.205+(j%2)*18];
    const l=at(i,0),r=at(i+1,0),b=at(i,ends[i]),c=at(i+1,ends[i+1]);
    const dye=i===0||i===8?0x8e1723:i===4?0x313641:i%2?coal:0x1e2630;
    tri(a,l,b,r,dye);tri(a,b,c,r,dye);tri(a,l,r,b,red);tri(a,b,r,c,red);
  }
  for(const s of sides){
    for(let i=0;i<3;i++){
      const y=200+i*74,z=y*.205+24;
      a.box(s*92,-y,z,214,30,10,i===0?bone:brass,-.20,0,s*.52);
    }
    a.prim(UNIT.ico,s*156,-18,23,42,42,31,brass);
  }
  a.box(0,-325,103,43,346,17,coal,-.2)
    .box(0,-325,115,19,318,9,bone,-.2)
    .box(0,-195,93,70,70,18,brass,-.2,0,.785)
    .box(0,-195,106,46,46,15,red,-.2,0,.785);
}
export function blackMesh(id:Piece){
  const a=new GeoAcc();
  ({mask,pauldron,sabre,tags,cape})[id](a);
  const mesh=new T.Mesh(a.build().scale(.001,.001,.001),sharedMat);
  mesh.name='Black Arsenal · '+id;
  return mesh;
}
// Local muzzle lengths before the head rig applies character and coat scaling.
const muzzle={fox:209,badger:196,rabbit:166,otter:176,stag:262,owl:138,squirrel:157,beaver:185};
export class BlackGear{
  private pieces=new Map<Piece,T.Mesh>();
  private covered?:{cloth:T.Object3D;visible:boolean};
  private time=0;
  constructor(private w:{actor:GearSockets}){}
  set(ids:readonly ArsenalId[]){
    if(!ids.includes('cape')&&this.covered){
      this.covered.cloth.visible=this.covered.visible;
      this.covered=undefined;
    }
    for(const [id,item] of this.pieces)if(!ids.includes(id)){
      item.removeFromParent();release(item);item.geometry.dispose();this.pieces.delete(id);
    }
    for(const id of ids)if(id!=='raven'&&!this.pieces.has(id))this.pieces.set(id,blackMesh(id));
  }
  tick(dt:number,reduced:boolean){
    this.time+=dt;
    const actor=this.w.actor,shoulder=actor.rightShoulder;
    const swing=reduced?0:.04*Math.sin(this.time*3.3);
    for(const [id,item] of this.pieces){
      const parent=id==='mask'?actor.headSocket:id==='sabre'?actor.beltSocket:shoulder.parent;
      if(!parent)continue;
      if(item.parent!==parent)parent.add(item);
      if(id==='mask'){
        const length=muzzle[actor.gearSpecies];
        item.position.set(0,.112,-length*.00083);
        item.rotation.y=Math.PI;
        item.scale.set(actor.gearSpecies==='beaver'?1.23:1,1,length/205);
      }else if(id==='pauldron'){
        item.position.copy(shoulder.position);item.position.x+=.044;
      }else if(id==='sabre'){
        item.position.set(-.273,.048,.151);item.rotation.set(-.48,-.7,.15+swing);
      }else if(id==='tags'){
        item.position.set(0,shoulder.position.y,-.245);item.rotation.set(.13,Math.PI,swing);
      }else{
        const cloth=actor.outerCloak;
        if(cloth){
          if(this.covered?.cloth!==cloth)this.covered={cloth,visible:cloth.visible};
          cloth.visible=false;
        }
        item.position.set(0,shoulder.position.y+.01,.224);item.rotation.x=-.12+swing;
      }
    }
  }
  dispose(){this.set([]);}
}
