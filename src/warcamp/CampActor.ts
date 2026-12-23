import {frontierRelease} from '../living/Traits';
import {campFox} from '../dev/FoxParts';
import {Ironwing,type TraversalPose} from './Ironwing';
import {CarriedGear} from './CarriedGear';
import { lab, living } from '../render/LivingWorld';
import * as THREE from 'three/webgpu';
import type { Vehicle } from '../sim/Vehicle';
import type { FactionId } from '../sim/Factions';
import { seatLayout } from '../render/SeatLayout';
import { campPaint } from './CampPaint';
import { LOOK } from '../render/Look';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import { cosmetic, type Look } from '../core/Career';
import { stitchStyle } from '../core/Stitches';
import { signature } from '../core/Celebrations';
import { CelebrationFlourish } from './CelebrationFlourish';
import { angleDiff, clamp, damp, lerp as lerpPose, smoothstep as ease } from '../core/math';
import { CharacterRig, type RigVariant } from '../render/creatures/CharacterRig';
import { ActorRoot } from '../render/ActorRoot';
import { distantWalk } from '../render/DistantGait';
import { solveLimb } from '../render/SoldierRig';
import { FIGURE } from '../render/creatures/Figure';
import { LibraryPose } from '../render/creatures/LibraryPose';
import { idleLoad } from '../render/creatures/MotionStyle';
import { speakingHead } from '../render/creatures/Faces';
import { characterLabel, characterMid } from '../render/creatures/Species';
import type { CharacterId } from '../render/creatures/Fox';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { Mantle, brushFur } from './Mantle';
import { campLoadout, type CampLoadout } from './CampLoadout';
import { costume } from './Costume';
import { paverHeight, solePaverHeight } from './AvenueGround';
import { loft, ring, shade } from '../render/creatures/Sculpt';
import { distantPad } from '../render/creatures/stitches/Distance';
import { partStyle, PatternCache } from '../render/creatures/stitches/Cache';
import { isSocialEmote, SOCIAL_EMOTES, SocialPose, type Emote } from './Emotes';

export type { Emote };

export type HomeActivity = 'sleep' | 'sit' | 'read' | 'browse';

export interface CampModel {
  species:string;
  frame:CharacterId;
  kit:RigVariant;
  distant:()=>{torso:THREE.BufferGeometry; leg:THREE.BufferGeometry; sleeves:THREE.BufferGeometry};
}

// Open one elbow as the weight settles over that boot. The wrist rests
// at a pouch or comes up toward a strap, leaving the other arm long.
// Lateral offset from shoulder, drop, forward reach (all in arm spans),
// then the outward elbow bias and the amount of finger curl.
const restArm:Record<CharacterId,readonly [number,number,number,number,number]>={
  fox:      [-.04,.61,.29,1.06,.57],
  badger:   [ .08,.57,.42,.71,.93],
  rabbit:   [-.21,.34,.46,.46,.74],
  otter:    [-.12,.56,.39,.86,.57],
  stag:     [-.24,.34,.45,.55,.87],
  owl:      [-.28,.31,.49,.68,.48],
  squirrel: [-.11,.44,.45,.97,.68],
  beaver:   [ .04,.60,.37,.98,.86],
};

const heroCloth = campPaint('cloth');
const face = campPaint('face');

/** The match rig provides locomotion, faces, cloth and tail physics. The
 * off-duty hand and seat poses stay entirely in the social scene. */
