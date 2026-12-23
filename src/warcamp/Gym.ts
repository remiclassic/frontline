import * as THREE from 'three/webgpu';
import { campPaint } from './CampPaint';
import type { Game } from '../Game';
import type { Look } from '../core/Career';
import { hunterLook } from '../core/Hunts';
import { clamp, smoothstep } from '../core/math';
import { FIGURE } from '../render/creatures/Figure';
import { solveLimb } from '../render/SoldierRig';
import { Soldier } from '../sim/Soldier';
import { release, sharedMat } from '../world/Geo';
import { CampRig } from './CampActor';
import { dressAnaflow } from './Anaflow';
import { acornBell, barbell, gymDeck, rail } from './GymArt';
import { site } from './Places';

// Warm reflected light from the boards keeps the class readable at sundown.
const parquet=campPaint([.225,.182,.157]);
const floor=()=>0;
const target=new THREE.Vector3(), pole=new THREE.Vector3();
const matHeight=.033;

/** All exercise targets live in the athlete's frame, looking down -Z. The
 * movement rig supplies expression, ears and tail. The exercise owns the
 * spine and re-solves all four limbs from fixed feet and loaded grips. */
class Athlete extends CampRig {
  private bells:THREE.Mesh[]=[];
  private bar?:THREE.Mesh;
  constructor(private readonly subject:Soldier,name:string,x:number,z:number,look:Look|null=null) {
    super(subject,look,false);
    subject.state='alive';
    this.root.name=name;
    this.root.position.set(x,0,z);
    this.root.rotation.y=Math.PI;
    this.friendly=1;
    this.gun.visible=false;
    this.root.traverse(m=>{
      if(m instanceof THREE.Mesh){
        if(m.material===sharedMat)m.material=parquet;
        if(m.geometry===this.kit.cape[0]&&!look)m.visible=false;
      }
    });
  }
  equip(geometry:THREE.BufferGeometry,paired=true) {
    for(let i=0;i<(paired?2:1);i++){
      const m=new THREE.Mesh(geometry,parquet);
      m.castShadow=true;
      m.name=paired?'Acorn dumbbell':'Barbell';
      if(paired)this.bells.push(m);
      else this.bar=m;
      this.spine.add(m);
    }
  }
  prepare(dt:number,t:number,medium:boolean) {
    this.update(this.subject,{dt,t,medium,lie:0,prone:0,move:0,crouch:0,kick:0,reviving:false,ground:floor});
    this.hips.rotation.set(0,0,0);
    this.spine.rotation.set(0,0,0);
    this.gun.visible=false;
  }
  private planted(dip:number,sway=0) {
    const f=FIGURE[this.character];
    this.hips.position.set(sway,(f.thigh+f.shin)*(.984-dip*.393),dip*.183);
    this.spine.rotation.x=-dip*.345;
    this.head.rotateX(dip*.266);
    for(let i=0;i<2;i++){
      const side=i?1:-1, calf=f.shin-.04;
      target.set(side*(f.hip+.108),.072,0).sub(this.hips.position);
      pole.set(side*.42,.104,-1);
      solveLimb(this.legU[i],this.legL[i],target,f.thigh,calf,pole);
      const shoe=this.boot[i];
      shoe.quaternion.copy(this.legU[i].quaternion).multiply(this.legL[i].quaternion).invert();
      shoe.position.set(0,-.072,0).applyQuaternion(shoe.quaternion);
      shoe.position.y-=calf;
    }
  }
  private grip(i:number,x:number,y:number,z:number) {
    const f=FIGURE[this.character], side=i?1:-1;
    const hand=this.hand[i].set(side*x,.47*f.torso+y,z);
    pole.set(side*.59,-.92,.41);
    solveLimb(this.armU[i],this.armL[i],hand,f.arm,f.fore,pole);
  }
  /** Press, right and left victory salutes, then both hands from a deep squat. */
  lift(t:number,phase:number,move:number,miss:boolean) {
    const f=FIGURE[this.character], span=f.arm+f.fore;
    const rise=smoothstep(.145,.517,phase)*(1-smoothstep(.652,1,phase));
    const spring=Math.sin(Math.PI*clamp(phase/.37,0,1))**2;
    const stumble=miss?Math.sin(phase*Math.PI*3)*rise:0;
    const lean=(move===1?1:move===2?-1:0)*rise;
    const dip=.051+.025*Math.sin(t*3.49)+(move===3?.71:.256)*spring+(miss?.39*rise:0);
    this.planted(dip,.025*lean+.064*stumble);
    this.spine.rotation.z=.079*lean+.408*stumble;
    this.spine.rotation.y=.17*lean;
    this.head.rotateZ(-.108*lean-.382*stumble);
    for(let i=0;i<2;i++){
      const side=i?1:-1, reach=rise*((move===1&&!i||move===2&&i)?.165:1);
      const lift=reach*(miss?(i?.17:.72):1);
      const x=f.shoulder+span*(.213+.225*lift+.126*Math.sin(lift*Math.PI));
      const y=span*(-.472+1.255*lift+.033*Math.sin(t*3.49));
      const z=-span*(.685-.425*lift+.175*Math.sin(lift*Math.PI));
      this.grip(i,x,y,z);
      const bell=this.bells[i];
      bell.position.copy(this.hand[i]);
      bell.rotation.set(0,-side*.184,side*(.188+.293*lift+stumble*.513));
    }
  }
  squat(t:number) {
    const dip=.065+.802*(.5-.5*Math.cos(2.436*t))**1.31;
    this.planted(dip);
    const h=-.109+.061*dip, z=-.396-.054*dip;
    this.bar!.position.set(0,.47*FIGURE[this.character].torso+h,z);
    for(let i=0;i<2;i++)this.grip(i,.431,h,z);
  }
  chinUp(t:number) {
    // The shoulders move around the fixed rail. A following knee swing
    // keeps the legs below the hips on the return, never through the deck.
    const f=FIGURE[this.character], lift=.5-.5*Math.cos(2.894*t), h=.344-.394*lift;
    this.hips.position.set(0,rail.y-h-.47*f.torso,0);
    this.head.rotateX(.15*lift);
    for(let i=0;i<2;i++){
      this.grip(i,.338,h,-.291);
      this.legU[i].rotation.set(.375+.416*lift,0,i?.131:-.131);
      this.legL[i].rotation.set(-.79-.47*lift+.221*Math.sin(2.894*t),0,0);
      this.boot[i].rotation.set(.127,0,0);
      this.boot[i].position.set(0,-f.shin-.032,0);
    }
  }
}

