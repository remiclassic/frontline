import {solveLimb} from '../render/SoldierRig';
import {FIGURE} from '../render/creatures/Figure';
import {MeleeFootwork} from '../render/MeleeFootwork';
import {Matrix4,Quaternion,Vector3} from 'three/webgpu';
import {smoothstep} from '../core/math';
import {MeleeMotion} from '../render/MeleeMotion';
import {ShieldMotion,ShieldRig} from './IronwildShield';

// The offhand guards the left lane. The sabre point stays forward of the
// shoulder as the elbow folds, leaving room for the raised shield.
class GuardMotion extends ShieldMotion{
 constructor(){super();this.forwardGuard=new MeleeMotion();this.catchPose=new MeleeMotion()}
 // Keep the displayed grip through interruption. The shoulder gives
 // first, the legs catch the weight, then the eyes and hands re-center.
 staggerPose(hit,p){
  const broken=hit.kind==='break',low=hit.strike==='overhead';
  const side=Math.max(-1,Math.min(1,.66*hit.side-.55*hit.right));
  const back=hit.forward,catchPose=this.catchPose;
  const shock=smoothstep(0,broken?.16:.31,p);
  const sink=smoothstep(broken?.1:.2,broken?.46:.56,p);
  const stand=smoothstep(broken?.49:.48,1,p);
  this.collapse=broken?shock*(1-stand):0;
  this.towards(this.from,1);
  catchPose.set(.34+.044*side,broken?-.05:-.062,-.286,
   .34+.28*side,low?.44:.95,-1.28,
   .33*side,(low?-.22:.105)*back,.1*side,broken?.63:.53,.69*back);
  catchPose.cover=broken?.24:.31;
  this.towards(catchPose,shock);
  catchPose.set(.322,broken?-.246:-.147,-.325,
   .32+.23*side,broken?.11:.46,-1.39,
   -.16+.21*side,broken?-.31:-.172,.058*side,broken?1.12:.82,.32*back);
  catchPose.cover=broken?.05:.42;
  this.towards(catchPose,sink);
  const guard=this.guardRequested&&!broken;
  const arm=this.returnAttack?.11:0;
  catchPose.set(.297+arm,guard?-.074:-.106,-.368+arm,
   .085+arm*4,.6,-1.48,-.28-arm*2,-.105,.032,this.returnDodge?.73:.52,-.32+arm*4);
  catchPose.cover=guard?.76:.36;
  this.towards(catchPose,stand);
 }
 sample(fighter,t,preview,reduced,reset,p,move,step,first){
  this.compose(fighter,t,preview,reduced,reset,p,move,step,first);
  if(!reduced&&!this.before)this.exchange?.apply(this,fighter,p);
 }
 compose(fighter,t,preview,reduced,reset,p,move,step,first){
   super.sample(fighter,t,preview,reduced,reset,p,move,step,first);
   // The gait can stall mid-step as the final lunge brakes. Finish the
   // heel descent before the gathering step starts at recovery.
   this.finishHeel=0;
   if(fighter.combo===3&&fighter.strike==='slash'&&this.drive){
    if(fighter.phase==='release')this.finishHeel=smoothstep(.77,1,p);
    if(fighter.phase==='recover')this.finishHeel=1-smoothstep(.29,.46,p);
   }
   const contact=fighter.impact,age=contact?.age??1;
   const parry=contact?.kind==='parry',blockHit=contact?.kind==='block';
   const beat=smoothstep(0,.075,age)*(1-smoothstep(.085,.3,age));
   this.catch=blockHit?beat:0;
   this.sweep=parry?smoothstep(0,.105,age)*(1-smoothstep(.12,.32,age)):0;
   this.lift=fighter.phase==='guard'?Math.max(smoothstep(0,.54,p),this.lift||0):0;
   this.coil=0;
   this.collapse=0;
   if(fighter.phase==='stagger'&&contact){
    this.staggerPose(contact,p);
    return;
   }
   const c=Math.cos(fighter.yaw),s=Math.sin(fighter.yaw);
   const lateral=(fighter.vx*c-fighter.vz*s)/4.8;
   const forward=-(fighter.vx*s+fighter.vz*c)/4.8;
   this.lane=(this.lane||0)*.72+.28*lateral;
   this.run=(this.run||0)*.72+.28*forward;
   this.brake=Math.max(0,(this.speed||0)-move);
   this.speed=move;
   if(fighter.phase==='dodge'){
    // Push from the inside edge, gather both hands and open the guard
    // over the receiving foot before the counter window.
    const side=this.dodgeSide,travel=this.dodgeForward;
    const lift=smoothstep(0,.32,p),land=smoothstep(.42,.82,p);
    const spring=Math.sin(Math.PI*smoothstep(.49,1,p));
    const pose=this.forwardGuard;
    pose.set(.31-.05*side*(1-land),-.12+.093*land,-.27-.09*land,
     .24-.18*side,.79+.18*land,-1.33,
     -.31+.29*side*(1-land),-.155-.08*travel,-.14*side*(1-land),
     .48+.32*spring,side*(land-.34));
    const brace=this.guardRequested?smoothstep(.61,.98,p):0;
    pose.cover=.56+.16*land+.24*brace;
    pose.grip.z+=.052*brace;
    pose.twist-=.16*brace;
    pose.weight+=(-.36-pose.weight)*brace;
    this.lift=.67*brace;
    this.towards(pose,lift*.91);
    this.load+=.16*Math.sin(Math.PI*smoothstep(0,.28,p));
    return;
   }
   if(fighter.bashing){
    // Chamber close to the ribs, lead with the rim, then fold back in.
    const wind=fighter.phase==='windup',release=fighter.phase==='release';
    this.coil=wind?smoothstep(0,.8,p):release?1-smoothstep(0,.46,p):0;
    if(release){
     this.push=smoothstep(0,.42,p)*(1-.53*smoothstep(.56,1,p));
     this.weight=.51-1.36*this.push;
     this.load=.78-.33*this.push+.17*smoothstep(.58,1,p);
    }
    this.lean-=.045*this.push;
    return;
   }
   const ready=this.forwardGuard;
   const phase=fighter.phase;
   const w=phase==='idle'?smoothstep(0,.15,t-this.idleAt):
    phase==='recover'?smoothstep(.34,.98,p):phase==='guard'&&!fighter.bashing?smoothstep(0,.93,p):0;
   // Absorb a block into the rear leg. A parry unwinds the torso into
   // the sword windup instead of returning to the closed guard.
   if(!w){
    this.load+=.12*this.catch;
    this.twist-=.16*this.sweep;
    return;
   }
   const block=phase==='guard',breath=Math.sin(t*2.2)*.009;
   ready.set(block?.32:.295,(block?-.075:-.106)+breath+.025*move,block?-.294:-.385,
    block?.26:.055,block?1.03:.58+.095*move,-1.48,
    block?-.48:-.28,-.098-.04*move,.032,block?.67:.49,-.36);
   // Let the shield lead a lateral step while the sword arm counters
   // the stride. Catch a running stop through the knees, not the wrists.
   const stride=Math.sin(step)*move*(block?.32:1);
   ready.grip.y+=.029*stride;
   ready.grip.z+=.044*this.run-.028*stride;
   ready.lean-=.085*this.run;
   ready.bank-=.085*this.lane;
   ready.twist+=.13*this.lane-.055*stride;
   ready.load+=.09*Math.abs(this.lane)+.43*this.brake;
   ready.weight+=.13*this.lane;
   ready.cover=block?1:.36+.16*Math.abs(this.lane)+.08*this.run;
   this.towards(ready,w);
   this.weight+=.49*this.catch+.23*this.sweep;
   this.load+=.15*this.catch+.075*this.sweep;
   this.twist-=.22*this.sweep;
   this.lean+=.073*this.catch;
   this.cover=Math.max(this.cover,this.lift);
 }
}
// Short, low catch steps on the sand. Keep the stride solver's horizontal
// targets and transfer support before lifting the opposite heel.
class DuelSteps extends MeleeFootwork{
 update(s,input,feet,width,stagger,kneel,sprint,spring,warp,height){
  super.update(s,input,feet,width,stagger,kneel,sprint,spring,warp,height);
  const drive=this.motion?.drive||0;
  if(warp){this.catchFoot=-1;return}
  // The shared gait adds boot clearance on top of the arena hop.
  // Keep the trailing heel higher, and leave every planted anchor alone.
  const dodge=s.gait.mode==='dodge';
  const strafe=smoothstep(.18,.72,Math.abs(s.gait.lateral))*smoothstep(.35,2,s.gait.speed);
  for(let i=0;i<2;i++){
   const foot=this.support[i];
   if(foot.planted)continue;
   const landing=smoothstep(.51,.76,s.gait.dodgePhase);
   const cap=dodge?.119-.098*landing:.19-.068*strafe;
   if(foot.world.y>cap*.65){
    const knee=cap*.65;
    foot.world.y=knee+(cap-knee)*Math.tanh((foot.world.y-knee)/(cap-knee));
    foot.local(s,feet[i],Math.cos(s.yaw),Math.sin(s.yaw));
   }
  }
  if(dodge){this.catchFoot=-1;return}
  if(this.support[this.catchFoot]?.planted)this.catchFoot=-1;
  if(!drive&&!(this.catchFoot>=0))return;
  for(let i=0;i<2;i++){
   const foot=this.support[i];
   if(foot.planted||!this.support[1-i].planted)continue;
   // Finish a committed step even if the attack blend has faded out.
   if(drive>.94)this.catchFoot=i;
   const u=foot.progress;
   const settle=(this.motion.finishHeel||0)*smoothstep(.32,.56,u);
   const lift=.047*4*u*(1-u)*(1-settle);
   const blend=(this.catchFoot===i?1:drive)*(1-smoothstep(1.6,3.8,s.gait.speed));
   foot.world.y+=blend*(Math.min(foot.world.y,lift)-foot.world.y);
   foot.local(s,feet[i],Math.cos(s.yaw),Math.sin(s.yaw));
  }
 }
}
class DuelGuard extends ShieldRig{
 update(s,input,...args){
  if(!this.ground)return super.update(s,input,...args);
  const y=s.pos.y;
  s.pos.y=this.ground(s.pos.x,s.pos.z);
  try{return super.update(s,{...input,ground:this.ground},...args)}
  finally{s.pos.y=y}
 }
 tick(f,dt,...args){
  super.tick(f,dt,...args);
  if(this.root.position.y>0){
   this.root.position.y*=.43;
   this.shadow.position.y=.011-this.root.position.y;
  }
 }
 createFootPlacement(){return new DuelSteps()}
 posePelvis(){
  const p=this.pose,weight=p.weight;
  // Absorb the change of direction through the legs before the chest
  // completes its turn. Keep shoulder and elbow timing independent.
  this.balance+=(weight-this.balance)*.38;
  p.weight+=p.drive*(this.balance-weight);
  super.posePelvis();
  p.weight=weight;
 }
 constructor(f,cls,field){
  super(f,cls,field);
  this.pose=new GuardMotion();
  this.placement.motion=this.pose;
  this.balance=0;
  this.boardTurn=new Quaternion();
  this.boardPole=new Vector3();
  this.boardStep=new Vector3();
  this.boardReady=false;
  this.lastGrip=new Quaternion();this.transport=new Quaternion();
  this.lower=new Quaternion();this.oldAxis=new Vector3();this.hasGrip=false;
  this.gripY=new Vector3();this.gripZ=new Vector3();this.gripX=new Vector3();
  this.palmBasis=new Matrix4();this.palmRotation=new Quaternion();
 }
 braceShield(hand,shoulder,reach,torso,preview,space){
  const p=this.pose,b=this.shield;
  this.boardTurn.copy(b.quaternion);
  super.braceShield(hand,shoulder,reach,torso,preview,space);
  const tuck=p.coil,deflect=p.sweep,impact=p.catch;
  // Keep the top rim below the eyes. Feed the shoulder impulse through
  // the handle, then solve the elbow against the final reachable socket.
  b.position.x-=.164*deflect+.054*tuck;
  b.position.y+=.066*deflect+.035*p.lift-.039*impact;
  b.position.z+=.066*impact+.072*tuck-.034*deflect;
  b.rotateY(.48*deflect+.13*tuck-.11*p.push);
  b.rotateZ(-.24*deflect+.09*impact+.09*p.push);
  b.rotateX(-.12*impact-.08*p.push);
  if(p.collapse){
   b.position.x-=.065*p.collapse;
   b.position.y-=.154*p.collapse;
   b.rotateZ(-.39*p.collapse);
   b.rotateX(.19*p.collapse);
  }
  if(this.boardReady){
   const delta=this.boardStep.copy(b.position).sub(this.previousBoard);
   const rate=4.3+1.1*p.push+1.2*p.drive;
   b.position.copy(this.previousBoard).add(delta.clampLength(0,rate*this.boardDt));
   b.quaternion.copy(this.boardTurn.rotateTowards(b.quaternion,this.boardDt*(8+3*p.drive)));
  }
  this.boardReady=true;
  this.socket.copy(this.spine.position).applyQuaternion(this.hips.quaternion).add(this.hips.position);
  this.basis.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert();
  hand.copy(b.position).sub(this.socket).applyQuaternion(this.basis);
  hand.sub(shoulder).clampLength(0,reach-.022-.012*p.push).add(shoulder);
  b.position.copy(hand).applyQuaternion(this.basis.invert()).add(this.socket);
 }
 hold(f,dt,preview,blend){
  this.boardDt=dt;
  if(!dt||dt>.1)this.boardReady=false;
  // The arena overlay swaps chest clips at attack entry. Keep the authored
  // shield stance dominant across that boundary, including the bash.
  const overlay=this.arenaPerformance.weight;
  this.arenaPerformance.weight*=.16;
  // Ease the first shock into the braced arm. Preserve the spring state
  // for subsequent ticks and the full lower-body impulse.
  const r=this.response,twist=r.twist.value,bend=r.bend.value,bank=r.bank.value;
  if(f.phase==='stagger'&&f.impact?.kind==='break'){
   const scale=.38+.62*smoothstep(0,.074,f.impact.age);
   r.twist.value*=scale;r.bend.value*=scale;r.bank.value*=scale;
  }
  super.hold(f,dt,preview,blend);
  r.twist.value=twist;r.bend.value=bend;r.bank.value=bank;
  this.arenaPerformance.weight=overlay;
  // Tuck the elbow behind the hilt as the chop crosses the chest.
  // A lateral pole here goes parallel to the reach and inverts the arm.
  const p=this.pose;
  const body=FIGURE[this.character];
  this.boardPole.set(-.64-.18*p.sweep,-1,.54+.32*p.push);
  solveLimb(this.armU[0],this.armL[0],this.hand[0],body.arm,body.fore,this.boardPole);
  this.paws[0].solve(this.armU[0],this.armL[0],this.shield,undefined,0,0,true);
  if(p.drive){
   const shape=FIGURE[this.character],k=p.drive;
   if(f.combo===3&&f.phase==='release'){
    // Keep clearance from the chest while the shoulder passes the hilt.
    const u=p.progressValue;
    const reach=smoothstep(.24,.57,u)*(1-smoothstep(.76,1,u));
    const hand=this.hand[1],shoulder=this.armU[1].position;
    hand.z+=reach*Math.min(0,shoulder.z-.245-hand.z);
    hand.sub(shoulder).clampLength(0,shape.arm+shape.fore-.004).add(shoulder);
    this.basis.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
    this.weapon.position.copy(hand).applyQuaternion(this.basis).add(this.socket);
   }
   const pole=this.gripX.set(.81+.33*p.load-.31*p.twist-.67*k,-.89+.22*p.weight,.24+1.1*k);
   solveLimb(this.armU[1],this.armL[1],this.hand[1],shape.arm,shape.fore,pole);
   this.paws[1].solve(this.armU[1],this.armL[1],this.weapon,undefined,0,0,true);
  }
  // Paw local Y runs from little finger to index. Local Z points back
  // towards the cuff. Project the forearm onto the grip's normal plane.
  const y=this.gripY.set(0,1,0).applyQuaternion(this.weapon.quaternion);
  this.basis.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion).invert();
  y.applyQuaternion(this.basis);
  // Transport the previous grip in forearm space. When the hilt lines up
  // with the arm, projection alone has two opposing roll solutions.
  this.lower.multiplyQuaternions(this.armU[1].quaternion,this.armL[1].quaternion);
  y.applyQuaternion(this.lower.invert());
  const z=this.gripZ.set(0,1,0).addScaledVector(y,-y.y);
  if(this.hasGrip&&dt>0){
   this.oldAxis.set(0,1,0).applyQuaternion(this.lastGrip);
   this.transport.setFromUnitVectors(this.oldAxis,y).multiply(this.lastGrip);
   const oldZ=this.oldAxis.set(0,0,1).applyQuaternion(this.transport);
   const angle=Math.atan2(y.dot(this.gripX.crossVectors(oldZ,z)),oldZ.dot(z));
   const limit=dt*9*smoothstep(.04,.45,z.length());
   z.copy(oldZ).applyAxisAngle(y,Math.max(-limit,Math.min(limit,angle)));
  }else if(z.lengthSq()<.0001)z.set(0,0,1).addScaledVector(y,-y.z);
  z.normalize();
  const x=this.gripX.crossVectors(y,z);
  this.lastGrip.setFromRotationMatrix(this.palmBasis.makeBasis(x,y,z));
  this.hasGrip=true;
  this.palmRotation.multiplyQuaternions(this.lower.invert(),this.lastGrip);
  const tension=this.pose.drive*smoothstep(.3,.78,this.pose.load);
  this.paws[1].place(this.palmRotation,1,.69+.065*tension,1.28,1.16,.016);
  this.paws[0].place(this.basis.multiply(this.shield.quaternion),1,.8+.06*tension+.08*(p.catch+p.sweep+p.push),1.24,1.12,.012);
 }
}
export {DuelGuard};
