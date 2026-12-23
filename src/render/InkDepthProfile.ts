import type { CelStyle } from './CelPresets';

export const INK_DISTANCE_PROFILE = [
  [0, 3.5, 1], [5, 2.8, .95], [10, 2.1, .85], [20, 1.4, .65],
  [35, .9, .45], [60, .55, .25], [100, 0, 0],
] as const;

export const INK_DEPTH_SLIDERS = {
  widthFalloff: ['Width falloff', .5, 2.5, .05, 1],
  opacityFalloff: ['Opacity falloff', .5, 2.5, .05, 1],
  nearWidth: ['Near stroke (px at 1080p)', 0, 6, .05, 3.5],
  farWidth: ['Stroke at 60 m (px at 1080p)', 0, 2, .05, .55],
  reach: ['Maximum distance (m)', 20, 150, 1, 100],
  projectedCap: ['Stroke cap (% of projected height)', .2, 4, .05, 1.2],
  fogInk: ['Atmospheric ink blending', 0, 1.5, .05, 1],
  npcInk: ['NPC outline strength', 0, 1, .01, .85],
  sceneryInk: ['Environment outline strength', 0, 1, .01, .25],
  propInk: ['Interactive prop outline strength', 0, 1, .01, .45],
} as const;

export const INK_COLOUR_SLIDERS = {
  worldSaturation: ['World saturation', .65, 1.5, .01, 1.10],
  vibrance: ['World vibrance', 0, .35, .01, .14],
  midtone: ['Midtone brightness', .85, 1.2, .01, 1.05],
  warmth: ['Sunlight warmth', 0, .2, .01, .06],
  lavender: ['Lavender shadow tint', 0, .15, .005, .045],
  foliage: ['Foliage richness', .8, 1.4, .01, 1.10],
  sky: ['Sky richness', .8, 1.2, .01, 1.05],
} as const;

export const V5_SLIDERS = { ...INK_DEPTH_SLIDERS, ...INK_COLOUR_SLIDERS };
export type InkV5Settings = Record<keyof typeof V5_SLIDERS, number>;

export function isV5Depth(style: CelStyle) { return style === 'ink-v5-depth' || style === 'ink-v5' || style === 'ink-v6' || style.startsWith('ink-v7'); }
export function isV5Colour(style: CelStyle) { return style === 'ink-v5-colour' || style === 'ink-v5' || style === 'ink-v6' || style.startsWith('ink-v7'); }
export function usesInkMask(style: CelStyle) { return style === 'ink-v4' || isV5Depth(style) || isV5Colour(style); }

export function readV5Settings(value?: unknown): InkV5Settings {
  const data = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const settings = {} as InkV5Settings;
  for (const key of Object.keys(V5_SLIDERS) as (keyof InkV5Settings)[]) {
    const [, min, max, , fallback] = V5_SLIDERS[key];
    const n = data[key];
    settings[key] = typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }
  return settings;
}
