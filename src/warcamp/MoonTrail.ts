import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from './Walker';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';
import {MoonMoth} from './MoonMoth';

export const LANTERN_SITE={x:-12,z:-16};
export const MOON_SITE={x:-7,z:19};
type Stage='hidden'|'read'|'followed'|'found';
const brass=0xf4b651, iron=0x18454a, walnut=0x683e2c;
const tau=Math.PI*2;

function lantern(){
  const a=new GeoAcc();
  // Clover's register, propped open on a cut stump beside the light.
  a.prim(UNIT.cyl,0,.34,0,.74,.83,.74,walnut)
    .prim(UNIT.cyl,0,.76,0,.71,.03,.71,0xd89454)
    .prim(UNIT.cyl,0,.58,0,.76,.07,.76,iron);
  for(const s of [-1,1]){
    a.box(s*.134,.80,.13,.27,.05,.31,0x206862,0,0,s*.12)
      .box(s*.125,.834,.13,.246,.037,.28,0xffecbe,0,0,s*.12);
    for(let i=0;i<5;i++)a.box(s*.12,.856,.045+i*.042,.156,.006,.01,walnut,0,0,s*.12);
  }
  a.box(0,.87,.243,.026,.01,.22,0xc94c42);
  a.box(0,.98,-.27,.12,2.18,.12,walnut)
    .box(0,2.03,.017,.14,.1,.7,iron)
    .box(0,1.89,.076,.038,.31,.038,brass,0,0,0);
  for(const y of [1.2,1.72])a.prim(UNIT.cyl,0,y,.076,.48,.07,.48,brass);
  a.prim(UNIT.cone,0,1.855,.076,.59,.23,.59,iron);
  for(let i=0;i<6;i++){
    const t=i*tau/6;
    a.box(.203*Math.cos(t),1.46,.076+.203*Math.sin(t),.032,.5,.032,iron);
  }
  return a.build();
}

function garden(){
  const a=new GeoAcc();
  // The willow cutting grows among white moonflowers.
  a.prim(UNIT.cyl,0,.47,-.22,.13,1.04,.13,walnut,0,0,.13);
  for(let i=0;i<9;i++){
    const t=i*tau/9, x=Math.cos(t),z=Math.sin(t);
    const h=1.02+.15*Math.sin(3*t);
    a.prim(UNIT.ico1,.31*x,h,-.22+.31*z,.22,.12,.86,0x4a8c59,0,Math.PI/2-t);
    for(let j=0;j<5;j++){
      a.prim(UNIT.ico,.67*x,h-.105*j,-.22+.67*z,.09,.215,.084,j%2?0xa1cd74:0x71b982,0,t,.24);
    }
  }
  for(let i=0;i<16;i++){
    const t=i*2.4,r=.64+.105*(i%4),x=Math.cos(t)*r,z=Math.sin(t)*r,h=.19+.055*(i%3);
    a.prim(UNIT.ico,x,h*.48,z,.16,h,.17,0x388165);
    for(let j=0;j<5;j++){
      const p=j*tau/5;
      a.prim(UNIT.ico,x+.07*Math.sin(p),h,z+.07*Math.cos(p),.1,.07,.16,i%3?0xfff5d3:0xb2f9df,-.3,p);
    }
    a.prim(UNIT.ico1,x,h+.02,z,.093,.09,.093,brass);
  }
  return a.build();
}

// This footpath bends west of the hearth, then crosses between the herb beds.
const path=new T.CurvePath<T.Vector3>();
const points=[LANTERN_SITE,{x:-14,z:-6},{x:-14,z:5},{x:-8,z:8},MOON_SITE]
  .map(p=>new T.Vector3(p.x,0,p.z));
for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));
const distance=path.getLength();

