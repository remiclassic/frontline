import {Euler,Quaternion,Vector3} from 'three/webgpu';
import {ProtectorBody} from '../render/ProtectorBody';
import {smoothstep} from '../core/math';
import {solveLimb} from '../render/SoldierRig';
import {FIGURE} from '../render/creatures/Figure';
import {lowerGrip} from '../render/MeleeArt';

const up=new Vector3(0,1,0);
const windowWeight=(t,a,b,c,d)=>smoothstep(a,b,t)*(1-smoothstep(c,d,t));

// Retain the captured pose at impact. Transfer any delayed rotation to
// both sockets around the shoulder line so neither grip separates.
function carryChest(state,r,delta,until){
 const chest=r.hips.quaternion.clone().multiply(r.spine.quaternion);
 if(!state.entryChest||delta<0||delta>=3){state.entryChest=chest;return}
 const contact=1-smoothstep(1,4,until);
 const limited=state.entryChest.rotateTowards(chest,delta*.39).slerp(chest,contact);
 const correction=limited.clone().multiply(chest.clone().invert());
 const center=r.spine.position.clone().applyQuaternion(r.hips.quaternion).add(r.hips.position);
 for(const item of [r.weapon,r.shield]){
  item.position.sub(center).applyQuaternion(correction).add(center);
  item.quaternion.premultiply(correction);
 }
 r.spine.quaternion.copy(r.hips.quaternion).invert().multiply(limited);
}

