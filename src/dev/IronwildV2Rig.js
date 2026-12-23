import {Refinement} from './IronwildRefinement';
import * as T from 'three/webgpu';
import {RangeRig} from './IronwildRange';
import {WEAPONS} from '../config';
import {MovementActions} from '../sim/MovementActions';
import {integrateStride} from '../sim/FootMotion';
import {CROUCH_SPEED} from '../sim/Gait';
import {solveLimb} from '../render/SoldierRig';
import {damp,smoothstep,clamp} from '../core/math';
import {cueAt,directions} from './IronwildPrograms';
import tracks from './ironwildV2Tracks.json';

const dt=1/60, V=T.Vector3,down=new V(0,-1,0);
export const crates=[[-4,-6],[4,-9],[-5,4],[5,6],[-4,-19],[4,-22]];
export function floor(x,z){
 const ramp=clamp((3-z)/8,0,1);
 if(x>6&&x<10)return 1.2*ramp;
 if(x< -6&&x> -10)return Math.floor(ramp*8)*.15;
 return 0;
}
// Evaluate the supporting surface of the actual boot, including pitched
// heels. Cache unique vertices so seam duplicates never enter the hot loop.
const soleCache=new WeakMap();
function soleHeight(mesh){
 const geo=mesh.geometry;
 let points=soleCache.get(geo);
 if(!points){
  points=[];const seen=new Set(),a=geo.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),key=x+','+y+','+z;
   if(!seen.has(key)){points.push(x,y,z);seen.add(key)}
  }
  soleCache.set(geo,points);
 }
 const e=mesh.matrixWorld.elements;
 let bottom=Infinity;
 for(let i=0;i<points.length;i+=3)bottom=Math.min(bottom,e[1]*points[i]+e[5]*points[i+1]+e[9]*points[i+2]+e[13]);
 return bottom-floor(e[12],e[14]);
}
const sample=new V(),dest=new V(),q=new T.Quaternion(),inv=new T.Quaternion();
function direction(frames,u,j,out){
 const x=clamp(u,0,1)*(frames.length-1),i=Math.floor(x);
 return out.fromArray(frames[i],j).lerp(dest.fromArray(frames[Math.min(i+1,frames.length-1)],j),x-i).normalize();
}
export class V2Rig extends RangeRig{
 constructor(o){
  super(o.cls??'medic',o.id,'study',false);
  this.o=o;this.refinement=new Refinement();
  this.actions=new MovementActions();
  this.m={velX:0,velZ:0,stepX:0,stepZ:0};
  if(this.bow)this.bow.equipQuiver(this.figure);
  this.I={t:0,dt,ground:floor,move:0,crouch:0,prone:0,lie:0,kick:0,reviving:false};
  this.lastShot=-10;this.releaseAt=-10;this.reloadAt=-10;this.swapAt=-10;
  this.shoulderSide=1;this.shoulderBlend=1;this.swapShoulder=false;this.letDown=false;
  this.drawTime=0;this.aim=0;this.carry=0;this.lean=0;this.turnBase=0;
  this.alert=0;this.sprintPose=0;this.breath=0;this.loadWeight=0;this.earLag=0;this.lastSpeed=0;this.count=0;this.lastStart=-1;
  this.poles=[new V(),new V()];this.lastTrigger=false;this.soles=[0,0];this.sink=0;
  const def=WEAPONS[o.mixed?'sabre':o.id==='pistol'?'rifle':'pistol'];
  this.actor.slots[1]={def,ammo:def.mag,reserve:def.reserve,mode:0};
  this.actor.pos.set(0,0,0);
 }
 step(frame,keys){
  const o=this.o,s=this.actor,t=frame*dt,g=s.gait,I=this.I,m=this.m;
  const cue=cueAt(o.program,t);if(!cue)return;
  const {name,age,duration,start}=cue,free=name==='free',enter=start!==this.lastStart;
  if(enter){this.count=0;this.turnBase=s.yaw;this.lastStart=start}
  const has=w=>name.split(' ').includes(w);
  this.label=name;
  const crouch=free?keys.has('KeyC'):has('crouch');
  const trigger=free?keys.has('Fire'):has('burst')||has('single')||has('auto');
  const held=free?keys.has('Aim')||trigger:has('draw');
  // A cancelled draw stays cancelled until both draw controls are up.
  const cancel=this.bow&&free&&(keys.has('KeyB')||keys.has('CancelDraw'));
  if(cancel&&held)this.letDown=true;
  const drawing=held&&!this.letDown&&!cancel;
  if(!held)this.letDown=false;
  const aim=free?drawing:has('aim')||trigger||drawing;
  const swap=free&&keys.has('KeyV');
  if(free&&(keys.has('ShoulderTap')||swap&&!this.swapShoulder))this.shoulderSide*=-1;
  this.swapShoulder=swap;
  this.shoulderBlend=damp(this.shoulderBlend,this.shoulderSide,12,dt);
  const sprint=free?keys.has('ShiftLeft')&&!aim&&!crouch:has('sprint');
  s.crouch=crouch;s.sprinting=sprint;
  let side=0,fwd=0;
  if(free){
   side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   fwd=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
   s.yaw+=dt*2.25*(Number(keys.has('KeyQ'))-Number(keys.has('KeyE')))+(keys.yaw||0);
   s.pitch=clamp(s.pitch+(keys.pitch||0),-.52,.52);
  }else{
   if(has('pivot'))s.yaw=this.turnBase+(has('90')?Math.PI/2:Math.PI)*smoothstep(0,duration,age);
   if(has('turn'))s.yaw+=dt*1.6;
   if(has('left'))side=-1;else if(has('right'))side=1;else if(has('back'))fwd=-1;
   else if(has('walk')||has('jog')||has('run')||sprint){
    const theta=directions.indexOf(o.direction)*Math.PI/4;
    side=Math.sin(theta);fwd=Math.cos(theta);
   }
  }
  const speed=(crouch?CROUCH_SPEED:sprint?7.65:has('run')?5.1:has('jog')?3.1:
   free?(keys.has('AltLeft')?1.55:aim?2.35:4.8):has('walk')?1.55:2.65)*o.pace/Math.max(1,Math.hypot(side,fwd));
  const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  const vx=speed*(side*c-fwd*sn),vz=speed*(-side*sn-fwd*c);
  g.begin(s);g.requestedX=vx;g.requestedZ=vz;
  if((free?keys.has('Space')&&!this.dodgeKey:enter&&has('dodge'))&&this.actions.evadeReady)this.actions.start(s.yaw,side||1,fwd);
  this.dodgeKey=keys.has('Space');
  integrateStride(m,vx,vz,!vx&&!vz?27:sprint?13.5:17,dt);
  this.actions.blend(m,g,s.yaw,dt);
  const p=s.pos;
  for(const axis of ['x','z']){
   const old=p[axis];p[axis]+=axis==='x'?m.stepX:m.stepZ;
   if(Math.abs(p[axis])>52||floor(p.x,p.z)>p.y+.21||crates.some(([x,z])=>Math.abs(x-p.x)<1.04&&Math.abs(z-p.z)<1.04))p[axis]=old;
  }
  p.y=floor(p.x,p.z);g.finish(s,dt);s.speed=g.speed;
  const switchKey=keys.has('KeyX');
  const slot=free?(switchKey&&!this.switchKey?1-s.cur:s.cur):Number(has('sabre')||has('switch'));
  this.switchKey=switchKey;
  if(!this.bow&&slot!==s.cur&&!s.reloadT){s.cur=slot;this.swapAt=t;this.reloadAt=-10}
  const melee=s.slot.def.id==='sabre',def=s.slot.def;
  this.melee=melee;
  const lean=free&&!melee&&!sprint&&!this.actions.dodging?
   Number(keys.has('KeyF'))-Number(keys.has('KeyZ')):0;
  s.lean=damp(s.lean,lean*(crouch?.68:.84),13,dt);
  const request=free?keys.has('KeyR')&&!this.reloadKey:enter&&has('reload');
  this.reloadKey=keys.has('KeyR');
  if(!this.bow&&!melee&&request&&!s.reloadT){
   this.reloadAt=t;s.slot.ammo=has('empty')?0:Math.max(1,Math.min(def.mag-1,s.slot.ammo));
  }
  const remaining=def.reload-(t-this.reloadAt);
  if(s.reloadT&&remaining<=0)s.slot.ammo=def.mag;
  s.reloadT=Math.max(0,remaining);
  const fire=melee?(has('combo')&&this.count<3)||trigger:trigger&&(free||this.count<(has('single')?1:has('burst')?3:Infinity));
  if(!this.bow&&fire&&!s.reloadT&&!this.actions.dodging&&t-this.swapAt>.35&&t-this.lastShot>=60/def.rpm-1e-6&&(melee||s.slot.ammo>0)){
   if(melee)s.chainSword(def.id,t,60/def.rpm);
   else s.slot.ammo--;
   this.count++;s.lastShotT=this.lastShot=t;
   if(!melee)o.shot?.(s);
  }
  if(this.bow){
   if(this.lastTrigger&&!drawing&&!cancel&&!this.letDown&&this.drawTime>.5){this.releaseDraw=this.drawTime;this.releaseAt=t;o.shot?.(s)}
   if(this.lastTrigger&&!drawing&&(cancel||this.letDown))this.releaseAt=-10;
   if(!this.lastTrigger&&drawing)this.redrawAt=t;
   this.lastTrigger=drawing;
   this.drawTime=clamp(this.drawTime+(drawing?dt:-dt*1.85),0,1.333);
   this.age=drawing||t-this.releaseAt>1.75?-1:t-this.releaseAt;
   if(this.age===0&&!this.bow.launch)this.age=-1;
   this.time=.24+(this.age>=0?1.333:this.drawTime);
  }else this.age=melee?Infinity:t-this.lastShot;
  this.kick=I.kick=this.age<0||this.bow?0:Math.exp(-this.age*16);
  I.t=t;I.move=damp(I.move,clamp(s.speed/3.4,0,1),13,dt);
  I.crouch=damp(I.crouch,+crouch,crouch?11:8,dt);
  this.aim=s.aimWeight=I.aim=damp(this.aim,Number(aim&&!s.reloadT&&!melee&&!this.actions.dodging),aim?12:9,dt);
  this.carry=damp(this.carry,has('relaxed')?-.24:has('high')?.39:has('combat')?.17:has('alert')?.07:0,8,dt);
  this.lean=damp(this.lean,side*I.move,9,dt);
  this.earLag=damp(this.earLag,clamp((s.speed-this.lastSpeed)*.47,-.26,.26),12,dt);
  this.lastSpeed=s.speed;
  this.alert=damp(this.alert,Number(aim||trigger||has('combat')),aim?14:6,dt);
  this.sprintPose=damp(this.sprintPose,Number(sprint),sprint?10:15,dt);
  this.loadWeight=s.reloadT?Math.sin(Math.PI*(1-s.reloadT/def.reload))**2:0;
  this.breath=Math.sin(2.15*t)*.012*(1-I.move)*(1-this.aim);
  this.category=this.bow?'Bow':melee?'Melee':s.reloadT?'Reload':crouch?'Crouch':this.kick>.04||trigger?'Fire':aim?'Aim':'Travel';
  this.source=o.overrides[name]||o.overrides[this.category]||o.source;if(this.bow&&this.source==='Production')this.source='V1';
  this.refined=this.source==='V3';
  if(this.bow){
   this.bow.quiver.visible=this.refined;
   this.bow.position.set(0,0,0);this.bow.quaternion.identity();
  }
  if(this.refined&&this.bow&&this.age>=0)this.time=.24+this.releaseDraw;
  if(this.refined&&this.bow){
   // Rapid repeat draws return to the slack string before loading again.
   const elapsed=t-this.redrawAt;
   this.renock=drawing&&t-this.releaseAt<1.28&&elapsed<.31?
    smoothstep(0,.095,elapsed)*(1-smoothstep(.095,.31,elapsed)):0;
  }
  if(this.refined&&this.swapAt===t)this.refinement.shoulder=0;
  if(this.refined&&!this.bow&&!melee){
   // Flash and shot time stay immediate. Spread the shoulder impulse over
   // two samples so aim-to-burst doesn't snap the wrist backwards.
   this.stockKick=damp(this.stockKick??0,this.lastShot>=this.swapAt?this.kick:0,43,dt);
   this.kick=I.kick=this.stockKick;
  }else this.stockKick=0;
  if(this.refined&&!this.bow&&this.swapAt===t)this.interaction.layers.switchItem(t);
  if(this.refined)this.source='V2';
  else if(this.refinement.ribbon){this.refinement.ribbon.visible=false;this.refinement.samples=0}
  this.phase=s.reloadT?1-s.reloadT/def.reload:this.bow?this.drawTime/1.333:(s.walkPhase/6.283%1+1)%1;
  this.clip=this.chooseClip();
  this.root.position.copy(p);this.root.rotation.set(0,s.yaw,0,'YXZ');if(this.refined)this.refinement.begin(this);this.update(s,I);
  if(this.bow)this.gun.visible=false;
  if(this.source==='V2'){
   // Lift the muzzle clear of the scope on the magazine exchange.
   this.head.rotation.x+=this.loadWeight*(.14+.18*I.crouch);
   this.head.rotation.y+=this.loadWeight*.14;
   this.head.rotation.z-=.06*this.aim;
  }
  if(this.source==='Quaternius')this.reference(t);
  if(this.source==='KayKit')this.referenceKay();
  if(o.secondary&&this.source==='V2'){
   for(let i=0;i<this.ears.length;i++){
    this.ears[i].rotation.x+=this.earLag*(i?.72:1)+.074*this.kick;
    this.ears[i].rotation.z+=.064*this.lean;
   }
  }
  this.root.updateMatrixWorld(true);
  for(let i=0;i<2;i++)this.soles[i]=soleHeight(this.boot[i]);
  const lowest=Math.min(...this.soles);
  // Stay inside the rendered hierarchy. Keep the controller and planted
  // horizontal coordinates intact. Never lower a boot into a step.
  const wanted=this.source==='V2'&&!this.actions.dodging?clamp(lowest-.003,0,.074)*smoothstep(.35,.96,I.crouch):0;
  this.sink=Math.min(wanted,damp(this.sink,wanted,36,dt));
  if(this.sink>0){
   this.hips.position.y-=this.sink;
   if(this.bow)this.bow.position.y=-this.sink;
   this.soles[0]-=this.sink;this.soles[1]-=this.sink;
   this.root.updateMatrixWorld(true);
  }else if(this.bow)this.bow.position.y=0;
  if(this.refined){
   this.refinement.plant(this);
   if(this.bow&&this.bow.solveFrame){
    // Species overlays rotate the torso after solveArms. Apply the same
    // rigid transform to limbs, string, nock and quiver before launch.
    const b=this.bow;
    b.quaternion.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion)
     .multiply(inv.copy(b.solveFrame).invert());
    b.position.copy(this.spine.position).applyQuaternion(this.hips.quaternion)
     .add(this.hips.position).sub(sample.copy(b.solveBase).applyQuaternion(b.quaternion));
    b.updateMatrixWorld(true);
    b.flight(this.age,t);
   }
   for(let i=0;i<2;i++)this.soles[i]=soleHeight(this.boot[i]);
   this.source='V3';
  }
  for(const paw of this.paws)paw.mesh.skeleton.update();
  if(this.flash){
   this.flash.visible=this.gun.visible&&this.age<.05&&this.age>=0&&!melee&&this.lastShot>=this.swapAt;
   if(this.flash.visible){
    this.muzzleWorld(this.flash.position);this.root.worldToLocal(this.flash.position);
    this.gun.getWorldQuaternion(this.flash.quaternion);
    this.flash.quaternion.premultiply(this.root.getWorldQuaternion(inv).invert());
    this.light.intensity=1.05;this.flash.scale.setScalar(1.22-this.age*12);
   }
  }
 }
 chooseClip(){
  const s=this.actor;
  const type=s.slot.def.id==='pistol'?'1H':'2H';
  if(this.bow)return this.age>=0?'Ranged_Bow_Release':this.drawTime>=1.3?'Ranged_Bow_Aiming_Idle':this.drawTime?'Ranged_Bow_Draw':'Running_HoldingBow';
  if(s.reloadT)return 'Ranged_'+type+'_Reload';
  if(this.kick>.04)return 'Ranged_'+type+'_Shooting';
  if(s.crouch)return s.speed>.1?'Sneaking':'Crouching';
  if(this.aim>.4||s.speed<.1)return 'Ranged_'+type+'_Aiming';
  if(Math.abs(this.lean)>.55)return this.lean<0?'Running_Strafe_Left':'Running_Strafe_Right';
  return s.speed>2.35?'Running_HoldingRifle':'Walking_A';
 }
 reference(t){
  const s=this.actor;
  const key=this.melee?'Sword_Regular_Combo':s.reloadT?'Pistol_Reload':s.crouch?s.speed>.1?'Crouch_Fwd_Loop':'Crouch_Idle_Loop':this.kick>.04?'Pistol_Shoot':this.aim>.4?'Pistol_Aim_Neutral':s.speed>.1?'Walk_Loop':'Idle_Loop';
  this.clip=key;this.playMotion(key,t,dt);this.fx.visible=false;
 }
 referenceKay(){
  const frames=tracks[this.clip];if(!frames)return;
  this.gun.visible=this.fx.visible=false;
  const u=this.bow&&this.age>=0?this.age/1.33:this.actor.reloadT||this.clip==='Ranged_Bow_Draw'?this.phase:
   (this.I.t*30/(frames.length-1))%1;
  for(let i=0;i<2;i++){
   for(const [k,bone] of [this.armU[i],this.armL[i],this.legU[i],this.legL[i]].entries()){
    bone.parent.getWorldQuaternion(inv).invert().multiply(this.root.quaternion);
    direction(frames,u,i*12+k*3,sample).applyQuaternion(inv);
    bone.quaternion.setFromUnitVectors(down,sample);
   }
  }
 }
 solveArms(...args){
  this.baseArms(...args);
  if(!this.refined)return;
  if(this.refinement.blade)this.refinement.sword(this);
  else this.refinement.firearm(this);
 }
 baseArms(...args){
  if(!this.o)return super.solveArms(...args);
  const s=this.actor,I=this.I;
  this.fx.visible=true;
  this.original=!this.bow&&(this.source!=='V2'&&this.source!=='V1'||this.melee||s.reloadT>0||I.t-this.swapAt<.65);
  if(this.source==='V2'&&this.bow){
   const tension=smoothstep(.36,1.33,this.drawTime);
   this.spine.rotation.x-=.065*tension+.04*I.move;
   this.spine.rotation.z-=.055*this.lean;
   this.spine.rotation.y+=.06*Math.sin(Math.PI*this.drawTime/1.333);
  }
  if(this.source==='V2'&&s.reloadT){
   // Keep the existing moving magazine socket and its reach clamp.
   this.spine.rotation.y+=.16*this.loadWeight;
   this.spine.rotation.x+=.09*this.loadWeight;
   this.spine.rotation.z-=.08*this.loadWeight;
  }
  if(this.bow||this.original||this.source==='V1'||!this.o.ik){
   if(!this.o.ik&&!this.bow)this.original=true;
   return super.solveArms(...args);
  }
  // Keep the production grip sockets and magazine choreography. Add the
  // reference elbow plane without moving the contact point off the prop.
  const w=(1-this.interaction.layers.reload)*(1-this.interaction.layers.swap)*(1-s.gait.dodge);
  const angle=w*(this.carry+.093*this.aim+.078*this.kick-.115*this.sprintPose+this.breath);
  const twist=w*(-.23*this.alert+.09*this.sprintPose);
  this.spine.rotation.y+=twist;
  const g=this.gun;
  q.setFromAxisAngle(sample.set(1,0,0),angle);
  q.premultiply(inv.setFromAxisAngle(sample.set(0,1,0),-twist));
  // The two grips, stock and muzzle move as a unit. Constrain both
  // wrists before solving elbows so shoulder rotation cannot stretch them.
  sample.set(.027*this.alert,.033*this.aim-.028*this.sprintPose,.047*this.kick).multiplyScalar(w);
  g.position.add(sample);
  for(const hand of this.hand)hand.add(sample);
  for(const hand of this.hand)hand.sub(g.position).applyQuaternion(q).add(g.position);
  for(let pass=0;pass<3;pass++)for(let i=0;i<2;i++){
   const wrist=this.hand[i],root=this.armU[i].position;
   sample.copy(wrist).sub(root).clampLength(0,this.figure.arm+this.figure.fore-.004).add(root).sub(wrist);
   for(const h of this.hand)h.add(sample);
   g.position.add(sample);
  }
  g.quaternion.premultiply(q);g.updateMatrix();
  this.spine.rotation.z-=w*.056*this.lean;
  this.spine.rotation.x+=w*(.085*this.kick-.083*this.alert-.06*this.sprintPose+this.breath);
  const frames=tracks[this.clip],a=this.figure;
  inv.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert();
  for(let i=0;i<2;i++){
   const pole=this.poles[i].set(i?.84:-.84,-1,.24);
   if(frames)pole.lerp(direction(frames,this.phase,i*12,sample).applyQuaternion(inv),.46*w);
   solveLimb(this.armU[i],this.armL[i],this.hand[i],a.arm,a.fore,pole);
  }
 }
}


