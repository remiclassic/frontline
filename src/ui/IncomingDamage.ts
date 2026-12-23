import type { LiveAction } from '../sim/LiveAction';
import { angleDiff, clamp } from '../core/math';

type Report = Pick<LiveAction, 'wounds' | 'hpLost' | 'impactAt' | 'impactX' | 'impactZ'>;

/** Compare authoritative samples, never predicted player health. Older servers
 * and community hosts can supply just HP. Don't invent a hit count for them. */
export function receivedDamage(before: Report | undefined, after: Report | undefined, hpBefore: number, hp: number) {
  const impact = after && after.impactAt > (before?.impactAt ?? -99);
  const bearing = impact && Math.hypot(after.impactX, after.impactZ) > .001
    ? Math.atan2(after.impactX, after.impactZ) : undefined;
  if (after?.wounds !== undefined && after.hpLost !== undefined) {
    const hits = after.wounds - (before?.wounds ?? 0);
    const loss = after.hpLost - (before?.hpLost ?? 0);
    if (hits > 0 && loss > 0) return { loss, hits, bearing };
    if (hp > 0) return; // passive bleeding has its own indicator
  }
  const loss = hpBefore - hp;
  if (loss > 0 && (impact || loss > 1 || hp === 0)) return { loss, hits: 0, bearing };
}

/** The most recent burst stays readable even when the last hit takes the player down. */
export class IncomingDamage {
  private label = document.createElement('div');
  private arcs = Array.from({ length: 4 }, () => ({ el: document.createElement('div'), left: 0, bearing: 0 }));
  private left = 0;
  private flash = 0;
  private hits = 0;
  private loss = 0;
  constructor(private root: HTMLElement, private vignette: HTMLElement) {
    root.classList.add('incoming');
    vignette.classList.add('wounded');
    this.label.className = 'incoming-loss';
    this.label.hidden = true;
    for (const a of this.arcs) {
      a.el.className = 'dmgi';
      root.appendChild(a.el);
    }
    root.appendChild(this.label);
  }
  reset() {
    this.left = this.flash = this.loss = this.hits = 0;
    for (const a of this.arcs) { a.left = 0; a.el.style.opacity = '0'; }
    this.label.hidden = true;
    this.label.textContent = '';
    this.vignette.style.opacity = '0';
  }
  direction(dx: number, dz: number) {
    if (Math.hypot(dx, dz) > .001) this.mark(Math.atan2(-dx, -dz));
  }
  private mark(bearing: number) {
    const arc = this.arcs.find(a => a.left > 0 && Math.abs(angleDiff(a.bearing, bearing)) < .18)
      ?? this.arcs.reduce((a, b) => a.left < b.left ? a : b);
    arc.left = 1.4;
    arc.bearing = bearing;
  }
  hit(loss: number, hits = 1, bearing?: number) {
    if (loss <= 0) return;
    if (this.left < .45) this.loss = this.hits = 0;
    this.loss += loss;
    this.hits += hits;
    this.left = 1.75;
    this.flash = Math.min(1, this.flash + Math.max(.52, loss / 45));
    this.label.hidden = false;
    this.label.textContent = '−' + Math.max(1, Math.round(this.loss)) + ' HP' + (this.hits > 1 ? ' · ' + this.hits + ' hits' : '');
    if (bearing !== undefined) this.mark(bearing);
  }
  finish(cause: string) {
    this.label.textContent = [cause, this.left > 0 && this.label.textContent].filter(Boolean).join(' · ');
    this.label.hidden = !this.label.textContent;
    this.left = 2;
    this.flash = 1;
    return this.label.textContent;
  }
  update(dt: number, yaw: number, hp: number, alive: boolean, covered = false) {
    if (this.root.hidden !== covered) this.root.hidden = covered;
    for (const a of this.arcs) {
      if (a.left <= 0) continue;
      a.left = Math.max(0, a.left - dt);
      a.el.style.opacity = String(Math.min(1, a.left / .65));
      a.el.style.transform = 'rotate(' + angleDiff(a.bearing, yaw) + 'rad)';
    }
    if (this.left > 0) {
      this.left = Math.max(0, this.left - dt);
      if (!this.left) this.label.hidden = true;
      this.label.style.opacity = String(Math.min(1, this.left / .45));
    }
    this.flash = Math.max(0, this.flash - dt * 1.4);
    const opacity = String(clamp(this.flash + (alive && hp < 40 ? (40 - hp) / 55 : 0), 0, 1));
    if (this.vignette.style.opacity !== opacity) this.vignette.style.opacity = opacity;
  }
}
