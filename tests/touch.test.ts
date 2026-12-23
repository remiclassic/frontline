import { describe, it, expect, vi } from 'vitest';
import { touchWords, touchDrill, stickRadius, lookGain } from '../src/ui/Touch';
import { Settings } from '../src/core/Settings';

describe('touch controls', () => {
  it('keeps small corrections predictable and gives a fast swipe more turn outside aim', () => {
    const slow=lookGain(2,16,false);
    expect(lookGain(1,8,true)).toBe(slow);
    expect(lookGain(30,16,false)).toBeGreaterThan(2*slow);
    expect(lookGain(30,16,true)).toBeLessThan(lookGain(30,16,false));
    expect(lookGain(12,16,false)).toBeCloseTo(lookGain(6,8,false));
    expect(lookGain(100,0,false)).toBe(lookGain(30,16,false));
  });
  it('defaults to contextual stances and automatic powers, and remembers both overrides', () => {
    let saved='{"touchSens":1.25}';
    vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,data:string)=>{saved=data;}});
    try {
      const s=new Settings();
      expect(s.data.touchAutoAbilities).toBe(true);
      expect(s.data.touchPinStances).toBe(false);
      s.set('touchPinStances',true);
      s.set('touchAutoAbilities',false);
      expect(new Settings().data).toMatchObject({touchPinStances:true,touchAutoAbilities:false,touchSens:1.25});
    } finally {vi.unstubAllGlobals();}
  });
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
