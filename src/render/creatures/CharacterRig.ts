import * as THREE from 'three/webgpu';
import { actorFocus } from '../../core/ActorSnapshot';
import { angleDiff, clamp, damp, smoothstep, TAU, yawTo } from '../../core/math';
import { LOOK } from '../Look';
import { idleBeat, IdleVariation, MOTION_STYLES, type MotionStyle } from './MotionStyle';
import { sharedMat } from '../../world/Geo';
import type { Look } from '../../core/Career';
import type { Soldier } from '../../sim/Soldier';
import { SoldierRig, type RigInput } from '../SoldierRig';
import { roofed } from '../SeatLayout';
import type { CharacterId } from './Fox';
import { characterKit, CLASS_CHARACTER, type CharacterKit } from './Species';
import { hash } from './Sculpt';
import { FIGURE } from './Figure';
import { CUT } from './Limbs';
import { Paw } from './Paw';
import { LoadJoints } from './LoadJoints';
import { cosmetic } from '../../core/Career';
import { expressiveHead, gazeAxis } from './Faces';
import { FieldCape } from './FieldCape';
import { GraveAura } from './GraveAura';
import { tailJoint } from './Tails';
import { CLASSES, TEAMS } from '../../config';
import type { FactionId } from '../../sim/Factions';

const tailOrientation=new THREE.Quaternion(),tailAngles=new THREE.Euler(0,0,0,'YXZ');
const swimFrame=new THREE.Quaternion(),swimAngles=new THREE.Euler(0,0,0,'YZX');
const browTarget=new THREE.Vector3();

/** A named character can share a skeleton without sharing its species' sculpt.
 * The detailed face has a separate animated expression. The simpler one is baked. */
export type RigVariant = (level:0|1) => CharacterKit & {
  expression:THREE.BufferGeometry;
  eyeAxis:ReturnType<typeof gazeAxis>;
};

/** Closed-form underdamped joint response. Preserve momentum on changes of
 * direction. Long frames cannot inject energy or push through the hard stop. */
class Spring {
  value=0;
  private velocity=0;
  step(goal:number,dt:number,frequency:number,limit:number,detail:number){
    goal=clamp(goal,-limit,limit);
    if(!detail){
      this.velocity=0;
      return this.value=damp(this.value,goal,frequency*.72,dt);
    }
    const x=this.value-goal,drag=.8*frequency,w=.6*frequency;
    const decay=Math.exp(-drag*dt),c=Math.cos(w*dt),s=Math.sin(w*dt)/w;
    const next=goal+decay*(x*c+(this.velocity+drag*x)*s);
    this.value=clamp(next,-limit,limit);
    this.velocity=next===this.value ? decay*(this.velocity*c-(drag*this.velocity+frequency*frequency*x)*s) : 0;
    return this.value;
  }
}

/**
 * A woodland character on the soldier skeleton (docs/ART_DIRECTION.md §13).
 *
 * The body, arms, legs and weapon are posed by the same IK as every other soldier; on top of that come the parts
 * that give the character life: ears that flick and flatten, eyelids that blink, a three-segment tail that sways
 * and counter-swings with the stride, and a cape with a pinned yoke and a train that follows on damped springs.
 *
 * `detail` 0 drops the face and ear motion (distant soldiers, §16 LOD1).
 */
export class CharacterRig extends SoldierRig {
  private ears: THREE.Mesh[] = [];
  private lids: THREE.Mesh;
  private expression: THREE.Mesh;
  private tail: THREE.Mesh[] = [];
  private readonly capeYoke: THREE.Mesh;
  private readonly capeTrain = new THREE.Group();
  private readonly capeSpans: THREE.Mesh[];
  private blinkT = 0; private blinkIn = 2;
  private earT = [0, 0]; private earIn = [3, 5];
  private trail=new Spring();
  private hem=new Spring();
  private load=new Spring();
  private readonly loadJoints:LoadJoints;
  private readonly earTrail:[Spring,Spring]|undefined;
  private readonly fabric:FieldCape;
  private capePhase=0;
  private capeFlutter=0;
  private capeFreedom=0;
  private tailK = 0;
  private earFold = 0;
  private follow = 0;
  private tipFollow = 0;
  private yaw0 = 0;
  private lookAtYaw=0;
  private gaze=0;
  private brow=1;
  private posture=0;
  private friendliness=0;
  private readonly variation=new IdleVariation();
  quiet=false;
  readonly aura?:GraveAura;
  private readonly eyeAxis;
  /** Optional social layer. A request is in body-relative radians. */
  attention=0;
  friendly=0;
  private seed: number;
  private faction: FactionId;
  protected readonly kit: CharacterKit;
  /** which signature character this is */
  readonly character: CharacterId;
  declare motionStyle:MotionStyle;
  detail = 1;
  /** for the showcase: hold an expression or a gesture regardless of the simulation */
  force: { ears?: number; lids?: number; cheer?: number } = {};

