import * as T from 'three/webgpu';
import { arsenalItem, type ArsenalItem } from '../../core/Arsenal';
import { GeoAcc, UNIT, sharedMat } from '../../world/Geo';
import { loft, ring, shade, type V3 } from '../creatures/Sculpt';
import { adorn, enamel, carvedStock } from './ArsenalArt';
import { meleeModel, sidearm } from './Handcraft';
import { markSurface, markInlay, surfaceGeometry, glimmer } from './Surfaces';
import { inspections } from './Inspection';
import { spinTint } from './PistolSpin';
import { fieldModel } from './FieldArms';
import { isFieldWeapon } from '../../sim/FieldCaches';
import { closed,metres } from './Tailoring';
import { items,presentation,type Item } from './Poses';

const iron=0x353130,black=0x201e21,edge=0x59504a,brass=0xe5a043,oak=0x904826;
const colours={
  rifle:[0x656736,0x393729,540,755,328,280],
  carbine:[0x525c47,0x373837,468,618,268,257],
  smr:[0x42534c,0x303637,372,465,245,204],
  lmg:[0x696540,0x474336,596,899,368,315],
  dmr:[0x854928,0x37322e,565,945,348,280],
  pdw:[0x384f53,0x36393a,299,342,215,169]
};
type Long=keyof typeof colours;
function bevel(a:GeoAcc,x:number,y:number,z:number,width:number,height:number,depth:number,c:number,b=4){
  if(Math.min(width,height,depth)<=7){a.box(x,y,z,width,height,depth,c);return;}
  const cut=Math.min(b,width*.28,height*.28,depth*.27);
  const profile=(l:number,inset:number):V3[]=>{
    const w=width/2-inset,h=height/2-inset,k=cut*.88;
    return [[-w+k,h],[w-k,h],[w,h-k],[w,-h+k],[w-k,-h],[-w+k,-h],[-w,-h+k],[-w,h-k]].map(([u,v])=>[x+u,y+v,z+l]);
  };
  const d=depth/2;
  loft(a,[profile(-d,cut*.62),profile(-d+cut,0),profile(d-cut,0),profile(d,cut*.62)],
    (_,n)=>Math.abs(n.z)>.25&&Math.abs(n.z)<.99?shade(c,1.095):n.y<-.4?shade(c,.74):n.y>.5?shade(c,1.045):c,closed);
}
function barrel(a:GeoAcc,x:number,y:number,start:number,end:number,r:number,c:number){
  if(end-start<=12){a.prim(UNIT.cyl,x,y,(start+end)/2,2*r,end-start,2*r,c,Math.PI/2);return;}
  const section=(z:number,k:number)=>ring('z',[x,y,z],r*k,r*k,10);
  const b=Math.min(2,(end-start)*.3);
  loft(a,[section(start,.88),section(start+b,1),section(end-b,1),section(end,.88)],(_,n)=>Math.abs(n.z)>.2&&Math.abs(n.z)<.95?shade(c,1.12):c,closed);
}
function pin(a:GeoAcc,x:number,y:number,z:number,r=3,c=brass){
  a.prim(UNIT.cyl,x,y,z,r*2,3,r*2,c,0,0,Math.PI/2);
}
function handle(a:GeoAcc,id:Item){
  const start=a.pos.length;
  const {at:[x,cy,cz],angles:[tilt]}=presentation(id).right;
  const y=cy*1000,z=cz*1000;
  a.box(0,y,z,x*2000,111,44,0x522e22,tilt);
  a.box(0,y-54,z+9,x*2000+4,12,49,black,tilt);
  for(const s of [-1,1]){
    a.box(s*x*1000,y,z,3,96,36,oak,tilt);
    pin(a,s*(x*1000+2),y-39,z+6);
  }
  markSurface(a,start,'hide');
}
function longModel(a:GeoAcc,id:Long,length:number,finish?:number[],item?:ArsenalItem){
  const [paint,body,front,,back,join]=colours[id], tint=finish?.[0]??paint;
  const support=presentation(id).left!.at;
  const w=-support[0]*2000,h=-support[1]*2000;
  const wide=id==='lmg'?65:55;
  bevel(a,0,0,(70-join)/2,wide,84,join+70,finish?.[1]??body,8);
  const end=back*(item&&item.variant%2 ? .74 : .84);
  if(item)carvedStock(a,item,end,tint);
  bevel(a,0,38,(64-join)/2,wide+1,15,join+65,iron);
  for(const s of [-1,1]){
    const x=s*wide/2;
    bevel(a,x,13,-32,4,17,71,black,1);
    bevel(a,x+s*1.4,16,-34,3,4,56,edge,1);
    pin(a,x,-25,47,6,edge);pin(a,x+s,-25,47,3,iron);
    pin(a,x,-24,-74,3);

  }
  handle(a,id);
  const drop=id==='lmg'?18:12;
  a.box(0,-60-drop,-42,13,7,97,iron).box(0,-45-drop/2,-88,13,32+drop,9,iron);
  barrel(a,0,11,-length,-front+8,id==='lmg'?13:9,iron);
  barrel(a,0,11,-length-10,-length+32,15,black);
  barrel(a,0,11,-front-23,-front+5,17,black);
  bevel(a,0,3,-(front+join)/2,w-4,h-4,front-join+5,tint,7);
  const fore=a.pos.length;
  bevel(a,0,-10,-(front+join)/2,w,h-19,front-join-5,id==='pdw'?edge:oak,6);
  markSurface(a,fore,'timber');
  for(const side of [-1,1]){
    const x=w*.5*side;
    for(let z=join+20;z<front-10;z+=26){
      bevel(a,x,h/2-10,-z,3,10,14,black,1);
      if(h>62)bevel(a,x,-h/2+10,-z,3,6,14,0x40231c,1);
    }
    for(const y of [-19,-6,7])pin(a,x,y,-join-11,2.4);
    const badge=-join-42;
    bevel(a,x,-6,badge,5,14,29,0x502d18,2);
    bevel(a,x+side*3,-5,badge,6,11,26,brass,2);
    pin(a,x+side*6,-5,badge,6,0xffcb59);
  }
  bevel(a,0,47,-88,35,9,274,black);
  for(let z=38;z>-222;z-=23)bevel(a,0,53,z,37,7,13,iron,2);
  const sightZ=id==='pdw'?-83:id==='smr'?-101:-121;
  if(id==='dmr'){
    barrel(a,0,88,-270,-12,27,iron);
    for(const z of [-278,-205,-75,-32]){
      barrel(a,0,88,z,z+25,32,black);barrel(a,0,88,z+1,z+6,33,brass);
    }
    barrel(a,0,88,-9,-4,23,0x27404a);
    bevel(a,0,65,-137,29,41,92,black);
  }else{
    bevel(a,0,59,sightZ,65,10,48,black);
    for(const s of [-1,1])bevel(a,s*26,83,sightZ,8,48,23,black,2);
    bevel(a,0,106,sightZ,59,9,24,black,2);
    bevel(a,0,110,sightZ+3,41,2,12,edge,1);
    bevel(a,0,45,-front+9,8,31,11,black,2);
    bevel(a,0,34,-front+9,30,12,21,iron);
  }
  if(item)adorn(a,item,wide,end,front,length,tint);
  return sightZ;
}

