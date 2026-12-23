import { describe, test, expect, vi } from 'vitest';
import { ACTIONS, buildLookup, rebind, keyName } from '../src/core/Bindings';
import { Settings } from '../src/core/Settings';

test('menu and HUD sizes persist independently in each browser', () => {
  let data = JSON.stringify({hudScale:1.3});
  vi.stubGlobal('localStorage', {
    getItem:(k:string)=>k==='frontline.settings.v1'?data:null,
    setItem:(_k:string,v:string)=>{data=v;},
  });
  try {
    const settings = new Settings();
    expect(settings.data.menuScale).toBe(1);
    settings.set('menuScale',.85);
    expect(new Settings().data).toMatchObject({menuScale:.85,hudScale:1.3});
    settings.set('hudScale',.95);
    expect(new Settings().data).toMatchObject({menuScale:.85,hudScale:.95});
    settings.reset();
    expect(new Settings().data).toMatchObject({menuScale:1,hudScale:1});
    data = JSON.stringify({menuScale:0});
    expect(new Settings().data.menuScale).toBe(1);
  } finally { vi.unstubAllGlobals(); }
});

describe('key bindings', () => {
  test('camera shortcuts preserve custom keys and stay separate from rally', () => {
    const look = buildLookup({});
    expect(look('KeyV')).toBe('KeyV');
    expect(look('BracketLeft')).toBe('KeyV');
    expect(look('Period')).toBe('Period');
    expect(buildLookup(rebind({},'Space','BracketLeft'))('BracketLeft')).toBe('Space');
    expect(buildLookup(rebind({},'KeyV','KeyJ'))('KeyV')).toBe('KeyJ');
  });

  test('old custom camera and rally bindings migrate once and view persists', () => {
    let data=JSON.stringify({binds:{KeyV:'KeyP',BracketLeft:'Digit8',KeyW:'Period'}});
    vi.stubGlobal('localStorage',{
      getItem:(k:string)=>k==='frontline.settings.v1'?data:null,
      setItem:(_k:string,v:string)=>{data=v;},
    });
    try {
      const settings=new Settings();
      expect(settings.data.thirdPerson).toBe(true);
      expect(settings.data.shoulderAim).toBe(false);
      settings.set('shoulderAim',true);
      settings.set('thirdPerson',false);
      const restored=new Settings().data;
      expect(restored.thirdPerson).toBe(false);
      expect(restored.shoulderAim).toBe(true);
      const look=buildLookup(restored.binds);
      expect(look('KeyP')).toBe('Period');
      expect(look('Digit8')).toBe('KeyV');
      expect(look('Period')).toBe('KeyW');
    } finally { vi.unstubAllGlobals(); }
  });
  test('default bindings pass keys straight through', () => {
    const look = buildLookup({});
    for (const [id] of ACTIONS) expect(look(id)).toBe(id);
    expect(look('F3')).toBe('F3');
  });
  test('a rebound action answers to its new key and no longer to the old one', () => {
    const b = rebind({}, 'KeyH', 'KeyP');
    const look = buildLookup(b);
    expect(look('KeyP')).toBe('KeyH');
    expect(look('KeyH')).toBe('');
  });
  test('binding a key that is already used swaps the two actions, so nothing is left unbound', () => {
    const b = rebind({}, 'KeyC', 'KeyR'); // crouch onto the reload key
    const look = buildLookup(b);
    expect(look('KeyR')).toBe('KeyC');
    expect(look('KeyC')).toBe('KeyR');
    const keys = ACTIONS.map(([id]) => b[id] ?? id);
    expect(new Set(keys).size).toBe(ACTIONS.length);
  });
  test('binding back to the default clears the override', () => {
    let b = rebind({}, 'KeyH', 'KeyP');
    b = rebind(b, 'KeyH', 'KeyH');
    expect(Object.keys(b).length).toBe(0);
  });
  test('every action has a unique default and a readable name', () => {
    expect(new Set(ACTIONS.map((a) => a[0])).size).toBe(ACTIONS.length);
    expect(keyName('ShiftLeft')).toBe('Left Shift');
    expect(keyName('KeyW')).toBe('W');
  });
});