function shadow() {
  const geo=new THREE.CircleGeometry(.42,14);
  const colors=[.031,.008,.023,.71];
  for(let j=1;j<geo.getAttribute('position').count;j++)colors.push(.031,.008,.023,0);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;
  m.scale.set(1.44,.891,1);
  return m;
}

export class Gym {
  readonly root=new THREE.Group();
  private readonly classFloor=new THREE.Group();
  private readonly deck=new THREE.Mesh(gymDeck(),parquet);
  private readonly contact=shadow();
  private readonly partnerShadow=this.contact.clone();
  private readonly kit:THREE.BufferGeometry[]=[];
  private instructor?:Athlete;
  private lifter?:Athlete;
  private climber?:Athlete;
  private player?:Athlete;
  private partnerBell?:THREE.BufferGeometry;
  private t=0;
  private pending=0;
  private phase=1;
  private move=0;
  private miss=false;

  constructor(private readonly g:Game) {
    const p=site('gym');
    this.root.name=p.name;
    this.root.position.set(p.x,g.terrain.heightAt(p.x,p.z)+.13,p.z);
    this.root.rotation.y=p.yaw;
    this.deck.castShadow=this.deck.receiveShadow=true;
    this.root.add(this.deck,this.classFloor);
    g.gr.scene.add(this.root);
  }
  private populate() {
    if(this.instructor)return;
    const coach=this.instructor=new Athlete(new Soldier(301,'Anaflow',0,'medic'),'Anaflow',-.86,-1.9);
    coach.root.position.y=matHeight;
    coach.root.rotation.y+=.124;
    const lifter=this.lifter=new Athlete(new Soldier(302,'Hazelnut',0,'rifleman'),'Hazelnut',2.803,-3.636);
    lifter.root.rotation.y-=.199;
    const climber=this.climber=new Athlete(new Soldier(303,'Skip',0,'scout'),'Skip',rail.x,rail.z-.291);
    const pink=acornBell(0xef286c), bar=barbell();
    this.partnerBell=acornBell(0x299a97);
    this.kit.push(...dressAnaflow(coach),pink,bar,this.partnerBell);
    coach.equip(pink);
    lifter.equip(bar,false);
    this.contact.position.set(-.86,matHeight+.005,-1.9);
    this.partnerShadow.position.set(.86,matHeight+.005,-1.9);
    this.partnerShadow.visible=false;
    const big=this.contact.clone();
    big.position.set(2.803,.005,-3.636);
    this.classFloor.add(coach.root,lifter.root,climber.root,this.contact,this.partnerShadow,big);
  }
  start() {
    this.populate();
    this.stop();
    const cls=this.g.choice.cls, data=this.g.career.data;
    const look=hunterLook(data.look,undefined,data.regalia?.equipped,cls);
    const member=this.player=new Athlete(new Soldier(304,'',0,cls),'Workout partner',.86,-1.9,look);
    member.equip(this.partnerBell!);
    member.root.rotation.y-=.124;
    member.root.position.y=matHeight;
    this.move=-1;
    this.phase=1;
    this.miss=false;
    this.classFloor.add(member.root);
    this.partnerShadow.visible=true;
    this.tick(0);
  }
  rep(hit=true) {
    if(!this.player)return;
    this.phase=0;
    this.move=(this.move+1)%4;
    this.miss=!hit;
  }
  stop() {
    if(!this.player)return;
    this.player.root.removeFromParent();
    this.player.dispose();
    release(this.player.root);
    this.player=undefined;
    this.partnerShadow.visible=false;
  }
  tick(dt:number) {
    const reduced=this.g.settings.data.reducedMotion;
    this.t+=dt*(reduced?.53:1);
    const d=this.g.gr.camera.position.distanceToSquared(this.root.position);
    this.classFloor.visible=!!this.player||d<32**2;
    if(!this.classFloor.visible)return;
    this.pending+=dt;
    const medium=!this.player&&d>13**2;
    if(medium&&this.instructor&&this.pending<.067)return;
    this.populate();
    const step=Math.min(.096,this.pending);
    this.pending=0;
    const coach=this.instructor!, lifter=this.lifter!, climber=this.climber!;
    for(const member of [lifter,climber]){
      member.setLod(medium?1:0);
      member.prepare(step,this.t,medium);
    }
    lifter.squat(this.t);
    climber.chinUp(this.t);
    if(this.player){
      this.phase=Math.min(1,this.phase+dt/.68);
      this.player.prepare(step,this.t,false);
      this.player.lift(this.t,this.phase,this.move,this.miss&&!reduced);
    }else{
      const cycle=this.t*.654;
      this.phase=cycle%1;
      this.move=Math.floor(cycle)%4;
    }
    coach.prepare(step,this.t,medium);
    coach.lift(this.t,this.phase,this.move,false);
  }
  dispose() {
    this.stop();
    this.root.removeFromParent();
    for(const actor of [this.instructor,this.lifter,this.climber])actor?.dispose();
    for(const geometry of this.kit)geometry.dispose();
    this.deck.geometry.dispose();
    this.contact.geometry.dispose();
    this.contact.material.dispose();
    release(this.root);
  }
}
