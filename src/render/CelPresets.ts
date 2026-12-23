const inkV4 = { bands: 4, softness: .027, saturation: 1.07, contrast: 1.07, exposure: 1.12, rim: .20, specular: .51,
  thickness: 4, opacity: .97, distance: 42, characters: true, weapons: true, scenery: true, grade: true };

export const CEL_PRESETS = {
  'cel-soft': { bands: 4, softness: .065, saturation: 1.07, contrast: 1.03, exposure: 1, rim: .09, specular: .15,
    thickness: 1.25, opacity: .68, distance: 22, characters: true, weapons: true, scenery: false, grade: true },
  'cel-reference': { bands: 2, softness: .017, saturation: 1.06, contrast: 1.03, exposure: 1.01, rim: .63, specular: .59,
    thickness: 1.1, opacity: .42, distance: 24, characters: false, weapons: false, scenery: false, grade: true },
  'cel-rich': { bands: 5, softness: .023, saturation: 1.08, contrast: 1.05, exposure: 1.01, rim: .51, specular: .62,
    thickness: 1.2, opacity: .46, distance: 24, characters: true, weapons: false, scenery: false, grade: true },
  'cel-hybrid': { bands: 2, softness: .014, saturation: 1.04, contrast: 1.04, exposure: 1.01, rim: .76, specular: .64,
    thickness: 0, opacity: 0, distance: 24, characters: false, weapons: false, scenery: false, grade: true },
  'cel-bold': { bands: 5, softness: .012, saturation: 1.29, contrast: 1.18, exposure: 1.03, rim: .33, specular: .46,
    thickness: 3.2, opacity: 1, distance: 42, characters: true, weapons: true, scenery: true, grade: true },
  'cel-mobile': { bands: 3, softness: .035, saturation: 1.16, contrast: 1.06, exposure: 1.05, rim: 0, specular: .10,
    thickness: 1.8, opacity: .86, distance: 12, characters: true, weapons: false, scenery: false, grade: true },
  'ink-light': { bands: 4, softness: .035, saturation: 1.06, contrast: 1.06, exposure: 1.06, rim: .14, specular: .38,
    thickness: 1.9, opacity: .8, distance: 32, characters: true, weapons: true, scenery: true, grade: true },
  'ink-reference': { bands: 4, softness: .021, saturation: 1.15, contrast: 1.10, exposure: 1.13, rim: .18, specular: .55,
    thickness: 3.25, opacity: .97, distance: 52, characters: true, weapons: true, scenery: true, grade: true },
  'ink-v4': inkV4,
  'ink-v5-depth': inkV4,
  'ink-v5-colour': inkV4,
  'ink-v5': inkV4,
  'ink-v6': inkV4,
  'ink-v7-polish': inkV4, 'ink-v7-living': inkV4, 'ink-v7': inkV4, 'ink-v7-mobile': inkV4,
  'ink-heavy': { bands: 5, softness: .018, saturation: 1.18, contrast: 1.16, exposure: 1.10, rim: .19, specular: .62,
    thickness: 4.3, opacity: 1, distance: 64, characters: true, weapons: true, scenery: true, grade: true },
  'ink-mobile': { bands: 3, softness: .037, saturation: 1.10, contrast: 1.08, exposure: 1.11, rim: .08, specular: .36,
    thickness: 2.25, opacity: .9, distance: 18, characters: true, weapons: true, scenery: false, grade: true },
};

export type CelPreset = keyof typeof CEL_PRESETS;
export type CelStyle = 'original' | CelPreset;
export const DEFAULT_CEL_PRESET = 'ink-v7' satisfies CelPreset;
export type CelSettings = typeof CEL_PRESETS[CelPreset];

export const CEL_LABELS: Record<CelStyle, string> = {
  original: 'Original', 'cel-soft': 'Cel Shaded – Soft', 'cel-reference': 'Cel Shaded – Reference',
  'cel-rich': 'Cel Shaded – Rich (5 tones)',
  'cel-hybrid': 'Hybrid – Cel Characters, Smooth World',
  'cel-bold': 'Cel Shaded – Bold', 'cel-mobile': 'Cel Shaded – Mobile',
  'ink-light': 'Illustrated Ink – Light', 'ink-reference': 'Illustrated Ink – Reference',
  'ink-v4': 'Illustrated Ink – V4',
  'ink-v5-depth': 'Ink V5 Depth', 'ink-v5-colour': 'Ink V5 Colour', 'ink-v5': 'Ink V5 Complete',
  'ink-v6': 'Ink V6 \u2014 Original baseline',
  'ink-v7-polish': 'Ink V7 \u2014 Visual Polish', 'ink-v7-living': 'Ink V7 \u2014 Living World',
  'ink-v7': 'Ink V7 \u2014 Complete', 'ink-v7-mobile': 'Ink V7 \u2014 Mobile Optimized',
  'ink-heavy': 'Illustrated Ink – Heavy', 'ink-mobile': 'Illustrated Ink – Mobile',
};

export const CEL_SLIDERS = {
  bands: ['Lighting bands', 2, 6, 1], softness: ['Shading softness', .005, .15, .005],
  saturation: ['Saturation', .5, 2, .01], contrast: ['Contrast', .5, 2, .01], exposure: ['Exposure', .5, 2, .01],
  rim: ['Rim light', 0, 1, .01], specular: ['Specular', 0, 1, .01],
  thickness: ['Outline thickness', 0, 6, .05], opacity: ['Outline opacity', 0, 1, .01], distance: ['Outline distance', 5, 150, 1],
} as const;

export const CEL_SWITCHES = { characters: 'Character outlines', weapons: 'First-person outlines', scenery: 'Scenery outlines', grade: 'Colour grading' } as const;

export function celStyle(value: unknown): CelStyle | undefined {
  if (typeof value === 'string' && Object.hasOwn(CEL_LABELS, value)) return value as CelStyle;
}

export function readCelSettings(value: unknown, preset: CelPreset): CelSettings {
  const result = { ...CEL_PRESETS[preset] };
  if (!value || typeof value !== 'object') return result;
  const data = value as Record<string, unknown>;
  for (const key of Object.keys(CEL_SLIDERS) as (keyof typeof CEL_SLIDERS)[]) {
    const [, min, max, step] = CEL_SLIDERS[key];
    const n = data[key];
    if (typeof n === 'number' && Number.isFinite(n)) result[key] = Math.max(min, Math.min(max, step === 1 ? Math.round(n) : n));
  }
  for (const key of Object.keys(CEL_SWITCHES) as (keyof typeof CEL_SWITCHES)[]) {
    const enabled = data[key];
    if (typeof enabled === 'boolean') result[key] = enabled;
  }
  return result;
}
