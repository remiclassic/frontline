import {Vector3,Quaternion,Euler} from 'three/webgpu';
import {damp,smoothstep} from '../core/math';
const shift=new Vector3(),carry=new Quaternion(),angles=new Euler();
import {Refinement} from '../dev/IronwildRefinement';

const enabled=typeof location==='undefined'||new URLSearchParams(location.search).get('ironwild')!=='0';
const guns=new Set(['rifle','pistol','smr','carbine','dmr','lmg','pdw']);
const states=new WeakMap();
// Apply the same post-IK receiver and elbow adjustments as the range,
// before the finger sockets consume the final weapon transform.
export function combatArms(r,s,I){
 if(!enabled||!r.figure||r.actor||r.offDuty||I.lie>=.12||I.medium||I.reducedMotion||s.state!=='alive'||s.holstered||
    s.gait.scramble||s.gait.wallRun||s.gait.wallKick||s.vaulting||s.climbing||s.swimming||
    r.strokeArms?.weight||r.liftK>.01||r.reviveK>.01||s.dragging||I.seated||s.vehicle||s.knockdownT||s.treatT||I.using||I.reviving||I.prone>.1||r.swimK>.01||
    r.climbK>.01||r.greeting||!guns.has(s.slot?.def.id))return;
 let state=states.get(r);
 const swap=r.interaction.layers;
 const engineer=s.cls==='engineer' && r.interaction.mounts?.character==='otter';
 const sameLife=engineer && state?.actor===s && state.spawn===s.spawnCount && I.t>=state.time;
 if(swap.fromSlot>=0){
  // Fade the outgoing pistol's chest correction before belt contact.
  // swapPose still owns the hands and weapon throughout the transfer.
  if(sameLife && state.id==='pistol' && s.slots[swap.fromSlot]?.def.id==='pistol'){
   if(I.t-state.time<.2){
    const k=1-smoothstep(0,.35,swap.swapPhase);
    r.spine.quaternion.multiply(carry.identity().slerp(state.chestDelta,k));
   }
   state.alert=state.run=0;
   state.stowTime=I.t;
  }
  return;
 }
 if(!state){
  state={aimLine:new Vector3(),refine:new Refinement(),actor:s,o:{ik:true},swapAt:-10,figure:r.figure,
   gun:r.gun,spine:r.spine,hips:r.hips,armU:r.armU,armL:r.armL,hand:r.hand,interaction:r.interaction};
  states.set(r,state);
 }
 if(state.actor!==s||state.id!==s.slot.def.id||I.t<state.time||I.t-state.time>.12){
  state.refine.stockTime=-1;
  state.refine.shoulder=0;
  state.actor=s;state.id=s.slot.def.id;
 }
 state.I=I;state.time=I.t;state.aim=I.aim??s.aimWeight??0;state.kick=I.kick??0;
 // Preserve the game's resolved sight line, including the weapon-specific
 // kick and wall brace. Reorient the stock around the trigger hand.
 state.aimLine.set(0,0,-1).applyQuaternion(r.gun.quaternion)
  .applyQuaternion(r.spine.quaternion).applyQuaternion(r.hips.quaternion);
 // Let the recovery clip carry the elbows until the character has
 // regained balance. Fade the firearm adjustment back in with the stock.
 if(engineer){
  state.chestDelta??=new Quaternion();
  state.chestDelta.copy(r.spine.quaternion).invert();
  if(!sameLife)state.drawAt=undefined;
  if(sameLife && I.t>=state.stowTime && I.t-state.stowTime<.1)state.drawAt=I.t;
  state.stowTime=undefined;
 }
 const returning=sameLife && I.t>=state.drawAt ?
   1-smoothstep(0,.1,I.t-state.drawAt) : 0;
 const recovery=Math.max(smoothstep(.012,.12,I.lie||0),returning);
 if(recovery){
  state.recovery??=[r.spine,r.gun,...r.armU,...r.armL].map(o=>[o,o.quaternion.clone()]);
  for(const [o,q] of state.recovery)q.copy(o.quaternion);
  state.stock??=new Vector3();state.stock.copy(r.gun.position);
  state.hands??=r.hand.map(h=>h.clone());
  state.hands.forEach((h,i)=>h.copy(r.hand[i]));
 }
 state.refine.begin(state);
 // Transport both grip targets with the receiver during a sprint or
 // shoulder transition. The reload already owns the magazine hand.
 const layers=r.interaction.layers;
 state.alert=damp(state.alert??0,Number(state.aim>.1||I.t-s.lastShotT<.3),state.aim>.1?14:6,I.dt);
 state.run=damp(state.run??0,Number(s.sprinting),s.sprinting?10:15,I.dt);
 const w=(1-layers.reload)*(1-layers.swap)*(1-s.gait.dodge);
 if(!s.reloadT&&w>0){
  const twist=w*(-.23*state.alert+.09*state.run);
  r.spine.rotation.y+=twist;
  carry.setFromEuler(angles.set(w*(.093*state.aim+.078*state.kick-.115*state.run),-twist,0,'YXZ'));
  shift.set(.027*state.alert,.033*state.aim-.028*state.run,.047*state.kick).multiplyScalar(w);
  for(const h of r.hand)h.sub(r.gun.position).applyQuaternion(carry).add(r.gun.position).add(shift);
  r.gun.position.add(shift);r.gun.quaternion.premultiply(carry);
 }
 state.refine.firearm(state);
 if(recovery){
  for(const [o,q] of state.recovery)o.quaternion.slerp(q,recovery);
  r.gun.position.lerp(state.stock,recovery);
  state.hands.forEach((h,i)=>r.hand[i].lerp(h,recovery));
  r.gun.updateMatrix();
 }
 if(engineer){
  state.spawn=s.spawnCount;
  state.chestDelta.multiply(r.spine.quaternion);
 }
}
