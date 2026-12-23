import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Walker } from './Walker';
import { GeoAcc, UNIT, sharedMat, release } from '../world/Geo';

const brass=0xffc552, copper=0xc8743c, navy=0x193e56, coal=0x242633, cream=0xffedbb;
function part(parent:T.Object3D,a:GeoAcc){
  const mesh=new T.Mesh(a.build(),sharedMat);
  parent.add(mesh);
  return mesh;
}

/** Local +Z is the snout. Dimensions are centimetres, scaled once at the root.
 * Only moving pieces cost a separate draw. Both poses share the same sculpt. */
export class QuartermasterMouse {
  readonly root=new T.Group();
  private body:T.Mesh;
  private head:T.Mesh;
  private hand:T.Mesh;
  private tail:T.Mesh;
  private time=0;
  private stride=0;

  constructor(private asleep=false){
    this.root.name=asleep?'Quartermaster · off duty':'Little Quartermaster';
    this.root.scale.setScalar(.01);
    const a=new GeoAcc();
    a.prim(UNIT.ico1,0,17,-3,27,29,30,navy);
    a.prim(UNIT.cyl,0,14,-3,28,4,30,0x733f29);
    a.box(0,14,12,7,5,2,brass);
    a.box(0,14,13,4,2,1,coal);
    // Canvas pack and rolled inventory ledger.
    a.box(0,21,-17,20,16,8,0x99502c);
    a.prim(UNIT.cyl,0,28,-17,7,24,7,cream,0,0,Math.PI/2);
    for(const i of [-1,1]){
      a.box(i*7,21,-21,2,17,2,brass);
      a.prim(UNIT.ico1,i*8,4,1,12,8,18,copper);
      a.prim(UNIT.cyl,i*12,5,0,10,3,10,brass,0,0,Math.PI/2);
      a.prim(UNIT.ico,i*13,22,2,9,9,9,brass);
    }
    a.prim(UNIT.ico1,14,17,5,7,13,8,copper,-.5);
    this.body=part(this.root,a);
    const face=new GeoAcc();
    face.prim(UNIT.ico1,0,0,0,32,26,30,copper);
    face.prim(UNIT.ico1,0,-3,11,20,13,18,cream);
    face.prim(UNIT.ico1,0,-2,20,7,6,5,coal);
    for(const i of [-1,1]){
      face.prim(UNIT.cyl,i*15,7,-3,19,4,19,brass,Math.PI/2,i*.32);
      face.prim(UNIT.cyl,i*16,7,-1,14,2,14,0x994131,Math.PI/2,i*.32);
      face.prim(UNIT.cyl,i*16,7,0,6,2,6,copper,Math.PI/2,i*.32);
      face.prim(UNIT.ico1,i*9,1,11,6,asleep?1:8,4,coal);
      if(!asleep)face.prim(UNIT.ico,i*9,3,13,2,2,2,0xa2fffa);
      for(const j of [-1,1])face.box(i*13,-4+j,16,13,.56,.6,brass,0,0,i*j*.14);
    }
    face.prim(UNIT.cyl,0,11,1,24,6,23,navy);
    face.prim(UNIT.cyl,0,8,1,25,1.5,24,brass);
    face.prim(UNIT.ico1,0,15,0,30,8,28,navy);
    face.prim(UNIT.cyl,0,8,11,22,1.5,13,coal);
    face.box(0,13,13,5,5,2,brass,0,0,Math.PI/4);
    this.head=part(this.body,face);
    this.head.position.set(0,34,5);
    this.hand=part(this.body,new GeoAcc()
      .prim(UNIT.cyl,0,-7,0,5,14,5,copper)
      .prim(UNIT.ico1,0,-14,0,8,9,8,brass));
    this.hand.position.set(-14,22,3);
    this.tail=part(this.body,new GeoAcc()
      .box(0,0,-7,2,2,15,copper)
      .box(0,4,-17,2,2,10,copper,.9)
      .prim(UNIT.ico1,0,8,-20,5,5,5,brass));
    this.tail.position.set(0,8,-12);
    if(asleep){
      const tray=new GeoAcc().box(0,2,0,42,4,66,cream).box(0,5,0,40,3,63,0x932e2c);
      for(const i of [-1,1]){
        tray.box(i*21,7,0,2,12,66,cream);
        tray.box(0,7,i*32,42,12,2,copper);
        tray.box(0,8,i*33,33,7,1,navy);
        tray.box(0,8,i*34,5,5,1,brass,0,0,.785);
      }
      part(this.root,tray);
      this.body.position.set(0,6,4);
      this.body.scale.y=.76;
    }
    this.animate(0,0);
  }

  animate(dt:number,distance:number){
    const t=this.time+=dt;
    this.stride+=distance*6;
    const run=Math.min(1,distance/Math.max(.001,dt*2));
    const salute=this.asleep?0:Math.min(1,t*5,Math.max(0,(2-t)*4))*(1-run);
    this.hand.rotation.x=-.35-salute*2.08+run*Math.sin(this.stride)*.45;
    this.head.rotation.x=this.asleep?.47+.06*Math.sin(t*2):-.16*salute+.06*Math.sin(t*3);
    this.head.rotation.z=this.asleep?.25:.12*Math.sin(t*2)*(1-run);
    this.body.position.y=this.asleep?6+.65*Math.sin(t*2):run*4*Math.abs(Math.sin(this.stride));
    this.body.rotation.z=run*.14*Math.cos(this.stride);
    this.tail.rotation.y=.22*Math.sin(t*3+this.stride);
  }

  dispose(){
    this.root.removeFromParent();
    release(this.root);
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
  }
}

/** Cosmetic only. Never registers a collider or a network actor. */
export class CampCompanions {
  private mouse?:QuartermasterMouse;
  constructor(private g:Game,private w:Walker){}
  tick(dt:number,enabled:boolean){
    if(!enabled){
      if(this.mouse)this.mouse.root.visible=false;
      return;
    }
    if(!this.mouse){
      this.mouse=new QuartermasterMouse();
      this.mouse.root.visible=false;
      this.g.gr.scene.add(this.mouse.root);
    }
    const {root}=this.mouse,p=root.position,{x,y,z,yaw}=this.w;
    const distance=Math.hypot(x-p.x,z-p.z);
    let step=0;
    if(!root.visible||distance>6||Math.abs(p.y-y)>3){
      p.set(x-Math.cos(yaw)*.92,y,z+Math.sin(yaw)*.92);
      root.visible=true;
      root.rotation.y=Math.atan2(x-p.x,z-p.z);
    }else{
      step=Math.max(0,distance-.78)*(1-Math.exp(-dt*10));
      if(step>0){
        p.x+=(x-p.x)*step/distance;
        p.z+=(z-p.z)*step/distance;
      }
      const delta=Math.atan2(x-p.x,z-p.z)-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*9));
    }
    this.g.col.resolveCircle(p,.21,y,.55,.35);
    p.y=Math.max(this.g.terrain.heightAt(p.x,p.z),this.g.col.groundTop(p.x,p.z,y));
    // The outside of a corner can drop straight into the river. Retreat
    // onto the captain's crossing rather than chasing the riverbed.
    if(p.y<y-1.6){
      p.set(x,Math.max(this.g.terrain.heightAt(x,z),this.g.col.groundTop(x,z,y)),z);
    }
    this.mouse.animate(dt,step);
  }
  dispose(){this.mouse?.dispose();this.mouse=undefined;}
}
