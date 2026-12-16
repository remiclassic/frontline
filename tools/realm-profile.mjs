// node tools/realm-profile.mjs [--snapshot <JSON array of [absolute posix path, TS source]>] [--out report.json]
// Capture live match timings first. Synchronized diagnostic redraws are kept separate.
import { readFileSync, writeFileSync, globSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { cpus, platform } from 'node:os';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const { values: { snapshot, out, quality, frames, backend, map, trace, scenario: selected } } = parseArgs({ options: {
  snapshot: { type: 'string' }, out: { type: 'string', default: 'realm-profile.json' },
  quality: { type: 'string', default: 'high' }, frames: { type: 'string', default: '240' },
  backend: { type: 'string', default: 'both' }, map: { type: 'string', default: 'kingsfall' },
  scenario: { type: 'string', default: 'both' }, trace: { type:'boolean', default:false }
} });
if (!['kingsfall', 'valley', 'capital'].includes(map)) throw Error('Choose --map kingsfall, --map capital or --map valley');
if (!['both', 'battle', 'hunt', 'explore'].includes(selected)) throw Error('Choose --scenario battle, hunt, explore or both');
if (selected === 'explore' && map !== 'valley') throw Error('The street tour requires --map valley');
if (!['both', 'webgpu', 'webgl'].includes(backend)) throw Error('Choose --backend webgpu, webgl or both');
if (!Number.isInteger(+frames) || +frames < 30) throw Error('Choose at least 30 frames');
const root = resolve('.').replaceAll('\\', '/') + '/';
const files = new Map(snapshot ? JSON.parse(readFileSync(snapshot, 'utf8')) :
  globSync('src/**/*.ts').map(path => [resolve(path).replaceAll('\\', '/'), readFileSync(path, 'utf8')]));
if (!files.has(root + 'src/Game.ts')) throw Error('Check the snapshot paths and working directory');
const hash = createHash('sha256');
for (const path of [...files.keys()].sort()) hash.update(path.slice(root.length)).update(files.get(path));
const data = {
  sourceHash: hash.digest('hex'), cpu: cpus()[0].model, platform: platform(), quality,
  viewport: { width: 1280, height: 720 }, warmup: 120, frames: +frames, runs: []
};

async function profile({ expected, scenario, quality, warmup, frames, map, trace }) {
  const g = window.review.game;
  const gr = g.gr, renderer = gr.renderer, backend = renderer.backend;
  const gl = backend.gl, queue = backend.device?.queue;
  const actual = backend.isWebGPUBackend && queue ? 'WebGPU' :
    gl instanceof WebGL2RenderingContext ? 'WebGL 2' : 'unknown';
  if (actual !== expected || actual !== gr.backend) throw Error('Wrong backend ' + actual);
  if (quality !== g.settings.data.quality || document.hidden) throw Error('Unexpected preset or hidden page');
  const bootMs = Math.round(performance.now());
  const battle = scenario === 'battle';
  const explore = scenario === 'explore';
  const market = map === 'kingsfall';
  if (battle) {
    g.startBench(20, 1e9, map);
    g.fixedCam = map === 'capital' ?
      { x: 90, y: g.terrain.heightAt(90, -21) + 4, z: -21, yaw: 0, pitch: .14, fov: 62 } : market ?
      { x: -187, y: g.terrain.heightAt(-187, 36) + 4, z: 36, yaw: -Math.PI / 2, pitch: -.05, fov: 65 } :
      { x: -30, y: g.terrain.heightAt(-30, -17) + 8, z: -17, yaw: -1.76, pitch: -.22, fov: 65 };
  } else if (explore) {
    if (g.match) throw Error('Expected an empty review scene');
    g.fixedCam = { x:-40, y:2.15, z:-15, yaw:-1.72, pitch:.049, fov:62 };
  } else {
    const { Bench } = await import(location.origin + '/src/core/Bench.ts');
    g.input.fakeLock = true;
    g.startHunt('thornback');
    // Keep the hunt on the same game simulation step as the battle while
    // the renderer continues to run on the browser's own frame callbacks.
    g.bench = new Bench(1e9);
    const { x, y, z } = g.match.hunt.pos;
    g.match.player.pos.set(x, g.terrain.heightAt(x, z + 20), z + 20);
    g.fixedCam = { x, y: y + 8, z: z + 28, yaw: 0, pitch: -.27, fov: 65 };
  }
  const setupMs = Math.round(performance.now() - bootMs);
  const m = g.match;
  if (g.mapId !== (battle || explore ? map : 'big-valley')) throw Error('Wrong arena ' + g.mapId);
  const actions = explore ? { soldiers:0, cameraTravelMetres:39 } : { soldiers: m.soldiers.length, squads: m.teams.map(t => new Set(t.map(s => s.squad)).size),
    shots: 0, hits: 0, vehicles: m.vehicles.length, movingVehiclesPeak: 0, destroyed: 0 };
  let recording = false;
  m?.ev.on('shot', () => { if (recording) actions.shots++; });
  m?.ev.on('hit', () => { if (recording) actions.hits++; });
  const distance = p => map === 'capital' ? Math.hypot(p.x - 90,p.z + 56) :
    market ? Math.hypot(p.x + 150, p.z - 36) : Math.hypot(p.x, p.z + 10);
  const parts = m?.dyn.sections.filter(p => p.kind === 'crate' || p.kind === 'wall').sort((a, b) => distance(a) - distance(b));
  const beastStates = new Set();
  const samples = { intervalMs: [], cpuMs: [], simMs: [], aiMs: [], submitMs: [], calls: [], triangles: [] };
  let previous, start;
  const frame = g.frame;
  const slow = [];
  await new Promise((done, fail) => {
    let i = -warmup;
    let active;
    if (trace && gl) {
      const renderObject = renderer._renderObjectDirect.bind(renderer);
      renderer._renderObjectDirect = (...args) => {
        active = args[0];
        try { return renderObject(...args); } finally { active = undefined; }
      };
    }
    // Diagnostic mode only. Keep the normal runs free of per-call timing overhead.
    if (trace && gl) for (const method of ['drawArrays','drawElements','createProgram','linkProgram','getProgramParameter','getShaderParameter','getUniformLocation','getActiveUniform','getAttribLocation','bufferData','bufferSubData','useProgram','compileShader','texSubImage2D','texImage2D','drawElementsInstanced','drawArraysInstanced','getQueryParameter','readPixels']) {
      const fn = gl[method].bind(gl);
      gl[method] = (...args) => {
        const t = performance.now(), value = fn(...args), ms = performance.now()-t;
        if (ms > 10) {
          const object = active?.object ?? active;
          const mat = active?.material ?? object?.material;
          const parents = [];
          for (let o = object; o; o = o.parent) parents.push([o.name,o.type,o.id]);
          slow.push({frame:i, method, ms, parents, material:[mat?.id,mat?.name,mat?.type,mat?.color?.getHexString()],
            geometry:[object?.geometry?.type,object?.geometry?.attributes.position?.count], stack:new Error().stack});
        }
        return value;
      };
    }
    const timer = setTimeout(() => fail(Error('Frame loop stalled')), 120_000);
    g.frame = function(now) {
      const t = performance.now();
      try {
        if (i === 0) {
          gr.gpuSamples.length = 0;
          recording = true;
          start = m?.time;
        }
        if (explore) {
          const u = Math.max(0, i) / (frames - 1);
          const x = -40 + u * actions.cameraTravelMetres, z = -15 + 5.8 * u;
          Object.assign(g.fixedCam, { x, z, y:g.terrain.heightAt(x,z)+2.15, yaw:-1.72+.38*Math.sin(2*Math.PI*u) });
        }
        if (battle && i === Math.floor(frames / 3)) {
          for (const p of parts.filter(p => p.stage < 3).slice(0, 6)) {
            m.damageSection(p, 3);
            if (p.stage === 3) actions.destroyed++;
          }
        }
        frame.call(this, now);
        if (trace && performance.now()-t > 20) slow.push({frame:i, ms:performance.now()-t, submit:g.renderMs, programs:renderer.info.memory.programs});
        if (recording) {
          if (document.hidden || g.match !== m) throw Error('Match interrupted');
          samples.intervalMs.push(t - previous);
          samples.cpuMs.push(performance.now() - t);
          samples.simMs.push(explore ? 0 : g.simMs);
          samples.aiMs.push(m?.aiMs || 0);
          samples.submitMs.push(g.renderMs);
          samples.calls.push(gr.frameCalls);
          samples.triangles.push(gr.frameTris);
          if (m) {
            const moving = m.vehicles.filter(v => v.alive && v.driver && Math.abs(v.speed) > .1).length;
            actions.movingVehiclesPeak = Math.max(actions.movingVehiclesPeak, moving);
            if (m.hunt) beastStates.add(m.hunt.state);
          }
        }
        previous = t;
        if (++i === frames) { clearTimeout(timer); g.frame = frame; recording = false; done(); }
      } catch (err) { clearTimeout(timer); g.frame = frame; fail(err); }
    };
  });
  await renderer.setAnimationLoop(null);
  if (m) {
    actions.simulatedSeconds = +(m.time - start).toFixed(2);
    if (m.hunt) actions.hunt = { id: m.hunt.id, engaged: m.hunt.engaged, states: [...beastStates] };
    if (!actions.simulatedSeconds || (!battle && !actions.hunt?.engaged)) throw Error('Inactive simulation');
  }
  const stats = values => {
    const sorted = values.slice().sort((a, b) => a - b);
    const at = p => +sorted[Math.ceil(p * sorted.length) - 1].toFixed(2);
    return { mean: +(values.reduce((a, v) => a + v, 0) / values.length).toFixed(2),
      p50: at(.50), p95: at(.95), p99: at(.99), max: at(1) };
  };
  const result = {
    backend: actual, gpu: gr.gpuName, scenario, map: g.mapId, resolution: [g.canvas.width, g.canvas.height],
    bootMs, setupMs, mapBuildMs: Math.round(g.loadMs), shaderWarmupMs: Math.round(gr.prewarmMs), actions,
    fps: +(1000 * frames / samples.intervalMs.reduce((a, v) => a + v, 0)).toFixed(1),
    ...Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, stats(v)])),
    gpuSamples: gr.gpuSamples.length, gpuMs: gr.gpuTiming && gr.gpuSamples.length ? stats(gr.gpuSamples) : null,
    memory: { ...renderer.info.memory }, jsHeapBytes: performance.memory?.usedJSHeapSize
  };

  // Follow dev/Profiler with the current vegetation tags. Compare a refreshed
  // shadow map to a cached one to isolate the cost of the extra pass.
  const { foliageMat } = await import(location.origin + '/src/render/Look.ts');
  const vegetation = [];
  gr.scene.traverse(o => {
    if (o.visible && o.userData.veg !== 'rock' &&
        (o.material === foliageMat || o.userData.veg != null || o.userData.vegLevel != null)) vegetation.push(o);
  });
  const px = new Uint8Array(4);
  async function redraw(refresh) {
    const times = [];
    for (let n = -4; n < 15; n++) {
      renderer._nodes?.nodeFrame?.update?.();
      gr.sun.shadow.needsUpdate = refresh;
      const t = performance.now();
      gr.render();
      if (queue) await queue.onSubmittedWorkDone();
      else { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      if (n >= 0) times.push(performance.now() - t);
    }
    return { wallMs: stats(times).p50, calls: gr.frameCalls, triangles: gr.frameTris };
  }
  const full = await redraw(true);
  const cachedShadow = await redraw(false);
  for (const o of vegetation) o.visible = false;
  const noVegetation = await redraw(true);
  for (const o of vegetation) o.visible = true;
  return { ...result, frozen: { full, cachedShadow, noVegetation }, ...(trace && {slow}) };
}

