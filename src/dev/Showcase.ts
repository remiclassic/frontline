import * as THREE from 'three/webgpu';
import { Soldier } from '../sim/Soldier';
import { sharedMat, GeoAcc } from '../world/Geo';
import { makeSky, LOOK } from '../render/Look';
import { FIGURE } from '../render/creatures/Figure';
import { CharacterRig } from '../render/creatures/CharacterRig';
import type { CharacterId } from '../render/creatures/Fox';
import { characterMid, characterLabel } from '../render/creatures/Species';
import { CULTURE } from '../render/creatures/Culture';
import type { FactionId } from '../sim/Factions';
import { pine, rock, grassTuft } from '../render/creatures/Woodland';
import { VERSION } from '../version';
import { armStudy, bracers, cyclorama, saddle } from './Atelier';

/**
 * Developer character showcase (showcase.html): the signature characters on a turntable, one at a time or as a
 * line-up, posed by the real game rig, under studio or battlefield light. Drag to orbit, wheel to zoom. Counts are
 * read from the renderer after each frame. URL: ?character=badger&faction=mdp&uniform&light=battle&lineup
 *
 * Development helper `__show.shot(name)` saves the picture to public/shots/<name>.jpg through the dev server.
 */

const POSES = ['class', 'neutral', 'idle', 'walk', 'run', 'sprint', 'seated', 'aid', 'fire', 'reload', 'crouch', 'prone', 'down', 'cheer'] as const;
type Pose = typeof POSES[number];
type Light = 'studio' | 'battle' | 'sunset' | 'silhouette';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const params = new URLSearchParams(location.search);
const capture = params.has('capture');
const renderer = new THREE.WebGPURenderer({ canvas, ...(capture ? { alpha: true } : {}), antialias: true, forceWebGL: params.has('webgl'), preserveDrawingBuffer: true } as any);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 2000);

const sun = new THREE.DirectionalLight(0xfff1d6, 2.6), hemi = new THREE.HemisphereLight(0xc4dcf5, 0x6b6248, 1.2), fill = new THREE.DirectionalLight(0xbfd4f0, 0.6), rim = new THREE.DirectionalLight(0xffe2b0, 0);
const edge = new THREE.DirectionalLight(0xb1d5ff, 0);
scene.add(edge);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -5.65; sc.right = sc.top = 5.65; sc.near = 0.5; sc.far = 30;
scene.add(hemi, sun, sun.target, fill, fill.target, rim, rim.target);

// ---- the cast: every signature character, each with its own soldier, hero rig and mid-range model
/** drives the pose; each actor copies its fields */
const s = new Soldier(99, 'pose', 0, 'leader');
const ROSTER: CharacterId[] = ['fox', 'badger', 'rabbit', 'otter', 'stag', 'owl', 'squirrel', 'beaver'];
interface Actor { id: CharacterId; s: Soldier; rig: CharacterRig; far: THREE.Group; root: THREE.Group }
let faction = (params.get('faction') ?? 'nwc') as FactionId;
if (!(faction in CULTURE)) faction = 'nwc';
let uniform = params.has('uniform');
let cast: Actor[] = [];
const actor = new THREE.Group();
scene.add(actor);
function makeCast() {
  for (const a of cast) { a.rig.disposeCape(); actor.remove(a.root); }
  cast = ROSTER.map((id, i) => {
    const L = characterLabel(id);
    const s = new Soldier(1 + i, L.name, 0, L.cls);
    s.isPlayer = false;
    const rig = new CharacterRig(s, null, faction, uniform, id);
    rig.root.traverse((o) => { o.castShadow = true; });
    // the in-game mid-range model, posed as the game poses it at rest
    const mid = characterMid(id, faction), far = new THREE.Group();
    const M = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, sharedMat); m.castShadow = true; return m; };
    const torso = M(mid.torso), arms = M(mid.arms), legL = M(mid.leg), legR = M(mid.leg);
    const f = FIGURE[id], h = f.thigh + f.shin;
    torso.position.y = h;
    legL.position.set(-f.hip - 0.01, h, 0); legR.position.set(f.hip + 0.01, h, 0);
    arms.position.set(0, 0.47 * f.torso, 0);
    torso.add(arms); far.add(torso, legL, legR);
    const root = new THREE.Group(); root.add(rig.root, far); actor.add(root);
    return { id, s, rig, far, root };
  });
}
makeCast();
let current: CharacterId = (params.get('character') as CharacterId) ?? 'fox';
if (!ROSTER.includes(current)) current = 'fox';
document.body.classList.toggle('clean', params.has('clean'));
// Room at the two ends for the commander's cape, the scout's plume and Timber's paddle.
const positions = [3.96, 2.78, 1.77, 0.84, -0.30, -1.40, -2.43, -3.85];
const travelling = (pose: Pose) => pose === 'walk' || pose === 'run' || pose === 'sprint';
let lineup = params.has('lineup');
const sel = () => cast.find((a) => a.id === current)!;