export class CampRig extends CharacterRig {
  mounted=false;
  strikeStart=-Infinity;
  blade=false;
  traversal?:TraversalPose;
  private wing?:Ironwing;
  ironwingView(camera:THREE.PerspectiveCamera,on:boolean){this.wing?.view(camera,on);}
  private faceWeight=0;
  private wallHeight=0;
  private wallReach=.36;
  private flight=0;
  private cycle=0;
  private over=0;
  private savedUpper=new THREE.Quaternion();
  private savedLower=new THREE.Quaternion();
  private savedBoot=new THREE.Quaternion();
  private moveTarget=new THREE.Vector3();
  private poseTraversal(dt:number,s:Soldier,reduced:boolean,hidden:boolean){
    const p=this.traversal,f=FIGURE[this.character];
    if((import.meta.env.DEV||frontierRelease)&&(p?.ready||p?.mode==='glide')){
      if(!this.wing){this.wing=new Ironwing();this.spine.add(this.wing.mount);}
    }
    this.flight=this.wing?.tick(dt,p?.mode==='glide',!!p?.ready,.47*f.torso,reduced,hidden,p?.bank,p?.lift,p?.mastery)??0;
    const on=p&&!p.scrambling&&(p.mode==='climb'||p.mode==='hang'||p.mode==='mantle');
    this.faceWeight=damp(this.faceWeight,on?1:0,on?24:17,dt);
    if(on){
      this.wallHeight=p.handY-s.pos.y;
      this.wallReach=p.wallDistance;
      this.cycle=p.mode==='climb'?Math.sin(2*Math.PI*p.progress):0;
      this.over=p.mode==='mantle'?ease(.04,.88,p.progress):0;
    }
    const wall=this.faceWeight,sky=this.flight,k=Math.max(wall,sky);
    if(k<.002)return;
    this.hips.position.x+=wall*this.cycle*.044+sky*(p?.bank??0)*.105;
    this.hips.position.y=lerpPose(this.hips.position.y,(f.thigh+f.shin)*(1.03-this.over*.19),wall);
    this.spine.rotation.x=lerpPose(this.spine.rotation.x,-.06-.44*this.over,wall);
    this.spine.rotation.x=lerpPose(this.spine.rotation.x,-.24,sky);
    this.head.rotation.z+=sky*(p?.bank??0)*.43;
    this.head.rotation.x+=wall*(.26-.48*this.over)+sky*.12;
    this.spine.rotation.y*=1-k;
    const height=f.thigh+f.shin,calf=f.shin-.04;
    for(let i=0;i<2;i++){
      const u=this.legU[i],l=this.legL[i],shoe=this.boot[i],side=i?1:-1;
      this.savedUpper.copy(u.quaternion);this.savedLower.copy(l.quaternion);this.savedBoot.copy(shoe.quaternion);
      const raised=clamp(.43-side*this.cycle*.37+(i?-.25:.44)*this.over,0,1);
      const v=this.moveTarget.set(side*(f.hip+.074),height*(.17+.37*raised),-.79*this.wallReach+.1*raised)
        .sub(this.hips.position).applyQuaternion(inverseHip.copy(this.hips.quaternion).invert());
      if(sky)v.lerp(this.target.set(side*(f.hip+.08),-.78*height,.35*height+side*.046),sky);
      seatPole.set(side*.78,.18,-1);
      solveLimb(u,l,v,f.thigh,calf,seatPole);
      shoe.quaternion.copy(this.hips.quaternion).multiply(u.quaternion).multiply(l.quaternion).invert();
      shoe.rotateX(-.28*wall-.73*sky);
      shoe.quaternion.slerp(this.savedBoot,1-k);
      u.quaternion.slerp(this.savedUpper,1-k);l.quaternion.slerp(this.savedLower,1-k);
      this.target.set(0,-.072,0).applyQuaternion(shoe.quaternion);
      this.target.y-=calf;shoe.position.lerp(this.target,k);
    }
  }
  override get outerCloak(){return this.mantle?.cloak??this.cloth;}
  private gesture = 0;
  private sitting = 0;
  private nod = 0;
  private readonly posedFeet=[0,1].map(()=>({planted:false,world:new THREE.Vector3(),normal:new THREE.Vector3(0,1,0)}));
  private readonly social = new SocialPose();
  private flourish?:CelebrationFlourish;
  private posed=false;
  private working = 0;
  private reading = false;
  private activity?:HomeActivity;
  get freeStanding() { return !this.activity && !this.quiet; }
  private book?:THREE.Mesh;
  private held?:THREE.Mesh;
  private snacking = false;
  private serving?:{item:THREE.Mesh;start:number};
  private target = new THREE.Vector3();
  private readonly lastHands = [new THREE.Vector3(),new THREE.Vector3()];
  private hasHands = false;
  private armBalance=0;
  private armJog=0;
  private contact: THREE.Mesh[]=[];
  private shadows:THREE.Mesh[]=[];
  private mantle?: Mantle;
  private cloth?: THREE.Object3D;
  private brush?: THREE.Object3D;
  private yaw = 0;
  private dye?:number[];
  private level=0;
  voiceActive=false;
  private readonly speaking?:THREE.BufferGeometry;
  private ornament?:THREE.Mesh;
  // Use the whole boot before the ankle and articulated toe are split.
  readonly pavingHeight=(x:number,z:number,yaw:number)=>
    solePaverHeight(x,z,yaw,this.level?this.boot[0].geometry:this.kit.boot);
  private capEars:{ear:THREE.Object3D,rest:THREE.Vector3,height:number}[]=[];
  constructor(s:Soldier,look:Look|null,hero:boolean,preview=false,model?:Omit<CampModel,'distant'>,faction:FactionId='nwc', allowRivet=hero||s.name==='Rivet') {
    // Residents keep a single recolourable coat and their own prop joints.
    super(s,look,faction,false,model?.frame,model?.kit,false,allowRivet);
    if(lab && hero)this.livingHero=true;
    this.offDuty=true;
    if(!model||model.species===this.character){
      this.speaking=speakingHead(this.character,this.head.geometry);
      this.head.geometry=this.speaking;
      this.head.updateMorphTargets();
    }
    if(model?.species==='lion')this.motionStyle='lion';
    // Locate the existing bones by their shared cached pieces. The
    // battlefield rig keeps ownership of the animation and LOD changes.
    const kit=this.kit;
    this.cloth=this.spine.children.find(m=>(m as THREE.Mesh).geometry===kit.cape[0]);
    this.brush=this.hips.children.find(m=>(m as THREE.Mesh).geometry===kit.tail[0]);
    if(!hero && this.character==='fox')for(const ear of this.head.children) {
      if(ear instanceof THREE.Mesh && kit.ears.includes(ear.geometry))
        this.capEars.push({ear,rest:ear.position.clone(),height:ear.scale.y});
    }
    const undead=look?.helmet==='dawnwoken'||look?.helmet==='graveking';
    if(hero && this.character==='fox') {
      if(!undead&&(!s.captain||s.captain.coat==='natural'&&(!s.captain.secondary||s.captain.secondary==='natural')))this.head.add(new THREE.Mesh(brushFur(),sharedMat));
      this.stance=.089;
    }
    if(hero && this.character==='fox' && this.cloth && !undead && (!look ||
      look.pack==='standard'&&!stitchStyle(look.cape)&&look.cape!=='tidekeeper'&&look.cape!=='dawnfire')) {
      this.cloth.visible=false;
      this.mantle=new Mantle(this.spine,look,this.brush,s.captain);
    }
    this.dye = look&&!stitchStyle(look.uniform) ? cosmetic('uniform',look.uniform).colors : undefined;
    this.dress();
    if(hero&&!preview)this.root.traverse(o=>{
      if(o instanceof THREE.Mesh && o.material===sharedMat)o.material=heroCloth;
    });
    if(!preview && !undead)this.head.traverse(o=>{
      if(o instanceof THREE.Mesh)o.material=face;
    });
    if(hero && !preview) {
      this.addFootprints();
      for(let i=0;i<2;i++) {
        const shade = new THREE.Mesh(projection,groundShade);
        shade.name='Sun projection';
        this.shadows.push(shade);
        this.root.add(shade);
      }
    }
  }
  /** Props are authored around the midpoint of the grip. Both palms and
   * the shared item inherit the same spine transform through a turn. */
  hold(item:THREE.Mesh, snack=false, start?:number) {
    if(snack) {
      this.snacking=true;
      this.serving=start===undefined?undefined:{item,start};
      item.position.y=-FIGURE[this.character].fore-.042;
      this.armL[1].add(item);
    } else {
      this.held=item;
      this.spine.add(item);
    }
  }
  releaseGrip(item:THREE.Mesh){
    if(this.held!==item)return;
    item.removeFromParent();this.held=undefined;
  }
  finishSnack(item:THREE.Mesh) {
    if(item.parent!==this.armL[1])return;
    item.removeFromParent();
    this.snacking=false;
    this.serving=undefined;
  }
  costume(role:string) {
    if(this.ornament) {
      this.ornament.removeFromParent();
      release(this.ornament);
      this.ornament=undefined;
    }
    const piece=costume(role,this.character);
    // Ears poke through the cap and keep the rig's independent flicks.
    // Raise their sockets clear of the brim even when seen from below.
    for(const {ear,rest,height} of this.capEars) {
      ear.position.copy(rest);
      ear.scale.y=height;
      if(piece?.onHead) {
        ear.position.y+=.048;
        ear.position.z-=.024;
        ear.scale.y*=1.1;
      }
    }
    if(!piece)return;
    const mesh=this.ornament=new THREE.Mesh(piece.geometry,sharedMat);
    mesh.name=role;
    (piece.onHead?this.head:this.spine).add(mesh);
  }
  private portraitContact=false;
  enablePortraitContact(){
    this.portraitContact=true;
    if(!this.contact.length)this.addFootprints();
  }
  private addFootprints() {
    for(let i=0;i<2;i++) {
      const pad = new THREE.Mesh(footprint,contactShade);
      pad.name='Boot contact';
      pad.userData.inkContact='baked';
      this.contact.push(pad);
      this.root.add(pad);
    }
  }
  private dress(){
    if (!this.dye) return;
    // Some signature uniforms use different cloth colours from the
    // generic battle kit. Preserve their species trim and fur.
    const id=this.character, member=characterLabel(id);
    const main='look' in member?member.look.sig[0]:member.sig[0];
    const shirt=id==='owl'?0xb4855e:id==='squirrel'?0x995632:id==='fox'?0x673727:main;
    const hem=id==='owl'?0xdabc95:id==='stag'||id==='squirrel'?0x8a5a36:main;
    const body=this.spine.children[0] as THREE.Mesh;
    if(!['fox','squirrel','stag'].includes(id))body.geometry=tint(body.geometry,id==='owl'?0xc49867:main,this.dye[0]);
    for(let i=0;i<2;i++) {
      this.armU[i].geometry=tint(this.armU[i].geometry,shirt,this.dye[0]);
      this.legU[i].geometry=tint(this.legU[i].geometry,hem,this.dye[1]);
    }
  }
  override setLod(level:0|1) {
    if(this.level===level)return;
    this.level=level;
    super.setLod(level);
    if(this.speaking&&!level){
      this.head.geometry=this.speaking;
      this.head.updateMorphTargets();
    }
    this.dress();
  }
  preview(t:number,dt:number,reduced:boolean) {
    this.showcase(t,'class');
    this.mantle?.animate(dt,{lean:this.spine.rotation.x,reduced});
  }
  wearLoadout(weapons:CampLoadout,enabled:boolean) {
    if(enabled && !this.mounted && !(this.traversal?.mastery&&this.traversal.mode!=='walk'&&this.traversal.mode!=='fall') && this.sitting<.05 && (!this.activity||this.activity==='browse'))this.showLoadout(...weapons);
    else this.hideLoadout();
  }
  dispose(){
    this.wing?.dispose();
    this.mantle?.dispose();
    this.disposeCape();
  }
  driving(dt: number, reduced: boolean) {
    this.hideLoadout();
    if(this.flourish)this.flourish.visible=false;
    this.hasHands = false;
    this.sitting=0;
    this.posed=false;
    for (const shade of this.contact) shade.visible=false;
    for (const shade of this.shadows) shade.visible=false;
    this.mantle?.animate(dt,{lean:this.spine.rotation.x,seated:1,reduced});
  }
  /** Apartment activities borrow the hero rig. Enter on a settled frame, and
   * clear the wrist and seat smoothing before releasing control to the walk. */
  atHome(activity?:HomeActivity,book?:THREE.Mesh) {
    this.book?.removeFromParent();
    this.book=book;
    if(book)this.spine.add(book);
    this.activity=activity;
    this.hasHands=false;
    this.sitting=Number(activity==='sit'||activity==='read');
    this.working=Number(!!book);
    this.reading=!!book;
    if(this.mantle)this.mantle.cloak.visible=activity!=='sleep';
    else if(this.cloth)this.cloth.visible=activity!=='sleep';
  }
  /** The bed's headboard is along local +Z in the character's frame. Turn
   * the pelvis onto the quilt, lift the neck on the pillow and ease one knee.
   * The tail curls alongside the legs instead of penetrating the mattress. */
  private sleep(t:number,reduced:boolean,glance:number) {
    const f=FIGURE[this.character];
    const breath=reduced?0:Math.sin(t*1.36);
    this.hips.position.set(0,.167,.02);
    this.hips.rotation.set(Math.PI/2,0,0);
    this.spine.rotation.set(-.13-.015*breath,.024,0);
    this.head.rotation.set(-.23,.46*Math.sin(glance),.035);
    this.expressionBeat(1,.24,0);
    if(this.brush){
      this.brush.position.set(-.065,0,.024);
      const sweep=this.character==='squirrel'?1.5:this.kit.tail.length===1?1.15:.45;
      this.brush.rotation.set(sweep,-Math.PI/2,0);
    }
    for(let i=0;i<2;i++) {
      const side=i?1:-1;
      const bend=i?.32:.13;
      this.legU[i].rotation.set(bend,0,side*.078);
      this.legL[i].rotation.set(-bend*2-.076,0,0);
      const shoe=this.boot[i];
      shoe.rotation.set(bend-.04,-side*.32,0);
      shoe.position.set(0,-.072,0).applyQuaternion(shoe.quaternion);
      shoe.position.y-=f.shin-.04;
    }
  }
  /** Report the posed ankles without overwriting the gait's persistent locks. */
  get contacts():Array<{planted:boolean;world:THREE.Vector3;normal:THREE.Vector3}> {
    if(this.sitting<=.001 && !this.posed)return this.support;
    this.root.updateWorldMatrix(true,false);
    for(let i=0;i<2;i++)this.posedFeet[i].world.copy(this.foot[i]).applyMatrix4(this.root.matrixWorld);
    return this.posedFeet;
  }
  /** A dance step or seat changes the hip after the standing solve. Recompute
   * both leg segments so the supporting sole stays on its patch of ground. */
  private poseFoot(i:number,s:Soldier,bench:boolean,ground:(x:number,z:number)=>number) {
    const f=FIGURE[this.character],side=i?1:-1,height=f.thigh+f.shin;
    const foot=this.foot[i], contact=this.posedFeet[i], support=this.support[i];
    seatRotation.copy(support.rotation);
    contact.normal.copy(support.normal);
    const lift=this.social.dance*ease(.22,1,-side*this.social.sway);
    const step=Math.max(0,side*this.social.step);
    contact.planted=support.planted && lift+step+this.social.lift<.001;
    foot.x+=side*height*(.055*lift+.046*step);
    foot.y+=height*(.18*lift+.24*step)+this.social.lift;
    foot.z-=height*(.16*lift+this.social.stride*step);
    if(lift>0&&this.performance?.key==='Dance_Loop'&&this.social.dance>0){
      const leg=this.performance.sides[i].ankle;
      const raised=ease(.015,.14,leg.y+.81)*this.social.dance;
      foot.y=Math.max(foot.y,(leg.y+.81)*height*raised);
      foot.z+=(leg.z*height-foot.z)*raised;
      if(raised>.01)contact.planted=false;
    }
    if(step)seatRotation.multiply(stepTurn.setFromAxisAngle(stepAxis,step*(this.social.stride-.12)));
    if(this.sitting>.001) {
      const x=side*(f.hip+(this.mounted?.235:.029)),z=-(this.mounted?.27:bench?.49:.73)*height;
      const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
      const floor=ground(s.pos.x+c*x+sn*z,s.pos.z+c*z-sn*x)-s.pos.y;
      const nominal=bench?-.46:0;
      // Ignore the bench top when probing directly in front of its edge.
      const y=Math.abs(floor-nominal)<.13?floor:nominal;
      const phase=ease(i?.34:0,i?.95:.83,this.sitting);
      contact.planted=phase===1;
      foot.lerp(this.target.set(x,y,z),phase);
      foot.y+=.21*phase*(1-phase);
      seatRotation.slerp(flatSole,phase);
    }
    const shoe=this.boot[i],upper=this.legU[i],lower=this.legL[i];
    const calf=f.shin+.032-.072;
    this.target.set(0,.072,0).applyQuaternion(seatRotation).add(foot)
      .sub(this.hips.position).applyQuaternion(inverseHip.copy(this.hips.quaternion).invert());
    seatPole.set(side*(.15+.19*this.sitting),.1+(bench?.12:.83)*this.sitting,-1);
    solveLimb(upper,lower,this.target,f.thigh,calf,seatPole);
    shoe.quaternion.copy(this.hips.quaternion).multiply(upper.quaternion).multiply(lower.quaternion)
      .invert().multiply(seatRotation);
    shoe.position.set(0,-.072,0).applyQuaternion(shoe.quaternion);
    shoe.position.y-=calf;
  }
  relax(s: Soldier, t: number, dt: number, move: number, action: Emote, reduced:boolean,
    bench:boolean, ground:(x:number,z:number)=>number, age=t,glance=0,register=false,hiddenCloak=false) {
    const f = FIGURE[this.character];
    this.gun.visible = false;
    const clip=reduced||s.swimming||this.swimK>0?undefined:signature(action);
    if(clip&&!this.flourish)this.root.add(this.flourish=new CelebrationFlourish(this.character));
    this.flourish?.play(clip?age/clip.duration:0);
    this.posed=false;
    if(s.swimming||this.swimK>0){
      if(this.wing)this.wing.mount.visible=false;
      this.faceWeight=this.flight=0;
      if(this.held)this.held.visible=false;
      this.hasHands=false;
      if(this.mantle)this.mantle.animate(dt,{move,lean:this.spine.rotation.x,reduced,hidden:hiddenCloak});
      else this.bendCape();
      return;
    }
    const sleeping=this.activity==='sleep';
    const sitting = action === 'sit' && !sleeping && this.activity!=='browse', carrying=action==='carry';
    const working=action==='study'||action==='tinker'||!!this.book;
    if(working)this.reading=action==='study'||!!this.book;
    this.working=damp(this.working,Number(working),10,dt);
    // Allow the raised paws to come down before the hips reach the seat.
    // Recover more quickly when the player starts moving.
    this.sitting = damp(this.sitting, Number(sitting), sitting?5.5:10, dt);
    this.gesture = damp(this.gesture, Number(!sitting && action !== 'idle'), 16, dt);
    const pose=this.social;
    pose.update(this.character,action,age,dt,reduced,this.motionStyle);
    this.spine.rotation.x+=pose.lean;
    this.spine.rotation.y+=pose.twist;
    this.spine.rotation.z+=pose.roll;
    this.head.rotation.x+=pose.nod-.32*this.working;
    this.head.rotation.z+=pose.tilt-pose.roll*.58;
    this.head.rotateY(pose.gaze);
    this.expressionBeat(pose.lids,pose.ear,pose.tail);
    if(this.speaking&&!this.level){
      const jaw=this.voiceActive&&!sleeping?(reduced?.15:.24+.12*Math.sin(t*23)+.06*Math.sin(t*41)):0;
      this.rivet?.update(sleeping,pose.jaw)
      this.head.morphTargetInfluences![0]=Math.max(pose.jaw,jaw);
      if(jaw&&!reduced)this.head.rotation.x+=jaw*.055;
    }
    // Lower the hips on a wind-up without moving either boot. Walking
    // interruptions hand control of the legs back to the stride immediately.
    if(!s.airborne&&move<=.01){
      const height=f.thigh+f.shin;
      this.posed=pose.settle+Math.abs(pose.step)+pose.lift>.001;
      if(this.posed){
        // Transfer weight over the supporting foot. A hop moves the hip
        // and both soles together, preserving the leg lengths in flight.
        this.hips.position.x-=.14*height*pose.step;
        this.hips.position.y+=pose.lift-height*(pose.settle+.061*Math.abs(pose.step));
      }
    }
    if(pose.dance>.001) {
      this.posed=true;
      const weight=pose.dance*(f.thigh+f.shin);
      this.hips.position.x+=.12*weight*pose.sway;
      this.hips.position.y-=weight*(.13-.09*pose.sway*pose.sway);
    }
    const beat=reduced?0:Math.sin(t*5+s.id);
    this.nod=damp(this.nod,(action==='listen'?.078:action==='talk'?.04:0)*beat,15,dt);
    this.head.rotateX(this.nod);
    const snack=this.serving?Math.max(0,t-this.serving.start)%4:(t+s.id*1.73)%8;
    const bite=this.snacking&&!reduced ? ease(.4,1.18,snack)*(1-ease(1.67,2.5,snack))*this.sitting : 0;
    this.head.rotation.x-=bite*(.14+.022*Math.sin(14*t));
    this.hips.position.y *= 1 - (bench?.85:.76) * this.sitting;
    this.spine.rotation.x -= .14 * this.sitting;
    // On a grade the feet stay loaded. Retain ordinary gait and contact IK
    // and lean into the slope instead of hanging from invisible rock holds.
    if(this.traversal?.scrambling){
      this.spine.rotation.x-=.31;
      this.head.rotation.x+=.18;
    }
    if(sleeping)this.sleep(t,reduced,glance);
    if(this.book){
      this.spine.rotation.x=sitting?-.108:-.054;
      this.head.rotation.set(-.44,reduced?0:.061*Math.sin(t*1.95),-.028);
    }
    const wind = reduced ? 0 : Math.sin(t*2.4+s.id)*.05 + Math.sin(t*3.7)*.028;
    const turn=s.gait.active?s.gait.turnRate:angleDiff(this.yaw,s.yaw)/Math.max(dt,.001);
    this.yaw=s.yaw;
    if(!sleeping && this.brush && this.character==='fox') {
      this.brush.rotation.y += .193+wind+.25*move+.43*this.sitting;
      this.brush.rotation.x -= .204+.43*this.sitting;
    }
    if(this.mantle) {
      this.mantle.animate(dt,{
        hidden:hiddenCloak,
        breeze: lab ? living.windAt(s.pos.x,s.pos.z)*living.cape*Math.cos(s.yaw+.245) : 0,
        move:move*(.57+.43*this.sprintK), turn:turn*.24, lean:this.spine.rotation.x,
        seated:this.sitting, reduced, lateral:this.lateral*move,
        stride:Math.cos(2*s.walkPhase)*move*(1-this.air),
        lift:-s.gait.vy*.18*this.air-this.landBend*.75+(this.traversal?.lift??0)*.12,
        acceleration:s.gait.accelForward/24,
      });
    } else if(this.cloth) {
      this.cloth.rotation.z += wind;
      this.cloth.scale.y *= 1-.42*this.sitting;
      this.bendCape();
    }
    if(bench && !this.contact.length)this.addFootprints();
    const sun=LOOK.sunDir.value;
    let cast=0;
    if(this.shadows.length && !s.airborne && !sitting && !sleeping && sun.y>.01) {
      const daylight = Math.min(1,sun.y*6) * LOOK.sunVis.value * (1-LOOK.night.value);
      const horizontal = Math.hypot(sun.x,sun.z);
      cast = Math.min(2.2,horizontal / sun.y);
      if(daylight<.03 || horizontal<.01)cast=0;
      // A long, flat shadow would hang in the air over the stairs.
      if(cast>0) {
        const {x,y,z}=s.pos, dx=sun.x*cast/horizontal, dz=sun.z*cast/horizontal;
        const delta=Math.max(Math.abs(y-ground(x-dx,z-dz)),Math.abs(y-ground(x-dx*.5,z-dz*.5)));
        groundShade.opacity=.53*daylight*Math.min(1,Math.max(0,1.25-delta*10));
        if(!groundShade.opacity)cast=0;
      }
    }
    if(this.traversal||this.wing||this.faceWeight>.002)this.poseTraversal(dt,s,reduced,hiddenCloak);
    const span=f.arm+f.fore, shoulder=.47*f.torso;
    // A dispatch unfolds from the belt. Adjust the grip to each actor's
    // reach, including the small owl, and rotate the gear between both paws.
    const work=this.working;
    const handSpan=this.held?.userData.grasp as number|undefined;
    const liftIn=carrying&&handSpan&&!reduced?1-ease(0,.23,age):0;
    const gripY=shoulder-.21*liftIn-span*(this.book?.184:carrying?.42:.65-(this.reading?.56:.41)*work);
    const gripZ=-span*(this.book?.79:carrying?.768:.32+.414*work);
    const roll=!carrying&&!this.reading&&!reduced ? Math.sin(7*t+s.id)*.33*work : 0;
    const size=carrying?1:.39+.61*work;
    if(this.book)this.book.position.set(0,gripY,gripZ);
    if(this.held) {
      this.held.visible=carrying||work>.07;
      this.held.position.set(0,gripY,gripZ);
      this.held.rotation.z=roll;
      this.held.scale.setScalar(size);
    }
    const occupied=Math.max(this.sitting,this.gesture,work);
    const follow=1-Math.exp(-(42-19*occupied)*dt), maxStep=span*dt*(9.5-3.2*occupied);
    // Build the wrist arc from a swinging upper arm and a trailing forearm.
    // Elbows open as the hand passes the hip, then fold on the way forward.
    // This keeps the idle, social and airborne poses on the same IK path.
    const step=Math.max(move,this.stepWeight*.85)*(1-this.sitting);
    // The wrist is speed limited. Let the elbow and collar release over
    // several frames as well, even if a sprint starts or stops in one tick.
    const free=(1-occupied)*(1-this.air)*(1-s.gait.dodge)*(1-s.gait.slide);
    const load=this.poise.load*free,pace=ease(1.85,4.85,s.gait.speed);
    const balance=this.armBalance=this.hasHands?damp(this.armBalance,load,15,dt):load;
    this.armJog=this.hasHands?damp(this.armJog,pace,19,dt):pace;
    const jog=this.armJog*step;
    const run=this.sprintK;
    const forward=s.gait.active?this.travelForward:1;
    const light=(f.spring-1)*.5;
    const turnLean=reduced?0:Math.tanh(turn*.25);
    const rest=reduced?0:Math.sin(t*f.breath*.83+s.id)*(1-step);
    const timing=s.walkPhase-.045+.08*jog;
    const pendulum=Math.cos(timing),returning=Math.sin(timing);
    const sideStep=Math.abs(this.lateral)*step;
    const motion=step*(.419+.31*jog+.117*run+light*.12);
    const [out,drop,reach,flare,curl]=restArm[this.character];
    let library=this.motionPose;
    let weight=0;
    if(!reduced&&!sleeping&&!carrying&&!this.book&&!this.serving&&!register&&work<.01){
      if(action==='idle')weight=this.motionWeight*(1-occupied)*(1-.88*Math.abs(balance)*(1-this.crouchTrack))*(1-this.kneeDrive);
      else if(action==='talk'||action==='dance'||sitting||this.sitting>.01){
        library=this.performance??=new LibraryPose();
        const key=sitting?(age<1.3?'Sitting_Enter':'Sitting_Idle_Loop'):this.sitting>.01?'Sitting_Exit':
          action==='talk'?'Idle_Talking_Loop':'Dance_Loop';
        library.read(key,key==='Sitting_Idle_Loop'?age-1.3:age,dt);
        weight=sitting||key==='Sitting_Exit'?this.sitting:this.gesture;
        this.spine.quaternion.rotateTowards(inverseHip.copy(this.hips.quaternion).invert().multiply(library.chest),.09*weight);
      }
    }
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1, hand = this.hand[i];
      const folded=ease(.04,.8,sign*balance),loose=ease(.04,.8,-sign*balance);
      const swing=sign*(pendulum*(1+.14*returning*returning)+sign*.052*returning)*forward;
      const trail=sign*returning*forward;
      // The collar leads the arm through the passing pose. Keep the
      // sleeve on the actual clavicle arc and carry its lift to the wrist.
      const upper=this.armU[i],bone=this.upperBody.clavicles[i];
      const radius=f.shoulder-Math.abs(bone.position.x);
      const protract=span*(.031*loose-.025*folded-(.029+.026*jog)*step*free*swing);
      const lift=span*(.024*folded-.013*loose+free*step*(.017*jog-.025*trail));
      bone.rotation.set(0,sign*protract/radius,sign*lift/radius,'YXZ');
      upper.position.set(sign*radius,0,0).applyQuaternion(bone.quaternion)
        .add(bone.position).applyQuaternion(this.upperBody.chest.quaternion).add(this.upperBody.chest.position);
      upper.position.y+=span*pose.crane;
      const angle=-.19-.21*jog+rest*.034-motion*(swing-.11*trail)
        -.13*sign*turnLean-.10*s.gait.brake;
      const bend=.68+.13*step+.60*jog+.13*run+light*.21*step
        +step*(.15*trail-.22*swing)+.12*sideStep;
      const fore=angle+bend;
      const width=.104+.063*step+.05*turnLean*sign+.13*sideStep+.089*loose
        +.042*step*returning*returning+.019*rest*sign;
      hand.set(sign*(f.shoulder+span*width)-.07*span*this.lateral*pendulum*step,
        shoulder+lift-f.arm*Math.cos(angle)-f.fore*Math.cos(fore),
        -protract-f.arm*Math.sin(angle)-f.fore*Math.sin(fore));
      if(folded){
        // Pass around the belt pouches on the way to and from the chest.
        const arc=span*folded*(1-folded);
        hand.lerp(this.target.set(sign*(f.shoulder+span*out),
          shoulder-span*(drop-.014*rest),-span*reach),folded);
        hand.x+=sign*.24*arc;
        hand.z-=.38*arc;
      }
      if(action==='idle') {
        // Free hands drive opposite the rising knee, open for balance on
        // descent, then sweep past the waist as the knees absorb the drop.
        const g=s.gait;
        if(this.air>.001) {
          const pump=sign===g.airLead ? -this.kneeDrive : this.kneeDrive;
          hand.lerp(this.target.set(sign*(f.shoulder+span*(.72-.46*this.kneeDrive-.1*pump)),
            shoulder-span*(.42-(pump>0?.54:.22)*pump),span*(-.097-.685*pump)),this.air);
          if(this.glide)hand.lerp(this.target.set(sign*(f.shoulder+.88*span),
            shoulder-.145*span,.19*span),this.glide);
          if(g.dive)hand.lerp(this.target.set(sign*(f.shoulder+.23*span),
            shoulder-.52*span,.49*span),g.dive);
        }
        if(this.landBend>.001) {
          hand.lerp(this.target.set(sign*(f.shoulder+.25*span),shoulder-.68*span,.43*span),this.landBend);
        }
        if(g.mode==='slide')hand.lerp(this.target.set(sign*(f.shoulder+.54*span),
          shoulder-.4*span,.47*span),g.slide);
        if(g.dodge>0) {
          const front=sign*g.dodgeSide;
          const pump=sign*g.dodgeForward*(1-2*g.dodgePhase);
          hand.lerp(this.target.set(sign*(f.shoulder+span*(.4-.31*front)),
            shoulder-span*(.41-.13*front),span*(-.19-.46*front-.54*pump)),g.dodge);
        }
      }
      if(this.sitting>.001 || this.posed)this.poseFoot(i,s,bench,ground);
      if (this.sitting > .001) {
        if(this.serving){
          // A dining chair has a table at elbow height. Rest the paw
          // just above the runner, with the cup clear of the plate.
          hand.lerp(this.target.set(sign*.19,i?.416:.345,-span*.68),this.sitting);
        }else if(this.mounted)hand.lerp(this.target.set(sign*.245,.35,-.44),this.sitting);
        else hand.lerp(this.target.set(sign * .16, bench?.045:.24, bench?-.28:-.38), this.sitting);
        if(i&&bite>0) {
          this.target.set(.048,.061,-.194).multiply(this.head.scale)
            .applyQuaternion(this.head.quaternion).add(this.head.position);
          hand.lerp(this.target,bite);
        }
      }
      const influence=pose.hands===2 || (i && pose.hands===1) ? this.gesture*pose.weight : 0;
      if (influence>0) {
        // Follow the actual brow as the head tilts into the paw. Keep clear
        // of the eye and the long muzzle on the stag and the fox.
        if(i&&pose.browContact>0){
          if(pose.rightGesture==='salute')this.target.set(.163,this.kit.eyeY+.019,-.145);
          else this.target.set(.091,this.kit.eyeY+.023,-.158);
          this.target.multiply(this.head.scale).applyQuaternion(this.head.quaternion).add(this.head.position);
          pose.right.lerp(this.target,pose.browContact);
        }
        hand.lerp(i?pose.right:pose.left,influence);
      } else if(i&&action==='talk') {
        hand.lerp(this.target.set(f.shoulder+.094,shoulder-.123+beat*.067,-span*.69),this.gesture);
      }
      if(carrying||work>.005) {
        const side=sign*size*(carrying?(handSpan??.311):this.reading?.19:.13);
        this.target.set(side*Math.cos(roll),gripY+side*Math.sin(roll),gripZ);
        hand.lerp(this.target,carrying?1:ease(.015,.47,work));
      }
      if(sleeping)hand.set(sign*.058,shoulder-span*(i?.61:.43),-this.chestDepth-.046);
      // All changes, including a greeting that interrupts work or a sit,
      // pass through one wrist trajectory. In a firm grasp transfer control
      // to the moving socket so the gear cannot drift away from the hands.
      // The elbow follows the shift of weight. The wrist lags slightly
      // and the fingers close as the hand settles near the belt.
      const idle=register&&!reduced;
      const settle=idle?.5+.5*Math.sin(t*.89+i*3.4+.24*Math.sin(t*1.31)):0;
      if(idle){
        hand.x+=sign*span*(.025+.038*Math.sin(t*.89+i*3.4-.55));
        hand.y+=span*(.089*settle+.014*rest);
        hand.z-=span*(.094*settle+.03*Math.sin(t*1.44+i));
      }
      const source=library.sides[i];
      if(weight){
        source.reach(hand,upper.position,f.arm,f.fore,weight,action==='idle'?.048:0);
        if(library.key==='Sprint_Loop'){
          // Expand the mannequin's short pumping arc past the belt pouches.
          const arc=clamp((source.upper.z-.13)*4,-1,1);
          hand.z+=weight*span*(.27+.43*arc);
          hand.x-=weight*span*.08*sign;
        }
        if(action==='idle'){
          hand.x=sign*clamp(sign*hand.x,f.shoulder+.046,f.shoulder+.32*span);
          hand.y=Math.min(hand.y,shoulder-.24*span);
        }
      }
      // Wall sockets live in actor space. Undo the animated hips and chest
      // before sending their targets through the same elbow solve as carrying.
      const climb=this.faceWeight*(1-ease(.58,1,this.over)),glide=this.flight;
      if(climb>.002){
        const reach=this.moveTarget.set(sign*(f.shoulder+.044),
          Math.max(.66,this.wallHeight-.056)+sign*.136*this.cycle,
          -.98*this.wallReach+.054-.052*this.over);
        reach.sub(this.hips.position).applyQuaternion(inverseHip.copy(this.hips.quaternion).invert());
        reach.sub(this.spine.position).applyQuaternion(inverseHip.copy(this.spine.quaternion).invert());
        hand.lerp(reach,climb);
      }
      if(glide>.002)hand.lerp(this.moveTarget.set(sign*.31,shoulder+.143,-.215),glide);
      // Solve the shared expedition strike in the same wrist space as the grips.
      const phase=(t-this.strikeStart)/.31;
      if(phase>=0&&phase<1&&!this.mounted){
        const arc=Math.sin(Math.PI*phase);
        if(this.blade){
          if(i)hand.lerp(this.moveTarget.set(.46-.69*phase,shoulder+.23-.53*phase,-.63),arc);
        }else hand.lerp(this.moveTarget.set(sign*.14,shoulder-.075,(i?-.32:-.58)+(reduced?0:.09*arc)),Math.min(1,arc*3));
      }
      const last=this.lastHands[i];
      if(this.hasHands) {
        const delta=this.target.subVectors(hand,last);
        const lock=carrying||sleeping?1:ease(.42,.72,work);
        const amount=Math.min(follow+(1-follow)*lock,maxStep/Math.max(1e-6,delta.length()));
        hand.copy(last).addScaledVector(delta,amount);
      }
      const offset=this.target.subVectors(hand,upper.position);
      offset.clampLength((.54-.32*occupied)*span,(.96+.029*occupied-.06*step)*span);
      hand.copy(upper.position).add(offset);
      last.copy(hand);
      // A fixed elbow pole can flip the sleeve when a hand sweeps behind
      // the hips. Gradually point it outward as the arm is raised.
      if(climb>.3||glide>.3)this.target.set(sign*.67,-.72,.28);
      else if(sleeping)this.target.set(sign*.65,-.37,.44);
      else this.target.set(sign*(span*(.22+flare*folded+.13*jog*free)+.24*occupied),
        offset.z-.24*occupied,-offset.y*(1-occupied)+.13*occupied);
      solveLimb(upper,this.armL[i],hand,f.arm,f.fore,this.target);
      if(this.crouchTrack&&action==='idle'&&weight)this.crouchArm(i,f.fore,this.crouchTrack*weight);
      const paw=this.paws[i];
      paw.solve(upper,this.armL[i],this.gun,undefined,0,dt);
      if(action==='idle')paw.grasp(Math.max(folded*curl,jog*free*.82,idle?.12+.31*settle+.05*Math.sin(t*1.62+i):0));
      paw.gesture(i?pose.rightGesture:pose.leftGesture,influence,dt);
      if(weight)paw.orient(source.wrist(upper.quaternion,this.armL[i].quaternion),weight);
      const holding=carrying?1:ease(.015,.47,work);
      if(holding){
        // The crate needs flat palms, the tilted sheet a thumb pinch,
        // and the cog a stronger wrap which turns with the teeth.
        const page=!carrying&&this.reading;
        gripFrame.setFromEuler(gripTurn.set(page?-.59:0,0,roll));
        if(carrying)paw.place(gripFrame,1,.095,.12,.48,.54);
        else if(page)paw.place(gripFrame,holding,.98,.51,1.15,.16);
        else paw.place(gripFrame,holding,.79,1.31,1.04,.06);
      }
      if(i&&this.serving){
        // Cancel the two arm rotations so a cup stays upright between
        // sips. Tilt it toward the muzzle only at the top of the lift.
        const cup=this.serving.item;
        cup.quaternion.multiplyQuaternions(upper.quaternion,this.armL[i].quaternion).invert();
        cup.rotateX(.15+.49*bite);
        paw.grasp(this.sitting);
      }
      if(climb>.002||glide>.002)paw.grasp(climb*.39+glide*.86);
      paw.settle(weight>0||holding>0||!!(i&&this.serving),dt,!this.hasHands);
      const pad=this.contact[i];
      if(pad) {
        const p=this.foot[i];
        const loaded=this.posed?this.posedFeet[i].planted:this.support[i].planted;
        pad.position.set(p.x,bench?-.415:p.y+.009,bench?-.344:p.z-.032);
        pad.scale.setScalar(this.portraitContact?1.46:1.22);
        pad.visible=!sleeping && !s.airborne && (bench || ((this.shadows.length>0||this.portraitContact) && !sitting && loaded));
        if(this.shadows.length) {
          const extended=this.shadows[i];
          // Keep the long body shadow steady through the flight interval.
          // Only the small contact patch belongs to the planted boot.
          extended.visible=cast>0;
          extended.position.set((i?1:-1)*this.stance,.045,-.032);
          extended.rotation.y=Math.atan2(-sun.x,-sun.z)-s.yaw;
          extended.scale.set(1,1,cast);
        }
      }
    }
    this.hasHands=true;
  }
}

