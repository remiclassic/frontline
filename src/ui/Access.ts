import { progressStore } from '../core/CaptainStorage';
import { COL } from './MapView';
import { aimHelp, keyName } from '../core/Bindings';
import type { Game } from '../Game';
import type { Match } from '../sim/Match';
import { touchWords } from './Touch';
import { fieldKeys } from './CampPanel';
import type { Soldier } from '../sim/Soldier';

type Pal = { friend: string; enemy: string; squad: string; amber: string };
export const PALETTES: Record<string, { name: string; c: Pal }> = {
  default: { name: 'Standard', c: { friend: '#5aa9e6', enemy: '#f0604d', squad: '#86e07f', amber: '#f2b33d' } },
  deuter: { name: 'Deuteranopia', c: { friend: '#3d9bff', enemy: '#ff9d1e', squad: '#f4f6ff', amber: '#e66bd8' } },
  protan: { name: 'Protanopia', c: { friend: '#4fa8ff', enemy: '#ffc21a', squad: '#f4f6ff', amber: '#d77be8' } },
  tritan: { name: 'Tritanopia', c: { friend: '#35d0e6', enemy: '#ff5a5a', squad: '#ffffff', amber: '#ff9ccf' } },
  contrast: { name: 'High contrast', c: { friend: '#00b7ff', enemy: '#ff2a2a', squad: '#ffff00', amber: '#ffffff' } },
};

const HINT_KEY = 'frontline.hints.v1';

/** Accessibility and onboarding: palettes, HUD scale, reduced motion, sound captions and one-time contextual hints. */
export class Access {
  private capEl: HTMLElement;
  private caps: { el: HTMLElement; t: number }[] = [];
  private last = new Map<string, number>();
  private seen: Set<string>;
  private hintT = 0;
  private hintEl: HTMLElement;
  private hintLife = 0;
  private hintView?:boolean;
  private riding=false;
  private pendingTips=new Map<string,{title:string;text:string;until:number}>();

  constructor(private g: Game) {
    const st = document.createElement('style');
    st.textContent = `.calm *, .calm *::before, .calm *::after { animation: none !important; transition: none !important; }
#captions { position: fixed; left: 50%; bottom: 23%; transform: translateX(-50%); display: flex; flex-direction: column; gap: 4px; align-items: center; pointer-events: none; z-index: 30; }
#captions div { background: rgba(8,10,12,0.82); color: #fff; font: 600 14px/1.3 Bahnschrift, 'Segoe UI', sans-serif; padding: 4px 12px; border-left: 3px solid var(--amber); letter-spacing: .03em; }
#hint { position: fixed; left: 50%; top: 24%; transform: translateX(-50%); max-width: 520px; background: rgba(13,17,19,0.9); border: 1px solid var(--line2); border-left: 3px solid var(--amber); color: var(--text); font: 500 14px/1.45 Bahnschrift, 'Segoe UI', sans-serif; padding: 10px 16px; pointer-events: none; z-index: 30; opacity: 0; transition: opacity .3s; }
#hint b { color: var(--amber); font-weight: 700; letter-spacing: .08em; display: block; font-size: 11px; margin-bottom: 2px; }`;
    document.head.appendChild(st);
    this.capEl = document.createElement('div'); this.capEl.id = 'captions'; this.capEl.setAttribute('aria-live', 'polite');
    this.hintEl = document.createElement('div'); this.hintEl.id = 'hint';
    document.body.append(this.capEl, this.hintEl);
    let seen: string[] = [];
    try { seen = JSON.parse(progressStore().getItem(HINT_KEY) || '[]'); } catch { /* none */ }
    this.seen = new Set(seen);
    // A live camera switch must leave held movement keys and taps intact.
    g.settings.onChange(k => { if (k !== 'thirdPerson' && k !== 'touchAutoAbilities') this.apply(); });
    if (!g.input.touchMode) window.addEventListener('resize', () => this.layoutHud());
    this.apply();
  }

  /** Push every accessibility setting into the page, the input layer and the map colours. */
  apply() {
    const d = this.g.settings.data;
    const pref=this.g.ui?.desktop?.prefs;
    const base=(PALETTES[d.palette] ?? PALETTES.default).c;
    const pal=pref?.custom?{...base,friend:pref.friend,enemy:pref.enemy}:base;
    Object.assign(COL, pal);
    const rs = document.documentElement.style;
    rs.setProperty('--menu-scale', String(d.menuScale));
    rs.setProperty('--friend', pal.friend); rs.setProperty('--enemy', pal.enemy); rs.setProperty('--squad', pal.squad); rs.setProperty('--amber', pal.amber);
    document.body.classList.toggle('calm', d.reducedMotion);
    this.layoutHud();
    this.g.input.setBinds(d.binds);
    this.g.input.padSens = d.padSens;
    if (!d.captions) { this.capEl.innerHTML = ''; this.caps = []; }
    if (!d.hints) this.hintEl.style.opacity = '0';
  }

