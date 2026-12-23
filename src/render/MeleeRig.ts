import * as THREE from 'three/webgpu';
import type { ClassId } from '../config';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import type { Fighter, MeleeWeapon } from '../sim/Melee';
import { Soldier } from '../sim/Soldier';
import { sharedMat, release } from '../world/Geo';
import { CharacterRig } from './creatures/CharacterRig';
import { FIGURE } from './creatures/Figure';
import { FootPlacement } from './FootPlacement';
import { MeleeFootwork } from './MeleeFootwork';
import { drillRifle, elbowCuff, lowerGrip, meleeArt, shieldArt, tournamentKit } from './MeleeArt';
import { dodgeArc, MeleeMotion } from './MeleeMotion';
import { MeleeResponse } from './MeleeResponse';
import { MeleePerformance } from './MeleePerformance';
import { ProtectorBody } from './ProtectorBody';
import { MeleeTrail } from './MeleeTrail';
import { solveLimb } from './SoldierRig';

const cast:ClassId[]=['leader','rifleman','medic','engineer','crewman',
  'support','engineer','scout','leader','rifleman'];
const floor=()=>0;
const frame=new THREE.Quaternion(),inverse=new THREE.Quaternion(),palm=new THREE.Quaternion();
const axis=new THREE.Vector3(),pole=new THREE.Vector3(),delta=new THREE.Vector3(),socket=new THREE.Vector3();
const deltaEuler=new THREE.Euler();
const up=new THREE.Vector3(0,1,0),groundTurn=new THREE.Euler(-Math.PI/2,0,0,'YXZ');
const disc=new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2);
const shade=new THREE.MeshBasicMaterial({color:0x211626,transparent:true,opacity:.58,vertexColors:true,depthWrite:false});
type Sample=Pick<Fighter,'x'|'z'|'yaw'|'progress'>;
const falloff=new Float32Array(disc.attributes.position.count*4).fill(1);
for(let i=7;i<falloff.length;i+=4)falloff[i]=0;
disc.setAttribute('color',new THREE.BufferAttribute(falloff,4));

/** For a rigid grip, project the handle into reach of *both* shoulders
 * before solving either elbow. Never lengthen an arm or slide a palm
 * along the moving handle, including on the smallest scouts. */
function within(shoulder:THREE.Vector3,hand:THREE.Vector3,reach:number){
  delta.subVectors(hand,shoulder);
  if(delta.lengthSq()>reach*reach)hand.copy(shoulder).add(delta.setLength(reach));
}

/** Borrow the woodland gait, faces, responsive cloth and collapse. The
 * Soldier is a render proxy only, never registered in the match. */
export class MeleeRig extends CharacterRig {
  private readonly body:Soldier;
  private readonly pose=new MeleeMotion();
  readonly protector=new ProtectorBody();
  private readonly arenaPerformance=new MeleePerformance();
  private readonly response=new MeleeResponse();
  private readonly ribbon=new MeleeTrail();
  /** Paired rigs can finish IK and blade contact before sampling the trail. */
  deferTrail=false;
  private clearTrail=false;
  sampleTrail(f:Fighter,t:number){
    this.ribbon.step(f,this.root,this.weapon,t,this.clearTrail,this.first);
  }
  private readonly shadow=new THREE.Mesh(disc,shade);
  private readonly dropPosition=new THREE.Vector3();
  private readonly dropTurn=new THREE.Quaternion();
  private readonly shieldDrop=new THREE.Vector3();
  private readonly shieldTurn=new THREE.Quaternion();
  private readonly hiddenInFirst:THREE.Object3D[];
  readonly weapon:THREE.Mesh;
  readonly shield:THREE.Mesh;
  private equipped:MeleeWeapon;
  private offhand:Fighter['shield'];
  private lastTime=-Infinity;
  private moving=0;
  private lastHp=100;
  private first=false;
  private readonly fieldSoldier?:Soldier;
  private fieldCrouch=0;
  private fieldProne=0;
  eyeHeight:number;
  get footfall(){return this.body.gait.contact!==-1;}

  protected override createFootPlacement():FootPlacement{return new MeleeFootwork();}

