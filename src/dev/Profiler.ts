import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { foliageMat, treeMat } from '../render/Look';
import { VERSION } from '../version';

/**
 * Rendering profiler: what each part of the picture costs.
 *
 * It freezes one frame of a battle and redraws it with one category switched off at a time. The difference from the
 * full frame is that category's cost. Every frame is timed twice: the draw call itself (CPU submit) and until the
 * graphics card has finished it (whole frame). Open the game with ?profile to run it.
 * Costs overlap (hiding shadows also hides the shadow part of characters), so the rows do not add up to the total.
 */
export interface ProfileRow { name: string; /** time inside the draw call */ cpuMs: number; /** time until the graphics card had finished the frame */ frameMs: number; drawCalls: number; triangles: number; objects: number }
export interface Profile { version: string; backend: string; gpuName: string; resolution: string; quality: string; map: string; teamSize: number; /** posing soldiers and vehicles, last frame */ animMs: number; /** GPU timestamp for the whole frame, when the browser grants it */ gpuMs: number | null; total: ProfileRow; rows: ProfileRow[] }

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const r2 = (v: number) => Math.round(v * 100) / 100;

export async function runProfile(game: Game, teamSize = 12): Promise<Profile> {
  // the profiler reaches into parts of the game that are private to it
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = game as any;
  const gr = g.gr, R = gr.renderer as any;
  R.setAnimationLoop(null);
  if (!g.match) g.startBench(teamSize, 1e9);
  // let the battle settle and every shader build, then freeze the simulation and redraw the same frame
  for (let i = 0; i < 150; i++) { R._nodes?.nodeFrame?.update?.(); g.frame(performance.now()); if (i % 6 === 0) await sleep(0); }
  const draw = () => { R._nodes?.nodeFrame?.update?.(); gr.sun.shadow.needsUpdate = true; gr.render(); };

  // ---- sort the scene into categories
  const cats = new Map<string, THREE.Object3D[]>();
  const put = (k: string, o: THREE.Object3D | null | undefined) => { if (o) (cats.get(k) ?? cats.set(k, []).get(k)!).push(o); };
  for (const m of g.terrain.meshes as THREE.Mesh[]) put('Terrain', m);
  for (const o of g.world.group.children as THREE.Object3D[]) {
    const me = o as THREE.Mesh;
    if (o === g.world.water) put('Water', o);
    else if (me.material === foliageMat || me.material === treeMat) put('Vegetation', o);
    else put('Buildings and props', o);
  }
  if (g.dynProps) put('Buildings and props', g.dynProps.group);
  const batch = g.views?.batch;
  if (batch) { put('Characters', batch.pools[0].mesh); put('Vehicles and field structures', batch.pools[1].mesh); }
  put('Vehicles and field structures', (g.views as any)?.group);
  for (const k of ['pm', 'tm', 'dm', 'bm']) put('Particles and decals', g.effects?.[k]);
  put('Particles and decals', (gr as any).rain);
  put('Sky', (gr as any).sky);

  // Wait for the graphics card to finish each frame before starting the next. Without this the submit call blocks on
  // the previous frame and CPU time cannot be told apart from GPU time.
  const dev = R.backend?.device as { queue: { onSubmittedWorkDone(): Promise<void> } } | undefined;
  const gl = R.backend?.gl as WebGL2RenderingContext | undefined;
  const px = new Uint8Array(4);
  const finish = async () => {
    if (dev) await dev.queue.onSubmittedWorkDone();
    else if (gl) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  };
  const measure = async (frames: number) => {
    for (let i = 0; i < 4; i++) { draw(); await finish(); } // anything rebuilt by the toggle happens here
    gr.gpuSamples.length = 0;
    const cpu: number[] = [], wall: number[] = [];
    for (let i = 0; i < frames; i++) {
      const t = performance.now(); draw(); cpu.push(performance.now() - t);
      await finish(); wall.push(performance.now() - t);
      if (i % 6 === 5) await sleep(0);
    }
    return { cpu: median(cpu), wall: median(wall), gpu: gr.gpuTiming && gr.gpuSamples.length > 2 ? avg(gr.gpuSamples) : null, calls: gr.frameCalls, tris: gr.frameTris };
  };
  const toggles: { name: string; objects: number; off: () => () => void }[] = [];
  for (const [name, list] of cats) toggles.push({ name, objects: list.length, off: () => { const was = list.map((o) => o.visible); list.forEach((o) => (o.visible = false)); return () => list.forEach((o, i) => (o.visible = was[i])); } });
  toggles.push({ name: 'Shadows', objects: 1, off: () => { const was = gr.sun.castShadow; gr.sun.castShadow = false; return () => { gr.sun.castShadow = was; }; } });
  toggles.push({ name: 'Post-processing', objects: 1, off: () => { const p = (gr as any).pipeline; (gr as any).pipeline = null; return () => { (gr as any).pipeline = p; }; } });

  const resolution = `${g.canvas.width}x${g.canvas.height}`;
  const animMs = g.animMs as number;
  const base = await measure(24);
  const rows: ProfileRow[] = [];
  for (const t of toggles) {
    const restore = t.off();
    const m = await measure(14);
    restore();
    rows.push({ name: t.name, objects: t.objects, cpuMs: r2(Math.max(0, base.cpu - m.cpu)), frameMs: r2(Math.max(0, base.wall - m.wall)), drawCalls: base.calls - m.calls, triangles: base.tris - m.tris });
  }
  // picture size: the same frame at half the pixels in each direction
  const pr = R.getPixelRatio();
  R.setPixelRatio(pr / 2); gr.pipeDirty = true;
  const half = await measure(14);
  R.setPixelRatio(pr); gr.pipeDirty = true;
  rows.push({ name: 'Three quarters of the pixels (half size each way)', objects: 0, cpuMs: r2(Math.max(0, base.cpu - half.cpu)), frameMs: r2(Math.max(0, base.wall - half.wall)), drawCalls: 0, triangles: 0 });
  await measure(2);
  gr.resize();

  const out: Profile = {
    version: VERSION, backend: gr.backend, gpuName: gr.gpuName, resolution, quality: g.settings.data.quality, map: g.mapId, teamSize: g.match ? g.match.soldiers.length / 2 : teamSize,
    animMs: r2(animMs), gpuMs: base.gpu === null ? null : r2(base.gpu),
    total: { name: 'Whole frame', cpuMs: r2(base.cpu), frameMs: r2(base.wall), drawCalls: base.calls, triangles: base.tris, objects: 0 },
    rows,
  };
  show(out);
  return out;
}

