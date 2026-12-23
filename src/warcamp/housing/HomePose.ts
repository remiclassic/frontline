import * as T from 'three/webgpu';
import type {Game} from '../../Game';
import {GeoAcc,release,sharedMat} from '../../world/Geo';
import type {HomeActivity} from '../CampActor';
import type {Walker} from '../Walker';
import {furniture} from './FurnitureCatalog';
import type {Piece} from './HomePlan';
import {BALCONY_DEPTH,BALCONY_Z,INN,SEAT_HEIGHT,type InnRoom} from './InnPlan';

/** Two angled boards, deckled page edges, illuminated initials and a
 * ribbon. The book's origin lies between the reader's two palm sockets. */
function openBook(){
  const a=new GeoAcc();
  for(const side of [-1,1]){
    const tilt=side*.24,c=Math.cos(tilt),s=Math.sin(tilt);
    const leaf=(u:number,v:number,z:number,w:number,h:number,d:number,color:number)=>
      a.box(side*u*c-v*s,side*u*s+v*c-.038,z,w,h,d,color,0,0,tilt);
    leaf(.116,-.016,0,.232,.018,.317,0x822d27);
    leaf(.116,-.026,0,.205,.005,.285,0xb65235);
    for(const z of [-.135,.135])leaf(.116,-.03,z,.22,.006,.009,0xe6ac42);
    leaf(.113,.006,0,.214,.028,.294,0xd7a455);
    leaf(.112,.023,0,.211,.008,.29,0xffebc1);
    leaf(.112,.028,-.122,.168,.003,.008,0xae432d);
    for(let i=0;i<10;i++){
      const z=-.095+i*.022;
      if(i<2){
        leaf(.058,.028,z,.064,.003,.022,side>0?0x466150:0xb03827);
        leaf(.15,.028,z,.092,.003,.007,0x714534);
      }else leaf(.107,.028,z,.158-(i%4)*.012,.003,.007,0x714534);
    }
  }
  a.box(0,-.044,0,.036,.032,.318,0x6c3527);
  a.box(.011,-.006,.061,.017,.008,.24,0xac2522);
  a.box(.011,-.041,.182,.017,.073,.008,0xab2e22);
  a.box(.011,-.081,.182,.022,.012,.009,0xffbd50);
  const book=new T.Mesh(a.build(),sharedMat);
  book.name='Open book';
  book.rotation.x=.48;
  return book;
}

type ReturnPoint={
  x:number,y:number,z:number,yaw:number,pitch:number,first:boolean,
  eye:T.Vector3,rotation:T.Quaternion,fov:number
};

export class HomePose {
  private back?:ReturnPoint;
  private activity?:HomeActivity;
  private book?:T.Mesh;
  private room!:InnRoom;
  private canopy=false;
  private target=new T.Vector3();
  private eye=new T.Vector3();
  private aspect=0;
  constructor(private g:Game,private w:Walker){}
  get active(){return !!this.back;}
  sleep(room:InnRoom,piece:Piece){this.begin(room,piece,'sleep');}
  sit(room:InnRoom,piece:Piece,reading:boolean){this.begin(room,piece,reading?'read':'sit');}
  readStanding(room:InnRoom,piece:Piece){this.begin(room,piece,'browse');}

  private begin(room:InnRoom,p:Piece,activity:HomeActivity){
    this.stand();
    const {w}=this,cam=this.g.gr.camera;
    w.stowBinoculars();
    this.back={x:w.x,y:w.y,z:w.z,yaw:w.yaw,pitch:w.pitch,first:w.first,
      eye:cam.position.clone(),rotation:cam.quaternion.clone(),fov:cam.fov};
    this.room=room;
    this.activity=activity;
    this.canopy=p.id==='canopy';
    const bed=activity==='sleep',standing=activity==='browse',turn=p.turn*Math.PI/2;
    // On wide beds use the pillow on the open side of the room.
    const side=(room.x-p.x)*Math.cos(turn)-(room.z-p.z)*Math.sin(turn);
    const offset=bed&&p.id!=='bed'?Math.sign(side||1)*furniture(p.id).w*.208:0;
    const x=standing?w.x:INN.x+p.x+offset*Math.cos(turn);
    const z=standing?w.z:INN.z+p.z-offset*Math.sin(turn);
    const yaw=standing?Math.atan2(x-INN.x-room.x,z-INN.z-room.z):turn+Math.PI;
    w.teleport(x,z,yaw,standing?w.y:INN.y+room.y+(bed?.67:SEAT_HEIGHT));
    w.perform('sit');
    const reading=activity==='read'||standing;
    w.actor.atHome(activity,reading?(this.book??=openBook()):undefined);
    const forward=bed?.07:reading?.18:.09;
    this.target.set(x-forward*Math.sin(yaw),w.y+(bed?.27:standing?1.19:.534),z-forward*Math.cos(yaw));
    this.aspect=0;
    this.tick(0);
  }

