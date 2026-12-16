import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { hunterLook } from '../core/Hunts';
import { undeadLook } from '../core/HollowNight';
import { angleDiff, clamp, damp, lerp, smoothstep } from '../core/math';
import { turnToward } from '../sim/Facing';
import type { SocialEmote } from './Emotes';
import type { SignatureId } from '../core/Celebrations';
import { airResponse, clipFootMotion, integrateStride } from '../sim/FootMotion';
import { MovementActions } from '../sim/MovementActions';
import { CLASS_CHARACTER } from '../render/creatures/Species';
import { ViewModel } from '../render/ViewModel';
import { presentation } from '../render/viewmodel/Poses';
import { WATER_Y } from '../world/Layout';
import { CampActor, type Emote } from './CampActor';

export { CampActor, type Emote };

const INTRO_KEY = 'frontline.warcamp.arrival.v1';
const INTRO_SECONDS = 3.6;
const ZERO = new THREE.Vector3();

/** A peaceful walk through headquarters. The avatar never joins a Match. */
export class Walker {
  keep?:import('./KeepPlan').KeepPlan;
  leaveKeep?:()=>void;
  x = 0;
  y: number;
  z = 27;
  yaw = 0;
  pitch = -.125;
  first = false;
  visible = true;
  actor!: CampActor;
  item = '';
  binoculars: 'held'|'toggle'|'' = '';
  opticZoom = 4;
  private lift = 0;
  get usingBinoculars() { return !!this.binoculars || this.lift > 0; }
  get looking() { return this.lift >= .82; }
  private get magnification() { return lerp(1,this.opticZoom,smoothstep(.68,1,this.lift)); }
  rangePose: 'standing'|'wall'|'prone'='standing';
  rangeZoom=1;
  rangeSwing=0;
  rangeFinish?: import('../render/LootAppearance').FieldFinish;
  private lowerBy=0;
  private look!: Look;
  get outfit() { return {...this.look}; }
  private hands?: ViewModel;
  private readonly motion = { velX:0, velZ:0, stepX:0, stepZ:0 };
  private readonly actions = new MovementActions();
  velY = 0;
  private sway = 0;
  private compression = 0;
  private grounded = true;
  private smoothY: number;
  private arm = Infinity;
  private transition = 1;
  private posing = false;
  private poseView = 0;
  private facing?: number;
  private elapsed = 0;
  private beer = 0;
  private wobble = 0;
  get tipsy() { return Math.ceil(this.beer); }
  drink(beer:boolean) {
    this.beer=beer?20:0;
    this.wobble=0;
    if(beer)this.game.audio.hiccup();
  }
  private tableAspect = 0;
  private tableEdge = 0;
  private tableReach = 0;
  private hit = {t:0,nx:0,ny:0,nz:0,mat:0};
  private offset = new THREE.Vector3();
  get intro() { return this.elapsed < INTRO_SECONDS; }
  get performing() { return this.posing; }
  get heading() { return this.facing??this.yaw; }

  constructor(private game: Game) {
    this.first = game.settings.data.thirdPerson === false;
    this.smoothY = this.y = this.floor(game.terrain.heightAt(this.x,this.z));
    this.appearance(game.choice.cls);
    try {
      if (localStorage.getItem(INTRO_KEY)) this.skip();
      else localStorage.setItem(INTRO_KEY, '1');
    } catch { /* Play without persistence in a restricted browser. */ }
    this.tick(0,0,0,0,0,false,false);
  }

  private clearHands() {
    if (!this.hands) return;
    if (this.game.gr.viewmodel === this.hands) this.game.gr.removeViewmodel();
    this.hands.dispose();
    this.hands = undefined;
  }
  dispose() {
    this.stowBinoculars();
    this.tableView(false);
    this.clearHands();
    this.actor.dispose();
  }

