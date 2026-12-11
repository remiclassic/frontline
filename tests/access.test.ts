import { describe, test, expect } from 'vitest';
import { ACTIONS, buildLookup, rebind, keyName } from '../src/core/Bindings';

describe('key bindings', () => {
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