// Both actors use the same clock. Fade the victor out of the capture
// before the simulation relinquishes the pair, while the victim stays down.
export class DuelPerformer extends ProtectorBody{
 // A shortest rotation from a fixed down axis has no unique twist
 // when an inverted leg points up. Parallel transport the last frame's
 // basis along the recorded direction, retaining the original endpoints.
 stabilize(r,pair){
  if(this.legacy)return;
  if(this.pair!==pair){
   this.pair=pair;this.entryChest=null;
   this.frames=[[],[]];
   this.direction=new Vector3();this.old=new Vector3();
   this.flat=new Quaternion();this.delta=new Quaternion();this.actor=new Quaternion();
   this.knees=[];this.sampleTime=undefined;this.released=null;this.fallChest=null;this.load=0;
  }
  const backfall=pair.target.weapon==='longsword'&&pair.attack.endsWith('2');
  const delta=Math.max(0,pair.frame-(this.sampleTime??pair.frame));
  this.sampleTime=pair.frame;
  if(pair.target.weapon==='sabre'&&pair.frame<pair.impact){
   carryChest(this,r,delta,pair.impact-pair.frame);
   r.root.updateMatrixWorld(true);
  }
  for(let j=0;j<2;j++){
   const bones=[r.legU[j],r.legL[j],r.boot[j]];
   const raw=this.actor.copy(r.hips.quaternion);
   let parent=r.hips.quaternion;
   for(let i=0;i<3;i++){
    const bone=bones[i];
    raw.multiply(bone.quaternion);
    let basis=this.frames[j][i];
    if(!basis)basis=this.frames[j][i]=raw.clone();
    const axis=this.direction.set(0,-1,0).applyQuaternion(raw);
    const previous=this.old.set(0,-1,0).applyQuaternion(basis);
    this.delta.setFromUnitVectors(previous,axis);
    // Preserve the throw velocity, but let the calf trail an abrupt
    // direction reversal instead of flipping to the new axis in one tick.
    const distance=this.delta.angleTo(this.flat);
    const falling=backfall&&pair.frame>=pair.impact&&pair.frame<pair.impact+14;
    const limit=delta*(falling?(i===0?.31:.36):i===0?.74:i===1?.61:.7);
    if(distance>limit)this.delta.slerp(this.flat,1-limit/distance);
    basis.premultiply(this.delta).normalize();
    // Retain authored sole roll when it is safe to do so.
    if(i===2)basis.rotateTowards(raw,.32*delta);
    bone.quaternion.copy(parent).invert().multiply(basis);
    if(i===1){
     // Let the foot follow a reversal of the thigh over several ticks.
     const knee=this.knees[j]??=bone.quaternion.clone();
     bone.quaternion.copy(knee.rotateTowards(bone.quaternion,.64*delta));
     basis.multiplyQuaternions(parent,bone.quaternion);
    }
    parent=basis;
   }
   r.boot[j].position.set(0,-.072,0).applyQuaternion(r.boot[j].quaternion);
   r.boot[j].position.y-=FIGURE[r.character].shin-.04;
  }
  if(pair.target.weapon==='longsword'){
   // Ground the receiving stance until the throw actually lifts the
   // hips. Use a single translation so the captured knee bend survives.
   const lift=pair.attack.endsWith('3')?pair.impact-6:pair.impact;
   const support=1-smoothstep(lift,lift+4,pair.frame);
   r.root.updateMatrixWorld(true);
   const low=Math.min(...r.boot.map(o=>o.matrixWorld.elements[13]));
   const sink=Math.max(0,Math.min(.14,low));
   this.load=Math.min(sink,this.load+.04*delta);
   const shift=this.load*support;
   r.hips.position.y-=shift;r.weapon.position.y-=shift;
   if(backfall){
    const t=pair.frame-pair.impact;
    const blend=windowWeight(t,0,3,11,17);
    if(blend){
     // Hips rise first. Let the upper back meet the ground a beat
     // later, with a small roll onto the shoulder before settling.
     const pitch=smoothstep(.25,9.2,t),roll=smoothstep(2,10,t);
     const fall=new Quaternion().setFromEuler(new Euler(.24+1.22*pitch,
      -.12+.54*roll,-.14+.33*roll,'XYZ'));
     r.spine.quaternion.slerp(fall,blend);
     const height=.72-.55*smoothstep(2.25,9,t)+.009*smoothstep(9,12,t);
     r.hips.position.y+=(height-r.hips.position.y)*blend;
     r.head.rotateX(-.18*blend*Math.sin(Math.PI*pitch));
     // Absorb the landing through one leg before the trailing heel drops.
     const kick=windowWeight(t,8,9.9,10.4,12.4);
     r.legU[1].rotateX(-.105*kick+.07*windowWeight(t,10,11.6,12.6,14.5));
     r.legU[0].rotateX(-.065*kick);
    }
   }
   r.root.updateMatrixWorld(true);
  }
 }
 settleArms(r,pair,dt){
  // The down state replaces the captured arms on the KO tick. Keep
  // the settled pose, and ease out of the last two-handed constraint.

  const arms=[...r.armU,...r.armL,...r.paws.map(p=>p.mesh)];
  if(!this.released)this.released=arms.map(o=>o.quaternion.clone());
  if(pair.frame<pair.impact+3.15){
   arms.forEach((o,i)=>this.released[i].copy(o.quaternion));
   return;
  }
  // Let the elbows trail the fast backward pitch of the second fall.
  // Carry the previous upper arms into the incoming chest frame first.
  const chest=r.hips.quaternion.clone().multiply(r.spine.quaternion);
  if(this.fallChest&&pair.attack.endsWith('2')&&pair.target.hp){
   const lag=1-smoothstep(pair.impact+7,pair.impact+12,pair.frame);
   const drift=chest.clone().invert().multiply(this.fallChest);
   for(let i=0;i<2;i++)this.released[i].premultiply(new Quaternion().slerp(drift,lag));
  }
  this.fallChest=chest;
  const uncoil=pair.attack.endsWith('2')?smoothstep(4,10,pair.frame-pair.impact):1;
  const limit=pair.target.hp?dt*(8+4*uncoil):0;
  for(const elbow of r.armL){
   const angle=elbow.quaternion.angleTo(this.flat);
   if(angle>2.55)elbow.quaternion.slerp(this.flat,1-2.55/angle);
  }
  arms.forEach((o,i)=>o.quaternion.copy(this.released[i].rotateTowards(o.quaternion,limit)));
 }
 sample(f,p,t,disabled){
  super.sample(f,p,t,disabled);
  const e=f.execution;
  if(!e||disabled||this.legacy)return;
  this.weight*=smoothstep(0,6,e.frame);
  if(e.source===f)this.weight*=1-smoothstep(e.end-11,e.end,e.frame);
 }
}