  appearance(cls: ClassId, look = hunterLook(this.game.career.data.look,undefined,this.game.career.data.regalia?.equipped,cls)) {
    this.stowBinoculars();
    this.posing=false;
    this.facing=undefined;
    this.actor?.dispose();
    this.clearHands();
    const skin=this.game.hollow?.skin;
    this.look = skin ? undeadLook(look,skin) : {...look};
    this.actor = new CampActor(this.game, 1, cls, this.look,true);
    this.actions.reset(this.actor.soldier.gait);
  }
  cancelActions() { this.actions.cancel(this.actor.soldier.gait); }
  /** A voluntary gesture borrows third person. Looking around orbits the
   * character without turning the greeting away from its recipient. */
  perform(name:SocialEmote|SignatureId|'idle') {
    this.stowBinoculars();
    this.skip();
    if(!this.posing && name!=='idle')this.facing=this.yaw;
    this.posing=name!=='idle';
    if(this.posing && this.grounded) {
      this.cancelActions();
      this.motion.velX=this.motion.velZ=0;
    }
    this.actor.emote(name);
  }
  emote(name: Emote) {
    this.stowBinoculars();
    this.skip();
    this.posing=false;
    this.actor.emote(name);
    if (name !== 'idle') this.first = false;
  }
  toggle() {
    this.stowBinoculars();
    this.skip();
    if(this.posing){
      this.perform('idle');
      this.first=false;
    }
    this.first = !this.first;
    this.game.settings.set('thirdPerson',!this.first);
  }
  poseFirst(first: boolean) {
    this.stowBinoculars();
    this.skip();
    if(this.posing)this.perform('idle');
    this.first = first;
    this.transition = first ? 0 : 1;
    this.arm = Infinity;
  }
  /** Borrow the eye camera without changing the player's saved perspective. */
  toggleBinoculars(hold = false) {
    this.skip();
    if (this.posing) this.perform('idle');
    this.binoculars = this.binoculars ? '' : hold ? 'held' : 'toggle';
  }
  changeZoom(wheel = 0) {
    this.opticZoom = wheel ? clamp(this.opticZoom - 2*Math.sign(wheel),2,6)
      : this.opticZoom === 6 ? 2 : this.opticZoom + 2;
  }
  /** Menus can suspend the walker's tick halfway through a lift. */
  stowBinoculars() {
    if (!this.usingBinoculars) return;
    this.binoculars = '';
    this.lift = 0;
    this.transition = this.first ? 0 : 1;
    this.arm = Infinity;
    this.camera(0,0);
  }
  skip() { this.elapsed = INTRO_SECONDS; }
  teleport(x: number, z: number, yaw: number, surface?:number) {
    this.leaveKeep?.();
    this.stowBinoculars();
    this.drink(false);
    this.skip();
    this.posing=false;
    this.poseView=0;
    this.facing=undefined;
    this.x = clamp(x,-145,145);
    this.z = clamp(z,-145,145);
    this.yaw = yaw;
    this.pitch = -.125;
    this.smoothY = this.y = this.floor(surface??this.game.terrain.heightAt(this.x,this.z));
    this.motion.velX = this.motion.velZ = this.velY = this.sway = this.compression = 0;
    this.actions.reset(this.actor.soldier.gait);
    this.grounded = true;
    this.arm = Infinity;
    this.actor.emote('idle');
  }

  private floor(reference: number) {
    const {x,z,game} = this;
    if(this.keep)return this.keep.floor(x,z,reference);
    return Math.max(game.terrain.heightAt(x,z), game.col.groundTop(x,z,reference));
  }
  private advance(dt: number, dx: number, dz: number) {
    if(this.keep){this.keep.move(this,dx,dz);return;}
    const {game,x,z,y} = this;
    this.x = clamp(x + dx, -145, 145);
    this.z = clamp(z + dz, -145, 145);
    game.col.resolveCircle(this, .34, y, 1.76, .4);
    // Stay on the banks unless there is a solid crossing. Check the
    // walkable surface first, since the river bed may be far below it.
    let floor = this.floor(y);
    if (floor < WATER_Y - .32 || floor > y + .45) {
      this.x = x;
      this.z = z;
      floor = this.floor(y);
    }
    const rise = this.actions.rise(this,dt);
    if (rise > 0 && game.col.ceiling(this.x,this.z,.34,y+1.75,y+1.75+rise) < y+1.75+rise) this.velY = 0;
    else this.y += rise;
    if (this.y <= floor || (this.grounded && this.y - floor < .45)) {
      if (this.velY < -4) game.audio.land(false,this);
      this.grounded = true;
      this.y = floor;
      this.velY = 0;
    } else this.grounded = false;
  }

