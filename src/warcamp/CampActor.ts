import * as THREE from 'three/webgpu';
import type { Vehicle } from '../sim/Vehicle';
import { seatLayout } from '../render/SeatLayout';
import { cameraPosition, dot, max, normalize, normalWorld, positionWorld, pow, smoothstep, vec3, vertexColor } from 'three/tsl';
import { LOOK } from '../render/Look';
import type { Game } from '../Game';
import type { ClassId } from '../config';
import { cosmetic, type Look } from '../core/Career';
import { angleDiff, damp } from '../core/math';
import { CharacterRig } from '../render/creatures/CharacterRig';
import { solveLimb } from '../render/SoldierRig';
import { FIGURE } from '../render/creatures/Figure';
import { characterKit, characterLabel, characterMid } from '../render/creatures/Species';
import type { CharacterId } from '../render/creatures/Fox';
import { Soldier } from '../sim/Soldier';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { Mantle, brushFur } from './Mantle';
import { costume } from './Costume';
import { shade } from '../render/creatures/Sculpt';

export type Emote = 'idle' | 'wave' | 'cheer' | 'point' | 'sit' | 'carry' | 'study' | 'tinker' | 'bow' | 'salute';

// Backlit wool and fur catch the sun at grazing angles. Keep this material
// local to the hero and fade the golden scatter at dusk and in storms.
const heroCloth=sharedMat.clone();
const eye=normalize(cameraPosition.sub(positionWorld));
const edge=pow(max(dot(normalWorld,eye).oneMinus(),0),2.6);
const glint=max(dot(normalWorld,LOOK.sunDir).add(.36),0).mul(LOOK.sunVis).mul(LOOK.night.oneMinus());
const velvet=smoothstep(.12,.31,vertexColor().r.sub(vertexColor().g.mul(3)));
heroCloth.emissiveNode=LOOK.sunCol.mul(glint).mul(edge).mul(vec3(.61,.36,.12))
  .mul(vec3(1).sub(velvet.mul(vec3(.57,.91,.96))))
  .add(vertexColor().rgb.mul(LOOK.night.mul(-.067).add(.144)));

// A warm bounce keeps expressions readable inside the shaded stalls.
const face=sharedMat.clone();
face.emissiveNode=vertexColor().rgb.mul(vec3(.39,.35,.32)).mul(LOOK.night.mul(-.62).add(1))
  .add(LOOK.sunCol.mul(glint).mul(edge).mul(vec3(.25,.13,.052)));

/** The match rig provides locomotion, faces, cloth and tail physics. The
 * off-duty hand and seat poses stay entirely in the social scene. */
