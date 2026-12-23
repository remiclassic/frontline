import type { Mark } from '../sim/Match';

/** Cache the raw values before formatting. The browser normalizes transform
 * and color strings, so comparing the CSS text would miss repeated values. */
export class HudMarker {
  private shown: boolean;
  private x = NaN;
  private y = NaN;
  private anchor = '';
  private color = '';
  private opacity = '';

  constructor(readonly el: HTMLElement) {
    this.shown = el.style.display !== 'none';
  }

  show(visible: boolean) {
    if (visible === this.shown) return;
    this.shown = visible;
    this.el.style.display = visible ? '' : 'none';
  }

  place(x: number, y: number, anchor: string, color: string, opacity = '') {
    this.show(true);
    if (x !== this.x || y !== this.y || anchor !== this.anchor) {
      this.x = x;
      this.y = y;
      this.anchor = anchor;
      this.el.style.transform = `translate(${x}px,${y}px)${anchor}`;
    }
    if (color !== this.color) this.el.style.color = this.color = color;
    if (opacity !== this.opacity) this.el.style.opacity = this.opacity = opacity;
  }
}

/** Keep the nearest few reports in stable order. Reuse numeric indices so
 * the HUD never retains expired marks or their references to actors. */
export class NearbyReports {
  readonly indices: number[] = [];
  private readonly distances: number[] = [];

  select(marks: Mark[], team: number, x: number, z: number, limit: number) {
    const { indices, distances } = this;
    indices.length = 0;
    for (let i = 0; i < marks.length; i++) {
      const q = marks[i];
      if (q.team !== team || q.kind === 'order' || q.kind === 'note') continue;
      const dx = q.x - x, dz = q.z - z, d = dx * dx + dz * dz;
      let slot = indices.length;
      while (slot > 0 && distances[slot - 1] > d) {
        if (slot < limit) {
          distances[slot] = distances[slot - 1];
          indices[slot] = indices[slot - 1];
        }
        slot--;
      }
      if (slot < limit) {
        distances[slot] = d;
        indices[slot] = i;
      }
    }
    return indices;
  }
}
