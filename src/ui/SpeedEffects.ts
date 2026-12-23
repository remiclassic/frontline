import { clamp, damp, mulberry32, smoothstep, TAU } from '../core/math';

type Medium = 'ground' | 'air' | 'water';

export interface SpeedEffectSample {
  speed: number;
  vehicleMaxSpeed?: number;
  medium?: Medium;
  /** Camera-relative turn and sideways travel, both in [-1, 1]. */
  turn?: number;
  lateral?: number;
  /** Weight of a quick movement such as a dodge. */
  surge?: number;
  intensity?: number;
  reducedMotion?: boolean;
  detail?: boolean;
}

const ink = {
  ground: { light: '#fff3d9', color: '#ffd47f', shadow: '#6b463c' },
  air: { light: '#f4f9ff', color: '#d1d8ff', shadow: '#514773' },
  water: { light: '#edfff4', color: '#8beee0', shadow: '#295563' },
} as const;

function strength(sample: SpeedEffectSample) {
  const speed = Math.abs(sample.speed);
  if (sample.vehicleMaxSpeed) {
    const start = Math.max(4.5, sample.vehicleMaxSpeed * .47);
    return smoothstep(start, Math.max(start + 1, sample.vehicleMaxSpeed * .88), speed);
  }
  const pace = smoothstep(4.8, 7.55, speed);
  const surge = clamp(sample.surge ?? 0, 0, 1) * smoothstep(2.6, 5.1, speed) * .72;
  return Math.max(pace, surge);
}

const random = mulberry32(206107);
const strokes = Array.from({ length: 24 }, (_, i) => ({
  angle: TAU * (i + .28 + random() * .49) / 24,
  phase: random(),
  pace: .79 + random() * .47,
  length: .54 + random() * .44,
  weight: .65 + random() * .58,
  accent: i % 4 === 1,
  companion: i % 3 === 0,
}));

/** Composited between the scene and HUD so the marks stay legible without affecting aim or camera. */
export class SpeedEffects {
  private readonly layer: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D | null;
  private amount = 0;
  private phase = 0;
  private bank = 0;

  constructor(private readonly gameCanvas: HTMLCanvasElement) {
    this.layer = gameCanvas.ownerDocument.createElement('canvas');
    this.layer.id = 'speed-effects';
    this.layer.setAttribute('aria-hidden', 'true');
    this.layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    this.layer.hidden = true;
    this.context = this.layer.getContext('2d');
    gameCanvas.after(this.layer);
  }

