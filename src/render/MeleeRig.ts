import * as THREE from 'three/webgpu';
import type { ClassId } from '../config';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import type { Fighter, MeleeWeapon } from '../sim/Melee';
import { Soldier } from '../sim/Soldier';
import { sharedMat, release } from '../world/Geo';
import { CharacterRig } from './creatures/CharacterRig';
import { FIGURE } from './creatures/Figure';
import { MeleeFootwork } from './MeleeFootwork';
import { elbowCuff, lowerGrip, meleeArt, shieldArt, tournamentKit } from './MeleeArt';
import { dodgeArc, MeleeMotion } from './MeleeMotion';
import { MeleeResponse } from './MeleeResponse';
import { MeleeTrail } from './MeleeTrail';
import { solveLimb } from './SoldierRig';

const cast:ClassId[]=['leader','rifleman','medic','engineer','crewman',
  'support','engineer','scout','leader','rifleman'];
const floor=()=>0;
const frame=new THREE.Quaternion(),inverse=new THREE.Quaternion(),palm=new THREE.Quaternion();
const axis=new THREE.Vector3(),pole=new THREE.Vector3(),delta=new THREE.Vector3(),socket=new THREE.Vector3();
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
  private readonly response=new MeleeResponse();
  private readonly ribbon=new MeleeTrail();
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
  eyeHeight:number;
  get footfall(){return this.body.gait.contact!==-1;}

  protected override createFootPlacement(){return new MeleeFootwork();}

  constructor(f:Fighter,cls:ClassId=cast[f.id%cast.length]){
    const s=new Soldier(f.id,'',f.team,cls),id=CLASS_CHARACTER[cls];
    s.state='alive';
    s.yaw=f.yaw;
    s.pos.set(f.x,0,f.z);
    super(s,null,'nwc',false,id,tournamentKit(id,f.team),false);
    this.body=s;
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
    if(f.weapon!==this.equipped){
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
    g.begin(s);
    s.yaw=at.yaw;
    s.pos.set(at.x,0,at.z);
    // A midair interruption takes the upper body immediately. Let the
    // feet finish their existing arc before planting under the recoil.
    const interrupted=!reset&&g.mode==='dodge'&&f.phase==='stagger';
    g.dodgePhase=f.phase==='dodge'?at.progress:interrupted?Math.min(1,g.dodgePhase+dt*3.33):1;
    // The arena uses a springing step with a shorter compression than
    // the shared low dodge. Keep its toe-off and heel-catch timing.
    g.dodge=Math.sin(g.dodgePhase*Math.PI)*(reduced?.28:.46);
    g.finish(s,dt);
    s.speed=g.speed;
    this.moving=damp(this.moving,g.mode==='dodge'?0:Math.min(1,g.speed/3.15),17,dt);
    pose.sample(f,t,preview,reduced,reset,at.progress,this.moving,s.walkPhase,this.first);
    // Pull the airborne heels under the lighter tournament stance.
    g.dodgeSide=g.mode==='dodge'?.78*pose.dodgeSide:g.lateral;
    g.dodgeForward=g.mode==='dodge'?pose.dodgeForward:g.forward;
    const shape=FIGURE[this.character];
    this.stance=pose.width*(shape.thigh+shape.shin);
    this.root.position.copy(s.pos);
    this.root.rotation.y=s.yaw;
    const lie=down?smoothstep(0,.63,at.progress):0;
    const crouch=clamp(pose.load*.56+this.response.knees.value,0,.91);
    this.update(s,{dt,t,medium,ground:floor,move:this.moving,crouch,prone:0,lie,poise:reduced?0:undefined,
      reviving:false,kick:0},true);
    // Move the whole solved figure only while both soles are free. The
    // shadow stays on the sand and the eye follows just part of the hop.
    const height=(.153+.079*Math.max(0,-g.dodgeForward))*(reduced?.28:1);
    const hop=this.support[0].planted||this.support[1].planted?0:height*dodgeArc(g.dodgePhase);
    this.root.position.y=hop;
    this.shadow.position.y=.011-hop;
    this.gun.visible=false;
    this.eyeHeight=lerp(shape.thigh+shape.shin-.042,this.hips.position.y+hop,reduced?0:.35)+shape.torso*.566;
    this.shadow.scale.set(.646+.115*lie-.32*hop,1,.512+.725*lie-.25*hop);
    if(down)this.fall(f,dt);
    else this.hold(f,dt,preview);
    this.bendCape();
    this.ribbon.step(f,this.root,this.weapon,t,reduced||down||reset||f.bashing,this.first);
  }

  /** The right heel is set back at rest. Move over that diagonal while
   * both boots are locked, then cede the hips to the stride at speed.
   * This runs before the leg solver computes the reachable hip height. */
  protected override posePelvis(){
    const weight=this.pose.weight*(1-.82*this.moving)*(this.first?.24:1);
    const turn=-.23*weight;
    this.hips.position.x+=this.stance*.85*weight-this.response.hips.value;
    this.hips.position.z+=this.stance*.61*weight;
    this.hips.rotation.y+=turn;
    this.hips.rotation.z+=.067*weight;
    this.spine.rotation.y-=turn*.78;
  }

  private hold(f:Fighter,dt:number,preview:boolean){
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
    frame.multiplyQuaternions(this.hips.quaternion,this.spine.quaternion);
    inverse.copy(frame).invert();
    // Keep the eyes on the opponent through the turn, with a little lead.
    this.head.quaternion.premultiply(frame);
    this.head.quaternion.slerp(palm.identity(),preview?.36:.82).premultiply(inverse);
    this.head.rotateY(preview?-.394:.081*p.twist);
    this.head.rotateX((preview?-.036:-.063)+recoil.neck.value);
    this.head.rotateZ(-.068*p.weight+.76*recoil.bank.value);
    this.head.rotateY(.47*recoil.twist.value);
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
        anchor.z=Math.max(anchor.z,.018);
        anchor.x=(arm===l?-1:1)*Math.max(.264,Math.abs(anchor.x));
        anchor.sub(socket).applyQuaternion(inverse);
      }
    }
    right.z-=.082*drive;
    right.y-=.116*drive;
    right.z+=.089*recoil.wrist.value;
    right.y+=.062*recoil.wrist.value;
    if(this.first){right.z-=.081;right.y-=.022;right.x*=.89;}
    right.y+=shape.torso*.47;
    within(r.position,right,reach);
    item.position.copy(right).applyQuaternion(frame).add(socket);
    p.align(f,item.position);
    item.quaternion.copy(p.aim);
    if(!release)item.rotateX(.143*recoil.wrist.value);
    axis.copy(up).applyQuaternion(item.quaternion).applyQuaternion(inverse);
    if(gap){
      for(let i=0;i<4;i++){
        within(r.position,right,reach);
        left.copy(right).addScaledVector(axis,-gap);
        within(l.position,left,reach);
        right.copy(left).addScaledVector(axis,gap);
      }
    }else if(this.shield.visible){
      this.braceShield(left,l.position,reach,shape.torso,preview,f.bashSpace);
    }else{
      // Counterbalance a one-handed swing. The free elbow moves back as
      // the blade crosses the body, and comes up again in guard.
      const spread=.14+.142*p.twist+.07*p.load;
      left.set(-shape.shoulder-spread,shape.torso*.47-.24+.128*p.load+.069*p.weight,
        -.186+.265*p.twist);
      within(l.position,left,reach);
    }
    item.position.copy(right).applyQuaternion(frame).add(socket);
    for(let i=0;i<2;i++){
      const arm=this.armU[i], wrist=this.armL[i], hand=this.hand[i];
      const paw=this.paws[i], side=i?1:-1;
      // Break the symmetry of the elbows, opening the leading side as
      // the shoulders turn. Keep both wrist targets independent of it.
      pole.set(side*(.81+.33*p.load)-.31*p.twist,-.89+side*.22*p.weight,.24);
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
    within(shoulder,hand,reach);
    board.position.copy(hand).applyQuaternion(frame).add(socket);
    board.rotation.set(-.074+.16*bounce+.098*push,
      lerp((preview?.11:.52)+.76*open,.064,k)-.125*push,
      lerp(-.194-.14*p.weight,.041,k)+.071*bounce,'YXZ');
  }

  private fall(f:Fighter,dt:number){
    const item=this.weapon;
    const p=smoothstep(.015,.665,f.progress);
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