const seatRotation=new THREE.Quaternion(), flatSole=new THREE.Quaternion();
const stepTurn=new THREE.Quaternion(),stepAxis=new THREE.Vector3(1,0,0);
const inverseHip=new THREE.Quaternion(),seatPole=new THREE.Vector3();
const gripFrame=new THREE.Quaternion(),gripTurn=new THREE.Euler(0,0,0,'ZXY');

const dyes=new WeakMap<THREE.BufferGeometry,Map<number,THREE.BufferGeometry>>();
function tint(source:THREE.BufferGeometry,from:number,to:number) {
  let variants=dyes.get(source);
  if(!variants)dyes.set(source,variants=new Map());
  const hit=variants.get(to);
  if(hit)return hit;
  const colors=source.getAttribute('color').clone();
  const swatches=[1,.73,.84,.69,.72,.76,.86,1.06].map(k=>[
    new THREE.Color(shade(from,k)),new THREE.Color(shade(to,k))
  ]);
  const sample=new THREE.Color();
  for(let i=0;i<colors.count;i++){
    sample.fromBufferAttribute(colors,i);
    for(const [before,after] of swatches) {
      if(Math.abs(sample.r-before.r)+Math.abs(sample.g-before.g)+Math.abs(sample.b-before.b)<.0001) {
        colors.setXYZ(i,after.r,after.g,after.b);
        break;
      }
    }
  }
  const g=source.clone();
  g.setAttribute('color',colors);
  variants.set(to,g);
  return g;
}

