import { expect, test } from 'vitest';
import { dimensions, fit, recommend, screenX, wideStrength } from '../src/core/Resolution';

test('Auto and invalid saved resolutions follow the window', () => {
  expect(dimensions()).toBeNull();
  expect(dimensions('99999x1')).toBeNull();
  expect(dimensions('3440x1440')).toEqual([3440,1440]);
});
test('recommendations account for screen height and edge distortion', () => {
  expect(recommend(3440,1440)).toBe('2560x1440');
  expect(recommend(1920,1200)).toBe('1920x1200');
  expect(recommend(1280,960)).toBe('1280x960');
});
test('fixed frames fit both wide and tall windows', () => {
  expect(fit(3440,1440,16/9)).toEqual({width:2560,height:1440});
  expect(fit(960,1080,16/9)).toEqual({width:960,height:540});
});

test('Ultrawide reveals extra world space and keeps projected markers aligned', () => {
  expect(wideStrength(16/9)).toBe(0);
  for (const aspect of [21/9, 3440/1440, 32/9]) {
    const k = wideStrength(aspect);
    expect(1/(1-k)).toBeGreaterThan(1);
    for (const x of [-1,-.8,-.1,0,.1,.8,1]) {
      const worldX = x/(1-k*x*x);
      expect(screenX(worldX,k)).toBeCloseTo(x,10);
      expect(Math.abs(worldX*(1-k))).toBeLessThanOrEqual(1);
    }
    expect(screenX(.0001,k)).toBeCloseTo(.0001,9);
  }
});
