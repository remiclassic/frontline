import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import { CLASS_CHARACTER } from '../render/creatures/Species';
import { ViewModel } from '../render/ViewModel';
import { presentation, type Item } from '../render/viewmodel/Poses';
import { WATER_Y } from '../world/Layout';
import { CampActor, type Emote } from './CampActor';

export { CampActor, type Emote };

const INTRO_KEY = 'frontline.warcamp.arrival.v1';
const INTRO_SECONDS = 3.6;
const ZERO = new THREE.Vector3();

/** A peaceful walk through headquarters. The avatar never joins a Match. */
export class Walker {
  x = 0;
  y: number;
  z = 27;
  yaw = 0;
  pitch = -.125;
  first = false;
  visible = true;
  actor!: CampActor;
  item: Item = 'optic';
  private look!: Look;
  private hands?: ViewModel;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private grounded = true;
  private step = 0;
  private smoothY: number;
  private arm = Infinity;
  private transition = 1;
  private elapsed = 0;
  private hit = {t:0,nx:0,ny:0,nz:0,mat:0};
  private offset = new THREE.Vector3();
  get intro() { return this.elapsed < INTRO_SECONDS; }

  constructor(private game: Game) {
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
    this.clearHands();
    this.actor.dispose();
  }

  appearance(cls: ClassId, look = this.game.career.data.look) {
    this.actor?.dispose();
    this.clearHands();
    this.look = {...look};
    this.actor = new CampActor(this.game, 1, cls, this.look,true);
  }
  emote(name: Emote) {
    this.skip();
    this.actor.emote(name);
    if (name !== 'idle') this.first = false;
  }
  toggle() { this.skip(); this.first = !this.first; }
  poseFirst(first: boolean) {
    this.skip();
    this.first = first;
    this.transition = first ? 0 : 1;
    this.arm = Infinity;
  }
  skip() { this.elapsed = INTRO_SECONDS; }
  teleport(x: number, z: number, yaw: number) {
    this.skip();
    this.x = clamp(x,-145,145);
    this.z = clamp(z,-145,145);
    this.yaw = yaw;
    this.pitch = -.125;
    this.smoothY = this.y = this.floor(this.game.terrain.heightAt(this.x,this.z));
    this.vx = this.vy = this.vz = this.step = 0;
    this.grounded = true;
    this.arm = Infinity;
    this.actor.emote('idle');
  }

  private floor(reference: number) {
    const {x,z,game} = this;
    return Math.max(game.terrain.heightAt(x,z), game.col.groundTop(x,z,reference));
  }
  private advance(dt: number) {
    const {game,x,z,y} = this;
    this.x = clamp(x + this.vx * dt, -145, 145);
    this.z = clamp(z + this.vz * dt, -145, 145);
    game.col.resolveCircle(this, .34, y, 1.76, .4);
    // Stay on the banks unless there is a solid crossing. Check the
    // walkable surface first, since the river bed may be far below it.
    let floor = this.floor(y);
    if (floor < WATER_Y - .32 || floor > y + .45) {
      this.x = x;
      this.z = z;
      floor = this.floor(y);
    }
    this.vy -= dt * 17;
    const rise = this.vy * dt;
    if (rise > 0 && game.col.raycast(this.x,y+1.7,this.z,0,1,0,rise+.08,this.hit)) this.vy = 0;
    this.y += this.vy * dt;
    if (this.y <= floor || (this.grounded && this.y - floor < .45)) {
      if (this.vy < -4) game.audio.land();
      this.grounded = true;
      this.y = floor;
      this.vy = 0;
    } else this.grounded = false;
  }

