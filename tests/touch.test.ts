import { describe, it, expect } from 'vitest';
import { touchWords } from '../src/ui/Touch';

describe('touch controls', () => {
  it('prompts and tips name the on-screen buttons instead of keys', () => {
    expect(touchWords('[E] Enter Warden Armoured Vehicle · driver')).toBe('[USE] Enter Warden Armoured Vehicle · driver');
    expect(touchWords('Hold [F] Revive Tanaka · [J] drag')).toBe('Hold [REVIVE · FIX] Revive Tanaka · [DRAG] drag');
    expect(touchWords('[LMB] Build Sandbags here · 20 construction supplies · [RMB] back')).toMatch(/^\[FIRE\].*\[AIM\] back$/);
    expect(touchWords('Hold Q to give your squad an order. Open the map with M and click an objective to send them there.')).toMatch(/ORDERS.*MAP/);
    expect(touchWords('Healing Tanaka')).toBe('Healing Tanaka');
  });
});
