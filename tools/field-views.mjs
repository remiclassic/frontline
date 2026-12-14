/** Regenerate the battlefield picker photos from the in-game Landscape Studio.
 * Run node tools/field-views.mjs [map id ...] with Chrome and playwright-core installed. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), process.cwd() + '/node_modules/.phase8-tools'] }));
const settings = {
  sunspire:'hour=15.7&weather=clear&lens=67', bellgarden:'hour=8.8&weather=clear&lens=65', rimeworks:'hour=9.4&weather=clear&lens=67',
  ravenspike:'hour=18.44&weather=clear', briarwood:'hour=7.6&weather=clear', greywatch:'hour=16.9&weather=clear', mourning:'hour=18.25&weather=overcast',
  valley:'hour=17.7', dust:'hour=16.9', frost:'hour=7.9', coast:'hour=17.9',
  iron:'hour=17.7', alpine:'hour=8.4', reactor:'hour=17.2', medcoast:'hour=9.1',
  jungle:'hour=7.7', capital:'hour=17', oakheart:'hour=17.4', frostwatch:'hour=8.1', sunstone:'hour=17.6',
  ironwood: 'hour=8.2', kingsfall: 'hour=16.1', shattered: 'hour=13',
  ashwick: 'hour=17', frostbite: 'hour=8.1', hollowlands: 'hour=8.25',
  blackhammer: 'hour=14', twinfang: 'hour=16.6', dreadmarsh: 'hour=18.6&weather=fog&fog=2.3', emberfall: 'hour=18.4',
};
const fields = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(settings);
settings.departure='hour=7.2';
settings.trenchline='hour=16.75&weather=clear&lens=58&fog=2.65';
settings.gallery='hour=18.4&weather=clear';
mkdirSync('public/fields', { recursive: true });
const port = Number(process.env.PHOTO_PORT || 5735);
const server = await createServer({ cacheDir: 'node_modules/.battlefields/vite-'+port,
  server: { port, host: '127.0.0.1', watch: null, hmr: false }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.error(e.message));
  page.on('console', m => { if (m.type() === 'error') console.error(m.text().slice(0, 400)); });
  for (const scene of fields) {
    if (!Object.hasOwn(settings, scene)) throw new Error('Unknown field ' + scene);
    const start = performance.now();
    await page.goto(server.resolvedUrls.local[0] + 'review.html?scene=' + scene +
      '&clean&webgl&step&frames=2&quality=high&nowarm&' + settings[scene]);
    await page.waitForFunction(() => document.querySelector('canvas + img')?.naturalWidth, null, { timeout: 75000 });
    const map=({departure:'ironwood',trenchline:'ravenspike',gallery:'ravenspike'})[scene]??scene;
    if (await page.evaluate(() => window.review.report().map) !== map) throw new Error('Incorrect field ' + scene);
    await page.screenshot({ type: 'jpeg', quality: 89, path: (scene==='departure'?'node_modules/.battlefields/':'public/fields/') + scene + '.jpg' });
    console.log(scene, Math.round(performance.now() - start), 'ms');
  }
} finally {
  await browser?.close();
  await server.close();
}
