import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { clamp, damp, dampAngle, mulberry32, yawTo } from '../core/math';
import type { MeleeControls } from '../player/MeleeControls';
import type { Fighter, MeleeEvent } from '../sim/Melee';
import type { Lists } from '../sim/Lists';
import { Soldier } from '../sim/Soldier';
import { CampRig } from '../warcamp/CampActor';
import { release } from '../world/Geo';
import { ActorBatch, ActorLayer } from './ActorBatch';
import { makeSky } from './Look';
import { MeleeRig } from './MeleeRig';
import { TOURNEY_SEATS, TourneyGrounds } from './TourneyGrounds';

const up=new THREE.Vector3(0,1,0);

/** Short, gravity-driven flecks at the point of contact, all in one draw. */
class Sparks {
  private mesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial(),96);
  private point=new THREE.Object3D();
  private rng=mulberry32(721);
  private particles=Array.from({length:96},()=>({p:new THREE.Vector3(),v:new THREE.Vector3(),life:0,c:new THREE.Color()}));
  private next=0;

  constructor(private scene:THREE.Scene){
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
    scene.add(this.mesh);
  }
  add(e:MeleeEvent,heavy:boolean){
    const hit=e.kind==='hit';
    for(let i=0;i<(heavy?18:hit?6:11);i++){
      const part=this.particles[this.next++%this.particles.length];
      part.p.set(e.x,1.15+this.rng()*.21,e.z);
      part.v.set(this.rng()-.5,this.rng()-.22,this.rng()-.5).multiplyScalar(heavy?5:3.5);
      part.life=.11+this.rng()*.21;
      part.c.setHex(hit?0xff9840:i%3===0?0xffd379:0xfff4ce).multiplyScalar(3.5);
    }
  }
  update(dt:number){
    const m=this.mesh,o=this.point;
    m.count=0;
    for(const s of this.particles){
      if(s.life<=0)continue;
      s.life-=dt;
      if(s.life<=0)continue;
      s.v.y-=8*dt;
      s.p.addScaledVector(s.v,dt);
      o.position.copy(s.p);
      o.scale.set(.012,.041+s.v.length()*.016,.012).multiplyScalar(Math.min(1,s.life*9));
      o.quaternion.setFromUnitVectors(up,o.up.copy(s.v).normalize());
      o.updateMatrix();
      m.setColorAt(m.count,s.c);
      m.setMatrixAt(m.count++,o.matrix);
    }
    m.visible=!!m.count;
    if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;}
  }
  dispose(){
    this.scene.remove(this.mesh);
    this.mesh.dispose();this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

export class ArenaStage {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(58,1,.045,2600);
  private sun=new THREE.DirectionalLight(0xffe8c4,2.45);
  private sky=makeSky();
  private grounds=new TourneyGrounds();
  private layer=new ActorLayer();
  private batch:ActorBatch;
  private rigs:MeleeRig[];
  private sparks=new Sparks(this.scene);
  private viewer:CampRig;
  private guest:Soldier;
  private t=0;
  private cheer=0;
  private punch=0;
  private seatYaw=0;
  private seatPitch=.2;
  private seatChanged=true;
  private watching=false;
  private seat=0;
  gallery=false;
  first=false;

  constructor(private game:Game, fighters:Fighter[]){
    const {scene,sky,sun}=this;
    scene.background=new THREE.Color(0xb0d5ea);
    scene.fog=new THREE.Fog(0xc8dce5,29,148);
    sun.position.set(-17,28,16);
    sun.castShadow=!!game.gr.q.shadow;
    if(sun.castShadow){
      const n=Math.min(2048,game.gr.q.shadow);
      sun.shadow.mapSize.set(n,n);
      Object.assign(sun.shadow.camera,{near:2,far:76,left:-18,right:18,top:18,bottom:-18});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias=-.00032;
      sun.shadow.normalBias=.025;
    }
    const fill=new THREE.DirectionalLight(0xcbe0ff,.64);
    fill.position.set(4,6,-10);
    scene.add(sky,sun,sun.target,fill,new THREE.HemisphereLight(0xd9ecff,0x99816c,1.65),this.grounds.root,this.layer);
    this.rigs=fighters.map(f=>new MeleeRig(f,f.id===0?game.choice.cls:undefined));
    for(const rig of this.rigs)this.layer.add(rig.root);
    this.batch=new ActorBatch(scene,this.layer,fighters.length,'camp');
    this.batch.adopt(this.layer);
    this.guest=new Soldier(72,'Guest',0,game.choice.cls);
    this.guest.state='alive';
    this.viewer=new CampRig(this.guest,game.career.data.look,true,true);
    this.viewer.root.visible=false;
    scene.add(this.viewer.root);
    this.viewer.atHome('sit');
    this.camera.rotation.order='YXZ';
  }

  get seatIndex(){return this.seat;}
  changeSeat(step:number){
    this.seat=(this.seat+step+TOURNEY_SEATS.length)%TOURNEY_SEATS.length;
    this.seatChanged=true;
  }
  contact(e:MeleeEvent,personal:boolean){
    if(e.kind==='ko'){this.cheer=1;return;}
    if(e.kind!=='hit'&&e.kind!=='block'&&e.kind!=='break'&&e.kind!=='parry')return;
    if(!this.game.settings.data.reducedMotion){
      this.sparks.add(e,e.kind==='parry'||e.kind==='break');
      if(personal)this.punch=e.kind==='block'?.36:1;
    }
  }
  private poseViewer(dt:number,match:Lists){
    const q=TOURNEY_SEATS[this.seat], s=this.guest, v=this.viewer;
    const reduced=this.game.settings.data.reducedMotion;
    s.pos.set(q.x,q.y+.4,q.z);
    s.yaw=q.yaw;
    v.root.position.copy(s.pos);
    v.root.rotation.y=s.yaw;
    const floor=()=>q.y;
    v.update(s,{dt,t:this.t,move:0,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:floor});
    v.relax(s,this.t,dt,0,'sit',reduced,true,floor);
    let x=0,z=0,n=0;
    for(const f of match.fighters)if(f.hp>0){x+=match.poses[f.id].x;z+=match.poses[f.id].z;n++;}
    if(n){x/=n;z/=n;}
    const cam=this.camera;
    // Offset over one shoulder for a clear line past the player's ears.
    const lift=Math.max(0,-q.z)*.036;
    cam.position.set(q.x+(this.gallery?.16:1.27),q.y+(this.gallery?1.25:1.97+lift),q.z-(this.gallery?0:.63-.091*q.z));
    const yaw=yawTo(x-cam.position.x,z-cam.position.z);
    const pitch=Math.atan2(cam.position.y-1,Math.hypot(x-cam.position.x,z-cam.position.z));
    const instant=reduced||this.seatChanged||!this.watching;
    this.seatYaw=instant?yaw:dampAngle(this.seatYaw,yaw,2.5,dt);
    this.seatPitch=instant?pitch:damp(this.seatPitch,pitch,2.5,dt);
    cam.rotation.set(-this.seatPitch,this.seatYaw,0,'YXZ');
    cam.fov=clamp((this.gallery?49:68)/cam.aspect, this.gallery?29:42,82);
    this.seatChanged=false;
  }
  private follow(player:Fighter,controls:MeleeControls,at:Pick<Fighter,'x'|'z'>){
    const cam=this.camera,opts=this.game.settings.data;
    const yaw=controls.yaw, sin=Math.sin(yaw),cos=Math.cos(yaw);
    const impact=this.punch*opts.shake*.022;
    if(this.first){
      cam.fov=clamp(opts.fov,68,94);
      cam.position.set(at.x,this.rigs[player.id].eyeHeight,at.z);
      cam.rotation.set(-controls.pitch+impact,yaw,impact*.42,'YXZ');
    }else{
      const side=Math.min(.6,cam.aspect*.43);
      const pitch=controls.pitch+.145;
      const boom=2.68*Math.cos(pitch);
      cam.position.set(at.x+sin*boom+cos*side,1.64+Math.sin(pitch)*2.68,at.z+cos*boom-sin*side);
      cam.fov=clamp(opts.fov*.8,55,76);
      cam.rotation.set(-pitch-.015+impact,yaw+Math.atan2(side,boom+2.25),impact*.45,'YXZ');
    }
  }
  draw(dt:number,match:Lists,controls:MeleeControls,preview:boolean,seated:boolean) {
    const reduced=this.game.settings.data.reducedMotion,cam=this.camera;
    this.t+=dt;
    this.punch=Math.max(0,this.punch-dt*7);
    this.cheer=Math.max(0,this.cheer-dt*.72);
    this.grounds.update(reduced?0:this.t,reduced?0:this.cheer);
    this.sparks.update(dt);
    cam.aspect=innerWidth/innerHeight;
    cam.clearViewOffset();
    this.viewer.root.visible=seated&&!this.gallery;
    if(preview){
      const narrow=cam.aspect<1.07;
      cam.position.set(1.65,1.48,-3.4);
      cam.lookAt(.17,1.28,0);
      cam.fov=narrow?79:46;
      cam.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.215,narrow?innerHeight*.255:0,innerWidth,innerHeight);
    }else if(seated)this.poseViewer(dt,match);
    else this.follow(match.player!,controls,match.poses[match.player!.id]);
    this.watching=seated;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    for(const f of match.fighters){
      const rig=this.rigs[f.id];
      const hero=f===match.player;
      rig.root.visible=!preview||hero;
      if(!rig.root.visible)continue;
      rig.firstPerson(!preview&&!seated&&hero&&this.first);
      if(preview)rig.preview(f,dt,this.t,reduced);
      else{
        const distance=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);
        rig.tick(f,dt,this.t,distance>12,reduced,match.poses[f.id]);
        if(dt&&rig.footfall&&match.phase==='fight'){
          if(hero)this.game.audio.step(false,false,'sand');
          else if(distance<10)this.game.audio.stepAt(f.x,0,f.z,'sand',distance>5);
        }
      }
    }
    this.batch.sync();
    this.game.audio.setListener(cam.position.x,cam.position.y,cam.position.z,cam.rotation.y);
  }
  dispose(){
    this.batch.dispose();
    for(const rig of this.rigs)rig.dispose();
    this.viewer.dispose();
    this.sparks.dispose();
    this.grounds.dispose();
    this.sun.shadow.dispose();
    this.sky.geometry.dispose();this.sky.material.dispose();
    release(this.scene);
    this.scene.clear();
  }
}