// ---- sets
const { studio, shadows, backdrop } = cyclorama(ROSTER.length);
const black = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false });
const seat = saddle();
const hands = armStudy(camera);
scene.add(seat.root, camera);
const battle = new THREE.Group();
{
  const g = new GeoAcc();
  // a forest clearing: ground disc, pines in rings, rocks and grass, mountains on the horizon
  const ground = new THREE.CircleGeometry(60, 48); ground.rotateX(-Math.PI / 2);
  g.add(ground.toNonIndexed(), new THREE.Matrix4(), 0x5d7a3a, 0);
  let k = 0;
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399, r = 7 + (i % 7) * 3.4 + Math.sin(i * 7.1) * 1.5;
    if (Math.sin(a) < 0 && Math.abs(Math.cos(a) * r) < 6) continue; // clear the front camera path
    pine(g, Math.cos(a) * r, Math.sin(a) * r, 5 + ((i * 37) % 9) * 0.6, i);
    k++;
  }
  for (let i = 0; i < 14; i++) { const a = i * 1.7 + 0.4, r = 3.2 + (i % 5) * 1.6; if (Math.sin(a) < 0 && Math.abs(Math.cos(a) * r) < 4) continue; rock(g, Math.cos(a) * r, Math.sin(a) * r, 0.25 + (i % 3) * 0.2, i); }
  for (let i = 0; i < 160; i++) { const a = i * 2.39996, r = 1.4 + Math.sqrt(i) * 0.75; grassTuft(g, Math.cos(a) * r, Math.sin(a) * r, i); }
  const m = new THREE.Mesh(g.build(), sharedMat); m.receiveShadow = true; m.castShadow = true; battle.add(m);
  void k;
  const mt = new GeoAcc();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, r = 420 + (i % 3) * 60, h = 120 + ((i * 53) % 7) * 28;
    const cone = new THREE.ConeGeometry(110 + (i % 4) * 30, h, 5 + (i % 3)).toNonIndexed();
    mt.add(cone, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, h / 2 - 10, Math.sin(a) * r), i % 2 ? 0x6f7d97 : 0x7c88a0, 0);
    const cap = new THREE.ConeGeometry((110 + (i % 4) * 30) * 0.32, h * 0.32, 5 + (i % 3)).toNonIndexed();
    mt.add(cap, new THREE.Matrix4().makeTranslation(Math.cos(a) * r, h - 10 - h * 0.16 + 0.5, Math.sin(a) * r), 0xe9edf2, 0);
  }
  const mm = new THREE.Mesh(mt.build(), sharedMat); battle.add(mm);
  battle.add(makeSky());
}
scene.add(studio, battle);

// ---- state
const st = { lineup: false, formation: false, angle: 0.49, yaw: 0.6, pitch: 0.08, dist: 4.2, target: new THREE.Vector3(0, 1.0, 0), pose: 'class' as Pose, light: 'studio' as Light, lod: 0, wire: false, spin: false, t: 0, speed: 1, preset: '' as '' | Preset };