function show(p: Profile) {
  document.getElementById('profile')?.remove();
  const box = document.createElement('div');
  box.id = 'profile';
  box.style.cssText = 'position:fixed;inset:0;z-index:999;background:rgba(10,13,15,.94);color:#e9e7df;font:13px/1.5 Bahnschrift,Segoe UI,sans-serif;padding:28px;overflow:auto';
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  const bar = (v: number, max: number) => `<span style="display:inline-block;height:8px;width:${Math.round((Math.max(0, v) / Math.max(0.01, max)) * 120)}px;background:#f2b33d;vertical-align:middle;margin-left:8px"></span>`;
  const maxC = Math.max(0.01, ...p.rows.map((r) => r.cpuMs)), maxG = Math.max(0.01, ...p.rows.map((r) => r.frameMs));
  const row = (r: ProfileRow, head = false) => `<tr style="${head ? 'font-weight:700' : ''}"><td style="padding:3px 18px 3px 0">${esc(r.name)}</td><td style="padding:3px 18px 3px 0">${r.frameMs.toFixed(2)} ms${head ? '' : bar(r.frameMs, maxG)}</td><td style="padding:3px 18px 3px 0">${r.cpuMs.toFixed(2)} ms${head ? '' : bar(r.cpuMs, maxC)}</td><td style="padding:3px 18px 3px 0;text-align:right">${r.drawCalls}</td><td style="text-align:right">${r.triangles.toLocaleString()}</td></tr>`;
  box.innerHTML = `<h1 style="font-size:17px;letter-spacing:.2em;margin:0 0 4px;color:#f2b33d">RENDERING PROFILE</h1>
    <p style="color:#98a0a0;margin:0 0 14px">${esc(p.backend)} · ${esc(p.gpuName || 'graphics card not named')} · ${esc(p.resolution)} · ${esc(p.quality)} quality · ${esc(p.map)} ${p.teamSize} v ${p.teamSize} · version ${esc(p.version)}</p>
    <table style="border-collapse:collapse"><tr style="color:#98a0a0;text-align:left"><th style="padding-right:18px">Part of the frame</th><th>Frame time saved without it</th><th>CPU submit saved</th><th>Draw calls</th><th>Triangles</th></tr>${row(p.total, true)}${[...p.rows].sort((a, b) => b.frameMs - a.frameMs).map((r) => row(r)).join('')}</table>
    <p style="color:#98a0a0;max-width:780px;margin-top:14px">One frozen frame of a battle is redrawn with one part switched off at a time; each row is what that saved. Frame time runs from the start of the draw until the graphics card reports it has finished, so it covers CPU and GPU together. Rows overlap (shadows include the shadow part of every other row), so they do not add up to the whole frame. Posing soldiers and vehicles took ${p.animMs.toFixed(2)} ms on the CPU and is not in the table. ${p.gpuMs === null ? 'The browser did not return GPU timestamp queries for this run.' : 'GPU timestamp query for the whole frame: ' + p.gpuMs.toFixed(2) + ' ms.'}</p>
    <p><button style="font:inherit;padding:8px 16px;cursor:pointer" onclick="navigator.clipboard&&navigator.clipboard.writeText(JSON.stringify(window.__profile,null,2));this.textContent='COPIED'">COPY AS JSON</button> <button style="font:inherit;padding:8px 16px;cursor:pointer" onclick="location.href=location.pathname">CLOSE</button></p>`;
  document.body.appendChild(box);
}
