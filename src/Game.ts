import * as THREE from 'three/webgpu';
import { DRILLS, DRILL_IDS, drillById, TrainingProgress, DrillRun, type Drill } from './core/Training';
import { Settings } from './core/Settings';
import { Input } from './core/Input';
import { clamp, damp, distToSegment } from './core/math';
import { DEFAULT_BATTLE, type BattleConfig, type ClassId, type WeaponDef, visibility } from './config';
import { Career, type MatchSummary } from './core/Career';
import { Terrain } from './world/Terrain';
import { ColliderWorld } from './world/Colliders';
import { NavGrid } from './world/NavGrid';
import { WorldBuilder } from './world/WorldBuilder';
import { OBJ_DEFS, HQ, MAP, setActiveMap } from './world/Layout';
import { MAPS } from './world/maps';
import type { MapDef } from './world/MapDef';
import { loadCustomMaps } from './world/MapStore';
import { Match } from './sim/Match';
import type { Soldier } from './sim/Soldier';
import { PlayerController } from './player/PlayerController';
import { GameRenderer } from './render/Renderer';
import { EntityViews } from './render/Views';
import { Effects } from './render/Effects';
import { ViewModel } from './render/ViewModel';
import { AudioManager } from './audio/Audio';
import { UI } from './ui/UI';
import { buildMapBase } from './ui/MapView';
import { Bench, SUITE_MAPS, SUITE_SIZES, saveSuite, type BenchResult, type BenchSuite } from './core/Bench';
import { VERSION } from './version';
import { assess, probe, type Compat } from './core/Compat';
import { DebugOverlay } from './ui/DebugOverlay';
import { DynProps } from './render/DynProps';
import { Access } from './ui/Access';
import { Editor } from './editor/Editor';
import type { Breakable, Pane, Door } from './world/Dynamic';
import { mulberry32 } from './core/math';

export type GameState = 'loading' | 'menu' | 'deploy' | 'playing' | 'paused' | 'results' | 'editor';
// rAF is throttled or paused in background tabs: race it against a timer so loading still completes.
const BATTLE_KEY = 'frontline.battle.v1';
function loadBattle(): BattleConfig {
  try { const raw = localStorage.getItem(BATTLE_KEY); if (raw) return { ...DEFAULT_BATTLE, ...JSON.parse(raw) }; } catch { /* storage unavailable */ }
  return { ...DEFAULT_BATTLE };
}
const nextFrame = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); setTimeout(r, 60); });

