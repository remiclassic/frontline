import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Walker } from './Walker';
import type { RelicId } from '../core/CampDiscoveries';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { WATER_Y } from '../world/Layout';
import { relicMesh } from './RelicArt';

export const MAGNET_SITE={x:115.7,z:-38.75,yaw:Math.PI};
export const MAGNET_DROP={x:113.15,z:-31.4};
const iron=0x273743, edge=0x899899, black=0x111923, brass=0xc99149, amber=0xffb126, oxide=0x953728;
const axle=Math.PI/2;
const up=new T.Vector3(0,1,0);
const tip=new T.Vector3(114.65,4.59,-36.84);
const rest=new T.Vector3(tip.x,3.98,tip.z);
function mesh(a:GeoAcc){return new T.Mesh(a.build(),sharedMat);}

// A salvage derrick clamped outside the south rail. Only the crank,
// magnet and cable move. The deck remains clear for passing players.
function derrick(){
  const a=new GeoAcc();
  a.box(0,0,0,1.11,.135,.57,iron)
   .box(0,.09,0,1,.06,.55,edge)
   .box(0,.33,.26,.88,.28,.14,oxide);
  for(const s of [-1,1]){
    const x=s*.36;
    a.box(x,-.29,0,.14,.7,.33,iron)
     .box(x,-.41,0,.16,.12,.37,brass)
     .box(x,.37,0,.09,.55,.46,iron)
     .box(x,.65,.32,.114,.141,1.44,edge,-.9)
     .box(x,1,.55,.156,.16,1.32,iron,-.87)
     .box(x,1.38,1,.17,.23,.24,amber,-.87)
     .prim(UNIT.cyl,x,1.43,1.08,.27,.16,.27,edge,0,0,axle);
    for(const h of [-.44,-.14,.28])a.prim(UNIT.cyl,x,h,-.176,.076,.043,.076,brass,axle);
  }
  a.prim(UNIT.cyl,0,1.43,1.08,.19,.95,.19,black,0,0,axle)
   .prim(UNIT.cyl,0,1.43,1.08,.34,.12,.34,brass,0,0,axle)
   .box(0,.66,.42,.82,.09,.105,oxide)
   .box(0,-.065,-.29,1.09,.16,.024,black)
   .prim(UNIT.cyl,0,.92,.45,.048,1.35,.048,black,.72);
  for(let i=-3;i<=3;i++)a.box(i*.145,-.065,-.305,.073,.174,.018,amber,0,0,-.47);
  return mesh(a);
}
function drum(){
  const a=new GeoAcc().prim(UNIT.cyl,0,0,0,.26,1.15,.26,iron,0,0,axle);
  for(let i=-5;i<=5;i++)a.prim(UNIT.cyl,i*.052,0,0,.36,.045,.36,i%2?black:iron,0,0,axle);
  for(const s of [-1,1]){
    a.prim(UNIT.cyl,s*.307,0,0,.516,.041,.516,brass,0,0,axle)
     .prim(UNIT.cyl,s*.45,0,0,.41,.068,.41,oxide,0,0,axle)
     .prim(UNIT.cyl,s*.49,0,0,.215,.045,.215,edge,0,0,axle);
    for(let i=0;i<8;i++)a.prim(UNIT.cyl,s*.49,.145*Math.sin(i*.785),.145*Math.cos(i*.785),.046,.043,.046,brass,0,0,axle);
  }
  a.box(-.563,.122,0,.069,.34,.082,brass)
   .prim(UNIT.cyl,-.68,.265,0,.085,.28,.085,black,0,0,axle);
  return mesh(a);
}
function magnet(){
  const a=new GeoAcc();
  a.prim(UNIT.cyl,0,.158,0,.093,.18,.093,edge)
   .prim(UNIT.cyl,0,.089,0,.227,.066,.227,brass)
   .prim(UNIT.cyl,0,0,0,.45,.15,.45,oxide)
   .prim(UNIT.cyl,0,-.068,0,.47,.068,.47,black)
   .prim(UNIT.cyl,0,-.105,0,.414,.041,.414,edge);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    a.prim(UNIT.cyl,.164*Math.cos(t),.089,.164*Math.sin(t),.047,.042,.047,edge);
  }
  return mesh(a);
}