  tick(dt: number, moveX: number, moveForward: number, lookX: number, lookY: number, sprint: boolean, jump: boolean) {
    dt = clamp(dt,0,.1);
    const opts = this.game.settings.data;
    const length = Math.hypot(moveX, moveForward);
    if (opts.reducedMotion || length || lookX || lookY || jump) this.skip();
    this.elapsed += dt;
    this.yaw -= lookX;
    this.pitch = clamp(this.pitch + (opts.invertY ? lookY : -lookY), -1.35, 1.25);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const rate = length ? 18 : 36, pace = (sprint ? 7.7 : 4.6) / Math.max(1,length);
    this.vx = damp(this.vx, (cos * moveX - sin * moveForward) * pace, rate, dt);
    this.vz = damp(this.vz, (-sin * moveX - cos * moveForward) * pace, rate, dt);
    if (jump && this.grounded) {
      this.grounded = false;
      this.vy = 5.5;
      this.actor.emote('idle');
    }
    const {x,z} = this;
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps; i++) this.advance(dt / steps);
    const distance = Math.hypot(this.x - x, this.z - z);
    const speed = Math.min(distance / Math.max(dt,.0001), Math.hypot(this.vx,this.vz));
    if (this.grounded) {
      this.step += distance;
      if (this.step > (sprint ? 1.91 : 1.43)) {
        this.step = 0;
        const top = this.game.terrain.heightAt(this.x,this.z);
        this.game.audio.step(sprint, this.y < WATER_Y, this.y > top + .04 ? 'wood' : 'grass');
      }
    }
    this.actor.tick(dt,this.x,this.z,this.yaw,speed,this.y,this.pitch * .48,!this.grounded);
    this.camera(dt, speed);
  }

  /** Retract on contact, extend gently as the obstacle moves away. Check
   * the lens edges as well as the centre when passing through a doorway. */
  private clearance(origin: THREE.Vector3, dir: THREE.Vector3, length: number) {
    if (length < .01) return 0;
    const {x,y,z} = origin, {col,terrain} = this.game;
    let free = length;
    dir.normalize();
    for (let i = 0; i < 5; i++) {
      const side = i === 1 ? .16 : i === 2 ? -.16 : 0;
      const a = x + Math.cos(this.yaw)*side, b = y + (i === 3 ? .14 : i === 4 ? -.14 : 0);
      const c = z - Math.sin(this.yaw)*side;
      if (col.raycast(a,b,c,dir.x,dir.y,dir.z,free,this.hit)) free = Math.max(0,this.hit.t - .21);
    }
    const ground = terrain.raycast(x,y-.18,z,dir.x,dir.y,dir.z,free,.26);
    return ground < free ? Math.max(0,ground-.12) : free;
  }

  private camera(dt: number, speed: number) {
    const {camera} = this.game.gr, opts = this.game.settings.data, pos = camera.position;
    const reduced = opts.reducedMotion;
    const target = this.first ? 0 : 1;
    this.transition = reduced ? target : clamp(this.transition + (this.first ? -dt : dt) * 4, 0, 1);
    const third = smoothstep(0,1,this.transition);
    const distance = clamp(opts.chaseDistance,2,5) * third;
    const side = .52 * third, back = Math.cos(this.pitch) * distance - .046 * third;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const off = this.offset.set(s * back + c * side, .38 * third - Math.sin(this.pitch)*distance, c * back - s * side);
    const base = this.y - (this.actor.emoteName === 'sit' ? .56 : 0);
    this.smoothY = reduced ? base : damp(this.smoothY,base,21,dt);
    pos.set(this.x,this.smoothY + 1.62,this.z);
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
    camera.rotation.set(this.pitch - .077*arrival,this.yaw - .055*arrival,0,'YXZ');
    const fov = lerp(opts.fov, 69, arrival);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    this.actor.root.visible = this.visible && (this.intro || this.arm > .94);
    if (this.hands) this.hands.root.visible = false;
    if (this.visible && !this.intro && third < .28) this.hold(speed,third);
  }

  /** Use the same independent depth layer, species paws and equipment as
   * the field. Carry lowered field glasses when walking through the plaza. */
  private hold(speed: number, third: number) {
    const {gr,settings} = this.game;
    if (!this.hands) {
      this.hands = new ViewModel(gr.camera,0,this.look,settings);
      this.hands.setCharacter(CLASS_CHARACTER[this.actor.soldier.cls] ?? 'fox');
    }
    const vm = gr.viewmodel = this.hands, opts = settings.data;
    vm.layer.resize(gr.camera.aspect,opts.viewFov);
    vm.root.visible = true;
    vm.models[vm.cur].mesh.visible = false;
    vm.cur = this.item;
    vm.models[vm.cur].mesh.visible = true;
    // The battle-only visual effects start hidden on this independent rig.
    for (const child of vm.mount.children) if (child !== vm.models[vm.cur].mesh) child.visible = false;
    const pose = presentation(vm.cur), lower = vm.cur === 'optic' ? .093 : .035;
    const phase = this.actor.soldier.walkPhase;
    const sway = opts.reducedMotion ? 0 : Math.min(speed/4.6,1) * opts.headBob * opts.viewSway;
    vm.mount.position.set(pose.at[0]+.019*sway*Math.sin(phase),pose.at[1]-lower-third-.011*sway*Math.cos(2*phase),pose.at[2]);
    vm.mount.rotation.set(...pose.angles);
    vm.mount.scale.setScalar(pose.scale);
    vm.mount.updateMatrix();
    for (const arm of vm.arms) {
      const socket = arm.side === 1 ? pose.right : pose.left;
      arm.group.visible = !!socket;
      if (socket) arm.solve(vm.mount,socket,ZERO,0,0,ZERO);
    }
  }
}
