import {ornament,worn} from '../../living/Ornaments';
import { progressKey } from '../../core/CaptainStorage';
import { quartermaster } from '../../core/CampDiscoveries';
import { QuartermasterMouse } from '../CampCompanions';
import { sceneFrame } from '../../core/Resolution';
import * as T from 'three/webgpu';
import type { Game } from '../../Game';
import { GeoAcc,release } from '../../world/Geo';
import { MAT_WOOD, type Collider } from '../../world/Colliders';
import type { Walker } from '../Walker';
import { Inn } from './Inn';
import { contactShade } from './InnDining';
import { ROOMS, INN, type InnRoom } from './InnPlan';
import { furniture, furnitureMesh, stampFurniture } from './Furniture';
import { readProfile, LOCKER_KEY } from '../../loot/Store';
import { rackDisplay, type RackDisplay } from './WeaponRack';
import { elevation, footprint, floors, furnished, walls, type Housing, type Piece, type Suite } from './HomePlan';

type Batch={mesh:T.Mesh; ends:number[]; blockers:Collider[]; signature:string};
const yaw=(p:Piece)=>p.turn*Math.PI/2;
export class HomeView {
  readonly inn:Inn;
  private group=new T.Group();
  private batches=new Map<number,Batch>();
  private ghost?:ReturnType<typeof furnitureMesh>;
  private ghostId='';
  private mark=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffca5c,opacity:.4,transparent:true,depthWrite:false}));
  private ray=new T.Raycaster();
  private plane=new T.Plane(new T.Vector3(0,1,0));
  private cut?:InnRoom;
  private oldFirst=false;
  private previous?:Housing;
  private rack?:RackDisplay;
  private wallPiece?:T.Mesh;
  private sleeper?:QuartermasterMouse;
  private sleepingRoom?:InnRoom;
  private lockerChanged=(e:StorageEvent)=>{
    if(e.key===progressKey(LOCKER_KEY)||e.key===null)this.refreshRack();
  };
  private door=0;
  angle=.14;
  zoom=1;
  mode=0;
  constructor(private g:Game,private w:Walker){
    this.inn=new Inn(g);
    this.group.position.set(INN.x,INN.y,INN.z);
    this.mark.visible=false;
    this.group.add(this.mark);
    g.gr.scene.add(this.group);
    if(typeof window!=='undefined')window.addEventListener('storage',this.lockerChanged);
  }
  /** Closing the locker can change a rack without changing the home record.
   * Defer the rebuild to the next tick so the editor's omit index survives. */
  refreshRack(){
    this.previous=undefined;
    this.rack=undefined;
    if(this.ghostId.startsWith('rack/'))this.clearGhost();
  }
  private release(b:Batch){
    b.mesh.removeFromParent();
    release(b.mesh);
    b.mesh.geometry.dispose();
    for(const shade of b.mesh.children)if(shade instanceof T.Mesh){shade.geometry.dispose();shade.material.dispose();}
    for(const c of b.blockers)this.g.col.remove(c);
  }
  sync(h:Housing,omit=-1,force=false){
    if(!force&&this.previous===h)return;
    this.previous=h;
    const racks=Object.values(h.rooms).some(room=>room.items.some(p=>p.id==='rack'));
    if(racks)this.rack=rackDisplay(readProfile());
    for(const r of ROOMS){
      const s=h.rooms[r.id]??furnished(r);
      const skip=r===this.cut?omit:-1;
      const rack=s.items.some(p=>p.id==='rack')?this.rack:undefined;
      const signature=JSON.stringify([s,skip,!!h.rooms[r.id],rack]);
      const old=this.batches.get(r.id);
      if(old?.signature===signature)continue;
      if(old)this.release(old);
      this.inn.finish(r.id,walls[s.wall],floors[s.floor]);
      const a=new GeoAcc(),ends:number[]=[],blockers:Collider[]=[];
      const footprints=[];
      for(const [index,p] of s.items.entries()){
        const f=furniture(p.id),y=r.y+elevation(s.items,p);
        if(index!==skip){
          stampFurniture(a,p.id,p.x,y,p.z,yaw(p),p.dye,p.on,rack);
          if(f.surface==='floor'){
            footprints.push({x:p.x,z:p.z,...footprint(p)});
          }
        }
        ends.push(a.vertexCount);
        if(f.surface==='floor'||f.surface==='wall'&&f.d>.18){
          const h=f.action==='sit'?.46:f.action==='rest'?.67:Math.max(.43,f.h);
          blockers.push(this.g.col.addBox(INN.x+p.x,INN.z+p.z,f.w/2,f.d/2,yaw(p),INN.y+y-.016,INN.y+y+h-.017,MAT_WOOD));
        }
      }
      const mesh=this.inn.art.mesh(a,'Furnishings '+r.id,this.group);
      if(footprints.length){
        const shade=contactShade(footprints);
        shade.position.y=r.y;
        mesh.add(shade);
      }
      this.batches.set(r.id,{mesh,ends,signature,blockers});
    }
  }
  openDoor(id:number){
    if(this.door===id)return;
    if(this.door)this.inn.setDoor(this.door,false);
    if(id)this.inn.setDoor(id,true);
    this.door=id;
  }
  get open(){return this.door;}
  get inside(){
    const {x,y,z}=this.w;
    return x>INN.x-12&&x<INN.x+10&&z>INN.z-7&&z<INN.z+6&&y<INN.y+10.8;
  }
  tick(dt:number,h:Housing,omit:number){
    this.sync(h,omit);
    const {x,y,z}=this.w;
    const a=x-INN.x,b=y-INN.y,c=z-INN.z;
    if(this.door){
      const room=ROOMS.find(r=>r.id===this.door)!;
      if(Math.abs(b-room.y)>2.9||c>4.8||Math.abs(a-room.x)>room.w/2+.5)this.openDoor(0);
    }
    if(this.cut)this.frame();
    // One matchbox even if the captain leases several apartments. Keep it on
    // the quilt so moving a bed never leaves the box blocking a walkway.
    const room=this.cut??ROOMS.find(r=>Math.abs(b-r.y)<1.8&&Math.abs(a-r.x)<r.w/2&&c<2&&c>-7);
    if(room!==this.sleepingRoom){
      this.sleepingRoom=room;
      if(this.wallPiece){this.wallPiece.removeFromParent();this.wallPiece.geometry.dispose();this.wallPiece=undefined;}
      if(room&&h.rooms[room.id]){
        const id=worn('room');
        if(id!==undefined){
          const piece=this.wallPiece=ornament(id,4.3);
          piece.position.set(room.x-room.w*.42,room.y+1.85,-6.86);
          this.group.add(piece);
        }
      }
      if(this.sleeper)this.sleeper.root.visible=false;
      if(room&&quartermaster().stage==='repaired'&&!this.sleeper){
        this.sleeper=new QuartermasterMouse(true);
        this.group.add(this.sleeper.root);
      }
    }
    if(room&&this.sleeper){
      const bed=h.rooms[room.id]?.items.find((p,i)=>
        (!this.cut||i!==omit)&&furniture(p.id).action==='rest');
      const {root}=this.sleeper;
      root.visible=!!bed;
      if(bed){
        root.position.set(bed.x,room.y+.68,bed.z);
        root.rotation.y=yaw(bed);
        root.translateZ(.55);
        root.translateX(.26);
        this.sleeper.animate(dt,0);
      }
    }
    this.inn.tick(dt,a,b,c,this.g.gr.look.night.value);
    for(const room of ROOMS){
      const batch=this.batches.get(room.id)!;
      batch.mesh.visible=this.cut?room===this.cut:
        Math.abs(b-room.y)<3.1&&Math.abs(c)<16&&Math.abs(a-room.x)<13&&(this.door===room.id||c<1.95);
    }
  }
  enter(r:InnRoom){
    if(!this.cut)this.oldFirst=this.w.first;
    this.cut=r;
    this.mode=0;
    this.angle=.14;
    this.zoom=1;
    this.w.perform('idle');
    this.inn.cutaway(r.id);
    this.frame();
  }
  switchMode(){
    this.mode=(this.mode+1)%3;
    this.inn.cutaway(this.mode?undefined:this.cut?.id);
    this.g.gr.camera.clearViewOffset();
    if(this.mode)this.w.poseFirst(this.mode===1);
    this.frame();
  }
  frame(){
    const r=this.cut;
    if(!r)return;
    const cam=this.g.gr.camera;
    const panel=document.getElementById('wc-panel');
    const edge=panel?.getBoundingClientRect().right??0;
    const aspect=sceneFrame.aspect;
    const stacked=innerHeight>=innerWidth;
    const shift=stacked?0:Math.min(.55,edge/innerWidth);
    const height=stacked?.49:1;
    if(this.mode){
      this.w.visible=true;
      this.w.tick(0,0,0,0,0,false,false);
      cam.setViewOffset(sceneFrame.width,sceneFrame.height,-sceneFrame.width*shift/2,sceneFrame.height*(1-height)/2,sceneFrame.width,sceneFrame.height);
    }else{
      this.w.actor.root.visible=false;
      const target=new T.Vector3(INN.x+r.x,INN.y+r.y+.74,INN.z+r.z-(r.balcony?.8:0));
      const reach=Math.max((r.balcony?13.55:12.1)/height,(r.w+3)/Math.max(.35,aspect*(1-shift)))/this.zoom;
      cam.position.set(Math.sin(this.angle)*.515,.85,Math.cos(this.angle)*.515).multiplyScalar(reach).add(target);
      cam.lookAt(target);
      cam.fov=55;
      cam.setViewOffset(sceneFrame.width,sceneFrame.height,-sceneFrame.width*shift/2,sceneFrame.height*((1-height)/2-.01),sceneFrame.width,sceneFrame.height);
    }
    cam.updateMatrixWorld();
  }
  turn(step:number){
    if(this.mode)this.w.yaw+=step;
    else this.angle+=step;
    this.frame();
  }
  private pointer(x:number,y:number){
    this.ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),this.g.gr.camera);
  }
  pick(x:number,y:number){
    this.pointer(x,y);
    const batch=this.batches.get(this.cut!.id)!;
    const hit=this.ray.intersectObject(batch.mesh,false)[0];
    return hit?batch.ends.findIndex(end=>(hit.faceIndex??-1)*3<end):-1;
  }
  project(x:number,y:number,level=0){
    this.pointer(x,y);
    this.plane.constant=-(INN.y+this.cut!.y+level);
    const p=this.ray.ray.intersectPlane(this.plane,new T.Vector3());
    return p?{x:p.x-INN.x,z:p.z-INN.z}:undefined;
  }
  show(s:Suite,p?:Piece,error=''){
    if(!p&&this.ghost||p&&this.ghostId!==[p.id,p.dye,p.on].join('/'))this.clearGhost();
    if(!p||!this.cut)return;
    const f=furniture(p.id);
    if(!this.ghost){
      if(p.id==='rack')this.rack=rackDisplay(readProfile());
      this.ghost=furnitureMesh(p.id,p.dye,p.on,this.rack);
      this.ghostId=[p.id,p.dye,p.on].join('/');
      this.group.add(this.ghost);
    }
    const g=this.ghost;
    const level=this.cut.y+elevation(s.items,p);
    g.position.set(p.x,level,p.z);
    g.rotation.y=yaw(p);
    g.material.emissive.setHex(error?0x9c1712:0x79551a);
    this.mark.visible=true;
    this.mark.material.color.setHex(error?0xff4531:0x5fffbd);
    this.mark.material.opacity=error?.37:.19;
    const wall=f.surface==='wall';
    this.mark.scale.set(f.w+.13,wall?f.h+.13:.016,wall?f.d+.05:f.d+.13);
    this.mark.position.set(p.x,level+(wall?f.h/2:.027),p.z);
    this.mark.rotation.y=yaw(p);
  }
  private clearGhost(){
    if(this.ghost){
      this.ghost.geometry.dispose();
      release(this.ghost);
      this.ghost.material.dispose();
      this.ghost.removeFromParent();
      this.ghost=undefined;
    }
    this.mark.visible=false;
  }
  leave(h:Housing){
    if(!this.cut)return;
    this.clearGhost();
    this.cut=undefined;
    this.inn.cutaway();
    this.sync(h,-1,true);
    this.g.gr.camera.clearViewOffset();
    this.w.visible=true;
    this.w.poseFirst(this.oldFirst);
    this.w.tick(0,0,0,0,0,false,false);
  }
  dispose(){
    this.wallPiece?.geometry.dispose();
    this.sleeper?.dispose();
    if(typeof window!=='undefined')window.removeEventListener('storage',this.lockerChanged);
    this.clearGhost();
    this.mark.geometry.dispose();
    release(this.mark);
    this.mark.material.dispose();
    for(const b of this.batches.values())this.release(b);
    this.group.removeFromParent();
    this.inn.dispose();
  }
}