  tick(dt: number, moveX: number, moveForward: number, lookX: number, lookY: number, sprint: boolean,
    jump: boolean, dodge = false, tap?: {x:number; y:number}) {
    dt = clamp(dt,0,.1);
    const opts = this.game.settings.data;
    const length = Math.hypot(moveX, moveForward);
    // Swerve only on a voluntary stride, before the ordinary collision
    // solve. A hiccup at rest can rock the actor but never displace them.
    if(this.beer>0){
      const previous=this.beer;
      this.beer=Math.max(0,this.beer-dt);
      if(Math.floor((previous+2)/5)!==Math.floor((this.beer+2)/5))this.game.audio.hiccup();
      const t=20-this.beer;
      const sway=Math.sin(t*3.7)*.46+Math.sin(t*2.17)*.32+Math.sin(t*5.13)**9*.4;
      this.wobble=opts.reducedMotion?0:sway*Math.min(1,this.beer/3,t*4)*Math.min(1,opts.motionIntensity);
      if(this.grounded&&!dodge&&!jump){
        const angle=.47*this.wobble,c=Math.cos(angle),s=Math.sin(angle);
        [moveX,moveForward]=[c*moveX+s*moveForward,c*moveForward-s*moveX];
      }
    }
    if(this.posing && (length || jump || dodge))this.perform('idle');
    if (opts.reducedMotion || length || lookX || lookY || jump || dodge) this.skip();
    this.elapsed += dt;
    const magnification = this.magnification;
    this.yaw -= lookX / magnification;
    this.pitch = clamp(this.pitch + (opts.invertY ? lookY : -lookY) / magnification, -1.35, 1.25);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const q = this.motion, gait = this.actor.soldier.gait;
    const hero = CLASS_CHARACTER[this.actor.soldier.cls];
    const rate = this.grounded ? (length ? 18 : 36) : airResponse(!length,hero === 'squirrel');
    const launch = this.actions.begin(dt,this.grounded,jump&&!this.keep,hero);
    if (launch) {
      if (launch==='bound') this.actions.travel.launch(q,gait,true);
      if (launch === 'air') {
        this.actions.impulse(q,this.yaw,moveX,moveForward);
        gait.relaunch();
      }
      this.grounded = false;
      this.velY = this.actions.jumpSpeed;
      this.actor.emote('idle');
    } else if (dodge && (this.grounded ? this.actions.start(this.yaw,moveX,moveForward,tap)
      : this.actions.airDodge(hero,q,this.yaw,moveX,moveForward,tap))) {
      this.actor.emote('idle');
    }
    const pace = this.actions.pace(sprint ? 7.7 : 4.6,moveX,moveForward) / Math.max(1,length);
    integrateStride(q,(cos*moveX - sin*moveForward)*pace,(-sin*moveX - cos*moveForward)*pace,rate,dt);
    const catchStep = this.actions.blend(q,gait,this.yaw,dt);
    const {x,z} = this;
    const steps = Math.max(1, Math.ceil(dt * 60), Math.ceil(Math.hypot(q.stepX,q.stepZ)/.2));
    for (let i = 0; i < steps; i++) this.advance(dt / steps,q.stepX/steps,q.stepZ/steps);
    clipFootMotion(q,this.x-x,this.z-z);
    if (!this.grounded && this.actions.dodging) this.cancelActions();
    const distance = Math.hypot(this.x - x, this.z - z);
    const speed = distance / Math.max(dt,.0001);
    if(!this.posing && this.facing!==undefined) {
      this.facing=turnToward(this.facing,this.yaw,dt,11,18);
      if(Math.abs(angleDiff(this.facing,this.yaw))<.01)this.facing=undefined;
    }
    this.actor.tick(dt,this.x,this.z,this.heading,speed,this.y,this.posing?0:this.pitch * .48,!this.grounded);
    this.actor.root.rotation.z=-.17*this.wobble;
    if(this.actor.emoteName==='idle')this.posing=false;
    // Use the contacting boot's print so a splash or stone tap coincides
    // with the actual puddle or paver, even at the edge of a path.
    const ground = this.keep?'stone':dt > 0 ? this.game.groundTrails?.track(this.actor.soldier,this.game.terrain,this.game.col,true) : undefined;
    if(dt>0) this.game.actionEffects?.track(this.actor.soldier,opts.reducedMotion);
    if (this.grounded && (gait.contact>=0 || (catchStep && speed>.5))) {
      const surface = ground === 'stone' ? 'concrete' :
        ground ?? (this.y > this.game.terrain.heightAt(this.x,this.z) + .04 ? 'wood' : 'grass');
      this.game.audio.step(sprint || catchStep, !this.keep&&this.y < WATER_Y || ground === 'wet', surface,false,this);
    }
    this.camera(dt, speed);
  }

