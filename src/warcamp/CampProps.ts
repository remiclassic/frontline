import * as T from 'three/webgpu';
import type { Game } from '../Game';
import { loft, ring } from '../render/creatures/Sculpt';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import {livingEnabled} from '../living/Traits';
import type { Walker } from './Walker';

export const POT_SITE={x:15,z:13};
export const DIG_SITE={x:-37,z:10};
export type PropPhase='pot'|'dig'|'done';
export type PropAction='pickup'|'throw'|'key'|'dig';
const brass=0xffbc42, cream=0xffe6aa, pine=0x17514c, clay=0xc65432, dark=0x46212a;
const tau=2*Math.PI;

export function urn(){
  const a=new GeoAcc();
  const bands=[[-.36,.18],[-.3,.21],[-.11,.32],[.06,.33],[.12,.32],[.16,.30],[.25,.185],[.28,.18],[.3,.22],[.36,.22],[.36,.157],[.235,.15]];
  const colors=[pine,clay,0xe57841,pine,cream,clay,pine,brass,pine,cream,dark];
  for(let i=1;i<bands.length;i++){
    const sections=bands.slice(i-1,i+1).map(([y,r])=>ring('y',[0,y,0],r,r,16));
    loft(a,sections,()=>colors[i-1],{capStart:i===1,capEnd:i===bands.length-1});
  }
  for(let i=0;i<8;i++){
    const u=i*tau/8;
    a.box(.333*Math.sin(u),.003,.333*Math.cos(u),.07,.07,.014,cream,0,u,.785);
  }
  // Broken glaze on both sides, following the profile of the shoulder.
  for(const s of [-1,1]){
    for(const [x,y,r,h,angle,lean] of [[0,.31,.225,.11,.19,0],[.024,.203,.256,.157,-.49,-.9],[.05,.093,.331,.11,.3,-.2],[.08,-.01,.336,.13,-.65,0]]){
      a.box(s*x,y,s*r,.024,h,.018,dark,lean,s<0?Math.PI:0,angle);
    }
  }
  return a;
}

function key(){
  const a=new GeoAcc(),shine=new T.Color(2.7,1.4,.24);
  for(let i=0;i<12;i++){
    const u=i*tau/12;
    a.box(.137*Math.cos(u),.175+.137*Math.sin(u),0,.055,.083,.06,shine,0,0,u);
  }
  a.box(0,-.124,0,.057,.405,.057,brass);
  for(const y of [-.28,-.19])a.box(.061,y,0,.134,.05,.059,brass);
  a.box(0,.02,0,.115,.045,.09,cream);
  // The same evergreen cut into the tree marker.
  a.prim(UNIT.cone,0,.186,0,.14,.147,.09,pine);
  a.box(0,.12,0,.025,.08,.034,brass);
  return a;
}

function cache(){
  const a=new GeoAcc();
  a.box(0,.258,0,.92,.477,.6,pine);
  a.box(0,.45,0,.95,.042,.62,dark);
  a.box(0,.53,0,.95,.125,.63,0x29696a);
  for(const s of [-1,1]){
    a.box(s*.34,.307,0,.07,.59,.65,brass);
    for(const h of [.11,.52])a.prim(UNIT.ico,s*.34,h,.331,.043,.043,.035,cream);
  }
  a.box(0,.395,.329,.16,.193,.049,brass);
  a.box(0,.39,.357,.04,.095,.018,dark);
  a.box(0,.637,0,.244,.044,.052,cream);
  for(const s of [-1,1])a.box(s*.1,.61,0,.04,.073,.05,brass);
  return a;
}

function grove(){
  const a=new GeoAcc();
  a.prim(UNIT.cyl,-1.65,1.51,0,.71,3.4,.71,0x713e29);
  for(let i=0;i<4;i++){
    const d=3.35-i*.62;
    a.prim(UNIT.cone,-1.65,2.75+i*.78,0,d,2.45,d,[0x164641,0x226259,0x387d61,0x67a359][i],0,i);
  }
  a.prim(UNIT.cyl,-1.65,1.31,0,.76,.21,.76,0xc14a28);
  a.box(-1.26,1.31,0,.09,.5,.5,brass,Math.PI/4);
  a.prim(UNIT.cone,-1.19,1.35,0,.07,.34,.32,pine);
  a.box(-1.19,1.17,0,.056,.135,.045,pine);
  a.prim(UNIT.ico1,0,0,0,1.73,.34,1.35,0x82462d);
  for(let i=0;i<17;i++){
    const u=i*2.4;
    a.prim(UNIT.ico,.75*Math.sin(u),.068,.59*Math.cos(u),.26,.19,.224,i%2?0xa95a33:0x653b29,0,i);
  }
  // Folding shovel leant against the mound.
  a.box(-.67,.244,.46,.095,.401,.28,0x859191,0,0,.33);
  a.box(-.81,.65,.46,.075,.65,.075,0xeaa756,0,0,.33);
  a.box(-.92,.975,.46,.091,.098,.294,pine,0,0,.33);
  return a;
}