export function gear(a:GeoAcc,id:Item,finish?:number[]){
  switch(id){
    case 'pistol':
      handle(a,id);
      bevel(a,0,28,-72,37,44,207,finish?.[0]??iron,6);
      bevel(a,0,0,-68,32,20,166,black);
      bevel(a,0,55,-164,6,11,9,brass);
      for(const s of [-1,1]){
        bevel(a,s*11,54,19,8,11,14,black);
        for(let z=-16;z<=20;z+=7)a.box(s*18.5,30,z,2,23,3,edge,-.25);
        pin(a,s*18,13,-50,4);
      }
      break;
    case 'optic':
      bevel(a,0,3,-92,93,27,68,iron);
      for(const x of [-38,38]){
        barrel(a,x,0,-187,-31,34,0x485340);
        for(const z of [-191,-148,-64])barrel(a,x,0,z,z+18,37,iron);
        barrel(a,x,0,-46,-20,29,black);barrel(a,x,0,-26,-21,30,brass);
        barrel(a,x,0,-21,-18,23,0x5e91a1);barrel(a,x,-2,-18,-17,19,0x25364a);
        barrel(a,x-6,6,-17,-16,7,0x6a98ae);
      }
      barrel(a,0,13,-124,-78,14,brass);break;
    case 'medkit':
      bevel(a,0,-18,-120,190,126,87,0xe3d3b5,13);
      bevel(a,0,-18,-75,111,92,10,0xf4e6cd);
      for(const s of [-1,1]){
        bevel(a,s*69,-18,-120,18,131,91,0x883334);
        bevel(a,s*69,16,-73,21,15,7,brass);
        bevel(a,s*39,51,-120,12,32,19,iron);
      }
      bevel(a,0,67,-120,89,12,21,oak);
      bevel(a,0,-18,-68,68,21,6,0x247354);bevel(a,0,-18,-67,21,68,6,0x247354);break;
    case 'bandage':
      barrel(a,0,-3,-155,-83,38,0xe0c9a2);
      bevel(a,0,-4,-120,115,69,57,0xf8e7c9,11);
      for(let z=-147;z<-90;z+=12)bevel(a,0,-4,z,116,72,6,0xe1d2b6,1);
      bevel(a,0,-3,-82,32,10,5,0x247354);bevel(a,0,-3,-81,10,32,5,0x247354);break;
    case 'repair':
      handle(a,id);bevel(a,0,-3,-75,55,65,207,0xd39127,10);
      bevel(a,0,36,-61,44,33,109,0x465c6a);
      barrel(a,0,0,-329,-168,12,edge);barrel(a,0,0,-208,-165,25,black);
      barrel(a,0,0,-336,-312,19,brass);
      for(const s of [-1,1])for(let i=0;i<6;i++)a.box(s*28,3,-52-i*12,2,23,5,iron,.18);
      barrel(a,0,0,27,31,18,iron);barrel(a,0,0,31,33,13,brass);break;
    case 'ammo':
      bevel(a,0,-30,-140,222,131,131,0x505833,9);
      bevel(a,0,34,-140,231,19,142,0x323923);
      for(const s of [-1,1]){
        bevel(a,s*82,-28,-141,16,139,137,iron);
        bevel(a,s*82,13,-69,23,33,9,brass);
        bevel(a,s*47,52,-140,12,30,24,edge);
      }
      bevel(a,0,66,-140,106,13,24,oak);
      for(let i=-1;i<=1;i++)a.box(i*18,-27,-73,11,31,4,brass,0,0,-.27);break;
    case 'grenade':
      // A cone of pressed enamel, with the camp's gilt seed seal.
      for(let i=0;i<3;i++)for(let j=0;j<8;j++){
        const t=(j+i*.5)*Math.PI/4, r=i===0?32:36;
        a.prim(UNIT.ico,Math.cos(t)*r,i*17-23,-100+Math.sin(t)*r,10,28,24,
          i===2?0xb07e39:j%2?0x496950:0x3b5446,.1,-t);
      }
      loft(a,[-51,-43,-24,16,36,41].map((y,i)=>ring('y',[0,y,-100],[20,31,37,37,29,19][i],[20,31,37,37,29,19][i],12)),0x505736,closed);
      for(const y of [-23,11,29])a.prim(UNIT.cyl,0,y,-100,y===29?69:77,5,y===29?69:77,y===29?brass:0x303522);
      bevel(a,0,48,-99,32,23,29,iron);bevel(a,9,60,-92,48,9,18,edge);break;
    case 'sandbag':
      for(let i=0;i<2;i++){
        const y=-51+i*59;
        loft(a,[-219,-202,-147,-84,-65].map((z,j)=>ring('z',[0,y,z],j===0||j===4?99:119,j===0||j===4?21:36,12,{jitter:.06,seed:j})),i?0xc7ab74:0xa89265,closed);
      }
      for(const x of [-60,60]){
        bevel(a,x,-22,-141,19,128,156,0x765034);
        bevel(a,x,3,-61,24,20,6,brass);
      }break;
  }
}

