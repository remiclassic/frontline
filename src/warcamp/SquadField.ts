import * as THREE from 'three/webgpu';
import {MAP,SIDES_SWAPPED,setActiveMap} from '../world/Layout';
import {GREEN_VALLEY} from '../world/maps';
import {Terrain} from '../world/Terrain';
import {ColliderWorld} from '../world/Colliders';
import {NavGrid} from '../world/NavGrid';
import {WorldBuilder} from '../world/WorldBuilder';
import {CharacterRig} from '../render/creatures/CharacterRig';
import {Soldier} from '../sim/Soldier';
import type {Captain} from '../core/Captain';
import type {ClassId} from '../config';

export type FieldPose=[string,number,number,number,number,number,number,number,number,string,Soldier['state'],number,number,ClassId,number];
type Figure={soldier:Soldier,rig:CharacterRig,root:THREE.Group,shot:number,flash:number};

export class SquadField{
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(53,1,.1,145);
  private terrain=new Terrain();
  private world:WorldBuilder;
  private figures=new Map<string,Figure>();
  private elapsed=0;
  private point=new THREE.Vector3();
  constructor(){
    // Layout is shared with solo. Only borrow it during synchronous map construction.
    const previous=MAP,swapped=SIDES_SWAPPED;
    try{
      setActiveMap(GREEN_VALLEY);
      this.terrain.generate();
      this.world=new WorldBuilder(this.scene,this.terrain,new ColliderWorld(),new NavGrid(),GREEN_VALLEY.terrain.seed*7+1260);
      this.world.build();
      this.terrain.buildMeshes(this.scene);
    }finally{setActiveMap(previous,swapped);}
    const sun=new THREE.DirectionalLight(0xfff2d9,2);
    sun.position.set(-20,45,15);
    this.scene.add(new THREE.HemisphereLight(0xfaffff,0xb3aa9a,1.7),sun);
    this.scene.background=new THREE.Color(0xb2c6c8);
    this.scene.fog=new THREE.Fog(0xb2c6c8,49,110);
  }
  dispose(){
    for(const a of this.figures.values())a.rig.disposeCape();
    this.figures.clear();
    this.world.dispose();this.terrain.dispose(this.scene);
  }
  draw(dt:number,rows:FieldPose[],me:string,people:Map<string,Captain>,c:CanvasRenderingContext2D){
    const mine=rows.find(p=>p[0]===me);
    if(!mine)return;
    const w=innerWidth,h=innerHeight;
    this.elapsed+=dt;
    const camera=this.camera;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    const rise=Math.max(30,19/camera.aspect);
    camera.position.set(mine[1]-rise*.54,mine[8]+rise,mine[2]);
    camera.lookAt(mine[1]+6,mine[8],mine[2]);camera.updateMatrixWorld();
    const xy=(x:number,y:number,z:number)=>{
      const p=this.point.set(x,y,z).project(camera);
      return [(1+p.x)*w/2,(1-p.y)*h/2] as const;
    };
    c.textAlign='center';c.font='bold 13px system-ui';
    c.beginPath();
    for(const [x,z] of [[-137,-58],[-85,-58],[-85,-20],[-137,-20]]){
      c.lineTo(...xy(x,this.terrain.heightAt(x,z),z));
    }
    c.closePath();c.strokeStyle='#ffdb83';c.lineWidth=2;c.stroke();
    for(const [id,x,z,yaw,team,,shot,marked,y,,state,hp,,cls] of rows){
      const captain=people.get(id);
      let a=this.figures.get(id);
      if(!a){
        const soldier=new Soldier(this.figures.size+1,captain?.name??'Raider',team,cls);
        soldier.captain=captain;soldier.equip();soldier.pos.set(x,y,z);
        const rig=new CharacterRig(soldier,null),root=new THREE.Group();
        root.add(rig.root);this.scene.add(root);
        a={soldier,rig,root,shot,flash:0};this.figures.set(id,a);
      }
      const {soldier:s,root,rig}=a;
      root.visible=!!team||!!captain;
      if(!root.visible)continue;
      const d=Math.hypot(s.pos.x-x,s.pos.z-z);
      s.gait.begin(s);s.pos.lerp(this.point.set(x,y,z),d>3?1:1-Math.exp(-dt*22));
      s.state=state;s.hp=hp;s.yaw=yaw;s.gait.finish(s,dt);
      root.position.copy(s.pos);root.rotation.set(0,yaw,state==='alive'?0:1.44,'YXZ');
      if(a.shot!==shot){a.flash=.11;a.shot=shot;}
      a.flash=Math.max(0,a.flash-dt);
      rig.update(s,{dt,t:this.elapsed,move:Math.min(1,d*5),lie:0,prone:0,crouch:0,kick:a.flash*5,
        reviving:false,ground:(gx,gz)=>this.terrain.heightAt(gx,gz)});
      const [u,v]=xy(s.pos.x,s.pos.y+2.5,s.pos.z);
      if(a.flash){
        c.strokeStyle='#ffe291';c.beginPath();c.moveTo(...xy(x,y+1.3,z));
        c.lineTo(...xy(x-4*Math.sin(yaw),y+1.3,z-4*Math.cos(yaw)));c.stroke();
      }
      const color=marked?'#ffdc57':team?'#ff9c88':id===me?'#ffe39d':'#88efff';
      const label=(marked?'◆ FOCUS':id===me?'YOU':s.name)+(state==='down'?' · DOWN':state==='dead'?' · OUT':'');
      const size=c.measureText(label).width+14;
      c.fillStyle='#111923df';c.fillRect(u-size/2,v-18,size,23);
      c.fillStyle=color;c.fillText(label,u,v-4);c.fillRect(u-size/2,v+2,size*Math.max(0,hp)/100,3);
    }
  }
}
