import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { WEAPONS } from '../config';
import { savedKit } from '../core/Kits';
import { arsenalItem } from '../core/Arsenal';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { button, grid } from './Guide';
import { site } from './Places';
import type { Walker } from './Walker';

const entrance = site('training');
const items = Object.values(WEAPONS).filter(w => w.kind === 'gun' && arsenalItem(w.id)?.family!=='melee').map(w => w.id);
const recordsKey = 'frontline.warcamp.practice.v1';
const ground = 4, radius = .93, duration = 30;
const course = [[-42,-13],[-47,-18],[-42,-23],[-46,-29],[-39,-31],[-36.5,-25],[-39,-19],[-36.5,-14],[-42,-10]];
const posts = [[-42,-18],[-46,-23],[-42,-28],[-39,-24],[-36,-19],[-39,-14]];
const brass = 0xe5a744, red = 0xb93424, timber = 0x623521, pine = 0xa36235, ivory = 0xffecd2;

function records() {
  try {
    const r = JSON.parse(localStorage.getItem(recordsKey) || '{}');
    if (Number.isSafeInteger(r.score) && r.score >= 0 && r.score < 1e5 &&
        Number.isFinite(r.race) && r.race >= 0) return {score: Number(r.score), race: Number(r.race)};
  } catch { /* Storage unavailable or an interrupted save. */ }
  return {score: 0, race: 0};
}

function disc(moving:boolean) {
  const a = new GeoAcc();
  const accent = moving ? 0x257571 : red;
  const rings = [timber,brass,ivory,accent,ivory,accent,brass];
  for (const [i,size] of [2,1.9,1.76,1.43,1.07,.72,.38].entries()) {
    a.prim(UNIT.cyl16,0,0,.022*i,size,.17,size,rings[i],Math.PI/2);
  }
  return a.build();
}

function backstop() {
  const a = new GeoAcc();
  for (let i = 0; i < 32; i++) {
    const x = -49.75 + i*.5, h = 4 + .13*Math.cos(i) + 2*Math.sin(Math.PI*i/31);
    a.box(x,h/2,-33.7,.49,h,.31,[timber,0x80432b,0x713c26][i%3]);
    a.prim(UNIT.cone4,x,h+.24,-33.7,.6,.5,.5,pine,0,Math.PI/4);
  }
  for (const y of [.4,2.8]) a.box(-42,y,-33.5,15.98,.26,.26,pine);
  return a.build();
}

function range() {
  const a = new GeoAcc();
  for (const side of [-1,1]) {
    const x = -42+side*6.7;
    a.box(x,2.3,-28,.34,4.6,.34,timber);
    a.box(x,4.5,-28,.46,.22,.46,brass);
    a.box(x,5.25,-28,.09,1.5,.09,timber);
    a.box(x-side*.59,5.51,-28,1.12,.76,.05,red);
    a.box(x-side*.58,5.51,-27.96,.39,.39,.05,brass,0,0,Math.PI/4);
    for (let j = 0; j < 5; j++) {
      const z = -12 - j*4;
      a.box(x,.29,z,.2,.84,.2,timber).box(x,.64,z,.23,.15,.23,brass);
      if (j) a.box(x,.35,z+2,.12,.16,4,timber);
    }
  }
  a.box(-42,3.5,-28,13.4,.19,.26,timber).box(-42,3.5,-27.84,13.4,.06,.06,brass);
  for (const x of [-46,-42,-38]) {
    a.box(x,.91,-21,.27,1.82,.25,timber).box(x,.18,-21,1.25,.36,.88,pine);
    for (const s of [-1,1]) a.box(x+s*.28,.57,-21,.16,1.05,.2,timber,0,0,.55*s);
  }
  return a.build();
}

function slalom() {
  const a = new GeoAcc();
  for (const [x,z] of posts) {
    a.prim(UNIT.cyl,x,.59,z,1.25,1.18,1.25,pine);
    for (const y of [.14,.91]) a.prim(UNIT.cyl,x,y,z,1.32,.13,1.32,timber);
    a.prim(UNIT.cyl,x,1.19,z,1.2,.06,1.2,red);
    a.box(x,1.91,z,.09,1.5,.09,timber).box(x+.39,2.35,z,.78,.55,.05,red);
  }
  for (const [i,[x,z]] of course.entries()) {
    const [nx,nz] = course[i+1] ?? [x,z];
    const d = Math.hypot(nx-x,nz-z);
    for (let j=1;j<d-1;j+=1.25) a.box(x+(nx-x)*j/d,.045,z+(nz-z)*j/d,.17,.05,.5,ivory,0,Math.atan2(nx-x,nz-z));
    a.prim(UNIT.cyl16,x,.025,z,2.78,.05,2.78,timber);
    a.prim(UNIT.cyl16,x,.055,z,2.6,.04,2.6,pine);
  }
  return a.build();
}

