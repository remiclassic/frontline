/** Every rebindable action. The id is the default key code, which is also what the game code asks the input layer about. */
export const ACTIONS: [string, string][] = [
  ['Minus', 'Ability 1'], ['Equal', 'Ability 2'],
  ['Slash', 'Class or crafted signature'],
  ['F8', 'Toggle auto abilities'],
  ['Semicolon', 'Collect field loot'],
  ['Enter', 'Call personal mech'],
  ['Comma', 'Iron Colossus commands (hold)'],
  ['Digit9', 'Match shop · buy and upgrade'],
  ['F2', 'Emote wheel · equipped celebration'],
  ['Backquote', 'Tactical pause · switch soldier'],
  ['Digit0','Push · park · request stop'],
  ['KeyW', 'Move forward'], ['KeyS', 'Move back'], ['KeyA', 'Move left'], ['KeyD', 'Move right'],
  ['Backslash', 'Dodge · crouch roll · wall kick'],
  ['Space', 'Jump · vault · wall run · scramble · climb (helicopter)'], ['ShiftLeft', 'Sprint'], ['KeyC', 'Crouch · slide · vehicle camera'], ['ControlLeft', 'Crouch (hold) · slide · descend'],
  ['KeyH', 'Prone · dive at speed'], ['KeyZ', 'Lean left (hold)'], ['KeyX', 'Lean right (hold) · switch seat'],
  ['KeyR', 'Reload'], ['KeyN', 'Fire mode'], ['KeyO', 'Command post'], ['KeyK', 'Bandage (hold)'], ['KeyJ', 'Drag a casualty'], ['KeyY', 'Spot · mark (also middle mouse)'], ['AltLeft', 'Free look · 360° in third person (hold)'], ['KeyI', 'Inspect weapon'], ['KeyE', 'Use · doors · enter / exit'], ['KeyF', 'Revive · heal · repair · mech ability'],
  ['KeyG', 'Frag grenade'], ['KeyT', 'Smoke grenade'], ['Period', 'Place rally point'], ['KeyB', 'Forward camp · build menu · unload as driver'], ['KeyU', 'Take down a structure (hold)'], ['KeyL', 'Passengers out (driver)'],
  ['KeyQ', 'Squad orders (hold)'], ['KeyM', 'Tactical map'], ['Tab', 'Scoreboard'], ['Backspace', 'Field pack'], ['KeyV', 'First / third person'], ['BracketRight','Swap shoulder'],
  ['Quote', 'Holster / draw weapon'],
  ['Digit1', 'Weapon 1'], ['Digit2', 'Weapon 2'], ['Digit3', 'Weapon 3'], ['Digit4', 'Weapon 4'], ['Digit5', 'Weapon 5'],
  ['Digit6', 'Weapon 6 · Build repair station'], ['Digit7', 'Build · shelter'], ['Digit8', 'Build · Ward turret'],
];
const IDS = new Set(ACTIONS.map((a) => a[0]));

export function keyName(code: string) {
  if (code === 'Quote') return "'";
  if (code === 'Semicolon') return ';';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'Slash') return '/';
  if (code === 'Backslash') return '\\';
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Left Shift').replace('ShiftRight', 'Right Shift').replace('ControlLeft', 'Left Ctrl').replace('ControlRight', 'Right Ctrl').replace('AltLeft', 'Left Alt').replace('AltRight', 'Right Alt').replace(/^Arrow/, 'Arrow ').replace('Backquote', '`').replace('Numpad', 'Num ');
}

/** Matches the sight toggle and trigger labels used in combat. */
export function aimStep(pad: boolean, toggle: boolean) {
  return (toggle ? 'Press ' : 'Hold ') + (pad ? 'LT' : 'right mouse') + ' to aim';
}

export function aimHelp(touch: boolean, pad: boolean, toggle: boolean) {
  if (touch) return 'Tap Aim for a closer view. Drag Fire to shoot.';
  return aimStep(pad, toggle) + (pad ? '. Fire with RT.' : '. Left-click to fire.');
}

/** Builds the physical-key → action lookup for a set of custom bindings (action id → physical key code). */
export function buildLookup(binds: Record<string, string>): (physical: string) => string {
  const rev = new Map<string, string>();
  const moved = new Set<string>();
  for (const [action, key] of Object.entries(binds)) if (IDS.has(action) && key && key !== action) { rev.set(key, action); moved.add(action); }
  // Keep the original camera shortcut available until either key is reassigned.
  if (!moved.has('KeyV') && !rev.has('BracketLeft')) rev.set('BracketLeft','KeyV');
  return (physical) => rev.get(physical) ?? (moved.has(physical) ? '' : physical);
}

/** Assign a key to an action; if another action already uses that key the two swap, so nothing is ever left unbound. */
export function rebind(binds: Record<string, string>, action: string, key: string): Record<string, string> {
  const out = { ...binds };
  const cur = (a: string) => out[a] ?? a;
  const old = cur(action);
  for (const [a] of ACTIONS) if (a !== action && cur(a) === key) out[a] = old;
  out[action] = key;
  for (const a of Object.keys(out)) if (out[a] === a) delete out[a];
  return out;
}
