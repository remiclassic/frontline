import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { Hearth } from '../core/Hearth';
import { gather } from '../core/Economy';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import type { Walker } from './Walker';

/** Elapsed simulation time avoids losing a catch to a backgrounded tab. */
export class FloatTimer {
  state:'ready'|'waiting'|'bite'='ready';
  time=0;
  cast(delay:number){this.time=delay;this.state='waiting';}
  tick(dt:number,window:number){
    if(this.state==='ready')return;
    this.time-=dt;
    if(this.time<=0){
      if(this.state==='waiting'){this.state='bite';this.time=window;}
      else this.state='ready';
    }
  }
  reel(){
    const caught=this.state==='bite';
    this.state='ready';
    return caught;
  }
}

export class RiverClub {
  active=false;
  private timer=new FloatTimer();
  private group=new THREE.Group();
  private rod?:THREE.Mesh;
  private line?:THREE.Mesh;
  private float?:THREE.Mesh;
  private fish?:THREE.Mesh;
  private jump=0;
  private end=new THREE.Vector3();
  private move=new THREE.Vector3();
  private note='';
  private first=false;
  constructor(private g:Game,private w:Walker,private camp:Hearth){}
  get action(){return this.timer.state==='ready'?'Cast':'Reel'}
  start(){
    if(!this.camp.data.levels.workshop||this.active)return;
    this.active=true;
    this.first=this.w.first;
    this.w.poseFirst(false);
    // Anchor on the deck, not the riverbed several metres underneath.
    this.w.teleport(114.2,-41.02,0,2.15);
    this.w.pitch=-.45;
    const a=new GeoAcc();
    a.prim(UNIT.ico,0,.13,0,.237,.33,.237,0xff441f);
    a.prim(UNIT.cyl,0,.165,0,.24,.073,.24,0xfff6cb);
    a.prim(UNIT.cyl,0,.34,0,.037,.19,.037,0xffd983);
    this.float=new THREE.Mesh(a.build(),sharedMat);
    this.float.visible=false;
    // A rail-mounted bamboo rod keeps the caster's paws free to work
    // the reel. The brass ferrules follow a gently curved blank.
    const cane=new GeoAcc(),tip=(t:number)=>new THREE.Vector3(.334*t,1.13*t-.47*t*t,-2.8*t);
    for(let j=0;j<12;j++){
      const p=tip((j-1)/11),q=tip(j/11),mid=p.clone().lerp(q,.5),delta=q.clone().sub(p);
      const angle=Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),yaw=Math.atan2(-delta.x,-delta.z);
      const r=j===0?.074:.054-j*.0028;
      cane.prim(UNIT.cyl,mid.x,mid.y,mid.z,r,delta.length()+.01,r,j===0?0x653221:0xc38b43,angle-Math.PI/2,yaw);
      if(j%3===0||j===11)cane.prim(UNIT.cyl,q.x,q.y,q.z,r*1.24,.034,r*1.24,0xedc669,angle-Math.PI/2,yaw);
    }
    cane.prim(UNIT.cyl,.021,.012,-.12,.143,.12,.143,0x45332c,0,0,Math.PI/2);
    cane.prim(UNIT.cyl,.101,.012,-.12,.152,.019,.152,0xe7a94b,0,0,Math.PI/2);
    this.rod=new THREE.Mesh(cane.build(),sharedMat);
    this.rod.position.set(114.79,3.264,-42.08);
    const line=new GeoAcc().prim(UNIT.cyl,0,0,0,.016,1,.016,0xffe1ac);
    this.line=new THREE.Mesh(line.build(),sharedMat);
    const trout=new GeoAcc();
    trout.prim(UNIT.ico,0,0,0,.65,.226,.15,0x41837c);
    trout.prim(UNIT.ico,-.03,-.042,0,.554,.173,.163,0xffd897);
    for(const side of [-1,1]){
      trout.prim(UNIT.ico,-.206,.019,side*.061,.046,.05,.029,0x1d211f);
      trout.prim(UNIT.ico,.287,.053*side,0,.228,.091,.085,0xb34c24,0,0,side*.626);
    }
    this.fish=new THREE.Mesh(trout.build(),sharedMat);
    this.line.visible=this.fish.visible=false;
    this.group.add(this.float,this.rod,this.line,this.fish);
    this.g.gr.scene.add(this.group);
    this.note='East Bridge · Cast and wait for a bite';
  }
  act(){
    if(!this.active)return;
    if(this.timer.state==='ready'){
      this.jump=0;
      this.w.emote('point');
      this.timer.cast(1.6+Math.random()*3.8);
      this.note='Watch the float…';
    }else if(this.timer.reel()){
      const tier=this.camp.data.levels.workshop;
      this.w.emote('cheer');
      if(this.camp.catchFish()){
        this.jump=1;
        const bobber=this.float!.position;
        this.g.actionEffects?.reward(bobber.x,.06,bobber.z,0xacf1df,1.25,this.g.settings.data.reducedMotion);
        const catchLoot=gather('fish','river');
        const catchName=['Brook trout','Golden perch','Silver chub','Rosefin'][Math.floor(Math.random()*4)];
        this.note=catchName+' · +'+tier+' crown'+(tier===1?'':'s')+' · '+this.camp.data.catches+' caught · '+catchLoot;
        this.g.audio.kingdom();
      }else this.note=this.camp.warning||'Catch released';
    }else this.note='Too soon · Cast again';
  }
  tick(dt:number){
    const f=this.float!,was=this.timer.state;
    this.timer.tick(dt,this.g.settings.data.reducedMotion?4:this.camp.data.levels.workshop>1?2.2:1.35);
    const bite=this.timer.state==='bite';
    if(was!==this.timer.state){
      this.note=bite?'A bite! Reel now':'It got away · Cast again';
      if(bite){
        this.g.audio.uiClick();
        this.g.effects?.accent('ring',f.position.x,.045,f.position.z,.78,0xc6fff0,0,1,0);
      }
    }
    f.visible=this.timer.state!=='ready';
    const sway=this.g.settings.data.reducedMotion?0:Math.sin(this.timer.time*(bite?20:3));
    f.position.set(114.5+sway*.06,(bite?-.11:.01)+sway*.04,-51.65);
    f.rotation.z=sway*(bite?.45:.16);
    const rod=this.rod!,line=this.line!,fish=this.fish!;
    this.jump=Math.max(0,this.jump-dt*1.36);
    fish.visible=this.jump>0&&!this.g.settings.data.reducedMotion;
    if(fish.visible){
      const t=1-this.jump;
      fish.position.set(114.5-.8*t,6.4*t*(1-t),-51.65+t*2.2);
      fish.rotation.set(.17*Math.sin(t*19),.46*Math.sin(t*13),1.4*t-.67);
    }
    rod.rotation.x=bite?sway*.05-.08:this.jump*.23;
    line.visible=f.visible||fish.visible;
    if(line.visible){
      const tip=this.end.set(.334,.66,-2.8).applyQuaternion(rod.quaternion).add(rod.position);
      const target=this.move.copy(fish.visible?fish.position:f.position);
      target.y+=fish.visible?0:.409;
      line.position.copy(tip).lerp(target,.5);
      line.scale.y=tip.distanceTo(target);
      line.lookAt(target);
      line.rotateX(Math.PI/2);
    }
    const camera=this.g.gr.camera;
    camera.position.set(115.25,5.17,-39.02);
    camera.lookAt(114.4,1.82,-44.3);
    return this.note;
  }
  stop(){
    if(!this.active)return;
    this.active=false;
    this.timer.reel();
    this.w.poseFirst(this.first);
    this.w.pitch=-.125;
    this.w.emote('idle');
    this.group.removeFromParent();
    for(const m of [this.float,this.line,this.rod,this.fish])m?.geometry.dispose();
    release(this.group);this.group.clear();
    this.float=this.line=this.rod=this.fish=undefined;
    this.jump=0;
  }
}
