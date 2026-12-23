import { Euler, Object3D, Quaternion, Vector3, type BufferGeometry, type Group, type Mesh } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import { isFieldWeapon } from '../sim/FieldCaches';
import { arsenalItem } from '../core/Arsenal';
import type { CharacterId } from './creatures/Fox';
import { presentation, type Socket } from './viewmodel/Poses';
import { carryPose } from './CarriedWeapons';
import { STOW_END, DRAW_START } from './ActionLayers';
import type { InteractionPose } from './InteractionPose';

export interface Mounts { character:CharacterId; depth:number; rifle:BufferGeometry }

// Both endpoints are sampled in the current chest frame. The belt belongs
// to the pelvis, so a crouch or turn changes its location during the draw.
class Contact extends Object3D {
  hand=1;
  belt=false;
  blade=false;
  tool=false;
  readonly grip=new Vector3();
  readonly at=new Vector3();
  socket!:Socket;

  locate(id:string,pose:InteractionPose,mounts:Mounts,spine:Group,woodGrip:Socket){
    const source=pose.carriedModel(id,mounts.rifle);
    const slot=arsenalItem(id)?.slot;
    this.socket=id==='rifle'?woodGrip:presentation(id).right;
    this.tool=!source;
    if(source){
      const index=isFieldWeapon(id)?3:slot==='melee'?2:slot==='secondary'?1:0;
      this.belt=carryPose(index,id,source,mounts.character,mounts.depth,this)==='hips';
    }else{
      // Class tools return to a utility pouch. They have no visible mount.
      this.belt=true;
      this.rotation.set(-.6,.35,.1);
      this.scale.setScalar(1);
      this.position.set(.15,.16,-.15);
    }
    this.hand=this.position.x<0?0:1;
    this.blade=slot==='melee'&&axis.set(0,1,0).applyQuaternion(this.quaternion).y<0;
    if(this.belt){
      inv.copy(spine.quaternion).invert();
      this.position.sub(spine.position).applyQuaternion(inv);
      this.quaternion.premultiply(inv);
    }
    this.grip.set(...this.socket.at);
    if(!this.hand)this.grip.x*=-1;
    this.at.copy(this.grip).multiplyScalar(this.scale.x).applyQuaternion(this.quaternion).add(this.position);
  }
}

const stow=new Contact(),draw=new Contact();
const inv=new Quaternion(),mid=new Quaternion(),angles=new Euler();
const axis=new Vector3(),pivot=new Vector3(),handle=new Vector3(),rest=new Vector3();
const reachDelta=new Vector3(),ready=new Vector3(),via=new Vector3();

/** Solve the outgoing and incoming props against one continuous pair of
 * hands. The ordinary two-handed pose has already been fitted to this rig. */
