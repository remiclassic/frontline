// Build first. FIELD_SITE can also point to the deployed Pages root.
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), process.cwd()+'/node_modules/.phase8-tools'] }));
const live = process.env.FIELD_SITE, touch = process.argv.includes('--touch');
const dir = 'node_modules/.aircrew/' + (live ? 'live-' : '') + (touch ? 'touch' : 'desktop');
mkdirSync(dir, { recursive: true });
const server = live ? null : await preview({configFile:false,preview:{host:'127.0.0.1',port:5583+Number(touch)},logLevel:'error'});
const base = live ?? server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:touch ? {width:844,height:390} : {width:1366,height:768}, isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(80000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
  await page.addInitScript(() => {
    localStorage.setItem('frontline.settings.v1', JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false}));
  });
  await page.goto(base+'play.html?aircrew&webgl&nowarm&'+(touch?'touch':'notouch'));
  await page.waitForFunction(() => window.__game?.state === 'playing' && __game.drill?.drill.id === 'aircrew');
  if (!touch) {
    await page.mouse.click(680, 375);
    await page.waitForFunction(() => __game.input.active);
  }
  await page.evaluate(() => {
    window.shots = [];
    __game.match.ev.on('shot', e => {
      if (e.s.isPlayer && e.mounted) shots.push([e.s.seat, !!e.missile, e.ox, e.oz]);
    });
  });
  const snap = async name => {
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name, await page.locator('#vehInfo').innerText());
  };
  const press = async (id,key) => {
    if (touch) await page.locator('.t-'+id).tap();
    else await page.keyboard.press(key);
  };
  const fire = async seat => {
    if (touch) await page.locator('.t-fire').tap();
    else await page.mouse.click(680, 375);
    await page.waitForFunction(i => window.shots.some(s => s[0] === i), seat);
  };
  const seat = async i => {
    await press('seat', 'KeyX');
    await page.waitForFunction(i => __game.match.player.seat === i, i);
  };
  await snap('pilot');
  await fire(0);
  await snap('launch');
  await seat(2);
  await fire(2);
  await snap('left');
  await press('crouch','KeyC');
  await page.waitForFunction(() => __game.pc.cockpit);
  await snap('seat');
  await seat(3);
  await fire(3);
  await snap('right');
  await seat(0);
  await page.waitForFunction(() => __game.drill.finished);
  assert.deepEqual(await page.evaluate(() => window.shots.map(s => s.slice(0,2))), [[0,true],[2,false],[3,false]]);
  assert.ok(await page.evaluate(() => __game.match.player.vehicle.alt > 20));
  assert.deepEqual(errors, []);
  console.log('Aircrew drill completed', await page.evaluate(() => window.shots));
} finally {
  await browser?.close();
  await server?.close();
}