const server = await createServer({
  configFile: false, logLevel: 'error', cacheDir: 'node_modules/.realm-profile-cache',
  server: { host: '127.0.0.1', port: 5828, hmr: false, watch: null },
  plugins: [{ name: 'profile-source', enforce: 'pre', load(id) { return files.get(id.split('?')[0]); } }]
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-precise-memory-info'] });
  data.chrome = browser.version();
  const backends = backend === 'both' ? ['WebGPU', 'WebGL 2'] : [backend === 'webgpu' ? 'WebGPU' : 'WebGL 2'];
  const scenarios = selected === 'both' ? ['battle', 'hunt'] : [selected];
  for (const expected of backends) for (const scenario of scenarios) {
    console.log('Starting', expected, scenario);
    const page = await browser.newPage({ viewport: data.viewport });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    page.on('console', e => { if (e.type() === 'error') console.error(e.text().slice(0, 500)); });
    await page.addInitScript(quality => {
      localStorage.setItem('frontline.settings.v1', JSON.stringify({
        quality, autoQuality: false, dynRes: false, hints: false, dayCycle: false, dynWeather: false
      }));
    }, quality);
    const url = new URL('review.html?scene=village&clean&gpu&time=morning&weather=clear', server.resolvedUrls.local[0]);
    url.searchParams.set('map', scenario === 'battle' ? map : 'valley');
    url.searchParams.set('quality', quality);
    if (expected === 'WebGL 2') url.searchParams.set('webgl', '1');
    await page.goto(url.href, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.review?.game?.gr?.frameCalls > 0 || document.querySelector('#review')?.textContent?.includes('Error:'), null, { timeout: 120_000 });
    if (!await page.evaluate(() => !!window.review)) throw Error(await page.locator('#review').textContent());
    console.log('Review ready');
    const result = await page.evaluate(profile, { scenario, expected, quality, map, frames: +frames, warmup: data.warmup, trace });
    console.log(result.map, result.fps, result.intervalMs, result.actions, result.frozen);
    await page.close();
    if (errors.length) throw Error(errors.join('\n'));
    data.runs.push(result);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  }
} finally {
  await browser?.close();
  await server.close();
}