  constructor(f:Fighter,cls:ClassId=cast[f.id%cast.length],field?:{soldier:Soldier;look:import('../core/Career').Look|null}){
    const s=new Soldier(f.id,'',f.team,cls),id=field?.soldier.captain?.species??CLASS_CHARACTER[cls];
    s.state='alive';
    s.yaw=f.yaw;
    s.pos.set(f.x,0,f.z);
    s.captain=field?.soldier.captain;
    super(s,field?.look??null,field?undefined:'nwc',false,id,field?undefined:tournamentKit(id,f.team),false);
    this.body=s;
    this.fieldSoldier=field?.soldier;
    this.offDuty=true;
    this.quiet=true;
    const shape=FIGURE[id];
    this.eyeHeight=shape.thigh+shape.shin+shape.torso*.55;
    this.root.name='Lists · '+id;
    this.gun.removeFromParent();
    this.gun.visible=false;
    this.equipped=f.weapon;
    this.weapon=new THREE.Mesh(meleeArt(f.weapon,f.team),sharedMat);
    this.weapon.name=f.stats.name;
    this.weapon.castShadow=true;
    this.offhand=f.shield;
    this.shield=new THREE.Mesh(shieldArt(f.shield==='kite'?'kite':'buckler',f.team),sharedMat);
    this.shield.name='Offhand shield';
    this.shield.visible=f.shield!=='none';
    this.shield.castShadow=true;
    this.shadow.name='Ground contact';
    this.shadow.position.y=.011;
    this.root.add(this.shadow,this.weapon,this.shield,this.ribbon.mesh);
    this.hiddenInFirst=[...this.hips.children.filter(m=>m!==this.spine),
      ...this.spine.children.filter(m=>!this.armU.includes(m as THREE.Mesh))];
  }

  firstPerson(on:boolean){
    if(this.first===on)return;
    this.first=on;
    this.shadow.visible=!on;
    for(const m of this.hiddenInFirst)m.visible=!on;
    if(!on)for(const arm of this.armU)arm.geometry=this.kit.upperArm;
  }
  preview(f:Fighter,dt:number,t:number,reducedMotion=false){
    this.firstPerson(false);
    this.animate(f,dt,t,false,reducedMotion,true);
  }
  tick(f:Fighter,dt:number,t:number,medium=false,reducedMotion=false,at:Sample=f){
    if(!dt&&t===this.lastTime)return;
    this.animate(f,dt,t,medium,reducedMotion,false,at);
  }