// Contact fades away from each boot, including when shadow maps are off.
const contactShade = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
const groundShade = new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
const projection = new THREE.BufferGeometry();
{
  // Narrow heel shadows join into a softer shadow under the torso. Only
  // the player needs this extra ground detail in the near foreground.
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  for(const [z,r,strength] of [[-.07,.061,.32],[.08,.13,.94],[.33,.143,.85],[.6,.26,.71],[.79,.32,.49],[1,.28,0]]) {
    for(const x of [-1,-.72,.72,1]) {
      const k=positions.length/3;
      positions.push(x*r,0,z);
      colors.push(.017,.007,.014,Math.abs(x)===1?0:strength);
      if(k>=4 && x!==1)indices.push(k-4,k,k+1,k-4,k+1,k-3);
    }
  }
  projection.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  projection.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  projection.setIndex(indices);
}
const footprint = new THREE.BufferGeometry();
{
  const positions:number[]=[], colors:number[]=[], indices:number[]=[];
  for (const [radius,opacity] of [[.001,.55],[.52,.27],[1,0]]) {
    for(let i=0;i<12;i++) {
      const t=i*Math.PI/6, k=positions.length/3;
      positions.push(Math.sin(t)*radius*.21,0,Math.cos(t)*radius*.27);
      colors.push(.024,.009,.003,opacity);
      if(k>=12){
        const n=i===11?k-11:k+1;
        indices.push(k-12,k,n,k-12,n,n-12);
      }
    }
  }
  footprint.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  footprint.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  footprint.setIndex(indices);
}