// The last few frames of the paired clip can have zero animation weight
// while the exit blend still places a sole below the sand.
export function clearFloor(r){
 r.root.updateMatrixWorld(true);
 const below=Math.min(0,r.boot[0].matrixWorld.elements[13],r.boot[1].matrixWorld.elements[13]);
 if(below<0){
  r.hips.position.y-=below;r.shield.position.y-=below;r.weapon.position.y-=below;
  r.root.updateMatrixWorld(true);
 }
}

export class FinishFit{
 constructor(pair){
  this.pair=pair;
  this.anchors=[null,null];
  this.stride=[new Vector3(),new Vector3()];
  this.previous=-1;
  this.take=Number(pair.attack.slice(-1));
 }
 holdStance(r,weight){
  r.root.updateMatrixWorld(true);
  const inv=r.hips.quaternion.clone().invert();
  for(let i=0;i<2;i++)this.place(r,i,this.stride[i].clone(),inv,weight);
  clearFloor(r);
 }
 place(r,i,foot,inv,blend){
   const shape=FIGURE[r.character];
   const boot=r.boot[i],upper=r.legU[i],lower=r.legL[i];
   foot.y+=.072;
   const ankle=r.root.worldToLocal(foot).sub(r.hips.position).applyQuaternion(inv);
   const pole=new Vector3(i?.48:-.48,.44,-1).applyQuaternion(inv);
   const a=upper.quaternion.clone(),b=lower.quaternion.clone();
   solveLimb(upper,lower,ankle,shape.thigh,shape.shin,pole);
   upper.quaternion.slerp(a,1-blend);lower.quaternion.slerp(b,1-blend);
   const flat=r.hips.quaternion.clone().multiply(upper.quaternion).multiply(lower.quaternion).invert();
   boot.quaternion.slerp(flat,blend);
   boot.position.set(0,-.072,0).applyQuaternion(boot.quaternion);
   boot.position.y-=shape.shin;
 }
 apply(r,v){
  const e=this.pair,t=e.frame,w=r.protector.weight;
  const great=e.source.weapon==='longsword';
  const returning=great&&t>=e.end-21;
  if(!w&&!returning){
   clearFloor(r);
   if(great&&t===0){
    r.boot.forEach((o,i)=>o.getWorldPosition(this.stride[i]));
    this.previous=t;
   }
   return;
  }
  // Spread the snap in the first two entries over the shoulder turn. Carry
  // the sockets with the rib cage so the elbow solver retains its reach.
  if(!great&&this.take!==3){
   carryChest(this,r,t-this.previous,Math.abs(t-e.impact));
  }
  // Take three carries a half-turn beyond the throw. The duel retains
  // the victim in front, so unwind the root while the feet are stepping.
  const turn=this.take===3?windowWeight(t,35,58,97,117):0;
  if(turn){
   const pivot=r.spine.position.clone().applyQuaternion(r.hips.quaternion).add(r.hips.position);
   const before=r.hips.quaternion.clone().multiply(r.spine.quaternion);
   const after=before.clone().premultiply(new Quaternion().setFromAxisAngle(up,-Math.PI*turn));
   const follow=windowWeight(t,39,56,99,115);
   // Keep the shoulder line over the opponent through the low hold.
   after.slerp(new Quaternion().setFromEuler(new Euler(-.96,-.12,.09,'YXZ')),follow*.74);
   const yaw=after.multiply(before.invert());
   for(const o of [r.weapon,r.shield]){
    o.position.sub(pivot).applyQuaternion(yaw).add(pivot);
    o.quaternion.premultiply(yaw);
   }
   r.spine.quaternion.premultiply(r.hips.quaternion).premultiply(yaw).premultiply(r.hips.quaternion.clone().invert());
   const head=r.hips.quaternion.clone().multiply(r.spine.quaternion).invert()
    .multiply(new Quaternion().setFromEuler(new Euler(-.55,0,0)));
   r.head.quaternion.slerp(head,follow*.83);
  }
  r.root.updateMatrixWorld(true);
  const shape=FIGURE[r.character];
  const soles=r.boot.map(o=>o.getWorldPosition(new Vector3()));
  const brace=this.take===3?windowWeight(t,34,54,101,116):0;
  const free=Math.min(.17,Math.min(...soles.map(v=>v.y)))*w;
  const sink=free*(1-brace)+brace*(r.hips.position.y-Math.max(.395,Math.min(.6,r.hips.position.y)));
  r.hips.position.y-=sink;r.weapon.position.y-=sink;r.shield.position.y-=sink;
  const delta=t-this.previous;
  const tracking=this.previous>=0&&delta>=0&&delta<=3;
  this.previous=t;
  const inv=r.hips.quaternion.clone().invert();
  for(let i=0;i<2;i++){
   const foot=soles[i];foot.y-=sink;
   const contact=Math.max(brace,(1-smoothstep(.015,.106,foot.y))*w);
   if(brace)foot.lerp(r.root.localToWorld(new Vector3(i?.19:-.19,0,i?.14:-.17)),brace);
   // A captured step can switch supports during a planted half-turn.
   // Transport the sole through that change before solving the knee.
   if(contact<.12)this.anchors[i]=null;
   else{
    if(!this.anchors[i])this.anchors[i]=foot.clone();
    const gap=foot.distanceTo(this.anchors[i]);
    if(gap>.13)this.anchors[i].lerp(foot,(gap-.13)/gap);
    foot.lerp(this.anchors[i],contact*(1-brace));
   }
   foot.y=Math.max(0,foot.y)*(1-contact);
   const last=this.stride[i];
   let blend=Math.max(contact,w);
   if(returning){
    // Return in two beats. The cross-cut finishes on the opposite leg,
    // whereas the low drive already has both feet under the shoulders.
    this.recovery??=[];
    const start=this.recovery[i]??=last.clone();
    const early=this.take===2?i===1:i===0;
    const step=smoothstep(e.end-(early?21:11),e.end-(early?11:1),t);
    const rest=r.root.localToWorld(new Vector3(i?.23:-.23,0,i?.19:-.15));
    const lift=Math.min(.084,.2*Math.hypot(rest.x-start.x,rest.z-start.z));
    foot.copy(start).lerp(rest,step);
    foot.y+=lift*Math.sin(Math.PI*step);
    blend=1;
   }
   if(tracking){
    const gap=foot.distanceTo(last);
    const limit=(great&&t<10?(i?.086:.058):.136)*delta;
    if(gap>limit){
     const filter=(1-limit/gap)*(great?1:w);
     foot.lerp(last,filter);

    }
   }
   last.copy(foot);
   if(blend<.001)continue;
   this.place(r,i,foot,inv,blend);
  }
  clearFloor(r);
  const thrust=this.take===3?windowWeight(t,46,58,95,108):0;
  const strike=this.take===3?thrust:windowWeight(t,e.impact-6,e.impact-1,e.impact+1,e.impact+7);
  // The otter's dedicated solver owns both contacts and the blade.
  const cut=windowWeight(t,e.impact-10,e.impact-2,e.impact+1,e.impact+9);
  const drive=this.take===3?windowWeight(t,39,51,95,110):0;
  if(!(strike||cut||drive)||e.source.weapon==='longsword')return;
  const item=r.weapon,frame=r.hips.quaternion.clone().multiply(r.spine.quaternion);
  const socket=r.spine.position.clone().applyQuaternion(r.hips.quaternion).add(r.hips.position);
  const target=v.spine.getWorldPosition(new Vector3()).lerp(v.head.getWorldPosition(new Vector3()),thrust?.32:.62);
  r.root.worldToLocal(target);
  const original=item.quaternion.clone();
  const grip=item.position.clone();
  if(thrust){
   grip.y+=(.46-grip.y)*thrust;
   grip.z+=(-.55-grip.z)*thrust;
  }
  if(drive){
   const withdraw=windowWeight(t,94,103,107,110);
   grip.y+=.31*withdraw;
   grip.z+=.09*withdraw;
  }
  const localAxis=new Vector3(r.shield.visible?.13:0,1,0).normalize();
  const axis=localAxis.applyQuaternion(original);
  const direction=target.clone().sub(grip).normalize();
  if(thrust){
   const floor=(.035-grip.y)/(r.shield.visible?.976:1.27);
   if(direction.y<floor){
    direction.setY(0).setLength(Math.sqrt(1-floor*floor));direction.y=floor;
   }
  }
  const correction=new Quaternion().setFromUnitVectors(axis,direction);
  item.quaternion.slerp(correction.multiply(original),strike);
  // Roll about the sabre chord rather than the straight handle so
  // the curved point stays on its authored line through contact.
  const chord=new Vector3(r.shield.visible?.13:0,1,0).normalize();
  const roll=[0,-.58,-.96,-.07][this.take]*cut;
  const down=new Vector3(0,-1,0).applyQuaternion(item.quaternion.clone().invert());
  const angle=Math.atan2(-down.z,down.x*chord.y-down.y*chord.x);
  item.quaternion.multiply(new Quaternion().setFromAxisAngle(chord,roll+drive*angle));
  if(drive){
   // Guide the descending point past the shoulder without spinning
   // around the near-vertical blade as the source clip reverses.
   const lift=.84*(1-smoothstep(49,60,t));
   const bearing=Math.atan2(-direction.x,-direction.z);
   const pitch=Math.asin(direction.y)+lift;
   const guide=new Quaternion().setFromEuler(new Euler(pitch-Math.PI/2,bearing,0,'YXZ'))
    .multiply(new Quaternion().setFromAxisAngle(up,Math.PI/2))
    .multiply(new Quaternion().setFromUnitVectors(chord,up));
   item.quaternion.slerp(guide,windowWeight(t,43,51,94,106));
  }
  // Pass through the target instead of parking the edge on the aim
  // point. The second cut travels in the opposite direction.
  if(this.take!==3){
   const arc=(this.take===1?.31:-.26)*(2*smoothstep(e.impact-3,e.impact+3,t)-1);
   item.rotateZ(arc*windowWeight(t,e.impact-7,e.impact-3,e.impact+3,e.impact+7));
  }
  const handle=up.clone().applyQuaternion(item.quaternion);
  const gap=lowerGrip(e.source.weapon);
  const inverse=frame.clone().invert();
  grip.sub(socket).applyQuaternion(inverse);
  handle.applyQuaternion(inverse);
  const reach=shape.arm+shape.fore-.004;
  for(let k=0;k<5;k++)for(let i=gap?0:1;i<2;i++){
   const shoulder=r.armU[i].position;
   grip.addScaledVector(handle,i?0:-gap).sub(shoulder).clampLength(0,reach).add(shoulder).addScaledVector(handle,i?0:gap);
  }
  item.position.copy(grip).applyQuaternion(frame).add(socket);
  for(let i=gap?0:1;i<2;i++){
   const arm=r.armU[i],lower=r.armL[i],paw=r.paws[i];
   const hand=grip.clone().addScaledVector(handle,i?0:-gap);
   const pole=lower.position.clone().applyQuaternion(arm.quaternion).normalize();
   const palm=arm.quaternion.clone().multiply(lower.quaternion).multiply(paw.mesh.quaternion);
   const align=new Quaternion().setFromUnitVectors(up.clone().applyQuaternion(palm),handle);
   solveLimb(arm,lower,hand,shape.arm,shape.fore,pole);
   paw.mesh.quaternion.multiplyQuaternions(arm.quaternion,lower.quaternion).invert().multiply(align).multiply(palm);
  }
  r.root.updateMatrixWorld(true);
 }
}