  private animate(f:Fighter,dt:number,t:number,medium:boolean,reduced:boolean,preview:boolean,at:Sample=f){
    const s=this.body,down=f.phase==='down',g=s.gait,pose=this.pose;
    const reset=t<this.lastTime||t-this.lastTime>.35||f.weapon!==this.equipped||this.offhand!==f.shield||
      (!down&&s.state==='dead')||Math.hypot(at.x-s.pos.x,at.z-s.pos.z)>1.75;
    if(this.offhand!==f.shield){
      this.offhand=f.shield;
      this.shield.visible=f.shield!=='none';
      if(f.shield!=='none')this.shield.geometry=shieldArt(f.shield,f.team);
    }
    if(f.rifle){
      this.weapon.geometry=drillRifle(f.rifle.flash>0&&!reduced);
      this.weapon.name='Practice rifle';
    }else if(f.weapon!==this.equipped||this.weapon.name==='Practice rifle'){
      this.equipped=f.weapon;
      this.weapon.geometry=meleeArt(f.weapon,f.team);
      this.weapon.name=f.stats.name;
    }
    if(reset){
      s.spawnCount++;
      s.pos.set(at.x,0,at.z);
      this.moving=0;
      s.lastHurtT=s.impactAt=-99;
    }
    if(down&&s.state!=='dead'){
      this.dropPosition.copy(this.weapon.position);
      this.dropTurn.copy(this.weapon.quaternion);
      this.shieldDrop.copy(this.shield.position);
      this.shieldTurn.copy(this.shield.quaternion);
    }
    if(f.hp<this.lastHp&&!reset){
      s.lastHurtT=t;
      // The arena owns standing recoil. Feed the shared fall solver
      // the actual direction on knockout, without doubling a live hit.
      if(down){
        const back=f.impact?.forward??1, side=-(f.impact?.right??0);
        s.impactAt=t;
        s.impactX=side*Math.cos(f.yaw)+back*Math.sin(f.yaw);
        s.impactZ=back*Math.cos(f.yaw)-side*Math.sin(f.yaw);
      }
    }
    this.response.step(f,dt,reset||down,reduced);
    this.lastTime=t;
    this.lastHp=f.hp;
    this.setLod(medium&&!this.first?1:0);
    if(this.first)for(const arm of this.armU)arm.geometry=elbowCuff(this.character,f.team);
    s.state=down?'dead':'alive';
    const field=!f.execution&&!down?this.fieldSoldier:undefined;
    if(!field)g.begin(s);
    s.yaw=at.yaw;
    s.pos.set(at.x,0,at.z);
    if(field){
      // Copy resolved movement, including jumps, braking and directional evades.
      // The proxy must never advance or modify the soldier's simulation clock.
      Object.assign(g,field.gait);
      s.walkPhase=field.walkPhase;
      s.airborne=field.airborne;
      s.sprinting=field.sprinting;
      s.crouch=field.crouch;
      s.prone=field.prone;
    }else{
      s.airborne=s.sprinting=s.crouch=s.prone=false;
      // A midair interruption takes the upper body immediately. Let the
      // feet finish their existing arc before planting under the recoil.
      const interrupted=!reset&&g.mode==='dodge'&&f.phase==='stagger';
      g.dodgePhase=f.phase==='dodge'?at.progress:interrupted?Math.min(1,g.dodgePhase+dt*3.33):1;
      // The arena uses a springing step with a shorter compression than
      // the shared low dodge. Keep its toe-off and heel-catch timing.
      g.dodge=Math.sin(g.dodgePhase*Math.PI)*(reduced?.28:.46);
      g.finish(s,dt);
    }
    s.speed=g.speed;
    this.moving=field?damp(this.moving,Math.min(1,g.speed/(s.prone?1.2:3.4)),13,dt):
      damp(this.moving,g.mode==='dodge'?0:Math.min(1,g.speed/3.15),17,dt);
    pose.sample(f,t,preview,reduced,reset,at.progress,this.moving,s.walkPhase,this.first);
    this.arenaPerformance.arena(f,t,at.progress,this.moving,this.first,reduced,preview);
    // Pull the airborne heels under the lighter tournament stance.
    if(!field)g.dodgeSide=g.mode==='dodge'?.78*pose.dodgeSide:g.lateral;
    if(!field)g.dodgeForward=g.mode==='dodge'?pose.dodgeForward:g.forward;
    const shape=FIGURE[this.character];
    this.stance=pose.width*(shape.thigh+shape.shin);
    this.root.position.copy(s.pos);
    this.root.rotation.y=s.yaw;
    const lie=down?smoothstep(0,.63,at.progress):0;
    this.fieldCrouch=damp(this.fieldCrouch,s.crouch?1:0,10,dt);
    this.fieldProne=damp(this.fieldProne,s.prone?1:0,12,dt);
    const crouch=field?this.fieldCrouch:clamp(lerp(pose.load,this.arenaPerformance.sink,.4*this.arenaPerformance.weight)*.56+this.response.knees.value,0,.91);
    this.update(s,{dt,t,medium,ground:floor,move:this.moving,crouch,prone:field?this.fieldProne:0,lie,poise:reduced?0:undefined,
      reviving:false,kick:0},true);
    // Move the whole solved figure only while both soles are free. The
    // shadow stays on the sand and the eye follows just part of the hop.
    const height=(.153+.079*Math.max(0,-g.dodgeForward))*(reduced?.28:1);
    const hop=field||this.support[0].planted||this.support[1].planted?0:height*dodgeArc(g.dodgePhase);
    this.root.position.y=hop;
    this.shadow.position.y=.011-hop;
    this.gun.visible=false;
    this.eyeHeight=lerp(shape.thigh+shape.shin-.042,this.hips.position.y+hop,reduced?0:.35)+shape.torso*.566;
    this.shadow.scale.set(.646+.115*lie-.32*hop,1,.512+.725*lie-.25*hop);
    const body=this.protector;
    body.sample(f,at.progress,t,reduced||preview);
    const planted=field?(s.airborne||g.mode==='dodge'?0:
      (1-this.fieldCrouch)*(1-this.fieldProne)*(1-smoothstep(.02,.48,this.moving))):1;
    if(body.weight&&planted){
      const w=body.weight*planted, motion=body.pose;
      this.hips.quaternion.slerp(palm.identity(),w);
      this.hips.position.lerp(delta.set(0,Math.max(.17,motion.pelvis.y*(shape.thigh+shape.shin)/.86),0),w);
      for(let i=0;i<2;i++){
        const boot=this.boot[i];
        motion.sides[i].leg(this.hips.quaternion,this.legU[i].quaternion,this.legL[i].quaternion,boot.quaternion,w);
        boot.position.set(0,-.072,0).applyQuaternion(boot.quaternion);
        boot.position.y-=shape.shin+.032-.072;
      }
    }
    if(down)this.fall(f,dt);
    else this.hold(f,dt,preview,pose.ironwild&&!reset&&!reduced&&!this.first&&!f.rifle&&!f.execution&&f.shield!=='none'&&f.weapon==='sabre');
    this.bendCape();
    this.clearTrail=reduced||down||reset||f.bashing;
    if(!this.deferTrail)this.sampleTrail(f,t);
  }