/** Composition root: owns every system and the top-level state machine + frame loop. */
export class Game {
  settings = new Settings();
  input: Input;
  gr: GameRenderer;
  audio: AudioManager;
  ui!: UI;
  terrain = new Terrain();
  col = new ColliderWorld();
  nav = new NavGrid();
  world!: WorldBuilder;
  mapBase!: HTMLCanvasElement;
  effects!: Effects;
  match: Match | null = null;
  pc: PlayerController | null = null;
  views: EntityViews | null = null;
  vm: ViewModel | null = null;
  state: GameState = 'loading';
  choice = { team: 0, cls: 'rifleman' as ClassId, spawn: 'hq' };
  career = new Career();
  /** training facility: saved completion, the drill in progress and its bookkeeping */
  trainProg = new TrainingProgress();
  drill: DrillRun | null = null;
  private trainMap = 'valley';
  private pendingDrill = '';
  private drillNextT = 0;
  private dr = { x: 0, z: 0, dist: 0, yaw: 0, turn: 0, flown: false, firstOrder: '', fobs: new Map<object, number>() };
  /** the custom battle being edited in the menu (persisted) */
  battle: BattleConfig = loadBattle();
  /** the configuration of the running match */
  active: BattleConfig = { ...DEFAULT_BATTLE };
  spectate = false;
  specTarget: Soldier | null = null;
  private specSnap = false;
  private custom = false;
  mapId = '';
  bench: Bench | null = null;
  dbg = new DebugOverlay();
  dynProps: DynProps | null = null;
  access!: Access;
  editor: Editor | null = null;
  /** the battlefield being playtested from the editor, if any */
  testing: MapDef | null = null;
  private testMode = 'conquest';
  private cpuAvg = 0;
  /** render-side scene update of the last frame (animation, effects), ms */
  animMs = 0;
  /** the benchmark battle draws from its own random stream so rendering cannot change the fight */
  private simRng: (() => number) | null = null;
  benchResult: BenchResult | null = null;
  private training = false;
  private last = 0;
  private orbit = 0.6;
  private deathT = 0;
  private endT = 0;
  private hintT = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.gr = new GameRenderer(canvas, this.settings);
    this.audio = new AudioManager(this.settings);
    if (new URLSearchParams(location.search).has('debug')) this.input.fakeLock = true;
    if (new URLSearchParams(location.search).has('ai')) this.dbg.toggle(true);
  }

  async boot() {
    // UI needs the map base, which needs terrain: show a bare loading screen first.
    const tmp = document.getElementById('ui')!;
    tmp.innerHTML = '<div id="loading" class="screen show"><h1>FRONTLINE</h1><div class="sub">TACTICAL BATTLEFIELD</div><div class="loadbar"><i id="loadBar"></i></div><div id="loadText">Initialising renderer</div></div>';
    const prog = (f: number, t: string) => { (document.getElementById('loadBar') as HTMLElement).style.width = f * 100 + '%'; document.getElementById('loadText')!.textContent = t; };
    await nextFrame();
    try { await this.gr.init(); } catch (err) {
      tmp.innerHTML = `<div id="loading" class="screen show"><h1>FRONTLINE</h1><div class="sub">CANNOT START</div><div id="loadText" style="max-width:520px;text-align:center;line-height:1.6;text-transform:none;letter-spacing:0.04em">This browser could not create a WebGPU or WebGL 2 renderer. Update your browser and graphics driver, or turn on hardware acceleration in the browser settings, then reload.<br><br><small>${String(err).replace(/</g, '&lt;')}</small></div></div>`;
      throw err;
    }
    prog(0.2, 'Sculpting terrain'); await nextFrame();
    this.effects = new Effects(this.gr.scene, this.gr, []);
    // look at the hardware once; on a first visit start on a quality preset this device can hold
    try {
      let fresh = false;
      try { fresh = localStorage.getItem('frontline.settings.v1') === null; } catch { fresh = false; }
      this.compat = assess(probe(this.gr.backend, this.gr.gpuName, new URLSearchParams(location.search).has('webgl')));
      if (fresh && this.compat.quality !== this.settings.data.quality) this.settings.set('quality', this.compat.quality);
    } catch (err) { console.warn('Compatibility check failed', err); }
    const first = this.resolveMap(this.battle.map) ? this.battle.map : 'valley';
    this.loadMap(new URLSearchParams(location.search).get('map') ?? first);
    prog(0.8, 'Drawing tactical map'); await nextFrame();
    prog(0.92, 'Compiling shaders'); await nextFrame();
    this.ui = new UI(this);
    this.access = new Access(this);
    this.ui.setLoading(0.95, 'Compiling shaders');
    this.setMenuCamera(0);
    // pre-compiling is an optimisation only: never let it hold the game on the loading screen (it can stall under WebGL 2)
    try { await Promise.race([(this.gr.renderer as any).compileAsync?.(this.gr.scene, this.gr.camera), new Promise((r) => setTimeout(r, 4000))]); } catch { /* optional */ }
    this.gr.render();
    await nextFrame();
    this.bindInput();
    this.state = 'menu';
    this.ui.screen('menu');
    this.last = performance.now();
    this.gr.renderer.setAnimationLoop((t: number) => this.frame(t));
    const qs = new URLSearchParams(location.search);
    this.bootMs = Math.round(performance.now());
    this.ui.menuNotes();
    if (qs.has('selftest')) void import('./dev/SelfTest').then((m) => m.runSelfTest(this)).then((r) => { (window as any).__selftest = r; });
    else if (qs.has('benchsuite')) this.startSuite(Number(qs.get('frames')) || 900);
    else if (qs.has('bench')) this.startBench(Number(qs.get('size')) || 12, Number(qs.get('frames')) || 1800);
    window.addEventListener('beforeunload', (e) => {
      if (this.bench || this.input.fakeLock) return;
      if (this.state === 'playing' || this.state === 'paused' || this.state === 'deploy') { e.preventDefault(); e.returnValue = ''; }
    });
  }

  // ---------------------------------------------------------------- flow

  /** Built-in map by id, or a saved editor map as 'custom:<name>'. */
  resolveMap(id: string): MapDef | null {
    if (id === 'editor') return this.testing ?? this.editor?.def ?? null;
    if (MAPS[id]) return MAPS[id];
    if (id.startsWith('custom:')) return loadCustomMaps()[id.slice(7)] ?? null;
    return null;
  }

  /** Tear down the current battlefield and build another from its definition. Synchronous; takes a moment. */
  loadMap(id: string, def: MapDef | null = null) {
    def = def ?? this.resolveMap(id);
    if (!def) { id = 'valley'; def = MAPS.valley; }
    if (id === this.mapId && !id.startsWith('custom:') && id !== 'editor') return;
    const t0 = performance.now();
    this.disposeMatch();
    setActiveMap(def);
    const scene = this.gr.scene;
    this.terrain.dispose(scene);
    this.world?.dispose();
    this.col.clear();
    this.nav.clear();
    this.terrain.generate();
    this.terrain.buildMeshes(scene);
    this.world = new WorldBuilder(scene, this.terrain, this.col, this.nav, def.terrain.seed * 7 + 1260);
    this.world.build();
    this.dynProps?.dispose();
    this.dynProps = new DynProps(scene, this.world.dyn);
    this.nav.bakeVehicleGrid(this.col.all, (x, z) => this.terrain.heightAt(x, z));
    this.gr.grass = this.world.grass;
    this.gr.applyQuality();
    this.mapBase = buildMapBase(this.terrain, this.nav);
    this.effects.smokers = this.world.smokers;
    this.audio.ambience = def.audio.ambience;
    this.mapId = id;
    this.loadMs = performance.now() - t0;
    this.ui?.mapChanged();
    this.applyEnv(def.weather.time, def.weather.default);
  }
  loadMs = 0;
  /** weather currently shown, and seconds until it may drift */
  wx: BattleConfig['weather'] = 'clear';
  private wxTime: BattleConfig['time'] = 'afternoon';
  private wxT = 200;
  /** Let the weather drift to a neighbouring state the map allows; sky, fog, rain and AI sight follow smoothly. */
  private driftWeather(dt: number) {
    const m = this.match;
    if (!m || m.over || this.training || this.bench || !this.settings.data.dynWeather) return;
    if ((this.wxT -= dt) > 0) return;
    this.wxT = 150 + Math.random() * 120;
    const next: Record<string, BattleConfig['weather'][]> = { clear: ['overcast'], overcast: ['clear', 'rain', 'clear'], rain: ['overcast'], fog: ['overcast'] };
    const opts = next[this.wx].filter((w) => MAP.weather.allowed.includes(w));
    if (!opts.length) return;
    this.shiftWeather(opts[Math.floor(Math.random() * opts.length)]);
  }
  shiftWeather(w: BattleConfig['weather']) {
    this.wx = w;
    this.gr.setEnvironment(this.wxTime, w, MAP.lighting, MAP.weather.precip, true);
    this.audio.setRain(this.gr.raining && !this.gr.snowing);
    if (this.match) this.match.vis = visibility({ ...this.match.battle, weather: w });
  }
  private applyEnv(time: BattleConfig['time'], weather: BattleConfig['weather']) {
    this.wx = weather; this.wxTime = time; this.wxT = 150 + Math.random() * 120;
    this.gr.setEnvironment(time, weather, MAP.lighting, MAP.weather.precip);
    this.audio.setRain(this.gr.raining && !this.gr.snowing);
  }

  /** what this device can do; filled in once the renderer is up */
  compat: Compat = { level: 'good', quality: 'high', notes: [], summary: '' };
  /** Development helper: save the current picture to public/shots/<name>.jpg through the dev server (see vite.config.ts). */
  async shot(name: string, width = 1280): Promise<string> {
    if (!import.meta.env.DEV) return 'only in development';
    (this.gr.renderer as any)._nodes?.nodeFrame?.update?.();
    this.gr.render();
    const c = document.createElement('canvas');
    c.width = width; c.height = Math.round((width * this.canvas.height) / this.canvas.width);
    c.getContext('2d')!.drawImage(this.canvas, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.84));
    if (!blob) return 'no picture';
    const res = await fetch('/__shot?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
    return `${res.status} ${await res.text()} ${Math.round(blob.size / 1024)} kB`;
  }
  /** time from page navigation to the menu being ready, ms */
  bootMs = 0;
  /** full benchmark suite in progress: every built-in battlefield at 12 v 12, then at 20 v 20 */
  suite: { queue: { map: string; size: number }[]; frames: number; runs: BenchResult[]; total: number } | null = null;
  startSuite(frames = 900) {
    const queue: { map: string; size: number }[] = [];
    for (const size of SUITE_SIZES) for (const map of SUITE_MAPS) queue.push({ map, size });
    this.suite = { queue, frames, runs: [], total: queue.length };
    this.nextSuiteRun();
  }
  private nextSuiteRun() {
    const s = this.suite!, q = s.queue.shift();
    if (!q) {
      this.suite = null;
      const done: BenchSuite = { version: VERSION, backend: this.gr.backend, quality: this.settings.data.quality, resolution: `${this.canvas.width}x${this.canvas.height}`, when: new Date().toISOString(), userAgent: navigator.userAgent, bootMs: this.bootMs, runs: s.runs };
      saveSuite(done);
      this.suiteResult = done;
      this.ui.showSuite(done);
      return;
    }
    this.startBench(q.size, s.frames, q.map);
    this.ui.busyNote(`Benchmark ${s.total - s.queue.length} of ${s.total} · ${q.map} · ${q.size} v ${q.size} · keep this tab visible`);
  }
  suiteResult: BenchSuite | null = null;

  /** Seeded AI-only battle watched through the spectator camera, measured over a fixed number of fixed-step frames. */
  startBench(teamSize = 12, frames = 1800, map = this.mapId) {
    this.simRng = mulberry32(20260);
    const sys = Math.random;
    Math.random = this.simRng;
    this.benchResult = null;
    this.input.fakeLock = true;
    const keep = this.battle;
    this.battle = { ...DEFAULT_BATTLE, map, teamSize, minutes: 30, tickets: 600 };
    this.startMatch(false, true);
    this.battle = keep; // a benchmark never changes the player's saved battle setup
    for (let i = 0; i < 20 * 45; i++) this.match!.update(0.05); // skip to contact
    Math.random = sys;
    this.setSpectate(true);
    this.bench = new Bench(frames);
    this.gr.gpuSamples.length = 0;
    this.ui.busyNote(`Benchmark running · ${teamSize} v ${teamSize} · ${frames} frames`);
  }
  private endBench() {
    const b = this.bench!, m = this.match!, i = this.gr.renderer.info;
    this.bench = null;
    this.benchResult = b.result({ map: this.mapId, teamSize: this.active.teamSize, quality: this.settings.data.quality, backend: this.gr.backend, resolution: `${this.canvas.width}x${this.canvas.height}`, geometries: i.memory.geometries, textures: i.memory.textures, loadMs: Math.round(this.loadMs), kills: m.soldiers.reduce((a, s) => a + s.kills, 0) }, this.gr.gpuTiming ? this.gr.gpuSamples : null);
    this.quit();
    if (this.suite) { this.suite.runs.push(this.benchResult); this.nextSuiteRun(); return; }
    this.ui.showBench(this.benchResult);
  }

  saveBattle() { try { localStorage.setItem(BATTLE_KEY, JSON.stringify(this.battle)); } catch { /* ignore */ } }

  /** The battle Quick Play would start right now: a different map each time, sized for this machine, gentle for newcomers. */
  recommended(): BattleConfig {
    const st = this.settings.stats, n = st.matches;
    const maps = ['valley', 'coast', 'dust', 'iron', 'frost'];
    const times = ['afternoon', 'morning', 'sunset'] as const;
    return { ...DEFAULT_BATTLE, map: maps[n % maps.length], mode: 'conquest', teamSize: this.settings.data.quality === 'low' ? 8 : 12, difficulty: n < 3 ? 'casual' : 'normal', time: times[n % times.length], weather: 'clear' };
  }
  private preset: BattleConfig | null = null;
  private autoDeploy = false;

  // ------------------------------------------------------------------ training facility
  /** Start (or continue) training at a drill. Without an id: the first drill not yet completed. */
  startTraining(id?: string) {
    const d = id ? drillById(id) : this.trainProg.next() ?? DRILLS[0];
    if (d.offline) { this.drill = new DrillRun(d, this.trainProg); return; }
    this.trainMap = d.map ?? 'valley';
    this.pendingDrill = d.id;
    this.autoDeploy = true;
    this.startMatch(true);
  }
  /** Switch to a drill inside a running training session: re-equip, set the scene, move the player there. */
  beginDrill(d: Drill) {
    const m = this.match;
    if (!m || !this.training || d.offline) return;
    if ((d.map ?? 'valley') !== this.trainMap) { this.startTraining(d.id); return; }
    const p = m.player;
    this.drill = new DrillRun(d, this.trainProg);
    this.drillNextT = 0;
    if (p.vehicle) m.exitVehicle(p);
    if (p.state !== 'alive' || (d.cls && p.cls !== d.cls)) { if (d.cls) { this.choice.cls = d.cls; p.cls = d.cls; } p.respawnT = 0; m.spawn(p, 'hq'); }
    p.hp = 100;
    const mates = m.squad.filter((s) => s !== p);
    for (const s of mates) { if (s.state !== 'alive') { s.respawnT = 0; m.spawn(s, 'hq'); } s.hp = 100; }
    if (d.id === 'medic') {
      // one wounded, one down, both right beside the player
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      mates.slice(0, 2).forEach((s, i) => { const x = p.pos.x + fx * 4 + (i ? 2.5 : -2.5) * fz, z = p.pos.z + fz * 4 - (i ? 2.5 : -2.5) * fx; s.pos.set(x, m.groundAt(x, z, p.pos.y + 1), z); });
      for (const s of mates.slice(0, 2)) if (s.ai) { s.ai.order = 'hold'; s.ai.ox = s.pos.x; s.ai.oz = s.pos.z; }
      if (mates[0]) mates[0].hp = 35;
      // a real wound, not the instant removal the training ground normally uses; and no bleeding out while the player learns
      if (mates[1]) { m.opts.training = false; m.damage(mates[1], 500, null); m.opts.training = true; if (mates[1].state === 'down') mates[1].downT = 600; }
    }
    if (d.id === 'engineer') { const v = m.vehicles.find((q) => q.alive && q.type === 'rover' && q.home.team === p.team); if (v) v.hp = v.spec.hp * 0.45; }
    this.dr = { x: p.pos.x, z: p.pos.z, dist: 0, yaw: 0, turn: 0, flown: false, firstOrder: '', fobs: new Map() };
    this.drillTravel();
    this.ui.toast(d.title, 'Drill started', 'f');
  }
  /** Put the player where the current drill takes place. */
  drillTravel() {
    const m = this.match, d = this.drill?.drill;
    if (!m || !d || !this.pc) return;
    const p = m.player;
    if (p.state !== 'alive') return;
    if (p.vehicle) m.exitVehicle(p);
    const hq = m.spawnPoints(p.team)[0];
    let x = hq.x, z = hq.z, face: { x: number; z: number } | null = null;
    const veh = (type: string) => m.vehicles.find((q) => q.alive && q.type === type && q.home.team === p.team && !q.occupied);
    if (d.area === 'objective') {
      let bd = 1e9, bo = m.objectives[0];
      for (const o of m.objectives) { const dd = Math.hypot(o.def.x - hq.x, o.def.z - hq.z); if (dd < bd) { bd = dd; bo = o; } }
      const l = bd || 1;
      [x, z] = this.nav.nearestFree(bo.def.x + ((hq.x - bo.def.x) / l) * (bo.def.r + 7), bo.def.z + ((hq.z - bo.def.z) / l) * (bo.def.r + 7));
      face = { x: bo.def.x, z: bo.def.z };
    } else if (d.area === 'range') {
      const tg = m.teams[1 - p.team].find((s) => s.ai?.passive && s.state === 'alive');
      if (tg) { const dx = tg.pos.x - hq.x, dz = tg.pos.z - hq.z, l = Math.hypot(dx, dz) || 1, back = Math.min(l - 4, 24); [x, z] = this.nav.nearestFree(tg.pos.x - (dx / l) * back, tg.pos.z - (dz / l) * back); face = { x: tg.pos.x, z: tg.pos.z }; }
    } else if (d.area === 'rover' || d.area === 'truck' || d.area === 'heli' || d.area === 'boat') {
      const v = veh(d.area);
      if (v) {
        if (d.area === 'boat') { m.enterVehicle(p, v); return; }
        const sx = Math.cos(v.yaw), sz = -Math.sin(v.yaw);
        [x, z] = this.nav.nearestFree(v.pos.x + sx * (v.spec.hx + 3.5), v.pos.z + sz * (v.spec.hx + 3.5));
        face = { x: v.pos.x, z: v.pos.z };
      }
    }
    p.pos.set(x, m.groundAt(x, z, this.terrain.heightAt(x, z) + 1), z);
    if (face) { this.pc.yaw = Math.atan2(-(face.x - x), -(face.z - z)); this.pc.pitch = 0; }
    this.dr.x = x; this.dr.z = z; this.dr.dist = 0;
  }
  /** Something a drill is watching for has happened. */
  drillFlag(flag: string) {
    const off = this.trainProg.note(flag);
    if (off) { this.ui.toast('Drill complete', off.title, 'f'); this.audio.award(); }
    const r = this.drill?.mark(flag);
    if (!r) return;
    if (r === 'done') {
      this.ui.toast('Drill complete', `${this.drill!.drill.title} · ${this.trainProg.count} of ${DRILLS.length}`, 'f');
      this.audio.capture(true);
      this.drillNextT = 4.5;
    } else this.audio.award();
  }
  /** Step to the next or previous drill; `auto` skips those already completed. */
  drillStep(dir: number, auto = false) {
    if (!this.training || !this.match) return;
    const cur = this.drill?.drill.id ?? DRILLS[0].id;
    let nd: Drill | null = null;
    if (auto) nd = this.trainProg.next(cur);
    else { let i = DRILL_IDS.indexOf(cur); for (let k = 0; k < DRILLS.length; k++) { i = (i + dir + DRILLS.length) % DRILLS.length; if (!DRILLS[i].offline) { nd = DRILLS[i]; break; } } }
    if (!nd) { this.drillNextT = 0; this.ui.toast('Training complete', 'Every drill is done. Free practice.', 'f'); return; }
    this.beginDrill(nd);
  }
  /** The things a drill needs that no event announces: stances, distances, altitude. */
  private updateDrill(dt: number) {
    const m = this.match, run = this.drill, pc = this.pc;
    if (!m || !run || !pc || this.state !== 'playing') return;
    if (this.drillNextT > 0) { this.drillNextT -= dt; if (this.drillNextT <= 0) this.drillStep(1, true); return; }
    const p = m.player, id = run.drill.id, f = (k: string) => this.drillFlag(k), v = p.vehicle;
    const step = Math.hypot(p.pos.x - this.dr.x, p.pos.z - this.dr.z);
    if (step < 30) this.dr.dist += step;
    this.dr.x = p.pos.x; this.dr.z = p.pos.z;
    if (id === 'movement') {
      if (!v && p.speed > 2 && !p.sprinting) f('move');
      if (p.sprinting) f('sprint');
      if (p.crouch) f('crouch');
      if (p.prone) f('prone');
      if (Math.abs(p.lean) > 0.5) f('lean');
    } else if (id === 'weapons') { if (pc.ads > 0.8) f('ads'); }
    else if (id === 'capture') { if (m.objectives.some((o) => Math.hypot(o.def.x - p.pos.x, o.def.z - p.pos.z) < o.def.r)) f('inZone'); if (m.objectives.some((o) => o.owner === p.team)) f('capture'); }
    else if (id === 'map') { if (this.ui.mapOpen) f('map'); }
    else if (id === 'medic') {
      if (pc.using && pc.prompt.startsWith('Healing')) f('heal');
      // the casualties wait for the player: nobody else treats them
      const w = m.squad.filter((s) => s !== p)[0];
      if (w && !run.has('heal') && w.state === 'alive' && w.hp > 45) w.hp = 45;
    }
    else if (id === 'engineer') { if (pc.using && p.slot.def.kind === 'repair') f('repair'); }
    else if (id === 'outposts') {
      for (const fb of m.fobs) { if (fb.team !== p.team) continue; const was = this.dr.fobs.get(fb); if (was !== undefined && fb.supplies > was + 1) f('supply'); this.dr.fobs.set(fb, fb.supplies); }
    } else if (id === 'driving') {
      if (v && v.driver === p && v.spec.move === 'ground') { if (!run.has('enter')) { f('enter'); this.dr.dist = 0; } if (this.dr.dist > 100) f('drive'); if (pc.cockpit) f('seat'); }
      else if (!v && run.has('drive')) f('exit');
    } else if (id === 'helicopter') {
      if (v && v.spec.move === 'air' && v.driver === p) {
        if (!run.has('enterHeli')) { f('enterHeli'); this.dr.dist = 0; }
        if (v.alt > 15) { f('climb'); this.dr.flown = true; }
        if (this.dr.dist > 150 && v.alt > 4) f('fly');
        if (this.dr.flown && run.has('fly') && v.alt < 0.6 && Math.abs(v.speed) < 2 && v.alive) f('land');
      }
    } else if (id === 'boat') {
      if (v && v.spec.move === 'water') {
        if (Math.abs(v.speed) > 2) { if (!run.has('enterBoat')) { f('enterBoat'); this.dr.dist = 0; this.dr.yaw = v.yaw; this.dr.turn = 0; } }
        if (this.dr.dist > 120) f('sail');
        let dy = v.yaw - this.dr.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        this.dr.turn += Math.abs(dy); this.dr.yaw = v.yaw;
        if (this.dr.turn > Math.PI) f('boatTurn');
      }
    }
  }
  /** Events that tick drill steps. Registered for every training match. */
  private bindDrills(m: Match) {
    const p = m.player, f = (k: string) => this.drillFlag(k);
    m.ev.on('jump', () => f('jump'));
    m.ev.on('playerFire', () => f('fire'));
    m.ev.on('hit', (e: { attacker: Soldier; target?: Soldier }) => { if (e.attacker === p && e.target) f('hit'); });
    m.ev.on('reload', () => f('reload'));
    m.ev.on('switch', () => f('switch'));
    m.ev.on('inspect', () => f('inspect'));
    m.ev.on('throw', () => f('grenade'));
    m.ev.on('smoke', () => f('smoke'));
    m.ev.on('order', (o: { type: string }) => { if (this.ui.mapOpen) f('mapOrder'); if (!this.dr.firstOrder) { this.dr.firstOrder = o.type; f('order'); } else if (o.type !== this.dr.firstOrder) f('order2'); });
    m.ev.on('rallyAdd', () => f('rally'));
    m.ev.on('revive', (e: { by: Soldier | null }) => { if (e.by === p) f('revive'); });
    m.ev.on('sandbagAdd', () => f('sandbag'));
    m.ev.on('ammoAdd', () => f('ammoBox'));
    m.ev.on('resupply', () => f('resupply'));
    m.ev.on('fobAdd', () => f('fob'));
    m.ev.on('enterVehicle', (e: { s: Soldier; v: { type: string } }) => { if (e.s === p && e.v.type === 'truck') f('enterTruck'); });
  }
  /** Recommended battle, no questions: straight past the deployment screen into the field as the current class. */
  quickPlay() { this.autoDeploy = true; this.startMatch(false, false, this.recommended()); }

  startMatch(training: boolean, custom = false, preset: BattleConfig | null = null) {
    this.training = training;
    this.custom = custom && !training;
    this.preset = training || custom ? null : preset;
    this.active = this.preset ? { ...this.preset } : this.custom ? { ...this.battle } : { ...DEFAULT_BATTLE };
    this.spectate = false; this.specTarget = null;
    this.choice.spawn = 'hq';
    const want = training ? this.trainMap : this.active.map;
    if (!training) this.drill = null;
    const go = () => {
      this.loadMap(want);
      this.createMatch();
      this.state = 'deploy';
      this.ui.screen('deploy');
      this.ui.hud(false);
      if (this.autoDeploy) { this.autoDeploy = false; this.deploy(); if (this.training && this.pendingDrill) { const d = this.pendingDrill; this.pendingDrill = ''; this.beginDrill(drillById(d)); } if ((this.state as string) === 'playing') this.ui.toast('Quick Play', 'Follow the objective markers. Esc pauses.', 'f'); }
    };
    // switching battlefield takes a moment: show the loading screen for one frame first
    if (want !== this.mapId && !this.input.fakeLock) { this.state = 'loading'; this.ui.busy('Preparing ' + (this.resolveMap(want)?.name ?? 'battlefield')); setTimeout(go, 40); }
    else go();
  }

  private disposeMatch() {
    if (this.match) {
      for (const b of this.match.sandbags) this.col.remove(b.col);
      for (const f of this.match.fobs) for (const c of f.cols) this.col.remove(c);
    }
    this.views?.dispose();
    this.vm?.dispose();
    this.match = null; this.pc = null; this.views = null; this.vm = null;
  }

  private createMatch() {
    this.disposeMatch();
    const m = new Match(this.terrain, this.col, this.nav, { playerTeam: this.choice.team, playerClass: this.choice.cls, training: this.training, battle: this.active }, this.world.vehicleSpawns, this.world.dyn);
    this.applyEnv(this.training ? 'afternoon' : this.active.time, this.training ? 'clear' : this.active.weather);
    this.match = m;
    this.pc = new PlayerController(m, this.input, this.settings, this.gr.camera);
    this.views = new EntityViews(this.gr.scene, m, this.world.flags, this.career.data.look);
    this.dynProps?.sync();
    if (!new URLSearchParams(location.search).has('nowarm')) this.gr.prewarm();
    m.ev.on('propBreak', (b: Breakable) => { this.dynProps?.breakProp(b); this.effects.debris(b.x, b.y + 0.6, b.z, b.kind === 'fence' ? 0x8a6b45 : b.color, 7); this.audio.smash(b.x, b.y, b.z, b.kind === 'barrel'); });
    m.ev.on('paneBreak', (p: Pane) => { this.dynProps?.breakPane(p); this.effects.debris(p.x, p.y + p.h / 2, p.z, 0xcfe8f2, 9, 0.07); this.audio.glass(p.x, p.y, p.z); });
    m.ev.on('door', (e: { d: Door }) => this.audio.door(e.d.x, e.d.y + 1, e.d.z));
    m.ev.on('vault', () => this.audio.land());
    this.access.bind(m);
    m.ev.on('battleEvent', (e: { event: { title: string; desc: string; reward: number }; state: string }) => {
      if (e.state === 'start') this.ui.toast('Optional objective', e.event.title, 'n');
      else if (e.state === 'done') this.ui.toast('Objective complete', `${e.event.title} · +${e.event.reward}`, 'f');
      else this.ui.toast('Objective missed', e.event.title, 'e');
    });
    this.vm = new ViewModel(this.gr.camera, this.choice.team, this.career.data.look, this.settings);
    this.vm.bind(m);
    this.effects.bind(m);
    this.effects.playerMuzzle = (o) => (this.vm ? this.vm.muzzleWorld(o) : false);
    this.ui.bindMatch(m);
    this.bindAudio(m);
    this.deathT = 0; this.endT = 0;
    m.ev.on('dead', (e: { target: Soldier }) => { if (e.target.isPlayer) this.deathT = 1.6; });
    m.ev.on('matchEnd', () => { this.endT = 3; this.ui.toast('Match over', m.winner === m.player.team ? 'Victory' : m.winner < 0 ? 'Draw' : 'Defeat', m.winner === m.player.team ? 'f' : 'e'); this.audio.matchEnd(m.winner === m.player.team); });
  }

  setTeam(t: number) {
    if (!this.match || this.match.player.spawnCount > 0 || t === this.choice.team) return;
    this.choice.team = t;
    this.choice.spawn = 'hq';
    this.createMatch();
  }

  deploy() {
    const m = this.match;
    if (!m || this.state !== 'deploy' || m.player.respawnT > 0 || m.over) return;
    const p = m.player;
    this.setSpectate(false);
    p.cls = this.choice.cls;
    m.spawn(p, this.choice.spawn);
    this.state = 'playing';
    this.ui.screen('none');
    this.ui.hud(true);
    this.audio.deploy();
    this.lock();
  }

  private lock() {
    this.input.lock();
    this.hintT = 0.5;
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    if (this.ui.mapOpen) this.ui.setMap(false);
    this.ui.setRadial(false);
    this.ui.setScoreboard(false);
    this.ui.clickHint(false);
    this.ui.setPause(true);
    this.input.unlock();
  }
  resume() {
    if (this.state !== 'paused') return;
    this.ui.setPause(false);
    this.state = 'playing';
    this.lock();
  }
  setSpectate(on: boolean) {
    if (this.state !== 'deploy' || !this.match) on = false;
    if (on === this.spectate) return;
    this.spectate = on;
    this.specSnap = true;
    if (on && !this.specTarget) this.spectateNext(1);
    this.ui.screen(on || this.state !== 'deploy' ? 'none' : 'deploy');
    this.ui.setSpectate(on);
  }
  spectateNext(dir: number) {
    const m = this.match;
    if (!m) return;
    let list = m.teams[m.player.team].filter((s) => !s.isPlayer && s.state === 'alive');
    if (!list.length) list = m.soldiers.filter((s) => !s.isPlayer && s.state === 'alive');
    if (!list.length) { this.specTarget = null; return; }
    const i = this.specTarget ? list.indexOf(this.specTarget) : -1;
    this.specTarget = list[(i + dir + list.length) % list.length];
    this.specSnap = true;
  }
  private updateSpectate(dt: number) {
    const m = this.match!;
    if (!this.specTarget || this.specTarget.state === 'dead') this.spectateNext(1);
    const t = this.specTarget;
    if (!t) { this.setMenuCamera(dt); return; }
    const cam = this.gr.camera, veh = t.vehicle;
    const yaw = veh ? veh.yaw : t.yaw, dist = veh ? 10 : 4.4, up = veh ? 3.6 : 2.3;
    const tx = t.pos.x + Math.sin(yaw) * dist, tz = t.pos.z + Math.cos(yaw) * dist;
    const ty = Math.max(t.pos.y + up, this.terrain.heightAt(tx, tz) + 0.8);
    const k = this.specSnap ? 1e6 : 5;
    this.specSnap = false;
    cam.position.set(damp(cam.position.x, tx, k, dt), damp(cam.position.y, ty, k, dt), damp(cam.position.z, tz, k, dt));
    cam.rotation.order = 'YXZ';
    cam.lookAt(t.pos.x, t.pos.y + 1.5, t.pos.z);
    if (cam.fov !== 65) { cam.fov = 65; cam.updateProjectionMatrix(); }
    void m;
  }

  // ---------------------------------------------------------------- battlefield editor

  openEditor() {
    this.drillFlag('editorOpen');
    this.disposeMatch();
    this.testing = null;
    this.editor ??= new Editor(this);
    this.input.unlock();
    this.ui.hud(false); this.ui.clickHint(false); this.ui.setPause(false);
    this.ui.screen('none');
    this.state = 'editor';
    this.editor.show();
  }
  closeEditor() {
    this.testing = null;
    this.applyEnv(MAP.weather.time, MAP.weather.default);
    this.state = 'menu';
    this.ui.screen('menu');
  }
  /** Play a battlefield straight from the editor. Quitting the match returns to the editor. Nothing is recorded to the career. */
  playtest(def: MapDef, mode: string) {
    this.drillFlag('editorTest');
    this.testing = def;
    this.testMode = mode;
    const keep = this.battle;
    this.battle = { ...DEFAULT_BATTLE, map: 'editor', mode: mode as BattleConfig['mode'], teamSize: 8, time: def.weather.time, weather: def.weather.default };
    this.startMatch(false, true);
    this.battle = keep;
  }

  quit() {
    if (this.testing && this.editor) {
      this.spectate = false; this.specTarget = null;
      this.ui.setSpectate(false);
      this.openEditor();
      return;
    }
    this.spectate = false; this.specTarget = null;
    this.ui.setSpectate(false);
    this.applyEnv(MAP.weather.time, MAP.weather.default);
    this.disposeMatch();
    this.input.unlock();
    this.ui.setPause(false);
    this.ui.setMap(false);
    this.ui.hud(false);
    this.ui.clickHint(false);
    this.state = 'menu';
    this.ui.screen('menu');
  }
  restart() { this.ui.setSpectate(false); if (this.testing) this.playtest(this.testing, this.testMode); else this.startMatch(this.training, this.custom, this.preset); }

  private toggleMap() {
    if (this.state !== 'playing') return;
    if (this.ui.mapOpen) { this.ui.setMap(false); this.lock(); }
    else { this.ui.setRadial(false); this.ui.setMap(true); this.input.unlock(); this.ui.clickHint(false); }
  }

  orderObjective(idx: number) {
    const m = this.match;
    if (!m || !m.objectives[idx]) return;
    const o = m.objectives[idx];
    const defend = o.owner === m.player.team;
    m.giveOrder(defend ? 'defend' : 'attack', o.def.x, o.def.z, idx);
    this.ui.toast(defend ? 'Defend ' + o.def.name : 'Attack ' + o.def.name, 'Squad order issued', 'f');
  }

  private radialPick(i: number) {
    const m = this.match, pc = this.pc;
    if (!m || !pc || i < 0 || m.player.state !== 'alive') return;
    const p = m.player;
    if (i === 0) m.giveOrder('follow');
    else if (i === 1) {
      const fx = -Math.sin(pc.yaw), fz = -Math.cos(pc.yaw);
      let best = -1, bs = -1e9;
      for (const o of m.objectives) {
        const dx = o.def.x - p.pos.x, dz = o.def.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
        const sc = (dx * fx + dz * fz) / d - d / 900 - (o.owner === p.team ? 0.25 : 0);
        if (sc > bs) { bs = sc; best = o.idx; }
      }
      this.orderObjective(best);
    } else if (i === 2) m.giveOrder('defend', p.pos.x, p.pos.z);
    else if (i === 3) m.giveOrder('hold', p.pos.x, p.pos.z);
    else if (i === 4) m.giveOrder('regroup');
    else if (i === 5) m.request('medic');
    else if (i === 6) m.request('ammo');
  }

  private bindInput() {
    const inp = this.input;
    inp.onLockChange = (locked) => {
      if (locked) { this.ui.clickHint(false); return; }
      if (this.state === 'playing' && !this.ui.mapOpen && !inp.fakeLock) this.pause();
    };
    inp.onKey = (code) => {
      if (code === 'Escape') {
        if (this.ui.modalOpen) this.ui.closeModal();
        else if (this.ui.mapOpen) this.toggleMap();
        else if (this.state === 'paused') this.resume();
        else if (this.spectate) this.setSpectate(false);
        else if (this.state === 'playing' && inp.fakeLock) this.pause();
      } else if (code === 'KeyM') this.toggleMap();
      else if (this.training && this.state === 'playing' && code === 'PageDown') this.drillStep(1);
      else if (this.training && this.state === 'playing' && code === 'PageUp') this.drillStep(-1);
      else if (this.training && this.state === 'playing' && code === 'Home') this.drillTravel();
      else if (code === 'F3') this.dbg.toggle();
      else if (this.spectate && (code === 'Space' || code === 'Enter')) this.setSpectate(false);
      else if (this.spectate && code === 'ArrowLeft') this.spectateNext(-1);
      else if (this.spectate && code === 'ArrowRight') this.spectateNext(1);
    };
    document.addEventListener('mousedown', (e) => {
      if (this.state === 'playing' && !inp.active && !this.ui.mapOpen) this.lock();
      else if (this.spectate && !(e.target as HTMLElement).closest('button')) this.spectateNext(e.button === 2 ? -1 : 1);
    });
  }

  private bindAudio(m: Match) {
    const a = this.audio, cam = this.gr.camera.position;
    m.ev.on('shot', (e: any) => {
      const s: Soldier = e.s;
      const snd = e.def ? (e.def as WeaponDef).snd : 0;
      if (s.isPlayer) { a.shot(snd, 0, 0, 0, true, e.cannon); return; }
      a.shot(snd, e.ox, e.oy, e.oz, false, e.cannon);
      if (s.team !== m.player.team && m.player.state === 'alive') {
        const d = distToSegment(cam.x, cam.z, e.ox, e.oz, e.ex, e.ez);
        if (d < 3 && Math.hypot(e.ox - cam.x, e.oz - cam.z) > 12 && Math.random() < 0.5) a.whiz(cam.x + (Math.random() - 0.5) * 4, cam.y, cam.z + (Math.random() - 0.5) * 4);
      }
    });
    m.ev.on('explosion', (e: { x: number; y: number; z: number; big: boolean }) => a.explosion(e.x, e.y, e.z, e.big));
    m.ev.on('step', (e: { sprint: boolean; wet: boolean; surface?: string; quiet?: boolean }) => a.step(e.sprint, e.wet, e.surface, e.quiet));
    m.ev.on('land', () => a.land());
    m.ev.on('reload', (d: { reload?: number }) => a.reload(d?.reload ?? 2.2));
    m.ev.on('inspect', () => a.inspect());
    m.ev.on('vault', () => a.vault());
    m.ev.on('dry', () => a.dry());
    m.ev.on('switch', () => a.switchWeapon());
    if (this.training) this.bindDrills(m);
    m.ev.on('throw', () => a.switchWeapon());
    m.ev.on('place', () => a.land());
    m.ev.on('hit', (e: { attacker: Soldier; killed: boolean; head: boolean }) => { if (e.attacker.isPlayer) a.hit(e.killed, e.head); });
    m.ev.on('hurt', (e: { target: Soldier }) => { if (e.target.isPlayer) a.hurt(); });
    m.ev.on('capture', (e: { team: number; prev: number }) => a.capture(e.team === m.player.team || (e.team < 0 && e.prev !== m.player.team)));
    m.ev.on('radio', (e: { text: string; name?: string }) => a.radio(e.text.length, (e.name ?? '').length));
    m.ev.on('resupply', () => a.resupply());
    m.ev.on('revive', (e: { target: Soldier; by: Soldier }) => { if (e.target.isPlayer || e.by.isPlayer) a.revive(); });
    m.ev.on('enterVehicle', (e: { s: Soldier }) => { if (e.s.isPlayer) a.land(); });
    m.ev.on('smoke', (e: { x: number; y: number; z: number }) => a.smoke(e.x, e.y, e.z));
    m.ev.on('fobAdd', (e: { team: number }) => { if (e.team === m.player.team) a.build(); });
    m.ev.on('rallyAdd', () => a.build());
    m.ev.on('notice', (e: { text: string; good: boolean }) => { if (!e.good) a.deny(); this.ui.note(e.text); });
    m.ev.on('award', (e: { points: number; label: string }) => { a.award(); this.ui.scorePop(`+${e.points} ${e.label.toUpperCase()}`); });
  }

  // ---------------------------------------------------------------- frame

  private setMenuCamera(dt: number, tx = OBJ_DEFS[Math.min(MAP.koth, OBJ_DEFS.length - 1)]?.x ?? 0, tz = OBJ_DEFS[Math.min(MAP.koth, OBJ_DEFS.length - 1)]?.z ?? 0, rad = 125, hgt = 46) {
    this.orbit += dt * 0.045;
    const cam = this.gr.camera;
    const ty = this.terrain.heightAt(tx, tz);
    cam.position.set(tx + Math.sin(this.orbit) * rad, ty + hgt, tz + Math.cos(this.orbit) * rad);
    const gy = this.terrain.heightAt(cam.position.x, cam.position.z) + 6;
    if (cam.position.y < gy) cam.position.y = gy;
    cam.rotation.order = 'YXZ';
    cam.lookAt(tx, ty + 6, tz);
    if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
  }

  private frame(now: number) {
    const raw = clamp((now - this.last) / 1000, 0, 0.25);
    this.last = now;
    const f0 = performance.now();
    let simMs = 0, viewMs = 0;
    const dt = this.bench ? 1 / 60 : Math.min(raw, 0.05);
    const m = this.match, inp = this.input, ui = this.ui;
    inp.pollPad(raw);
    let engine = false, vspeed = 0;

    if (this.state === 'menu' || this.state === 'results' || this.state === 'loading') {
      this.setMenuCamera(dt);
    } else if (this.state === 'editor' && this.editor) {
      this.editor.update(raw);
    } else if (this.state === 'deploy' && m) {
      const s0 = performance.now(), sys = Math.random;
      if (this.bench && this.simRng) Math.random = this.simRng;
      m.update(dt);
      Math.random = sys;
      simMs = performance.now() - s0;
      const pts = m.spawnPoints(m.player.team);
      const sp = pts.find((q) => q.key === this.choice.spawn) ?? pts[0];
      if (this.spectate) this.updateSpectate(dt);
      else this.setMenuCamera(dt, sp.x, sp.z, 62, 40);
    } else if (this.state === 'playing' && m && this.pc) {
      const pc = this.pc, p = m.player;
      // overlays driven by held keys
      const canUi = inp.active && p.state === 'alive';
      const wantRadial = canUi && inp.down('KeyQ') && !p.vehicle;
      if (wantRadial && !ui.radialOpen) ui.setRadial(true);
      else if (!wantRadial && ui.radialOpen) this.radialPick(ui.setRadial(false));
      if (ui.radialOpen) ui.radialMove(inp.mouseDX, inp.mouseDY);
      pc.lookFrozen = ui.radialOpen || ui.mapOpen;
      const wantScore = inp.down('Tab');
      if (wantScore !== ui.scoreOpen) ui.setScoreboard(wantScore);
      m.update(dt);
      pc.update(dt);
      if (p.vehicle && p.state === 'alive') { engine = true; vspeed = p.vehicle.speed + (p.vehicle.throttle !== 0 ? 2 : 0); }
      // nearby AI footsteps
      for (const s of m.soldiers) {
        if (!s.ai || s.state !== 'alive' || s.speed < 2) continue;
        const ph = Math.floor(s.walkPhase / Math.PI);
        if (ph !== (s as any)._ph) { (s as any)._ph = ph; if (s.dist2(p) < 22 * 22) this.audio.stepAt(s.pos.x, s.pos.y, s.pos.z); }
      }
      if (this.deathT > 0) {
        this.deathT -= dt;
        if (this.deathT <= 0 && !m.over) {
          this.state = 'deploy';
          if (ui.mapOpen) ui.setMap(false);
          ui.hud(false); ui.clickHint(false);
          ui.screen('deploy');
          inp.unlock();
          if (!m.battle.respawn && !m.opts.training) this.setSpectate(true);
        }
      }
      if (this.endT > 0) {
        this.endT -= dt;
        if (this.endT <= 0) this.finishMatch(m);
      }
      if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0 && !inp.active && !ui.mapOpen && this.state === 'playing') ui.clickHint(true); }
    }
    if (this.state === 'deploy' && m && this.endT > 0) { this.endT -= dt; if (this.endT <= 0) this.finishMatch(m); }

    const cam = this.gr.camera;
    if (this.state !== 'paused') {
      const v0 = performance.now();
      if (m && this.views) this.views.update(dt, cam);
      viewMs = performance.now() - v0;
      this.dynProps?.update();
    this.access.update(raw, m, this.state === 'playing');
      if (m && this.vm && this.pc) this.vm.update(dt, this.pc, m);
      if (this.vm && this.state !== 'playing') this.vm.root.visible = false;
      this.effects.update(dt, cam, m);
    }
    this.audio.setListener(cam.position.x, cam.position.y, cam.position.z, this.pc && this.state === 'playing' ? this.pc.yaw : cam.rotation.y);
    {
      const p = this.match?.player, inside = !!p && this.state === 'playing' && !p.vehicle && this.nav.isBlocked(p.pos.x, p.pos.z);
      this.audio.setIndoor(inside ? 1 : 0);
      this.audio.setEngine(p?.vehicle ? p.vehicle.type : '');
      this.audio.setWind(this.wx === 'rain' ? 1 : this.wx === 'overcast' ? 0.55 : this.wx === 'fog' ? 0.1 : 0.3);
      this.audio.night = this.wxTime === 'night';
    }
    this.audio.update(dt, engine, vspeed, this.state === 'playing' || this.state === 'deploy');
    if (this.world.blink) this.world.blink.visible = Math.sin(now * 0.004) > 0.2;
    this.world.water.position.y = Math.sin(now * 0.0007) * 0.04;
    this.driftWeather(dt);
    if (this.training) this.updateDrill(dt);
    const u0 = performance.now();
    this.gr.update(dt, raw);
    this.animMs = performance.now() - u0 + viewMs;
    ui.frame(dt);
    if (this.dbg.on) {
      const i = this.gr.renderer.info;
      const lines = [`AI DEBUG (F3) · ${this.gr.backend} · ${this.mapId} · CPU ${this.cpuAvg.toFixed(1)} ms · sim ${simMs.toFixed(2)} ms · AI ${(m?.aiMs ?? 0).toFixed(2)} ms`, `geometries ${i.memory.geometries} · textures ${i.memory.textures} · colliders ${this.col.all.length}`];
      if (m) {
        m.commanders.forEach((c, t) => lines.push(`${t === m.player.team ? 'OURS ' : 'ENEMY'} ${c.log}`));
        lines.push(`alive ${m.teams.map((t) => t.filter((s) => s.state === 'alive').length).join(' v ')} · vehicles driven by AI ${m.vehicles.filter((v) => v.ai).length} · outposts ${m.fobs.length} · event ${m.events?.active ? m.events.active.title : 'none'}`);
      }
      this.dbg.draw(m, cam, lines);
    }
    const r0 = performance.now();
    this.gr.render();
    this.cpuAvg += (performance.now() - f0 - this.cpuAvg) * 0.05;
    inp.endFrame();
    if (this.bench && m) {
      const t1 = performance.now();
      if (this.bench.tick(now, t1 - f0, simMs, m.aiMs, t1 - r0, this.gr.frameCalls, this.gr.frameTris, this.animMs, document.hidden)) this.endBench();
    }
  }

  private finishMatch(m: Match) {
    const p = m.player, st = this.settings.stats;
    if (!this.testing) {
      st.matches++;
      if (m.winner === p.team) st.wins++; else if (m.winner >= 0) st.losses++;
      st.kills += p.kills; st.deaths += p.deaths; st.revives += p.revives; st.captures += p.captures;
      st.bestScore = Math.max(st.bestScore, Math.round(p.score));
      st.playSeconds += Math.round(m.time);
      this.settings.saveStats();
    }
    let earned: ReturnType<Career['record']> | null = null;
    if (!m.opts.training && !this.testing && p.spawnCount > 0) {
      const top = m.teams[p.team].every((s) => s.score <= p.score);
      const sum: MatchSummary = { mode: m.battle.mode, result: m.winner === p.team ? 'win' : m.winner < 0 ? 'draw' : 'loss', cls: p.cls, score: p.score, kills: p.kills, deaths: p.deaths, revives: p.revives, captures: p.captures, logistics: p.logistics, built: p.built, leadership: p.leadership, topOfTeam: top, seconds: m.time, map: this.mapId, events: p.eventsDone };
      earned = this.career.record(sum);
    }
    this.spectate = false;
    this.ui.setSpectate(false);
    this.state = 'results';
    this.input.unlock();
    this.ui.setMap(false);
    this.ui.hud(false);
    this.ui.clickHint(false);
    this.ui.screen('none');
    this.ui.showResults(m, earned);
  }

  /** Debug helpers for automated testing (window.__game.debug). */
  debug = {
    hq: HQ,
    skip: (seconds: number) => { const m = this.match; if (!m) return; for (let i = 0; i < seconds * 20 && !m.over; i++) m.update(0.05); },
  };
}