function gate() {
  const a = new GeoAcc(), gold = new THREE.Color(2.1,1.23,.2);
  for (const side of [-1,1]) {
    a.box(side*1.45,1.48,0,.14,3,.16,brass);
    a.box(side*1.45,2.5,0,.22,1,.25,gold);
    a.box(side*.28,2.36,0,.18,.96,.17,gold,0,0,-side*.76);
  }
  a.box(0,3,0,3.1,.22,.26,brass);
  a.prim(UNIT.cyl16,0,.09,0,2.71,.05,2.71,gold);
  return a.build();
}

/** The range only tests five virtual discs. Nothing enters a Match or touches a Soldier. */
export class Practice {
  private readonly root = new THREE.Group();
  private readonly rack = new THREE.Group();
  private readonly course = new THREE.Mesh(slalom(),sharedMat);
  private readonly gate = new THREE.Mesh(gate(),sharedMat);
  private readonly direction = new THREE.Vector3();
  private readonly discs = [-46,-42,-38,-45,-39].map((x,i) => ({
    x, moving:i>=3, down:0, face:new THREE.Mesh(disc(i>=3),sharedMat)
  }));
  private readonly reticle = document.createElement('div');
  private mode: 'range' | 'race' | '' = '';
  private best = records();
  private previous?: { item:string; first:boolean };
  private time = 0;
  private started = false;
  private score = 0;
  private shots = 0;
  private hits = 0;
  private cooldown = 0;
  private result = '';
  private current = 0;
  private flash = 0;

  constructor(private game:Game, private walker:Walker) {
    this.root.position.y = ground;
    this.root.add(this.rack,this.course,this.gate,new THREE.Mesh(backstop(),sharedMat));
    this.rack.add(new THREE.Mesh(range(),sharedMat));
    for (const d of this.discs) {
      d.face.position.set(d.x,d.moving?3.5:1.66,d.moving?-27.47:-20.71);
      this.rack.add(d.face);
    }
    this.course.visible = this.gate.visible = false;
    game.gr.scene.add(this.root);
    this.reticle.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:12px;height:12px;border:2px solid white;border-radius:50%;box-shadow:0 0 2px 1px #261800,inset 0 0 2px #261800;pointer-events:none;z-index:6';
    this.reticle.hidden = true;
    document.body.append(this.reticle);
  }

  get active() { return !!this.mode; }
  get aiming() { return this.mode === 'range'; }

  panel() {
    const best = this.best;
    return '<p>Tag as many discs as you can in 30 seconds. Red scores 10, green scores 20. Gold centres earn 5 extra. Clear all five to reset the range.</p>'
      + '<p>For the slalom, follow the white path through the golden gates. Weave around the barrels.</p>'
      + grid(button('practice:range','Target trial',`Best ${best.score} pts`,'training',true),
          button('practice:race','Barrel slalom',best.race ? 'Best '+best.race.toFixed(2)+' s' : '9 gates','scenario'));
  }

  start(id:string) {
    if (id !== 'race' && id !== 'range') return;
    this.stop();
    this.mode = id;
    const w = this.walker;
    this.previous = {first:w.first,item:w.item};
    w.teleport(entrance.x,entrance.z,entrance.yaw);
    w.pitch = this.aiming ? 0 : -.19;
    w.poseFirst(this.aiming);
    this.rack.visible = this.aiming;
    this.course.visible = this.gate.visible = !this.aiming;
    this.reticle.hidden = !this.aiming;
    this.time = this.score = this.shots = this.hits = this.cooldown = this.flash = this.current = 0;
    this.started = false;
    this.result = '';
    if (this.aiming) w.item = savedKit(this.game.choice.cls).slots[0];
    else this.nextGate();
  }

  private nextGate() {
    const [x,z] = course[this.current];
    const [px,pz] = course[this.current-1] ?? [entrance.x,entrance.z];
    this.gate.position.set(x,0,z);
    this.gate.rotation.y = Math.atan2(px-x,pz-z);
  }

  key(code:string) {
    if (!this.active) return;
    if (code === 'Escape') return this.stop();
    if (!this.aiming || this.result) return;
    const index = items.indexOf(this.walker.item);
    if (code === 'Digit1' || code === 'Digit2' || code === 'KeyR') {
      this.walker.item = items[(index + (code === 'Digit1' ? -1 : 1) + items.length) % items.length];
      this.game.audio.switchWeapon();
    }
  }