  /** Retract on contact, extend gently as the obstacle moves away. Check
   * the lens edges as well as the centre when passing through a doorway. */
  private clearance(origin: THREE.Vector3, dir: THREE.Vector3, length: number) {
    if (length < .01) return 0;
    const {x,y,z} = origin, {col,terrain} = this.game;
    let free = length;
    dir.normalize();
    if(this.keep)return this.keep.clearance(origin,dir,length);
    for (let i = 0; i < 5; i++) {
      const side = i === 1 ? .16 : i === 2 ? -.16 : 0;
      const a = x + Math.cos(this.yaw)*side, b = y + (i === 3 ? .14 : i === 4 ? -.14 : 0);
      const c = z - Math.sin(this.yaw)*side;
      if (col.raycast(a,b,c,dir.x,dir.y,dir.z,free,this.hit)) free = Math.max(0,this.hit.t - .21);
    }
    const ground = terrain.raycast(x,y-.18,z,dir.x,dir.y,dir.z,free,.26);
    return ground < free ? Math.max(0,ground-.12) : free;
  }

  /** Frame the player beside the war table without changing their look or chase camera. */
  tableView(active: boolean, dt = 0, edge = this.tableEdge) {
    const {camera} = this.game.gr;
    if (!active) {
      if (!this.tableAspect) return;
      this.tableAspect = 0;
      this.tableEdge = 0;
      camera.clearViewOffset();
      this.camera(0,0);
      return;
    }

    this.stowBinoculars();
    const {aspect} = camera;
    if (this.tableAspect !== aspect || this.tableEdge !== edge) {
      this.tableAspect = aspect;
      this.tableEdge = edge;
      const pos = camera.position.set(this.x,this.y+1.62,this.z);
      const off = this.offset.set(Math.sin(this.yaw)*3.1,1.23,Math.cos(this.yaw)*3.1);
      this.tableReach = this.clearance(pos,off,off.length());
      pos.addScaledVector(off,this.tableReach);
      camera.rotation.set(-.33,this.yaw,0,'YXZ');
      camera.fov = 63;
      // Wide panels such as the map can reach the old 80% framing point.
      // Leave room for the avatar's silhouette at the right of the screen.
      const limit=Math.max(.30,.5-.22/aspect);
      const shift = clamp(Math.max(.6/aspect - .24,edge + .17/aspect - .5),.08,limit);
      const lift = clamp((shift - .105)*.8,0,.12);
      camera.setViewOffset(aspect,1,-shift*aspect,lift,aspect,1);
      if (this.hands) this.hands.root.visible = false;
    }
    // Refresh the pose even when a new outfit was fitted while movement was paused.
    if (this.visible && this.tableReach > 1.5) {
      this.actor.tick(dt,this.x,this.z,this.heading,0,this.y,this.pitch*.48,!this.grounded);
      if(this.actor.emoteName==='idle')this.posing=false;
    } else this.actor.root.visible = false;
  }

  private camera(dt: number, speed: number) {
    const {camera} = this.game.gr, opts = this.game.settings.data, pos = camera.position;
    const reduced = opts.reducedMotion;
    const gait = this.actor.soldier.gait, intensity = reduced ? 0 : opts.motionIntensity;
    this.compression = damp(this.compression,gait.landing,28,dt);
    const dip = intensity*(.094*gait.dodge + .16*this.compression*opts.landingMotion);
    this.lift = reduced ? Number(!!this.binoculars) : clamp(this.lift + dt*(this.binoculars ? 3.5 : -5),0,1);
    const target = (this.first || this.binoculars) && !this.posing ? 0 : 1;
    this.transition = reduced ? target : clamp(this.transition + (target ? dt : -dt) * 4, 0, 1);
    const third = smoothstep(0,1,this.transition);
    const distance = clamp(opts.chaseDistance,2,5) * third;
    // Keep boots above the action bar, and away from the touch stick on a phone.
    this.poseView=reduced?Number(this.posing):damp(this.poseView,Number(this.posing),11,dt);
    const side = (.52-(camera.aspect<1?.52:.26)*this.poseView)*third;
    const back = Math.cos(this.pitch) * distance - .046 * third;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const off = this.offset.set(s * back + c * side, .38 * third - Math.sin(this.pitch)*distance, c * back - s * side);
    const base = this.y - (this.actor.emoteName === 'sit' ? .56 : 0) - .45*this.poseView*third;
    this.smoothY = reduced ? base : damp(this.smoothY,base,21,dt);
    const height=this.rangePose==='wall'?.33:this.rangePose==='prone'?1.15:0;
    this.lowerBy=reduced?height:damp(this.lowerBy,height,19,dt);
    pos.set(this.x,this.smoothY + 1.62 - dip-this.lowerBy,this.z);
    const reach = this.clearance(pos, off, off.length());
    this.arm = reduced || this.arm >= reach ? reach : damp(this.arm, reach, 14, dt);
    pos.addScaledVector(off,this.arm);
    const arrival = 1 - smoothstep(0,INTRO_SECONDS,this.elapsed);
    if (this.intro) {
      // Descend inside the gate, between the standards. Keep the skyline
      // in shot throughout the move from the high terrace to the shoulder.
      pos.x -= 3.22 * arrival;
      pos.y += 17.6 * arrival;
      pos.z -= 1.8 * arrival;
    }
    const roll = -.023*intensity*opts.cameraSway*gait.dodgeSide*gait.dodge+.041*this.wobble*opts.cameraSway;
    camera.rotation.set(this.pitch - .077*arrival,this.yaw - .055*arrival,roll,'YXZ');
    const baseFov = lerp(opts.fov + 2*intensity*gait.dodge, 69, arrival)/this.rangeZoom;
    // Scale the projected scene by the indicated factor at any user FOV.
    const zoom = this.magnification;
    const fov = zoom === 1 ? baseFov : Math.atan(Math.tan(baseFov*Math.PI/360)/zoom)*360/Math.PI;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    this.actor.root.visible = this.visible && (this.intro || this.arm > .94);
    if (this.hands) this.hands.root.visible = false;
    if (this.visible && !this.intro && third < .28 && !this.looking && (this.lift || this.item))
      this.hold(speed,third,dt);
  }