export function buildModel(id:Item,material:T.Material=sharedMat,finish?:number[],item?:ArsenalItem):Model{
    item??=arsenalItem(id);
    const melee=item?.family==='melee';
    const paint=item?enamel(item,finish):finish;
    const a=new GeoAcc(),long=!melee&&id in colours,gun=long||(!melee&&id==='pistol');
    const key=item?.id??id;
    const tint=inspections[key as keyof typeof inspections]?.color??spinTint(key)??item?.color;
    const finishMesh=(g:T.BufferGeometry,raw:GeoAcc)=>material.userData.craft?surfaceGeometry(g,raw,tint):g;
    if(isFieldWeapon(id)) {
      handle(a,id);
      const field=fieldModel(id,a,material);
      finishMesh(field.mesh.geometry,a);
      if(field.mag&&material.userData.craft)surfaceGeometry(field.mag.geometry,undefined,tint);
      return field;
    }
    const length=long?colours[id as Long][3]+(item?(item.variant%4)*19:0):0;
    const sightZ=long?longModel(a,id as Long,length,paint,item):0;
    if(melee&&item)meleeModel(a,item,paint![0]);
    else if(!long){
      gear(a,id,paint);
      if(item)sidearm(a,item,paint![0]);
    }
    const mesh=new T.Mesh(finishMesh(metres(a),a),material);
    mesh.name=item?.id??id;mesh.frustumCulled=false;
    const muzzle=new T.Vector3(0,long?.011:.03,long?-(length+10)*.001:-.19);
    const sight=new T.Vector3(0,id==='pistol'?.057:id==='dmr'?.088:id==='optic'?0:.083,sightZ*.001);
    const box=id==='lmg',pistol=id==='pistol',depth=box?126:pistol?40:61;
    const width=box?105:pistol?24:35;
    const height=(box?120:pistol?101:id==='pdw'||id==='smr'?175:142)-(item&&!pistol?item.variant%3*13:0);
    const magPos=new T.Vector3(0,pistol?-.019:-.041,pistol?.008:id==='pdw'?-.111:box?-.14:-.148);
    let mag:T.Mesh|null=null;
    if(gun){
      const b=new GeoAcc();
      bevel(b,0,-height/2,0,width,height,depth,item?paint![2]:(box?0x515534:black),5);
      for(let k=-1;k<=1;k++)bevel(b,0,-height*.49,k*depth*.23,width+3,height*.72,5,box?0x646846:iron,1);
      bevel(b,0,-height,0,width+5,10,depth+5,iron,2);
      if(item&&!pistol){
        const trim=b.pos.length;
        bevel(b,0,-height+14,0,width+5,6,depth+4,item.variant%2?brass:item.color,2);
        markInlay(b,trim,.54);
      }
      mag=new T.Mesh(finishMesh(metres(b),b),material);mag.position.copy(magPos);mesh.add(mag);
    }
    const glow=item?.family==='hunt'?(['split','heart','wings'] as const)[item.variant%3]:
      item?.family==='launcher'?'star':item?.id==='winterblade'?'ice':undefined;
    const pulse=glow&&material.userData.craft?glimmer(mesh.geometry,glow):undefined;
    return {base:id,melee,mesh,muzzle,sight,pulse,dot:long&&id!=='dmr',mag,magPos,magEdge:new T.Vector3(-width*.0005,-height*.001-.006,0)};
}
export function buildModels(material:T.Material=sharedMat,finish?:number[]){
  const models={} as Record<Item,Model>;
  for(const id of items)models[id]=buildModel(id,material,finish);
  return models;
}
export interface Model {
  base:Item; melee:boolean;
  mesh:T.Mesh; muzzle:T.Vector3; sight:T.Vector3; dot:boolean;
  mag:T.Mesh|null;magPos:T.Vector3;magEdge:T.Vector3;
  pulse?:(phase:number)=>void;
  setCharge?:(fraction:number)=>void;
}
