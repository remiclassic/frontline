// Local smoke test. Exercise the War Table, kit, HUD, a real wave and both
// verdicts in a fresh browser profile, skipping quiet time between waves.
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const mobile=process.argv.includes('--touch');
const dir='node_modules/.hollow-check/'+(mobile?'touch':'desktop');
mkdirSync(dir,{recursive:true});
const server=await createServer({cacheDir:dir+'/vite',server:{port:5798+Number(mobile),host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
  page.setDefaultTimeout(95000);
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false,dynRes:false})));
  const snap=async name=>{
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:92});
    console.log(name,await page.evaluate(()=>[__game.state,__game.match?.time,__game.match?.zombies?.phase]));
  };
  const click=selector=>mobile?page.locator(selector).first().tap():page.locator(selector).first().click();
  await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&nowarm&'+(mobile?'touch&zombies':'notouch'));
  await page.waitForFunction(()=>window.__game?.state==='menu');
  console.log('booted');
  if(!mobile){
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-camp="modal:zombies"]');
    await snap('table');
    await click('[data-camp="modal:zombies"]');
  }
  await page.waitForSelector('[data-act=night-play]');
  await snap('setup');
  await click('[data-act=night-level][data-v=nightmare]');
  await click('[data-act=night-play]');
  await page.waitForFunction(()=>__game.state==='playing'&&!!__game.match?.player.spawnCount);
  assert.equal(await page.evaluate(()=>__game.match.zombies.difficulty),'nightmare');
  await page.evaluate(()=>{const m=__game.match;while(m.time<9)m.update(.04)});
  await page.waitForFunction(()=>__game.match.time>9.1);
  await snap('wave');
  if (!mobile) {
    await page.keyboard.press('v');
    await page.mouse.down();
    await page.waitForFunction(()=>__game.match.player.slot.ammo<30);
    await page.mouse.up();
    await page.evaluate(()=>{const m=__game.match;while(m.time<11)m.update(.04)});
    await page.waitForFunction(()=>__game.match.time>11.1);
    await snap('close');
    await page.keyboard.press('v');
  }
  const clear=()=>page.evaluate(()=>{
    const m=__game.match, n=m.zombies;
    for(let i=0;i<1400 && n.phase!=='escape';i++){
      m.update(.05);
      for(const e of m.teams[1])if(e.state==='alive')m.damage(e,999,m.player);
      if(n.phase==='break')break;
    }
    return n.phase;
  });
  assert.equal(await clear(),'break');
  await page.waitForFunction(()=>document.querySelector('#hollowHud')?.textContent.includes('clear'));
  await snap('blessings');
  await page.evaluate(()=>{
    const m=__game.match;
    if(!m.zombies.gifts.length)throw Error('No blessing placed');
    m.player.pos.copy(m.zombies.gifts[0].pos);m.update(.05);
    if(!m.zombies.shield && !m.zombies.flare)throw Error('No blessing granted');
  });
  if(!mobile) {
    await page.evaluate(()=>{
      const m=__game.match;
      m.kill(m.player);m.update(.05);
    });
    await page.waitForSelector('#results.show [data-act=again]');
    await snap('defeat');
    await click('#results [data-act=again]');
    await page.waitForFunction(()=>__game.state==='playing'&&!__game.match.over);
    assert.equal(await clear(),'break');
  }
  for(let i=2;i<=5;i++){
    await page.evaluate(()=>{__game.match.zombies.timer=0});
    assert.equal(await clear(),i===5?'escape':'break');
  }
  await page.evaluate(()=>{const g=__game,p=g.match.player,e=g.match.zombies.exit;
    p.pos.copy(e);p.pos.z+=4;g.pc.yaw=p.yaw=0;});
  await page.waitForFunction(()=>__game.match.zombies.progress>.02);
  await snap('gate');
  await page.evaluate(()=>{const m=__game.match;for(let i=0;i<100&&!m.over;i++)m.update(.05)});
  await page.waitForSelector('#results.show [data-act=menu]');
  assert.equal(await page.evaluate(()=>__game.match.winner),0);
  await snap('victory');
  await click('#results [data-act=menu]');
  await page.waitForFunction(()=>__game.state==='menu'&&!__game.match);
  assert.deepEqual(errors,[]);
} finally {await browser?.close();await server.close()}