  constructor(s: Soldier, private wardrobe: Look | null, faction: FactionId = TEAMS[s.team].faction, private uniform = false,
    character: CharacterId = CLASS_CHARACTER[s.cls] ?? 'fox', private readonly variant?:RigVariant, suspendGear=true) {
    const custom=variant?.(0);
    const kit = custom ?? characterKit(character, 0, faction, uniform, wardrobe);
    const shape = FIGURE[character];
    super(s, wardrobe, kit, shape);
    this.primary=CLASSES[s.cls].slots[0];
    const cut=CUT[character];
    const leather=wardrobe && cosmetic('gloves',wardrobe.gloves).colors;
    for(let i=0;i<2;i++)this.paws.push(new Paw(i?1:-1,this.armL[i],shape.fore,cut.glove[2],leather?.[0]??cut.palm));
    if(character==='rabbit')this.earTrail=[new Spring(),new Spring()];
    if(!kit.torso.boundingBox)kit.torso.computeBoundingBox();
    const box=kit.torso.boundingBox!;
    this.chestDepth=Math.max(.23,-box.min.z+.002);
    // The owl's primary feathers extend below the folded elbow.
    if(character==='owl')this.elbowClearance=.182;
    this.packDepth=Math.max(character==='squirrel'?.145:.183,box.max.z-.013);
    this.kit = kit;
    this.loadJoints=new LoadJoints(this.spine.children[0] as THREE.Mesh,suspendGear);
    this.character = character;
    this.motionStyle = character;
    this.eyeAxis=custom?.eyeAxis ?? gazeAxis(character);
    this.faction = faction;
    this.seed = s.id;
    this.yaw0=s.yaw;
    this.blinkIn = 1 + hash(s.id + 1) * 3;
    this.earIn = [1 + hash(s.id + 5) * 4, 2 + hash(s.id + 9) * 5];
    this.head.position.y = kit.headY * shape.torso;
    this.head.scale.setScalar(kit.headScale);
    this.stance = shape.stance;
    const M = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, sharedMat); m.castShadow = true; return m; };
    const parts=custom ? {skull:custom.head,expression:custom.expression} : expressiveHead(character,kit.head);
    this.head.geometry=parts.skull;
    this.expression=M(parts.expression);
    this.expression.name='Gaze';
    this.expression.castShadow=false;
    this.head.add(this.expression);
    kit.ears.forEach((g, i) => {
      const side = i ? -1 : 1, e = M(g);
      e.position.set(kit.earPos[0] * side, kit.earPos[1], kit.earPos[2]);
      e.rotation.order = 'YXZ';
      e.scale.set(...kit.earScale);
      this.head.add(e); this.ears.push(e);
    });
    this.lids = M(kit.lids);
    this.lids.position.set(0, kit.eyeY, 0);
    this.lids.castShadow = false;
    this.lids.scale.y = 0.01;
    this.head.add(this.lids);
    let parent: THREE.Object3D = this.hips;
    for (let i = 0; i < kit.tail.length; i++) {
      const t = M(kit.tail[i]);
      if (i === 0) t.position.set(0, 0.0, character==='squirrel'?.087:.113);
      else if (character==='fox'||character==='otter'||character==='squirrel'||character==='beaver') {
        t.position.set(...tailJoint(character,i-1));
      }
      parent.add(t); this.tail.push(t); parent = t;
    }
    this.capeYoke = M(kit.cape[0]);
    this.capeYoke.position.set(...kit.capePos);
    this.capeYoke.position.y *= shape.torso;
    this.capeTrain.position.set(...kit.capeJoint);
    this.fabric=new FieldCape(kit.cape,kit.capeDrop);
    this.capeTrain.add(this.fabric.mesh);
    this.capeSpans = kit.cape.slice(1,3).map(g => {
      const span = M(g);
      span.visible=false;
      span.matrixAutoUpdate = false;
      this.capeTrain.add(span);
      return span;
    });
    this.capeYoke.add(this.capeTrain);
    this.spine.add(this.capeYoke);
    if(wardrobe?.helmet==='graveking'){
      this.aura=new GraveAura(s.kills);
      this.spine.add(this.aura);
    }
  }

  disposeCape(){
    this.aura?.dispose();
    this.fabric.mesh.geometry.dispose();
    for(const paw of this.paws)paw.dispose();
  }

  private lod = 0;
  private readonly primary:string;
  /** Swap every part to the hero (0) or near (1) build; the skeleton and animation stay the same. */
  setLod(level: 0 | 1) {
    if (level === this.lod) return;
    this.lod = level;
    const k = this.variant?.(level) ?? characterKit(this.character, level, this.faction, this.uniform, this.wardrobe);
    this.loadJoints.detail(level,k.torso);
    this.head.geometry = level || this.variant ? k.head : expressiveHead(this.character,k.head).skull;
    this.expression.visible=!level;
    this.gun.geometry = this.interaction.defaultModel(this.primary,k.gun); this.lids.geometry = k.lids;
    for (let i = 0; i < 2; i++) {
      this.armU[i].geometry = k.upperArm; this.armL[i].geometry = k.foreArm;
      this.paws[i].setDetail(!level);
      this.legU[i].geometry = k.thigh; this.legL[i].geometry = k.shin;
      this.toes[i].setBoot(this.boot[i],k.boot,level);
    }
    this.capeYoke.geometry = k.cape[0];
    this.capeSpans.forEach((span, i) => {
      const g = k.cape[i+1];
      span.visible = !!level;
      if (g) span.geometry = g;
    });
    this.ears.forEach((e, i) => { e.geometry = k.ears[i]; });
    this.tail.forEach((t, i) => { t.geometry = k.tail[i]; });
    this.fabric.mesh.visible=!level;
    this.detail = level ? 0 : 1;
    this.bendCape();
    if (level) this.lids.visible = false;
  }

  update(s: Soldier, I: RigInput) {
    // The owl reaches a lower terminal speed than a normal fall. Open the
    // legs and fan the tail on that slower arc so both soles are ready.
    if(this.character==='owl') {
      this.glide=s.airborne&&s.gait.relaunchTime<Infinity?smoothstep(.1,1.9,-s.gait.vy):0;
    }
    const lowRoof=s.vehicle && roofed(s.vehicle,s.seat);
    this.cabinLean=lowRoof && this.character==='stag' ? .68 : 0;
    super.update(s, I);
    const duck=lowRoof ? this.saddleK : 0;
    const lie=this.interaction.reaction.lie;
    const { dt, t } = I, down = s.state !== 'alive' || s.knockdownT > 0, sk = this.sprintK;
    const roll=s.gait.mode==='roll'?s.gait.roll:0;
    const wall=s.gait.wallRun, pushOff=s.gait.wallKick, pullUp=s.gait.scramble;
    const wallBeat=Math.sin(TAU*s.gait.wallPhase)*wall;
    const wallBank=s.gait.wallSide*wall;
    const prone=s.gait.mode==='combatDive'?Math.max(I.prone,smoothstep(.02,.48,s.gait.divePhase)):I.prone;
    const flat = Math.max(lie, prone * (1 - lie))*(1-this.saddleK);
    const mv = I.move*(1-this.saddleK)*(1-this.swimK)*(1-this.climbK);
    const firing = t - s.lastShotT < 0.4, hurt = t - s.lastHurtT < 1.2;
    // breathing: the chest swells a little, faster after sprinting
    const shape = FIGURE[this.character];
    const br = (Math.sin(t*shape.breath+this.seed)+sk*Math.sin(t*3.8+this.seed)*0.83)*0.014;
    const cloth=this.spine.children[0];
    cloth.scale.set(this.kit.width * (1 + br * 0.6), shape.torso, 1 + br);

    // Keep foot contacts and the underlying gait phase. Broad characters
    // transfer more weight across the shoulders, scouts rebound on each step.
    const style=MOTION_STYLES[this.motionStyle];
    const quick = style.response>=24, heavy=style.response<=17;
    const owl = this.character === 'owl';
    const dy=angleDiff(this.yaw0,s.yaw);
    this.yaw0=s.yaw;
    const rate=clamp(s.gait.active?s.gait.turnRate:dy/Math.max(.001,dt),-6,6);
    const free=(1-flat)*(1-this.saddleK)*(1-this.swimK)*(1-roll);
    const acceleration=clamp(s.gait.accelForward/24,-1,1)*free;
    const side=clamp(s.gait.accelSide/24,-1,1)*free;
    const swing=this.hem.step(-rate*.054-this.lateral*mv*.27-side*.14,dt,heavy?6:8,.35,this.detail)*free;
    const dodge=s.gait.dodge;
    const strideWeight=mv*(1-this.air)*(1-dodge)*(1-roll)*(1-s.gait.slide);
    const cycle=Math.cos(2*s.walkPhase)*strideWeight;
    const impact=hurt?Math.max(0,1-(t-s.lastHurtT)/.19):0;
    const load=this.load.step((cycle*.37-this.landBend*.95+this.kneeDrive*.25+acceleration*.35-impact*.35
      +wallBeat*.16+pushOff*.29-pullUp*.25)*free,dt,style.response,1,this.detail);
    // The webbing follows the coat. Suspended loads lag its movement.
    cloth.position.y+=load*(heavy?.009:.006);
    cloth.rotation.z+=swing*.028;
    if(this.detail)this.loadJoints.pose(dt,load,swing,acceleration,side,free*(1-this.climbK),heavy);
    // Ease the overlay out when the hands or weapon need a specific pose.
    const relaxed=!down&&!firing&&!hurt&&s.reloadT<=0&&!s.dragging&&!I.using&&!I.reviving&&!s.climbing;
    this.posture=damp(this.posture,relaxed?1:0,16,dt);
    const focused=Math.max(Math.abs(s.lean),s.wallBrace,this.interaction.layers.aim,smoothstep(.18,1.05,Math.abs(s.pitch)));
    const posture=this.posture*free*(1-this.climbK)*(1-this.reviveK)*(1-this.air)*(1-dodge)*(1-focused);
    if (posture>.001) {
      const weight = mv*posture;
      const settle=Math.sin(t*shape.breath*.42+this.seed*2.13)*(1-mv)*posture;
      const rock = Math.sin(s.walkPhase) * weight * (style.roll - shape.roll) + settle*style.roll*.39;
      this.spine.rotation.z += rock;
      this.head.rotateZ(-rock*0.65);
      // Let the shirt and pack settle behind the hips. Keep the eyes level
      // through the much faster impacts of a run.
      const bounce=(.24*cycle+load*.7)*posture*style.bounce;
      this.spine.rotation.x+=bounce;
      this.head.rotateX(-bounce*.58);
    }
    // ---- face (near only)
    if (this.detail > 0) {
      // Brief glances between actions. The owl turns farther, the smaller scouts
      // move faster. The parent rig restores the base orientation every frame.
      if(owl)this.tail[0].scale.x=1+.12*mv+.045*Math.cos(4*t+this.seed)+load*.062+.48*this.glide;
      const phase = t * shape.breath * 0.72 + this.seed * 2.17;
      const restWeight = down || firing || hurt || s.reloadT > 0 || s.vehicle ? 0 : (1 - mv) * (1 - flat) * (1-this.reviveK)*(1-this.air)*(1-dodge)*(1-focused)*(1-this.swimK);
      const greeting=clamp(Math.max(this.friendly,s.gestureUntil>t&&(s.gesture==='wave'||s.gesture==='cheer')?1:0),0,1);
      const friendly=this.friendliness=damp(this.friendliness,greeting,16,dt);
      const idle=this.variation;
      const brain=actorFocus(s);
      idle.step(this.motionStyle,this.seed,t,dt,this.quiet||!relaxed||this.attention||brain?.seen||s.gestureUntil>t
        ?0:restWeight*(1-friendly));
      const glance=idle.look;
      const lead=clamp(this.attention,-.6,.6)*restWeight;
      // Eyes acquire the visible target or the next turn before the hips.
      // Check visibility in the brain to avoid tracking a hidden opponent.
      const target=brain?.seen?brain.target:null;
      let focus=0;
      if(brain&&relaxed&&!s.vehicle) {
        const x=target?target.pos.x-s.pos.x:s.gait.requestedX;
        const z=target?target.pos.z-s.pos.z:s.gait.requestedZ;
        if(x*x+z*z>.1)focus=clamp(angleDiff(s.yaw,yawTo(x,z)),-.65,.65)*(target?.85:.46)*posture;
      }
      const travelLook=this.offDuty ? posture*(this.stepWeight*.28*glance+
        clamp(rate*.088-this.lateral*.24,-.38,.38)+this.stepWeight*this.attention*.52) : 0;
      const look=clamp(glance*style.glance+lead+focus+travelLook,-.71,.71);
      this.lookAtYaw=damp(this.lookAtYaw,look,style.response*.56,dt);
      this.head.rotateY(this.lookAtYaw);
      this.head.rotateZ(this.lookAtYaw*(owl?-.12:.17)+friendly*.045+idle.tilt);
      this.head.rotateX(idle.pitch+restWeight*Math.sin(phase*1.5)*.022+friendly*Math.sin(phase*4.6)*.042);
      // Lead the head with the eyes. The eye centres lie on a short arc
      // about local Y, so rotation keeps both pupils on their socket planes.
      const lookLead=look-this.lookAtYaw;
      const effort=down?1:hurt?.86:firing?.62:Math.min(1,this.landBend+sk*.44+dodge*.65+this.kneeDrive*.4);
      this.gaze=damp(this.gaze,down?0:clamp(lookLead*.19+look*.035+rate*.0027,-.03,.03),26,dt);
      this.brow=damp(this.brow,1+.07*friendly+.045*Math.abs(glance)-.1*effort,14,dt);
      const yaw=this.gaze*this.eyeAxis.gain;
      this.expression.rotation.y=yaw;
      this.expression.scale.y=this.brow;
      this.expression.position.set(-Math.sin(yaw)*this.eyeAxis.z,this.kit.eyeY*(1-this.brow),(1-Math.cos(yaw))*this.eyeAxis.z);
      this.blinkIn -= dt;
      if (this.blinkIn <= 0) { this.blinkT = 0.13; this.blinkIn = 2 + hash(this.seed + Math.floor(t)) * 4; }
      this.blinkT = Math.max(0, this.blinkT - dt);
      // The sculpted brow carries the resting expression.
      const rest = quick ? 0 : Math.min(0.17,sk*0.11+this.landing*0.15);
      let lid = this.blinkT > 0 ? rest + (1 - rest) * Math.sin((this.blinkT / 0.13) * Math.PI) : rest;
      if (down) lid = Math.max(lid, s.state === 'dead' ? 1 : 0.55);
      else if (hurt) lid = Math.max(lid, 0.35);
      else if (firing) lid = Math.max(lid, 0.2); // squint along the sights
      if (this.force.lids !== undefined) lid = this.force.lids;
      this.lids.position.y = this.kit.eyeY + (1 - lid) * this.kit.eyeHeight;
      this.lids.scale.y = Math.max(0.01, lid);
      this.lids.visible = lid > 0.035;
    } else {
      this.lids.visible = false;
      if(owl)this.tail[0].scale.x=1;
      this.lookAtYaw=this.gaze=0;
      this.brow=1;
    }

    // ---- ears: alert and forward; flick now and then; flatten when firing, hurt or down
    const riding = !!s.vehicle;
    if (this.character === 'stag') {
      // Keep the crown forward of the frame pack. Limit sideways sweep in the sidecar.
      this.head.position.y = this.kit.headY*shape.torso - .078*duck + this.upperBody.hinge.y;
      this.head.position.z = -0.035 - 0.045*this.saddleK + this.upperBody.hinge.z;
      if (riding) this.head.rotation.y = THREE.MathUtils.clamp(this.head.rotation.y,-0.21,0.21);
      // The neck counter-rotates the entire prone torso. A standing-only
      // limit here would leave the face pointing into the ground.
      this.head.rotation.x = Math.min(this.head.rotation.x, 0.45 - this.saddleK*0.26+.31*duck+Math.max(prone,this.swimK,pullUp)*2.3);
    }
    if(this.character==='stag'||this.character==='otter'||this.character==='beaver'){
      if(this.character!=='stag')this.head.position.z=this.upperBody.hinge.z;
      if(this.hips.rotation.x<0)this.head.position.z+=.022*lie;
    }
    if(this.aura){
      this.aura.position.copy(this.head.position);
      this.aura.position.y+=.145;
      this.aura.step(t,s.kills,I.move,!down&&!riding&&!I.seated&&!s.swimming&&flat<.5,!this.offDuty,I.aim);
    }
    const er = this.kit.earRest;
    const fold=(firing?0.35:0)+(hurt?0.6:0)+(down?0.9:0)+sk*0.25+Math.max(0,50-s.morale)*0.008+prone*.48+roll*.96+s.gait.chainJump*.3
      +wall*.26+pushOff*.48+pullUp*.35;
    this.earFold=damp(this.earFold,Math.min(1,fold+dodge*.42)+this.air*(quick?0.38:0.17)-this.landBend*0.18,quick?17:11,dt);
    for (let i = 0; i < this.ears.length; i++) {
      const sx = i ? -1 : 1, e = this.ears[i];
      const back = this.force.ears ?? Math.max(this.earFold+.16*Math.max(0,sx*wallBank),duck*(this.character==='rabbit'?.9:.45));
      let flick = 0;
      if (this.detail > 0) {
        this.earIn[i] -= dt;
        if (this.earIn[i] <= 0) { this.earT[i] = 0.25; this.earIn[i] = 3 + hash(this.seed * 3 + i + Math.floor(t)) * 5; }
        this.earT[i] = Math.max(0, this.earT[i] - dt);
        flick = Math.sin((this.earT[i] / 0.25) * Math.PI) * 0.5;
      }
      // Delayed ear rebound on the long-eared scouts, reduced in a seat.
      let bounce=this.detail&&!down&&!riding ? load*style.ear : 0;
      let cant=0;
      if(this.earTrail){
        // Each long ear has its own mass and return time. A turn loads the
        // outside ear, then it recovers even after the last foot has stopped.
        const moving=posture*this.stepWeight;
        const drift=moving*(.13*Math.cos(2*s.walkPhase-.66)+sx*.058*Math.sin(s.walkPhase));
        const pull=drift-.16*acceleration+.09*side*sx-.047*rate*sx-.064*moving;
        const response=this.earTrail[i].step(this.detail&&!down&&!riding?pull:0,dt,i?16.5:21,.27,this.detail);
        bounce=bounce*.46+response;
        cant=sx*response*.37-.032*rate*moving;
      }
      const swivel=this.detail&&!down&&!riding ? clamp(this.lookAtYaw*.28,-.16,.16) : 0;
      if(this.detail&&!down&&!riding){
        const perk=sx*this.variation.perk;
        bounce+=Math.max(0,perk)-Math.max(0,-perk)*.35;
        cant+=perk*.49;
      }
      e.rotation.set(er[0] + bounce - 0.12 - back * 0.9 - flick * 0.4, sx * (er[1] + 0.12 + back * 0.4 + flick * 0.5)+swing*.18+swivel, sx * (er[2] - 0.2 - back * 0.25)+cant);
    }

    // ---- tail: hangs back and down, lifts with speed, sways, counter-swings with the stride
    this.tailK = damp(this.tailK, down ? 0 : Math.min(1, mv + sk * 0.5), 3, dt);
    const tempo = style.sweep;
    const sway = Math.sin(t * tempo + this.seed) * (0.18 - this.tailK * 0.08), stride = Math.sin(s.walkPhase) * 0.32 * strideWeight;
    const base = (down?1.35:0.95+Math.max(0,50-s.morale)*0.005-this.tailK*0.55+flat*0.45)*(1-this.saddleK)+0.12*this.saddleK;
    const tb = this.kit.tailBias;
    const lag=style.response*.45;
    const rudder=Math.sin(t*4.1+this.seed)*this.swimK*(this.character==='otter'?.31:.15);
    this.follow=damp(this.follow,sway-stride*.68-swing*.68+rudder-dodge*s.gait.dodgeSide*.39,lag,dt);
    this.tipFollow=damp(this.tipFollow,this.follow,lag,dt);
    if (this.tail.length === 1) {
      this.tail[0].rotation.set(base + tb[0]-this.air*.36+this.landing*.23,sway*.6-stride,0);
    } else {
      const curl=this.character==='squirrel', fox=this.character==='fox', paddle=this.character==='beaver';
      const tuck=Math.max(this.saddleK,this.liftK,flat,this.swimK);
      const fan=(curl?tb[0]*.54:fox?.82:paddle?-1.29:-1.19)*(1-tuck)*(1-mv*.76);
      const lift=Math.max(tuck, I.crouch*.76, this.reviveK*.65, s.gait.slide*1.19);
      // Authored rest curves carry the bulk of the bend. Yaw the plane of
      // the sweep before lifting the root, keeping Timber's paddle off the floor.
      const pitch=curl ? .16*this.tailK+.22*this.saddleK : -.51*lift-.24*this.tailK-.16*this.air - this.saddleK*.39;
      const paddleStroke=paddle?s.gait.kick:0;
      this.tail[0].rotation.set(pitch+load*(curl?.13:.09)-.47*paddleStroke,fan+sway*.42-stride*.66-this.lateral*mv*.28+rudder,0,'YXZ');
      this.tail[1].rotation.set(this.follow*.18+.24*paddleStroke,this.follow*.49,0);
      this.tail[2]?.rotation.set(Math.sin(t*tempo+this.seed)*.047,this.tipFollow*.55,0);
    }
    // Roll the authored sweep onto its side beside the legs. Simply pitching
    // the hips points the brush vertically or buries it on a face-up fall.
    // Local -X trails behind a carrier when the patient lies across the back.
    const brushRoot=this.tail[0],restZ=this.character==='squirrel'?.087:.113;
    if(this.detail&&!down&&!riding)this.tail[this.tail.length-1].rotation.y+=this.variation.swish*free;
    const faceUp=this.hips.rotation.x>0;
    const rise=(faceUp?this.packDepth:this.chestDepth)-.17;
    brushRoot.position.set(-.061*flat,0,restZ*(1-flat)+(faceUp?0:.037)*flat+(faceUp?rise:-rise)*lie);
    if(this.saddleK>.001 && this.tail.length>1){
      // Fold long tails up beside the backrest. The paddle needs an extra
      // bend at its hinge to keep the tip clear of the rider behind it.
      const paddle=this.character==='beaver', curl=this.character==='squirrel';
      const pitch=curl?-.68:paddle?-2.7:this.character==='otter'?-2.46:-2.33;
      brushRoot.position.z+=this.saddleK*(curl?.074:.095);
      tailOrientation.setFromEuler(tailAngles.set(pitch,sway*.21,.14+(curl?.34:.22)*duck));
      brushRoot.quaternion.slerp(tailOrientation,this.saddleK);
      if(paddle)this.tail[1].rotation.x+=this.saddleK*1.34;
    }
    if(flat>.001){
      const curl=this.character==='squirrel';
      const sweep=curl?.89:this.tail.length===1?1.15:.02;
      tailOrientation.setFromEuler(tailAngles.set(sweep,-Math.PI/2-(faceUp?.063:.024),0));
      brushRoot.quaternion.slerp(tailOrientation,flat);
      for(let i=1;i<this.tail.length;i++){
        const joint=this.tail[i].rotation;
        joint.set(joint.x*(1-flat),joint.y*(1-flat),0);
      }
    }
    const afloat=this.swimK*(1-flat)*(1-this.saddleK);
    if(roll&&this.tail.length>1) {
      // The brush trails outside the shoulder arc, rather than passing
      // underneath the body. Restore its usual sway on the catching step.
      const pitch=this.character==='squirrel'?.12:-1.18;
      tailOrientation.setFromEuler(tailAngles.set(pitch,-.73*s.gait.travelSide,0));
      swimFrame.copy(this.hips.quaternion).invert().multiply(tailOrientation);
      brushRoot.quaternion.slerp(swimFrame,roll);
    }
    if((wall||pushOff||pullUp)&&this.tail.length>1){
      // Whip the brush wide of the wall. Acorn keeps the high curl and
      // twists it outboard while Timber fans the paddle on the push.
      const curl=this.character==='squirrel',paddle=this.character==='beaver';
      const yaw=-.43*wallBank+.12*wallBeat+.27*pushOff*s.gait.wallSide;
      const pitch=(curl?.39:-.76)-pullUp*.19-(paddle?.49:.18)*pushOff;
      tailOrientation.setFromEuler(tailAngles.set(pitch,yaw,curl?.34*wallBank:0));
      swimFrame.copy(this.hips.quaternion).invert().multiply(tailOrientation);
      brushRoot.quaternion.slerp(swimFrame,Math.max(wall,pushOff,pullUp));
    }
    const glide=smoothstep(.23,1.29,-this.hips.rotation.x);
    const stroke=s.gait.strokePhase+this.seed;
    if(afloat>.001&&this.tail.length>1){
      // Keep the authored brush in the wake as the hips pitch and roll.
      // Turn the squirrel's curl onto its side and ease the two paddle
      // sections in opposite directions to follow the water surface.
      const curl=this.character==='squirrel', paddle=this.character==='beaver';
      const trim=curl?.98:paddle?-.75:this.character==='otter'?-.83:-.82;
      const pitch=trim+.38*(1-glide)+.043*Math.sin(2*stroke-.68);
      const yaw=(this.character==='fox'?.26:curl?-.17:0)+rudder*.57;
      tailOrientation.setFromEuler(swimAngles.set(pitch,yaw,curl?1.19:0));
      swimFrame.copy(this.hips.quaternion).invert().multiply(tailOrientation);
      brushRoot.quaternion.slerp(swimFrame,afloat);
      this.tail[1].rotation.x+=afloat*(paddle?.72:this.character==='otter'?.31:0);
    }

    // The shoulder follows the body while the train keeps moving through a stop or turn.
    const lean = this.spine.rotation.x + this.hips.rotation.x;
    const want = -(mv*.16 + sk*.13 + acceleration*.07 + this.glide*.38)*free*Math.sqrt(shape.spring)-flat*.2-this.swimK*.36;
    const trail=Math.min(.23,this.trail.step(want,dt,heavy?7.5:10,.45,this.detail));
    const comp = -lean * .9 * (1-flat)*(1-roll);
    this.capePhase = (this.capePhase + dt*(3.8 + 1.7*mv + 1.8*sk)) % TAU;
    const phase = this.capePhase + this.seed;
    const folded=s.draggedBy?.carrying;
    const unlocked = this.capeFreedom = folded ? 0 : free*(1-this.climbK)*(1-this.liftK);
    // Nearby figures share a travelling gust across the map. Resolve the
    // crosswind into the wearer's local frame before exciting the cloth.
    const wind=clamp(LOOK.wind.value*LOOK.windOn.value,0,2.1);
    const gust=this.detail ? wind*(.54+.29*Math.sin(t*2.1-s.pos.x*.31-s.pos.z*.14)) : 0;
    this.fabric.target.set(
      clamp(-rate*.16-this.lateral*mv*.52-side*.32-dodge*s.gait.dodgeSide*.64-.49*wallBank+gust*Math.cos(s.yaw+.42)*.09,-1,1)*unlocked,
      clamp(cycle*.55+load*.43+this.air*.64-this.landBend,-1,1)*unlocked,
      clamp(mv*.68+sk*.32+acceleration*.31+this.glide*.38,-.22,1.2)*unlocked
    );
    this.fabric.step(dt,Math.sqrt(style.response/20));
    const flutter = this.capeFlutter = .26*Math.sqrt(wind)+.44*mv+.3*sk;
    const brush = Math.sin(s.walkPhase)*.039*strideWeight*unlocked;

    // Shorten the drape around a seat or carried body, and press it flat on a fall.
    const top=this.capeYoke, train=this.capeTrain;
    train.scale.y = folded?0.18:(1-0.59*this.saddleK-0.31*this.liftK-.52*roll) * Math.min(1.14,(shape.thigh+shape.shin)/0.84);
    top.scale.set(folded?0.63:1-0.32*this.saddleK,folded?0.58:1,1);
    top.rotation.set(-.62 - .24*this.saddleK + trail + comp + Math.sin(phase)*.009*unlocked, swing*.16, this.kit.capeRoll+swing*.2);
    train.rotation.set(.6 - trail*.2 + Math.sin(phase-.8)*flutter*.054*unlocked - .21*pushOff, swing*.22, swing*.21+brush-.4*wallBank);
    top.rotation.x+=((faceUp?.071:-.21)-top.rotation.x)*flat;
    train.rotation.x+=((faceUp?.09:.35)-train.rotation.x)*flat;
    if(roll){
      top.rotation.x+=(-.064-top.rotation.x)*roll;
      train.rotation.x+=(.38-train.rotation.x)*roll;
    }
    if(s.crouch&&s.gait.slide){
      const low=s.gait.slide;
      train.rotation.x-=low*.63;
      train.scale.y*=1-.26*low;
    }
    if(afloat>.001){
      // Under tow the cloth trails along the back. Let the hem respond
      // just after the shoulders rather than hanging straight below them.
      top.rotation.x+=afloat*(-.68+.25*glide+.027*Math.sin(stroke*2)-top.rotation.x);
      train.rotation.x+=afloat*(.42-.195*glide+.049*Math.sin(stroke*2-.82)-train.rotation.x);
      train.rotation.z-=afloat*.075*Math.sin(stroke-.56);
    }
    if(!this.lod&&(roll||s.gait.slide))this.fabric.floor(this.hips,this.spine,top,train);
    this.bendCape();
  }

  /** Apply an authored expression after the locomotion layer. The blink wins
   * if it closes farther than the expression. Trail the hips with the brush. */
  protected expressionBeat(lids:number,ear:number,tail:number) {
    if(!this.detail)return;
    if(lids>this.lids.scale.y && lids>.035) {
      this.lids.position.y=this.kit.eyeY+(1-lids)*this.kit.eyeHeight;
      this.lids.scale.y=lids;
      this.lids.visible=true;
    }
    for(let i=0;i<this.ears.length;i++){
      this.ears[i].rotation.x-=ear*(i?.87:1);
      this.ears[i].rotation.z+=ear*(i?.36:-.36);
    }
    this.tail[0].rotation.y+=tail*.37;
    this.tail[this.tail.length-1].rotation.y+=tail*.63;
  }

  // Shared affine spans fit both endpoints of the cloth curve, keeping the
  // trim and lining joined as the bend travels through their seam.
  private bendCape() {
    if(!this.lod){
      this.fabric.pose(this.capePhase+this.seed,this.capeFlutter,this.capeFreedom);
      return;
    }
    const spans = this.capeSpans.length;
    const drop = this.kit.capeDrop, scale = drop*this.capeFreedom;
    const phase = this.capePhase + this.seed, flutter = this.capeFlutter;
    let x=0, y=0, z=0;
    for(let i=0;i<spans;i++){
      const v=(i+1)/spans, bend=scale*v*v, wave=phase-3.9*v;
      const follow=i===0?this.fabric.middle.value:this.fabric.hem.value;
      const nextX=bend*(follow.x*.39+flutter*.058*Math.sin(wave+1.2));
      const nextZ=bend*(follow.z*.26+follow.y*.12+flutter*.088*Math.sin(wave));
      const nextY=Math.max(0,nextZ)*.21;
      const dx=(x-nextX)*spans/drop, dy=(y-nextY)*spans/drop, dz=(z-nextZ)*spans/drop;
      const start=-drop*i/spans;
      const span=this.capeSpans[i];
      span.matrix.set(1,dx,0,x-dx*start, 0,1+dy,0,y-dy*start, 0,dz,1,z-dz*start, 0,0,0,1);
      span.matrixWorldNeedsUpdate=true;
      x=nextX; y=nextY; z=nextZ;
    }
  }

  /** world height of the head pivot (the showcase frames its portraits on it) */
  headWorldY() { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(new THREE.Vector3()).y; }

  /** Hands-free review poses, applied after update. No changes to the simulation. */
  showcase(t: number, pose: 'neutral' | 'class') {
    const id = this.character, f = FIGURE[id], show = pose === 'class';
    const breath = Math.sin(t*f.breath+this.seed);
    this.gun.visible = false;
    const p=this.poise;
    this.spine.rotation.y = show ? p.chestYaw-p.hipYaw : 0;
    this.spine.rotation.z = show ? p.chestRoll-p.hipRoll+.018*breath : 0;
    this.head.rotation.set(-f.tilt*.5, 0, 0);
    if (!show && (id==='otter'||id==='beaver')) this.tail[0].rotation.y *= .67;
    const [left, right] = this.hand;
    const hang = .47*f.torso - f.arm - f.fore + .044;
    left.set(-f.shoulder-.043, hang, -.137);
    right.set(f.shoulder+.043, hang, -.137);
    let curl=0,brow=0;
    if (show) {
      // Look, gather, reach, hold, release. The leading hand breaks the
      // outline first. Let the other follow as the weight settles.
      const u=idleBeat(this.motionStyle,this.seed,t);
      const gather=smoothstep(.08,.33,u)-smoothstep(.33,.66,u);
      const reach=smoothstep(.31,.98,u)-smoothstep(1.56,2.38,u);
      const trail=smoothstep(.53,1.18,u)-smoothstep(1.73,2.58,u);
      const arc=4*reach*(1-reach);
      const turn=p.load*.093+this.lookAtYaw*.31;
      this.spine.rotation.x+=.052*trail-.067*gather;
      this.spine.rotation.y+=turn;
      curl=.16+.46*trail;
      switch (id) {
        case 'fox': // shade the eyes, then return to the field glasses
          right.set(.13+.12*arc+.047*reach,.29+.555*reach-.04*gather,-.265-.154*arc-.037*reach);
          brow=smoothstep(.67,1,reach);
          left.set(-.27-.045*arc,hang+.17*trail,-.156+.043*trail);
          this.head.rotation.set(.043+.063*reach,.13,-.052);
          this.spine.rotation.y-=.157;
          break;
        case 'badger': // roll one shoulder and bring a fist to the chest
          left.set(-.32-.049*trail,.093-.13*trail,-.13-.093*arc);
          right.set(.284-.175*reach,.046+.302*reach,-.238-.079*arc-.045*reach);
          this.head.rotation.set(.027-.087*reach,.17,.066);
          this.spine.rotation.y+=.19-.263*reach;
          curl=.72+.23*reach;
          break;
        case 'rabbit': // hitch up the satchel and check the strap
          left.set(-.204-.052*arc,.014+.132*trail,-.188-.107*trail);
          right.set(.142-.16*reach,.263+.127*reach-.055*gather,-.203-.068*arc);
          this.head.rotation.set(-.036-.169*reach,-.067,.096-.215*trail);
          this.spine.rotation.y-=.126;
          this.spine.rotation.z-=.084*reach;
          break;
        case 'otter': // lift the goggles from the outside of the cheek
          right.set(.234+.172*arc-.073*reach,.121+.72*reach,-.216-.106*arc+.129*reach);
          brow=smoothstep(.71,1,reach);
          left.set(-.235-.046*arc,.061-.104*trail,-.132-.076*trail);
          this.head.rotation.set(.012+.059*trail,.042,-.105);
          this.spine.rotation.y+=.182;
          break;
        case 'stag': // square the collar and release one strap
          left.set(-.163-.182*reach,.398-.439*reach,-.207-.143*arc+.075*reach);
          right.set(.152+.042*trail,.333+.079*trail,-.219-.053*trail);
          this.head.rotation.set(.064+.057*trail,.12,.028);
          this.spine.rotation.y-=.223;
          break;
        case 'owl': // lift a wing to listen
          left.set(-.052-.16*reach,.263-.182*reach,-.234-.115*arc);
          right.set(.205+.118*arc+.055*trail,.064+.42*trail,-.157-.168*trail);
          this.head.rotation.set(-.074+.104*trail,-.215,.083-.168*reach);
          this.spine.rotation.y+=.21;
          break;
        case 'squirrel': // spring forward with the opposite elbow high
          right.set(.212+.055*arc,.091-.087*trail,-.118+.207*trail);
          left.set(-.135-.088*arc,.168+.171*reach,-.211-.182*reach);
          this.head.rotation.set(.105+.089*reach,-.128,-.051);
          this.spine.rotation.y-=.219*reach;
          this.spine.rotation.x-=.204*reach;
          this.spine.rotation.z-=.056;
          break;
        case 'beaver': // open the folded arms one at a time
          this.tail[0].rotation.y -= .141;
          left.set(.153-.48*reach,.373-.302*reach+.063*arc,-.242-.196*arc+.059*reach);
          right.set(-.141+.396*trail,.225-.167*trail,-.285-.101*arc+.071*trail);
          this.head.rotation.set(.074-.097*trail,.098,.056);
          this.spine.rotation.y+=.181-.285*trail;
          break;
      }
      this.head.rotateY(this.lookAtYaw+.026*breath-turn-p.chestYaw*.63);
      this.head.rotateZ(this.variation.tilt*.54-p.chestRoll*.7);
      this.head.rotateX(this.variation.pitch-.046*trail);
      left.y+=.015*breath;
      right.y-=.012*breath;
      if(brow){
        // The head continues to turn during contact. Keep the fingers
        // on the visor or goggle rim instead of sweeping through the face.
        if(id==='fox')browTarget.set(.163,this.kit.eyeY+.031,-.164);
        else browTarget.set(.129,this.kit.eyeY+.064,-.117);
        right.lerp(browTarget.multiply(this.head.scale).applyQuaternion(this.head.quaternion)
          .add(this.head.position),brow);
      }
    }
    this.solveArms();
    for(let i=0;i<2;i++){
      this.paws[i].solve(this.armU[i],this.armL[i],this.gun,undefined,0,0,true);
      if(i&&id==='fox')this.paws[i].gesture('salute',brow);
      else if(show)this.paws[i].grasp(i||id==='badger'?curl:.32*curl);
    }
  }

  /**
   * Victory gesture, applied after update() (§13): chest out, chin up, the carbine held upright at the shoulder in
   * the right paw, the left fist planted on the hip, the tail raised and swishing. Confident rather than frantic.
   */
  cheer(t: number) {
    const breath = Math.sin(t * 1.4) * 0.015, lift = Math.max(0, Math.sin(t * 0.9)) * 0.03;
    this.spine.rotation.x += 0.09 + breath;
    this.gun.position.set(0.25, 0.68 + lift, -0.08);
    this.gun.rotation.set(Math.PI / 2 - 0.12, -0.25, -0.12);
    this.gun.updateMatrix();
    this.hand[1].set(0, -0.03, 0.02).applyMatrix4(this.gun.matrix);
    this.hand[0].set(-0.19, 0.06, -0.03);
    this.solveArms();
    this.head.rotation.x = -0.16; this.head.rotation.y = 0.18 + Math.sin(t * 0.7) * 0.08;
    this.tail[0].rotation.x -= this.character==='squirrel' ? .07 : .26;
    this.tail[0].rotation.y += Math.sin(t * 3) * 0.25;
  }
}
