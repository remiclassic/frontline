import { GLContrastTile } from "./GLContrastTile";
import { ContrastTile, readableContext } from './ContrastTile';
// Sampling the presented canvas includes grading but excludes the DOM and touch HUD.
const W = 48,
  H = 30;
const clusters =
  ".tick-row,#vitals,#squad,#weapon,#abilityBar,#prompt,#train,#wc-me,#wc-world";
const linear = Array.from({ length: 256 }, (_, i) =>
  i / 255 <= 0.04045 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
);
export function luminance(r: number, g: number, b: number) {
  return 0.2126 * linear[r] + 0.7152 * linear[g] + 0.0722 * linear[b];
}
const ink = luminance(16, 36, 61),
  paper = luminance(245, 229, 197);
export type Tone = { light: boolean; age: number; opacity: number };
export function tone(
  previous: Tone,
  low: number,
  median: number,
  high: number,
): Tone {
  // Require three samples beyond the dead band before flipping polarity.
  const age = (previous.light ? median < 0.26 : median > 0.52)
    ? previous.age + 1
    : 0;
  const light = age >= 3 ? !previous.light : previous.light;
  const safe = light
    ? ((ink + 0.05) * 4.5 - 0.05 - low) / Math.max(0.001, paper - low)
    : (high - ((paper + 0.05) / 4.5 - 0.05)) / Math.max(0.001, high - ink);
  const opacity = Math.min(
    1,
    Math.max(
      0.85,
      safe + 0.04,
      high - low > 0.42 ? 0.98 : 0,
      previous.opacity - 0.025,
    ),
  );
  return { light, age: age >= 3 ? 0 : age, opacity };
}
export class SceneContrast {
  private tile?: ContrastTile;
  private glTile?: GLContrastTile;
  private bitmapOnly = false;
  private next = 0;
  private pending?: Promise<void>;
  private failures = 0;
  private generation = 0;
  private ctx?: CanvasRenderingContext2D;
  private worker?: Worker;
  private localOnly = false;
  private readonly values = new Float32Array(W * H);
  private history = new Map<HTMLElement, Tone>();
  private reset() {
    if (!this.history.size) return;
    for (const el of this.history.keys()) {
      delete el.dataset.stock;
      el.style.removeProperty("--plate-alpha");
    }
    this.history.clear();
  }
  update(canvas: HTMLCanvasElement, enabled: boolean) {
    if (!enabled || this.failures >= 3) {
      if (this.pending) this.generation++;
      this.reset();
      return;
    }
    const now = performance.now();
    if (this.pending || now < this.next || document.hidden) return;
    this.next = now + 140;
    this.pending = this.sample(canvas, now, this.generation).finally(() => { this.pending = undefined; });
  }
  /** Let startup absorb the compositor's first bitmap readback. Never wait
   * on ordinary gameplay frames or on a hung image transfer. */
  async settleOpening() {
    if (!this.pending) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([this.pending, new Promise<void>(resolve => { timer = setTimeout(resolve, 1000); })]);
    } finally { clearTimeout(timer); }
  }
  // Only one sample can be in flight. Transfer the already resized bitmap
  // so drawImage/getImageData need not wait for the GPU on the game thread.
  private async pixels(frame: ImageBitmap) {
    if (!this.localOnly && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
      try {
        const worker = this.worker ??= new Worker(
          new URL("./ContrastWorker.ts", import.meta.url), { type: "module" },
        );
        return await new Promise<Uint8ClampedArray>((resolve, reject) => {
          const timeout = setTimeout(reject, 1000);
          const finish = (data?: Uint8ClampedArray) => {
            clearTimeout(timeout);
            worker.onmessage = worker.onerror = worker.onmessageerror = null;
            if (data?.length === W * H * 4) resolve(data);
            else reject();
          };
          worker.onmessage = event => finish(event.data);
          worker.onerror = worker.onmessageerror = () => finish();
          try {
            worker.postMessage(frame, [frame]);
          } catch {
            finish();
          }
        });
      } catch {
        this.localOnly = true;
        this.worker?.terminate();
        this.worker = undefined;
        // A transferred bitmap is detached. Resume locally on the next tick.
        if (!frame.width) return;
      }
    }
    if (!this.ctx) {
      const tile = document.createElement("canvas");
      tile.width = W;
      tile.height = H;
      this.ctx = tile.getContext("2d", { willReadFrequently: true }) ?? undefined;
      if (!this.ctx) throw Error("No sampling surface");
    }
    this.ctx.drawImage(frame, 0, 0, W, H);
    return this.ctx.getImageData(0, 0, W, H).data;
  }
  private async sample(
    canvas: HTMLCanvasElement,
    start: number,
    generation: number,
  ) {
    let frame: ImageBitmap | undefined;
    try {
      let pixels: Uint8ClampedArray | undefined;
      if (!this.bitmapOnly) {
        try {
          const source = readableContext(canvas);
          if (source) {
            if (this.tile?.device !== source.device) {
              this.tile?.dispose();
              this.tile = new ContrastTile(source.device, W, H);
            }
            pixels = await this.tile.pixels(source.context.getCurrentTexture());
          } else {
            const gl = canvas.getContext?.("webgl2");
            if (gl) {
              if (gl.isContextLost()) return;
              if (this.glTile?.gl !== gl || !this.glTile.valid) {
                this.glTile?.dispose();
                this.glTile = new GLContrastTile(gl, W, H);
              }
              pixels = await this.glTile.pixels();
              if (!pixels) return;
            } else this.bitmapOnly = true;
          }
        } catch {
          this.tile?.dispose();
          this.tile = undefined;
          this.glTile?.dispose();
          this.glTile = undefined;
          this.bitmapOnly = true;
          return;
        }
      }
      if (!pixels) {
        frame = await createImageBitmap(canvas, {
          resizeWidth: W,
          resizeHeight: H,
          resizeQuality: "low",
        });
        if (generation !== this.generation) return;
        if (performance.now() - start > 110) throw Error("Slow scene copy");
        pixels = await this.pixels(frame);
      }
      if (!pixels || generation !== this.generation || document.hidden) return;
      if (performance.now() - start > 110) return;
      const values = this.values;
      for (let j = 0; j < values.length; j++)
        values[j] = luminance(
          pixels[j * 4],
          pixels[j * 4 + 1],
          pixels[j * 4 + 2],
        );
      // Read together before writing styles. The touch HUD moves ammo and vitals
      // to the top and scaling changes every cluster's sampling rectangle.
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const regions = Array.from(
        document.querySelectorAll<HTMLElement>(clusters),
        (el) => ({ el, rect: el.getBoundingClientRect() }),
      );
      for (const el of this.history.keys())
        if (!el.isConnected) this.history.delete(el);
      for (const { el, rect } of regions) {
        const x = Math.max(0, (rect.left - bounds.left) / bounds.width);
        const y = Math.max(0, (rect.top - bounds.top) / bounds.height);
        const r = Math.min(1, (rect.right - bounds.left) / bounds.width);
        const b = Math.min(1, (rect.bottom - bounds.top) / bounds.height);
        if (x >= r || y >= b) continue;
        const list: number[] = [];
        for (let j = Math.floor(y * H); j < b * H; j++)
          for (let i = Math.floor(x * W); i < r * W; i++)
            list.push(values[j * W + i]);
        list.sort((a, b) => a - b);
        const prev = this.history.get(el);
        const state = tone(
          prev ?? { light: false, age: 0, opacity: 1 },
          list[0],
          list[list.length >> 1],
          list[list.length - 1],
        );
        if (prev?.light !== state.light)
          el.dataset.stock = state.light ? "paper" : "ink";
        if (prev?.opacity !== state.opacity)
          el.style.setProperty("--plate-alpha", state.opacity.toFixed(3));
        this.history.set(el, state);
      }
      this.failures = 0;
    } catch {
      this.failures++;
      this.reset();
    } finally {
      frame?.close();
    }
  }
}
