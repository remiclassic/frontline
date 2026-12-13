import * as THREE from 'three/webgpu';
import { damp } from '../../core/math';
import { sharedMat } from '../../world/Geo';
import type { Look } from '../../core/Career';
import type { Soldier } from '../../sim/Soldier';
import { SoldierRig, type RigInput } from '../SoldierRig';
import type { CharacterId } from './Fox';
import { characterKit, CLASS_CHARACTER, type CharacterKit } from './Species';
import { hash } from './Sculpt';
import { FIGURE } from './Figure';
import { tailJoint } from './Tails';
import { TEAMS } from '../../config';
import type { FactionId } from '../../sim/Factions';

/**
 * A woodland character on the soldier skeleton (docs/ART_DIRECTION.md §13).
 *
 * The body, arms, legs and weapon are posed by the same IK as every other soldier; on top of that come the parts
 * that give the character life: ears that flick and flatten, eyelids that blink, a three-segment tail that sways
 * and counter-swings with the stride, and a two-panel cape that trails behind on a damped spring.
 *
 * `detail` 0 drops the face and ear motion (distant soldiers, §16 LOD1).
 */
export class CharacterRig extends SoldierRig {
  private ears: THREE.Mesh[] = [];
  private lids: THREE.Mesh;
  private tail: THREE.Mesh[] = [];
  private cape: THREE.Mesh[] = [];
  private blinkT = 0; private blinkIn = 2;
  private earT = [0, 0]; private earIn = [3, 5];
  private capeK = 0; private capeV = 0; private tailK = 0;
  private earFold = 0;
  private follow = 0;
  private tipFollow = 0;
  private swingK = 0; private swingV = 0; private yaw0 = 0;
  private seed: number;
  private faction: FactionId;
  private kit: CharacterKit;
  /** which signature character this is */
  readonly character: CharacterId;
  detail = 1;
  /** for the showcase: hold an expression or a gesture regardless of the simulation */
  force: { ears?: number; lids?: number; cheer?: number } = {};