function setLight(l: Light) {
  st.light = l;
  scene.overrideMaterial = l === 'silhouette' ? black : null;
  studio.visible = l === 'studio'; battle.visible = l === 'battle' || l === 'sunset';
  if (!battle.visible) {
    scene.background = l === 'silhouette' ? new THREE.Color(0xffffff) : backdrop;
    scene.fog = null;
    sun.color.set(0xffe4bd); sun.intensity = 3.35;
    hemi.color.set(0xdde8fa); hemi.groundColor.set(0x877065); hemi.intensity = 1.22;
    fill.color.set(0xbcd9ff); fill.intensity = 1.31;
    rim.color.set(0xffdfad); rim.intensity = 3.8; edge.intensity = 1.75;
    renderer.toneMappingExposure = 1.08;
  } else {
    const sunset = l === 'sunset';
    scene.background = new THREE.Color(sunset ? 0xe7b58c : 0xc9d8dc);
    scene.fog = new THREE.Fog(sunset ? 0xd9a68a : 0xb8c8d4, 30, 700);
    LOOK.hor.value.set(sunset ? 0xf2b58a : 0xd3dfe2); LOOK.mid.value.set(sunset ? 0xc99aa8 : 0x9cc2e0); LOOK.zen.value.set(sunset ? 0x55608f : 0x4f86c2);
    LOOK.sunCol.value.set(sunset ? 0xffb070 : 0xfff1d6); LOOK.cover.value = sunset ? 0.5 : 0.38;
    sun.color.set(sunset ? 0xffb27a : 0xffe2b4); sun.intensity = sunset ? 2.7 : 2.9;
    sun.position.set(sunset ? -6 : -5, sunset ? 2.6 : 6, sunset ? 4 : 3);
    LOOK.sunDir.value.copy(sun.position).normalize();
    hemi.color.set(sunset ? 0x9aa0d0 : 0xc4dcf5); hemi.groundColor.set(sunset ? 0x5a4060 : 0x6b6248); hemi.intensity = sunset ? 1.0 : 1.2;
    fill.color.set(sunset ? 0x6f86b8 : 0xbfd4f0); fill.intensity = 1.1; fill.position.set(4, 2, -3);
    rim.intensity = edge.intensity = 0;
    renderer.toneMappingExposure = sunset ? 1.0 : 1.05;
  }
  sun.target.position.set(0, 0.9, 0);
  update();
}

function setPose(p: Pose) {
  const refit = p === 'seated' || st.pose === 'seated' || st.preset === 'arms' || (lineup && travelling(p) !== travelling(st.pose));
  if (p === 'seated') { lineup = st.lineup = false; st.lod = 0; }
  st.pose = p; s.lastShotT = -99; s.lastHurtT = -99; s.reloadT = 0;
  if (refit) setView('full body'); else update();
}

// ---- UI
const ui = document.getElementById('ui')!;
const group = (label: string, items: [string, () => void, () => boolean][]) => {
  const d = document.createElement('div'); d.className = 'grp';
  d.innerHTML = `<b>${label}</b>`;
  for (const [t, f, on] of items) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { f(); refresh(); }; (b as any)._on = on; d.appendChild(b); }
  ui.appendChild(d);
};
const VIEWS = ['Front', 'Three-quarter', 'Side', 'Rear'];
const setCharacter = (id: CharacterId) => { current = id; lineup = false; st.lineup = false; setView(st.preset || 'full body'); };
const PRESETS = ['front', 'three-quarter', 'side', 'rear', 'portrait', 'full body', 'face', 'equipment', 'arms', 'distance'] as const;
type Preset = typeof PRESETS[number];
/**
 * Screenshot framings, fitted to the character on show (the stag's antlers and the rabbit's ears make them taller):
 * the four turnaround views and the full body fit the whole figure; the portrait takes head and shoulders at a
 * three-quarter angle; the face is a close-up.
 */
