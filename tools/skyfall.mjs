// Run after npm run build. Pass --touch for mobile or set FIELD_SITE to a published URL.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { preview } from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch');
const photos=process.argv.includes('--photos');
const dir='node_modules/.battlefields/sky-'+(touch?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const live=process.env.FIELD_SITE;
const server=live?null:await preview({configFile:false,build:{outDir:process.env.FIELD_BUILD||'dist'},preview:{host:'127.0.0.1',port:5575+Number(touch)},logLevel:'error'});
const base=live??server.resolvedUrls.local[0];
let browser,page;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
  page.setDefaultTimeout(80000);
  await page.addInitScript(high=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:high?'high':'low',autoQuality:false,dynRes:false,hints:false}));
  },photos);
  const click=async s=>{
    const target=page.locator(s+':visible').first();
    await (touch?target.tap():target.click());
  };
  const shot=async name=>{
    if(photos && ['jump','glide','deck'].includes(name))
      await page.screenshot({path:dir+'/view-'+name+'.jpg',quality:94,style:'#hud, #touch { display:none!important }'});
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name,await page.evaluate(()=>[__game.state,__game.match?.drop?.phase,__game.match?.drop?.time.toFixed(2),__game.match?.shop?.credits]));
  };
  if (live && !touch) {
    await page.goto(base);
    await click('a.sky-link');
  } else await page.goto(base+'play.html?skyfall&webgl&nowarm&'+(touch?'touch':'notouch'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0&&__game.ui.modalOpen);
  assert.deepEqual(await page.evaluate(()=>[__game.battle.map,__game.battle.mode,__game.battle.teamSize]),['ravenspike','skyfall',4]);
  await shot('setup');
  if(photos) {
    await click('[data-k=time][data-v=sunset]');
    await click('[data-k=weather][data-v=clear]');
  }
  await click('[data-act=bstart]');
  await page.waitForFunction(()=>__game.state==='deploy' && !document.querySelector('#deployBtn').disabled);
  assert.deepEqual(await page.evaluate(()=>[__game.match.drop.phase,__game.match.soldiers.length,__game.match.vehicles.length]),['waiting',8,0]);
  await page.waitForFunction(()=>document.getElementById('depShop').textContent.includes('300'));
  await shot('deploy');
  await click('#depShop');
  await shot('shop');
  const id=await page.evaluate(()=>__game.match.shop.offers().find(o=>!o.owned && o.price===180).id);
  await click('[data-pick="'+id+'"]');
  await click('[data-go=equip]');
  assert.equal(await page.evaluate(()=>__game.match.shop.credits),120);
  await click('[data-go=upgrade]');
  assert.deepEqual(await page.evaluate(()=>[__game.match.shop.credits,__game.match.shop.level]),[0,1]);
  await shot('upgraded');
  await click('[data-go=back]');
  await click('#deployBtn');
  await page.waitForFunction(()=>__game.match?.drop?.phase==='aboard' && __game.match.drop.time>.23);
  assert.equal(await page.evaluate(()=>__game.match.player.slots[0].def.id),id);
  await shot('deck');
  if(touch)await click('.t-jump');else await page.keyboard.press('Space');
  await page.waitForFunction(()=>__game.match.drop.phase==='gliding');
  assert.ok(await page.evaluate(()=>__game.match.drop.player.depart<4),'Jump input was not handled');
  await page.waitForFunction(()=>__game.match.drop.player.progress>.08);
  await shot('jump');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(()=>__game.match.drop.player.progress>.39);
  await page.keyboard.up('KeyD');
  await shot('glide');
  if(!touch)assert.ok(await page.evaluate(()=>__game.match.drop.player.start.distanceTo(__game.match.drop.player.target)>1),'Steering had no effect');
  await page.waitForFunction(()=>__game.match.drop.phase==='landed'&&__game.match.time>.25);
  await shot('landing');
  if(touch) { await click('.t-morebtn'); await click('.t-m-shop'); }
  else await page.keyboard.press('9');
  await page.waitForFunction(()=>document.querySelector('#matchShop').open && __game.state==='paused');
  await shot('reopen');
  await click('[data-go=back]');
  await page.waitForFunction(()=>__game.state==='playing'&&!__game.match.shopping);
  if(!touch){
    // Re-enter the game on a ground map and exercise purchases after spawning.
    await page.goto(base+'play.html?field=ironwood&webgl&nowarm');
    await page.waitForFunction(()=>window.__game?.camp&&__game.bootMs>0&&__game.ui.modalOpen);
    await click('[data-act=bstart]');
    await page.waitForFunction(()=>__game.state==='deploy' && !document.querySelector('#deployBtn').disabled);
    assert.deepEqual(await page.evaluate(()=>[__game.match.battle.mode,__game.match.shop.credits]),['conquest',300]);
    await click('#deployBtn');
    await page.waitForFunction(()=>__game.state==='playing');
    await page.keyboard.press('9');
    await page.waitForFunction(()=>document.querySelector('#matchShop').open);
    await click('[data-pick="'+id+'"]');
    await click('[data-go=equip]');
    await click('[data-go=upgrade]');
    await click('[data-go=back]');
    assert.deepEqual(await page.evaluate(()=>[__game.state,__game.match.player.slots[0].def.id,__game.match.shop.level]),['playing',id,1]);
    await shot('ground');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS');
} catch(error) {
  if(page)await page.screenshot({path:dir+'/failure.jpg',quality:88}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await server?.close();
}
