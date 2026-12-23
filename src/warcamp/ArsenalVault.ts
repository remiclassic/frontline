import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from './Walker';
import {KeepPlan} from './KeepPlan';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';
import {blackMesh} from './BlackGear';
import {ArsenalRaven} from './ArsenalRaven';
import type {ArsenalId} from '../core/BlackArsenal';

export const VAULT_SITE={x:36.5,z:8,yaw:Math.PI/2};
const {x:X,z:Z}=VAULT_SITE,Y=-24;
const station=(s:number,z:number)=>({x:X+s*3.4,z:Z+z,yaw:-s*Math.PI/2});
export const VAULT_RACKS={
  mask:station(-1,4),pauldron:station(-1,0),cape:station(-1,-4),
  tags:station(1,4),sabre:station(1,0),raven:station(1,-4),
  exit:{x:X,z:Z+6.6,yaw:Math.PI}
};
const ids=Object.keys(VAULT_RACKS) as (ArsenalId|'exit')[];
const iron=0x323f4a,edge=0x697786,black=0x10161d,gold=0xb78540,red=0x941f25,ox=0x501c27,fire=0xffac4d,ice=0x9cdefb;
const half=Math.PI/2;
class VaultPlan extends KeepPlan{
  override floor(){return Y;}
  override blocked(x:number,y:number,z:number,r=.34){
    const wall=r<.3?5.45:4.45;
    return Math.abs(x-X)>wall-r||z-Z< -6.65+r||z-Z>7.5-r;
  }
}

// A hooked beak and two stepped, swept wings recur on the yard hatch and lock.
function crest(a:GeoAcc){
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const span=1-j*.16;
      a.box(s*(.14+span*.41),.26-j*.19,.04,span,.124,.087,gold,0,0,s*.43);
    }
    a.box(s*.095,-.16,.08,.13,.72,.095,gold,0,0,-s*.21);
  }
  a.box(.035,.31,.13,.27,.23,.09,gold,0,0,-.2)
    .box(.19,.29,.14,.21,.09,.084,gold,0,0,-.37)
    .box(.08,.34,.19,.07,.045,.02,black);
  return a;
}

function hatch(){
  const a=new GeoAcc().box(0,.015,0,2.55,.14,2.5,black);
  for(let i=-4;i<=4;i++)a.box(.25*i,.097,0,.24,.04,2.25,iron);
  for(const s of [-1,1]){
    a.box(1.16*s,.116,0,.08,.08,2.43,edge).box(0,.116,1.16*s,2.4,.08,.08,edge);
    for(let i=-3;i<=3;i++)a.box(.28*i,.157,s*1.05,.15,.018,.13,gold,0,.34);
    a.box(s*.97,.16,0,.08,.14,.5,red);
  }
  a.prim(UNIT.cyl16,0,.145,0,1.73,.07,1.73,gold)
    .prim(UNIT.cyl16,0,.19,0,1.64,.04,1.64,black);
  return a;
}

