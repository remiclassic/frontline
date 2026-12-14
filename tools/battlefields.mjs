// Browser smoke test. Set FIELD_BUILD to a dist folder or FIELD_SITE to a published game URL.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createServer, preview } from 'vite';
const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright-core', {paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch = process.argv.includes('--touch');
const trench = process.argv.includes('--trench');
const build = process.env.FIELD_BUILD;
const site = process.env.FIELD_SITE;
const dir = 'node_modules/.battlefields/'+(trench?'trench-':'')+(touch?'touch':'desktop');
mkdirSync(dir, {recursive:true});
const port=5560+Number(touch)+2*Number(trench);
const server = site ? null : build
  ? await preview({configFile:false,build:{outDir:build},preview:{host:'127.0.0.1',port},logLevel:'error'})
  : await createServer({cacheDir:dir+'/cache',server:{host:'127.0.0.1',port,watch:null,hmr:false},logLevel:'error'});
if (server && !build) await server.listen();
let browser;
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(80000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false,hints:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  const click=async s=>{
    const target=page.locator(s+':visible').first();
    await (touch?target.tap():target.click());
  };
  const shot=async name=>{await page.waitForTimeout(400);await page.screenshot({path:dir+'/'+name+'.jpg',quality:90});console.log(name)};
  const base=site ? site.replace(/\/?$/, '/') : server.resolvedUrls.local[0];
  if (trench) {
    await page.goto(base);
    assert.equal(await page.locator('.shots a[href*="field="]').count(),31);
    assert.equal(await page.locator('.shots a[href*="skyfall&field="]').count(),3);
    await page.locator('.shots a[href*="field=ravenspike"]').click();
    await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0&&__game.ui.modalOpen);
    assert.deepEqual(await page.evaluate(()=>[__game.battle.map,__game.battle.mode,__game.battle.vehicles]),['ravenspike','frontlines',false]);
    await click('[data-act=map-filter][data-v=trench]');
    assert.equal(await page.locator('.maps .mapcard').count(),4);
    await shot('setup');
    await click('[data-k=mode][data-v=invasion]');
    await click('[data-act=map-setup]');
    assert.equal(await page.evaluate(()=>__game.battle.layer),'breakthrough');
    await click('[data-k=mode][data-v=conquest]');
    await click('[data-act=blayer][data-v="three-lanes"]');
    assert.equal(await page.evaluate(()=>__game.battle.layer),'three-lanes');
    await page.keyboard.press('Escape');
    await page.goto(base+'play.html?tour&webgl&nowarm&'+(touch?'touch':'notouch'));
    await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0&&__game.ui.modalOpen);
    await click('[data-act=rotate][data-v="7"]');
    await page.waitForFunction(()=>__game.state==='deploy');
    assert.deepEqual(await page.evaluate(()=>[__game.match.battle.map,__game.match.battle.mode,__game.match.objectives.length,__game.match.vehicles.length]),['ravenspike','frontlines',5,0]);
    await click('#trailBtn');
    await page.waitForFunction(()=>document.getElementById('trailHint').textContent.includes(' m · '));
    await shot('deploy');
    await click('#deployBtn');
    await page.waitForFunction(()=>__game.state==='playing');
    await shot('playing');
  } else {
  await page.goto(base+'play.html?nowarm&webgl&'+(touch?'touch':'notouch'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  if(!await page.locator('#wc-panel[data-page=command]').isVisible())await click('[data-camp=command]');
  await click('[data-camp="modal:battle"]');
  assert.equal(await page.locator('.maps .mapcard').count(),31);
  await click('[data-act=map-filter][data-v=new]');
  assert.equal(await page.locator('.maps .mapcard').count(),17);
  await click('[data-k=map][data-v=ironwood]');
  await click('[data-act=map-setup]');
  await shot('ironwood');
  assert.equal(await page.locator('#modalBox').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(await page.evaluate(()=>__game.battle.layer),'signature');
  await click('[data-k=mode][data-v=tdm]');
  assert.equal(await page.evaluate(()=>__game.battle.layer),'');
  await click('[data-act=map-filter][data-v=mode]');
  await click('[data-k=map][data-v=ashwick]');
  await click('[data-act=map-setup]');
  await shot('ashwick');
  assert.deepEqual(await page.evaluate(()=>[__game.battle.mode,__game.battle.vehicles]),['tdm',false]);
  await click('[data-act=map-filter][data-v=new]');
  await click('[data-k=map][data-v=frostbite]');
  await click('[data-act=map-setup]');
  assert.deepEqual(await page.evaluate(()=>[__game.battle.mode,__game.battle.transport]),['convoy','train']);
  await click('[data-k=map][data-v=emberfall]');
  await click('[data-act=map-expedition]');
  assert.deepEqual(await page.evaluate(()=>[__game.ui.frontiers.order.mode,__game.ui.frontiers.order.map]),['crystal','emberfall']);
  await shot('expedition');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>__game.ui.openModal('lists'));
  await shot('playlists');
  await click('[data-act=rotate][data-v="6"]');
  await page.waitForFunction(()=>__game.state==='deploy');
  assert.deepEqual(await page.evaluate(()=>[__game.match.battle.map,__game.match.layer.id,__game.match.objectives.length]),['ironwood','signature',7]);
  await click('#trailBtn');
  await page.waitForFunction(()=>document.getElementById('trailHint').textContent.includes(' m · '));
  await shot('deploy');
  await click('#trailBtn');
  await page.waitForFunction(()=>!document.getElementById('trailHint').textContent.includes(' m · '));
  await page.locator('#depMap').click({position:{x:65,y:75}});
  await page.waitForFunction(()=>document.getElementById('trailBtn').textContent==='Clear trail');
  await click('#deployBtn');
  await page.waitForFunction(()=>__game.state==='playing');
  await shot('playing');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server?.close();
}
