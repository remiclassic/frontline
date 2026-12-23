import { FOB_COST, WEAPONS } from '../config';
import { cacheNear, takeCache, fieldRole, isFieldWeapon } from '../sim/FieldCaches';
import { seatTransform } from '../render/SeatMotion';
import { RideMotion } from '../render/RideMotion';
import { FieldConstruction } from './FieldConstruction';
import { CameraSweep, lensRadius } from './CameraSweep';
import { CombatStance } from './CombatStance';
import { TraversalView } from './TraversalView';
import { mechEye, dropAltitude } from '../sim/MechBay';
import { activeSignature } from '../sim/Signatures';
import { powerActive } from '../sim/Powers';
import { reelGrapple } from '../sim/FieldGadgets';
import { InfantryBar } from './InfantryBar';
import { MECH_FRAMES } from '../core/Mechs';
import { CAMP } from '../sim/BuildSites';
import type { Structure } from '../sim/Match';
import * as THREE from 'three/webgpu';
import { clamp, damp, lerp, dampAngle, angleDiff, smoothstep, yawTo } from '../core/math';
import { Input } from '../core/Input';
import { AutoInspection } from './AutoInspection';
import { activeCelebration, stopCelebration } from '../sim/FieldCelebration';
import { keyName } from '../core/Bindings';
import { gather } from '../core/Economy';
import { arsenalItem } from '../core/Arsenal';
import { Settings } from '../core/Settings';
import { HQ, MAP, roadDist, survey } from '../world/Layout';
import { STAMINA, SUPPRESS, MEDICAL } from '../config';
import type { Ladder, Section } from '../world/Dynamic';
import type { RayHit } from '../world/Colliders';
import { parkOrRequest, pushVehicle, lightGroundVehicle } from '../sim/VehicleActions';
import type { Match } from '../sim/Match';
import type { ReachTurrets } from '../sim/ReachTurrets';
import { FieldMelee, fieldArm } from '../sim/FieldMelee';
import type { Slot, Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import { CANNON_RANGE, GUN_RANGE, cannonOrigin, cannonRay } from '../sim/Aim';
import { mountPivot, mountRay, setMountAim } from '../sim/Mounts';
import { podAction, propelDiver } from '../world/atlas/Sounding';
import { moveOnFoot } from '../sim/VehicleContact';
import { clipFootMotion, planFootMotion, traverseLadder } from '../sim/FootMotion';
import { CROUCH_SPEED } from '../sim/Gait';
import { MovementActions } from '../sim/MovementActions';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';

const _lh: RayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
export type Surface = 'grass' | 'sand' | 'snow' | 'gravel' | 'concrete' | 'wood' | 'water';
const BASE_SENS = 0.0021;
const farZoom = (slot: Slot) => slot.def.zoom >= 3 ? 6 : 3;
const hasSights = ({def}:Slot) => def.kind==='optic' || (def.kind==='gun' && arsenalItem(def.id)?.family!=='melee');

/** Translates input into the player's soldier state and drives the camera. */
export class PlayerController {
  private salvaged=new WeakSet<object>();
  yaw = 0;
  pitch = 0;
  velX = 0; velZ = 0; velY = 0;
  stepX = 0; stepZ = 0;
  readonly abilities = new InfantryBar();
  private readonly actions = new MovementActions();
  private readonly traversalView = new TraversalView();
  private holdLow = false;
  private readonly autoInspection = new AutoInspection();
  onGround = true;
  ads = 0;
  recoilP = 0; recoilY = 0;
  bloom = 0;
  private sprintView=0;
  private bobWeight=0;
  private bank=0;
  private compression=0;
  private seatPitch=0;
  private seatRoll=0;
  private seatBasis = new THREE.Euler(0, 0, 0, 'YXZ');
  private viewedSeat = -1;
  private viewedVehicle: Vehicle | null = null;
  private trail=new THREE.Vector3();
  shake = 0;
  bob = 0;
  eyeH = 1.62;
  landDip = 0;
  swayX = 0; swayY = 0;
  switchT = 0;
  private drawPressed = false;
  spread = 0.02;
  readonly build = new FieldConstruction();
  private dismantling: Structure | null = null;
  private dismT = 0;
  private breaching?:Section;
  private breachTime=0;
  breachProgress=0;
  prompt = '';
  campAction = '';
  reviveTarget: Soldier | null = null;
  private slidingRescue?:Soldier;
  giveUp = 0;
  using = false;
  frostUse?:(pressed:boolean)=>string;
  fieldInteraction?:(pressed:boolean)=>string;
  frostPace=1;
  lookFrozen = false;
  opticZoom=4;
  private touchSight?: { slot: Slot; far: boolean; zoom: number };
  private baseZoom(s:Soldier) { return s.slot.def.kind==='optic'?this.opticZoom:s.slot.def.zoom; }
  private zoomFor(s:Soldier) {
    return this.touchSight?.slot===s.slot ? this.touchSight.zoom : this.baseZoom(s);
  }
  private interruptTouchAim() {
    if (!this.input.touchMode) return;
    this.touchSight=undefined;
    this.aimOn=this.scoped=false;
    this.ads=0;
  }
  /** The button shows the next step. Zero hides it outside a touch aiming session. */
  get touchZoom() {
    const sight=this.touchSight;
    if (!sight || !this.input.active || this.lookFrozen || this.m.player.reloadT>0) return 0;
    return sight.far ? sight.slot.def.zoom : farZoom(sight.slot);
  }
  get touchMagnification() {
    const sight=this.touchSight;
    return sight?.far ? farZoom(sight.slot) : this.baseZoom(this.m.player);
  }
  cycleTouchZoom() {
    if (this.touchSight && this.touchZoom) this.touchSight.far=!this.touchSight.far;
  }
  crouchToggle = false;
  proneToggle = false;
  sprintOn = false;
  aimOn = false;
  /** Live servers consume a held button even when the client uses toggle aim.
   * Tools, vehicles and construction still need the physical button. */
  get heldAimButton() {
    const s=this.m.player;
    return (this.settings.data.toggleAim || this.input.touchMode) && !s.vehicle && !this.build.open &&
      !this.inSkySeat && hasSights(s.slot) ? this.aimOn : this.input.buttons[2];
  }
  lean = 0;
  thirdPerson: boolean;
  private poseOrbit=0;
  private poseFrame?:{until:number;angle:number;x:number;z:number;back:number};
  shoulder = 1;
  private shoulderOffset=1;
  private boom=0;
  private readonly sweep=new CameraSweep();
  private readonly stance=new CombatStance();
  private closeQuarters=false;
  private interactionView=0;
  private vehicleBoom=-1;
  private stepOffset=0;
  vaultT = 0;
  private vaultX = 0;
  private vaultZ = 0;
  private vaultDepth = 0;
  private ladderRelease = 0;
  /** free look: where the head is turned relative to the weapon (hold Alt) */
  freeYaw = 0; freePitch = 0; freeLook = false;
  /** the thing the current prompt is about, for the on-screen indicator */
  focus: { x: number; y: number; z: number; key: string } | null = null;
  private wob = 0;
  /** applying a dressing or first aid: 0…1, with who it is for */
  remoteBuild = false;
  // The remote renderer only sends input. Its snapshots own HP, slots and poses.
  replicaCombat=false;
  /** A headless large TDM worker has no HUD. Clients compute prompts locally. */
  arenaAuthority = false;
  treatProg = 0; treatFor = '';
  /** looking through a telescopic sight or the field optic */
  scoped = false;
  /** distance to whatever the field optic is pointed at, or 0 */
  rangeM = 0;
  /** vehicle camera: seat view instead of the chase camera */
  cockpit = false;
  readonly ride = new RideMotion();
  private camLag = new THREE.Vector3(0, -999, 0);
  private lastPivot = new THREE.Vector3();
  private framingSpeed = 0;
  ladder: Ladder | null = null;
  private prevVYaw = 0;
  private ammoRegen = 0;
  private fwd = new THREE.Vector3();

  constructor(public m: Match, private input: Input, private settings: Settings, public camera: THREE.PerspectiveCamera, owner?:Soldier) {
    camera.rotation.order = 'YXZ';
    this.thirdPerson = settings.data.thirdPerson;
    m.ev.on('control', ({ old, player: s }: { old?: Soldier; player: Soldier }) => {
      // A bot taking over mid-roll has no player action clock to finish it.
      if (old && old!==s) this.actions.cancel(old.gait);
      const { prone, crouch, swimming, vehicle: v } = s;
      this.resetTraversal(s);
      s.prone = this.proneToggle = prone;
      s.crouch = this.crouchToggle = crouch;
      s.swimming = swimming;
      if (v) this.faceStation(s, v);
      else { this.yaw = s.yaw; this.pitch = clamp(s.pitch, -1.5, 1.5); }
      this.onGround = true;
      this.velX = this.velZ = this.velY = this.shake = this.bloom = this.giveUp = 0;
      this.recoilP = this.recoilY = this.swayX = this.swayY = this.ammoRegen = 0;
      this.sprintView = this.compression = this.bobWeight = this.bank = this.seatPitch = this.seatRoll = 0;
      this.stepOffset = this.boom = this.landDip = this.bob = 0;
      this.closeQuarters=false;
      this.interactionView=0;
      this.vehicleBoom=-1;
      this.trail.setScalar(0);
      this.camLag.set(0,-999,0);
      this.eyeH = s.eye;
      this.reviveTarget = null;
      this.using = this.lookFrozen = false;
      this.focus = null;
      this.prompt = '';
      this.switchT = 0.18;
      this.drawPressed = false;
    });
    m.ev.on('spawn', (s: Soldier) => {
      if (!s.isPlayer || owner && owner!==s) return;
      this.resetTraversal(s);
      this.yaw = s.yaw; this.pitch = m.colossus?s.pitch:0;
      // An arena jumps straight from the setup button into the cockpit.
      if(m.mechs?.arena && s.spawnCount===1){
        this.input.endFrame();
        this.input.buttons.fill(false);
      }
      if(m.hunt){
        const b=m.hunt, p=b.pos;
        const range=Math.hypot(p.x-s.pos.x,p.z-s.pos.z);
        const height=b.id==='stonemaw'?4.6:2.9;
        this.pitch=Math.atan2(p.y+height-s.pos.y-s.eye,Math.max(4,range));
        this.input.endFrame();
      }
      this.sprintView=this.compression=this.bobWeight=this.bank=0;
      this.trail.setScalar(0);
      this.stepOffset=this.boom=this.landDip=this.bob=0;
      this.closeQuarters=false;
      this.swayX=this.swayY=this.interactionView=0;
      this.vehicleBoom=-1;
      this.velX = this.velZ = this.velY = 0;
      this.vaultT=0;s.airborne=s.vaulting=false;
      this.onGround = true; this.ads = 0; this.recoilP = this.recoilY = 0; this.giveUp = 0; this.crouchToggle = false; this.proneToggle = false; this.lean = 0; this.vaultT = this.ladderRelease = 0; this.ladder = null;
      this.switchT = 0.3;
      this.drawPressed = false;
      this.freeYaw = this.freePitch = 0;
      // the selector stays where the player last left it for each weapon
      for (const sl of s.slots) { const k = this.settings.data.fireModes[sl.def.id]; if (k !== undefined) sl.mode = k % sl.def.modes.length; }
    });
    m.ev.on('enterVehicle', ({s,v}: {s: Soldier; v: Vehicle}) => {
      if (!s.isPlayer) return;
      if(v.mech) this.cockpit=this.mechCockpit;
      this.faceStation(s, v, this.viewedVehicle !== v);
      this.resetTraversal(s);
      this.sprintView=this.compression=this.bobWeight=this.bank=this.seatPitch=this.seatRoll=0;
      this.vehicleBoom=-1;
      this.camLag.set(0,-999,0);
    });
    m.ev.on('exitVehicle', (e: { s: Soldier }) => { if (e.s.isPlayer) { this.velX = this.velZ = this.velY = 0; this.pitch = clamp(this.pitch, -1.2, 1.2); } });
    m.ev.on('vehicleImpact', ({ x, z }) => {
      const swimming = m.player.swimming;
      this.resetTraversal(m.player);
      m.player.swimming = swimming;
      this.velX = x; this.velZ = z; this.velY = Math.min(this.velY, 0);
      this.landDip = this.stepOffset = 0;
    });
    m.ev.on('explosion', (e: { x: number; y: number; z: number; r: number }) => {
      const d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z);
      this.shake = Math.max(this.shake, clamp(1.4 - d / (e.r * 3.2), 0, 1));
    });
    m.ev.on('hurt', (e: { target: Soldier; amount: number }) => { if (e.target.isPlayer&&(!owner||owner===e.target)) this.shake = Math.max(this.shake, clamp(e.amount / 60, 0.15, 0.6)); });
    m.ev.on('mechImpact',({v,amount})=>{this.shake=Math.max(this.shake,clamp(amount/v.spec.hp*2,.08,.55));});
    m.ev.on('mechInbound',()=>{
      // LT is part of the controller call chord. A fresh press after
      // releasing it still takes the pilot straight back to aiming.
      const modifier=input.padActive && input.buttons[2];
      if(modifier){this.ads=0;this.aimOn=this.scoped=false;}
      if(!settings.data.reducedMotion && settings.data.motionIntensity)
        this.watchDrop={pitch:this.pitch,yaw:this.yaw,modifier};
    });
    m.ev.on('mechDrop',v=>{
      const force=1-smoothstep(9,36,camera.position.distanceTo(v.pos));
      this.shake=Math.max(this.shake,.98*force);
      if(!m.player.vehicle)this.landDip=Math.max(this.landDip,.24*force);
    });
    m.ev.on('mechOnline',v=>{if(v.driver?.isPlayer)this.autoBoardAt=m.time;});
    m.ev.on('shot', ({ s, cannon, mounted, missile, ex, ey, ez }) => {
      if (s === m.player && (cannon || mounted) && !missile) {
        this.crewImpact.set(ex, ey, ez);
        this.firedFromSeat = true;
      }
    });
  }

  private mechCockpit=true;
  private autoBoardAt=-Infinity;
  private watchDrop?:{pitch:number;yaw:number;modifier:boolean};
  get watchingDrop(){return !!this.watchDrop && !!this.m.mechs?.arriving;}

  /** Let an idle pilot follow the incoming frame. Look, aim or action input
   * takes over immediately at the current angle, with no snap back. */
  private followDrop(s:Soldier) {
    const d=this.m.mechs?.arriving, start=this.watchDrop, inp=this.input, settings=this.settings.data;
    if(!start)return;
    if(!inp.buttons[2])start.modifier=false;
    if(!d || s!==d.caller || s.spawnCount!==d.spawn || s.state!=='alive' || s.vehicle ||
      s.climbing || s.vaulting || s.airborne || s.knockdownT>0 || this.lookFrozen || this.freeLook || this.ads>.01 ||
      inp.moveX || inp.moveY || inp.down('KeyW') || inp.down('KeyS') || inp.down('KeyA') || inp.down('KeyD') ||
      inp.mouseDX || inp.mouseDY || inp.buttons[0] || (inp.buttons[2] && !start.modifier) || this.build.open ||
      settings.reducedMotion || !settings.motionIntensity){
      this.watchDrop=undefined;
      return;
    }
    const t=this.m.time-d.impact,dx=d.x-s.pos.x,dz=d.z-s.pos.z;
    const distance=Math.hypot(dx,dz), turn=angleDiff(start.yaw,yawTo(dx,dz));
    if(distance<3 || Math.abs(turn)>1.1){this.watchDrop=undefined;return;}
    const weight=smoothstep(-2.4,-1.65,t)*settings.motionIntensity;
    const lift=.9*smoothstep(-1.99,-1.07,t);
    const target=Math.atan2(d.y+dropAltitude(t)+2.35-s.pos.y-s.eye,distance);
    this.pitch=lerp(start.pitch,Math.min(.07+lift,target),weight);
    // Keep the frame clear of the pilot's silhouette over either shoulder.
    const side=this.thirdPerson?this.shoulder*.26:0;
    this.yaw=start.yaw+(turn+side)*weight;
  }
  /** Enter on the current aim, including when taking over an AI crew member. */
  private faceStation(s: Soldier, v: Vehicle, boarding = false) {
    this.prevVYaw = this.ride.pose(v).yaw;
    this.viewedVehicle = v;
    this.viewedSeat = -1;
    const mount = v.mountAt(s.seat);
    // Swapping between the two solo seats keeps the same view of the target.
    if (this.turretView === v && v.operator === s) return;
    // Entering a transport from the ground keeps the approach view. In
    // particular the outpost exercise relies on facing across the truck.
    if (boarding && !mount && !v.spec.gun && !v.freighter && !v.promenade) return;
    this.yaw = mount?.yaw ?? (v.operator === s ? v.turretYaw : this.prevVYaw);
    this.pitch = mount?.pitch ?? (v.operator === s ? v.turretPitch : v.freighter || v.promenade ? -.13 : 0);
  }

  /** Cancel latched on-foot state before a spawn, seat change or incapacitation. */
  private resetTraversal(s:Soldier){
    this.touchSight=undefined;
    this.slidingRescue=undefined;
    this.actions.reset(s.gait);
    this.traversalView.reset();
    this.holdLow=false;
    this.ladder=null;
    s.ladder=s.vaultPoint=undefined;
    s.gait.requestedX=s.gait.requestedZ=0;
    this.vaultT=this.ladderRelease=this.ads=this.lean=this.freeYaw=this.freePitch=0;
    this.crouchToggle=this.proneToggle=this.sprintOn=this.aimOn=this.freeLook=this.scoped=false;
    this.build.close();
    this.dismantling = null;
    this.treatProg=this.dismT=0;
    s.prone=s.crouch=s.sprinting=s.climbing=s.swimming=s.airborne=s.vaulting=false;
    this.stance.reset();
    s.clearLean();
  }

  /** A timed retry may be requested in midair or with a jump still queued. */
  resetForDrill() {
    const s=this.m.player;
    this.resetTraversal(s);
    this.yaw=s.yaw; this.pitch=s.pitch;
    this.onGround=true;
    this.velX=this.velY=this.velZ=this.stepX=this.stepZ=0;
    this.sprintView=this.compression=this.bobWeight=this.bank=0;
    this.stepOffset=this.boom=this.landDip=this.bob=0;
    this.trail.setScalar(0);
    this.camLag.set(0,-999,0);
    this.eyeH=s.eye;
  }

  private eyePosition=new THREE.Vector3();
  private readonly crewImpact = new THREE.Vector3();
  private firedFromSeat = false;
  aimedVehicle:Vehicle|null=null;
  private eyeReady = false;
  private prepareEye(s: Soldier, dt: number) {
    if (!this.eyeReady) this.updateCamera(s, dt);
    this.eyeReady = true;
  }
  /** Project the point the character is looking at into the offset camera.
   * At close range the centre of the screen can be on the far side of a door. */
  projectFocus(out: THREE.Vector3) {
    const p = this.m.player, v = p.vehicle, mount = v?.mountAt(p.seat);
    // A lethal hit can remove the target before the HUD runs this frame.
    if (v && this.firedFromSeat) return out.copy(this.crewImpact).project(this.camera);
    if (v?.operator === p) {
      const dir = this.fwd;
      const len = cannonRay(v, out, dir);
      const hit = this.m.trace(p.team, out.x, out.y, out.z, dir.x, dir.y, dir.z, CANNON_RANGE + len, v, p);
      this.aimedVehicle = hit.vehicle;
      return out.addScaledVector(dir, hit.t).project(this.camera);
    }
    if (v && mount) {
      // Project from the actual firing point, including the next alternating
      // missile pod. Both seat and chase views retain the same point of aim.
      const dir = this.fwd;
      mountRay(v, mount, out, dir);
      const depth = this.m.trace(p.team, out.x, out.y, out.z, dir.x, dir.y, dir.z, mount.range, v, p).t;
      return out.addScaledVector(dir, depth).project(this.camera);
    }
    const eye=this.eyePosition;
    this.camera.getWorldDirection(out);
    const depth=this.m.trace(p.team,eye.x,eye.y,eye.z,out.x,out.y,out.z,GUN_RANGE,null,p).t;
    return out.multiplyScalar(depth).add(eye).project(this.camera);
  }

  setPerspective(third: boolean) {
    this.thirdPerson = third;
    if (this.settings.data.thirdPerson !== third) this.settings.set('thirdPerson',third);
  }

  private inSkySeat=false;
  private skyView(t:ReachTurrets,dt:number){
    const s=this.m.player,inp=this.input,cam=this.camera,seat=t.station!;
    const on=inp.active && !this.lookFrozen;
    const entering=!this.inSkySeat;
    if(entering){
      this.resetTraversal(s);
      this.inSkySeat=true;
      this.velX=this.velY=this.velZ=this.stepX=this.stepZ=0;
      this.stepOffset=this.landDip=this.bank=this.boom=0;
      this.onGround=true;
      this.bloom=this.recoilP=this.recoilY=0;
      this.using=false;
      this.focus=this.reviveTarget=null;
    }
    const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
    const f=t.flight;
    this.prompt='['+key+'] '+(f.active?'Recall Kite':'Exit sky turret');
    const active=on && !entering;
    if(active && inp.hit('KeyE') && !f.active){
      t.leave();
      this.prompt='';
      this.inSkySeat=false;
      this.updateCamera(s,dt);
      this.presentPerspective(s,dt);
      return;
    }
    if(active && inp.hit('KeyE'))t.recall();
    else if(active && !f.active && inp.hit('Space'))t.launch();
    const k=active ? BASE_SENS*this.settings.data.sens : 0;
    const yaw=seat.yaw-inp.mouseDX*k,pitch=seat.pitch-inp.mouseDY*k*(this.settings.data.invertY?-1:1);
    const fire=active && (inp.buttons[0] || inp.btnPressed[0]),cable=active && inp.btnPressed[2];
    if(f.active){
      const forward=active?clamp(+inp.down('KeyW')-+inp.down('KeyS')+inp.moveY,-1,1):0;
      const side=active?clamp(+inp.down('KeyD')-+inp.down('KeyA')+inp.moveX,-1,1):0;
      const climb=active?+inp.down('Space')-+inp.down('KeyC'):0;
      const boost=active && inp.down(inp.touchMode?'ControlLeft':'ShiftLeft');
      t.pilot(yaw,pitch,forward,side,climb,boost,fire,cable,cam.aspect,this.settings.data.reducedMotion);
    }else t.control(yaw,pitch,fire,cable);
    this.yaw=seat.yaw;
    this.pitch=seat.pitch;
    if(t.boarding){
      const facing=this.m.colossus!.units[0].yaw,blend=smoothstep(.19,.94,t.progress);
      this.yaw+=angleDiff(this.yaw,facing)*blend;
      this.pitch=lerp(this.pitch,.08,blend)-.31*Math.sin(blend*Math.PI);
    }
    s.yaw=this.yaw;s.pitch=this.pitch;s.showBody=false;
    s.gait.step(s,dt,0,0,0);
    cam.position.copy(t.eye);
    this.eyePosition.copy(t.eye);
    cam.rotation.set(this.pitch,this.yaw,0,'YXZ');
    const fov=cam.aspect<1?88:70;
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
  }

  private lastFirearm?:Slot;
  get canDrawSword(){
    const m=this.m;
    return !this.replicaCombat&&!this.remoteBuild&&!m.zombies&&!m.hunt&&!m.frostfall&&!m.expeditionHit&&!m.mechs?.arena;
  }

  private toggleSword(s:Soldier){
    if(s.slot.def.id==='sabre'&&!s.holstered){
      this.selectItem(s,Math.max(0,s.slots.findIndex(slot=>slot===this.lastFirearm)));
      return;
    }
    if(hasSights(s.slot)&&s.slot.def.kind==='gun')this.lastFirearm=s.slot;
    let index=s.slots.findIndex(slot=>slot.def.id==='sabre');
    if(index<0){
      // The supply-cache pickup must stay last. Keep the saved kit intact.
      index=s.slots.length-Number(isFieldWeapon(s.slots.at(-1)!.def.id));
      const def=WEAPONS.sabre;
      s.slots.splice(index,0,{def,ammo:def.mag,reserve:def.reserve,mode:0});
      if(s.cur>=index)s.cur++;
    }
    this.selectItem(s,index);
    if(!this.swordHintShown){
      this.swordHintShown=true;
      this.m.notice('Hold LMB to chain · RMB guard + LMB bash · R overhead · N thrust · I feint · L gun');
    }
  }
  private swordHintShown=false;

  private finishCamera(blades:FieldMelee){
    const a=blades.owner,b=blades.victim!,cam=this.camera;
    const x=(a.pos.x+b.pos.x)/2,y=(a.pos.y+b.pos.y)/2+1,z=(a.pos.z+b.pos.z)/2;
    const yaw=blades.fighter.execution!.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
    const room=(side:number)=>this.sweep.distance(this.m,x,y,z,c*side*.96,.28,-s*side*.96,4.2,lensRadius(cam));
    if(!blades.side)blades.side=room(1)>=room(-1)?1:-1;
    const sign=blades.side,d=room(sign);
    if(d<1){
      const rise=this.sweep.distance(this.m,x,y,z,0,1,0,4,lensRadius(cam));
      cam.position.set(x,y+rise,z+.001);
    }else cam.position.set(x+c*d*.96*sign,y+d*.28,z-s*d*.96*sign);
    cam.lookAt(x,y,z);
    cam.fov=cam.aspect<1?70:51;
    cam.updateProjectionMatrix();
    a.showBody=true;
    this.prompt='';
  }

  update(dt: number) {
    const s = this.m.player, inp = this.input;
    const incoming=s.state==='dead'&&this.m.executionAgainst(s);
    if(incoming&&!this.settings.data.reducedMotion){this.finishCamera(incoming);return;}
    const blades=this.m.blades;
    if(blades){
      if(blades.owner!==s||blades.spawn!==s.spawnCount)this.m.blades=undefined;
      else if(blades.finishing){
        this.velX=this.velZ=s.speed=0;
        s.sprinting=false;
        if(this.replicaCombat&&this.settings.data.reducedMotion)return;
        this.finishCamera(blades);
        if(this.replicaCombat)return;
        blades.step(this.m,dt,{},false);
        if(blades.finishing)return;
        this.camLag.set(0,-999,0);
        this.yaw=s.yaw;
        this.switchT=.12;
      }else if(!blades.active||blades.victim||this.build.open||this.actions.travel.committed)
        blades.suspend(this.m.time);
    }
    this.eyeReady = false;
    this.firedFromSeat = false;
    this.aimedVehicle = null;
    const sky=this.m.colossus?.assault?.turrets;
    if(sky){
      if(!sky.seated && !this.inSkySeat && inp.active && !this.lookFrozen && inp.hit('KeyE') &&
          !this.build.open && !this.treatProg && !this.actions.dodging && !this.actions.travel.committed &&
          !this.m.colossus!.rescueAction(s))sky.enter();
      if(sky.occupant===s){this.autoInspection.update(this,inp,dt);this.skyView(sky,dt);return;}
      if(this.inSkySeat){
        this.inSkySeat=false;
        this.yaw=s.yaw;this.pitch=s.pitch;
        this.camLag.set(0,-999,0);
      }
    }
    if (s.showBody && !s.vehicle) this.camera.position.copy(this.eyePosition);
    const slotBefore=s.cur;
    if(s.celebration&&(inp.buttons[0]||inp.buttons[2]||inp.btnPressed[0]||inp.btnPressed[2]||
      inp.wheel||inp.moveX||inp.moveY||inp.down('KeyW')||inp.down('KeyS')||inp.down('KeyA')||inp.down('KeyD')||
      inp.hit('KeyW')||inp.hit('KeyS')||inp.hit('KeyA')||inp.hit('KeyD')||
      inp.hit('KeyV')||inp.hit('BracketRight')||inp.hit('Quote')||inp.hit('KeyE')||inp.hit('KeyF')||inp.hit('Space')||
      inp.hit('KeyI')||inp.hit('KeyR')||inp.hit('KeyB')||inp.hit('Slash')||inp.hit('Minus')||inp.hit('Equal')))
      stopCelebration(s);
    const posing=!!activeCelebration(s,this.m.time);
    if(!posing){this.poseOrbit=0;this.poseFrame=undefined;}
    if (inp.active && !this.lookFrozen && s.state === 'alive' && !s.vehicle) {
      if (!inp.touchMode && inp.hit('F8') && !this.build.open && !this.m.zombies?.crown) {
        this.settings.set('touchAutoAbilities',!this.settings.data.touchAutoAbilities);
      }
      if (inp.hit('KeyV')) this.setPerspective(!this.thirdPerson);
      if (inp.hit('BracketRight')) {
        this.setPerspective(true);
        this.shoulder *= -1;
      }
    }
    const zoom = s.state === 'alive' && !s.vehicle ? lerp(1, this.zoomFor(s), this.ads) : 1;
    // free look: the head turns, the body and the weapon stay where they are
    const free = inp.active && !this.lookFrozen && s.state === 'alive' && inp.down('AltLeft') && !this.ladder;
    if (free) {
      const k = BASE_SENS * this.settings.data.sens;
      const turn = this.freeYaw - inp.mouseDX * k;
      // Wrap full orbits so release returns along the shorter arc.
      this.freeYaw = this.thirdPerson && !s.vehicle && !this.scoped
        ? angleDiff(0, turn) : clamp(turn, -2.3, 2.3);
      this.freePitch = clamp(this.freePitch - inp.mouseDY * k * (this.settings.data.invertY ? -1 : 1), -1.2 - this.pitch, 1.2 - this.pitch);
    } else { this.freeYaw = damp(this.freeYaw, 0, 16, dt); this.freePitch = damp(this.freePitch, 0, 16, dt); if (Math.abs(this.freeYaw) < 0.002) this.freeYaw = 0; if (Math.abs(this.freePitch) < 0.002) this.freePitch = 0; }
    this.freeLook = free || Math.abs(this.freeYaw) > 0.05 || Math.abs(this.freePitch) > 0.05;
    if(posing&&!this.lookFrozen&&inp.active) {
      this.poseOrbit-=inp.mouseDX*BASE_SENS*this.settings.data.sens;
    } else if (!free && !this.lookFrozen && inp.active && s.state !== 'dead') {
      const k = BASE_SENS * this.settings.data.sens / zoom;
      this.yaw -= inp.mouseDX * k;
      this.pitch -= inp.mouseDY * k * (this.settings.data.invertY ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.5, 1.5);
      // Mouse, touch, arrow keys and stick all deliver deltas accumulated
      // over this frame. The lens consumes the delta once. Only the hands
      // respond to angular velocity, preserving the original 60 Hz gain.
      const rate = dt > 0 ? k * (.0012 / (BASE_SENS * 60)) / dt : 0;
      this.swayX = damp(this.swayX, clamp(inp.mouseDX * rate, -.06, .06), 12, dt);
      this.swayY = damp(this.swayY, clamp(inp.mouseDY * rate * (this.settings.data.invertY ? -1 : 1), -.06, .06), 12, dt);
    } else { this.swayX = damp(this.swayX, 0, 12, dt); this.swayY = damp(this.swayY, 0, 12, dt); }
    this.prompt = this.campAction = '';
    if (!this.breachProgress) this.breaching=undefined;
    this.breachProgress=0;
    this.focus = null;
    if(!inp.active || !inp.down('KeyF') || !this.using || this.reviveTarget!==this.slidingRescue)
      this.slidingRescue=undefined;
    this.reviveTarget = null;
    this.using = false;
    if(this.watchDrop)this.followDrop(s);
    if(inp.active && !this.lookFrozen && !this.build.open && inp.hit('Enter') && !s.vehicle)this.m.mechs?.call(this.yaw);
    const onFoot = s.state === 'alive' && !s.vehicle && s.knockdownT <= 0;
    if (s.state === 'alive') {
      this.giveUp = 0;
      if (s.vehicle) this.updateVehicle(s, s.vehicle, dt);
      else if (s.knockdownT > 0) {
        const decay = Math.exp(-4 * dt);
        this.integrateFoot(s, dt, this.velX*(1-decay)/4, this.velZ*(1-decay)/4);
        this.velX *= decay; this.velZ *= decay;
        this.prompt = 'Knocked over · Getting up…';
      }
      else this.updateFoot(s, dt);
    } else if (s.state === 'down') {
      this.resetTraversal(s);
      if (inp.active && inp.down('Space')) { this.giveUp += dt / 1.1; if (this.giveUp >= 1) this.m.kill(s); }
      else this.giveUp = Math.max(0, this.giveUp - dt * 2);
    }
    if (!onFoot) {
      this.interruptTouchAim();
      this.lean = 0;
      this.stance.reset();
      s.clearLean();
      this.build.close();
      this.actions.cancel(s.gait);
      this.traversalView.reset();
      this.holdLow=false;
      s.gait.requestedX = s.gait.requestedZ = 0;
      s.gait.step(s, dt, 0, 0, 0);
      this.bob = s.walkPhase;
    }
    if (this.touchSight && (!this.aimOn || this.touchSight.slot!==s.slot)) {
      this.touchSight=undefined;
      this.scoped=false;
    }
    this.recoilP = damp(this.recoilP, 0, 8, dt);
    this.recoilY = damp(this.recoilY, 0, 8, dt);
    this.bloom = damp(this.bloom, 0, 7, dt);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.landDip = damp(this.landDip, 0, 9, dt);
    if (!this.eyeReady || s.vehicle || s.state !== 'alive') this.updateCamera(s, dt);
    const v = s.vehicle;
    if (v?.operator === s && !v.mech && s.state === 'alive') {
      if (!this.freeLook) this.aimTurret(s, v);
    } else this.turretView = null;
    if(s.celebration&&(this.using||this.build.open||this.treatProg||s.cur!==slotBefore||this.aimOn))
      stopCelebration(s);
    if(s.slot.refillAt!==undefined && (s.state!=='alive'||s.holstered||s.vehicle||s.sprinting||
        this.using||this.aimOn||this.ads>.05||this.build.open||s.climbing||s.swimming||
        inp.buttons[0]||inp.buttons[2]||inp.btnPressed[0]||inp.btnPressed[2]||inp.hit('KeyI')))
      s.slot.refillAt=undefined;
    this.autoInspection.update(this,inp,dt);
    this.presentPerspective(s,dt);
    if(this.m.blades?.finishing)this.finishCamera(this.m.blades);
    if(sky?.near() && !this.build.open && !this.treatProg && !this.m.colossus!.rescueAction(s)){
      const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
      this.prompt='['+key+'] Enter sky turret';
    }
    if(MAP.id==='sounding'&&s.state==='alive'&&!s.vehicle){
      const action=podAction(this.m,inp.active&&!this.lookFrozen&&inp.hit('KeyE'));
      if(action)this.prompt='['+(inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE'))+'] '+action;
    }
    if (!this.prompt && !s.vehicle && s.state === 'alive') {
      const b = this.m.parcel(s);
      if (b) this.prompt = (inp.touchMode ? 'Open Pack' : '[Backspace] Pack') + ' · collect ' + b.parcel;
      else if (s.swimming) this.prompt = s.winded ? 'Swimming · resting pace · Space to rise' : 'Swimming · C / Ctrl to dive · Space to rise';
    }
  }

  private canMove(cost:number) {
    const s=this.m.player;
    return this.onGround && s.state==='alive' && !s.vehicle && !s.knockdownT && !s.swimming &&
      !s.climbing && !s.dragging && !s.prone && !s.winded && !this.vaultT && !this.lookFrozen &&
      !this.build.open && !this.treatProg && !this.actions.dodging && !this.actions.travel.committed &&
      s.stamina>=cost*this.m.pace.exertion;
  }
  private get runUp() {
    const s=this.m.player;
    return this.actions.travel.running || (s.sprinting && s.speed>=4.8);
  }
  get canSlide() { return !this.actions.travel.sliding && this.runUp && this.canMove(STAMINA.slide); }
  get canDive() { return (this.runUp || this.actions.travel.sliding) && this.canMove(STAMINA.combatDive); }
  private get meleeDrawn(){
    const s=this.m.player;
    return !s.holstered&&arsenalItem(s.slot.def.id)?.family==='melee';
  }
  get canRoll() { return !this.meleeDrawn && this.m.player.crouch && this.actions.evadeReady && this.canMove(STAMINA.roll); }

  private updateFoot(s: Soldier, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    const def = s.slot.def;
    const {travel,wall}=this.actions;
    let f = 0, r = 0;
    if (inp.active) {
      if (inp.down('KeyW')) f += 1; if (inp.down('KeyS')) f -= 1;
      if (inp.down('KeyD')) r += 1; if (inp.down('KeyA')) r -= 1;
      f += inp.moveY; r += inp.moveX;
    }
    if(s.swimming || s.dragging)this.proneToggle=false;
    if(s.swimming)this.crouchToggle=false;
    const l = Math.hypot(f, r);
    if (l > 1) { f /= l; r /= l; }
    const oldX=s.pos.x,oldZ=s.pos.z,oldY=s.pos.y;
    const rider=m.colossus?.platforms.riders.get(s);
    if(rider){
      this.ladder=null;
      this.vaultT=0;
      // During a transfer only the moving support owns the position. Normal
      // terrain climbing would clear the ladder pose and add a second motion.
      if(m.colossus!.platforms.locked(s)){
        this.interruptTouchAim();
        this.actions.cancel(s.gait);
        this.holdLow=false;
        this.stepX=this.stepZ=this.velX=this.velY=this.velZ=this.stepOffset=this.landDip=0;
        this.onGround=true;
        s.climbing=rider.surface==='ladder';
        s.airborne=s.vaulting=s.sprinting=s.crouch=s.prone=false;
        this.lean=0;
        this.stance.reset();
        s.clearLean();
        s.speed=s.gait.requestedX=s.gait.requestedZ=0;
        s.yaw=s.climbing?dampAngle(s.yaw,rider.unit.yaw-Math.PI/2,14,dt):this.yaw;
        s.pitch=this.pitch;
        s.gait.step(s,dt,0,0,0);
        this.bob=s.walkPhase;
        this.prompt=s.climbing?'Armor ladder':'Crossing ramp';
        return;
      }
    }
    if (!rider && this.climb(s, f, dt)) {
      this.actions.cancel(s.gait);
      this.holdLow=false;
      s.gait.requestedX=s.gait.requestedZ=0;
      s.yaw = this.ladder ? dampAngle(s.yaw, this.ladder.yaw, 18, dt) : this.yaw;
      s.gait.step(s,dt,s.pos.x-oldX,s.pos.z-oldZ,s.pos.y-oldY);
      this.bob=s.walkPhase;
      this.afterMove(s, 0, dt);
      return;
    }
    const ctrl = inp.active && (inp.down('ControlLeft') || inp.down('ControlRight'));
    const st = this.settings.data;
    const mobile = on && !s.swimming && !s.dragging && !this.vaultT;
    const hero = CLASS_CHARACTER[s.cls];
    const previousHeight=s.bodyHeight;
    const crouch=on && (inp.hit('KeyC') || inp.hit('ControlLeft') || inp.hit('ControlRight'));
    const prone=on && inp.hit('KeyH');
    const evade=mobile && inp.hit('Backslash');
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const x=fx*f+rx*r,z=fz*f+rz*r;
    if(MAP.id==='sounding' && oldY<-.5 && oldX> -408){
      const lift=on&&inp.down('Space'),sink=on&&(ctrl||inp.down('KeyC'));
      const boost=on && inp.down('ShiftLeft') && l>.1;
      this.actions.cancel(s.gait);
      this.proneToggle=this.crouchToggle=false;
      this.vaultT=this.lean=this.velY=this.velX=this.velZ=0;
      s.crouch=s.prone=s.airborne=s.vaulting=false;
      s.yaw=this.yaw;s.pitch=this.pitch;
      this.onGround=propelDiver(m,dt,x,z,Number(lift)-Number(sink),boost);
      s.sprinting=boost;
      s.swimming=!this.onGround;
      s.speed=Math.hypot(s.pos.x-oldX,s.pos.z-oldZ)/Math.max(.00001,dt);
      s.gait.step(s,dt,s.pos.x-oldX,s.pos.z-oldZ,s.pos.y-oldY);
      this.afterMove(s,s.speed,dt);
      return;
    }
    if (!mobile) {this.actions.cancel(s.gait);this.holdLow=false;}
    const recovering=travel.committed && travel.ending;
    const kicked=mobile && wall.update(m,s,this,dt,hero,x,z,inp.down('Space'),evade&&!this.actions.usedTailKick,
      !!rider || !!travel.kind || this.build.open || !!this.treatProg || prone || crouch ||
      this.actions.powerDive || !!m.scenario?.journey && m.vehicles.some(v=>v.walker===s));
    if(kicked || wall.running)travel.carrying=true;
    if(wall.scrambling)travel.carrying=false;
    const dodge=evade && !wall.active && !kicked && !wall.pushing;
    const jumpPress=mobile && travel.prepare(dt,s,!kicked && !wall.active && inp.hit('Space'),crouch);
    const landing=mobile ? travel.landingMove(s,dt) : undefined;
    const toggle=st.toggleCrouch || inp.touchMode;
    const brake=travel.sliding && (crouch || inp.buttons[2] || inp.btnPressed[2] || inp.down('KeyF'));
    // The physical controls are shared by normal stances and traversal.
    // Resolve each edge once, before Sprint gets a chance to clear Crouch.
    const dive=mobile && prone && this.canDive;
    const roll=mobile && !this.meleeDrawn && dodge && !prone && !jumpPress && (this.canRoll ||
      (crouch && this.actions.evadeReady && this.canMove(STAMINA.roll)));
    const landRoll=landing==='roll' && !this.meleeDrawn && this.canMove(STAMINA.landingRoll);
    const slideCost=hero==='otter' && landing==='slide'?0:STAMINA.slide;
    const slide=mobile && !prone && ((!jumpPress && crouch && this.canSlide) ||
      (landing==='slide' && this.canMove(slideCost)));
    if (dive || roll || landRoll || slide) {
      const kind=dive?'combatDive':roll||landRoll?'roll':'slide';
      const tap=inp.dodgeDir;
      const side=tap?.x??0, ahead=tap?.y??(dive?1:-1);
      travel.start(kind,this,l>.1?x:fx*ahead+rx*side,l>.1?z:fz*ahead+rz*side,!!landing,hero);
      if (kind==='roll') this.actions.reserveEvade(hero);
      const cost=dive?STAMINA.combatDive:roll?STAMINA.roll:landRoll?STAMINA.landingRoll:slideCost;
      if(cost)m.exert(s,cost);
      this.proneToggle=dive;
      this.holdLow=!dive && !landRoll;
      this.crouchToggle=this.holdLow && toggle;
      this.sprintOn=this.aimOn=false;
      if (dive) {this.onGround=false;this.velY=3.06;}
      if (kind==='slide') m.ev.emit('step',{sprint:true,wet:oldY<-.45,surface:this.surface(s,oldY<-.45),quiet:false});
    } else if (inp.active && !travel.kind) {
      if (toggle) {
        if (inp.hit('KeyC')) {this.crouchToggle=!this.crouchToggle;this.proneToggle=false;}
      } else {
        this.crouchToggle=inp.down('KeyC');
        if (this.crouchToggle) this.proneToggle=false;
      }
      if (prone) {this.proneToggle=!this.proneToggle;this.crouchToggle=false;}
      if (crouch || prone || !inp.down('ShiftLeft') || (inp.hit('ShiftLeft') && !inp.touchMode)) this.holdLow=false;
    }
    if (recovering && jumpPress) this.proneToggle=this.crouchToggle=this.holdLow=false;
    if (st.toggleSprint) { if (inp.active && inp.hit('ShiftLeft')) this.sprintOn = !this.sprintOn; if (f <= 0.5) this.sprintOn = false; }
    // A full touch-stick deflection requests sprint automatically. Only
    // an explicit new sprint press should stand a crawling player up.
    const keepLow = !!travel.kind || this.holdLow || this.proneToggle && (inp.touchMode || !inp.hit('ShiftLeft') || inp.hit('KeyH'));
    if (s.winded || keepLow) this.sprintOn = false;
    const leanKey = on ? Number(inp.down('KeyX')) - Number(inp.down('KeyZ')) : 0;
    // Resolve Aim before sprint. A held Shift must not swallow a new aim
    // press. A fresh sprint press can still cancel a latched desktop aim.
    const canAim = !this.build.open && !this.watchDrop?.modifier && hasSights(s.slot);
    if (!canAim || !(st.toggleAim || inp.touchMode) || s.reloadT>0) this.aimOn=false;
    else if (on && inp.btnPressed[2]) this.aimOn=!this.aimOn;
    else if (!inp.touchMode && inp.hit('ShiftLeft') && f>.5) this.aimOn=false;
    const aimRequested = on && canAim && (st.toggleAim || inp.touchMode ? this.aimOn : inp.buttons[2]);
    if (aimRequested && !inp.touchMode) this.sprintOn=false;
    // Pushing the touch stick through its outer ring is automatic.
    const touchCombat = inp.touchMode && on && (def.kind==='gun' || def.kind==='optic') &&
      (inp.btnPressed[2] || inp.buttons[0] || inp.btnPressed[0] || s.burstLeft>0);
    const shielding=!!m.blades?.active&&m.blades.fighter.shield!=='none'&&on&&inp.buttons[2];
    let wantSprint = !shielding&&inp.active && !aimRequested && !touchCombat && !keepLow && !leanKey && (st.toggleSprint ? this.sprintOn : inp.down('ShiftLeft')) && f > 0.5 && this.onGround && !s.swimming && !s.winded && !s.dragging && this.treatProg <= 0;
    if (wantSprint) { this.crouchToggle = false; this.proneToggle = false; }
    s.prone = this.proneToggle && this.onGround && !s.dragging;
    s.crouch = !s.swimming && (ctrl || this.crouchToggle || !!travel.kind || this.holdLow) && !wantSprint && !s.prone;
    // Keep the requested stance pending under a low lintel and rise once clear.
    if (!rider && previousHeight < s.bodyHeight) {
      const top = m.col.ceiling(oldX, oldZ, 0.399, oldY+previousHeight, oldY+s.bodyHeight);
      if (top < oldY+s.bodyHeight) {
        s.prone = top < oldY+1.2;
        s.crouch = !s.prone;
        wantSprint = false;
      }
    }
    if (s.prone && !travel.committed) this.actions.cancel(s.gait);
    const jump = this.actions.begin(dt, mobile && this.onGround && !travel.committed, jumpPress && !travel.committed, hero,
      !s.winded && s.stamina >= STAMINA.jump*m.pace.exertion && !s.prone);
    const bound=hero==='stag' && jump==='ground' && wantSprint && s.speed>=5.3;
    if (jump==='bound' || (jump==='ground' && travel.sliding) || bound) {
      travel.launch(this,s.gait,jump==='bound',hero,x,z);
      this.holdLow=this.crouchToggle=false;
      if (m.col.ceiling(oldX,oldZ,.399,oldY+s.bodyHeight,oldY+1.75)>=oldY+1.75) s.crouch=false;
    }
    if (jump === 'air') {
      travel.carrying=false;
      this.actions.impulse(this,this.yaw,r,f);
      s.gait.relaunch();
    }
    if (!jump && dodge && !travel.kind && !s.prone && !s.crouch &&
        !s.winded && s.stamina >= STAMINA.dodge*m.pace.exertion && this.treatProg <= 0 &&
        !this.build.open && (this.onGround ? this.actions.start(this.yaw,r,f,inp.dodgeDir)
          : this.actions.airDodge(hero,this,this.yaw,r,f,inp.dodgeDir))) {
      travel.carrying=false;
      m.exert(s, STAMINA.dodge);
    }
    const dodging = this.actions.dodging;
    const aiming = aimRequested && !s.holstered && !dodging && !travel.kind && !wall.scrambling &&
      s.reloadT<=0 && this.switchT<=0 && !this.freeLook;
    s.sprinting = wantSprint && !s.crouch;
    this.ads = damp(this.ads, aiming ? 1 : 0, 16 / s.handling.ads, dt);
    if (inp.touchMode && aiming && def.kind==='gun') {
      // The lens and drag sensitivity follow the same easing.
      // Keep the selected step local to this item and this use of Aim.
      if (this.touchSight?.slot!==s.slot) this.touchSight={slot:s.slot,far:false,zoom:def.zoom};
      const sight=this.touchSight;
      sight.zoom=damp(sight.zoom,sight.far ? farZoom(sight.slot) : def.zoom,16,dt);
    } else this.touchSight=undefined;
    const magnified=this.touchSight && this.touchSight.zoom>(def.zoom+farZoom(s.slot))*.5;
    this.scoped = this.ads > 0.82 && (def.kind==='optic' || def.zoom >= 3 || !!magnified) && s.state === 'alive';
    const wet = s.pos.y < -0.45;
    const wantLean = mobile && this.onGround && !dodging && !travel.kind && !s.prone && !this.build.open ? leanKey : 0;
    const paceLimit = s.prone ? 1.25 : shielding ? 2.65 : s.sprinting ? 7.7 : s.crouch ? CROUCH_SPEED : this.ads > 0.5 ? 3.3 : 5.1;
    const speed = (wantLean ? Math.min(paceLimit,lerp(3,1.85,s.wallBrace)) : paceLimit)
      * m.pace.speed * s.classSpeed * (m.hunt?.valley?.footing(s) ?? 1) * (s.sprinting && activeSignature(m,s)==='scout' ? 1.2 : 1)
      * (wet ? 0.6 : 1) * (s.dragging ? MEDICAL.dragSpeed : s.injured ? MEDICAL.injuredSpeed : 1) * (this.treatProg > 0 ? 0.45 : 1)
      * (m.powers?.grapple&&powerActive(m,'grapple')?1.1:1) * this.frostPace;
    const pace = this.slidingRescue && s.crouch && !jump ? 0 :
      this.actions.pace(speed,r,f) * (s.swimming && hero === 'otter' ? 1.4 : 1);
    let rollContact=false;
    if (wall.active) wall.plan(m,s,this,dt);
    else if (travel.kind) rollContact=travel.move(this,s,m.terrain,x,z,dt,brake);
    else planFootMotion(m, s, this, x*pace, z*pace, dt, hero === 'squirrel' && !wall.pushing,travel.carrying);
    const catchStep = this.actions.blend(this,s.gait,this.yaw,dt);
    if(on&&this.onGround&&!jump&&!dodging&&!travel.kind&&!wall.active&&!s.prone&&!s.crouch&&f>=0&&Math.abs(r)<.3)
      m.blades?.closeStep(m,dt,this);
    // Apply blast displacement through the same swept movement as a footstep.
    const since=m.time-s.impactAt;
    if(s.blast&&since>=0&&since<.32&&this.onGround&&!travel.kind&&!wall.active&&!s.dragging&&!this.vaultT){
      const push=4.5*dt*(1-since/.32);
      this.stepX+=push*s.impactX;
      this.stepZ+=push*s.impactZ;
    }
    if (jump) {
      if (s.prone) { this.proneToggle = false; }
      else {
        const winded=s.winded;
        m.exert(s, STAMINA.jump);
        // a low wall, fence, sandbag or window sill straight ahead: go over it instead of bumping into it
        const h = jump === 'air' || s.airborne || (travel.carrying && f<.35) ? 0 : this.vaultHeight(s, fx, fz);
        const vault = h > 0 && (h<=1.6 || !s.winded);
        if (st.touchAutoAbilities && !this.build.open && jump!=='air' && !vault && !winded)
          this.abilities.groundJump(m);
        const spring=jump!=='air' && powerActive(m,'spring');
        const lift=spring ? 1+.25*(1+(m.loot?.powers.spring.skillPower??0)/100) : 1;
        if (spring && m.loot?.variant('spring')) { s.stamina=1; s.winded=false; }
        this.velY = winded ? 4.6 : (bound?6.05:this.actions.jumpSpeed) * lift;
        this.onGround = false; this.crouchToggle = this.holdLow = false;
        if (vault) {
          this.vaultX=fx; this.vaultZ=fz;
          s.vaultPoint = { x: oldX+fx*this.vaultDepth, y: oldY+h, z: oldZ+fz*this.vaultDepth };
          this.velY = Math.sqrt(34 * (h + (bound?.38:.22)));
          this.vaultT = h>1.6 ? 0.8 : 0.62;
          s.vaultPhase=0;
          m.exert(s, STAMINA.vault - STAMINA.jump);
          m.ev.emit('vault');
        }
        m.ev.emit('jump');
      }
    }
    if (this.vaultT > 0) {
      s.vaultPhase+=dt*(1-s.vaultPhase)/Math.max(dt,this.vaultT);
      this.vaultT -= dt;
      // Looking sideways mid-vault must not turn the forward boost into the obstacle.
      const along = this.velX * this.vaultX + this.velZ * this.vaultZ;
      if (along < 3.4) { this.velX += this.vaultX * (3.4 - along); this.velZ += this.vaultZ * (3.4 - along); }
      this.stepX = this.velX * dt; this.stepZ = this.velZ * dt;
      for (const p of m.dyn.panes) if (!p.broken && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 0.9 && s.pos.y + 1.2 > p.y) m.breakPane(p);
      if (this.onGround && this.vaultT < 0.4) this.vaultT = 0;
    }
    if(m.powers?.grapple?.anchor)
      reelGrapple(m,dt,this,!!(travel.kind||wall.active||rider||dodging||jump||this.vaultT||s.dragging));
    const wasGrounded=this.onGround;
    const swimAxis = on ? Number(inp.down('Space')) - Number(ctrl || inp.down('KeyC')) : 0;
    this.integrateFoot(s, dt, this.stepX, this.stepZ, swimAxis);
    if (travel.kind==='combatDive' && this.onGround && !s.swimming) {
      s.prone=true;s.crouch=false;
    }
    clipFootMotion(this, s.pos.x-oldX, s.pos.z-oldZ);
    if (s.swimming || (dodging && !this.onGround)) {this.actions.cancel(s.gait);this.holdLow=false;}
    const y = s.pos.y;
    // Drive gait and footsteps from resolved distance. A wall should stop both.
    const hs=Math.hypot(s.pos.x-oldX,s.pos.z-oldZ)/Math.max(dt,0.0001);
    s.speed=hs;
    if (hs < 0.05 || s.swimming) s.sprinting=false;
    if (s.swimming || !this.onGround || st.reducedMotion) this.stepOffset=0;
    else {
      if (wasGrounded && Math.abs(y-oldY)>0.06) this.stepOffset=clamp(this.stepOffset+oldY-y,-0.21,0.21);
      this.stepOffset=damp(this.stepOffset,0,16,dt);
    }
    s.yaw = this.yaw;
    const supported = this.onGround && !s.swimming && !s.prone;
    this.lean = supported ? damp(this.lean,wantLean,11,dt) : 0;
    this.stance.brace(m,s,supported && !!wantLean,dt);
    wall.finish(m,s,dt,s.pos.x-oldX,s.pos.z-oldZ);
    s.gait.step(s,dt,s.pos.x-oldX,s.pos.z-oldZ,s.pos.y-oldY);
    this.bob=s.walkPhase;
    if (s.gait.contact >= 0 || rollContact || (catchStep && hs > .5 && s.gait.mode === 'dodge'))
      m.ev.emit('step', { sprint: s.sprinting || catchStep, wet: y < -0.45, surface: this.surface(s, y < -0.45), quiet: s.prone || s.crouch });
    this.afterMove(s, hs, dt);
  }

  private integrateFoot(s: Soldier, dt: number, dx: number, dz: number, swimAxis = 0) {
    // Re-sample support between contacts. With long frames a single horizontal
    // solve could see the *second* riser before ever standing on the first.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dz)/0.22), Math.ceil(dt/0.04));
    const h = dt/steps, p = s.pos;
    const platforms=this.m.colossus?.platforms;
    const riding=platforms?.riders.has(s);
    for (let i=0; i<steps; i++) {
      const height = this.vaultT > 0 ? 0.8 : s.bodyHeight;
      const x = p.x, z = p.z;
      if(riding){
        p.x+=dx/steps;
        p.z+=dz/steps;
      } else moveOnFoot(this.m, dx/steps, dz/steps, height);
      let ground = this.m.infantryFloor(s, swimAxis * 2.5 * h);
      if (s.swimming) {
        this.vaultT = this.lean = s.lean = 0;
        this.proneToggle = this.crouchToggle = false;
      }
      let y = p.y + this.actions.rise(this,h);
      if (s.swimming) {
        this.velY = 0;
        y = ground;
      }
      const top = Math.max(y,ground) + height;
      if (!riding && top > p.y+height) {
        const limit = this.m.col.ceiling(p.x,p.z,0.399,p.y+height,top);
        if (limit < top) {
          if (limit < ground+height) {
            p.x=x; p.z=z; ground=this.m.infantryFloor(s);
          }
          y = Math.max(p.y,limit-height); this.velY = 0;
          this.vaultT = 0;
        }
      }
      if (this.velY <= 0 && (y <= ground || (this.onGround && y-ground < 0.48))) {
        if (!this.onGround && !s.swimming) {
          this.actions.travel.touchDown(this.velY);
          this.landDip = Math.min(0.3, -this.velY * 0.03);
          if (this.velY < -4) {
            if(this.actions.powerDive){
              this.shake=Math.max(this.shake,.29);
              this.m.ev.emit('land',{heavy:true});
            } else this.m.ev.emit('land');
          }
        }
        p.y = ground; this.velY = 0; this.onGround = true; this.vaultT = 0;
      } else {
        this.onGround = false;
        p.y = Math.max(y, ground);
      }
    }
    s.airborne = !this.onGround && !s.swimming;
    // Clamp before measuring gait, footsteps, weapon aim and the chase camera.
    // At the rail, pushing forward no longer animates a run in place.
    this.m.colossus?.assault?.turrets.clearBases();
    if(riding)platforms!.constrain(s);
    s.vaulting = s.airborne && this.vaultT > 0;
    if (!s.vaulting) s.vaultPoint = undefined;
  }

  /** What the soldier is standing on, for footstep sounds. */
  surface(s: Soldier, wet: boolean): Surface {
    const m = this.m;
    if (wet) return 'water';
    if (survey && survey.distance(s.pos.x,s.pos.z)<.86) return 'wood';
    if (s.pos.y > m.terrain.heightAt(s.pos.x, s.pos.z) + 0.2 || m.nav.isBlocked(s.pos.x, s.pos.z)) return 'wood';
    if (roadDist(s.pos.x, s.pos.z) < 3.2) return MAP.biome === 'urban' ? 'concrete' : 'gravel';
    return MAP.biome === 'snow' ? 'snow' : MAP.biome === 'desert' || MAP.biome === 'coast' ? 'sand' : MAP.biome === 'urban' ? 'concrete' : 'grass';
  }

  /** Height of a climbable obstacle directly ahead (0 when there is none or it is too tall). */
  private vaultHeight(s: Soldier, fx: number, fz: number): number {
    const m = this.m;
    if(m.colossus?.riding(s))return 0;
    if (!m.col.raycast(s.pos.x, s.pos.y + 0.4, s.pos.z, fx, 0, fz, 1.15, _lh)) return 0;
    const d = _lh.t + 0.12;
    const top = m.col.groundTop(s.pos.x + fx * d, s.pos.z + fz * d, s.pos.y, 1.95);
    const h = top - s.pos.y;
    if (!(h > 0.45 && h <= 1.95)) return 0;
    if (h>1.6 && m.col.raycast(s.pos.x,s.pos.y+h+1.6,s.pos.z,fx,0,fz,1.9,_lh)) return 0;
    // needs clear space above the obstacle to pass through
    if (m.col.raycast(s.pos.x, s.pos.y + h + 0.45, s.pos.z, fx, 0, fz, 1.9, _lh)) return 0;
    if (m.col.ceiling(s.pos.x+fx*d, s.pos.z+fz*d, 0.4, top, top+1.1) < top+1.1) return 0;
    this.vaultDepth = d;
    return h;
  }

  /** Ladders: walk into one to climb, W/S to move, Space to let go. Returns true while on the ladder. */
  private climb(s: Soldier, f: number, dt: number): boolean {
    const m = this.m, inp = this.input;
    s.ladder = undefined;
    this.ladderRelease=Math.max(0,this.ladderRelease-dt);
    if (this.ladderRelease>0 || s.dragging || (this.ladder && !m.dyn.ladders.includes(this.ladder))) {
      this.ladder=null;
      s.climbing=false;
      return false;
    }
    let L = this.ladder;
    if (!L) {
      for (const q of m.dyn.ladders) {
        if (Math.hypot(q.x - s.pos.x, q.z - s.pos.z) > 0.95 || s.pos.y < q.y0 - 0.5 || s.pos.y > q.y1 - 0.6) continue;
        if (f > 0.3 && Math.cos(angleDiff(this.yaw, q.yaw)) > 0.3) { L = this.ladder = q; s.swimming = false; this.proneToggle = false; this.crouchToggle = false; break; }
      }
      if (!L) { s.climbing = false; return false; }
    }
    s.airborne=s.vaulting=false;this.vaultT=0;s.vaultPoint=undefined;
    this.ads=this.lean=s.lean=this.freeYaw=this.freePitch=0;
    this.stance.reset();
    s.clearLean();
    this.aimOn=this.sprintOn=this.scoped=this.freeLook=this.crouchToggle=this.proneToggle=false;
    this.build.close();
    s.climbing = true; s.prone = false; s.crouch = false; s.sprinting = false;
    this.velX = this.velZ = this.velY = 0; this.onGround = false;
    const before = s.pos.y;
    const arrived = traverseLadder(s, L, f*2.5, dt);
    if (s.pos.y < L.y1 && Math.floor((before-L.y0)/0.68) !== Math.floor((s.pos.y-L.y0)/0.68))
      m.ev.emit('step', { sprint: false, wet: false, surface: 'wood', quiet: false });
    const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw);
    if (arrived) { this.onGround = true; this.ladder = null; s.climbing = false; }
    else if (s.pos.y <= L.y0 && f < 0) { s.pos.y = m.groundAt(s.pos.x, s.pos.z, s.pos.y + 0.3); this.onGround = true; this.ladder = null; s.climbing = false; }
    else if (inp.active && inp.hit('Space')) { this.ladder = null; this.ladderRelease=0.45; s.climbing = false; s.airborne=true; this.velX = -fx * 2.5; this.velZ = -fz * 2.5; this.velY = 2; }
    else s.ladder=L;
    s.speed = 0;
    return true;
  }

  equipFromPack(slot:number){
    const p=this.m.player;
    if(!Number.isInteger(slot)||!p.slots[slot]||p.state!=='alive'||this.actions.travel.committed||this.actions.wall.scrambling)return false;
    this.selectItem(p,slot);
    return true;
  }

  private selectItem(s:Soldier, slot:number, holstered=false) {
    if(this.m.blades?.finishing||s.cur===slot && s.holstered===holstered)return;
    this.m.blades?.suspend(this.m.time);
    if(fieldArm(s.slots[slot].def.id)){
      if(s.slot.def.kind==='gun'&&hasSights(s.slot))this.lastFirearm=s.slot;
      this.ads=s.aimWeight=0;
      this.aimOn=this.scoped=false;
      this.touchSight=undefined;
    }
    // A trigger press used to draw must be released before it can also
    // activate the item, even if held through the whole draw animation.
    if(s.holstered || holstered)this.drawPressed=!!this.input.buttons[0];
    if(holstered){
      this.touchSight=undefined;
      this.aimOn=this.scoped=false;
      this.ads=this.bloom=s.aimWeight=0;
    }
    s.slot.refillAt=undefined;
    s.cur=slot;
    s.holstered=holstered;
    s.reloadT=s.burstLeft=0;
    this.switchT=.32*s.handling.swap;
    this.m.ev.emit('switch');
  }

  private afterMove(s: Soldier, hs: number, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    if (!s.climbing) s.yaw = this.yaw;
    s.pitch = this.pitch;

    if (this.switchT > 0) this.switchT -= dt;
    // A roll or dive commits both hands. The slide still allows hip fire.
    if (this.actions.travel.committed || this.actions.wall.scrambling) {m.blades?.suspend(m.time);s.burstLeft=0;return;}
    // Placement owns the number keys, wheel, triggers, rotate and unload.
    // A click here must never also use a tool, enter a truck or start treatment.
    if (!on || s.climbing || s.swimming || s.vaulting || s.dragging || s.airborne) {
      const wasBuilding = this.build.open;
      this.build.close();
      if (wasBuilding) return;
    } else if (!m.zombies && !m.frostfall && !this.fieldInteraction && (this.build.open || inp.hit('KeyB'))) {
      this.aimOn = this.scoped = false;
      this.ads = this.treatProg = this.dismT = 0;
      this.dismantling = null;
      if(!this.remoteBuild)this.prompt = this.build.update(m, inp);
      return;
    }

    if (on) this.abilities.handle(m,inp,this.settings.data.touchAutoAbilities);

    // --- equipment
    if(!inp.buttons[0])this.drawPressed=false;
    if(this.replicaCombat&&m.blades?.active){this.spread=0;return;}
    if(on&&this.canDrawSword&&!s.climbing&&!s.swimming&&!s.dragging&&inp.hit('KeyL')){
      this.toggleSword(s);
    }else if (on && inp.hit('Quote')) {
      this.selectItem(s,s.cur,!s.holstered);
    } else if (on) {
      for (let i = 0; i < s.slots.length; i++) {
        if (!inp.hit('Digit' + (i + 1))) continue;
        // Keep D-pad left for primary. A second right press draws melee.
        let next=i;
        if (inp.padActive && i===1 && s.cur===1 && !s.holstered) {
          const blade=s.slots.findIndex(slot=>arsenalItem(slot.def.id)?.slot==='melee');
          if (blade>=0) next=blade;
        }
        this.selectItem(s,next);
      }
      // the mouse wheel steps through the equipment
      if (inp.wheel && this.switchT <= 0.1) this.selectItem(s,(s.cur+(inp.wheel>0?1:-1)+s.slots.length)%s.slots.length);
      if (s.holstered && !this.freeLook && !this.watchDrop?.modifier && (inp.btnPressed[0] || inp.btnPressed[2]))
        this.selectItem(s,s.cur);
    }
    const sl = s.slot, d = sl.def;
    const lmb = on && !this.drawPressed && inp.buttons[0], click = on && !this.drawPressed && inp.btnPressed[0];
    const ready = s.cooldown <= 0 && s.reloadT <= 0 && this.switchT <= 0 && !s.sprinting && !this.freeLook && this.treatProg <= 0 && !s.dragging;
    // out of breath or pinned down: the weapon is harder to hold steady
    const tired = clamp((0.4 - s.stamina) / 0.4, 0, 1);
    const unsteady = (1 + tired * 0.4 * s.handling.sway) * (1 + s.suppress * SUPPRESS.spread * s.handling.sway);
    let toolHint = '';
    const brace = s.wallBrace * (1-smoothstep(.25,2,hs));
    const stance = s.prone ? .55 : (s.crouch && !this.actions.travel.sliding ? .75 : 1) * lerp(1 + Math.abs(this.lean)*.15, .8, brace);
    this.spread = d.kind === 'gun' ? lerp(d.hip, d.ads, this.ads) * (hs > 1 ? 1.5 : 1) * stance * (s.climbing ? 2.5 : 1) * (this.onGround ? 1 : 2.4) * unsteady + this.bloom : 0.012;
    if (s.holstered) {
      this.spread=0;
    } else if (this.canDrawSword&&fieldArm(d.id)&&!s.swimming&&!s.climbing&&!s.vaulting&&!s.dragging) {
      this.spread=0;
      const blades=m.blades?.owner===s&&m.blades.weaponId===d.id?m.blades:(m.blades=new FieldMelee(s,d.id));
      const engage=ready&&on&&!this.actions.dodging;
      const guard=engage&&blades.fighter.shield!=='none'&&!!inp.buttons[2];
      const attack=engage?(inp.hit('KeyR')?'overhead':inp.hit('KeyN')?'thrust':(click||lmb&&!guard)?'slash':undefined):undefined;
      const bash=guard&&click;
      blades.step(m,dt,{guard,bash,attack:bash?undefined:attack,feint:on&&inp.hit('KeyI')},this.settings.data.reducedMotion);
      if(blades.finishing)return;
    } else if (this.canDrawSword&&fieldArm(d.id)) {
      m.blades?.suspend(m.time);
    } else if (arsenalItem(d.id)?.family === 'melee') {
      this.spread = 0;
      if ((lmb || click) && ready) {
        this.prepareEye(s, dt);
        const dir = this.camera.getWorldDirection(this.fwd), c = this.camera.position;
        m.fireGun(s, c.x, c.y, c.z, dir.x, dir.y, dir.z);
        m.ev.emit('playerFire', d);
      }
      if (on && inp.hit('KeyI') && this.switchT <= 0 && !s.sprinting) m.ev.emit('inspect');
    } else if (d.kind === 'gun' && !(s.swimming && isFieldWeapon(d.id))) {
      const mode = s.fireMode;
      if (on && inp.hit('KeyN') && d.modes.length > 1) {
        sl.mode = (sl.mode + 1) % d.modes.length; s.burstLeft = 0;
        this.settings.set('fireModes', { ...this.settings.data.fireModes, [d.id]: sl.mode });
        m.ev.emit('fireMode', s.fireMode);
      }
      if (mode === 'burst' && click && s.burstLeft <= 0 && ready) s.burstLeft = Math.min(3, sl.ammo || 1);
      if (mode === 'burst' && (s.reloadT > 0 || this.switchT > 0 || s.sprinting)) s.burstLeft = 0;
      const pull = mode === 'auto' ? lmb || click : mode === 'semi' ? click : s.burstLeft > 0;
      if (pull && ready) {
        if (mode === 'burst') s.burstLeft--;
        if (sl.ammo > 0) {
          // Render the exact view used for this shot. Apply the new recoil to the next frame.
          this.prepareEye(s, dt);
          // Reward a deliberate first shot once the sights and previous burst
          // have settled. Moving, firing continuously and suppression still
          // use the weapon's spread. Scatter volleys retain their own pattern.
          const steady = this.ads >= .97 && this.onGround && hs < .25 && !s.climbing &&
            !tired && !s.suppress && this.bloom < .00025;
          const a = Math.random() * Math.PI * 2, rr = steady ? 0 : Math.sqrt(Math.random()) * this.spread;
          const dir = this.fwd.set(rr * Math.cos(a), rr * Math.sin(a), -1).normalize().applyQuaternion(this.camera.quaternion);
          const c = this.camera.position;
          m.fireGun(s, c.x, c.y, c.z, dir.x, dir.y, dir.z);
          const k = (1 - 0.4 * this.ads) * (s.prone ? .78 : 1 - .2*brace);
          this.recoilP += d.recoil * 0.0115 * k;
          this.pitch = clamp(this.pitch + d.recoil * 0.0035 * k, -1.5, 1.5);
          this.recoilY += (Math.random() - 0.5) * d.recoil * 0.009 * k;
          if(d.id!=='emberwake')this.bloom = Math.min(0.03, this.bloom + 0.0035);
          m.ev.emit('playerFire', d);
        } else {
          s.burstLeft = 0;
          if (click) m.ev.emit('dry');
          if (sl.reserve > 0 && s.reloadT <= 0) { s.reloadT = d.reload; m.ev.emit('reload', d); }
        }
      }
      if (on && inp.hit('KeyI') && s.reloadT <= 0 && this.switchT <= 0 && !s.sprinting) m.ev.emit('inspect');
      if (on && inp.hit('KeyR') && sl.ammo < d.mag && sl.reserve > 0 && s.reloadT <= 0 && this.switchT <= 0) { s.reloadT = d.reload; m.ev.emit('reload', d); }
    } else if (d.kind === 'optic') {
      if (on && inp.hit('KeyR')) {
        this.opticZoom=this.opticZoom===4?6:this.opticZoom===6?2:4;
        m.ev.emit('switch');
      }
      this.rangeM = 0;
      if (this.ads > 0.5) {
        this.prepareEye(s, dt);
        const c = this.camera.position, d = this.camera.getWorldDirection(this.fwd);
        const r = m.trace(s.team, c.x, c.y, c.z, d.x, d.y, d.z, 900, null, s);
        if (r.type !== 'none') this.rangeM = r.t;
      }
      toolHint = this.ads > 0.5 ? `[LMB] Report what you see${this.rangeM ? ' · ' + Math.round(this.rangeM) + ' m' : ''}` : '[RMB] Look through the optic · [LMB] Report what you see';
      toolHint+=' · '+(inp.touchMode?'Zoom':'[R] Zoom')+' '+this.opticZoom+'×';
      if (click && this.switchT <= 0) this.spot(s, dt);
    } else if (d.kind === 'medkit') {
      toolHint = s.hp < 100 ? '[LMB] Treat a teammate in front of you · [RMB] Treat yourself' : '[LMB] Treat a teammate in front of you';
      if ((lmb || (on && inp.buttons[2])) && this.switchT <= 0) {
        let tg: Soldier | null = null, best = 0.8;
        if (lmb) for (const o of m.teams[s.team]) {
          if (o === s || o.state !== 'alive' || o.hp >= 100) continue;
          const dx = o.pos.x - s.pos.x, dz = o.pos.z - s.pos.z, dd = Math.hypot(dx, dz);
          if (dd > 4.5) continue;
          const dot = (dx * fx + dz * fz) / (dd + 0.01);
          if (dot > best) { best = dot; tg = o; }
        }
        if (s.medSupply <= 0) this.prompt = 'Medical kit is empty · restock at an ammo box, outpost, base or medical transport';
        else if (tg) { m.kitHeal(s, tg, 45 * dt); s.score += 6 * dt; this.using = true; this.prompt = 'Healing ' + tg.name; }
        else if (s.hp < 100 || s.bleed) { m.kitHeal(s, s, 30 * dt); this.using = true; }
      }
    } else if (d.kind === 'repair') {
      toolHint = '[LMB] Repair a friendly vehicle or structure beside you';
      if (lmb && this.switchT <= 0) {
        if(m.colossus?.repair(s,dt)){
          this.using=true;
          this.prompt='Servicing the Iron Colossus';
          return;
        }
        for (const v of m.vehicles) {
          if (!v.alive || v.team !== s.team || (v.hp >= v.spec.hp && v.mob >= 1 && v.eqp >= 1)) continue;
          if (Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) < v.spec.hz + 2.6) {
            const part = m.repairVehicle(v, (s.cls === 'crewman' ? 60 : 45) * dt, s.cls === 'crewman',s);
            if (!part) { this.prompt = 'Hull patched to 75% · a vehicle specialist, a repair station or the base does the rest'; break; }
            s.score += 4 * dt; this.using = true;
            this.prompt = part === 'hull' ? 'Repairing hull ' + Math.round(v.hp / v.spec.hp * 100) + '%' : `Repairing ${part} ` + Math.round((part === 'mobility' ? v.mob : v.eqp) * 100) + '%';
            if (Math.random() < dt * 14) m.ev.emit('repairSpark', { x: s.pos.x + fx * 1.4, y: s.pos.y + 1.1, z: s.pos.z + fz * 1.4 });
            break;
          }
        }
        if (!this.using) {
          const st = m.structureAt(s, 3.4);
          if (st && (!st.done || st.hp < st.maxHp)) {
            m.repairStructure(st, 70 * dt,s); s.score += 3 * dt; this.using = true;
            this.prompt = (st.done ? 'Repairing ' : 'Building ') + st.label.toLowerCase() + ' ' + Math.round((st.done ? st.hp / st.maxHp : st.progress) * 100) + '%';
            if (Math.random() < dt * 14) m.ev.emit('repairSpark', { x: s.pos.x + fx * 1.4, y: s.pos.y + 1.1, z: s.pos.z + fz * 1.4 });
          }
        }
      }
    } else if (d.kind === 'ammo') {
      if (sl.ammo < d.mag) { this.ammoRegen += dt; if (this.ammoRegen > 35) { sl.ammo++; this.ammoRegen = 0; } }
      toolHint = sl.ammo > 0 ? `[LMB] Drop an ammo box · ${sl.ammo} ready` : 'No ammo boxes ready yet';
      if (click && this.switchT <= 0 && sl.ammo > 0) { sl.ammo--; m.dropAmmoBox(s, s.pos.x + fx * 1.6, s.pos.z + fz * 1.6); s.score += 10; m.ev.emit('place'); }
    } else if (d.kind === 'sandbag') {
      {
        const px = s.pos.x + fx * 2.7, pz = s.pos.z + fz * 2.7;
        toolHint = sl.ammo <= 0 ? 'No sandbags left · resupply at an ammo box or outpost' : m.nav.isBlocked(px, pz) ? 'No room for sandbags here' : `[LMB] Place sandbags · ${sl.ammo} left`;
      }
      if (click && this.switchT <= 0 && sl.ammo > 0) {
        const px = s.pos.x + fx * 2.7, pz = s.pos.z + fz * 2.7;
        if (!m.nav.isBlocked(px, pz)) { sl.ammo--; m.placeSandbag(s, px, pz, this.yaw); m.ev.emit('place'); }
      }
    } else if (d.kind === 'grenade') {
      if (click && this.switchT <= 0) this.throwGrenade(s, dt);
    }
    if (on && inp.hit('KeyG')) this.throwGrenade(s, dt);
    if (on && inp.hit('KeyT')) this.throwGrenade(s, dt, true);
    if (on && !this.fieldInteraction && inp.hit('Period')) { const err = m.placeRally(s); if (err) m.notice(err); }
    if (on && inp.hit('KeyY')) this.spot(s, dt);
    // --- contextual interactions
    // Skip prompt-only proximity scans. A held interaction, its initial edge
    // and cleanup after release still run the full solo interaction rules.
    if(this.arenaAuthority&&!s.dragging&&!this.treatProg&&!this.dismantling&&!this.breaching&&
       !inp.down('KeyE')&&!inp.hit('KeyE')&&!inp.down('KeyF')&&!inp.down('KeyK')&&
       !inp.hit('KeyJ')&&!inp.hit('Digit0')&&!inp.down('KeyU'))return;
    if(m.hunt?.canHarvest()){
      const p=m.hunt.pos;
      const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
      this.prompt='['+key+'] Harvest materials and return';
      this.focus={x:p.x,y:p.y+1.6,z:p.z,key};
      if(on&&inp.hit('KeyE'))m.hunt.harvest();
      return;
    }
    const deck=m.scenario?.journey&&m.vehicles.find(v=>v.walker===s&&v.alive);
    if(deck){
      this.prompt='[E] Return to the helm · Cloudberry observation deck';
      if(on&&inp.hit('KeyE'))m.enterVehicle(s,deck);
      return;
    }
    let nearV: Vehicle | null = null, bd = 1e9;
    for (const v of m.vehicles) {
      if (!m.canBoard(s,v)) continue;
      const dd = Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) - v.spec.hz;
      if (dd < 2.3 && dd < bd) { bd = dd; nearV = v; }
    }
    let downMate: Soldier | null = null; bd = 2.7 * 2.7;
    for (const o of m.teams[s.team]) {
      if (o.state !== 'down' || o.vehicle || o.draggedBy) continue;
      const dd = o.dist2(s);
      if (dd < bd && m.canReachPatient(s,o)) { bd = dd; downMate = o; }
    }
    // Don't hide a time-critical release behind a nearby casualty or cache.
    if (m.colossus?.assault && !this.ladder && !s.dragging && !this.treatProg &&
        !inp.down('KeyK') && !inp.down('KeyF') && !inp.hit('KeyJ') && m.colossus.rescueAction(s)) {
      const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
      this.prompt='['+key+'] '+m.colossus.interaction(s);
      if(on && inp.hit('KeyE'))m.colossus.interact(s);
      return;
    }
    const interaction=this.fieldInteraction??this.frostUse;
    if(interaction&&!s.dragging&&!this.ladder&&!this.treatProg&&!inp.down('KeyK')&&
        !(downMate&&(inp.down('KeyF')||inp.hit('KeyJ')))){
      const prompt=interaction(on&&inp.hit('KeyE'));
      if(prompt){this.prompt=prompt;return;}
    }
    // Face a parked vehicle to reboard it even when its cargo is on a pad.
    // Turning away leaves Use available for a nearby cache or evac call.
    if(m.frontier && !s.dragging && !this.ladder && !this.treatProg && !inp.down('KeyK') &&
       !(downMate&&(inp.down('KeyF')||inp.hit('KeyJ')))){
      const facingVehicle=nearV&&(nearV.pos.x-s.pos.x)*fx+(nearV.pos.z-s.pos.z)*fz>.3;
      if(!facingVehicle||m.frontier.gathering){
        const prompt=m.frontier.interact(on&&inp.hit('KeyE'));
        if(prompt){
          const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
          this.prompt=prompt.replace('[E]','['+key+']');
          this.using=!!m.frontier.gathering;
          return;
        }
      }
    }
    // --- first aid: dress a wound (own, or a teammate's in front), hold the key until it is done
    let patient: Soldier | null = s.bleed ? s : null;
    if (!patient) for (const o of m.teams[s.team]) {
      if (o === s || o.state !== 'alive' || !o.bleed || o.vehicle) continue;
      const ax = o.pos.x - s.pos.x, az = o.pos.z - s.pos.z, ad = Math.hypot(ax, az);
      if (ad < 2.8 && (ax * fx + az * fz) / (ad + 0.01) > 0.5 && m.canReachPatient(s,o)) { patient = o; break; }
    }
    const canDress = s.bandages > 0 || (s.cls === 'medic' && s.medSupply >= 5);
    if (patient && canDress && on && inp.down('KeyK') && !s.dragging) {
      this.treatProg += dt / (MEDICAL.bandageTime * (s.cls === 'medic' ? 0.6 : 1));
      this.treatFor = patient === s ? 'yourself' : patient.name;
      this.using = true;
      if (this.treatProg >= 1) { m.bandage(s, patient); this.treatProg = 0; }
    } else if (this.treatProg > 0 && !(downMate && on && inp.down('KeyF'))) this.treatProg = 0;
    if (this.treatProg > 0 && patient) this.prompt = 'Dressing the wound · ' + this.treatFor;
    else if (patient === s) this.prompt = canDress ? `Bleeding · hold [K] to bandage (${s.bandages} left)` : 'Bleeding · no bandages left · ask for a medic: hold [Q]';
    else if (patient && !this.prompt) { this.prompt = canDress ? `Hold [K] Bandage ${patient.name}` : `${patient.name} is bleeding · you have no bandages`; this.focus = { x: patient.pos.x, y: patient.pos.y + 1.5, z: patient.pos.z, key: 'K' }; }
    // --- moving a casualty
    if (s.dragging) {
      const c = s.dragging;
      const transport = m.haven(s);
      this.prompt = (s.carrying ? 'Carrying ' : 'Dragging ') + c.name + (transport ? ' · [E] Load' : s.carrying ? '' : ' · [E] Carry') + ' · [J] Release';
      if (on && inp.hit('KeyE')) {
        if (transport) m.loadCasualty(s,transport);
        else { s.carrying = true; this.proneToggle = false; }
      }
      if (on && inp.hit('KeyJ')) m.dropCasualty(s);
      downMate = null; nearV = null;
    } else if (downMate && on && inp.hit('KeyJ')) {
      this.prompt=m.startDrag(s,downMate)?'Dragging '+downMate.name+' · [J] Release':'Move closer with a clear path';
      downMate=null;
    }
    if (downMate) {
      const canRevive=s.cls==='medic'||!!m.zombies||!!this.fieldInteraction;
      this.focus = { x: downMate.pos.x, y: downMate.pos.y + 0.9, z: downMate.pos.z, key: canRevive ? 'F' : '' };
      if (canRevive) {
        if (!this.prompt) this.prompt = 'Hold [F] Revive ' + downMate.name + ' · [J] drag';
        this.reviveTarget = downMate;
        if (inp.active && inp.down('KeyF')) {
          downMate.reviver = s; downMate.treatmentAt=m.time;
          if(s.cls==='medic' && this.actions.travel.sliding)this.slidingRescue=downMate;
          if(!s.crouch || this.slidingRescue!==downMate)this.slidingRescue=undefined;
          downMate.reviveProg += dt * (s.loot?.healing??1) / (this.slidingRescue?1.15:1.5);
          this.using = true;
          if (downMate.reviveProg >= 1) m.revive(downMate, s);
        }
      } else {
        // not a medic: first aid buys the casualty time, and they can be pulled to safety
        const can = downMate.stabT < 0 && s.bandages > 0;
        if (!this.prompt) this.prompt = can ? `${downMate.name} is down · hold [F] first aid · [J] drag to a medic` : `${downMate.name} is down · [J] drag to a medic`;
        if (can) this.focus!.key = 'F';
        if (can && inp.active && inp.down('KeyF')) {
          this.treatProg += dt / 1.8; this.treatFor = downMate.name; this.using = true;
          this.prompt = 'First aid · ' + downMate.name;
          if (this.treatProg >= 1) { m.stabilise(s, downMate); this.treatProg = 0; }
        }
      }
    } else if (nearV) {
      if (!this.prompt) this.prompt = '[E] Enter ' + nearV.spec.name + ' · ' + nearV.seatRole(m.boardingSeat(nearV));
      this.focus = { x: nearV.pos.x, y: nearV.pos.y + nearV.spec.height + 0.5, z: nearV.pos.z, key: 'E' };
      if(lightGroundVehicle(nearV)&&!nearV.occupied&&nearV.team===s.team&&!s.swimming&&!s.climbing){
        this.prompt+=' · [0] Push';
        if(on && inp.hit('Digit0')){ m.notice(pushVehicle(m,s,nearV)); return; }
      }
      if (on && inp.hit('KeyE')) { m.enterVehicle(s, nearV); this.ads = 0; }
    } else if(!m.colossus?.riding(s)) {
      if(m.zombies && !this.prompt && !this.ladder && !s.dragging){
        const {forts,field}=m.zombies;
        const fort=forts.action(s,this.yaw);
        if(fort && !field.carried){
          this.prompt=fort.prompt;
          if(fort.prompt.startsWith('[E]'))this.focus={x:fort.x,y:fort.y,z:fort.z,key:'E'};
          if(on && inp.hit('KeyE'))forts.build(fort.site);
          return;
        }
        const tank=field.nearby(this.yaw);
        if(tank){
          this.prompt=field.carried?'[E] Place propane':'[E] Carry propane';
          if(!field.carried)this.focus={x:tank.pos.x,y:tank.pos.y+1.3,z:tank.pos.z,key:'E'};
          if(on && inp.hit('KeyE') && !field.use(tank,this.yaw))m.notice('Move to clear ground');
          return;
        }
      }
      const cache=!this.prompt && !this.ladder && m.caches.length && cacheNear(m);
      if(cache && cache.readyAt<=m.time){
        const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
        const held=s.slots.at(-1)!;
        const full=held.def.id===cache.id && held.ammo===held.def.mag;
        const name=WEAPONS[cache.id].name;
        this.prompt=full?name+' · Full':`[${key}] ${isFieldWeapon(held.def.id)?'Swap for':'Take'} ${name} · ${fieldRole[cache.id]}`;
        if(!full){
          this.focus={x:cache.x,y:cache.y+1.4,z:cache.z,key:'E'};
          if(on && inp.hit('KeyE') && takeCache(m,cache)){
            this.ads=0;this.aimOn=false;this.switchT=.3;this.bloom=0;
          }
        }
        return;
      }
      if(cache)this.prompt='Field cache · Restocks in '+Math.ceil(cache.readyAt-m.time)+' s';
      // doors, and ladders from the top
      const d = m.doorNear(s.pos.x - Math.sin(this.yaw) * 0.9, s.pos.z - Math.cos(this.yaw) * 0.9, 1.5);
      if (d && Math.abs(d.y - s.pos.y) < 1.5) {
        if (!this.prompt) this.prompt = d.open ? '[E] Close door' : '[E] Open door';
        this.focus = { x: d.x, y: d.y + 1.1, z: d.z, key: 'E' };
        if (on && inp.hit('KeyE')) m.toggleDoor(d, s);
      } else if (!this.ladder) {
        for (const q of m.dyn.ladders) {
          if (Math.abs(s.pos.y - q.y1) > 0.6 || Math.hypot(q.x - s.pos.x, q.z - s.pos.z) > 2.2) continue;
          if (!this.prompt) this.prompt = '[E] Climb down';
          this.focus = { x: q.x, y: q.y1 + 0.8, z: q.z, key: 'E' };
          if (on && inp.hit('KeyE')) { this.ladder = q; s.pos.y = q.y1; this.yaw = q.yaw; break; }
        }
      } else if (!this.prompt) this.prompt = 'W / S climb · [Space] let go';
    }
    if(m.colossus && !this.prompt && !downMate && !nearV && !this.ladder && !s.vehicle && !s.dragging){
      const action=m.colossus.interaction(s);
      if(action){
        const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
        this.prompt='['+key+'] '+action;
        if(on && inp.hit('KeyE'))m.colossus.interact(s);
        return;
      }
    }
    if (!this.prompt && !this.ladder && !s.vehicle && !s.dragging) {
      const wait=s.tagReady-m.time;
      if (wait>0) this.prompt='Paw tag · '+wait.toFixed(1)+' s';
      else for (const rival of m.teams[1-s.team]) {
        if (s.dist2(rival)>3.1 || !m.canTag(s,rival)) continue;
        this.prompt='[E] Paw tag · slow '+rival.name;
        if (on && inp.hit('KeyE')) m.tag(s,rival);
        break;
      }
    }
    if (!this.prompt && !this.ladder && !s.vehicle && !s.dragging) {
      const gate=m.gateNear(s);
      // Keep operational winches usable on either side. In Siege the
      // locked leaf itself can be forced, including from the raised deck.
      const part=m.battle.destruction!==false && m.curtains.near(s.pos.x,s.pos.y,s.pos.z);
      if (part && (!gate || m.gateLocked(gate)) && (part.x-s.pos.x)*fx>0) {
        const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
        const name=part.kind==='gate'?'gate':part.stage===2?'cracked wall':'wall';
        const seconds=part.kind==='gate' ? .85 : part.stage===2 ? .72 : 1.45;
        this.focus={x:part.x,y:s.pos.y+1.55,z:part.z,key};
        this.using=on && inp.down('KeyE');
        if (!this.using || this.breaching!==part) this.breachTime=0;
        this.breaching=this.using?part:undefined;
        if (this.using) this.breachTime+=dt;
        if (this.breachTime>=seconds) {
          this.breachTime=0;
          m.damageSection(part);
        }
        const start=part.initial??0;
        if (this.using) this.breachProgress=(part.stage-start+this.breachTime/seconds)/(3-start);
        const hits=3-part.stage;
        this.prompt=hits?'Hold ['+key+'] Breach '+name+' · '+hits+(hits===1?' hit':' hits'):'Passage open';
      } else if (gate) {
        if (m.gateLocked(gate)) this.prompt=gate.curtain && m.battle.destruction!==false?
          'Face the gate to force it':'Gate locked · secure the previous banner';
        else this.prompt=m.time<(gate.moveUntil??0)?'Bridge moving':gate.raised?'[E] Close gate · step clear':'[E] Open gate and lower bridge';
        if (on && inp.hit('KeyE')) m.operateGate(s);
      }
    }
    if (!this.prompt && !this.ladder) {
      const f=m.fixtureNear(s);
      if (f) {
        this.prompt=f.kind==='map'?'[E] Read tactical map':f.kind==='lamp'?(f.lit?'[E] Douse lantern':'[E] Light lantern'):
          f.stock?'[E] Take supplies · '+f.stock+' left':'Cabinet empty';
        if (on && inp.hit('KeyE')) m.useFixture(s);
      }
    }
    // A respawn creates a different wreck, even when the vehicle ID is reused.
    if (!this.prompt && !this.ladder && !s.vehicle && !s.dragging && !m.over && !m.opts.training && m.dyn.wrecks.size) {
      for(const v of m.vehicles){
        const wreck=m.dyn.wrecks.get(v.id);
        if(!wreck||this.salvaged.has(wreck)||Math.abs(v.pos.y-s.pos.y)>3)continue;
        const dx=v.pos.x-s.pos.x,dz=v.pos.z-s.pos.z,c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        if(Math.abs(dx*c-dz*sn)>v.spec.hx+2||Math.abs(dx*sn+dz*c)>v.spec.hz+2)continue;
        const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.settings.data.binds.KeyE||'KeyE');
        this.prompt='['+key+'] Salvage wreck for Warcamp';
        this.focus={x:v.pos.x,y:v.pos.y+1,z:v.pos.z,key:'E'};
        if(on&&inp.hit('KeyE')){
          const message=gather('scrap','wreck');
          if(message.startsWith('+'))this.salvaged.add(wreck);
          m.notice(message);
        }
        break;
      }
    }
    if (on && !s.vehicle && !s.dragging && !s.swimming && !s.climbing && !s.vaulting && !s.airborne) {
      const st = !this.prompt ? m.structureAt(s, 3.2) : null;
      const remove = inp.padActive && !inp.touchMode ? 'KeyF' : 'KeyU';
      if (st && st === this.dismantling && inp.down(remove)) {
        this.dismT += dt;
        this.treatProg = Math.min(1, this.dismT / 1.2);
        this.prompt = 'Taking down ' + st.label;
        if (this.dismT >= 1.2) {
          m.dismantle(s, st);
          this.dismantling = null;
          this.dismT = this.treatProg = 0;
          m.ev.emit('place');
        }
      } else {
        this.dismantling = st && inp.hit(remove) ? st : null;
        this.dismT = 0;
        if (st) {
          const state = !st.done ? Math.floor(st.progress * 100) + '% · stay close to help' :
            Math.round(st.hp / st.maxHp * 100) + '% intact' +
            (st.kind === 'turret' ? ' · ' + m.wardStatus(st) : st.kind === 'crate' ? ' · ' + Math.floor(st.ammo) + ' ammo' : '');
          this.prompt = `${st.label} · ${state} · hold [U] to remove`;
        }
      }
      const canHint = !this.prompt || (nearV?.type === 'truck' && this.prompt.startsWith('[E] Enter'));
      if (canHint) {
        const f = m.buildSite(s.team, s.pos.x, s.pos.z);
        const truck = !f && m.supplyTruck(s.team, s.pos.x, s.pos.z, FOB_COST);
        const hint = f ? `[B] Camp defenses${m.deliveryTruck(f) ? ' & supplies' : ''}` :
          truck && Math.hypot(s.pos.x - HQ[s.team].x, s.pos.z - HQ[s.team].z) > CAMP.hq - CAMP.reach ?
          '[B] Plan forward camp' : '';
        if (hint) this.prompt += (this.prompt ? ' · ' : '') + hint;
      }
    } else {
      this.dismantling = null;
      this.dismT = 0;
    }
    if (!this.prompt && toolHint) this.prompt = toolHint;
    if (!this.prompt && this.onGround && !s.swimming && !s.dragging && !s.prone && !this.ladder && !s.vehicle) {
      const h=this.vaultHeight(s,fx,fz);
      if (h>1.6) this.prompt=s.winded?'Catch your breath to climb':'[Space] Climb ledge';
      else if (h>0) this.prompt='[Space] Vault';
    }
  }

  /** Report what is under the crosshair to the team. */
  private spot(s: Soldier, dt: number) {
    this.prepareEye(s, dt);
    const cam = this.camera;
    cam.getWorldDirection(this.fwd);
    // Keep report range and duration tied to the original equipment.
    const mk = this.m.spot(s, cam.position.x, cam.position.y, cam.position.z, this.fwd.x, this.fwd.y, this.fwd.z, 1 + (this.baseZoom(s) - 1) * this.ads);
    this.m.ev.emit('spotted', mk);
  }

  private throwGrenade(s: Soldier, dt: number, smoke = false) {
    if ((smoke ? s.smokes : s.grenades) <= 0 || s.sprinting) return;
    this.prepareEye(s, dt);
    if (smoke) s.smokes--;
    else { s.grenades--; for (const sl of s.slots) if (sl.def.kind === 'grenade') sl.ammo = s.grenades; }
    this.camera.getWorldDirection(this.fwd);
    const dx = this.fwd.x, dy = this.fwd.y + 0.16, dz = this.fwd.z, n = Math.hypot(dx, dy, dz);
    const c = this.camera.position;
    this.m.throwGrenade(s, c.x + dx * 0.5, c.y - 0.1, c.z + dz * 0.5, dx / n, dy / n, dz / n, 20, smoke);
    this.m.ev.emit('throw');
    this.switchT = Math.max(this.switchT, 0.35);
  }

  private readonly turretPivot = new THREE.Vector3();
  private readonly turretTarget = new THREE.Vector3();
  private turretView: Vehicle | null = null;

  /** Keep a stationary target under the dot when changing camera height. */
  private faceTurretTarget(eye: THREE.Vector3, lift = 0) {
    const d = this.fwd.subVectors(this.turretTarget, eye);
    this.yaw = yawTo(d.x, d.z);
    this.pitch = clamp(Math.atan2(d.y - lift, Math.hypot(d.x, d.z)), -.9, .5);
  }

  /** Resolve after the seat/chase camera has moved. Pick the point under the
   * lens, then let the simulation check the path from the vehicle to it. */
  private aimTurret(s: Soldier, v: Vehicle) {
    const inp = this.input, m = this.m, eye = this.camera.position;
    const pivot = this.turretPivot, dir = this.fwd;
    const len = cannonOrigin(v, pivot);
    this.camera.getWorldDirection(dir);
    const reach = CANNON_RANGE + len + eye.distanceTo(pivot);
    const depth = m.trace(s.team, eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, reach, v, s).t;
    const target = this.turretTarget.copy(eye).addScaledVector(dir, depth);
    const dx = target.x - pivot.x, dy = target.y - pivot.y, dz = target.z - pivot.z;
    // A chase camera can see objects between itself and the back of the
    // vehicle. Never turn around to shoot one of those.
    if (dx * dir.x + dz * dir.z > .1) {
      this.turretView = v;
      v.turretYaw = yawTo(dx, dz);
      v.turretPitch = Math.atan2(dy, Math.hypot(dx, dz));
    } else {
      this.turretView = null;
      v.turretYaw = this.yaw;
      v.turretPitch = this.pitch;
    }
    if (!inp.active || this.lookFrozen || inp.hit('KeyX') || inp.hit('KeyE')) return;
    if (inp.buttons[0] || inp.btnPressed[0]) {
      if (m.fireCannon(v, s)) this.shake = Math.max(this.shake, v.spec.gun === 2 ? .9 : .35);
      else if (inp.btnPressed[0] && (v.ammo <= 0 || v.gunOut)) m.ev.emit('dry');
    }
  }

  private updateVehicle(s: Soldier, v: Vehicle, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    this.ads = 0;
    if(v.mech){
      this.pitch=clamp(this.pitch,-1.18,.76);
      v.turretYaw=this.yaw; v.turretPitch=this.pitch;
      v.throttle=on?clamp(+inp.down('KeyW')-+inp.down('KeyS')+inp.moveY,-1,1):0;
      v.steerIn=on?clamp(+inp.down('KeyA')-+inp.down('KeyD')-inp.moveX,-1,1):0;
      if(on && !this.freeLook && (inp.buttons[0] || inp.btnPressed[0]) && m.fireCannon(v,s))
        this.shake=Math.max(this.shake,v.mech.frame==='siege'?.62:.17);
      if(on && (inp.hit('KeyF') || inp.hit('KeyX')))m.mechs?.activate(v);
      const arena=m.mechs?.arena;
      if(on && inp.hit('KeyE') && !arena && this.autoBoardAt!==m.time){m.exitVehicle(s);return;}
      this.prompt='[LMB] Fire · [F] '+MECH_FRAMES[v.mech.frame].ability+' · [C] Camera'+(arena?'':' · [E] Exit');
      return;
    }
    const mount = v.mountAt(s.seat);
    if (!mount) this.pitch = clamp(this.pitch, -0.9, 0.5);
    const heading = this.ride.pose(v).yaw;
    if (v.operator !== s) this.yaw += angleDiff(this.prevVYaw, heading);
    this.prevVYaw = heading;
    if (mount) {
      setMountAim(v, mount, this.yaw, this.pitch);
      this.yaw = mount.yaw;
      this.pitch = mount.pitch;
      if (on && !this.freeLook && !inp.hit('KeyX') && !inp.hit('KeyE') && (inp.buttons[0] || inp.btnPressed[0])) {
        if (m.fireMount(v, s)) this.shake = Math.max(this.shake, mount.kind === 'missile' ? .58 : .21);
        else if (inp.btnPressed[0] && (mount.ammo <= 0 || v.gunOut)) m.ev.emit('dry');
      }
    }
    if (s.seat === 0) {
      let th = 0, st = 0;
      if (inp.active) {
        if (inp.down('KeyW')) th += 1; if (inp.down('KeyS')) th -= 1;
        if (inp.down('KeyA')) st += 1; if (inp.down('KeyD')) st -= 1;
        th = clamp(th + inp.moveY, -1, 1); st = clamp(st - inp.moveX, -1, 1);
        if (v.spec.move === 'air') v.lift = (inp.down('Space') ? 1 : 0) - (inp.down('ControlLeft') ? 1 : 0);
      } else v.lift = 0;
      v.braking=on && v.spec.move!=='air' && inp.down('Space');
      v.throttle = th; v.steerIn = st;
      if (on && inp.hit('KeyH') && !v.hornT) { v.hornT = 0.8; m.ev.emit('horn'); }
      if (on && inp.hit('KeyI') && v.spec.move === 'ground') {
        v.lights = !v.lights;
        m.notice(v.lights ? 'Lights on' : 'Lights off');
      }
      if (on && inp.hit('KeyL')) { const n = m.dismountPassengers(v); m.notice(n ? `${n} passenger${n === 1 ? '' : 's'} getting out` : v.spec.move === 'air' && v.alt > 3.5 ? 'Land first' : 'Nobody to let out'); }
      if (v.spec.move === 'air') this.prompt = '[Space] Climb · [Ctrl] Descend · ' + (v.alt > 3.5 ? 'Land to exit' : '[E] Exit');
      else if (v.spec.gun) this.prompt = (v.gunner ? v.gunner.name + ' on turret' : '[LMB] Fire cannon') + ' · [X] Gunner · [E] Exit';
      else this.prompt = v.spec.heal ? 'Park to heal and revive nearby soldiers · [E] Exit' : '[Space] Brake · [E] Exit';
      if (v.type==='truck' && !v.convoy) {
        const nearest = m.buildSite(s.team, v.pos.x, v.pos.z);
        const site = nearest && Math.hypot(v.pos.x - nearest.x, v.pos.z - nearest.z) <= CAMP.delivery ? nearest : null;
        const canUnload = site && m.deliveryTruck(site, v);
        const dist = Math.floor(Math.hypot(v.pos.x - HQ[s.team].x, v.pos.z - HQ[s.team].z));
        this.campAction = canUnload ? '[B] Unload at outpost' : site ? 'Camp nearby · build on foot' :
          v.cargo < FOB_COST ? 'Refill at HQ' : dist < CAMP.hq ? `Forward camp · ${dist}/${CAMP.hq} m from HQ` :
          'Forward camp · stop and exit to plan';
        this.prompt = this.campAction + ' · [Space] Brake · [E] Exit';
        if (on && inp.hit('KeyB')) {
          const error = site ? m.unloadSupplies(s,site) : v.cargo < FOB_COST ?
            'Refill at HQ or deliver to a camp within 30 m' : 'Stop and exit to plan a camp on foot';
          if (error) m.notice(error);
          else { m.notice('Supplies delivered',true); m.ev.emit('place'); }
        }
      }
      if (v.railLength) this.prompt='[W/S] Follow rail · first delivery +5 tickets · [E] Exit';
      if(v.freighter)this.prompt='[W/S] Sail · [Space] Brake · [E] Walk deck · Cargo '+Math.round(v.cargo);
      if (v.variant==='recovery') {
        if (on && inp.hit('KeyR')) {
          const prev=v.tow;
          m.notice(m.toggleTow(v));
          if(prev!==v.tow)m.ev.emit('hitch',!!v.tow);
        }
        this.prompt = v.tow ? 'Hull '+Math.ceil(100*v.tow.hp/v.tow.spec.hp)+'% · Park to repair · [R] Release' : '[R] Attach within 13 m · [Space] Brake · [E] Exit';
      } else if (!v.railLength && v.spec.move==='ground' && (v.mob<0.6 || v.hp<v.spec.hp*0.6) &&
        m.vehicles.some(t=>t.alive && t.team===v.team && t.variant==='recovery')) {
        if (on && inp.hit('KeyR')) v.requested=!v.requested;
        this.prompt=v.requested?'Recovery requested · [E] Exit and clear seats · [R] Cancel':'[R] Request recovery · [E] Exit';
      }
      if (m.battle.fuel && v.spec.move === 'ground') this.prompt = 'Fuel '+Math.ceil(v.fuel)+'% · '+this.prompt;
      if (v.passengers && !(v.spec.move === 'air' && v.alt > 3.5)) this.prompt += ' · [L] Passengers out';
    } else if (mount) {
      this.prompt = v.spec.move === 'air' && v.alt > 3.5 ? 'Land to exit' : '[E] Exit';
    } else if (v.gunner === s) {
      this.prompt = 'Gunner · [LMB] Fire · [X] Drive · [E] Exit';
    } else if (v.spec.gun) this.prompt = 'Passenger · [X] Gunner · [E] Exit';
    else this.prompt = v.spec.move === 'air' && v.alt > 3.5 ? 'Land to exit' : '[E] Exit';
    if (on && inp.hit('Digit0')) m.notice(parkOrRequest(m,s));
    if(s.seat===0) {
      if(v.parked)this.prompt=(this.campAction ? this.campAction + ' · ' : '') + 'Parked · [0] Start engine · [E] Exit';
      else if(Math.abs(v.speed)<0.75 && v.alt<=0.3 && !v.tow)this.prompt+=' · [0] Park';
    } else if(v.stopUntil>m.time)this.prompt='Stopping · [E] Exit';
    else if(v.driver?.ai&&v.spec.move==='ground'&&!v.railLength&&!v.afloat)this.prompt+=' · [0] Request stop';
    const deck=v.promenade&&s===v.driver&&v.alt>3.5;
    if(deck)this.prompt='[E] Walk the observation deck · [Ctrl] Descend · [Space] Climb';
    if (!v.spec.gun) {
      const next = v.nextSeat(s.seat);
      const role = v.mounts.length ? v.seatRole(next) : 'Switch seat';
      const block = v.switchBlock(s.seat);
      const change = '[X] ' + role + (block ? ' (' + block + ')' : '');
      const fire = !mount ? '' : v.gunOut ? 'Weapon disabled · ' : mount.ammo <= 0 ? 'Rearm at HQ · ' :
        mount.kind === 'missile' ? '[LMB] Launch missile · ' : '[LMB] Fire · ';
      this.prompt = fire + change + ' · ' + this.prompt;
    }
    if (on && inp.hit('KeyX')) m.switchSeat(s);
    if (on && inp.hit('KeyE')) {
      if(deck)m.exitVehicle(s,false,true);
      else if(v.spec.move==='air'&&v.alt>3.5)m.notice('Too high — land first');
      else m.exitVehicle(s);
    }
    s.speed = 0;
  }

  private safeBoom(ox:number,oy:number,oz:number,x:number,y:number,z:number) {
    const len=Math.hypot(x,y,z);
    if (len<0.01) return 0;
    const dx=x/len, dy=y/len, dz=z/len;
    const radius=lensRadius(this.camera);
    let reach=len;
    // A moving deck isn't in the static collision grid. Limit the chase
    // camera to the rider's side of the floor even when looking straight up.
    const plane=this.m.colossus?.platforms.floor(this.m.player);
    if(plane!==undefined && dy<0)reach=Math.min(reach,Math.max(0,(oy-plane-radius)/-dy));
    return this.sweep.distance(this.m,ox,oy,oz,dx,dy,dz,reach,radius,undefined,true);
  }

  /** Resolve lag against the actual hull, so the pivot cannot drift around
   * a corner and pull the camera through the wall during a fast turn. */
  private clearVehicleView(v:Vehicle, follow:number, dt:number) {
    const p=this.camera.position, radius=lensRadius(this.camera);
    const pos=this.ride.pose(v).pos;
    const x=pos.x, y=pos.y+v.spec.height+radius, z=pos.z;
    const dx=p.x-x, dy=p.y-y, dz=p.z-z, len=Math.hypot(dx,dy,dz);
    if(len<.001)return;
    const safe=this.sweep.distance(this.m,x,y,z,dx/len,dy/len,dz/len,len,radius,v);
    const ratio=safe/len;
    this.vehicleBoom=!follow || this.vehicleBoom<0 || ratio<this.vehicleBoom ? ratio :
      damp(this.vehicleBoom,ratio,8/follow,dt);
    if (this.vehicleBoom>.99999 && ratio===1) this.vehicleBoom=1;
    p.set(x+dx*this.vehicleBoom,y+dy*this.vehicleBoom,z+dz*this.vehicleBoom);
  }

  private updateCamera(s: Soldier, dt: number) {
    s.showBody = false;
    const cam = this.camera, m = this.m;
    const settings=this.settings.data;
    const intensity=settings.reducedMotion?0:clamp(settings.motionIntensity??1,0,1);
    const sway=intensity*(settings.cameraSway??1);
    const follow=intensity*clamp(settings.followSmoothing??.55,0,1);
    const sh = intensity * this.shake * this.shake * settings.shake;
    if (!intensity) this.landDip = 0;
    // breathing and flinch: slow drift of the view when out of breath or pinned (never with reduced motion)
    this.wob += dt;
    const tired = this.settings.data.tiredFx ? clamp((0.4 - s.stamina) / 0.4, 0, 1) : 0;
    const wamp = s.state !== 'alive' ? 0 : sway * (tired * 0.006 + s.suppress * 0.007 * settings.suppressFx);
    // Sample a continuous, bounded impulse at render time. Random samples
    // every frame made the same impact buzz harder on high refresh panels.
    const jx = sh*(.013*Math.sin(53*this.wob)+.006*Math.sin(86*this.wob)) + Math.sin(this.wob*5.3)*wamp + this.freePitch;
    const jy = sh*(.011*Math.sin(47*this.wob+.8)+.005*Math.sin(77*this.wob)) + Math.sin(this.wob*3.1+1)*wamp*.8 + this.freeYaw;
    let fov = this.settings.data.fov;
    const speed=s.gait.speed, sprint=s.sprinting && !s.vehicle ? smoothstep(1.6,6,speed) : 0;
    this.sprintView=damp(this.sprintView,sprint,9,dt);
    if (s.vehicle && s.state === 'alive') {
      const v = s.vehicle;
      const pose = this.ride.pose(v);
      const mount = v.mountAt(s.seat);
      // Frame a parked crew more closely, then widen back out as the vehicle accelerates.
      // Ease the distance change when braking or hitting a solid obstacle.
      const reset = !follow || this.camLag.distanceToSquared(pose.pos)>60*60;
      this.framingSpeed = reset ? Math.abs(pose.speed) : damp(this.framingSpeed,Math.abs(pose.speed),7/follow,dt);
      const close = !v.mech && (v.type === 'truck' || v.type === 'medic' || v.type === 'apc' || v.type === 'tank')
        ? 1 - smoothstep(0, 8, this.framingSpeed) : 0;
      const dist = v.spec.cam[0] * (1 - .32 * close);
      // Keep heads clear of the reticle when the crew is framed up close.
      const up = mount ? Math.max(v.spec.cam[1], mount.y + 1.32) + (v.type === 'heli' || v.variant === 'plane' ? 3.5 * Math.abs(Math.sin(this.pitch)) : 0)
        : v.operator === s ? v.spec.cam[1] + .35 * close : v.spec.cam[1] * (1 - .35 * close);
      const toggle = this.input.active && this.input.hit('KeyC');
      const keepTarget = (toggle || (this.cockpit && this.viewedSeat!==s.seat)) && this.turretView === v && v.operator === s &&
        !this.freeLook && !this.input.mouseDX && !this.input.mouseDY;
      if (toggle) {
        this.cockpit = !this.cockpit;
        if(v.mech)this.mechCockpit=this.cockpit;
        // Chase offset is along the sight line, so aim from its raised pivot.
        if (keepTarget && !this.cockpit) this.faceTurretTarget(pose.pos, up);
      }
      const cp = Math.cos(this.pitch);
      const fx = -Math.sin(this.yaw) * cp, fy = Math.sin(this.pitch), fz = -Math.cos(this.yaw) * cp;
      if (this.cockpit) {
        this.vehicleBoom=-1;
        this.camLag.copy(pose.pos);
      }
      if(this.cockpit && v.mech){
        cam.position.copy(pose.pos);cam.position.y+=mechEye(v);
        const step=sway*Math.min(1,Math.abs(pose.speed)/7);
        cam.position.y+=step*.05*Math.sin(pose.wheelSpin*2);
        cam.rotation.set(this.pitch+jx,this.yaw+jy,step*.009*Math.cos(pose.wheelSpin));
      } else if (this.cockpit && s.seat!==0 && mount && v.variant === 'plane') {
        // Keep the rear gunner clear of the tailplane.
        cam.position.set(0,2.13,v.spec.hz+.2)
          .applyEuler(this.seatBasis.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')).add(pose.pos);
        cam.rotation.set(this.pitch + jx, this.yaw + jy, 0);
      } else if (this.cockpit && s.seat!==0 && mount) {
        // Keep the sight just above the barrel, even at steep downward angles.
        mountPivot(pose, mount, cam.position);
        cam.position.addScaledVector(this.fwd.set(Math.sin(this.yaw) * fy, cp, Math.cos(this.yaw) * fy), .22);
        cam.position.addScaledVector(this.fwd.set(fx, fy, fz), -.08);
        cam.rotation.set(this.pitch + jx, this.yaw + jy, 0);
      } else if (this.cockpit) {
        // Look out from this seat, including side-facing benches and the rotating crew station.
        // Give the solo driver the same clear view over the rotating station
        // as the gunner, including when looking back over the hull.
        const operating = v.operator === s && s.seat!==0;
        const localYaw = seatTransform(v, operating ? 1 : s.seat, cam.position, pose.yaw);
        if (!mount && (this.viewedVehicle !== v || this.viewedSeat !== s.seat) && v.operator !== s) {
          this.yaw = pose.yaw + localYaw;
          this.pitch = s.seat===0 ? -.19 : -.08;
        }
        this.viewedVehicle = v;
        this.viewedSeat = s.seat;
        cam.position.y += operating ? 1.29 : 1.12;
        const forward=s.seat===0?-.055:.11;
        cam.position.x -= Math.sin(localYaw)*forward;
        cam.position.z -= Math.cos(localYaw)*forward;
        if(mount?.kind==='missile'){
          // Retain the pilot seat near level flight. Ease the sight out past
          // the cowling and window struts at the edges of the pod arc.
          const lateral=Math.abs(angleDiff(pose.yaw,this.yaw))/mount.arc;
          const clear=Math.max(smoothstep(.08,.36,Math.abs(this.pitch)),smoothstep(.45,.86,lateral));
          cam.position.lerp(this.fwd.set(0,1.68,-v.spec.hz),clear);
        }
        cam.position.applyEuler(this.seatBasis.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')).add(pose.pos);
        if (keepTarget) this.faceTurretTarget(cam.position);
        this.seatPitch=v.operator===s ? 0 : damp(this.seatPitch,clamp(pose.pitch*.48,-.19,.19),11,dt);
        this.seatRoll=damp(this.seatRoll,clamp(pose.roll*.52,-.15,.15),9,dt);
        cam.rotation.set(this.pitch + jx + sway*this.seatPitch, this.yaw + jy, sway*this.seatRoll);
      } else {
        this.viewedSeat = -1;
        // Integrate the spring against a moving pivot. Treating the target
        // as stationary for a whole frame made the gap pulse at uneven FPS.
        if (reset) this.camLag.copy(pose.pos);
        else if (dt>0) {
          const k=8*dt/follow, weight=-Math.expm1(-k);
          this.camLag.lerp(pose.pos,weight)
            .addScaledVector(this.lastPivot.sub(pose.pos),weight/k-(1-weight));
        }
        cam.position.copy(this.camLag);
        cam.position.x-=fx*dist; cam.position.z-=fz*dist;
        // A vertical-only offset would put the aircraft across the sights
        // when the door gunner looks straight down.
        if (mount) cam.position.addScaledVector(this.fwd.set(Math.sin(this.yaw) * fy, cp, Math.cos(this.yaw) * fy), up);
        else cam.position.y += up;
        cam.position.y=Math.max(cam.position.y-fy*dist,m.terrain.heightAt(cam.position.x,cam.position.z)+.7);
        this.clearVehicleView(v,follow,dt);
        cam.rotation.set(this.pitch + jx, this.yaw + jy, 0);
      }
      this.lastPivot.copy(pose.pos);
      fov += intensity*Math.min(8,this.framingSpeed*.27);
    } else {
      this.viewedVehicle = null;
      const down = s.state !== 'alive';
      const fall = !down && !s.swimming ? smoothstep(0, 0.32, s.knockdownT) : 0;
      const move=this.traversalView.update(dt,s.gait,this.ads);
      const target=down ? .4 : s.swimming ? 1.62 : s.prone ? .34 : s.crouch ? s.eye : 1.62 - 1.2*fall;
      this.eyeH=damp(this.eyeH,target,down?6:move.quiet?15:s.prone?7:12,dt);
      // Lowering the collision column is immediate. Keep a lagging eye
      // beneath a lintel even if we crossed it in that same frame.
      if ((s.prone || s.crouch) && this.eyeH + this.stepOffset + .1 > s.bodyHeight) {
        const head=s.pos.y+this.eyeH+this.stepOffset+.1;
        const roof=m.col.ceiling(s.pos.x,s.pos.z,.399,s.pos.y+s.bodyHeight,head);
        if(roof<head)this.eyeH=roof-s.pos.y-this.stepOffset-.1;
      }
      const grounded = this.onGround && !down && !fall && !s.swimming && !s.climbing;
      const evade = s.gait.dodge * (1-this.ads);
      this.bobWeight=damp(this.bobWeight,grounded?smoothstep(0,4,speed)*(1-evade)*(1-move.quiet):0,17,dt);
      const bobAmp=this.bobWeight*(.014+.01*this.sprintView)*(1-.8*this.ads)*intensity*settings.headBob;
      // Compress after contact, then recover with the controller's landing envelope.
      this.compression=damp(this.compression,grounded?Math.min(.16,this.landDip):0,28,dt);
      const compression=this.compression*(1-.73*Math.max(s.gait.roll,s.gait.combatDive));
      const dip=intensity*((compression+move.dip)*(settings.landingMotion??1) + .094*evade);
      this.bank=damp(this.bank,grounded?clamp(-s.gait.accelSide*.00074+s.gait.turnRate*.0014,-.018,.018)*(1-move.quiet):0,11,dt);
      const y = s.pos.y + this.eyeH + this.stepOffset - dip - Math.cos(this.bob * 2) * bobAmp;
      this.lean = this.stance.placeEye(m,s,cam,this.sweep,y,this.lean,dt);
      const roll = down || fall ? (sway ? damp(cam.rotation.z, sway*(down?.5:.36*fall),down?5:12,dt) : 0)
        : Math.sin(this.bob)*bobAmp*.19+sway*(this.bank*(1-this.ads)-this.lean*.15-.023*evade*s.gait.dodgeSide+move.roll);
      cam.rotation.set(this.pitch + this.recoilP + jx, this.yaw + this.recoilY + jy, roll);
      if (!down) fov = lerp(fov, fov / this.zoomFor(s), this.ads) + intensity*Math.max(this.sprintView*3 + evade*2,move.fov);
      if(this.watchingDrop){
        const t=m.time-m.mechs!.arriving!.impact;
        const focus=smoothstep(-2.26,-1.24,t)*(1-smoothstep(-.04,.49,t));
        fov-=intensity*focus*Math.min(15,Math.max(0,fov-61));
      }
    }
    this.eyePosition.copy(cam.position);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = damp(cam.fov, fov, 12, dt); cam.updateProjectionMatrix(); }
  }

  // Pick the angle once, so an interrupted cheer never drags the player's
  // camera after the teammate. Leave room on the side they're standing on.
  private frameCelebration(s:Soldier) {
    const frame={until:s.celebrationUntil,angle:.18,x:0,z:0,back:0};
    const friend=this.m.celebrations.audience.partnerFor(s);
    if(!friend||this.camera.aspect<1||friend.dist2(s)>9**2)return frame;
    const dx=friend.pos.x-s.pos.x,dz=friend.pos.z-s.pos.z;
    const side=dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw);
    const ahead=-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw);
    const length=Math.hypot(dx,dz);
    const share=Math.min(.31,1.35/length);
    frame.angle=(side<0?-1:1)*clamp(Math.atan2(ahead,Math.abs(side))+.58,.16,1.26);
    frame.x=dx*share;
    frame.z=dz*share;
    frame.back=clamp(length*.11+ahead*.11,.18,1.35);
    return frame;
  }

  /** Apply the chase offset once, after all eye-level game interactions.
   * Wall clearance and a magnified lens never change the saved preference. */
  private presentPerspective(s: Soldier, dt: number) {
    const cam=this.camera, settings=this.settings.data;
    // Frame the performer after processing interactions at eye level. Orbit
    // only the lens, leaving the player's facing and saved view unchanged.
    if(activeCelebration(s,this.m.time)){
      const {x,y,z}=s.pos, target=y+1.03;
      if(this.poseFrame?.until!==s.celebrationUntil)this.poseFrame=this.frameCelebration(s);
      const frame=this.poseFrame,weight=clamp(1-Math.abs(this.poseOrbit),0,1);
      const distance=Math.max(2.12,Math.max(1.57,1.14/cam.aspect)/Math.tan(cam.fov*Math.PI/360))+frame.back*weight;
      const yaw=s.yaw+this.poseOrbit+Math.PI+frame.angle;
      let best=0,angle=yaw;
      for(const offset of [0,1.24,-1.24,Math.PI]){
        const a=yaw+offset;
        const reach=this.safeBoom(x,target,z,Math.sin(a)*distance,.27,Math.cos(a)*distance);
        if(reach>best){best=reach;angle=a;}
        if(reach>distance*.88)break;
      }
      if(best>1){
        const scale=Math.min(1,best/Math.hypot(distance,.27));
        cam.position.set(x+Math.sin(angle)*distance*scale,target+.27*scale,z+Math.cos(angle)*distance*scale);
        const share=angle===yaw&&scale>.88?weight:0;
        cam.lookAt(x+share*frame.x,target,z+share*frame.z);
        s.showBody=true;
        return;
      }
    }
    const follow=settings.reducedMotion ? 0 : clamp(settings.motionIntensity,0,1)*clamp(settings.followSmoothing,0,1);
    // Pull the shoulder camera in with the same clock that raises the gun.
    // At the eye the normal first-person rig owns the sight. No preference
    // change or scope overlay is needed for ordinary reflex and iron sights.
    const useSights=!this.input.touchMode && !settings.shoulderAim && s.slot.def.kind==='gun';
    const chase=useSights ? (settings.reducedMotion ? Number(this.ads<.5) : 1-smoothstep(0,.94,this.ads)) : 1;
    if (this.thirdPerson && chase>0 && !s.vehicle && s.state === 'alive' && s.knockdownT<=0 && !this.scoped) {
      const g=s.gait;
      const working=s.climbing || s.vaulting || g.mode==='scramble' || !!s.dragging || this.using || this.treatProg>0;
      this.interactionView=damp(this.interactionView,working?1:0,12,dt);
      const activity=follow*this.interactionView*(1-this.ads);
      const travel=Math.max(g.roll,g.combatDive,g.slide,g.chainJump,g.wallRun,g.wallKick);
      let aimDistance=1.72;
      if (this.input.touchMode && this.ads>0) {
        // Allow for the shoulder offset and the outside of the pack in
        // the clear middle 36% of the touch layout. Scope views use the eye.
        const halfFov=settings.fov*Math.PI/(360*Math.min(1.8,s.slot.def.zoom));
        aimDistance=clamp((.54+.55)/(.36*cam.aspect*Math.tan(halfFov)),1.72,4.6);
      }
      const dist=lerp(clamp(Number(settings.chaseDistance)||3.1,2,5)+.32*follow*Math.max(this.sprintView,travel),aimDistance,this.ads)+.38*activity;
      // Look out over the exposed shoulder while peeking. A blocked lean
      // against a side wall instead keeps the camera on the open side.
      const peek = Math.abs(s.wallSide) > .55 ? -Math.sign(s.wallSide) : Math.sign(s.lean) || this.shoulder;
      const yaw=this.yaw+this.freeYaw,pitch=clamp(this.pitch+this.freePitch,-1.5,1.5);
      const p=cam.position;
      // Withdraw the shoulder before a wall beside the player can collapse
      // the entire boom. While running, frame the body from the open side.
      // The final boom sweep still decides clearance behind the player.
      const sn=Math.sin(yaw),cs=Math.cos(yaw),radius=lensRadius(cam);
      const room=this.sweep.distance(this.m,p.x,p.y,p.z,cs*this.shoulder,0,-sn*this.shoulder,1.12,radius);
      const preferred=this.shoulder*smoothstep(.14,1.12,room);
      const open=follow ? Math.max(g.wallRun,.68*g.wallKick)*(1-this.ads) : 0;
      const shoulder=lerp(lerp(preferred,peek,s.wallBrace),-.88*g.wallSide,open);
      this.shoulderOffset=follow && this.boom>0 ? damp(this.shoulderOffset,shoulder,7/follow,dt) : shoulder;
      // A vertical orbit would end underneath the pack. Keep the lens
      // above the boots and farther outboard as the sight turns skyward.
      // At ground level the usual sweep can still pull in to eye view.
      const low=1-smoothstep(.34,1.08,this.eyeH);
      const high=smoothstep(.32,1.26,pitch)*(1-low);
      const offset=this.shoulderOffset*(lerp(.65,.54,this.ads)-.32*activity+.18*high+.12*low);
      // Restrict the lag to a short translation, before sweeping the boom.
      // The camera always pulls inward immediately if an obstacle appears.
      const trail=this.trail;
      if(follow){
        trail.x=damp(trail.x,-s.gait.vx*.047*follow,10/follow,dt);
        trail.z=damp(trail.z,-s.gait.vz*.047*follow,10/follow,dt);
        trail.clampLength(0,.32);
      }else trail.setScalar(0);
      const orbit=lerp(dist,lerp(1.65,1.3,this.ads),high);
      const back=orbit*Math.cos(pitch)+high*lerp(.34,.28,this.ads);
      // The other wall of a narrow passage may block the open shoulder
      // too. Clip the combined offset and lag before shortening the boom.
      const lateral=trail.x*cs-trail.z*sn;
      const across=(offset+lateral)*this.shoulder;
      const sideRoom=across<0?this.sweep.distance(this.m,p.x,p.y,p.z,-cs*this.shoulder,0,sn*this.shoulder,-across,radius):room;
      const side=this.shoulder*clamp(across,-sideRoom,room)-lateral;
      const x=back*sn+side*cs+trail.x;
      const z=back*cs-side*sn+trail.z;
      const lift=lerp(.53,.21,this.ads)+.16*activity+.1*low-dist*Math.sin(pitch);
      const y=lerp(lift,Math.max(lift,-this.eyeH*.65),high);
      const len=Math.hypot(x,y,z);
      const free=this.safeBoom(p.x,p.y,p.z,x*chase,y*chase,z*chase);
      // The return needs a little extra space. Tiny movements at a door
      // edge should not alternate the body and foreground every frame.
      this.closeQuarters=free < (this.closeQuarters ? 1.06 : .8);
      if(this.closeQuarters){this.boom=0;return;}
      const start=(this.input.touchMode || this.freeLook) && !this.boom ? len : Math.max(this.boom,.88);
      this.boom=!follow || free<start ? free : damp(start,free,9/follow,dt);
      if (this.boom>.8) {
        const scale=this.boom/len;
        p.x+=x*scale; p.y=s.swimming || MAP.id==='sounding' ? p.y+y*scale:Math.max(0.24,p.y+y*scale); p.z+=z*scale;
        s.showBody=true;
      }
    } else {this.boom=this.interactionView=0;this.closeQuarters=false;this.trail.setScalar(0);}
  }
}