function setView(p: Preset) {
  if (p === 'arms' || p === 'face' || p === 'portrait' || p === 'equipment' || p === 'distance') lineup = st.lineup = false;
  camera.clearViewOffset();
  const gate = Math.max(1, 1.4 / camera.aspect);
  const armFov = THREE.MathUtils.radToDeg(2 * Math.atan(0.637 * gate));
  camera.fov = lineup ? 14 : p === 'distance' ? 75 : p === 'arms' ? armFov : params.has('avatar') ? 30 : 24;
  camera.updateProjectionMatrix();
  st.preset = p; st.spin = false; st.formation = lineup && p === 'full body';
  update();
  const yaw: Record<Preset, number> = { front: 0, 'three-quarter': 0.7, side: Math.PI / 2, rear: Math.PI,
    portrait: current === 'owl' ? 0.19 : 0.55, 'full body': 0.35, face: current === 'owl' ? 0.16 : 0.55, equipment: 0.27, arms: 0, distance: 0.5 };
  st.yaw = yaw[p];
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fit = (height: number, width: number) => Math.max(height, width / camera.aspect) / (2 * tan);
  st.pitch = 0.05;
  if (lineup) {
    st.angle = p === 'full body' ? 0.56 : st.yaw;
    st.yaw = 0;
    st.target.set(0, 1.12, 0);
    st.dist = fit(2.65, travelling(st.pose) ? 11.85 : 9.98);
    return;
  }
  const headY = sel().rig.headWorldY();
  const tall = current === 'stag' || current === 'rabbit';
  const extent = { fox: 2.03, badger: 1.87, rabbit: 2.11, otter: 1.81,
    stag: 2.38, owl: 1.71, squirrel: 1.79, beaver: 1.8 }[current];
  if (p === 'portrait') {
    st.target.set(0, headY + (tall ? 0.1 : 0.02), -0.06);
    st.dist = fit(tall ? 1.47 : 1.13, 0.95);
  } else if (p === 'face') {
    st.target.set(0, headY + (tall ? 0.31 : current === 'squirrel' ? 0.239 : 0.216), -0.035);
    const h = current === 'stag' ? 1.06 : current === 'rabbit' ? 0.96 : current === 'fox' ? 0.735 : 0.65;
    st.dist = fit(h, h);
  } else if (p === 'equipment') {
    st.target.set(0, headY - 0.335, -0.105);
    st.dist = fit(0.95, 1.06);
    st.pitch = 0.11;
  } else if (p === 'distance') {
    st.target.set(0, 1, 0); st.dist = 8; st.pitch = Math.asin(0.62 / st.dist);
  } else if (p === 'arms') {
    // Preserve the view model's camera-space pose. Shift the film gate down
    // to photograph the forearms that usually sit along the bottom edge.
    camera.setViewOffset(camera.aspect * 1000, 1000, 0, 260 + 265 / gate, camera.aspect * 1000, 1000);
    st.target.set(0, 1.45, 0); st.dist = 0.8;
  } else if (st.pose === 'seated') {
    if (p === 'full body') st.yaw = -1.1;
    st.target.set(-0.22, 1.08, 0); st.pitch = 0.13;
    st.dist = fit(2.7, 3.55);
  } else {
    st.target.set(0, extent * 0.486, p === 'side' && st.pose === 'neutral' ? 0.19 : 0);
    st.dist = fit(extent * 1.16, p === 'side' ? 1.65 : 1.4);
  }
}
/** Capture every framing of the character on show, plus the current pose and light: `__show.shootAll('sc')`. */
async function shootAll(prefix = 'sc') {
  const out: string[] = [];
  for (const p of PRESETS) { setView(p); await new Promise((r) => setTimeout(r, 250)); out.push(await shot(`${prefix}-${lineup ? 'lineup' : current}-${p.replace(' ', '-')}`)); }
  return out;
}
const setLineup = (on: boolean) => {
  if (on && st.pose === 'seated') setPose('class');
  lineup = on; st.lineup = on;
  setView(on ? 'full body' : st.preset || 'full body');
};
const setFaction = (f: FactionId) => { faction = f; makeCast(); };
const setUniform = (on: boolean) => { uniform = on; makeCast(); };
group('Character', [...ROSTER.map((id): [string, () => void, () => boolean] => [characterLabel(id).name, () => setCharacter(id), () => !lineup && current === id]), ['Line-up', () => setLineup(!lineup), () => lineup]]);
group('Faction', [...(Object.keys(CULTURE) as FactionId[]).map((f): [string, () => void, () => boolean] => [CULTURE[f].name.replace('The ', ''), () => setFaction(f), () => faction === f]), ['Full uniform', () => setUniform(!uniform), () => uniform]]);
group('View', [...VIEWS.map((n): [string, () => void, () => boolean] => [n, () => setView(n.toLowerCase() as Preset), () => st.preset === n.toLowerCase()]),
  ['Portrait', () => setView('portrait'), () => st.preset === 'portrait'], ['Full body', () => setView('full body'), () => st.preset === 'full body'], ['Face', () => setView('face'), () => st.preset === 'face'],
  ['Equipment', () => setView('equipment'), () => st.preset === 'equipment'], ['8 m', () => setView('distance'), () => st.preset === 'distance'],
  ['First person', () => setView('arms'), () => st.preset === 'arms'],
  ['Turntable', () => { st.spin = !st.spin; }, () => st.spin]]);