  update(dt: number, sample?: SpeedEffectSample) {
    const context = this.context;
    const view = this.gameCanvas.ownerDocument.defaultView;
    const intensity = clamp(sample?.intensity ?? 1, 0, 1.35);
    if (!context || !view || !sample || sample.reducedMotion || intensity === 0) {
      this.amount = this.bank = 0;
      if (!this.layer.hidden) this.layer.hidden = true;
      return;
    }

    dt = clamp(dt, 0, .08);
    const power = strength(sample);
    this.amount = damp(this.amount, power, power > this.amount ? 13 : 8.5, dt);
    const detail = sample.detail !== false, vehicle = !!sample.vehicleMaxSpeed;
    // Preserve the stroke phase through the fade, but avoid clearing and
    // compositing a full-screen canvas when every stroke is transparent.
    if (this.amount >= .009) {
      this.bank = damp(this.bank, clamp((sample.turn ?? 0) * .57 + (sample.lateral ?? 0) * .36, -1, 1), 9, dt);
      this.phase += dt * (.82 + this.amount * (vehicle ? 1.54 : 1.20));
    }
    const coverage = smoothstep(.06, .41, this.amount);
    if (!coverage) {
      if (!this.layer.hidden) this.layer.hidden = true;
      return;
    }

    const w = view.innerWidth, h = view.innerHeight;
    const density = Math.min(detail ? 1.4 : 1, view.devicePixelRatio, Math.sqrt(1_700_000 / (w * h)));
    const px = Math.max(1, Math.round(w * density)), py = Math.max(1, Math.round(h * density));
    if (this.layer.width !== px || this.layer.height !== py) {
      this.layer.width = px;
      this.layer.height = py;
    }
    if (this.layer.hidden) this.layer.hidden = false;
    context.setTransform(px / w, 0, 0, py / h, 0, 0);
    context.clearRect(0, 0, w, h);

    const centerX = w * (.5 + this.bank * .062), centerY = h * .49;
    const canvasScale = clamp(Math.min(w, h) / 720, .55, 1.6);
    const shade = ink[sample.medium ?? 'ground'];
    const emphasis = clamp(this.amount * intensity, 0, 1) * (detail ? 1 : .86);

    for (let i = 0; i < strokes.length; i += detail ? 1 : 2) {
      const stroke = strokes[i];
      const age = (stroke.phase + this.phase * stroke.pace) % 1;
      const envelope = smoothstep(0, .37, age) * (1 - smoothstep(.69, 1, age));
      const fade = emphasis * envelope * coverage;
      if (!fade) continue;
      const dx = Math.cos(stroke.angle) * w * .49;
      const dy = Math.sin(stroke.angle) * h * .47;
      const radius = .70 + .36 * age;
      const x = centerX + dx * radius, y = centerY + dy * radius;
      const length = (.08 + .19 * this.amount + (vehicle ? .067 : 0)) * stroke.length;
      const thickness = canvasScale * stroke.weight * (1 + 3.25 * this.amount + (vehicle ? 1 : 0));
      const curve = canvasScale * (3 + 8 * this.bank * Math.sin(stroke.angle));

      // Inked silhouettes and the thin glints that chase their leading edge.
      context.fillStyle = shade.shadow;
      context.globalAlpha = fade * .26;
      this.blade(context, x, y, dx * length, dy * length, thickness * 1.8, curve);
      context.fillStyle = stroke.accent ? shade.color : shade.light;
      context.globalAlpha = fade * (stroke.accent ? .76 : .63);
      this.blade(context, x, y, dx * length, dy * length, thickness, curve);

      if (detail && stroke.companion) {
        const slip = .016 + .017 * age;
        const tailX = x - dy * slip + dx * length * .38;
        const tailY = y + dx * slip + dy * length * .38;
        context.fillStyle = shade.color;
        context.globalAlpha = fade * .43;
        this.blade(context, tailX, tailY, dx * length * .63, dy * length * .63, thickness * .48, curve * .7);
      }
      if (detail && stroke.accent && this.amount > .54) {
        const markX = x - dy * .025 + dx * length * .27, markY = y + dx * .025 + dy * length * .27;
        context.fillStyle = shade.light;
        context.globalAlpha = fade * .73 * smoothstep(.54, 1, this.amount);
        this.glint(context, markX, markY, canvasScale * (2.8 + (vehicle ? 1.5 : 0)), stroke.angle);
      }
    }

    context.globalAlpha = 1;
  }

  private blade(context: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, width: number, curve: number) {
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length, ny = dx / length;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + dx * .62 + nx * (curve + width), y + dy * .62 + ny * (curve + width), x + dx, y + dy);
    context.quadraticCurveTo(x + dx * .46 + nx * (curve - width), y + dy * .46 + ny * (curve - width), x, y);
    context.fill();
  }

  private glint(context: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
    const dx = Math.cos(angle) * size, dy = Math.sin(angle) * size;
    context.beginPath();
    context.moveTo(x - dx * 1.7, y - dy * 1.7);
    context.lineTo(x - dy * .68, y + dx * .68);
    context.lineTo(x + dx, y + dy);
    context.lineTo(x + dy * .68, y - dx * .68);
    context.fill();
  }

  dispose() { this.layer.remove(); }
}
