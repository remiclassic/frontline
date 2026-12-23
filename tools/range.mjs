// Run with node tools/range-check.mjs [--touch] using an isolated Chrome profile.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch');
const server=await createServer({cacheDir:'node_modules/.vite-range-check'+(touch?'mob':''),server:{port:touch?5539:5538,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
const errors=[];
page.setDefaultTimeout(90000);
page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200))}});
const click=async sel=>{
  const el=page.locator(sel+':visible').first();
  await (touch?el.tap():el.click());
};
const snap=async name=>{
  await page.waitForTimeout(450);
  await page.screenshot({path:'node_modules/.range-check-'+(touch?'touch-':'')+name+'.jpg',quality:90});
  console.log(name);
};
const family=f=>page.locator('select[data-rack-family]:visible').selectOption(f);
const choose=cmd=>click('[data-camp="fit:rack-'+cmd+'"]');
try{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?nowarm&webgl&'+(touch?'touch':'notouch'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  if(touch){await click('[data-camp=quick]');await click('[data-camp=armory]');}else await page.keyboard.press('i');
  await page.waitForSelector('.arsenal');
  const camp=cmd=>click('[data-camp="'+cmd+'"]');
  await family('melee');
  await choose('item-timber');
  await camp('practice:free:timber');
  await page.waitForSelector('#wc-activity[data-mode=range]');
  await snap('melee');
  if(touch)await camp('action');else {await page.mouse.click(683,384);await page.waitForTimeout(450);await page.mouse.click(683,384)}
  await page.waitForFunction(()=>!!localStorage['frontline.range.v1'],null,{timeout:9000});
  if(touch)await camp('rangebook');else await page.keyboard.press('i');
  await camp('rangefamily:heavy');
  await snap('picker');
  await camp('borrow:ironfang');
  if(touch)await camp('pose:KeyB');else await page.keyboard.press('b');
  await snap('wall');
  if(touch)await camp('pose:KeyZ');else await page.keyboard.press('z');
  await snap('prone');
  if(touch)await camp('trials');else await page.keyboard.press('q');
  await snap('menu');
  await camp('practice:relay');
  await snap('relay');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>localStorage.getItem('frontline.kit.v1.leader')),null);
  assert.deepEqual(errors,[]);
} catch(e){await snap('error');console.log((await page.locator('body').innerText()).slice(-550));throw e}
finally{await browser.close();await server.close()}