function hall(a:GeoAcc,l:GeoAcc){
  a.box(0,-.26,0,12,.45,16,black).box(0,5.74,0,12,.4,16,black);
  for(let i=-5;i<=5;i++)for(let j=-7;j<=7;j++){
    a.box(i,0,j,.989,.05,.989,(i+j)%2?0x364049:0x313b45);
  }
  a.box(0,.026,0,2.47,.018,14.9,ox);
  for(const s of [-1,1]){
    a.box(s*1.15,.04,0,.033,.012,14.7,gold)
      .box(s*5.86,2.72,0,.32,5.65,16,iron)
      .box(0,2.73,s*7.79,12,5.6,.32,iron);
    for(const x of [1.46,4.3])a.box(s*x,.04,0,.095,.024,14.96,black);
    for(let j=-7;j<=7;j++){
      a.box(s*1.45,.056,j,.124,.018,.13,gold,0,.785);
      a.box(s*5.57,1.78,j,.13,3.53,.95,black);
    }
    for(const x of [2.3,4.8])a.box(s*x,5.26,0,.19,.22,15.5,edge);
    for(let i=-3;i<=3;i++){
      a.box(s*5,2.54,i*2,.31,5.18,.26,iron)
        .box(s*4.28,4.54,i*2,2.48,.32,.28,iron,0,0,s*.76)
        .box(s*2.5,5.36,i*2,5,.27,.3,iron);
      if(i%2===0){
        a.box(s*1.46,5.03,i*2,2.12,.32,.36,black);
        l.box(s*1.46,4.86,i*2,1.87,.035,.18,ice);
      }
    }
    for(const z of [-6,-2,2,6]){
      a.box(s*5,1.96,z,.95,3.92,.59,iron)
        .box(s*4.54,1.96,z,.14,3.75,.33,edge);
      for(const y of [.38,3.46])a.box(s*5,y,z,1.14,.5,.86,black).box(s*5,y,z,1.15,.086,.88,gold);
      l.box(s*4.46,2,z,.08,1.45,.085,fire);
      l.box(s*4.27,.048,z,.12,.018,.72,fire);
    }
    // Heavy crimson standards, iron suspension bars, gilt fringe.
    for(const z of [-7.35,7.35]){
      a.box(s*3.62,3,z,1.41,4.01,.09,red).box(s*3.62,5.01,z,1.74,.115,.13,gold);
      for(const t of [-1,1])a.box(s*3.62+t*.602,3,z,.04,4.07,.105,gold);
      for(let i=-4;i<=4;i++)a.box(s*3.62+i*.15,1.25-.086*Math.abs(i),z,.146,.62,.092,red);
    }
  }
  // Armoured floor-to-ceiling rotary seal.
  for(const [r,z,col] of [[5.28,-7.49,black],[4.95,-7.39,edge],[4.65,-7.28,black],[4.15,-7.17,gold],[4,-7.05,iron],[3.58,-6.93,black]]){
    a.prim(UNIT.cyl16,0,2.57,z,r,.17,r,col,half);
  }
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8,x=Math.sin(t),y=Math.cos(t);
    a.box(x*2.33,2.57+y*2.33,-7.07,.42,.42,.41,iron,0,0,-t);
    l.box(x*2.33,2.57+y*2.33,-6.849,.22,.052,.04,fire,0,0,-t);
  }
  // Return lift at the south end.
  for(const s of [-1,1]){
    a.box(s*.84,1.64,7.53,1.63,3.26,.13,black).box(s*1.85,1.74,7.41,.32,3.44,.37,edge);
    l.box(s*1.66,1.65,7.32,.047,3.3,.12,ice);
    l.box(s*.21,1.83,7.37,.58,.086,.11,ice,0,0,s*.67);
  }
  a.box(0,3.42,7.4,4,.36,.47,black);
}
function cabinet(a:GeoAcc,l:GeoAcc,x:number,z:number){
  const s=Math.sign(x);
  a.box(x,.46,z,1,.92,2.85,black).box(x,.91,z,1.1,.1,2.96,gold)
    .box(x,.998,z,1.16,.1,3,iron).box(x+s*.47,2,z,.27,2.3,2.92,iron)
    .box(x+s*.31,2,z,.08,2,2.5,0x171c23).box(x,3.19,z,1.13,.18,2.98,edge);
  for(let j=-4;j<=4;j++)a.box(x+s*.27,2+j*.21,z,.09,.02,2.42,iron);
  for(const t of [-1,1]){
    a.box(x,.5,z+t*.69,1.03,.62,1.24,iron)
      .box(x-s*.54,.61,z+t*.69,.1,.08,.44,gold)
      .box(x,2.1,z+t*1.42,.98,2.16,.084,black);
    l.box(x+s*.19,2.04,z+t*1.19,.055,1.84,.04,fire);
    for(let i=0;i<3;i++)a.prim(UNIT.cyl,x,1.19,z+t*(.92+.11*i),.081,.28,.081,gold);
  }
  l.box(x,3.09,z,.29,.051,2.51,ice);
}

