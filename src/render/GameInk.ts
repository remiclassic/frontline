import type { WebGPURenderer } from 'three/webgpu';
import { IllustratedInk, INK_PROFILES } from './IllustratedInk';
import { CEL_PRESETS, DEFAULT_CEL_PRESET } from './CelPresets';
import { CelRenderer } from './CelRenderer';

export function gameInk(renderer: WebGPURenderer) {
  const ink = new IllustratedInk();
  const preset = CEL_PRESETS[DEFAULT_CEL_PRESET];
  const profile = INK_PROFILES[DEFAULT_CEL_PRESET];
  ink.configure(profile);
  ink.v5Depth.value = 1;
  ink.v5Colour.value = 1;
  ink.v6.value = 1;
  ink.depthWidth.value = profile.scenery;
  ink.characterOpacity.value = preset.opacity;
  ink.weaponOpacity.value = preset.opacity;
  const lighting = new CelRenderer({renderer});
  lighting.configure(preset, true, false, ink, true);
  return { ink, lighting };
}