// The battlefield silhouette carries a weapon, so make resting sleeves here.
const sleeves = new PatternCache();
function walkingSleeve(id: CharacterId,look: Look|null) {
  const pad=stitchStyle(look?.shoulders),plate=stitchStyle(look?.uniform);
  const key=[id,pad&&partStyle(look?.shoulders),plate&&partStyle(look?.uniform)].join('.');
  const cached = sleeves.get(key);
  if (cached) return cached;
  const a = new GeoAcc(), f = FIGURE[id], member = characterLabel(id);
  const sig = 'look' in member ? member.look.sig : member.sig;
  if(pad){
    const {span,rise}=distantPad(pad.style[1]);
    loft(a,[ring('y',[0,rise-.038,0],.079*span/1.22,.084,6),ring('y',[0,-f.arm-.04,0],.076,.078,6)],
      (p,n)=>n.y>.4?pad.colors[2]:p.z<-.045?pad.colors[3]:pad.colors[0],
      {capStart:[0,rise,0],capEnd:true});
  }else a.prim(UNIT.cyl6,0,-f.arm/2,0,.158,f.arm+.08,.168,plate?.colors[0]??sig[0]);
  a.prim(UNIT.cyl6,0,-f.arm-f.fore*.42,-.067,.14,f.fore,.153,plate?.colors[1]??sig[2],.47);
  a.prim(UNIT.ico,0,-f.arm-f.fore*.79,-.128,.156,.15,.156,plate?.colors[2]??0x4a271f);
  const geo = a.build();
  sleeves.set(key,geo);
  return geo;
}

