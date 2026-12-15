// Run with node tools/arsenal.mjs [--touch] using an isolated Chrome profile.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/node_modules/.phase8-tools']}));
const touch=process.argv.includes('--touch');
const server=await createServer({cacheDir:'node_modules/.vite-arsenal'+(touch?'mob':''),server:{port:touch?5519:5518,host:'127.0.0.1',watch:null,hmr:false},logLevel:'error'});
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
  await page.screenshot({path:'node_modules/.arsenal-'+(touch?'touch-':'')+name+'.jpg',quality:90});
  console.log(name);
};
const family=f=>page.locator('select[data-rack-family]:visible').selectOption(f);
const choose=cmd=>click('[data-camp="fit:rack-'+cmd+'"]');
try{
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',dynRes:false}));
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
  });
  await page.goto(server.resolvedUrls.local[0]+'play.html?camp&nowarm&webgl&'+(touch?'touch':'notouch'));
  await page.waitForFunction(()=>window.__game?.camp&&__game.state==='menu'&&__game.bootMs>0);
  if(touch){await click('[data-camp=quick]');await click('[data-camp=armory]');}else await page.keyboard.press('i');
  await page.waitForSelector('.arsenal');
  await snap('first');
  assert.equal(await page.locator('select[data-rack-family] option').count(),13);
  await family('launcher');
  await choose('item-starfall');
  await choose('equip');
  await snap('launcher');
  await choose('slot-secondary');
  await choose('item-silverclaw');
  await choose('equip');
  await choose('slot-melee');
  await choose('item-sabre');
  await choose('equip');
  await snap('melee');
  await family('hunt');
  await choose('item-stormwing');
  await choose('equip');
  await snap('hunt');
  const kit=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('frontline.kit.v1.'+__game.choice.cls)));
  console.log(await kit());
  assert.equal(await kit(),'standard.starfall.silverclaw.stormwing.sabre');
  if(touch){
    await page.setViewportSize({width:740,height:360});
    await snap('narrow');
    await family('assault');
    await choose('item-vanguard');
    await choose('equip');
    await snap('narrow2');
    assert.equal(await kit(),'standard.vanguard.silverclaw.stormwing.sabre');
  }else{
    await page.keyboard.press('Escape');
    await page.keyboard.press('i');
    await page.waitForSelector('[data-camp="fit:rack-item-starfall"][aria-pressed=true]');
    await page.keyboard.press('Escape');
    await page.evaluate(()=>__game.startMatch(false));
    await page.waitForFunction(()=>__game.state==='deploy');
    await click('#kitOpen');
    await snap('kits');
    await click('[data-act=arsenal]');
    await family('shotgun');
    await click('[data-act=rack][data-v="item-thunderbark"]');
    await click('[data-act=rack][data-v="equip"]');
    await snap('deploy');
    assert.equal(await kit(),'standard.thunderbark.silverclaw.stormwing.sabre');
    await click('[data-act=close]');
    await click('#deployBtn');
    await page.waitForFunction(()=>__game.state==='playing');
    const weapon=()=>page.evaluate(()=>__game.match.player.slot.def.id);
    console.log('playing',await weapon());
    assert.equal(await weapon(),'thunderbark');
    await snap('ingame');
    await page.keyboard.press('2');
    await page.waitForFunction(()=>__game.match.player.slot.def.id==='silverclaw');
    const meleeKey=await page.evaluate(()=>__game.match.player.slots.findIndex(s=>s.def.id==='sabre')+1);
    assert.ok(meleeKey===4||meleeKey===5);
    await page.keyboard.press(String(meleeKey));
    await page.waitForFunction(()=>__game.match.player.slot.def.id==='sabre');
    await snap('ingame-melee');
    await page.evaluate(()=>__game.quit());
    await page.waitForFunction(()=>__game.state==='menu');
    await page.evaluate(()=>__game.openHunts());
    await click('.huntWeapon');
    await page.waitForSelector('.rack-items [data-v="item-stormwing"][aria-pressed=true]');
    await click('[data-act=rack-back]');
    await snap('contract');
    await click('[data-act=hunt-start]');
    await page.waitForFunction(()=>__game.state==='playing');
    assert.equal(await weapon(),'stormwing');
    await snap('ingame-hunt');
  }
  assert.deepEqual(errors,[]);
} catch(e){await snap('error');console.log(page.url(),(await page.locator('body').innerText()).slice(-550));throw e}
finally{await browser.close();await server.close()}