export class CampRig extends CharacterRig {
  private gesture = 0;
  private sitting = 0;
  private target = new THREE.Vector3();
  private readonly freeHands = [new THREE.Vector3(),new THREE.Vector3()];
  private freeLast = false;
  private contact: THREE.Mesh[]=[];
  private shadows:THREE.Mesh[]=[];
  private mantle?: Mantle;
  private cloth?: THREE.Object3D;
  private brush?: THREE.Object3D;
  private yaw = 0;
  private dye?:number[];
  private level=0;
  private ornament?:THREE.Mesh;
  private capEars:{ear:THREE.Object3D,rest:THREE.Vector3,height:number}[]=[];
  constructor(s:Soldier,look:Look|null,hero:boolean,preview=false) {
    super(s,look,'nwc');
    // Locate the existing bones by their shared cached pieces. The
    // battlefield rig keeps ownership of the animation and LOD changes.
    const kit=characterKit(this.character,0,'nwc',false,look);
    this.cloth=this.spine.children.find(m=>(m as THREE.Mesh).geometry===kit.cape[0]);
    this.brush=this.hips.children.find(m=>(m as THREE.Mesh).geometry===kit.tail[0]);
    if(!hero && this.character==='fox')for(const ear of this.head.children) {
      if(ear instanceof THREE.Mesh && kit.ears.includes(ear.geometry))
        this.capEars.push({ear,rest:ear.position.clone(),height:ear.scale.y});
    }
    if(hero && this.character==='fox') {
      this.head.add(new THREE.Mesh(brushFur(),sharedMat));
      this.stance=.089;
    }
    if(hero && this.character==='fox' && this.cloth && (!look || look.pack==='standard')) {
      this.cloth.visible=false;
      this.mantle=new Mantle(this.spine,look,this.brush);
    }
    this.dye = look ? cosmetic('uniform',look.uniform).colors : undefined;
    this.dress();
    if(hero&&!preview)this.root.traverse(o=>{
      if(o instanceof THREE.Mesh && o.material===sharedMat)o.material=heroCloth;
    });
    if(!preview)this.head.traverse(o=>{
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
  private addFootprints() {
    for(let i=0;i<2;i++) {
      const pad = new THREE.Mesh(footprint,contactShade);
      pad.name='Boot contact';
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
    this.dress();
  }
  preview(t:number,dt:number,reduced:boolean) {
    this.showcase(t,'class');
    this.mantle?.animate(dt,{lean:this.spine.rotation.x,reduced});
  }
  dispose(){this.mantle?.dispose();}
  driving(dt: number, reduced: boolean) {
    this.freeLast = false;
    for (const shade of this.contact) shade.visible=false;
    for (const shade of this.shadows) shade.visible=false;
    this.mantle?.animate(dt,{lean:this.spine.rotation.x,seated:1,reduced});
  }
  relax(s: Soldier, t: number, dt: number, move: number, action: Emote, reduced:boolean,
    bench:boolean, ground:(x:number,z:number)=>number) {
    const f = FIGURE[this.character];
    this.gun.visible = false;
    const sitting = action === 'sit';
    const working=action==='study'||action==='tinker';
    if(working)this.head.rotation.x-=.32;
    this.sitting = damp(this.sitting, Number(sitting), 10, dt);
    this.gesture = damp(this.gesture, Number(!sitting && action !== 'idle'), 16, dt);
    if(action==='bow'){
      this.spine.rotation.x-=.42*this.gesture;
      this.head.rotation.x-=.29*this.gesture;
    }
    this.hips.position.y *= 1 - (bench?.85:.76) * this.sitting;
    this.spine.rotation.x -= .14 * this.sitting;
    const wind = reduced ? 0 : Math.sin(t*2.4+s.id)*.05 + Math.sin(t*3.7)*.028;
    const turn=s.gait.active?s.gait.turnRate:angleDiff(this.yaw,s.yaw)/Math.max(dt,.001);
    this.yaw=s.yaw;
    if(this.brush && this.character==='fox') {
      this.brush.rotation.y += .193+wind+.25*move+.43*this.sitting;
      this.brush.rotation.x -= .204+.43*this.sitting;
    }
    if(this.mantle) {
      this.mantle.animate(dt,{
        move:move*(.57+.43*this.sprintK), turn:turn*.24, lean:this.spine.rotation.x,
        seated:this.sitting, reduced, lateral:this.lateral*move,
        stride:Math.cos(2*s.walkPhase)*move*(1-this.air),
        lift:-s.gait.vy*.18*this.air-this.landBend*.75,
        acceleration:s.gait.accelForward/24,
      });
    } else if(this.cloth) {
      this.cloth.rotation.z += wind;
      this.cloth.scale.y *= 1-.42*this.sitting;
    }
    if(bench && !this.contact.length)this.addFootprints();
    const sun=LOOK.sunDir.value;
    let cast=0;
    if(this.shadows.length && !s.airborne && !sitting && sun.y>.01) {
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
    const span=f.arm+f.fore, shoulder=.47*f.torso;
    const free=action==='idle' && this.sitting<.001;
    const follow=1-Math.exp(-42*dt), maxStep=span*dt*9.5;
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1, hand = this.hand[i];
      const swing = sign * Math.cos(s.walkPhase-.16) * move;
      // The hand sweeps up in front and lengthens behind the hip. Keep the
      // arc proportional to the arm so shorter species retain a bent elbow.
      const run=this.sprintK;
      const lift=.15*move+.10*run + (.16+.06*run)*swing*swing - (.13+.08*run)*swing;
      hand.set(sign*(f.shoulder+span*.08),shoulder+span*(lift-.92),
        span*(-.174+swing*(.48+.055*run)));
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
        if(free){
          // Limit the change in shoulder space across contact and stride
          // resets. The arm catches up without trailing a moving character.
          const last=this.freeHands[i],upper=this.armU[i];
          if(this.freeLast) {
            const step=this.target.subVectors(hand,last);
            hand.copy(last).addScaledVector(step,Math.min(follow,maxStep/Math.max(1e-6,step.length())));
          }
          const offset=this.target.subVectors(hand,upper.position);
          offset.clampLength(.54*span,.96*span);
          hand.copy(upper.position).add(offset);
          last.copy(hand);
          // A fixed elbow pole can line up with a hand sweeping back and
          // flip the sleeve. Follow the wrist's sagittal arc instead.
          this.target.set(sign*.22*span,offset.z,-offset.y);
          solveLimb(upper,this.armL[i],hand,f.arm,f.fore,this.target);
        }
      }
      if (this.sitting > .001) {
        // Let the legs hang over a bench or fold them up on the ground.
        this.legU[i].quaternion.slerp(bench?benchThigh:seatedThigh, this.sitting);
        this.legL[i].quaternion.slerp(bench?benchShin:seatedShin, this.sitting);
        hand.lerp(this.target.set(sign * .16, bench?.045:.24, bench?-.28:-.38), this.sitting);
      }
      if (action === 'cheer' || (i && action === 'wave')) {
        hand.lerp(this.target.set(sign * (.39 + .12 * Math.sin(t * 11)), .87, -.17), this.gesture);
      } else if(i&&action==='salute'){
        hand.lerp(this.target.set(.224,.786*f.torso,-.227),this.gesture);
      } else if(i&&action==='bow'){
        hand.lerp(this.target.set(-.081,.316*f.torso,-.25),this.gesture);
      } else if (i && action === 'point') {
        hand.lerp(this.target.set(.21, .52, -.64), this.gesture);
      } else if (action === 'carry'||working) {
        // The parcel, dispatch and wheel are attached to the actor root.
        // Undo torso twist and step bounce before solving for each hand.
        if(action==='study')this.target.set(sign*.19,1.26,-.411);
        else if(action==='tinker'){
          const tilt=i&&!reduced?Math.sin(t*8)*.051:0;
          this.target.set(sign*.13,1.19+tilt,-.389+tilt*.46);
        }else this.target.set(sign*.31,1.125,-.448);
        this.target.sub(this.hips.position)
          .applyQuaternion(inverse.copy(this.hips.quaternion).invert())
          .applyQuaternion(inverse.copy(this.spine.quaternion).invert());
        hand.copy(this.target);
      }
      const pad=this.contact[i];
      if(pad) {
        const p=this.foot[i];
        pad.position.set(p.x,bench?-.415:.057+Math.min(0,p.y),bench?-.344:p.z-.032);
        pad.scale.setScalar(Math.max(.44,1.22-p.y*3));
        pad.visible=!s.airborne && (bench || (this.shadows.length>0 && !sitting));
        if(this.shadows.length) {
          const extended=this.shadows[i];
          extended.visible=cast>0;
          extended.position.copy(pad.position);
          extended.rotation.y=Math.atan2(-sun.x,-sun.z)-s.yaw;
          extended.scale.set(1,1,cast);
        }
      }
    }
    this.freeLast=free;
    if(!free)this.solveArms();
  }
}

const seatedThigh = new THREE.Quaternion().setFromEuler(new THREE.Euler(2.01, 0, 0));
const seatedShin = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45, 0, 0));
const benchThigh = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18,0,0));
const benchShin = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.095,0,0));
const inverse = new THREE.Quaternion();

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