export class MoonTrail {
  private root=new T.Group();
  private lamp=new T.Mesh(lantern(),sharedMat);
  private patch=new T.Mesh(garden(),sharedMat);
  private light=new T.MeshBasicMaterial({color:0xffdc84,toneMapped:false});
  private glow=new T.Mesh(new T.CylinderGeometry(.184,.184,.47,6),this.light);
  private dust=new T.InstancedMesh(new T.OctahedronGeometry(.033),new T.MeshBasicMaterial({color:0xd7ffe5,toneMapped:false}),12);
  private moth=new MoonMoth();
  private pose=new T.Object3D();
  private stage:Stage='hidden';
  private time=0;
  private progress=0;
  constructor(private g:Game,private w:Walker){
    this.root.name='Clover’s lantern trail';
    this.moth.root.name='Clover’s guide';
    this.moth.root.scale.setScalar(1.24);
    this.root.visible=false;
    this.lamp.position.set(LANTERN_SITE.x,g.terrain.heightAt(LANTERN_SITE.x,LANTERN_SITE.z),LANTERN_SITE.z);
    this.patch.position.set(MOON_SITE.x,g.terrain.heightAt(MOON_SITE.x,MOON_SITE.z),MOON_SITE.z);
    this.glow.position.set(0,1.46,.076);
    this.lamp.add(this.glow);
    this.dust.frustumCulled=false;
    this.root.add(this.lamp,this.patch,this.moth.root,this.dust);
    g.gr.scene.add(this.root);
  }
  private near(p:T.Vector3){
    return Math.abs(p.y-this.w.y)<2&&Math.hypot(p.x-this.w.x,p.z-this.w.z)<2.25;
  }
  get guidePosition(){return this.moth.root.position;}
  action(){
    if(!this.root.visible)return;
    if(this.stage==='followed')return this.near(this.patch.position)?'meet':undefined;
    if(this.near(this.lamp.position))return this.stage==='found'?'recall':this.stage==='hidden'?'read':'follow';
  }
  tick(dt:number,stage:Stage,visible:boolean){
    if(stage!=='followed')this.progress=0;
    this.stage=stage;
    this.root.visible=visible;
    if(!visible)return;
    const reduced=this.g.settings.data.reducedMotion;
    this.time+=dt;
    const t=reduced?0:this.time;
    const m=this.moth.root;
    m.visible=stage==='read'||stage==='followed';
    this.dust.visible=m.visible&&!reduced;
    this.light.color.setHex(stage==='hidden'?0xffcf75:0xafffd2);
    if(!m.visible)return;
    if(stage==='read'){
      m.position.copy(this.lamp.position);
      m.position.y+=2.09;
      m.position.z+=.19;
      m.rotation.set(.57,.43,0);
    }else{
      // Rejoin the player if they loaded halfway through, and wait if they pause.
      const ahead=Math.min(distance,Math.max(0,(this.w.z-LANTERN_SITE.z)*distance/(MOON_SITE.z-LANTERN_SITE.z)+3.5));
      if(this.near(this.patch.position))this.progress=distance;
      else if(this.progress<distance)this.progress=Math.max(this.progress,Math.min(ahead,this.progress+dt*5.4),ahead-6);
      path.getPoint(this.progress/distance,m.position);
      m.position.x+=.26*Math.sin(t*3);
      m.position.y=this.g.terrain.heightAt(m.position.x,m.position.z)+1.88+.135*Math.sin(t*4);
      m.rotation.set(-.28,Math.PI+.28*Math.cos(t*3),0);
    }
    this.moth.tick(dt,stage==='followed',reduced);
    if(!this.dust.visible)return;
    for(let i=0;i<this.dust.count;i++){
      const k=(t*.57+i/this.dust.count)%1,u=i*2.4+t;
      this.pose.position.copy(m.position);
      this.pose.position.x+=.36*Math.sin(u);
      this.pose.position.z+=.32*Math.cos(u)-k*(stage==='followed'?1.55:0);
      this.pose.position.y+=.45*k-.25;
      this.pose.scale.setScalar(Math.sin(k*Math.PI));
      this.pose.updateMatrix();
      this.dust.setMatrixAt(i,this.pose.matrix);
    }
    this.dust.instanceMatrix.needsUpdate=true;
  }
  dispose(){
    this.moth.dispose();
    this.root.removeFromParent();
    release(this.root);
    for(const mesh of [this.glow,this.dust,this.lamp,this.patch])mesh.geometry.dispose();
    this.dust.dispose();
    this.dust.material.dispose();
    this.light.dispose();
  }
}