group('Speed', ([[0, 'Pause'], [0.25, '¼×'], [0.5, '½×'], [1, '1×'], [2, '2×']] as [number, string][]).map(([k, n]): [string, () => void, () => boolean] => [n, () => { st.speed = k; }, () => st.speed === k]));
group('Pose', POSES.map((p): [string, () => void, () => boolean] => [p[0].toUpperCase() + p.slice(1), () => setPose(p), () => st.pose === p]));
group('Light', [['Studio', () => setLight('studio'), () => st.light === 'studio'], ['Battlefield', () => setLight('battle'), () => st.light === 'battle'], ['Sunset', () => setLight('sunset'), () => st.light === 'sunset'], ['Silhouette', () => setLight('silhouette'), () => st.light === 'silhouette']]);
group('Detail', [['LOD0 hero', () => { st.lod = 0; }, () => st.lod === 0], ['LOD1 near', () => { st.lod = 1; }, () => st.lod === 1], ['LOD2 far', () => { if (st.pose === 'seated') setPose('idle'); st.lod = 2; }, () => st.lod === 2], ['Wireframe', () => { st.wire = !st.wire; sharedMat.wireframe = st.wire; sharedMat.needsUpdate = true; }, () => st.wire]]);
function refresh() { ui.querySelectorAll('button').forEach((b) => b.classList.toggle('on', !!(b as any)._on?.())); }
refresh();

