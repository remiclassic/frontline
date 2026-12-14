import * as T from 'three/webgpu';
import type {Game} from '../../Game';
import type {Walker} from '../Walker';
import {GeoAcc,UNIT,sharedMat,release} from '../../world/Geo';
import {INN,type InnRoom} from './InnPlan';
import {elevation,type Piece} from './HomePlan';
import {furniture} from './FurnitureCatalog';

function wateringCan(){
  const g=new GeoAcc(),green=0x227268,brass=0xeab050;
  g.prim(UNIT.cyl16,0,0,0,.32,.33,.32,green);
  g.prim(UNIT.cyl16,0,.17,0,.29,.013,.29,0x10292b);
  for(const y of [-.155,-.10,.10,.155])g.prim(UNIT.cyl16,0,y,0,.335,.021,.335,brass);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/10;
    g.prim(UNIT.cyl,.205*Math.cos(a),.152+.21*Math.sin(a),0,.026,.078,.026,brass,0,0,a);
    g.prim(UNIT.cyl,.124+.163*Math.sin(a),.14*Math.cos(a),0,.028,.068,.028,green,0,0,a-Math.PI/2);
  }
  g.prim(UNIT.cyl,-.25,.004,0,.051,.48,.051,green,0,0,.91);
  g.prim(UNIT.cyl,-.437,.148,0,.107,.056,.107,brass,0,0,.91);
  g.prim(UNIT.cyl,-.463,.169,0,.136,.025,.136,0xffd37a,0,0,.91);
  g.prim(UNIT.ico,0,0,.159,.074,.12,.027,brass);
  return new T.Mesh(g.build(),sharedMat);
}

/** Frame the placed plant, including raised vessels, and pour from the right. */
export class HomeGarden{
  private root=new T.Group();
  private can=wateringCan();
  private drops:T.Mesh[]=[];
  private height=1;
  private clock=-1;
  private eye=new T.Vector3();
  private look=new T.Vector3();
  private back?:{pos:T.Vector3;rotation:T.Quaternion;fov:number;visible:boolean};
  constructor(private g:Game,private w:Walker){
    this.root.add(this.can);
    const geo=new GeoAcc().prim(UNIT.ico,0,0,0,.029,.078,.029,0x7be7ff).build();
    for(let i=0;i<18;i++){
      const drop=new T.Mesh(geo,sharedMat);
      this.root.add(drop);this.drops.push(drop);
    }
  }
  begin(r:InnRoom,items:Piece[],p:Piece){
    const f=furniture(p.id),cam=this.g.gr.camera;
    this.height=f.h;
    this.back={pos:cam.position.clone(),rotation:cam.quaternion.clone(),fov:cam.fov,visible:this.w.actor.root.visible};
    this.w.actor.root.visible=false;
    const y=INN.y+r.y+elevation(items,p),x=INN.x+p.x,z=INN.z+p.z;
    this.root.position.set(x,y,z);
    const yaw=Math.atan2(r.x-p.x,p.z< -7?-8.3-p.z:r.z-p.z);
    const h=Math.max(.78,f.h,f.w*.86);
    const v=new T.Vector3(),hit={t:0,nx:0,ny:0,nz:0,mat:0};
    this.look.set(x,y+f.h*.55+.27,z);
    let best=-Infinity;
    // Look back toward the pot from an unobstructed point inside this room.
    for(const turn of [0,.6,-.6,1.1,-1.1,1.55,-1.55,Math.PI]){
      const a=yaw+turn;
      const range=h*1.69;
      v.set(x+range*Math.sin(a),Math.min(y+h*1.36,INN.y+r.y+2.87),z+range*Math.cos(a));
      if(Math.abs(v.x-INN.x-r.x)>r.w/2-.1||v.z>INN.z+1.65||v.z<INN.z-9.35)continue;
      const delta=this.look.clone().sub(v),dist=delta.length();
      delta.normalize();
      const clear=this.g.col.raycast(v.x,v.y,v.z,delta.x,delta.y,delta.z,dist,hit)?hit.t:dist;
      const score=clear-.13*Math.abs(turn);
      if(score>best){
        this.eye.copy(v);best=score;this.root.rotation.y=a;
      }
    }
    if(best===-Infinity)this.eye.set(x,y+f.h+.47,z+.28);
    this.clock=-1;this.root.visible=false;
    this.g.gr.scene.add(this.root);
    this.tick(0);
  }
  pour(){
    if(!this.g.settings.data.reducedMotion)this.clock=0;
    this.g.audio.storyNote('call');
  }
  tick(dt:number){
    if(!this.back)return;
    const cam=this.g.gr.camera,aspect=cam.aspect,portrait=aspect<=1;
    cam.position.copy(this.eye);
    cam.lookAt(this.look);
    cam.fov=T.MathUtils.radToDeg(2*Math.atan2(Math.max(.99,this.height*.78+.39)*(portrait?2.36:1),this.eye.distanceTo(this.look)));
    cam.setViewOffset(aspect,1,portrait?0:.27*aspect,portrait?.265:0,aspect,1);
    if(this.clock<0)return;
    const t=this.clock+=dt;
    if(t>2.9){this.clock=-1;this.root.visible=false;return;}
    this.root.visible=true;
    const pour=Math.min(1,t/.57,(2.9-t)/.56);
    const a=this.can.rotation.z=pour*.99;
    this.can.position.set(.59+(1-pour)*.32,.45+this.height,.4);
    const u=this.can.position.x-.463*Math.cos(a)-.169*Math.sin(a);
    const y=this.can.position.y-.463*Math.sin(a)+.169*Math.cos(a);
    for(const [i,drop] of this.drops.entries()){
      const age=t-.47-i*.023;
      drop.visible=age>=0&&t<=2.28+i*.024;
      const k=(age%.42)/.42;
      drop.position.set(u-.21*k+.026*Math.sin(i*6.7),y-.13*k-.72*k*k,.4+.047*Math.sin(i)-.44*k);
      drop.rotation.z=-.39/(.27+k*2);
    }
  }
  leave(){
    const b=this.back;if(!b)return;
    this.root.removeFromParent();
    this.w.actor.root.visible=b.visible;
    const cam=this.g.gr.camera;
    cam.clearViewOffset();cam.position.copy(b.pos);cam.quaternion.copy(b.rotation);
    cam.fov=b.fov;cam.updateProjectionMatrix();
    this.back=undefined;
  }
  dispose(){
    this.leave();release(this.root);
    this.can.geometry.dispose();this.drops[0].geometry.dispose();
  }
}