  /** The right heel is set back at rest. Move over that diagonal while
   * both boots are locked, then cede the hips to the stride at speed.
   * This runs before the leg solver computes the reachable hip height. */
  protected override posePelvis(){
    if(this.fieldSoldier)return;
    const weight=this.pose.weight*(1-.82*this.moving)*(this.first?.24:1);
    const turn=-.23*weight;
    this.hips.position.x+=this.stance*.85*weight-this.response.hips.value;
    this.hips.position.z+=this.stance*.61*weight;
    this.hips.rotation.y+=turn;
    this.hips.rotation.z+=.067*weight;
    this.spine.rotation.y-=turn*.78;
  }

  private hold(f:Fighter,dt:number,preview:boolean,blendWrist:boolean){
    const p=this.pose, item=this.weapon,shape=FIGURE[this.character], gap=lowerGrip(f.weapon);
    const release=f.phase==='release', effort=f.phase==='windup'||release;
    // The underlying stride already pitches under acceleration and banks
    // into turns. Leave room for the shoulders to lead a strike without
    // throwing the chest past the supporting knee.
    const chest=this.spine.rotation, recoil=this.response;
    const stride=f.phase==='idle'?1-.58*this.moving:1;
    const kick=this.first?.42:1;
    chest.set(clamp(chest.x*.5+p.lean*.78*stride,-.41,.22)+kick*recoil.bend.value,
      clamp(chest.y+p.twist*(this.first?.375:.85)+kick*recoil.twist.value,-1.23,1.23),
      clamp(chest.z*.47+p.bank*.62*stride,-.145,.145)+kick*recoil.bank.value);
    const clip=this.arenaPerformance, body=this.protector, w=body.weight;
    if(clip.weight)this.spine.quaternion.slerp(clip.chest,clip.weight);
    const field=!!this.fieldSoldier&&!f.execution;
    // Keep the chest facing the aim line while the imported shoulders wind up.
    if(w)this.spine.quaternion.slerp(body.pose.chest,field?w*.32:w);
    if(field){
      // Limit imported root turns in aim space, leaving the legs free to strafe.
      palm.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
      const turn=deltaEuler.setFromQuaternion(palm,'YXZ');
      turn.set(clamp(turn.x,-.42,.32),clamp(turn.y,-.78,.78),clamp(turn.z,-.25,.25),'YXZ');
      this.spine.quaternion.copy(this.hips.quaternion).invert().multiply(palm.setFromEuler(turn));
    }
    frame.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
    inverse.copy(frame).invert();
    // Keep the eyes on the opponent through the turn, with a little lead.
    this.head.quaternion.premultiply(frame);
    this.head.quaternion.slerp(palm.identity(),preview?.36:.82).premultiply(inverse);
    this.head.rotateY(preview?-.394:.081*p.twist);
    this.head.rotateX((preview?-.036:-.063)+recoil.neck.value);
    this.head.rotateZ(-.068*p.weight+.76*recoil.bank.value);
    this.head.rotateY(.47*recoil.twist.value);
    if(w)this.head.quaternion.slerp(palm.identity(),w*.92);
    const flinch=clamp(Math.abs(recoil.neck.value)*3,0,.85);
    this.expressionBeat(effort?.19:flinch,effort?.28:flinch,-p.twist*.49);
    const [left,right]=this.hand, reach=shape.arm+shape.fore-.004;
    const [l,r]=this.armU;
    // Project the glove targets through the same frame as the coat. A
    // slightly lowered presentation in first person exposes the full guard.
    right.copy(p.grip).multiplyScalar(reach/.57);
    // Extend through the shoulder girdle on a thrust. Both shoulders
    // follow the hands, keeping the reach without folding at the waist.
    const drive=smoothstep(.28,.52,-p.lean);
    socket.copy(this.spine.position).applyQuaternion(this.hips.quaternion).add(this.hips.position);
    for(const arm of this.armU){
      arm.position.z-=.079*drive;
      if(this.first){
        // Both sleeves must enter from outside the frustum, even while
        // the shoulder leads a fully extended shield or thrust.
        const anchor=arm.position.applyQuaternion(frame).add(socket);
        anchor.z=.018;
        anchor.y=this.eyeHeight-.185;
        anchor.x=(arm===l?-1:1)*.272;
        anchor.sub(socket).applyQuaternion(inverse);
      }
    }
    right.z-=.082*drive;
    right.y-=.116*drive;
    right.z+=.089*recoil.wrist.value;
    right.y+=.062*recoil.wrist.value;
    if(this.first){right.z-=.081;right.y-=.022;right.x*=.89;}
    right.y+=shape.torso*.47;
    clip.reach(1,right,r.position,reach,this.shield.visible?.85:.74);
    if(w)body.pose.sides[1].reach(right,r.position,shape.arm,shape.fore,this.first?w*.24:field?w*.58:w);
    if(field&&!f.rifle){
      // The physical cut is in aim space. Blend the captured wrist toward
      // that track so winding up cannot drag the hilt behind the shoulder.
      const k=this.first?.84:.68;
      delta.copy(p.grip).multiplyScalar(reach/.57);
      delta.y+=shape.torso*.47;
      delta.applyQuaternion(inverse);
      right.lerp(delta,k);
    }
    if(this.first&&!gap&&!f.rifle){
      right.applyQuaternion(frame).add(socket);
      right.x=clamp(right.x,-.06,.36);
      right.y=clamp(right.y,this.eyeHeight-.25,this.eyeHeight+.18);
      right.z=Math.min(right.z,-.455);
      right.sub(socket).applyQuaternion(inverse);
    }
    // Bridge clip handoffs in actor space, before reach limits and blade
    // alignment. The previous hilt is the last solved wrist, not a bind pose.
    if(blendWrist){
      delta.copy(right).applyQuaternion(frame).add(socket).sub(item.position);
      delta.clampLength(0,dt*8.4);
      right.copy(item.position).add(delta).sub(socket).applyQuaternion(inverse);
    }
    within(r.position,right,reach);
    item.position.copy(right).applyQuaternion(frame).add(socket);
    p.align(f,item.position);
    item.quaternion.copy(p.aim);
    if(field&&f.weapon==='sabre'&&this.first){
      // Present the edge diagonally beside the reticle, with room to see
      // over the guard. Fade to the authored swing before contact.
      const ready=f.phase==='idle'||f.phase==='guard'?1:
        f.phase==='windup'?1-smoothstep(0,.62,p.progressValue):
        f.phase==='recover'?smoothstep(.48,1,p.progressValue):0;
      if(ready)item.quaternion.slerp(palm.setFromEuler(deltaEuler.set(-.56,-.12,-.22,'YXZ')),ready);
    }
    if(!release)item.rotateX(.143*recoil.wrist.value);
    if(w){
      // Keep the full-body take, but steer the edge through the simulated
      // contact arc. The paired finisher owns both wrists throughout.
      const contact=release?smoothstep(.04,.32,p.progressValue)*(1-smoothstep(.7,.96,p.progressValue)):0;
      item.quaternion.slerp(body.pose.sides[1].palm,w*(1-contact)*(this.first?.16:field?.38:1));
    }
    axis.copy(up).applyQuaternion(item.quaternion).applyQuaternion(inverse);
    if(f.rifle&&!f.execution){
      const kick=f.rifle.flash, low=!f.rifle.rounds&&!kick;
      item.rotation.set(low?-.48:kick*.8,0,low?-.38:0);
      item.position.set(.135,shape.torso*.67-kick*.15,-.275+kick*.48).add(socket);
      right.copy(item.position).sub(socket).applyQuaternion(inverse);
      left.set(0,.04,-.275).applyQuaternion(item.quaternion).add(item.position).sub(socket).applyQuaternion(inverse);
      within(l.position,left,reach);
      within(r.position,right,reach);
      axis.copy(up).applyQuaternion(item.quaternion).applyQuaternion(inverse);
    }else if(gap){
      // Reproject after fitting both arms. The imported shoulder travel
      // can shift the pivot appreciably on short characters.
      for(let i=0;i<8;i++){
        within(r.position,right,reach);
        left.copy(right).addScaledVector(axis,-gap);
        within(l.position,left,reach);
        right.copy(left).addScaledVector(axis,gap);
        if((!w||p.progressValue>=.32&&p.progressValue<=.7)&&i<7&&release&&f.strike==='slash'){
          item.position.copy(right).applyQuaternion(frame).add(socket);
          p.align(f,item.position);
          item.quaternion.copy(p.aim);
          axis.copy(up).applyQuaternion(item.quaternion).applyQuaternion(inverse);
        }
      }
    }else if(this.shield.visible){
      this.braceShield(left,l.position,reach,shape.torso,preview,f.bashSpace);
      if(this.first){
        // A full-body backswing can put the offhand behind the eye.
        // Keep the grip in the lower left, then solve the elbow to it.
        const guard=p.cover,open=clamp(p.draw+.38*Math.abs(p.twist),0,1);
        left.set(-.393+.096*guard-.042*open,this.eyeHeight-.253+.084*guard-.019*open,
          -.45-.073*guard+.037*open-.06*p.push);
        left.sub(socket).applyQuaternion(inverse);
        within(l.position,left,reach);
        this.shield.position.copy(left).applyQuaternion(frame).add(socket);
        this.shield.rotation.y=lerp(.4+.18*open,.08,guard);
      }else if(w){
        body.pose.sides[0].reach(left,l.position,shape.arm,shape.fore,f.phase==='guard'?w*.34:field?w*.38:w);
        within(l.position,left,reach);
        this.shield.position.copy(left).applyQuaternion(frame).add(socket);
        if(f.phase!=='guard'){
          delta.copy(body.pose.sides[0].lower).applyQuaternion(frame);
          this.shield.quaternion.slerp(palm.setFromUnitVectors(axis.set(0,0,-1),delta),field?w*.42:w);
        }
      }
    }else{
      // Counterbalance a one-handed swing. The free elbow moves back as
      // the blade crosses the body, and comes up again in guard.
      const spread=.14+.142*p.twist+.07*p.load;
      left.set(-shape.shoulder-spread,shape.torso*.47-.24+.128*p.load+.069*p.weight,
        -.186+.265*p.twist);
      clip.reach(0,left,l.position,reach,.85);
      within(l.position,left,reach);
    }
    item.position.copy(right).applyQuaternion(frame).add(socket);
    for(let i=0;i<2;i++){
      const arm=this.armU[i], wrist=this.armL[i], hand=this.hand[i];
      const paw=this.paws[i], side=i?1:-1;
      // Break the symmetry of the elbows, opening the leading side as
      // the shoulders turn. Keep both wrist targets independent of it.
      pole.set(side*(.81+.33*p.load)-.31*p.twist,-.89+side*.22*p.weight,.24);
      if(clip.weight)pole.lerp(clip.elbows[i],clip.weight*.62);
      if(w&&!this.first)pole.lerp(body.pose.sides[i].upper,w);
      if(this.first)pole.set(side*.68,-1,0).applyQuaternion(inverse);
      solveLimb(arm,wrist,hand,shape.arm,shape.fore,pole);
      paw.solve(arm,wrist,item,undefined,0,dt,true);
      if(i||gap){
        // +Y along the grip, fingers wrapping in from the forearm. Do
        // not inherit the decorative roll of a reversed sabre slash.
        palm.setFromUnitVectors(up,axis);
        paw.place(palm,1,.82,1.32,1.12,.018);
      }else if(this.shield.visible){
        palm.copy(inverse).multiply(this.shield.quaternion);
        paw.place(palm,1,.85,1.27,1.1,.012);
      }else paw.grasp(clamp(.56-.35*p.twist,.12,.9));
    }
  }

