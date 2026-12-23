// Compare two local production builds. See docs/PERFORMANCE.md for setup.
// Both games receive browser animation callbacks. Only one runs per sample.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { preview } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', {
  paths: [process.cwd(), process.cwd() + '/node_modules/.phase8-tools'],
}));
const root = 'node_modules/.frame-check/';
const builds = ['before', 'candidate'];
for (const build of builds) for (const file of ['play.html', 'review.html']) {
  if (!existsSync(root + build + '/' + file)) throw Error('Missing ' + root + build + '/' + file);
}

// Run inside each game frame. Leave animation, simulation and rendering live.
function setup(scene) {
  const game = window.review?.game ?? window.__game;
  if (scene === 'camp') game.camp.walker.skip();
  if (scene === 'battle') game.input.keys.add('KeyW');
  if (scene === 'crowd') {
    const m = game.match, y = m.terrain.heightAt(-210, 0);
    // Review cameras require explicit vegetation ranges in production.
    game.reviewRanges = game.gr.q.veg;
    game.fixedCam = { x: -210, y: y + 5.5, z: 8, yaw: 0, pitch: -.25 };
    let i = 0;
    for (const s of m.soldiers) {
      if (s.vehicle) m.exitVehicle(s);
      if (!s.spawnCount) m.spawn(s, 'hq');
      if (s.isPlayer) { s.pos.set(-210, y, 10); continue; }
      const x = -210 + (i % 12 - 5.5) * 1.28, z = -4 - Math.floor(i / 12) * 1.65;
      s.pos.set(x, m.terrain.heightAt(x, z), z);
      s.yaw = Math.PI;
      if (s.ai) s.ai.thinkT = 1e6;
      i++;
    }
  }
  const draw = game.frame;
  window.samples = [];
  game.frame = function (t) {
    const last = game.last;
    // Keep the clock current so resuming a build never adds a catch-up step.
    if (parent.activeBuild && parent.activeBuild !== window.name) { game.last = t; return; }
    draw.call(game, t);
    if (!parent.activeBuild || t - parent.blockStart < 140) return;
    window.samples.push({
      gap: t - last, cpu: game.frameMs, calls: game.gr.frameCalls,
      live: !document.hidden && game.state === (scene === 'camp' ? 'menu' : 'playing'),
    });
  };
  return game.gr.backend;
}

async function measure(ids) {
  const next = () => new Promise(requestAnimationFrame);
  for (let i = 0; i < 85; i++) await next();
  // Alternate which build goes first to spread clock and power fluctuations.
  for (const index of [0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0]) {
    window.blockStart = await next();
    window.activeBuild = ids[index];
    while ((await next()) - window.blockStart < 1080) { /* live frames */ }
  }
  window.activeBuild = 'done';
  return ids.map(build => {
    const rows = window.frames[build].samples;
    if (!rows.length || !rows.every(r => r.live)) throw Error(build + ' did not stay active');
    const mean = k => rows.reduce((sum, r) => sum + r[k], 0) / rows.length;
    const p95 = k => rows.map(r => r[k]).sort((a, b) => a - b)[Math.ceil(rows.length * .95) - 1];
    return { build, frames: rows.length, fps: +(1000 / mean('gap')).toFixed(1),
      p95ms: +p95('gap').toFixed(1), cpuMs: +mean('cpu').toFixed(2),
      cpu95ms: +p95('cpu').toFixed(1), calls: Math.round(mean('calls')) };
  });
}

const server = await preview({ configFile: false, build: { outDir: root },
  preview: { host: '127.0.0.1', port: 5698 }, logLevel: 'error' });
const host = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
  console.log('Chrome', browser.version());
  for (const backend of ['WebGPU', 'WebGL 2']) for (const scene of ['battle', 'crowd', 'camp']) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' || /GPUValidationError|post-processing failed/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript(() => {
      localStorage.setItem('frontline.settings.v1', JSON.stringify({ quality: 'medium', dynRes: false, autoQuality: false }));
      localStorage.setItem('frontline.battle.v1', JSON.stringify({ minutes: 5, seed: 93 }));
    });
    const shell = host + 'frames.html';
    await page.route(shell, r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }));
    await page.goto(shell);
    await page.evaluate(ids => {
      for (const id of ids) {
        const f = document.createElement('iframe');
        f.name = id;
        f.style.cssText = 'position:absolute;left:0;top:0;border:0;width:1366px;height:768px;opacity:.9';
        document.body.append(f);
      }
    }, builds);
    const path = scene === 'camp' ? 'play.html?camp&debug' :
      'review.html?scene=play&clean&third&quality=medium&size=' + (scene === 'crowd' ? 50 : 20) + '&map=valley&friends';
    await Promise.all(builds.map(async build => {
      const frame = page.frame({ name: build });
      await frame.goto(host + build + '/' + path + (backend === 'WebGPU' ? '' : '&webgl'), { timeout: 60000 });
      await frame.waitForFunction(() => window.review?.game?.match ||
        window.__game?.camp && window.__game.state === 'menu', null, { timeout: 100000 });
      const actual = await frame.evaluate(setup, scene);
      if (actual !== backend) throw Error('Requested ' + backend + ', got ' + actual);
    }));
    const result = await page.evaluate(measure, builds);
    if (errors.length) throw Error(errors.slice(0, 3).join('\n'));
    console.log(backend, scene);
    console.table(result);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
