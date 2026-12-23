import * as THREE from 'three/webgpu';
import type { CharacterId } from '../render/creatures/Fox';
import type { PlayerController } from '../player/PlayerController';
import type { Match } from '../sim/Match';
import { Vehicle } from '../sim/Vehicle';
import { VehicleView } from '../render/Views';
import { ViewModel } from '../render/ViewModel';
import { Soldier } from '../sim/Soldier';
import { characterViewArm } from '../render/creatures/FirstPerson';
import { sharedMat } from '../world/Geo';

/** A seamless studio sweep. Both the shadow catcher and contact pools disappear
 * when the studio is hidden for a cutout or a silhouette test. */
export function cyclorama(count: number) {
  const card = document.createElement('canvas');
  card.width = card.height = 512;
  const ctx = card.getContext('2d')!;
  const wash = ctx.createLinearGradient(0, 0, 0, 512);
  wash.addColorStop(0, '#38333b');
  wash.addColorStop(0.6, '#635754');
  wash.addColorStop(0.82, '#837366');
  wash.addColorStop(1, '#574942');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 512, 512);
  const pool = ctx.createRadialGradient(256, 300, 0, 256, 300, 360);
  pool.addColorStop(0, '#ffdeac29');
  pool.addColorStop(1, '#16121a46');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, 512, 512);
  const backdrop = new THREE.CanvasTexture(card);
  backdrop.colorSpace = THREE.SRGBColorSpace;

  const studio = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ color: 0x190f0c, opacity: 0.19, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  studio.add(floor);
  const pad = document.createElement('canvas');
  pad.width = pad.height = 128;
  const p = pad.getContext('2d')!;
  const ink = p.createRadialGradient(64, 64, 0, 64, 64, 64);
  ink.addColorStop(0, '#000000b0');
  ink.addColorStop(0.45, '#0000005e');
  ink.addColorStop(1, '#00000000');
  p.fillStyle = ink;
  p.fillRect(0, 0, 128, 128);
  const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pad), transparent: true, depthWrite: false });
  const plane = new THREE.PlaneGeometry(1.45, 1.2);
  const shadows = Array.from({ length: count }, () => {
    const m = new THREE.Mesh(plane, material);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.001;
    studio.add(m);
    return m;
  });
  return { studio, shadows, backdrop };
}

/** Production driver anchor from Views.ts, relative to the Pipit's wheels. */
export function saddle() {
  const bike = new Vehicle(0, { x: 0, z: 0, yaw: 0, team: 0, type: 'rover' }, 'sidecar');
  const model = new VehicleView(bike);
  const mount = new THREE.Vector3(-0.45, 0.47, 0.17);
  model.root.visible = false;
  return { bike, root: model.root, mount };
}

/** Exercise the actual first-person traversal animation. Vaulting has a
 * symmetrical reach and shows the full cuff and fingertips on both sides. */
export function armStudy(camera: THREE.Camera) {
  const model = new ViewModel(camera, 0);
  // The existing single-pass portrait studio supplies its own lights and lens.
  camera.add(model.root);
  const player = new Soldier(0, 'review', 0, 'leader');
  player.state = 'alive';
  player.vaulting = true;
  const match = { player } as Match;
  const input = { ads: 0, lean: 0, swayX: 0, swayY: 0, landDip: 0, bob: 0,
    switchT: 0, treatProg: 0, using: false, onGround: false, cockpit: false, scoped: false } as PlayerController;
  for (let i = 0; i < 30; i++) model.update(1 / 30, input, match);
  return (id: CharacterId, dt: number) => {
    model.setCharacter(id);
    model.update(dt, input, match);
  };
}

/** Display the one-piece wardrobe samples from Review at a common scale.
 * The first-person preset above always uses the live articulated hands. */
export function bracers(id: CharacterId) {
  const pair = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const mesh = new THREE.Mesh(characterViewArm(id, side), sharedMat);
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    mesh.position.set(side * .138, .25, 0);
    pair.add(mesh);
  }
  return pair;
}
