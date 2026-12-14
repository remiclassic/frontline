// Run after npm run build with Chrome and the optional playwright-core tools.
// Disposable browser storage only. The two field verdicts are accelerated.
import {preview} from 'vite';
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const server=await preview({preview:{host:'127.0.0.1',port:5394,strictPort:false},logLevel:'error'});
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1280,height:800}});
page.setDefaultTimeout(45000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
const capture=async name=>{
  if(process.env.STORY_SHOTS)await page.screenshot({path:join(process.env.STORY_SHOTS,name+'.png')});
};
const url=server.resolvedUrls.local[0]+'play.html?debug&webgl&nowarm';
const boot=async suffix=>{
  await page.goto(url+suffix);
  await page.waitForFunction(()=>window.__game?.bootMs>0);
};
const button=key=>page.locator('[data-nb="'+key+'"]');
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.story.v1')));
const end=async win=>{
  await page.waitForFunction(()=>window.__game.state==='deploy');
  await page.locator('#deployBtn').click();
  await page.waitForFunction(()=>window.__game.state==='playing');
  await page.evaluate(win=>{
    const g=window.__game,m=g.match;
    m.scenario.verdict=()=>({winner:win?0:1,reason:'Browser test'});
    m.update(0.05);
    g.endT=0.01;
  },win);
  await page.waitForFunction(()=>window.__game.state==='menu'&&window.__game.ui.modalOpen);
};
try{
  await boot('');
  const tile=page.locator('[data-camp="modal:story"]');
  // Debug pointer lock counts as movement, skipping the automatic arrival table.
  if(!await tile.isVisible())await page.keyboard.press('p');
  await tile.waitFor();
  await capture('table');
  await tile.click();
  await button('begin').waitFor();
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('fields/oakheart.jpg')));
  await capture('campaign');
  await button('begin').click();
  await end(false);
  assert.equal((await read()).progress['01'].losses,1);
  await button('begin').click();
  await end(true);
  assert.equal((await read()).progress['01'].battles,1);
  await boot('&story');
  assert.match(await button('begin').innerText(),/solve puzzle/i);
  await button('begin').click();
  await capture('puzzle');
  for(const action of ['path3','path0','path2','path1','check'])await page.locator('[data-nbp="'+action+'"]').click();
  assert.equal((await read()).progress['01'].done,true);
  await button('next').click();
  assert.equal((await read()).selected,'02');
  await page.locator('.nb-close').click();
  if(!await tile.isVisible())await page.keyboard.press('p');
  await tile.waitFor();
  assert.match(await tile.innerText(),/1\/16/);
  await boot('&story');
  assert.match(await page.locator('.nb-banner h2').innerText(),/read it in the rain/i);
  await button('begin').click();
  for(const action of ['path0','path2','path5','check'])await page.locator('[data-nbp="'+action+'"]').click();
  assert.equal((await read()).progress['02'].solved,true);
  await boot('&story');
  assert.match(await button('begin').innerText(),/battle/i);
  await button('select:01').click();
  await button('replay').click();
  await button('begin').click();
  await end(true);
  assert.equal((await read()).selected,'02');
  assert.equal((await read()).progress['01'].battles,1);
  await boot('&touch&story');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#rotate').waitFor({state:'hidden'});
  await capture('phone');
  assert.ok(await page.locator('#modalBox').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('.nb-close').click();
  await tile.waitFor();
  await page.locator('#rotate').waitFor({state:'hidden'});
  assert.match(await tile.innerText(),/1\/16/);
  await capture('phone-table');
  await tile.click();
  await button('journal').click();
  await page.setViewportSize({width:1280,height:800});
  await boot('&classic');
  await page.locator('#menu [data-act=story]').click();
  await button('reports').click();
  assert.equal(await page.locator('.nb-entry:disabled').count(),12);
  assert.deepEqual(errors,[]);
  console.log('PASS · story entry, deployed loss, win, puzzle, resume, chapter progress, practice, phone and classic menu');
} catch(e) {
  console.log(page.url(),(await page.locator('body').innerText()).slice(-950),errors);
  await capture('failure');
  throw e;
} finally {
  await browser.close();
  await server.close();
}
