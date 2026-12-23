import * as T from 'three/webgpu';
import type {Game} from '../Game';
import {GeoAcc,sharedMat,UNIT} from '../world/Geo';
import {MAT_STONE,MAT_WOOD,type Collider} from '../world/Colliders';
import {trainingBoat} from '../render/TrainingSites';
import {lodgeArt} from '../warcamp/LodgeArt';
import {quad,type V3,transformSince} from '../render/creatures/Sculpt';
import {standard} from '../world/CampDetails';
import {campPlant,rosette,spires} from '../warcamp/CampFlora';
import {rim} from '../warcamp/IronwildMechanics';
import {trails} from './Trails';

type Plant=Parameters<typeof campPlant>[0];
// CPU source moulds only. One combined, disposable drawing per streaming site.
const plants=new Map<Plant,T.BufferGeometry>();
const solids=new WeakMap<T.Group,Collider[]>();
const brass=0xe6aa48,iron=0x38333a,bark=0x624032,red=0xb23235,blue=0x315679;
export function dressTrail(i:number,group:T.Group,g:Game):void{
 const a=new GeoAcc(),{x:X,y:Y,z:Z}=group.position;
 const ground=(x:number,z:number)=>g.terrain.heightAt(X+x,Z+z)-Y;
 const blockers:Collider[]=[];
 solids.set(group,blockers);
 function block(x:number,z:number,r:number,h:number,mat=MAT_WOOD){
   const y=Y+ground(x,z);
   blockers.push(g.col.addCyl(X+x,Z+z,r,y-.16,y+h,mat));
 }
 function plant(kind:Plant,x:number,z:number,s=1){
   let model=plants.get(kind);
   if(!model){model=campPlant(kind,false);plants.set(kind,model);}
   const {position:p,normal:n,color:c}=model.attributes;
   const y=ground(x,z),u=Math.cos(2*x+z),v=Math.sin(2*x+z);
   for(let j=0;j<p.count;j++){
     a.pos.push(x+s*(p.getX(j)*u+p.getZ(j)*v),y+s*p.getY(j),z+s*(p.getZ(j)*u-p.getX(j)*v));
     a.nor.push(n.getX(j)*u+n.getZ(j)*v,n.getY(j),n.getZ(j)*u-n.getX(j)*v);
     a.col.push(c.getX(j),c.getY(j),c.getZ(j));
   }
 }
 function rock(x:number,z:number,s:number,moss=true){
   const y=ground(x,z);
   a.prim(UNIT.ico1,x,y+.12*s,z,1.34*s,.91*s,s,0x676265,.13,x,-.18);
   a.prim(UNIT.ico,x+.14*s,y+.34*s,z,1.07*s,.51*s,.88*s,moss?0x80844b:0x9d9385,.17,x,-.06);
   if(s>1)block(x,z,s*.43,.5*s,MAT_STONE);
 }
 function verge(x:number,z:number,kind:Plant='fern'){
   plant(kind,x,z,1.19);plant(kind,x+.55,z-.33,.73);
   rock(x-.44,z+.24,.68);rock(x-.71,z+.49,.29);
   rosette(a,x+.21,ground(x+.21,z+.5),z+.5,.64,x);
 }
 function blooms(x:number,z:number,pigment=0xb665bf){
   spires(a,x,ground(x,z),z,.95,pigment);
   plant('flower',x-.56,z-.13,.75);
 }
 function mast(x:number,z:number,h:number,color:number,yaw=0){
   const y=ground(x,z);
   a.prim(UNIT.cyl,x,y+h*.47,z,.128,h*1.06,.128,bark);
   a.prim(UNIT.cyl,x,y+.19,z,.2,.38,.2,iron);
   for(const t of [.38,h-.16,h])a.prim(UNIT.cyl,x,y+t,z,.18,.08,.18,brass);
   a.prim(UNIT.ico1,x,y+h+.12,z,.21,.31,.21,brass);
   standard(a,x,y+h-.14,z,yaw,h*.37,color);
   block(x,z,.09,h);
 }
 function wheel(x:number,z:number,r:number){
   const y=ground(x,z)+.77*r;
   rim(a,x,y,z,r,.77*r,.18,bark,.025);
   rim(a,x,y,z,r+.03,r-.028,.16,iron,.012);
   for(let j=0;j<5;j++)a.box(x,y,z,.091,1.68*r,.083,0x996438,0,0,j*Math.PI/5);
   a.prim(UNIT.cyl,x,y,z,.31,.28,.31,iron,Math.PI/2);
   a.prim(UNIT.cyl,x,y,z,.17,.32,.17,brass,Math.PI/2);
   if(r>.54)block(x,z,.24,y-ground(x,z)+r);
 }
 function log(x:number,z:number,l:number,angle:number){
   const u=Math.cos(angle),v=-Math.sin(angle);
   const near=ground(x-u*l*.5,z-v*l*.5),far=ground(x+u*l*.5,z+v*l*.5);
   const y=(near+far)*.5+.16,start=a.vertexCount;
   a.prim(UNIT.cyl,x,y,z,.52,l,.52,bark,0,angle,Math.PI/2);
   for(const side of [-1,1]){
     const ax=x+side*u*l*.5,az=z+side*v*l*.5;
     for(const [d,c,k] of [[.43,0xdb9d5e,.02],[.31,0xa26841,.03],[.24,0xd4965a,.04],[.09,bark,.05]])
       a.prim(UNIT.cyl16,ax+side*u*k,y,az+side*v*k,d,.025,d,c,0,angle,Math.PI/2);
   }
   a.prim(UNIT.cyl6,x+.12,y+.29,z,.14,.55,.16,bark,.21,0,.65);
   for(const side of [-1,1])a.prim(UNIT.cyl6,x+.35*side,y-.08,z+.43,.13,1.21,.12,0x755339,1.79,side*.49);
   // Fit both sawn ends to the slope without stretching the end grain.
   const tilt=(far-near)/l;
   transformSince(a,start,new T.Matrix4().set(1,0,0,0, tilt*u,1,tilt*v,-tilt*(x*u+z*v), 0,0,1,0, 0,0,0,1));
   plant('fern',x-.58,z+.48,.85);
 }
 function marker(x:number,z:number,h:number){
   const y=ground(x,z);
   for(const [d,t,w,c] of [[.03,.34,1.15,0x615851],[.24,.14,1,0xa39880],[.65,.82,.79,0x82786c],[1.06,.1,.92,0xb9a886]]){
     a.box(x,y+h*d,z,w,t*h,w*.66,c);
   }
   for(const side of [-1,1]){
     a.box(x,y+h*.72,z+.27*side,.35,.35,.04,iron,0,0,.785);
     a.box(x,y+h*.72,z+.3*side,.25,.25,.034,brass,0,0,.785);
     for(let k=0;k<3;k++)a.box(x,y+h*(.46-.06*k),z+.27*side,.47-k*.05,.019,.03,iron);
   }
   block(x,z,.47,h*1.1,MAT_STONE);
 }
 // A sagging flysheet with four lashed uprights. Its open side faces the trail.
 function shelter(x:number,z:number,panel:number,turn:number){
   const c=Math.cos(turn),s=Math.sin(turn);
   const point=(u:number,v:number)=>[x+c*u+s*v,z-s*u+c*v] as const;
   const h=ground(x,z);
   for(const side of [-1,1])for(const back of [-1,1]){
     const [a0,b0]=point(side*1.45,back*.96),y=ground(a0,b0),top=h+1.92+back*.45;
     a.prim(UNIT.cyl6,a0,(y+top)*.5,b0,.14,top-y+.36,.14,bark);
     for(let j=0;j<3;j++)a.prim(UNIT.cyl,a0,top+.04*j,b0,.2,.037,.2,0xc79854);
     block(a0,b0,.11,top-y+.16);
   }
   const cloth=(u:number,v:number):V3=>{
     const [ax,az]=point(u*1.55,v*1.06);
     return [ax,h+1.94+.49*v-.17*(1-u*u)+.045*Math.cos(u*Math.PI*3)-.14*(1-v*v),az];
   };
   for(let j=0;j<18;j++)for(let k=0;k<8;k++){
     const u=j/9-1,v=k/4-1;
     const p=cloth(u,v),q=cloth(u,v+.25),r=cloth(u+1/9,v+.25),t=cloth(u+1/9,v);
     const color=j===0||j===17||k===7?0xd9aa54:j%6<3?panel:0xe2c384;
     quad(a,p,q,r,t,color);quad(a,t,r,q,p,0x875134);
   }
   const [lampX,lampZ]=point(-1.15,.88);
   lodgeArt(a).lamp(lampX,h+1.91,lampZ,.74);
 }
 // Repeated red crew standards trace the abandoned tow to the roll call.
 switch(i){
   case 0:verge(1.6,-1.2,'bush');blooms(1.4,.5,0xe97f47);break;
   case 1:log(-2.1,-.7,2.3,1.1);verge(-2,1.4);break;
   case 2:
     wheel(1.43,-.53,.62);mast(2.05,.74,2.17,red);
     for(let j=0;j<12;j++){
       const x=.38+.13*Math.sin(.57*j),z=.75+j*.18;
       const first=a.vertexCount;
       rim(a,0,0,0,.12,.078,.034,j%3?iron:brass,.006,10);
       const turn=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.47,Math.PI/2,j%2?Math.PI/2:0,'ZXY'));
       transformSince(a,first,turn.scale(new T.Vector3(1.42,.85,1)).setPosition(x,ground(x,z)+.09,z));
     }
     verge(2.89,.07,'bush');break;
   case 3:mast(-2.9,-1.1,3.52,red);wheel(-2.49,-1.46,.51);rock(-3.1,1.93,1.64,false);break;
   case 4:marker(1.32,.55,1.84);mast(2.25,.95,3.19,red);blooms(1.36,-.18,0xd04139);verge(2.73,-.67);break;
   case 5:mast(-1.23,.31,3.97,red,.37);rock(-2.66,1.1,2.4);verge(-2,-.5);break;
   case 6:verge(-1.68,-.94);blooms(-1.06,.22);blooms(-2.45,-.5);break;
   case 7:shelter(-2.88,1.91,0x397358,1.92);log(-1.12,-2.13,2.75,.46);blooms(-.46,-1.41);plant('sapling',-2.63,-2,1.36);verge(-3,.26);break;
   case 8:log(.37,-1.13,3.12,.16);rock(-1.82,-.62,1.53);blooms(1.4,-.7);verge(1.93,.11);break;
   case 9:marker(-.9,-1.13,1.26);rock(-2,-1.5,1.88);blooms(-1.14,-.35);plant('sapling',1.06,-1.3,1.9);break;
   case 10:verge(-1.76,.68,'bush');rock(-2.2,-.46,1.51);break;
   case 11:shelter(-1.94,-2.76,blue,.31);mast(-3.05,-2.39,3.65,blue);log(-2.12,-1.94,2.43,-.4);verge(2.68,2.1,'bush');break;
   case 12:mast(1.71,-.7,1.62,blue);wheel(-1,-.47,.48);log(-.38,-1.53,3.08,.1);break;
   case 13:rock(-2.21,1.05,2.41,false);rock(-2.55,-.72,1.56);plant('bush',-1.56,1.71);break;
   case 14:marker(-1.68,1.09,2.3);rock(-2.42,2.14,1.42,false);blooms(-1.92,.39,0x89b6da);break;
   case 15:wheel(-.75,.34,.74);wheel(-1.76,.97,.42);mast(1.51,1.66,2.39,0xc97927,1.12);verge(-2.33,1.4);break;
   case 16:{
     const start=a.vertexCount;
     trainingBoat(a);
     transformSince(a,start,new T.Matrix4().makeRotationY(1.38).scale(new T.Vector3(.54,.54,.54)).setPosition(8.5,-Y,.25));
     for(const side of [-1,0,1])block(8.5-side*.39,.25+side*2.05,side===0?1.08:.82,3.2);
     for(const side of [-1,1]){
       const y=ground(4.9,side*1.86);
       a.prim(UNIT.cyl,4.9,y+.44,side*1.86,.24,1.45,.24,bark);
       a.prim(UNIT.cyl,4.9,y+.91,side*1.86,.32,.22,.32,0xdcb474);
       block(4.9,side*1.86,.14,1.2);
     }
     verge(1.94,-1.27,'reed');log(.36,1.94,2.64,.03);plant('reed',2.84,.37,1.1);break;}
   case 17:verge(1.14,.98,'reed');plant('reed',1.73,-1.08);blooms(1.38,-.22,0x659ce0);break;
   case 18:wheel(-2.1,.85,.61);rock(-2.68,-.52,1.8);blooms(-1.68,1.65,0xb465bc);log(-1.05,1.14,2.42,1.19);plant('bush',-1.38,-.76);verge(-1.93,.75,'reed');break;
   case 19:marker(-1.31,-1.3,1.41);verge(1.05,-1.69,'reed');blooms(-1.28,-.64,0xebe2bd);break;
 }
 const mesh=new T.Mesh(a.build(),sharedMat);
 mesh.name=trails[i][3]+' · roadside';mesh.receiveShadow=mesh.castShadow=true;
 group.add(mesh);
}
export function undressTrail(group:T.Group,g:Game):void{
 for(const col of solids.get(group)??[])g.col.remove(col);
 solids.delete(group);
}