const stats = document.getElementById('stats')!;
let drag: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => { if (st.preset === 'arms') return; drag = { x: e.clientX, y: e.clientY }; st.preset = ''; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw -= (e.clientX - drag.x) * 0.008; st.pitch = Math.max(-0.4, Math.min(1.2, st.pitch + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; refresh(); });
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (st.preset === 'arms') return; st.preset = ''; st.dist = Math.max(0.6, Math.min(60, st.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (st.preset) setView(st.preset);
}
window.addEventListener('resize', resize);

const I = { dt: 0, t: 0, lie: 0, prone: 0, crouch: 0, move: 0, kick: 0, reviving: false, poise: 1, ground: () => 0 };
const ease = (v: number, to: number, k: number, dt: number) => v + (to - v) * (1 - Math.exp(-k * dt));
let last = performance.now();

function update() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000) * st.speed;
  last = now;
  advance(dt);
}
const up = new THREE.Vector3(0, 1, 0);
function advance(dt: number) {
  st.t += dt;
  const p = st.pose, t = st.t;
  // pose → the same soldier fields and blends the game uses
  const speed = p === 'walk' ? 2.6 : p === 'run' ? 4.4 : p === 'sprint' ? 6.2 : 0;
  s.sprinting = p === 'sprint';
  const first = st.preset === 'arms';
  const mounted = p === 'seated' && !first;
  seat.root.visible = mounted;
  studio.children[0].visible = !first;
  camera.visible = first;
  if (first) hands(current, dt);
  I.reviving = p === 'aid';
  I.poise = p === 'neutral' ? 0 : 1;
  s.state = p === 'down' ? 'down' : 'alive';
  s.crouch = p === 'crouch'; s.prone = p === 'prone';
  s.pitch = p === 'fire' ? 0.02 : 0;
  if (p === 'fire' && t % 0.16 < dt) { s.lastShotT = t; I.kick = 1; }
  if (p === 'reload') { s.reloadT = s.reloadT > 0 ? s.reloadT - dt : 2.2; s.lastShotT = t - 1; }
  if (p === 'idle' || p === 'walk' || p === 'run' || p === 'cheer') s.lastShotT = p === 'idle' ? -99 : t - 1;
  I.dt = dt; I.t = t;
  I.lie = ease(I.lie, p === 'down' ? 1 : 0, 6, dt); I.prone = ease(I.prone, p === 'prone' ? 1 : 0, 6, dt); I.crouch = ease(I.crouch, p === 'crouch' || mounted ? 1 : 0, 10, dt);
  I.move = ease(I.move, Math.min(1, speed / 4), 10, dt); I.kick = Math.max(0, I.kick - dt * 14);
  cast.forEach((a, i) => {
    const show = !first && (lineup || a.id === current);
    a.root.visible = show;
    shadows[i].visible = show;
    if (!show) return;
    const posed = st.formation && st.pose === 'class';
    a.root.rotation.y = !lineup ? 0 : posed && a.id === 'squirrel' ? -0.37 : posed && a.id === 'beaver' ? 0.19 : st.angle;
    // Leave a stride and a swinging tail between neighbours during motion.
    const x = travelling(p) ? (3.5 - i) * 1.38 : positions[i];
    a.root.position.set(lineup ? x : 0, 0, 0);
    if (mounted) a.root.position.copy(seat.mount);
    shadows[i].position.x = a.root.position.x;
    shadows[i].scale.set(1, mounted ? 3.2 : 1, 1);
    const q = a.s;
    q.speed = speed; q.pos.z -= speed * dt;
    q.vehicle = mounted ? seat.bike : null; q.seat = mounted ? 0 : -1;
    q.sprinting = s.sprinting; q.state = s.state; q.crouch = s.crouch; q.prone = s.prone; q.pitch = s.pitch; q.lastShotT = s.lastShotT; q.lastHurtT = s.lastHurtT; q.reloadT = s.reloadT;
    // The studio camera follows the virtual root. Give each actor the same
    // displacement and contact clock as an unobstructed match traversal.
    if (!q.gait.active) q.walkPhase = i * .7;
    q.gait.step(q,dt,0,-speed*dt,0);
    a.rig.setLod(st.lod === 0 ? 0 : 1);
    a.rig.force = p === 'cheer' ? { ears: -0.1, lids: 0.35 } : capture ? { lids: 0 } : {};
    a.rig.update(q, I);
    if (p === 'class' || p === 'neutral') a.rig.showcase(t, p);
    if (p === 'cheer') a.rig.cheer(t + i * 0.4);
    a.rig.root.visible = st.lod < 2; a.far.visible = st.lod === 2;
  });
  if (st.spin && !drag) st.yaw += dt * 0.5;
  const cp = Math.cos(st.pitch);
  // the character faces -Z: yaw 0 looks at its face
  camera.position.set(st.target.x + Math.sin(st.yaw) * cp * st.dist, st.target.y + Math.sin(st.pitch) * st.dist, st.target.z - Math.cos(st.yaw) * cp * st.dist);
  camera.lookAt(st.target);
  // Keep the exposure and angle of incidence constant through the turnaround.
  if (st.light === 'studio') {
    sun.position.set(-3, 4.45, -4).applyAxisAngle(up, -st.yaw);
    fill.position.set(3, 1.4, -2).applyAxisAngle(up, -st.yaw);
    rim.position.set(1.2, 1.2, 4).applyAxisAngle(up, -st.yaw);
    edge.position.set(-3, 0.85, 3).applyAxisAngle(up, -st.yaw);
  }
}