  private braceShield(hand:THREE.Vector3,shoulder:THREE.Vector3,reach:number,torso:number,preview:boolean,space:number){
    const p=this.pose,board=this.shield, k=p.cover, push=p.push, bounce=this.response.wrist.value;
    // Bring the left shoulder through the bash. Pull the shield back to
    // the outside of the elbow on a cut so the returning sabre can clear.
    if(this.first)shoulder.y-=.071*push;
    else shoulder.z-=.099*push;
    const open=smoothstep(-.34,.73,p.twist)*(1-k);
    const x=lerp(preview?-.361:-.412,this.first?-.317:-.087,k)+.068*push-.084*open;
    const y=torso*.47+lerp(-.178,this.first?-.167:-.006,k)+.033*push-.057*open;
    let z=lerp(-.393,-.493,k)+.26*open+.122*bounce+.146*p.draw;
    // Draw in before extending. Account for the pelvis moving forward,
    // the face of the shield and the other actor's chest depth.
    if(push>0)z=lerp(z,Math.max(-.797,clamp(.48-space,-.912,-.425)-socket.z),push);
    hand.set(x,y,z).applyQuaternion(inverse);
    if(!push)this.arenaPerformance.reach(0,hand,shoulder,reach,.24*(1-k));
    if(push>0)this.arenaPerformance.reach(0,hand,shoulder,reach,.35*smoothstep(0,.2,push)*(1-push));
    within(shoulder,hand,reach);
    board.position.copy(hand).applyQuaternion(frame).add(socket);
    board.rotation.set(-.074+.16*bounce+.098*push,
      lerp((preview?.11:.52)+.76*open,.064,k)-.125*push,
      lerp(-.194-.14*p.weight,.041,k)+.071*bounce,'YXZ');
  }