export class ArsenalVault {
  readonly scene=new T.Scene();
  readonly camera:T.PerspectiveCamera;
  private plan=new VaultPlan();
  private steel=new T.MeshLambertMaterial({vertexColors:true});
  private glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  private entry=new T.Group();
  private room=new T.Group();
  private bird?:ArsenalRaven;
  private rackItems=new Map<ArsenalId,T.Object3D>();
  private clock=0;
  get inside(){return this.w.keep===this.plan;}
  get interior():ArsenalVault|undefined{return this.inside?this:undefined;}
  constructor(private g:Game,private w:Walker){
    this.camera=g.gr.camera;
    this.entry.name='Breaker’s Yard · Sealed hatch';
    this.entry.add(new T.Mesh(hatch().build(),sharedMat));
    const emblem=new T.Mesh(crest(new GeoAcc()).build(),sharedMat);
    emblem.rotation.x=-half;emblem.position.y=.235;emblem.scale.setScalar(.68);
    this.entry.add(emblem);
    this.entry.position.set(X-1.75,g.terrain.heightAt(X-1.75,Z),Z);
    this.entry.rotation.y=half;
    g.gr.scene.add(this.entry);
    this.scene.background=new T.Color(0x111620);
    this.room.position.set(X,Y,Z);
    this.scene.add(this.room);
  }
  private build(){
    const a=new GeoAcc(),l=new GeoAcc();
    hall(a,l);
    this.bird=new ArsenalRaven();
    for(const id of ids){
      if(id==='exit')continue;
      const rack=VAULT_RACKS[id],x=Math.sign(rack.x-X)*5,z=rack.z-Z;
      cabinet(a,l,x,z);
      const item=id==='raven'?this.bird.root:blackMesh(id);
      if(id==='raven')item.rotation.y=Math.PI;
      const size=new T.Box3().setFromObject(item).getSize(new T.Vector3());
      const k=id==='raven'?2.85:Math.min(1.63/size.y,1.71/size.x,1.55/size.z,10);
      item.scale.setScalar(k);
      const center=new T.Box3().setFromObject(item).getCenter(new T.Vector3());
      item.position.sub(center);
      const pivot=new T.Group();
      pivot.position.set(x-Math.sign(x)*.25,id==='raven'?2.37:2.03,z);
      pivot.rotation.y=-Math.sign(x)*half;
      if(id==='raven'){
        // Face the workbench aisle. The bird is authored facing -Z, unlike the armour.
        pivot.rotation.y=half-.68;
        const h=2.37-size.y*k/2;
        a.box(x-.25,h-.055,z,.89,.11,1.58,iron)
          .box(x-.1,(h+1)/2,z,.34,h-1,.66,edge);
        l.box(x-.72,h-.055,z,.04,.05,1.44,fire);
        for(const side of [-1,1])l.box(x+.28,2.36,z+side*.8,.06,1.61,.047,ice);
      }
      pivot.add(item);
      this.room.add(pivot);
      this.rackItems.set(id,pivot);
    }
    this.room.add(new T.Mesh(a.build(),this.steel),new T.Mesh(l.build(),this.glow));
    const emblem=crest(new GeoAcc()).build();
    for(const [x,y,z,k] of [[0,2.58,-6.78,1.48],[-3.62,3.22,-7.2,.57],[3.62,3.22,-7.2,.57]]){
      const e=new T.Mesh(emblem,this.steel);
      e.position.set(x,y,z);e.scale.setScalar(k);this.room.add(e);
    }
    this.scene.add(new T.HemisphereLight(0xe3efff,0x8c6e75,1.19));
    for(const s of [-1,1]){
      const light=new T.PointLight(s<0?0xff9c47:0x91ceff,45,11);
      light.position.set(s*2.2,3.5,s*3);
      this.room.add(light);
    }
    const redLight=new T.PointLight(0xff3622,22,7);
    redLight.position.set(0,1,-5.3);this.room.add(redLight);
  }
  near(){return !this.inside&&Math.hypot(this.w.x-this.entry.position.x,this.w.z-Z)<2.04&&Math.abs(this.w.y-this.entry.position.y)<2;}
  enter(){
    if(this.inside)return;
    if(!this.bird)this.build();
    this.w.leaveKeep?.();
    this.w.keep=this.plan;
    this.w.teleport(X,Z+4.4,0,Y);
    this.w.leaveKeep=()=>this.detach();
    this.tick(0,true);
    this.g.audio.door(this.w.x,this.w.y,this.w.z);
  }
  private detach(){
    this.w.leaveKeep=undefined;
    this.w.keep=undefined;
    this.w.actor.keep=undefined;
    this.g.gr.scene.add(this.w.actor.root);
  }
  leave(){
    if(!this.inside)return;
    this.detach();
    this.w.teleport(X,Z,half);
  }
  action(){
    if(!this.inside)return;
    return ids.find(id=>Math.hypot(this.w.x-VAULT_RACKS[id].x,this.w.z-VAULT_RACKS[id].z)<1.68);
  }
  tick(dt:number,visible:boolean){
    this.entry.visible=visible&&!this.inside;
    if(!this.inside)return;
    const actor=this.w.actor;
    actor.keep=this.plan;
    if(actor.root.parent!==this.scene)this.scene.add(actor.root);
    const reduced=this.g.settings.data.reducedMotion;
    this.clock+=dt;
    this.bird?.tick(dt,false,reduced);
    for(const [id,p] of this.rackItems){
      if(id==='raven')continue;
      p.rotation.y=-Math.sign(p.position.x)*half+(reduced?0:.16*Math.sin(this.clock*.91));
    }
  }
  dispose(){
    if(this.inside)this.detach();
    this.bird?.dispose();
    this.entry.removeFromParent();
    const geometry=new Set<T.BufferGeometry>();
    for(const root of [this.room,this.entry]){
      release(root);
      root.traverse(o=>{if(o instanceof T.Mesh)geometry.add(o.geometry);});
    }
    for(const g of geometry)g.dispose();
    this.steel.dispose();this.glow.dispose();
    this.scene.clear();
  }
}