  /** Pick a three-quarter view with a clear lens. Test both sides and
   * higher angles so a wall or wardrobe beside the seat can block one. */
  private frame(aspect:number){
    const {room:r,target:t,w}=this;
    const bed=this.activity==='sleep',portrait=aspect<=1;
    const balcony=r.balcony&&w.z<INN.z-7;
    const cx=INN.x+r.x,cz=INN.z+(balcony?BALCONY_Z:r.z);
    const width=r.w/2-.18,depth=(balcony?BALCONY_DEPTH:r.d)/2-.18;
    const direction=new T.Vector3(),hit={t:0,nx:0,ny:0,nz:0,mat:0};
    const preferred=bed?(portrait?.58:1.15):this.activity==='sit'?.76:.99;
    let best=-Infinity;
    for(const delta of [0,-.32,.32,.65,-.65,1.01,1.4,1.72,2.14]){
      for(const side of [-1,1])for(const steep of [false,true]){
        const angle=w.heading+Math.PI+side*(preferred+delta);
        const x=Math.sin(angle),z=Math.cos(angle);
        const elevation=steep?.9:bed?.735:this.activity==='sit'?.39:.52;
        direction.set(x*Math.cos(elevation),Math.sin(elevation),z*Math.cos(elevation));
        let reach=bed?2.66:2.12;
        const limit=(position:number,d:number,span:number)=>
          Math.abs(d)<.0001?Infinity:(span-Math.sign(d)*position)/Math.abs(d);
        reach=Math.min(reach,limit(t.x-cx,direction.x,width),limit(t.z-cz,direction.z,depth),
          (INN.y+r.y+(this.canopy?1.89:2.79)-t.y)/direction.y);
        for(const edge of [0,.16,-.16]){
          if(this.g.col.raycast(t.x+z*edge,t.y,t.z-x*edge,direction.x,direction.y,direction.z,reach+.18,hit))
            reach=Math.min(reach,hit.t-.18);
        }
        const score=reach-.33*Math.abs(delta)-(steep?.11:0);
        if(score>best){
          best=score;
          this.eye.copy(t).addScaledVector(direction,Math.max(.35,reach));
        }
      }
    }
    this.aspect=aspect;
  }
  tick(dt:number){
    if(!this.active)return;
    const {w}=this,cam=this.g.gr.camera,aspect=cam.aspect;
    if(this.aspect!==aspect)this.frame(aspect);
    cam.position.copy(this.eye);
    cam.lookAt(this.target);
    const portrait=aspect<=1,bed=this.activity==='sleep';
    const halfHeight=portrait?(bed?2.34:1.95):bed?Math.max(1.01,2.34/aspect):1.04;
    cam.fov=T.MathUtils.radToDeg(2*Math.atan2(halfHeight,this.eye.distanceTo(this.target)));
    const reading=this.activity==='read'||this.activity==='browse';
    cam.setViewOffset(aspect,1,portrait?0:.23*aspect,portrait?(reading?.294:.25):0,aspect,1);
    w.actor.tick(dt,w.x,w.z,w.heading,0,w.y);
  }
  stand(){
    const b=this.back;
    if(!b)return;
    this.back=undefined;
    this.activity=undefined;
    const {w}=this,cam=this.g.gr.camera;
    w.actor.atHome();
    w.teleport(b.x,b.z,b.yaw,b.y);
    w.pitch=b.pitch;
    w.poseFirst(b.first);
    cam.clearViewOffset();
    w.tick(0,0,0,0,0,false,false);
    cam.position.copy(b.eye);
    cam.quaternion.copy(b.rotation);
    cam.fov=b.fov;
    cam.updateProjectionMatrix();
  }
  dispose(){
    this.stand();
    if(this.book){
      release(this.book);
      this.book.geometry.dispose();
      this.book=undefined;
    }
  }
}