const UP = new THREE.Vector3(0,1,0);

/** Render-only avatar. No Match, AI brain, input, collision or combat state machine. */
export class CampActor {
  ironwingView(on:boolean){this.rig.ironwingView(this.game.gr.camera,on);}
  mounted=false;
  traversal?:TraversalPose;
  private finds?:CarriedGear;
  setFinds(ids?:readonly string[]){
    if(!this.finds&&!ids?.length)return;
    (this.finds??=new CarriedGear(this.rig)).set(ids);
  }
  get beltSocket(){return this.rig.beltSocket;}
  get leftShoulder(){return this.rig.leftShoulder;}
  get rightShoulder(){return this.rig.rightShoulder;}
  get headSocket(){return this.rig.headSocket;}
  get gearSpecies(){return this.rig.gearSpecies;}
  get outerCloak(){return this.rig.outerCloak;}
  readonly root = new ActorRoot();
  readonly soldier: Soldier;
  loadout?:CampLoadout;
  detailRange=32;
  focus?:{x:number;z:number};
  private readonly rig: CampRig;
  set voiceActive(value:boolean){this.rig.voiceActive=value;}
  private readonly distant = new THREE.Group();
  private readonly farBody:THREE.Mesh;
  private readonly farArms:THREE.Mesh[]=[];
  private readonly legs: THREE.Mesh[] = [];
  private t = 0;
  private pending = 1;
  private move = 0;
  private started = 0;
  private until = 0;
  private action: Emote = 'idle';
  private audible = false;
  get emoteName() { return this.action; }
  constructor(private game: Game, id: number, cls: ClassId, look: Look | null = null, private hero=false, model?:CampModel,remote?:import('../core/Captain').Captain, allowRivet=hero) {
    this.root.userData.celActor = true;
    const s = this.soldier = new Soldier(id, '', 0, cls);
    s.state = 'alive';
    if(remote || (hero && game.activeCaptain)){
      s.captain=remote??game.activeCaptain!;
      s.name=s.captain.name;
    }
    const rig = this.rig = new CampRig(s,look,hero,false,model,undefined,allowRivet);
    if(remote)this.setFinds(remote.finds);
    this.root.userData.species=model?.species ?? rig.character;
    this.root.add(rig.root, this.distant);
    this.root.visible = false;
    game.gr.scene.add(this.root);
    // Keep a visible counter-swing even when the joint solve is culled.
    const custom=model?.distant();
    const { torso, leg } = custom ?? characterMid(rig.character,'nwc',look,s.captain), f = FIGURE[rig.character];
    this.root.userData.inkActorHeight = f.thigh + f.shin + f.torso + .45;
    this.root.userData.inkHero = hero;
    if(hero){
      campFox.delete(game.gr.scene);
      if(rig.character==='fox'&&!model)campFox.set(game.gr.scene,rig.root);
    }
    const body = this.farBody = new THREE.Mesh(torso, sharedMat);
    if(custom){
      const arms=new THREE.Mesh(custom.sleeves,sharedMat);
      arms.position.y=.47*f.torso;
      body.add(arms);
    }else for(const side of [-1,1]){
      const arm=new THREE.Mesh(walkingSleeve(rig.character,look),sharedMat);
      arm.position.set(side*f.shoulder,.47*f.torso,0);
      arm.rotation.z=side*.1;
      body.add(arm);
      this.farArms.push(arm);
    }
    body.position.y = f.thigh + f.shin;
    this.distant.add(body);
    for (const side of [-1, 1]) {
      const limb = new THREE.Mesh(leg, sharedMat);
      limb.position.set(side * f.hip, body.position.y, 0);
      this.legs.push(limb);
      this.distant.add(limb);
    }
  }