let frames = 0, fps = 0;
function frame() {
  update();
  renderer.info.reset();
  renderer.render(scene, camera);
  frames++;
  const now = performance.now();
  if (now - fpsT0 > 500) { fps = (frames * 1000) / (now - fpsT0); frames = 0; fpsT0 = now; }
  let tris = 0, meshes = 0; const mats = new Set<THREE.Material>();
  (st.preset === 'arms' ? camera : actor).traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; mats.add(m.material as THREE.Material); } });
  const info = renderer.info.render as any;
  const L = characterLabel(current);
  stats.innerHTML = `<b>${lineup ? 'Line-up' : L.name}</b>${lineup ? '' : ` · ${L.species} · ${L.role}`} · ${CULTURE[faction]?.name ?? ''}${uniform ? ' (full uniform)' : ''}<br>` + `LOD${st.lod} · ${tris.toLocaleString()} triangles · ${meshes} parts · ${mats.size} material<br>frame: ${info.drawCalls ?? info.calls ?? '?'} draw calls · ${Math.round((info.triangles ?? 0)).toLocaleString()} triangles drawn (all passes)<br>${backend} · ${fps.toFixed(0)} frames/s in this tab · ${VERSION}`;
  requestAnimationFrame(frame);
}
let fpsT0 = performance.now(), backend = '';

async function shot(name: string, width = 1600) {
  if (!import.meta.env.DEV) return 'only in development';
  update(); renderer.render(scene, camera);
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round((width * canvas.height) / canvas.width);
  c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) return 'no picture';
  const res = await fetch('/__shot?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
  return `${res.status} ${await res.text()} ${Math.round(blob.size / 1024)} kB`;
}

(async () => {
  await renderer.init();
  backend = (renderer.backend as any).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.radius = 6;
  renderer.info.autoReset = false;
  if (capture) st.speed = 0;
  resize();
  setLight((params.get('light') as Light) || 'studio');
  setLineup(lineup);
  if (params.get('lod') === '1' || params.get('lod') === '2') st.lod = Number(params.get('lod'));
  if (params.has('wire')) { st.wire = true; sharedMat.wireframe = true; sharedMat.needsUpdate = true; }
  const pose = params.get('pose');
  if (pose && POSES.includes(pose as Pose)) setPose(pose as Pose);
  if (PRESETS.includes(params.get('view') as Preset)) setView(params.get('view') as Preset);
  if (params.has('avatar')) {
    canvas.style.width = canvas.style.height = '100vmin';
    resize();
    setView('face');
    st.speed = 0;
    st.target.set(0,sel().rig.headWorldY()+0.221,-0.035);
    st.dist = current === 'rabbit' || current === 'stag' ? 1.23 : 1.02;
    st.yaw = current === 'owl' ? 0.22 : 0.61;
    scene.background = new THREE.Color(0x564532);
    fill.intensity = 1.55;
    sun.intensity = 2.9;
  }
  refresh();
  (window as any).__show = { st, characterLabel, capture: capture ? { renderer, camera, scene, studio, advance, actor, bracers } : undefined, setPose, setLight, shot, refresh, setCharacter, setLineup, setFaction, setUniform, setView, shootAll, get rig() { return sel().rig; }, get cast() { return cast; } };
  if (!capture) requestAnimationFrame(frame);
})().catch((e) => { stats.textContent = 'Could not start the renderer: ' + String(e?.message ?? e); console.error(e); });