/** Local, temporary props. Only the caller commits discoveries to the profile. */
// Keep the ballistic origin in world space while the existing carry pose
// places a shared-geometry copy between the Captain's paws.
export class Grip {
  private actor?:Walker['actor'];
  private copy?:T.Mesh;
  private walker?:Walker;
  show(w:Walker,mesh:T.Mesh){
    if(this.actor&&(this.actor!==w.actor||w.first))this.clear();
    this.walker=w;w.carryWeight=mesh.scale.x<.6?.42:1;
    if(w.first){mesh.visible=true;return;}
    if(!this.copy){
      const copy=this.copy=new T.Mesh(mesh.geometry,mesh.material);
      copy.visible=true;
      copy.userData.grasp=mesh.scale.x<.6?.175:.301;
      if(mesh.scale.x!==1)copy.geometry=mesh.geometry.clone().scale(mesh.scale.x,mesh.scale.y,mesh.scale.z);
      copy.userData.scaled=copy.geometry!==mesh.geometry;
      this.actor=w.actor;
      this.actor.hold(copy);
      this.actor.emote('carry',false);
    }
    mesh.visible=false;
  }
  clear(){
    if(this.walker){this.walker.carryWeight=0;this.walker=undefined;}
    if(this.actor&&this.copy){
      this.actor.releaseGrip(this.copy);
      if(this.actor.emoteName==='carry')this.actor.emote('idle',false);
      if(this.copy.userData.scaled)this.copy.geometry.dispose();
      this.copy=undefined;this.actor=undefined;
    }
  }
}
export function carryProp(w:Walker,mesh:T.Mesh,time:number){
  const {x,y,z,yaw,first}=w,side=first?.46:.29;
  mesh.position.set(x-.85*Math.sin(yaw)+side*Math.cos(yaw),y+1+.027*Math.sin(5*time),z-.85*Math.cos(yaw)-side*Math.sin(yaw));
  if(w.carryWeight&&first){
    const stride=w.strideVelocity;
    const weight=w.carryWeight,step=stride?Math.min(1,Math.hypot(stride.velX,stride.velZ)/5):0;
    const sway=step&&!w.reduceCarryMotion?step*Math.sin(time*8.5)*.018*weight:0;
    mesh.position.y+=.31+.68*Math.sin(w.pitch)-weight*.045+sway;
    mesh.position.x-=.14*Math.cos(yaw);mesh.position.z+=.14*Math.sin(yaw);
  }
  mesh.rotation.set(.15,yaw,-.09);
}
export function launch(w:Walker,v:T.Vector3,speed=6){
  v.set(-speed*Math.sin(w.yaw),3+Math.sin(w.pitch)*2,-speed*Math.cos(w.yaw));
  if(livingEnabled()){
    const motion=w.strideVelocity;
    if(motion){v.x+=motion.velX*.67;v.z+=motion.velZ*.67;}
    v.y+=Math.sin(w.pitch)*1.45;
  }
}
export function flyProp(g:Game,mesh:T.Mesh,v:T.Vector3,dt:number,hit:{t:number,nx:number,ny:number,nz:number,mat:number},r=.25){
  const p=mesh.position,speed=v.length(),distance=dt*speed;
  const wall=g.col.raycast(p.x,p.y,p.z,v.x/speed,v.y/speed,v.z/speed,distance+r,hit);
  p.addScaledVector(v,wall?Math.max(0,hit.t-r)/speed:dt);
  mesh.rotation.x-=dt*8;
  v.y-=dt*15;
  return wall||p.y<=g.terrain.heightAt(p.x,p.z)+r+.02;
}
export class CampProps {
  private grip=livingEnabled()?new Grip():undefined;
  private root=new T.Group();
  private pot=this.mesh(urn());
  private drop=this.mesh(key());
  private site=this.mesh(grove());
  private chest=this.mesh(cache());
  private bits=Array.from({length:12},(_,i)=>this.mesh(new GeoAcc().prim(UNIT.ico,0,0,0,.165,.134,.066,[clay,cream,clay,pine][i%4])));
  private phase:PropPhase='pot';
  private mode:'idle'|'held'|'air'|'broken'='idle';
  private velocity=new T.Vector3();
  private hit={t:0,nx:0,ny:0,nz:0,mat:0};
  private time=0;
  private burst=Infinity;
  private origin=new T.Vector3();
  private dug=Infinity;
  private floorY=0;
  constructor(private g:Game,private w:Walker){
    this.root.name='Warcamp discoveries';
    this.root.visible=false;
    this.site.position.set(DIG_SITE.x,g.terrain.heightAt(DIG_SITE.x,DIG_SITE.z),DIG_SITE.z);
    this.chest.rotation.y=1.3;
    this.reset();
    g.gr.scene.add(this.root);
  }
  private mesh(a:GeoAcc){
    const mesh=new T.Mesh(a.build(),sharedMat);
    mesh.visible=false;
    this.root.add(mesh);
    return mesh;
  }
  private reset(){
    this.grip?.clear();
    this.mode='idle';
    this.pot.position.set(POT_SITE.x,this.g.terrain.heightAt(POT_SITE.x,POT_SITE.z)+.36,POT_SITE.z);
    this.pot.rotation.set(0,-1.2,0);
  }
  get keyPosition(){
    return this.phase==='pot'&&this.mode==='broken' ? this.drop.position : undefined;
  }
  action():PropAction|undefined{
    if(!this.root.visible)return;
    const near=(p:T.Vector3,r:number)=>Math.abs(this.w.y-p.y)<2.2&&Math.hypot(this.w.x-p.x,this.w.z-p.z)<r;
    if(this.phase==='dig'&&near(this.site.position,2.34))return 'dig';
    if(this.phase!=='pot')return;
    if(this.mode==='held')return 'throw';
    if(this.mode==='idle'&&near(this.pot.position,2.24))return 'pickup';
    if(this.mode==='broken'&&near(this.drop.position,2.6))return 'key';
  }
  interact(){
    const action=this.action();
    if(action==='pickup'){
      this.mode='held';
      this.carry();
    }else if(action==='throw'){
      this.grip?.clear();this.pot.visible=true;
      this.mode='air';
      launch(this.w,this.velocity);
    }else if(action==='dig'){
      this.dug=0;
      const p=this.site.position;
      this.g.cues?.noise(p.x,p.z,10);
      if(this.grip){
        this.g.audio.play('thud','sfx',.52,.61,p.x,p.y,p.z,3,20);
        this.g.audio.play('clack','sfx',.45,.85,p.x,p.y,p.z,3,20,.24);
        this.g.effects?.propImpact('hay',p.x,p.y,p.z,.45,.73,false);
        this.g.fieldwork.harvest('ore');
      }else this.g.audio.smash(p.x,p.y,p.z,false);
    }
    return action;
  }
  private carry(){
    carryProp(this.w,this.pot,this.time);
  }
  private fly(dt:number){
    if(!flyProp(this.g,this.pot,this.velocity,dt,this.hit))return;
    const p=this.pot.position,ground=this.g.terrain.heightAt(p.x,p.z);
    this.mode='broken';
    this.g.cues?.noise(p.x,p.z,14);
    this.g.cues?.onImpact?.(p);
    this.g.audio.glass(p.x,p.y,p.z);
    this.origin.copy(p);
    this.burst=0;
    this.drop.position.copy(p);
    // Return the key to the thrower's feet on steep banks or inaccessible landings.
    const w=this.w;
    this.floorY=Math.max(ground,this.g.col.groundTop(p.x,p.z,w.y));
    if(Math.abs(this.floorY-w.y)>1||Math.hypot(p.x-w.x,p.z-w.z)>7||this.g.col.resolveCircle({x:p.x,z:p.z},.39,this.floorY,1.76,.4)){
      this.drop.position.set(w.x,w.y,w.z);
      this.floorY=w.y;
    }
  }
  tick(dt:number,phase:PropPhase,visible=true){
    if(phase!==this.phase){
      this.phase=phase;
      if(phase==='pot')this.reset();
    }
    this.root.visible=visible;
    if(!visible){this.grip?.clear();return;}
    this.time+=dt;
    this.dug+=dt;
    if(this.mode==='held')this.carry();
    if(this.mode==='air')this.fly(Math.min(dt,.08));
    this.pot.visible=phase==='pot'&&this.mode!=='broken';
    if(this.pot.visible&&this.mode==='held')this.grip?.show(this.w,this.pot);
    else this.grip?.clear();
    this.drop.visible=phase==='pot'&&this.mode==='broken';
    if(this.drop.visible){
      this.drop.position.y=this.floorY+.75+.087*Math.sin(this.time*3);
      this.drop.rotation.set(0,this.time*1.7,.5);
    }
    this.site.visible=true;
    this.chest.visible=this.dug<5;
    if(this.chest.visible){
      this.chest.position.copy(this.site.position);
      this.chest.position.y+=.15-.76*Math.pow(Math.max(0,1-this.dug*2.3),3);
      this.chest.scale.setScalar(Math.min(1,(5-this.dug)*3));
    }
    if(this.burst<1.1){
      this.burst+=dt;
      const t=this.burst;
      this.bits.forEach((bit,i)=>{
        bit.visible=t<1.1;
        const u=i*2.4,d=t*(.68+i%4*.37);
        const x=this.origin.x+Math.cos(u)*d,z=this.origin.z+Math.sin(u)*d;
        const y=Math.max(this.g.terrain.heightAt(x,z)+.04,this.origin.y+t*(2+i%3-9*t));
        bit.position.set(x,y,z);
        bit.rotation.set(t*9,i,t*6);
        bit.scale.setScalar(Math.max(0,Math.min(1,(1.1-t)*3)));
      });
    }
  }
  dispose(){
    this.grip?.clear();
    this.root.removeFromParent();
    release(this.root);
    for(const mesh of this.root.children)(mesh as T.Mesh).geometry.dispose();
  }
}


