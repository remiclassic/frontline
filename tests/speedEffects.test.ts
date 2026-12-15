import { expect, it } from 'vitest';
import { SpeedEffects, type SpeedEffectSample } from '../src/ui/SpeedEffects';

function screen(width: number, height: number) {
  const points: [number, number][] = [];
  const context = {
    globalAlpha: 1, fillStyle: '',
    beginPath() {}, fill() {}, setTransform() {},
    clearRect() { points.length = 0; },
    moveTo(x:number, y:number) { points.push([x, y]); },
    lineTo(x:number, y:number) { points.push([x, y]); },
    quadraticCurveTo(cx:number, cy:number, x:number, y:number) { points.push([cx, cy], [x, y]); },
  };
  const layer = {
    width: 1, height: 1, hidden: false, style: { cssText: '' },
    setAttribute() {}, getContext: () => context, remove() {},
  };
  const ownerDocument = {
    defaultView: { innerWidth: width, innerHeight: height, devicePixelRatio: 2 },
    createElement: () => layer,
  };
  const game = { ownerDocument, after() {} } as unknown as HTMLCanvasElement;
  const effects = new SpeedEffects(game);
  const advance = (sample?: SpeedEffectSample, frames = 30) => {
    for (let i = 0; i < frames; i++) effects.update(1 / 60, sample);
  };
  return { points, layer, advance };
}

it('reserves the marks for sprinting and fast vehicles and fades them out at a stop', () => {
  const { points, layer, advance } = screen(1366, 768);
  advance({ speed: 4.6 });
  expect(layer.hidden).toBe(true);
  advance({ speed: 7.7 });
  expect(layer.hidden).toBe(false);
  expect(points.length).toBeGreaterThan(20);
  advance({ speed: 0 }, 1);
  expect(layer.hidden).toBe(false);
  advance({ speed: 0 }, 60);
  expect(layer.hidden).toBe(true);

  advance({ speed: 3.1, vehicleMaxSpeed: 9 });
  expect(layer.hidden).toBe(true);
  advance({ speed: 8.2, vehicleMaxSpeed: 9 });
  expect(layer.hidden).toBe(false);
  advance({ speed: 8.2, vehicleMaxSpeed: 9, reducedMotion: true }, 1);
  expect(layer.hidden).toBe(true);
});

it('keeps the center clear of streaks in a hard turn on desktop and portrait', () => {
  for (const [width, height] of [[1440, 820], [400, 860]]) {
    const { points, advance } = screen(width, height);
    advance({ speed: 25, vehicleMaxSpeed: 26, turn: -1, lateral: -1 });
    expect(points.length).toBeGreaterThan(20);
    expect(points.every(([x, y]) => Math.hypot(2 * x / width - 1, 2 * y / height - 1) > .50)).toBe(true);
  }
});

it('skips the full-screen canvas when speed is in the transparent part of the fade', () => {
  const { points, layer, advance } = screen(1920, 1080);
  advance({ speed: 5.05 }, 120);
  expect(layer.hidden).toBe(true);
  expect(layer.width).toBe(1);
  expect(points).toHaveLength(0);
  advance({ speed: 7.7 }, 1);
  expect(layer.hidden).toBe(false);
  expect(points.length).toBeGreaterThan(20);
});
