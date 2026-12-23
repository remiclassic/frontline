import {installStudy} from './WestWood';
import {MAT_STONE,MAT_WOOD,type ColliderWorld} from './Colliders';
import type {NavGrid} from './NavGrid';
import {hash2,TAU} from '../core/math';
import {specimen,widths,lengths,type Family} from './Understory';
import {CoverField} from '../render/CoverField';
import {worldMat,foliageMat} from '../render/Look';
import {WORLD_HALF} from './Layout';
import type {VegLod} from '../render/VegLod';
import type {Object3D} from 'three/webgpu';

export const habitats={
  woodland:{tree:'oak',leaf:0,rock:11,flower:10,herb:0,cap:1},
  autumn:{tree:'maple',leaf:1,rock:14,flower:12,herb:14,cap:2},
  pine:{tree:'crownpine',leaf:2,rock:15,flower:11,herb:1,cap:3},
  ancient:{tree:'wisteria',leaf:0,rock:13,flower:13,herb:2,cap:5},
  winter:{tree:'snowpine',leaf:2,rock:12,flower:14,herb:14,cap:7},
  mountain:{tree:'fir',leaf:8,rock:14,flower:11,herb:14,cap:2}
};
type Habitat=keyof typeof habitats;
const budget={mobile:.36,low:.46,medium:.68,high:.88,ultra:1};
type Height=(x:number,z:number)=>number;
export function dressGrove(query:URLSearchParams,touch:boolean,inst:Record<string,number[]>,height:Height,
  clear:(x:number,z:number)=>boolean,veg:VegLod,group:Object3D,col:ColliderWorld,nav:NavGrid){
  const mode=query.get('grove');
  if(mode==='V3'){
    const choice=query.get('stone');
    return installStudy(veg,group,height,col,nav,touch,choice==='mossLive'||choice==='mossOpt'||choice==='moss'||choice==='family'||choice==='V4opt'||choice==='V4'||choice==='A'||choice==='B'?choice:'C',inst);
  }
  if(mode==='V2')return installStudy(veg,group,height,col,nav,touch);
  if(mode!=='A'&&mode!=='B'&&mode!=='C')return;
  const density={A:.32,B:.69,C:1}[mode];
  const quality=query.get('quality') as keyof typeof budget;
  const detail=touch?budget.mobile:Object.hasOwn(budget,quality)?budget[quality]:budget.high;
  const forced=query.get('habitat') as Habitat;
  const batches=new Map<string,{family:Family,i:number,tree:string,data:number[],major:boolean}>();
  const inside=(x:number,z:number)=>Math.hypot(x+96,z+17)<29;
  // The offline field study has a hand-set foreground. All tiers share these footprints.
  function anchor(type:string,x:number,z:number,s:number,yaw:number){
    if(!clear(x,z))return;
    const y=height(x,z),rock=type==='rock',log=type==='log';
    const r=s*(rock?.42:log?.21:.27);
    (inst[type]??=[]).push(x,y-(rock?s*.12:0),z,s,1,yaw,1,1,1);
    if(log)col.addBox(x,z,s*1.58,r,yaw,y-.28,y+s*.39,MAT_WOOD);
    else col.addCyl(x,z,r,y-.42,y+(rock?r:s*.45),rock?MAT_STONE:MAT_WOOD);
    nav.blockRect(x,z,log?s*1.58:r,r,yaw,false);
  }
  anchor('rock',-85.2,-18.15,2.36,.4);
  anchor('log',-84.3,-13.97,.93,.55);
  anchor('stump',-86.2,-11.8,1.24,2);
  anchor('rock',-89.4,-15.7,1.52,1);
  anchor('rock',-93.5,-21.3,2.85,.85);
  anchor('log',-94.2,-12.3,1.03,2.1);
  const tops=new Map<number,number>();
  for(const type of ['rock','log','stump','oak','maple','wisteria','pine','crownpine','fir','cedar','broad','birch']){
    const list=inst[type];
    if(!list)continue;
    const keep:number[]=[];
    for(let j=0;j<list.length;j+=9){
      const [x,y,z,size,aspect,yaw]=list.slice(j,j+6);
      const roll=(k:number)=>hash2(Math.floor(x*100),Math.floor(z*100),k+739);
      const stone=type==='rock',timber=type==='log'||type==='stump',major=stone||timber;
      if(!major||!inside(x,z))keep.push(...list.slice(j,j+9));
      if(!inside(x,z))continue;
      const habitat:Habitat=Object.hasOwn(habitats,forced)?forced:type==='maple'?'autumn':type==='wisteria'?'ancient':
        /pine|fir|cedar/.test(type)?'pine':'woodland';
      const h=habitats[habitat];
      function place(family:Family,i:number,X:number,Y:number,Z:number,s:number,a:number,sy=1,anchor=false){
        const tree=family==='Timber'||family==='Stump'?h.tree:'oak';
        const key=[family,i,tree,anchor].join('/');
        let b=batches.get(key);
        if(!b)batches.set(key,b={family,i,tree,data:[],major:anchor});
        const tone=.84+.32*hash2(X*73,Z*73,19);
        b.data.push(X,Y,Z,s,sy,a,tone,tone,tone);
      }
      if(stone){
        // Reuse authoritative rock centre, radius and top plane.
        const i=Object.hasOwn(habitats,forced)?h.rock:roll(10)>.5?13:15,s=size*.87/widths[i];
        let top=tops.get(i);
        if(top===undefined){
          const model=specimen('Stone',i);
          top=model.boundingBox!.max.y;
          tops.set(i,top);
          model.dispose();
        }
        place('Stone',i,x,y,z,s,yaw,size*aspect*.54/(top*s),true);
      }else if(timber){
        const log=type==='log',i=x===-84.3?9:x===-86.2?5:log?[0,1,3,8,9][Math.floor(roll(20)*5)]:[0,2,3,4,5][Math.floor(roll(20)*5)];
        place(log?'Timber':'Stump',i,x,height(x,z)-.025,z,size*(log?3.32/lengths[i]:.76),yaw,aspect,true);
      }
      const base=stone?size*.44:timber?.48:.59+size*.19;
      if(x===-85.2||x===-84.3||x===-86.2){
        if(stone){
          place('Stone',9,-84.51,height(-84.51,-18.94),-18.94,1,1);
          place('Stone',6,-84.1,height(-84.1,-17.43),-17.43,1,.4);
          place('Herb',10,-84.83,height(-84.83,-16.99),-16.99,1.12,.3);
        }
        place('Fungi',1,x+.51,height(x+.51,z+base*.76),z+base*.76,1.24,.85);
        place('Herb',0,x+.68,height(x+.68,z-base*.83),z-base*.83,1.14,.8);
        if(mode!=='A'&&stone){
          for(let k=0;k<5;k++){
            const X=-83.4-roll(k+62)*1.87,Z=-15.6+roll(k+21)*1.05;
            place('Stone',k%2?4:2,X,height(X,Z)-.018,Z,1.13,k*2.4);
            place('Litter',1,X,height(X,Z)+.02,Z,1.25,k);
          }
          place('Timber',5,-83.24,height(-83.24,-16.21),-16.21,.59,.84);
        }
        if(mode!=='A')for(let k=0;k<7;k++){
          const X=x+.3+roll(k+61)*1.51,Z=z+roll(k+52)*3-1.5;
          place('Litter',k%2,X,height(X,Z)+.018,Z,1.15,roll(k)*6);
        }
      }
      if(roll(1)>density&&!major)continue;

      const angle=roll(2)*TAU;
      const slope=Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5));
      function scatter(f:Family,id:number,k:number,offset:number,r:number,s=1){
        const a=angle+offset+roll(k+33)*.8,d=base+r*roll(k+76);
        const X=x+d*Math.cos(a),Z=z+d*Math.sin(a),Y=height(X,Z);
        if(!clear(X,Z)||Y<1||Math.abs(height(X+.25,Z)-height(X-.25,Z))>.26||
          Math.abs(height(X,Z+.25)-height(X,Z-.25))>.26)return;
        place(f,id,X,Y-(f==='Stone'?.025:0),Z,s*(.76+.5*roll(k+22)),roll(k+51)*TAU);
      }
      scatter('Herb',h.herb,3,0,.69);
      if(stone||slope>.13||roll(4)<.29){
        scatter('Stone',8,6,2,.47);
        scatter('Stone',5,7,2.5,.79);
      }else if(roll(4)<.55)scatter('Timber',5,7,2,1,.76);
      else scatter('Stump',0,7,2,1,.63);
      if(habitat!=='winter'&&(timber||roll(5)<.48))scatter('Fungi',habitat==='ancient'&&roll(6)<.09?6:h.cap,8,.87,.4);
      for(let k=0;k<Math.round(detail*(mode==='C'?10:7));k++){
        scatter('Litter',k===2&&habitat==='pine'?3:h.leaf,100+k,k*2.4,k*.44+.21);
        if(k%2===0)scatter('Herb',habitat==='winter'?14:k===0?7:k===2?4:h.herb,200+k,k*.87,.92);
      }
      if(roll(8)<.57&&slope<.25)for(let k=0;k<3;k++){
        const X=x+Math.cos(angle+k*.12)*3.1,Z=z+Math.sin(angle+k*.12)*3.1;
        if(clear(X,Z)&&height(X,Z)>1)place('Herb',h.flower,X,height(X,Z),Z,.83+roll(k+27)*.35,k);
      }

    }
    if(type==='rock'||type==='log'||type==='stump')inst[type]=keep;
  }
  for(const [key,{family,i,tree,data,major}] of batches){
    const levels=[false,true].map(far=>specimen(family,i,far,tree,forced==='winter'));
    const field=new CoverField('grove/'+key,levels,family==='Herb'&&i!==7?foliageMat:worldMat,data,WORLD_HALF,undefined,major);
    field.detailScale=detail;
    field.conform(height);
    veg.cover.push(field);
    group.add(...field.meshes);
  }
}
