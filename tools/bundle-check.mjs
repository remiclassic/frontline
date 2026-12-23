// Run after npm run build. Use --live to repeat the navigation checks on Pages.
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { preview, resolveConfig } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', {
  paths: [process.cwd(), join(process.cwd(), 'node_modules/.phase8-tools')],
}));
const live = process.argv.includes('--live');
const { build } = await resolveConfig({}, 'build');
const outDir = process.env.BUNDLE_DIST || build.outDir;
const assets = join(outDir, build.assetsDir);
const limit = build.chunkSizeWarningLimit * 1000;
const chunks = readdirSync(assets).filter(file => file.endsWith('.js'))
  .map(file => ({ file, bytes: statSync(join(assets, file)).size }))
  .sort((a, b) => b.bytes - a.bytes);
assert.ok(chunks.length && chunks[0].bytes <= limit, JSON.stringify(chunks[0]));
console.log('Largest JS chunk', chunks[0], 'limit', limit);

const server = live ? null : await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 5548 } });
const base = server?.resolvedUrls.local[0] ?? 'https://remiclassic.github.io/frontline/';
const errors = [];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  for (const mode of ['classic', 'camp', 'offline-camp']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(60000);
    const requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => requests.push(new URL(req.url()).pathname.split('/').pop()));
    const count = prefix => requests.filter(file => file.startsWith(prefix + '-')).length;
    await page.addInitScript(() => {
      localStorage.setItem('frontline.warcamp.arrival.v1', '1');
      localStorage.setItem('frontline.settings.v1', JSON.stringify({ quality: 'low', dynRes: false }));
    });
    if (mode === 'offline-camp') await page.route('**/assets/Warcamp-*.js', route => route.abort());
    await page.goto(base + 'play.html?' + (mode === 'classic' ? 'classic' : 'camp') + '&nowarm&webgl&notouch');
    await page.waitForFunction(() => window.__game?.bootMs > 0 && __game.state === 'menu');
    assert.equal(count('Journal'), 0);
    assert.equal(count('Warcamp') > 0, mode !== 'classic');
    assert.equal(await page.evaluate(() => !!__game.camp), mode === 'camp');
    if (mode === 'camp') {
      // Close while the first chunk is in flight. A late response must not reopen it.
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      await page.route('**/assets/Journal-*.js', async route => { await gate; await route.continue(); });
      const requested = page.waitForRequest('**/assets/Journal-*.js');
      await page.keyboard.press('F1');
      await requested;
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => __game.ui.modalOpen), false);
      release();
      await page.waitForLoadState('networkidle');
      assert.equal(await page.evaluate(() => !!__game.ui.journal), false);
      assert.equal(await page.locator('.fj-body').count(), 0);

      await page.keyboard.press('F1');
      const search = page.getByRole('searchbox', { name: 'Search all journal topics' });
      await search.fill('movement');
      await page.locator('.fj-list button').first().waitFor();
      await page.keyboard.press('F1');
      assert.equal(await page.evaluate(() => __game.ui.modalOpen), false);
      assert.equal(requests.filter(f => /^Journal-.*[.]js$/.test(f)).length, 1);

      const before = count('Warcamp');
      await page.evaluate(() => __game.startMatch(false, false, { ...__game.battle, map: 'valley', teamSize: 8 }));
      await page.waitForFunction(() => __game.state === 'deploy' && !__game.camp);
      assert.equal(await page.evaluate(() => { __game.quit(); return !!__game.camp; }), true);
      assert.equal(count('Warcamp'), before);
    }
    console.log(mode, 'passed');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server?.httpServer.close();
}
