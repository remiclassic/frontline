import { expect, it } from 'vitest';
import { Group, Vector3 } from 'three/webgpu';
import { tailJoint } from '../src/render/creatures/Tails';
import { Mantle } from '../src/warcamp/Mantle';

const step = 1 / 60;

it('retains the simulated drape when first person skips the hidden cloak mesh',()=>{
  const visible=new Mantle(new Group()), hidden=new Mantle(new Group());
  const before=sample(hidden);
  for(let i=0;i<12;i++){
    const pose={move:.8,turn:.35,breeze:.5};
    visible.animate(step,pose);
    hidden.animate(step,{...pose,hidden:true});
  }
  expect(sample(hidden)).toEqual(before);
  visible.animate(step);
  hidden.animate(step);
  expect(sample(hidden)).toEqual(sample(visible));
  visible.dispose();hidden.dispose();
});

function sample(mantle: Mantle) {
  const { cloak } = mantle;
  const positions = cloak.geometry.getAttribute('position');
  cloak.updateWorldMatrix(true, false);
  return Array.from({ length: positions.count }, (_, i) =>
    new Vector3().fromBufferAttribute(positions, i).applyMatrix4(cloak.matrixWorld));
}

function bands(rest: Vector3[]) {
  const top = Math.max(...rest.map(p => p.y));
  const bottom = Math.min(...rest.map(p => p.y));
  const height = top - bottom;
  return {
    yoke: rest.flatMap((p, i) => p.y > top - .055 * height ? [i] : []),
    hem: rest.flatMap((p, i) => p.y < bottom + .19 * height ? [i] : []),
    train: rest.flatMap((p, i) => p.y < bottom + .36 * height ? [i] : []),
  };
}

function difference(a: Vector3[], b: Vector3[], indices: number[]) {
  return Math.max(...indices.map(i => a[i].distanceTo(b[i])));
}

function centerX(points: Vector3[], indices: number[]) {
  const xs = indices.map(i => points[i].x);
  return (Math.min(...xs) + Math.max(...xs)) * .5;
}

it('hangs the relaxed train under the neckline', () => {
  const mantle = new Mantle(new Group());
  try {
    mantle.animate(.6, { reduced: true });
    const resting = sample(mantle);
    const { yoke, train } = bands(resting);
    expect(Math.abs(centerX(resting, train) - centerX(resting, yoke))).toBeLessThan(.12);
  } finally {
    mantle.dispose();
  }
});

it('lets a turn travel to the hem and returns to center after opposing turns', () => {
  const mantle = new Mantle(new Group());
  const idle = new Mantle(new Group());
  const { train } = bands(sample(idle));
  const advance = (frames: number, turn = 0) => {
    for (let i = 0; i < frames; i++) {
      mantle.animate(step, { turn });
      idle.animate(step);
    }
    return centerX(sample(mantle), train) - centerX(sample(idle), train);
  };
  try {
    const released = advance(9, 1);
    const followThrough = advance(10);
    expect(Math.abs(followThrough)).toBeGreaterThan(.035);
    expect(Math.abs(followThrough)).toBeGreaterThan(Math.abs(released) + .01);
    const reverse = advance(25, -1);
    expect(reverse * Math.sign(followThrough)).toBeLessThan(-.035);
    expect(Math.abs(advance(100))).toBeLessThan(.015);
  } finally {
    mantle.dispose();
    idle.dispose();
  }
});

it('drapes the train over the active side of the tail without moving the yoke', () => {
  const spine = new Group();
  const tail = new Group();
  spine.add(tail);
  let parent = tail;
  for (let i = 0; i < 2; i++) {
    const joint = new Group();
    joint.position.set(...tailJoint('fox', i));
    parent.add(joint);
    parent = joint;
  }
  const mantle = new Mantle(spine, undefined, tail);
  const clear = new Mantle(new Group());
  try {
    clear.animate(step, { reduced: true });
    const resting = sample(clear);
    const { yoke, train } = bands(resting);
    const center = centerX(resting, yoke);
    for (const side of [-1, 1]) {
      tail.position.set(.035 * side, .08, .16);
      tail.rotation.y = .58 * side;
      for (let i = 0; i < 24; i++) mantle.animate(step, { reduced: true });
      const draped = sample(mantle);
      const rearward = (sign: number) => Math.max(...train
        .filter(i => sign * (resting[i].x - center) > .08)
        .map(i => draped[i].z - resting[i].z));
      expect(rearward(side)).toBeGreaterThan(.045);
      expect(rearward(side)).toBeGreaterThan(rearward(-side) + .015);
      expect(difference(draped, resting, yoke)).toBeLessThan(.015);
    }
    tail.position.x = 2;
    for (let i = 0; i < 24; i++) mantle.animate(step, { reduced: true });
    expect(difference(sample(mantle), resting, train)).toBeLessThan(.015);
  } finally {
    mantle.dispose();
    clear.dispose();
  }
});

it('pins the yoke while the train gathers momentum and settles after a stop', () => {
  const mantle = new Mantle(new Group());
  const idle = new Mantle(new Group());
  const { yoke, hem } = bands(sample(idle));
  const run = { move: 1, turn: .85, lean: -.25, acceleration: .8, lateral: .55 };
  try {
    const advance = (pose?: typeof run) => {
      mantle.animate(step, pose);
      idle.animate(step);
    };
    advance(run);
    const first = difference(sample(mantle), sample(idle), hem);
    for (let i = 0; i < 35; i++) advance(run);
    const inMotion = sample(mantle);
    const idleInMotion = sample(idle);
    const swing = difference(inMotion, idleInMotion, hem);
    expect(swing).toBeGreaterThan(.09);
    expect(first).toBeLessThan(swing * .65);
    expect(difference(inMotion, idleInMotion, yoke)).toBeLessThan(.02);

    advance({ ...run, move: 0, turn: 0, acceleration: 0, lateral: 0 });
    expect(difference(sample(mantle), sample(idle), hem)).toBeGreaterThan(swing * .55);
    for (let i = 0; i < 120; i++) advance();
    expect(difference(sample(mantle), sample(idle), hem)).toBeLessThan(swing * .08);
  } finally {
    mantle.dispose();
    idle.dispose();
  }
});

it('keeps the fabric stable through long frames, reduced motion and seating', () => {
  const mantle = new Mantle(new Group());
  try {
    mantle.animate(1.2, { reduced: true });
    const standing = sample(mantle);
    const { yoke, hem } = bands(standing);
    mantle.animate(1.8, { reduced: true });
    expect(difference(sample(mantle), standing, hem)).toBeLessThan(.0001);

    mantle.animate(1.25, { seated: 1, reduced: true });
    const sitting = sample(mantle);
    const rise = hem.map(i => sitting[i].y - standing[i].y);
    expect(Math.min(...rise)).toBeGreaterThan(.14);
    expect(difference(sitting, standing, yoke)).toBeLessThan(.025);

    mantle.animate(.8, { move: 1, turn: -1, lean: .6, stride: 1, lift: -1, acceleration: -1, lateral: 1 });
    const geometry = mantle.cloak.geometry;
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const point = new Vector3();
    const normal = new Vector3();
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i);
      normal.fromBufferAttribute(normals, i);
      expect(geometry.boundingSphere!.containsPoint(point)).toBe(true);
      expect(normal.length()).toBeCloseTo(1, 3);
    }
  } finally {
    mantle.dispose();
  }
});