  layoutHud() {
    const d = this.g.settings.data, rs = document.documentElement.style;
    const hud = document.getElementById('hud');
    hud?.classList.toggle('lean', d.hudLean);
    const touch = this.g.touch;
    // Scale from a 1080p workspace. Extra horizontal space alone should
    // expand the view without making controls larger on ultrawide monitors.
    const monitor = this.g.input.touchMode ? 1 :
      Math.max(1, Math.min(2, innerWidth / 1920, innerHeight / 1080));
    rs.setProperty('--monitor-scale',String(monitor));
    // Preserve the three desktop columns and the gap above the squad panel.
    const zoom = touch ? d.hudScale * touch.zoom :
      Math.min(d.hudScale * monitor * (this.g.ui?.desktop?.prefs.scale??100)/100, Math.max(.8, Math.min(innerWidth / 1000, innerHeight / 576)));
    rs.setProperty('--hud-scale',String(d.hudScale));
    rs.setProperty('--hud-zoom',String(zoom));
    if (hud) for (const el of Array.from(hud.children) as HTMLElement[]) {
      if (el.id === 'markers' || el.id === 'hitmarker' || el.id === 'crosshair' || el.id === 'dmg' || el.id === 'vignette') continue;
      // Safe-area offsets and touch targets are already in viewport pixels.
      const z = touch && (el.classList.contains('hud-top') || ['minimap','weapon','fieldStatus','vitals','capture','prompt','vehHud','scope','supp','buildMenu','train','hint','note','hollowHud','hollowCrew','huntHud','wfHud','ffHud','ironStatus','mechCall','toast'].includes(el.id)) ? 1 : zoom;
      el.style.zoom = z === 1 ? '' : String(z);
    }
  }

