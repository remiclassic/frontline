import * as THREE from 'three/webgpu';
import { angleDiff, smoothstep, TAU, yawTo } from '../core/math';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import type { CharacterId } from './creatures/Fox';
import { characterLabel, characterMid } from './creatures/Species';

// Each route follows the centre of a paved path. Blend the heading around
// corners without cutting through a fence, then brake and turn at each end.
export function path(points: [number, number][], speed: number, delay: number) {
  let length = 0;
  const legs = points.slice(1).map(([x, z], i) => {
    const [x0, z0] = points[i], dx = x - x0, dz = z - z0;
    const begin = length;
    length += Math.hypot(dx, dz);
    return { x0, z0, dx, dz, begin, end: length, yaw: yawTo(dx, dz) };
  });
  const ramp = .42, turn = .83, travel = length / speed + ramp;
  return (t: number, actor: THREE.Group) => {
    const clock = t + delay, lap = Math.floor(clock / (travel + turn));
    const u = clock - lap * (travel + turn);
    const edge = Math.max(0, Math.min(u, travel - u));
    const d = edge < ramp ? .5 * speed * edge * edge / ramp : speed * (edge - .5 * ramp);
    const s = u < travel / 2 ? d : length - d;
    const position = lap % 2 ? length - s : s;
    const leg = legs.find(q => q.end >= position)!;
    const k = (position - leg.begin) / (leg.end - leg.begin);
    actor.position.set(leg.x0 + leg.dx * k, .045, leg.z0 + leg.dz * k);
    let yaw = legs[0].yaw;
    for (let i = 1; i < legs.length; i++) {
      const corner = legs[i].begin;
      yaw += angleDiff(legs[i - 1].yaw, legs[i].yaw) * smoothstep(corner - 1, corner + 1, position);
    }
    actor.rotation.y = yaw + Math.PI * (lap % 2 + smoothstep(travel, travel + turn, u));
    return { distance: lap * length + s, moving: Math.min(1, edge / ramp) };
  };
}

function track(t: number, actor: THREE.Group) {
  const angle = .82 * t - 2.35;
  actor.position.set(-2 + 8 * Math.cos(angle), .145, -3 + 8 * Math.sin(angle));
  actor.rotation.y = Math.PI - angle;
  return { distance: 8 * .82 * t, moving: 1 };
}

// Soft contact under each animal also grounds the feet with shadow maps off.
function footShade() {
  const geo = new THREE.CircleGeometry(.64, 16);
  const rgba = new Float32Array(geo.attributes.position.count * 4).fill(1);
  for (let i = 1; i < geo.attributes.position.count; i++) rgba[i * 4 + 3] = 0;
  geo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** The same light, five-piece silhouettes as Warcamp's distant residents.
 * All poses are determined by elapsed time, including after tab suspension. */
export function trainingResidents(root: THREE.Group, material: THREE.Material = sharedMat) {
  return walkingCompany(root,material,'Academy residents',3.85,[
    ['rabbit', path([[-25,-18],[-18,-11],[-17,0]], 3.14, 2.7)],
    ['beaver', path([[7,9],[13,14],[15,20],[8,26],[3,27]], 2.47, 5.3)],
    ['stag', path([[-23,20],[-20,23],[-17,21],[-12,19],[-6,14]], 2.83, 3.6)],
    ['fox', track],
  ]);
}

export function walkingCompany(root:THREE.Group, material:THREE.Material, name:string, height:number,
                               routes:[CharacterId,typeof track][]) {
  const cast = new THREE.Group();
  cast.name = name;
  const shadow = footShade();
  const shade = new THREE.MeshBasicMaterial({
    color: 0x2c1712, transparent: true, opacity: .64, vertexColors: true, depthWrite: false,
  });
  const sleeves: THREE.BufferGeometry[] = [];
  function resident(id: CharacterId, route: typeof track) {
    const actor = new THREE.Group(), f = FIGURE[id], member = characterLabel(id);
    const sig = 'look' in member ? member.look.sig : member.sig;
    const { torso, leg } = characterMid(id);
    const reach = f.thigh + f.shin, running = route === track;
    const scale = height / (reach + torso.boundingBox!.max.y);
    actor.scale.setScalar(scale);
    actor.name = member.name;
    cast.add(actor);
    const patch = new THREE.Mesh(shadow, shade);
    actor.add(patch);
    const part = (g: THREE.BufferGeometry) => {
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    };
    const body = part(torso);
    actor.add(body);
    // A free shoulder swing uses the same species palette as the tabard.
    const a = new GeoAcc(), bend = running ? 1.05 : .55;
    a.prim(UNIT.cyl6, 0, -f.arm / 2, 0, .175, f.arm + .08, .18, sig[0]);
    const dy = -f.fore * Math.cos(bend), dz = -f.fore * Math.sin(bend);
    a.prim(UNIT.cyl6, 0, -f.arm + dy / 2, dz / 2, .14, f.fore, .15, sig[2], bend);
    a.prim(UNIT.ico, 0, -f.arm + dy, dz, .17, .17, .18, 0x50281e);
    const sleeve = a.build();
    sleeves.push(sleeve);
    const limbs = [-1, 1].map(side => {
      const arm = part(sleeve), boot = part(leg);
      arm.position.set(side * f.shoulder, .47 * f.torso, 0);
      arm.rotation.z = side * .13;
      body.add(arm);
      actor.add(boot);
      return { side, arm, boot };
    });
    const stride = reach * (running ? 2.82 : 1.67);
    return (t: number) => {
      const { distance, moving } = route(t, actor);
      const cycles = distance / (scale * stride), beat = TAU * cycles;
      const swing = Math.cos(beat) * moving, roll = Math.sin(beat) * moving;
      const hips = reach * (1 - (running ? .116 : .077) * swing * swing);
      body.position.set(.024 * roll, hips, 0);
      body.rotation.set((running ? -.19 : -.052) * moving, -.105 * swing, .034 * roll - (running ? .11 : 0));
      for (const { side, arm, boot } of limbs) {
        // During stance the foot travels back exactly as far as the hip
        // travels forward. A smooth return arc lifts it clear on the upswing.
        const u = (cycles + (side < 0 ? 0 : .5)) % 1;
        const contact = running ? .39 : .53;
        const air = Math.max(0, (u - contact) / (1 - contact));
        const z = (u - contact / 2 - smoothstep(0, 1, air)) * stride * moving;
        const y = hips - (running ? .17 : .08) * Math.sin(Math.PI * air) * moving;
        boot.position.set(side * f.hip, hips, 0);
        boot.rotation.x = Math.atan2(-z, y);
        boot.scale.y = Math.hypot(y, z) / reach;
        arm.rotation.x = -.2 + side * (running ? .63 : .39) * (swing + .14 * roll);
      }
    };
  }
  const people = routes.map(([id,route])=>resident(id,route));
  root.add(cast);
  const update = (t: number) => { for (const pose of people) pose(t); };
  update(0);
  return {
    update,
    dispose() {
      cast.removeFromParent();
      release(cast);
      for (const geometry of sleeves) geometry.dispose();
      shadow.dispose();
      shade.dispose();
    },
  };
}