  private tag() {
    const cam = this.game.gr.camera;
    const dir = cam.getWorldDirection(this.direction);
    this.started = true;
    this.shots++;
    this.cooldown = 60 / WEAPONS[this.walker.item].rpm;
    this.game.audio.play('click','ui',.45,.8);
    if (dir.z >= 0) return;
    for (const d of this.discs) {
      if (d.down) continue;
      const p = d.face.position, t = (p.z+.2-cam.position.z)/dir.z;
      const delta = Math.hypot(cam.position.x+dir.x*t-p.x,cam.position.y+dir.y*t-p.y-ground);
      if (t <= 0 || delta > radius) continue;
      this.game.audio.hit(true,delta<.19);
      this.hits++;
      this.flash = .18;
      this.score += (d.moving ? 20 : 10) + (delta < .19 ? 5 : 0);
      d.down = 3.5;
      if (this.discs.every(d => d.down)) for (const disc of this.discs) disc.down = .32;
      break;
    }
  }

  private finish() {
    const best = this.best;
    const record = this.aiming ? this.score > best.score : !best.race || this.time < best.race;
    this.result = this.aiming ? `${this.score} pts · ${this.hits}/${this.shots} hits` : `Slalom · ${this.time.toFixed(2)} s`;
    if (record) {
      if (this.aiming) best.score = this.score;
      else best.race = this.time;
      this.result += ' · Personal best';
      try { localStorage.setItem(recordsKey, JSON.stringify(best)); } catch { this.result += ' (session only)'; }
    }
    this.time = 0;
    this.reticle.hidden = true;
    this.gate.visible = false;
    this.game.audio.award();
  }

  tick(dt:number) {
    if (!this.active) return '';
    const w = this.walker;
    if (this.result) {
      this.time += dt;
      if (this.time >= 4) { this.stop(); return ''; }
      return this.result;
    }
    const distance = Math.hypot(w.x-entrance.x,w.z-entrance.z);
    if (this.aiming ? distance > 3 : (w.x<-51 || w.x>-33 || w.z<-34 || w.z>-5)) {
      this.stop();
      return 'Left the training area';
    }
    if (this.started) this.time += dt;
    if (this.aiming) {
      const input = this.game.input, kit = WEAPONS[w.item];
      this.cooldown -= dt;
      this.flash -= dt;
      if (this.time >= duration) { this.finish(); return this.result; }
      if (this.cooldown <= 0 && (input.btnPressed[0] || (input.buttons[0] && kit.auto))) this.tag();
      for (const d of this.discs) {
        if (d.moving) d.face.position.x = d.x + 2.14*Math.sin(this.time*1.45);
        d.down = Math.max(0,d.down-dt);
        d.face.rotation.x = Math.min(1,d.down*5)*Math.PI/2;
      }
      this.reticle.style.borderColor = this.flash > 0 ? '#ffc643' : '#fff';
      const change = input.touchMode ? 'Kit' : input.padActive ? 'D-pad' : 'R';
      const fire = input.touchMode ? 'Tap fire' : input.padActive ? 'RT' : 'Click';
      const status = this.started ? `${Math.ceil(duration-this.time)}s · ${this.score} pts` : fire + ' to start';
      return `${status} · ${kit.name} · ${change} to swap`;
    }
    if (!this.started && distance > .15) this.started = true;
    for (const [x,z] of posts) {
      const d = Math.hypot(w.x-x,w.z-z);
      if (d < 1) {
        w.x = x + (d ? (w.x-x)/d : 1);
        w.z = z + (d ? (w.z-z)/d : 0);
      }
    }
    const p = this.gate.position;
    if (Math.hypot(w.x-p.x,w.z-p.z) < 1.43) {
      if (++this.current === course.length) { this.finish(); return this.result; }
      this.nextGate();
      this.game.audio.hit(true,false);
    }
    const bearing = Math.atan2(w.x-p.x,w.z-p.z)-w.yaw;
    const arrow = ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(bearing*4/Math.PI)%8+8)%8];
    return `${this.started ? this.time.toFixed(2)+' s' : 'Move to start'} · Gate ${this.current+1}/${course.length} · ${arrow} ${Math.round(Math.hypot(w.x-p.x,w.z-p.z))} m`;
  }

  stop() {
    if (!this.previous) return;
    const w = this.walker;
    if (this.mode === 'race') w.teleport(entrance.x,entrance.z,entrance.yaw);
    w.item = this.previous.item;
    w.poseFirst(this.previous.first);
    this.previous = undefined;
    this.mode = '';
    this.rack.visible = this.reticle.hidden = true;
    this.course.visible = this.gate.visible = false;
    for (const d of this.discs) {
      d.down = d.face.rotation.x = 0;
      d.face.position.x = d.x;
    }
  }

  dispose() {
    this.stop();
    this.reticle.remove();
    this.root.removeFromParent();
    this.root.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    release(this.root);
  }
}