export class MagnetRig {
  private root=new T.Group();
  private crank=drum();
  private head=magnet();
  private wire=mesh(new GeoAcc().prim(UNIT.cyl,0,0,0,.029,1,.029,0xffce80));
  private delta=new T.Vector3();
  private catch?:T.Mesh;
  private id?:RelicId;
  private state:'idle'|'cast'|'haul'='idle';
  private time=0;
  private sprayTime=Infinity;
  private wake=new T.Mesh(new T.RingGeometry(.96,1,36),
    new T.MeshBasicMaterial({color:0xc0f2ff,side:T.DoubleSide,transparent:true,depthWrite:false}));
  constructor(private g:Game,private w:Walker){
    const base=derrick();
    base.position.set(tip.x,3.16,-37.92);
    this.crank.position.set(tip.x,3.54,-37.92);
    this.root.name='East Bridge · Salvage winch';
    this.head.name='Recovery magnet';
    this.head.position.copy(rest);
    this.wake.rotation.x=-axle;
    this.wake.position.set(MAGNET_DROP.x,WATER_Y+.075,MAGNET_DROP.z);
    this.wake.visible=false;
    this.root.add(base,this.crank,this.head,this.wire,this.wake);
    g.gr.scene.add(this.root);
    this.cable();
  }
  near(){
    return this.root.visible&&Math.abs(this.w.y-2.15)<1.4&&Math.hypot(this.w.x-MAGNET_SITE.x,this.w.z-MAGNET_SITE.z)<1.63;
  }
  cast(id:RelicId){
    this.cancel();
    this.id=id;
    this.state='cast';
  }
  reel(success:boolean){
    if(this.state!=='cast')return;
    this.time=0;
    this.state='haul';
    this.sprayTime=0;
    if(success&&this.id){
      const item=this.catch=relicMesh(this.id);
      item.scale.setScalar(this.id==='fang'?1.58:2.65);
      item.position.y=-.126;
      // The inspection camera faces the bridge from over the water.
      item.rotation.y=0;
      this.head.add(item);
    }
  }
  cancel(){
    if(this.catch){
      this.catch.removeFromParent();
      this.catch.geometry.dispose();
      this.catch=undefined;
    }
    this.state='idle';
    this.id=undefined;
    this.time=0;
    this.sprayTime=Infinity;
    this.wake.visible=false;
    this.head.position.copy(rest);
    this.head.rotation.set(0,0,0);
    this.cable();
  }
  private cable(){
    const d=this.delta.subVectors(this.head.position,tip);
    this.wire.position.copy(tip).addScaledVector(d,.5);
    this.wire.scale.y=d.length();
    this.wire.quaternion.setFromUnitVectors(up,d.normalize());
  }
  tick(dt:number,visible:boolean,inspect=false){
    this.root.visible=visible;
    if(!visible||this.state==='idle')return;
    this.time+=dt;
    const t=this.time,casting=this.state==='cast',reduced=this.g.settings.data.reducedMotion;
    const u=Math.min(1,t/(casting?.86:.94));
    const r=casting?u:1-u;
    const p=this.head.position;
    p.set(rest.x+(MAGNET_DROP.x-rest.x)*r,rest.y+(WATER_Y-.24-rest.y)*r,rest.z+(MAGNET_DROP.z-rest.z)*r);
    p.y+=(casting?7:3)*r*(1-r);
    if(!reduced){
      this.crank.rotation.x=r*19;
      this.head.rotation.z=casting?-.26*Math.sin(u*Math.PI):Math.sin(t*8)*.15*Math.exp(-Math.max(0,t-1));
      this.head.rotation.y=casting?0:.31*Math.sin(t*3.1);
    }
    this.cable();
    if(casting&&u===1&&this.sprayTime===Infinity)this.sprayTime=0;
    this.sprayTime+=dt;
    const wave=this.sprayTime%1.42;
    this.wake.visible=this.sprayTime!==Infinity&&(casting||this.sprayTime<1.42);
    if(this.wake.visible){
      this.wake.scale.setScalar(reduced?.72:.22+wave*.91);
      this.wake.material.opacity=reduced?.65:.87*(1-wave/1.42);
    }
    if(!casting&&t>3.34&&!inspect)this.cancel();
  }
  inspect(camera:T.Camera){
    const distance=camera instanceof T.PerspectiveCamera&&camera.aspect<1?1.52:1.08;
    camera.position.set(rest.x-.13,rest.y-.29,rest.z+distance);
    camera.lookAt(rest.x,rest.y-.45,rest.z);
  }
  dispose(){
    this.cancel();
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});
    this.wake.material.dispose();
  }
}
