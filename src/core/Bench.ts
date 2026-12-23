/** Reproducible benchmark: a seeded AI-only battle run for a fixed number of fixed-step frames. */
export interface BenchResult {
  map: string; teamSize: number; quality: string; backend: string; resolution: string;
  frames: number; seconds: number;
  /** false when the tab was hidden or throttled at any point: the frame-rate figures are then not real and must not be quoted */
  visible: boolean;
  fps: { avg: number; low1: number; min: number };
  frameMs: { avg: number; p95: number; p99: number; max: number };
  cpuMs: { avg: number; p95: number; max: number };
  simMs: { avg: number; max: number };
  aiMs: { avg: number; max: number };
  /** scene update on the render side: soldier and vehicle animation, effects, weather */
  animMs: { avg: number; max: number };
  renderMs: { avg: number };
  /** GPU time per frame from timestamp queries, or null when the browser does not grant them */
  gpu: { avg: number; p95: number; max: number; samples: number } | null;
  gpuMs: string;
  drawCalls: { avg: number; max: number }; triangles: { avg: number; max: number };
  geometries: number; textures: number;
  /** frames that took over 50 ms and over 100 ms, counted from the first frame (warm-up included) — this is where shader compilation shows */
  stalls: { over50: number; over100: number; worstMs: number; inWarmup: number };
  heapMb: number | null; loadMs: number; kills: number;
}
export interface BenchSuite { version: string; backend: string; quality: string; resolution: string; when: string; userAgent: string; bootMs: number; runs: BenchResult[] }

export const BENCH_KEY = 'frontline.bench.v1';
export const SUITE_MAPS = ['valley', 'coast', 'dust', 'iron', 'frost'];
/** every battle preset, including the experimental large ones */
export const SUITE_SIZES = [6, 12, 20, 32, 50];

const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? 0; };
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const max = (a: number[]) => { let m = 0; for (const v of a) if (v > m) m = v; return m; };
const r2 = (v: number) => Math.round(v * 100) / 100;

export class Bench {
  gap: number[] = []; cpu: number[] = []; sim: number[] = []; ai: number[] = []; anim: number[] = []; render: number[] = [];
  calls: number[] = []; tris: number[] = [];
  frame = 0;
  hidden = false;
  over50 = 0; over100 = 0; worst = 0; warmStalls = 0;
  private last = 0;
  readonly warmup = 120;
  constructor(public total: number) {}

  /** Call once per frame with the measured sections (ms). Returns true when finished. */
  tick(now: number, cpu: number, sim: number, ai: number, render: number, calls: number, tris: number, anim = 0, hidden = false) {
    this.frame++;
    if (hidden) this.hidden = true;
    // stalls are counted from the very first frame: shader compilation mostly lands in the warm-up
    if (this.last) {
      const g = now - this.last;
      if (g > 50) { this.over50++; if (this.frame <= this.warmup) this.warmStalls++; }
      if (g > 100) this.over100++;
      if (g > this.worst) this.worst = g;
    }
    if (this.frame > this.warmup) {
      if (this.last) this.gap.push(now - this.last);
      this.cpu.push(cpu); this.sim.push(sim); this.ai.push(ai); this.render.push(render); this.anim.push(anim);
      this.calls.push(calls); this.tris.push(tris);
    }
    this.last = now;
    return this.frame >= this.total + this.warmup;
  }

  result(extra: Pick<BenchResult, 'map' | 'teamSize' | 'quality' | 'backend' | 'resolution' | 'geometries' | 'textures' | 'loadMs' | 'kills'>, gpu: number[] | null = null): BenchResult {
    const g = this.gap.length ? this.gap : [0];
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const a = avg(g);
    // a hidden or throttled tab reports frames at 1 Hz or not at all; treat anything slower than 4 FPS on average as not measured
    const visible = !this.hidden && a > 0 && a < 250;
    return {
      ...extra, frames: this.cpu.length, seconds: r2(g.reduce((x, y) => x + y, 0) / 1000), visible,
      fps: { avg: r2(1000 / Math.max(0.01, a)), low1: r2(1000 / Math.max(0.01, pct(g, 0.99))), min: r2(1000 / Math.max(0.01, max(g))) },
      frameMs: { avg: r2(a), p95: r2(pct(g, 0.95)), p99: r2(pct(g, 0.99)), max: r2(max(g)) },
      cpuMs: { avg: r2(avg(this.cpu)), p95: r2(pct(this.cpu, 0.95)), max: r2(max(this.cpu)) },
      simMs: { avg: r2(avg(this.sim)), max: r2(max(this.sim)) },
      aiMs: { avg: r2(avg(this.ai)), max: r2(max(this.ai)) },
      animMs: { avg: r2(avg(this.anim)), max: r2(max(this.anim)) },
      renderMs: { avg: r2(avg(this.render)) },
      gpu: gpu && gpu.length ? { avg: r2(avg(gpu)), p95: r2(pct(gpu, 0.95)), max: r2(max(gpu)), samples: gpu.length } : null,
      gpuMs: gpu && gpu.length ? `${r2(avg(gpu))} ms average · ${r2(pct(gpu, 0.95))} ms p95 · ${r2(max(gpu))} ms worst` : 'not available: this browser did not grant GPU timestamp queries',
      drawCalls: { avg: Math.round(avg(this.calls)), max: max(this.calls) }, triangles: { avg: Math.round(avg(this.tris)), max: max(this.tris) },
      stalls: { over50: this.over50, over100: this.over100, worstMs: r2(this.worst), inWarmup: this.warmStalls },
      heapMb: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
    };
  }
}

/** Saved suites: the latest run per renderer, and the one before it as the baseline to compare against. */
export function loadSuites(): Record<string, { current: BenchSuite; previous?: BenchSuite }> {
  try { const raw = globalThis.localStorage?.getItem(BENCH_KEY); if (raw) { const v = JSON.parse(raw); if (v && typeof v === 'object') return v; } } catch { /* ignore */ }
  return {};
}
export function saveSuite(s: BenchSuite) {
  const all = loadSuites(), old = all[s.backend]?.current;
  all[s.backend] = { current: s, ...(old ? { previous: old } : all[s.backend]?.previous ? { previous: all[s.backend].previous } : {}) };
  try { localStorage.setItem(BENCH_KEY, JSON.stringify(all)); return true; } catch { return false; }
}
/** Percentage change of a run against the same scenario in a baseline suite (positive = more). Null when there is nothing valid to compare. */
export function compareRun(r: BenchResult, base: BenchSuite | undefined): { fps: number | null; cpu: number; calls: number } | null {
  const b = base?.runs.find((x) => x.map === r.map && x.teamSize === r.teamSize);
  if (!b) return null;
  const d = (now: number, was: number) => (was > 0 ? Math.round(((now - was) / was) * 1000) / 10 : 0);
  return { fps: r.visible && b.visible ? d(r.fps.avg, b.fps.avg) : null, cpu: d(r.cpuMs.avg, b.cpuMs.avg), calls: d(r.drawCalls.avg, b.drawCalls.avg) };
}