export function swapPose(pose:InteractionPose,mounts:Mounts,s:Soldier,spine:Group,
                         gear:Mesh,hands:Vector3[],shoulders:Mesh[],reach:number,woodGrip:Socket,prone=0){
  const {fromSlot,swapPhase:t,fromEmpty}=pose.layers;
  if(!fromEmpty)stow.locate(s.slots[fromSlot].def.id,pose,mounts,spine,woodGrip);
  if(!s.holstered)draw.locate(s.slot.def.id,pose,mounts,spine,woodGrip);
  // The ammo pouch is virtual. In prone the usual belt path would
  // take both the reaching wrist and the box underneath the floor.
  const lift=s.cls==='engineer' && mounts.character==='otter' ? prone : 0;
  const stowPack=lift && !fromEmpty && s.slots[fromSlot].def.id==='ammo';
  const drawPack=lift && !s.holstered && s.slot.def.id==='ammo';
  if(stowPack){stow.at.z+=.16*lift;stow.at.x+=.2*lift;}
  if(drawPack){draw.at.z+=.16*lift;draw.at.x+=.2*lift;}
  const outgoing=!fromEmpty&&t<STOW_END;
  const mount=outgoing||s.holstered?stow:draw;
  const packPair=lift && !fromEmpty && !s.holstered &&
    ((stowPack && s.slot.def.id==='smr') || (drawPack && s.slots[fromSlot].def.id==='smr') ||
     (fromSlot===0 && s.cur===0 && s.slot.def.id==='smr' && s.slots[1]?.def.id==='ammo'));
  const proneSmr=lift && (outgoing?s.slots[fromSlot]:s.slot).def.id==='smr';
  const empty=!outgoing&&(s.holstered||t<DRAW_START);
  // Run the same trajectory in reverse when drawing or cancelling mid-stow.
  const u=outgoing?t/STOW_END:empty?1:(1-t)/(1-DRAW_START);
  const k=smoothstep(0,1,u);
  const side=mount.hand?1:-1,shoulder=shoulders[mount.hand].position;
  const arc=4*k*(1-k);
  const belt=mount.belt;
  const handoff=mount.hand?0:smoothstep(0,.21,u);
  const release=mount.hand?smoothstep(0,.3,u):smoothstep(.17,.36,u);
  if(empty)gear.visible=false;
  else{
    // Pivot at the grip, never at the model origin. The lifted waypoint
    // carries the long end outside the arm before it sweeps behind the head.
    handle.set(...mount.socket.at).lerp(mount.grip,handoff);
    ready.copy(handle).applyQuaternion(gear.quaternion).add(gear.position);
    const low=mount.tool;
    via.set(side*(Math.abs(shoulder.x)+(low?.018:belt?.156:.265)),
      shoulder.y+(low?-.17:belt?-.14:mount.blade?.27:.154),low?-.26:-.052);
    pivot.lerpVectors(ready,mount.at,k);
    pivot.addScaledVector(via,arc).addScaledVector(ready,-arc*.5).addScaledVector(mount.at,-arc*.5);
    // Clear the front of the coat before turning towards the strap.
    pivot.z-=arc*(1-k)*(mount.hand?.13:.22);
    if(mount===stow?stowPack:drawPack){
      pivot.z+=.26*arc*lift;
      pivot.x+=.24*arc*lift;
    }
    // Carry the prone SMR magazine around the head, then seat it on
    // its unchanged sling. Lift the low part of the sweep over the ground.
    if(proneSmr){
      pivot.x+=lift*.064*smoothstep(.55,.83,u)*(1-smoothstep(.93,1,u));
      pivot.z+=lift*.052*arc*(1-k);
    }
    if(mount.blade)angles.set(0,-Math.PI/2,Math.PI/2,'ZYX');
    else if(belt)angles.set(-.98,-side*.38,side*.32,'XYZ');
    else angles.set(1.19,-side*.29,-side*.89,'XYZ');
    mid.setFromEuler(angles);
    if(k<.5)gear.quaternion.slerp(mid,k*2);
    else gear.quaternion.slerpQuaternions(mid,mount.quaternion,k*2-1);
    gear.scale.setScalar(1+(mount.scale.x-1)*k);
    gear.position.copy(pivot).sub(axis.copy(handle).multiplyScalar(gear.scale.x).applyQuaternion(gear.quaternion));
    gear.updateMatrix();
    hands[1].set(...mount.socket.at).applyMatrix4(gear.matrix);
    if(!mount.hand){
      const leftGrip=pose.transferGrip;
      leftGrip.at[0]=mount.grip.x;leftGrip.at[1]=mount.grip.y;leftGrip.at[2]=mount.grip.z;
      leftGrip.grip=mount.socket.grip;
      leftGrip.angles=mount.socket.angles;
      hands[0].lerp(pivot,handoff);
      if(handoff>.5)pose.sockets[0]=leftGrip;
    }
  }
  for(let i=0;i<2;i++){
    const sign=i?1:-1;
    // The free hand can reach for the next grip while the other is
    // finishing the stow. A shared hand travels between the two mounts.
    rest.set(sign*(Math.abs(shoulders[i].position.x)+.055),shoulders[i].position.y-.265,-.24);
    const a=stow.hand===i,b=draw.hand===i;
    if(s.holstered||fromEmpty){
      // The reaching hand travels around the shoulder and belt, while
      // the other wrist joins the live walking cycle independently.
      const contact=mount.hand!==i?0:s.holstered?
        1-smoothstep(STOW_END,1,t):smoothstep(0,DRAW_START,t);
      rest.lerpVectors(pose.freeHands[i],mount.at,contact);
      rest.x+=sign*(mount.belt?.075:.19)*4*contact*(1-contact);
      pose.relaxed[i]=(1-contact)*(empty?1:release);
    }else if(a&&b){
      const f=smoothstep(STOW_END,DRAW_START,t);
      rest.lerpVectors(stow.at,draw.at,f);
      rest.x+=sign*.09*4*f*(1-f);
    }else if(a)rest.lerp(stow.at,1-smoothstep(STOW_END,.86,t));
    else if(b)rest.lerp(draw.at,smoothstep(.12,DRAW_START,t));
    const free=empty?1:mount.hand===i?0:release;
    const hand=hands[i];
    hand.lerp(rest,free);
    // Arc the releasing support paw below the cheek. Both the closed
    // grip and the free endpoint stay on the original solver targets.
    if(i===0 && proneSmr && !empty)
      hand.z-=.075*lift*smoothstep(.03,.22,s.pitch)*4*free*(1-free);
    // Keep the released support paw off the ground in prone. Do not
    // move either grip or undo the clearance under the cheek at release.
    if(i===0 && packPair)hand.z+=.078*lift*(proneSmr?smoothstep(.50,.94,free):free);
    pose.release[i]=Math.max(free,i===0&&!mount.hand?4*handoff*(1-handoff):0);
    pose.elbowLift[i]=smoothstep(.18,.46,hand.y)*smoothstep(-.17,.1,hand.z);
    // A full pack or a strongly twisted pelvis can exceed the shortest
    // rig's reach. Keep the weapon docked and let the wrist stop at reach.
    reachDelta.subVectors(hand,shoulders[i].position).clampLength(0,reach);
    hand.addVectors(shoulders[i].position,reachDelta);
  }
}
