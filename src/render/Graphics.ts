import { QUALITIES, type Quality, type LodMode } from '../core/Settings';

/** Full keeps the best model inside the normal visibility and fog limits. */
export function detailScale(quality: Quality, mode: LodMode): number {
  if (mode === 'full') return Infinity;
  if (mode === 'extended') return 2;
  return quality === 'max' ? 1.6 : 1;
}

/** Sample once per half-second of gameplay, after resolution has had time to respond.
 * Probe higher tiers slowly (including on refresh-capped screens). If a tier
 * fails, don't keep retrying it in the same session. Selecting Auto resets this. */
export class AutoQuality {
  private slow = 0;
  private steady = 0;
  private ceiling: number;

  constructor(initial: Quality) {
    this.ceiling = initial === 'low' ? 0 : initial === 'medium' ? 2 : QUALITIES.length - 1;
  }

  pause() { this.slow = this.steady = 0; }

  sample(current: Quality, ms: number, targetFps: number, scale: number): Quality {
    const index = QUALITIES.indexOf(current);
    const budget = 1000 / targetFps;
    this.slow = ms > budget * 1.15 || scale < .75 ? this.slow + 1 : 0;
    this.steady = scale === 1 && ms <= budget * 1.04 ? this.steady + 1 : 0;
    if (this.slow >= 8 && index > 0) {
      this.ceiling = index - 1;
      this.pause();
      return QUALITIES[index - 1];
    }
    if (this.steady >= 30 && index < this.ceiling) {
      this.pause();
      return QUALITIES[index + 1];
    }
    return current;
  }
}