  huntStrike(blade:boolean){
    this.rig.strikeStart=this.t;
    this.rig.blade=blade;
  }

  emote(name: Emote, audible=true) {
    this.action = name;
    this.started = this.t;
    const move=signature(name);
    this.audible=audible&&(!!move||name==='clap'||name==='cheer');
    const duration=move?.duration??SOCIAL_EMOTES.find(e=>e.id===name)?.duration ??
      (name==='carry'?Infinity:name==='study'||name==='tinker'?4:2.25);
    this.until = this.t + duration;
  }

  costume(role:string) { this.rig.costume(role); }
  hold(item:THREE.Mesh,snack=false) { this.rig.hold(item,snack); }
  releaseGrip(item:THREE.Mesh){this.rig.releaseGrip(item);}
  /** Start a fresh serving at the beginning of the reach, independent of the idle clock. */
  serve(item:THREE.Mesh,delay=0) { this.rig.hold(item,true,this.t+delay); }
  finishSnack(item:THREE.Mesh) { this.rig.finishSnack(item); }
  atHome(activity?:HomeActivity,book?:THREE.Mesh) {
    this.move=0;
    this.pending=1;
    this.rig.atHome(activity,book);
  }

  /** The course borrows the player's actual avatar and its usual driving pose. */
  drive(dt: number, v: Vehicle, origin: THREE.Vector3) {
    const s = this.soldier, rig = this.rig;
    this.t += dt;
    s.vehicle = v; s.seat = 0; v.seats[0] = s;
    s.airborne = s.sprinting = false;
    s.pos.copy(origin);
    s.yaw = v.yaw;
    s.pitch = s.speed = this.move = 0;
    const seat = seatLayout(v, 0);
    this.root.position.set(seat.x,seat.y,seat.z).applyAxisAngle(UP, v.yaw).add(origin);
    this.root.rotation.y = v.yaw;
    this.root.visible = rig.root.visible = true;
    this.distant.visible = false;
    rig.setLod(0);
    rig.attention = rig.friendly = 0;
    rig.update(s, { dt, t:this.t, move:0, lie:0, prone:0, crouch:0, kick:0, reviving:false, seated:1, ground:this.ground });
    rig.driving(dt, this.game.settings.data.reducedMotion);
  }