  /** A caption for a sound, with the direction it came from. Rate-limited per kind so firefights stay readable. */
  caption(kind: string, text: string, x?: number, z?: number, gap = 1.6) {
    const d = this.g.settings.data;
    if (!d.captions) return;
    const now = performance.now() / 1000;
    if (now - (this.last.get(kind) ?? -9) < gap) return;
    this.last.set(kind, now);
    let dir = '';
    if (x !== undefined && z !== undefined) {
      const cam = this.g.gr.camera, dx = x - cam.position.x, dz = z - cam.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3) {
        const a = Math.atan2(-dx, -dz) - cam.rotation.y, n = Math.atan2(Math.sin(a), Math.cos(a));
        dir = Math.abs(n) < 0.6 ? 'ahead' : Math.abs(n) > 2.5 ? 'behind' : n > 0 ? 'left' : 'right';
        dir = ` — ${dir}${dist > 80 ? ', far' : dist < 20 ? ', close' : ''}`;
      }
    }
    const el = document.createElement('div');
    el.textContent = `[ ${text}${dir} ]`;
    this.capEl.appendChild(el);
    this.caps.push({ el, t: 2.6 });
    while (this.caps.length > 4) this.caps.shift()!.el.remove();
  }

  bind(m: Match) {
    const p = m.player;
    if(m.hunt?.mountain){
      const frost=m.hunt.mountain.frost;
      m.ev.on('mountainWindup',a=>{
        const q=a.pos;
        if(q.distanceToSquared(p.pos)<48**2)
          this.caption('pack',frost?'Wolf ready to leap':a.leader?'Guardian winding up':'Rockling rolling',q.x,q.z,.65);
      });
      m.ev.on('mountainSite',s=>this.caption('site',frost?'Brazier ignites':'Pillar shatters',s.pos.x,s.pos.z));
      m.ev.on('beastState',b=>{
        if(b.state==='windup')this.caption('rush',({pounce:'Frostfang leaps',frost:'Freezing breath',slam:'Stonemaw slams',quake:'Shock wave'} as Record<string,string>)[b.attack],b.pos.x,b.pos.z);
        if(b.state==='stagger')this.caption('crash',frost?'Frostfang stunned':'Stonemaw stunned',b.pos.x,b.pos.z);
      });
    }
    if(m.hunt?.valley){
      m.ev.on('pineFall',q=>{
        if(q.distanceToSquared(p.pos)<100**2)this.caption('pine','Tree falling',q.x,q.z);
      });
      m.ev.on('herdWindup',a=>{
        const q=a.pos;
        if(q.distanceToSquared(p.pos)<55**2)
          this.caption('snort',a.cave?'Boars in the cave':a.leader?'Pack leader snorts':'Boar snorts',q.x,q.z,.8);
      });
      m.ev.on('beastState',b=>{
        if(!b.engaged)return;
        if(b.state==='windup')this.caption('rush','Thornback charging',b.pos.x,b.pos.z);
        if(b.state==='stagger')this.caption('crash','Thornback stunned',b.pos.x,b.pos.z);
      });
    }
    m.ev.on('explosion', (e: { x: number; z: number; big: boolean }) => { if (Math.hypot(e.x - p.pos.x, e.z - p.pos.z) < 140) this.caption('boom', e.big ? 'Large explosion' : 'Explosion', e.x, e.z, 0.8); });
    m.ev.on('shot', (e: { s: Soldier; ox: number; oz: number; cannon: boolean }) => {
      if (e.s.team === p.team) return;
      const d = Math.hypot(e.ox - p.pos.x, e.oz - p.pos.z);
      if (d < 130) this.caption(e.cannon ? 'cannon' : 'fire', e.cannon ? 'Enemy cannon fire' : 'Enemy gunfire', e.ox, e.oz, 2.2);
    });
    m.ev.on('paneBreak', (q: { x: number; z: number }) => { if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 40) this.caption('glass', 'Glass breaks', q.x, q.z); });
    m.ev.on('propBreak', (q: { x: number; z: number }) => { if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 50) this.caption('smash', 'Something smashes', q.x, q.z); });
    m.ev.on('door', (e: { d: { x: number; z: number }; by: Soldier | null }) => { if (e.by !== p && Math.hypot(e.d.x - p.pos.x, e.d.z - p.pos.z) < 25) this.caption('door', 'Door', e.d.x, e.d.z); });
    m.ev.on('bounce', (q: { pos: { x: number; z: number }; owner?: Soldier }) => { if (Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 14) this.caption('nade', 'Grenade lands nearby', q.pos.x, q.pos.z, 1); });
    m.ev.on('hurt', (e: { target: Soldier }) => { if (e.target === p) this.caption('hurt', 'You are hit', undefined, undefined, 1.2); });
    m.ev.on('enterVehicle', (e: { s: Soldier; v: { spec: { name: string } } }) => { if (e.s === p) this.caption('eng', `${e.v.spec.name}: engine running`, undefined, undefined, 3); });
  }

  /** Show a tip the first time its situation comes up. */
  hint(id: string, title: string, text: string) {
    if (this.g.ui?.desktop?.prefs.hidden.includes('Tutorials') || !this.g.settings.data.hints || this.seen.has(id)) return;
    if(this.hintLife>0){
      if(!this.g.touch&&this.pendingTips.size<4)this.pendingTips.set(id,{title,text,until:performance.now()+3000});
      return;
    }
    this.pendingTips.delete(id);
    this.seen.add(id);
    try { progressStore().setItem(HINT_KEY, JSON.stringify([...this.seen])); } catch { /* ignore */ }
    const header = document.createElement('b');
    header.textContent = title;
    this.hintEl.replaceChildren(header, this.g.touch ? touchWords(text) : text);
    this.hintEl.style.opacity = '1';
    this.hintView=this.g.pc?.thirdPerson;
    const history=this.g.ui?.desktop?.history;
    if(history){history.unshift(title+' · '+text);history.length=Math.min(10,history.length)}
    this.hintLife = this.g.touch?9:Math.min(8,3+text.length/30);
  }
  resetHints() { this.seen.clear(); try { progressStore().removeItem(HINT_KEY); } catch { /* ignore */ } }

  update(dt: number, m: Match | null, playing: boolean) {
    for (let i = this.caps.length - 1; i >= 0; i--) { const c = this.caps[i]; c.t -= dt; if (c.t <= 0) { c.el.remove(); this.caps.splice(i, 1); } }
    const hunting=!!m?.hunt?.valley&&(m.time<10||m.hunt.engaged||m.hunt.valley.herd.some(a=>a.hp&&a.alert&&a.pos.distanceToSquared(m.player.pos)<25**2));
    if(!playing)this.pendingTips.clear();
    if(!this.g.touch&&m&&(m.player.state!=='alive'||this.g.ui?.mapOpen||this.g.ui?.scoreOpen)){
      this.pendingTips.clear();this.hintLife=0;this.hintEl.style.opacity='0';return;
    }
    if(hunting||m?.frostfall||(!this.g.touch&&(this.hintLife>0&&this.hintView!==this.g.pc?.thirdPerson||m&&m.time-m.player.lastShotT<1.5))){this.pendingTips.clear();this.hintLife=0;this.hintEl.style.opacity='0';return;}
    if(!this.g.touch&&this.riding!==!!m?.player.vehicle){
      this.riding=!!m?.player.vehicle;
      this.pendingTips.clear();this.hintLife=0;this.hintEl.style.opacity='0';
    }
    if (this.hintLife > 0) { this.hintLife -= dt; if (this.hintLife <= 0 || !playing) { this.hintLife = 0; this.hintEl.style.opacity = '0'; } }
    if (!m || !playing || !this.g.settings.data.hints || m.zombies || m.frontier&&(m.time<6||m.frontier.evac)) return;
    // Leave the opening objective and sector reward unobstructed.
    if (m.rewards && (m.objectives[0].owner !== 0 || m.rewards.pending || m.time < 15)) return;
    this.hintT -= dt;
    if (this.hintT > 0) return;
    this.hintT = 0.6;
    const p = m.player, pc = this.g.pc;
    if (p.state !== 'alive' || !pc) {this.pendingTips.clear();return}
    if(!this.hintLife)for(const [id,tip] of this.pendingTips){
      this.pendingTips.delete(id);
      if(performance.now()<tip.until){this.hint(id,tip.title,tip.text);break}
    }
    if (this.g.touch && !p.vehicle && !m.opts.training && p.slot.def.kind==='gun' && !this.seen.has('touchAim')) {
      this.hint('touchAim','LOOK & FIRE','Drag Fire or double-tap and hold on the right. Tap Aim to reveal zoom.');
    } else if (!this.g.touch && !p.vehicle && !m.opts.training && p.slot.def.kind==='gun' && !this.seen.has('aimGun')) {
      if (this.g.input.active) this.hint('aimGun','AIM & FIRE',aimHelp(false,this.g.input.padActive,this.g.settings.data.toggleAim));
    } else if (!p.vehicle && !m.opts.training && !m.rewards && !this.seen.has('perspective')) {
      const d = this.g.settings.data;
      const key = keyName(d.binds.KeyV ?? 'KeyV');
      const tip = this.g.touch ? 'Tap View' : this.g.input.padActive ? 'Hold L3 and click R3' :
        'Press ' + (/^[\w .\[\]-]+$/.test(key) ? key : 'your camera key');
      this.hint('perspective','CAMERA',this.g.touch?tip + ' to switch between first and third person while moving.':tip.replace(/^Press /,'')+' · Switch camera');
    }
    const v = p.vehicle;
    if (v) {
      if (['riders', 'outposts', 'aircrew'].includes(this.g.drill?.drill.id ?? '')) return;
      const mount = v.mountAt(p.seat);
      if (mount?.kind === 'gun') this.hint('mounted', mount.label.toUpperCase(), this.g.touch ?
        'Drag FIRE to aim and shoot. Tap CAMERA for a closer view. Tap the next role to change seats.' :
        fieldKeys('Use [LMB] to fire. Press [C] for a closer view and [X] to switch stations. Return to HQ for ammo.', this.g));
      else if(v.freighter)this.hint('ferry','CORMORANT SUPPLY FERRY','Sail east with W. Hold Space to brake at the gold buoy for five seconds. Press E to step onto the deck.');
      else if(v.promenade)this.hint('skywalk','CLOUDBERRY AIRSHIP','Space climbs, Ctrl descends. Press E in flight to walk the observation deck. Press E again to take the helm.');
      else if (v.spec.move === 'air') {
        const flight = this.g.touch ? 'UP climbs and DOWN descends.' : fieldKeys('[Space] climbs and [Ctrl] descends.', this.g);
        const fire = !mount ? '' : this.g.touch ? ' Tap FIRE for missiles.' : fieldKeys(' [LMB] launches missiles.', this.g);
        const seats = this.g.touch ? ' Tap a gun role to change seats.' : fieldKeys(' [X] changes seats.', this.g);
        this.hint('aircrew', v.spec.name.toUpperCase(), flight + fire + seats + ' Land before exiting.');
      }
      else if (v.spec.move === 'water') this.hint('boat', 'PATROL BOAT', 'It only moves on water. Aim with the mouse and fire the deck gun with the left button. Press E near a shore to step off.');
      else if (v.spec.gun === 2) this.hint('tank', 'BATTLE TANK', 'Rifle fire cannot hurt it. The cannon reloads slowly — make each shell count. Rearm and repair near your headquarters.');
      else if (v.spec.heal) this.hint('medic', 'MEDICAL TRANSPORT', 'Park it near the fighting: soldiers around it heal, and the wounded beside it get back up.');
      else if (v.type === 'truck' && !v.convoy && !m.opts.training) {
        const key = keyName(this.g.settings.data.binds.KeyB ?? 'KeyB');
        const action = this.g.touch ? 'tap Build' : this.g.input.padActive ? 'press D-pad down' :
          'press ' + (/^[\w .\[\]-]+$/.test(key) ? key : 'your build key');
        this.hint('forwardCamp', 'FORWARD CAMPS', (m.battle.respawn ? 'Give your team a closer spawn and a place to restock.' : 'Restock and build defenses away from HQ.') +
          ' Drive 90 m from HQ, stop, exit and ' + action + ' to preview a camp.');
      }
      else this.hint('veh', 'VEHICLES', this.g.touch ?
        'Use the stick to drive and BRAKE to stop. Tap a crew role to switch seats or EXIT to get out.' :
        fieldKeys('[Space] brakes. [X] changes crew position and [E] gets out. Squadmates can operate the guns.', this.g));
      return;
    }
    if (pc.ladder) this.hint('ladder', 'LADDERS', 'W climbs, S goes down, Space lets go.');
    else if (m.dyn.ladders.some((l) => Math.hypot(l.x - p.pos.x, l.z - p.pos.z) < 3 && p.pos.y < l.y0 + 1)) this.hint('ladder0', 'LADDERS', 'Walk into a ladder to climb it. Watchtowers give a long view over the battlefield.');
    else if (m.doorNear(p.pos.x, p.pos.z, 2.5)) this.hint('door', 'DOORS AND WINDOWS', 'Press E to open or close a door. Glass breaks when shot. Jump at a window sill or a low wall to vault it.');
    else if (m.events?.active) this.hint('event', 'OPTIONAL OBJECTIVES', 'The amber diamond marks an optional task. Completing it earns extra score and a few tickets for your team. Ignoring it costs nothing.');
    else if (p.lastHurtT > m.time - 1.5 && p.hp < 60) {
      const key = (id: string) => keyName(this.g.settings.data.binds[id] ?? id);
      this.hint('cover', 'UNDER FIRE', this.g.touch ?
        'Tap Aim or Crouch to see more controls. Tap Prone to crawl, or hold Lean L or Lean R beside a wall. Drag Fire to aim and shoot.' :
        this.g.input.padActive ? 'Click R3 to go prone and crawl. Stand or crouch near a wall and hold LT with D-pad left or right to brace.' :
        `Press ${key('KeyH')} to go prone and crawl. Stand or crouch near a wall and hold ${key('KeyZ')} or ${key('KeyX')} to brace. You can fire in either stance.`);
    }
    else if (m.squad.some((s) => s.state === 'down') && p.cls === 'medic') this.hint('revive', 'REVIVE', 'A squad mate is down. Stand over them and hold F to bring them back.');
    else if (pc.canSlide && pc.canDive && !this.seen.has('sprintMoves') && (!m.opts.training || this.g.drill?.drill.id === 'movement')) {
      const key = (id: string) => keyName(this.g.settings.data.binds[id] ?? id);
      this.hint('sprintMoves', 'ON THE RUN', this.g.touch ?
        'Tap Slide or Dive at speed. Jump during a slide, then tap Crouch just before landing to slide again.' :
        this.g.input.padActive ? 'At speed, press B to slide or hold L3 and tap LB to dive. Press A during a slide and tap B just before landing.' :
        `At speed, press ${key('KeyC')} to slide or ${key('KeyH')} to dive. Jump with ${key('Space')} during a slide and tap ${key('KeyC')} just before landing.`);
    }
    else if (m.frontier&&m.time>20)this.hint('frontier','MISSION BOARD','Open the map to check contracts. Bring cargo to a friendly ring to secure it.');
    else if (m.time > 20) this.hint('orders', 'SQUAD ORDERS', 'Hold Q to give your squad an order. Open the map with M and click an objective to send them there.');
  }
}