  constructor(s: Soldier, private wardrobe: Look | null, faction: FactionId = TEAMS[s.team].faction, private uniform = false, character: CharacterId = CLASS_CHARACTER[s.cls] ?? 'fox') {
    const kit = characterKit(character, 0, faction, uniform, wardrobe);
    const shape = FIGURE[character];
    super(s, wardrobe, kit, shape);
    this.kit = kit;
    this.character = character;
    this.faction = faction;
    this.seed = s.id;
    this.blinkIn = 1 + hash(s.id + 1) * 3;
    this.earIn = [1 + hash(s.id + 5) * 4, 2 + hash(s.id + 9) * 5];
    this.head.position.y = kit.headY * shape.torso;
    this.head.scale.setScalar(kit.headScale);
    this.stance = shape.stance;
    const M = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, sharedMat); m.castShadow = true; return m; };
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
    const c0 = M(kit.cape[0]), c1 = M(kit.cape[1]);
    c0.position.set(...kit.capePos); c1.position.set(...kit.capeJoint);
    c0.position.y *= shape.torso;
    c0.add(c1); this.spine.add(c0); this.cape.push(c0, c1);
  }

  private lod = 0;
  /** Swap every part to the hero (0) or near (1) build; the skeleton and animation stay the same. */
  setLod(level: 0 | 1) {
    if (level === this.lod) return;
    this.lod = level;
    const k = characterKit(this.character, level, this.faction, this.uniform, this.wardrobe);
    (this.spine.children[0] as THREE.Mesh).geometry = k.torso;
    this.head.geometry = k.head; this.gun.geometry = k.gun; this.lids.geometry = k.lids;
    for (let i = 0; i < 2; i++) { this.armU[i].geometry = k.upperArm; this.armL[i].geometry = k.foreArm; this.legU[i].geometry = k.thigh; this.legL[i].geometry = k.shin; this.cape[i].geometry = k.cape[i]; }
    this.ears.forEach((e, i) => { e.geometry = k.ears[i]; });
    this.tail.forEach((t, i) => { t.geometry = k.tail[i]; });
    this.detail = level ? 0 : 1;
    if (level) this.lids.visible = false;
  }

  update(s: Soldier, I: RigInput) {
    super.update(s, I);
    const { dt, t } = I, down = s.state !== 'alive' || s.knockdownT > 0, mv = I.move, sk = this.sprintK, flat = Math.max(I.lie, I.prone * (1 - I.lie));
    const firing = t - s.lastShotT < 0.4, hurt = t - s.lastHurtT < 1.2;
    // breathing: the chest swells a little, faster after sprinting
    const shape = FIGURE[this.character];
    const br = (Math.sin(t*shape.breath+this.seed)+sk*Math.sin(t*3.8+this.seed)*0.83)*0.014;
    this.spine.children[0].scale.set(this.kit.width * (1 + br * 0.6), shape.torso, 1 + br);

    // Keep foot contacts and the underlying gait phase. Broad characters
    // transfer more weight across the shoulders, scouts rebound on each step.
    const quick = this.character === 'rabbit' || this.character === 'squirrel';
    const heavy = this.character === 'beaver' || this.character === 'badger' || this.character === 'stag';
    if (!down && !firing && !hurt && s.reloadT <= 0) {
      const weight = mv * (1-flat)*(1-this.air);
      const rock = Math.sin(s.walkPhase) * weight * (shape.roll - 0.023);
      this.spine.rotation.z += rock;
      this.head.rotateZ(-rock*0.65);
      if (quick) this.spine.rotation.x += Math.cos(s.walkPhase*2)*weight*0.036;
    }
    // ---- face (near only)
    if (this.detail > 0) {
      // Brief glances between actions. The owl turns farther, the smaller scouts
      // move faster. The parent rig restores the base orientation every frame.
      const owl = this.character === 'owl';
      if(owl)this.tail[0].scale.x=1+0.12*mv+0.045*Math.cos(4*t+this.seed);
      const phase = t * shape.breath * 0.72 + this.seed * 2.17;
      const restWeight = down || firing || hurt || s.reloadT > 0 || s.vehicle ? 0 : (1 - mv) * (1 - flat) * (1-this.reviveK);
      const glance = restWeight * Math.pow(Math.max(0, Math.sin(phase)), 4) * Math.sin(phase * 0.48);
      this.head.rotateY(glance * (owl ? 0.57 : quick ? 0.29 : 0.18));
      this.head.rotateZ(glance * (owl ? -0.16 : 0.06));
      this.head.rotateX(restWeight * Math.sin(phase * 1.5) * 0.022);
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
    } else this.lids.visible = false;

    // ---- ears: alert and forward; flick now and then; flatten when firing, hurt or down
    const riding = s.vehicle?.variant==='sidecar' && !down;
    if (this.character === 'stag') {
      // Keep the crown forward of the frame pack. Limit sideways sweep in the sidecar.
      this.head.position.z = -0.035 - 0.045*this.saddleK;
      if (riding) this.head.rotation.y = THREE.MathUtils.clamp(this.head.rotation.y,-0.21,0.21);
      this.head.rotation.x = Math.min(this.head.rotation.x, 0.45 - this.saddleK*0.26);
    }
    const er = this.kit.earRest;
    const fold=(firing?0.35:0)+(hurt?0.6:0)+(down?0.9:0)+sk*0.25+Math.max(0,50-s.morale)*0.008;
    this.earFold=damp(this.earFold,Math.min(1,fold)+this.air*(quick?0.38:0.17)-this.landing*0.18,quick?17:11,dt);
    for (let i = 0; i < this.ears.length; i++) {
      const sx = i ? -1 : 1, e = this.ears[i];
      const back = this.force.ears ?? this.earFold;
      let flick = 0;
      if (this.detail > 0) {
        this.earIn[i] -= dt;
        if (this.earIn[i] <= 0) { this.earT[i] = 0.25; this.earIn[i] = 3 + hash(this.seed * 3 + i + Math.floor(t)) * 5; }
        this.earT[i] = Math.max(0, this.earT[i] - dt);
        flick = Math.sin((this.earT[i] / 0.25) * Math.PI) * 0.5;
      }
      // Delayed ear rebound on the long-eared scouts, reduced in a seat.
      const bounce=quick && this.detail && !down && !riding ? Math.sin(s.walkPhase*2-0.6-i*0.4)*mv*0.095 : 0;
      e.rotation.set(er[0] + bounce - 0.12 - back * 0.9 - flick * 0.4, sx * (er[1] + 0.12 + back * 0.4 + flick * 0.5), sx * (er[2] - 0.2 - back * 0.25));
    }

    // ---- tail: hangs back and down, lifts with speed, sways, counter-swings with the stride
    this.tailK = damp(this.tailK, down ? 0 : Math.min(1, mv + sk * 0.5), 3, dt);
    const tempo = this.character === 'squirrel' ? 3.4 : this.character === 'beaver' ? 1.35 : 2.4;
    const sway = Math.sin(t * tempo + this.seed) * (0.18 - this.tailK * 0.08), stride = Math.sin(s.walkPhase) * 0.32 * mv;
    const base = (down?1.35:0.95+Math.max(0,50-s.morale)*0.005-this.tailK*0.55+flat*0.45)*(1-this.saddleK)+0.12*this.saddleK;
    const tb = this.kit.tailBias;
    const lag=heavy?6:quick?12:9;
    this.follow=damp(this.follow,sway-stride*0.68-this.swingK*0.4,lag,dt);
    this.tipFollow=damp(this.tipFollow,this.follow,lag,dt);
    if (this.tail.length === 1) {
      this.tail[0].rotation.set(base + tb[0]-this.air*.36+this.landing*.23,sway*.6-stride,0);
    } else {
      const curl=this.character==='squirrel', fox=this.character==='fox', paddle=this.character==='beaver';
      const tuck=Math.max(this.saddleK,this.liftK,flat,this.swimK);
      const fan=(curl?tb[0]*.54:fox?.82:paddle?-1.29:-1.19)*(1-tuck)*(1-mv*.76);
      const lift=Math.max(tuck, I.crouch*.76, this.reviveK*.65);
      // Authored rest curves carry the bulk of the bend. Yaw the plane of
      // the sweep before lifting the root, keeping Timber's paddle off the floor.
      const pitch=curl ? .16*this.tailK+.22*this.saddleK : -.51*lift-.24*this.tailK-.16*this.air - this.saddleK*.39;
      this.tail[0].rotation.set(pitch,fan+sway*.42-stride*.66-this.lateral*mv*.28,0,'YXZ');
      this.tail[1].rotation.set(this.follow*.18,this.follow*.49,0);
      this.tail[2]?.rotation.set(Math.sin(t*tempo+this.seed)*.047,this.tipFollow*.55,0);
    }

    // ---- cape: trails behind on a spring. The spring models only the drag of moving; the body's lean is cancelled
    // separately (the panels hang from the spine), so the trail limit below holds in world terms.
    const lean = this.spine.rotation.x + this.hips.rotation.x;
    const want = -(mv * 0.35 + sk * 0.45) * (1 - flat) * Math.sqrt(shape.spring) + (flat > 0.5 ? -0.2 : 0);
    const acc = (want - this.capeK) * 60 - this.capeV * 9;
    const sdt = Math.min(dt, 0.05);
    this.capeV += acc * sdt; this.capeK += this.capeV * sdt;
    // a long wool cape is heavy: it trails back at most ~25° from its rest slope, even at a sprint
    const trail = Math.max(-0.45, Math.min(0.25, this.capeK)), comp = -lean * 0.9 * (1 - flat);
    const flap = Math.sin(t * (4 + sk * 5) + this.seed) * (0.03 + mv * 0.05);
    // turning: the hem swings out to the side opposite the turn and settles back
    let dy = s.yaw - this.yaw0; this.yaw0 = s.yaw;
    if (dy > Math.PI) dy -= Math.PI * 2; else if (dy < -Math.PI) dy += Math.PI * 2;
    const turnRate = Math.max(-6, Math.min(6, dy / Math.max(dt, 1e-3)));
    this.swingV += ((-turnRate * 0.06 - this.lateral*mv*0.31 - this.swingK) * 40 - this.swingV * 7) * sdt; this.swingK += this.swingV * sdt;
    const swing = Math.max(-0.35, Math.min(0.35, this.swingK)) * (1 - flat);
    // walking: the lower panel brushes back and forth with the stride
    const brush = Math.sin(s.walkPhase) * 0.06 * mv * (1 - flat);
    // at rest the top panel slopes back over the pack and the lower one hangs straight down from it; moving, the
    // lower panel trails at about 80% of the upper one's angle, so the cape bends rather than lifting as a board.
    // The panels hang a little outward (+z roll) so the cape falls from the shoulder down past the right hip.
    // Clear the wheel and passenger when seated, release the hem again on dismount.
    const folded=s.draggedBy?.carrying;
    this.cape[1].scale.y = folded?0.18:(1-0.59*this.saddleK-0.31*this.liftK) * Math.min(1.14,(shape.thigh+shape.shin)/0.84);
    this.cape[0].scale.set(folded?0.63:1-0.32*this.saddleK,folded?0.58:1,1);
    this.cape[0].rotation.set((riding ? -0.86 : -0.62) + trail + comp + flap * 0.3, swing * 0.3, this.kit.capeRoll + swing * 0.4);
    this.cape[1].rotation.set(0.6 - trail * 0.2 + flap + Math.abs(brush), swing * 0.4, swing * 0.5 + brush + Math.sin(t * 2.1 + this.seed) * 0.03);
  }

  /** world height of the head pivot (the showcase frames its portraits on it) */
  headWorldY() { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(new THREE.Vector3()).y; }

  /** Hands-free review poses, applied after update. No changes to the simulation. */
  showcase(t: number, pose: 'neutral' | 'class') {
    const id = this.character, f = FIGURE[id], show = pose === 'class';
    const breath = Math.sin(t*f.breath+this.seed);
    this.gun.visible = false;
    this.spine.rotation.y = 0;
    this.spine.rotation.z = show ? .018*breath : 0;
    this.head.rotation.set(-f.tilt*.5, 0, 0);
    if (!show && (id==='otter'||id==='beaver')) this.tail[0].rotation.y *= .67;
    const [left, right] = this.hand;
    const hang = .47*f.torso - f.arm - f.fore + .044;
    left.set(-f.shoulder-.043, hang, -.137);
    right.set(f.shoulder+.043, hang, -.137);
    if (show) {
      switch (id) {
        case 'fox': // one paw at the field glasses, weight over the back leg
          right.set(.121,.285,-.253);
          this.head.rotation.set(.066,.1,-.034);
          this.spine.rotation.y = -.085;
          break;
        case 'badger': // planted fists at the belt
          left.set(-.302,.071,-.171); right.set(.258,.098,-.212);
          this.head.rotation.set(.018,.156,.062);
          break;
        case 'rabbit': // check the strap and steady the bag
          left.set(-.168,.019,-.19); right.set(.1,.283,-.183);
          this.head.rotation.set(-.047,-.07,-.126);
          break;
        case 'otter': // push up a goggle, free hand beside the tool roll
          right.set(.159,.839,-.066); left.set(-.23,.065,-.131);
          this.head.rotation.set(.02,.035,-.078);
          break;
        case 'stag': // pull the straps taut over the shoulders
          left.set(-.163,.39,-.195); right.set(.156,.334,-.219);
          this.head.rotation.set(.091,.11,.01);
          break;
        case 'owl': // draw the hood together at the throat
          left.set(-.036,.284,-.221); right.set(.201,.072,-.153);
          this.head.rotation.set(-.079,-.28,.112);
          break;
        case 'squirrel': // poised on the front foot, one elbow back
          right.set(.202,.067,-.086); left.set(-.125,.12,-.181);
          this.head.rotation.set(.121,-.117,-.065);
          this.spine.rotation.z = -.075;
          break;
        case 'beaver': // heavy gauntlets crossed over the harness
          this.tail[0].rotation.y -= .141;
          left.set(.153,.371,-.242); right.set(-.141,.245,-.285);
          this.head.rotation.set(.088,.087,.038);
          break;
      }
      this.head.rotation.y += .026*breath;
    }
    this.solveArms();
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