const UP = new THREE.Vector3(0,1,0);
/** Render-only avatar. No Match, AI brain, input, collision or combat state machine. */
export class CampActor {
  readonly root = new THREE.Group();
  readonly soldier: Soldier;
  detailRange=32;
  private readonly rig: CampRig;
  private readonly distant = new THREE.Group();
  private readonly legs: THREE.Mesh[] = [];
  private t = 0;
  private pending = 1;
  private move = 0;
  private until = 0;
  private action: Emote = 'idle';
  get emoteName() { return this.action; }
  constructor(private game: Game, id: number, cls: ClassId, look: Look | null = null, hero=false) {
    const s = this.soldier = new Soldier(id, '', 0, cls);
    s.state = 'alive';
    const rig = this.rig = new CampRig(s,look,hero);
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
    this.until = name === 'sit' || name === 'carry' ? Infinity : this.t + (name==='study'||name==='tinker'?4:2.25);
  }

  costume(role:string) { this.rig.costume(role); }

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

  private ground = (x: number, z: number, referenceY=this.soldier.pos.y) => Math.max(this.game.terrain.heightAt(x,z),
    this.game.col.groundTop(x,z,referenceY));

  tick(dt: number, x: number, z: number, yaw: number, speed = 0, y?: number, pitch = 0, airborne = false) {
    const s = this.soldier, rig = this.rig, eye = this.game.gr.camera.position;
    this.t += dt;
    const d2 = (eye.x - x) ** 2 + (eye.z - z) ** 2;
    this.root.visible = d2 < 90 ** 2;
    if (!this.root.visible) return;
    if (this.t >= this.until || (this.action === 'sit' && speed > .2)) this.action = 'idle';
    const land = this.game.terrain.heightAt(x, z);
    s.gait.begin(s);
    s.pos.set(x, y ?? Math.max(land, this.game.col.groundTop(x, z, land)), z);
    s.yaw = yaw;
    s.pitch = pitch;
    s.airborne = airborne;
    s.sprinting = speed > 5.5;
    s.gait.finish(s,dt);
    s.speed = s.gait.speed;
    this.root.position.copy(s.pos);
    this.root.rotation.y = yaw;
    this.move = damp(this.move, Math.min(1, s.speed / 3.4), 15, dt);
    const scale = this.game.gr.lodScale ?? 1;
    const medium = d2 > (12 * scale) ** 2;
    this.distant.visible = d2 > (this.detailRange * scale) ** 2 && this.action === 'idle';
    rig.root.visible = !this.distant.visible;
    if (this.distant.visible) {
      const swing = Math.cos(s.walkPhase) * this.move * .46;
      this.legs[0].rotation.x = -swing;
      this.legs[1].rotation.x = swing;
      this.pending = 1;
      return;
    }
    this.pending += dt;
    if (medium && s.gait.mode==='idle' && this.move<.01 && this.pending < 1 / 24) return;
    rig.setLod(medium ? 1 : 0);
    const step = Math.min(.08, this.pending);
    this.pending = 0;
    const friendly = this.action==='wave' || this.action==='cheer';
    const glance = angleDiff(yaw,Math.atan2(x-eye.x,z-eye.z));
    rig.attention = d2<16 && Math.abs(glance)<1.25 && (friendly || (s.speed<.1 && this.action==='idle')) ? glance*.6 : 0;
    rig.friendly = friendly?1:0;
    rig.update(s, {dt:step,t:this.t,move:this.move,lie:0,prone:0,crouch:0,kick:0,reviving:false,ground:this.ground,medium});
    rig.relax(s, this.t, step, this.move, this.action,this.game.settings.data.reducedMotion,
      this.action==='sit' && s.pos.y-land>.35,this.ground);
  }

  dispose() {
    this.root.removeFromParent();
    this.rig.dispose();
    release(this.root); // All character geometries are shared with the battlefield.
  }
}