  private fall(f:Fighter,dt:number){
    const item=this.weapon;
    const p=smoothstep(.015,.665,f.progress);
    this.spine.quaternion.slerp(this.arenaPerformance.chest,this.arenaPerformance.weight*(1-p));
    if(this.protector.weight){
      this.spine.quaternion.copy(this.protector.pose.chest);
      this.head.quaternion.identity();
      for(let i=0;i<2;i++)this.protector.pose.sides[i].arm(this.spine.quaternion,
        this.armU[i].quaternion,this.armL[i].quaternion,1);
    }
    // Release into an independent arc while the rig inherits the actual
    // reaching pose, buckles at the knees and settles against the ground.
    const height=f.weapon==='maul'?.132:f.weapon==='axe'?.087:.061;
    item.position.copy(this.dropPosition).lerp(delta.set(.495,height,-.205),p);
    item.position.y+=.134*Math.sin(Math.PI*p);
    groundTurn.y=-.356-(f.id%3)*.174;
    item.quaternion.copy(this.dropTurn).slerp(palm.setFromEuler(groundTurn),p);
    if(this.shield.visible){
      this.shield.position.copy(this.shieldDrop).lerp(delta.set(-.62,.049,-.25),p);
      this.shield.position.y+=.17*Math.sin(Math.PI*p);
      groundTurn.x=Math.PI/2;
      this.shield.quaternion.copy(this.shieldTurn).slerp(palm.setFromEuler(groundTurn),p);
      groundTurn.x=-Math.PI/2;
    }
    for(let i=0;i<2;i++)this.paws[i].solve(this.armU[i],this.armL[i],item,undefined,1,dt,false,p);
  }

  dispose(){
    this.root.removeFromParent();
    this.disposeCape();
    this.ribbon.mesh.geometry.dispose();
    release(this.root);
  }
}

/** Retain the infantry stride and foot plants during battlefield attacks. */
export class FieldMeleeRig extends MeleeRig {
  protected override createFootPlacement(){return new FootPlacement();}
}