  private ground = (x: number, z: number, referenceY=this.soldier.pos.y) => {
    if(this.keep)return this.keep.floor(x,z,referenceY);
    const floor=Math.max(this.game.terrain.heightAt(x,z),this.game.col.groundTop(x,z,referenceY));
    // Paving is visual geometry above the continuous collision floor. The
    // same surface drives footprints. Leave player and route motion smooth.
    if(Math.abs(x)>5.5||z< -11||z>34)return floor;
    const top=paverHeight(x,z);
    return top!==undefined&&top-floor<.12?Math.max(floor,top):floor;
  };

  keep?:import('./KeepPlan').KeepPlan;
  tick(dt: number, x: number, z: number, yaw: number, speed = 0, y?: number, pitch = 0, airborne = false, hiddenCloak = false) {
    const s = this.soldier, rig = this.rig, eye = this.game.gr.camera.position;
    this.t += dt;
    const d2 = (eye.x - x) ** 2 + (eye.z - z) ** 2;
    if(lab)this.root.userData.closeAlly=!!(living.proximity && !this.hero && d2<9 && this.game.camp?.walker?.first);
    const endOnMove=!!signature(this.action)||(this.hero?isSocialEmote(this.action):this.action==='sit'||this.action==='dance');
    if (this.t>=this.until || (endOnMove && (speed>.2 || airborne)))this.action='idle';
    this.root.visible = d2 < 90 ** 2;
    if (!this.root.visible) return;
    const land = this.game.terrain.heightAt(x, z);
    s.gait.begin(s);
    s.pos.set(x, y ?? Math.max(land, this.game.col.groundTop(x, z, land)), z);
    s.yaw = yaw;
    s.pitch = pitch;
    s.airborne = airborne;
    s.sprinting = speed > 5.5;
    s.gait.finish(s,dt);
    if(this.traversal?.mode==='slide'){s.gait.mode='slide';s.gait.slide=1;}
    s.speed = s.gait.speed;
    this.root.position.copy(s.pos);
    this.root.rotation.y = yaw;
    // This clock survives the distant rig's frame skips. Movement and expiry
    // have already cancelled the action, so there are no queued sounds to stop.
    if(dt>0&&this.audible&&this.action!=='idle'&&this.game.camp?.roaming){
      const w=this.game.camp.walker;
      if(this.hero||(x-w.x)**2+(z-w.z)**2<=16**2)
        this.game.audio?.celebration?.(this.action,this.t-this.started,dt,s.pos,this.hero?1:.75,s.id);
    }
    this.move = damp(this.move, Math.min(1, s.speed / 3.4), 15, dt);
    const scale = this.game.gr.lodScale ?? 1;
    const medium = d2 > (12 * scale) ** 2;
    this.distant.visible = !s.captain && d2 > (this.detailRange * scale) ** 2 && this.action === 'idle';
    rig.root.visible = !this.distant.visible;
    if (this.distant.visible) {
      const stride=Math.min(1,this.move*1.92);
      const wave=Math.sin(s.walkPhase),push=Math.cos(s.walkPhase);
      const f=FIGURE[rig.character];
      // Keep the same supporting side across the detail switch. The cheap
      // silhouette has rigid legs, so leave the feet planted under the lean.
      const load=stride<1&&!airborne&&!this.game.settings.data.reducedMotion
        ? idleLoad(rig.motionStyle,s.id,this.t)*(1-stride):0;
      this.farBody.position.set(wave*stride*.022+.046*load,f.thigh+f.shin-.032*stride*push*push,0);
      if(s.gait.rate>0){
        distantWalk(this.legs[0],this.legs[1],this.farBody.position.y,s.walkPhase,s.gait,ease(.045,.6,s.speed));
      }else{
        const swing=push*stride*.46;
        this.legs[0].matrixAutoUpdate=this.legs[1].matrixAutoUpdate=true;
        this.legs[0].rotation.x=-swing;
        this.legs[1].rotation.x=swing;
      }
      const run=ease(2.3,6.4,s.speed);
      const drive=stride*s.gait.forward;
      this.farBody.rotation.set(-(.061+.25*run)*stride+.035*load,
        -.146*push*drive+.145*load,.024*wave*stride-.069*load);
      for(let i=0;i<this.farArms.length;i++){
        const sign=i?1:-1,folded=Math.max(0,sign*load);
        this.farArms[i].rotation.set(-sign*(push+.19*wave)*drive*(.4+.31*run)+.38*folded,
          0,sign*(.135+.19*folded+.049*stride));
      }
      this.pending = 1;
      return;
    }
    this.pending += dt;
    if (medium && s.gait.mode==='idle' && this.move<.01 && this.pending < 1 / 24) return;
    rig.setLod(medium ? 1 : 0);
    const step = Math.min(.08, this.pending);
    this.pending = 0;
    const friendly = this.action==='wave'||this.action==='cheer'||this.action==='clap'||
      this.action==='dance'||this.action==='talk'||this.action==='listen'||this.action==='laugh'||
      this.action==='approval'||this.action==='celebrate'||!!signature(this.action);
    const focus=this.focus??eye;
    const glance = angleDiff(yaw,Math.atan2(x-focus.x,z-focus.z));
    rig.attention = (this.focus||d2<16) && Math.abs(glance)<1.25 &&
      (friendly || (s.speed<.1 && this.action==='idle')) ? glance*.6 : 0;
    rig.friendly = friendly?1:0;
    rig.quiet=this.game.settings.data.reducedMotion||this.action!=='idle';
    rig.sounds=rig.freeStanding?this.game.audio?.cues:undefined;
    if(rig.aura)rig.aura.reduced=this.game.settings.data.reducedMotion;
    const paving=Math.abs(x)<6&&z> -12&&z<35?rig.pavingHeight:undefined;
    s.hauling=this.action==='carry';
    rig.update(s, {dt:step,t:this.t,move:this.move,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:this.ground,
      medium,paving,poise:Number(rig.freeStanding)},true);
    rig.mounted=this.mounted;rig.traversal=this.traversal;
    rig.relax(s, this.t, step, this.move, this.mounted?'sit':this.action,this.game.settings.data.reducedMotion,
      this.mounted||this.action==='sit' && s.pos.y-land>.35,this.ground,this.t-this.started,glance,false,hiddenCloak);
    rig.fieldPose(s,step);
    this.finds?.update(step,this.game.settings.data.reducedMotion);
    if(this.hero)rig.wearLoadout(this.loadout??=campLoadout(s.cls),this.game.settings.data.showCarriedWeapons!==false);
  }

  dispose() {
    this.root.removeFromParent();
    if(campFox.get(this.game.gr.scene)===this.rig.root)campFox.delete(this.game.gr.scene);
    this.finds?.dispose();
    this.rig.dispose();
    release(this.root); // All character geometries are shared with the battlefield.
  }
}