  /** Show the paws only during the lift or when practice supplies an item. */
  private hold(speed: number, third: number, dt: number) {
    const {gr,settings} = this.game;
    if (!this.hands) {
      this.hands = new ViewModel(gr.camera,0,this.look,settings);
      this.hands.setCharacter(CLASS_CHARACTER[this.actor.soldier.cls] ?? 'fox');
    }
    const vm = gr.viewmodel = this.hands, opts = settings.data;
    vm.practiceFinish(this.rangeFinish);
    vm.layer.resize(gr.camera.aspect,opts.viewFov);
    vm.root.visible = true;
    vm.models[vm.cur].mesh.visible = false;
    vm.cur = this.lift ? 'optic' : this.item;
    vm.modelFor(vm.cur).mesh.visible = true;
    // The battle-only visual effects start hidden on this independent rig.
    for (const child of vm.mount.children) if (child !== vm.models[vm.cur].mesh) child.visible = false;
    const pose = presentation(vm.cur);
    const phase = this.actor.soldier.walkPhase;
    const gait = this.actor.soldier.gait;
    this.sway = damp(this.sway,this.grounded ? Math.min(speed/4.6,1)*(1-gait.dodge) : 0,17,dt);
    const sway = opts.reducedMotion ? 0 : this.sway * opts.motionIntensity * opts.headBob * opts.viewSway;
    vm.mount.position.set(pose.at[0]+.019*sway*Math.sin(phase),pose.at[1]-.035-third-.011*sway*Math.cos(2*phase),pose.at[2]);
    vm.mount.rotation.set(...pose.angles);
    vm.motion.travel(dt,vm.mount,gait,opts,pose.weight);
    if (this.lift) {
      const up = smoothstep(0,.84,this.lift);
      vm.mount.position.y -= .21;
      vm.mount.position.multiplyScalar(1-up);
      vm.mount.position.z -= .09*up;
      const r = vm.mount.rotation;
      r.set(r.x*(1-up),r.y*(1-up),r.z*(1-up));
    }
    if(this.rangePose==='wall')vm.mount.position.y+=.038;
    if(this.rangePose==='prone')vm.mount.position.x-=.032;
    this.rangeSwing=Math.max(0,this.rangeSwing-dt);
    if(this.rangeSwing>0&&!opts.reducedMotion){
      const arc=Math.sin(this.rangeSwing/.31*Math.PI);
      if(vm.models[vm.cur].melee){
        vm.mount.position.x-=.22*arc;
        vm.mount.rotation.x-=.92*arc;
        vm.mount.rotation.y+=.49*arc;
      }else vm.mount.position.z+=arc*(this.rangePose==='standing'?.036:.013);
    }
    vm.mount.scale.setScalar(pose.scale);
    vm.mount.updateMatrix();
    for (const arm of vm.arms) {
      const socket = arm.side === 1 ? pose.right : pose.left;
      arm.group.visible = !!socket;
      if (socket) arm.solve(vm.mount,socket,ZERO,0,0,ZERO);
    }
  }
}
