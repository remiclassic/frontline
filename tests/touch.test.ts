import { describe, it, expect } from 'vitest';
import { touchWords, touchDrill, stickRadius } from '../src/ui/Touch';

describe('touch controls', () => {
  it('keeps stick travel reachable on short phones and large tablets', () => {
    expect(stickRadius(220)).toBe(36);
    expect(stickRadius(360)).toBeCloseTo(48.6);
    expect(stickRadius(768)).toBe(56);
  });
  it('shows touch-specific directions for training and keeps non-input goals', () => {
    expect(touchDrill('move', 'Walk with W A S D')).toContain('left stick');
    expect(touchDrill('freeLook', 'Hold Left Alt and look around')).toContain('Free Look');
    expect(touchDrill('view', 'Change camera')).toBe('Tap View to switch to third person');
    expect(touchDrill('drive', 'Drive 100 metres')).toBe('Drive 100 metres');
  });
  it('teaches crawling and both lean controls on the main pad', () => {
    expect(touchDrill('prone', '')).toMatch(/^Tap Prone.*stick.*crawl/);
    expect(touchDrill('lean', '')).toMatch(/hold Lean L or Lean R/);
    expect(touchDrill('ads', '')).toBe('Tap Aim');
  });
  it('prompts and tips name the on-screen buttons instead of keys', () => {
    expect(touchWords('[E] Enter Warden Armoured Vehicle · driver')).toBe('[USE] Enter Warden Armoured Vehicle · driver');
    expect(touchWords('Hold [F] Revive Tanaka · [J] drag')).toBe('Hold [REVIVE · FIX] Revive Tanaka · [DRAG] drag');
    expect(touchWords('[LMB] Build Sandbags here · 20 construction supplies · [RMB] back')).toMatch(/^\[FIRE\].*\[AIM\] back$/);
    expect(touchWords('Hold Q to give your squad an order. Open the map with M and click an objective to send them there.')).toMatch(/ORDERS.*MAP/);
    expect(touchWords('Healing Tanaka')).toBe('Healing Tanaka');
  });
});
