import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import type { Look } from '../core/Career';
import { damp } from '../core/math';
import { CharacterRig } from '../render/creatures/CharacterRig';
import { FIGURE } from '../render/creatures/Figure';
import { characterLabel, characterMid } from '../render/creatures/Species';
import type { CharacterId } from '../render/creatures/Fox';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';

export type Emote = 'idle' | 'wave' | 'cheer' | 'point' | 'sit';

/** The match rig provides locomotion, faces, cloth and tail physics. The
 * off-duty hand and seat poses stay entirely in the social scene. */
class CampRig extends CharacterRig {
  private gesture = 0;
  private sitting = 0;
  private target = new THREE.Vector3();
  relax(s: Soldier, t: number, dt: number, move: number, action: Emote) {
    const f = FIGURE[this.character];
    this.gun.visible = false;
    const sitting = action === 'sit';
    this.sitting = damp(this.sitting, Number(sitting), 10, dt);
    this.gesture = damp(this.gesture, Number(!sitting && action !== 'idle'), 16, dt);
    this.hips.position.y *= 1 - .76 * this.sitting;
    this.spine.rotation.x -= .14 * this.sitting;
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1, hand = this.hand[i];
      const swing = sign * Math.cos(s.walkPhase) * move;
      hand.set(sign * (f.shoulder + .041), .47 * f.torso - f.arm - f.fore + .042 +
        .15 * Math.abs(swing), -.102 + swing * .26);
      if (this.sitting > .001) {
        // Rest on the ground with shins angled down, paws over the knees.
        this.legU[i].quaternion.slerp(seatedThigh, this.sitting);
        this.legL[i].quaternion.slerp(seatedShin, this.sitting);
        hand.lerp(this.target.set(sign * .16, .24, -.38), this.sitting);
      }
      if (action === 'cheer' || (i && action === 'wave')) {
        hand.lerp(this.target.set(sign * (.39 + .12 * Math.sin(t * 11)), .87, -.17), this.gesture);
      } else if (i && action === 'point') {
        hand.lerp(this.target.set(.21, .52, -.64), this.gesture);
      }
    }
    this.solveArms();
  }
}

const seatedThigh = new THREE.Quaternion().setFromEuler(new THREE.Euler(2.01, 0, 0));
const seatedShin = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45, 0, 0));

// The battlefield silhouette carries a weapon, so make resting sleeves here.
const sleeves = new Map<CharacterId, THREE.BufferGeometry>();
function restingSleeves(id: CharacterId) {
  const cached = sleeves.get(id);
  if (cached) return cached;
  const a = new GeoAcc(), f = FIGURE[id], member = characterLabel(id);
  const sig = 'look' in member ? member.look.sig : member.sig;
  for (const side of [-1,1]) {
    const x = f.shoulder * side;
    a.prim(UNIT.cyl6,x,-f.arm/2,0,.158,f.arm+.08,.168,sig[0]);
    a.prim(UNIT.cyl6,x,-f.arm-f.fore*.42,-.067,.14,f.fore,.153,sig[2],.47);
    a.prim(UNIT.ico,x,-f.arm-f.fore*.79,-.128,.156,.15,.156,0x4a271f);
  }
  const geo = a.build();
  sleeves.set(id,geo);
  return geo;
}

/** Render-only avatar. No Match, AI brain, input, collision or combat state machine. */
export class CampActor {
  readonly root = new THREE.Group();
  readonly soldier: Soldier;
  private readonly rig: CampRig;
  private readonly distant = new THREE.Group();
  private readonly legs: THREE.Mesh[] = [];
  private t = 0;
  private pending = 1;
  private move = 0;
  private until = 0;
  private action: Emote = 'idle';
  get emoteName() { return this.action; }
  constructor(private game: Game, id: number, cls: ClassId, look: Look | null = null) {
    const s = this.soldier = new Soldier(id, '', 0, cls);
    s.state = 'alive';
    const rig = this.rig = new CampRig(s, look, 'nwc');
    this.root.add(rig.root, this.distant);
    this.root.visible = false;
    game.gr.scene.add(this.root);
    // Four draws for distant figures, sharing the game's cached silhouettes.
    const { torso, leg } = characterMid(rig.character), f = FIGURE[rig.character];
    const body = new THREE.Mesh(torso, sharedMat);
    const arms = new THREE.Mesh(restingSleeves(rig.character), sharedMat);
    arms.position.y = .47 * f.torso;
    body.add(arms);
    body.position.y = f.thigh + f.shin;
    this.distant.add(body);
    for (const side of [-1, 1]) {
      const limb = new THREE.Mesh(leg, sharedMat);
      limb.position.set(side * f.hip, body.position.y, 0);
      this.legs.push(limb);
      this.distant.add(limb);
    }
  }

  emote(name: Emote) {
    this.action = name;
    this.until = name === 'sit' ? Infinity : this.t + 2.25;
  }

  private ground = (x: number, z: number) => Math.max(this.game.terrain.heightAt(x,z),
    this.game.col.groundTop(x,z,this.soldier.pos.y,.22));

  tick(dt: number, x: number, z: number, yaw: number, speed = 0, y?: number, pitch = 0, airborne = false) {
    const s = this.soldier, rig = this.rig, eye = this.game.gr.camera.position;
    this.t += dt;
    const d2 = (eye.x - x) ** 2 + (eye.z - z) ** 2;
    this.root.visible = d2 < 90 ** 2;
    if (!this.root.visible) return;
    if (this.t >= this.until || (this.action === 'sit' && speed > .2)) this.action = 'idle';
    const land = this.game.terrain.heightAt(x, z);
    s.pos.set(x, y ?? Math.max(land, this.game.col.groundTop(x, z, land)), z);
    s.yaw = yaw;
    s.pitch = pitch;
    s.speed = speed;
    s.sprinting = speed > 5.5;
    s.airborne = airborne;
    s.walkPhase += speed * dt * (s.sprinting ? 1.64 : 2.2);
    this.root.position.copy(s.pos);
    this.root.rotation.y = yaw;
    this.move = damp(this.move, Math.min(1, speed / 3.4), 15, dt);
    this.distant.visible = d2 > 32 ** 2 && this.action === 'idle';
    rig.root.visible = !this.distant.visible;
    if (this.distant.visible) {
      const swing = Math.cos(s.walkPhase) * this.move * .46;
      this.legs[0].rotation.x = -swing;
      this.legs[1].rotation.x = swing;
      this.pending = 1;
      return;
    }
    this.pending += dt;
    if (d2 > 12 ** 2 && this.pending < 1 / 24) return;
    rig.setLod(d2 > 12 ** 2 ? 1 : 0);
    const step = Math.min(.08, this.pending);
    this.pending = 0;
    rig.update(s, {dt:step,t:this.t,move:this.move,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:this.ground});
    rig.relax(s, this.t, step, this.move, this.action);
  }

  dispose() {
    this.root.removeFromParent();
    release(this.root); // All character geometries are shared with the battlefield.
  }
}
