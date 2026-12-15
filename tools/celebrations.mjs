// node tools/celebrations.mjs [--webgl] [--url=https://remiclassic.github.io/frontline/]
// Run in a fresh profile. Only this test profile earns or spends Laurels.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const live=process.argv.find(arg=>arg.startsWith('--url='))?.slice(6);
const out='node_modules/.celebration-check/'+(live?'live/':'');
mkdirSync(out,{recursive:true});
const server=live?null:await createServer({cacheDir:'node_modules/.vite-celebrations',
  server:{host:'127.0.0.1',port:5389,watch:null,hmr:false},logLevel:'error'});
let browser,page;
try {
  await server?.listen();
  const url=new URL('play.html',live??server.resolvedUrls.local[0]);
  url.search='camp&debug&nowarm&notouch'+(process.argv.includes('--webgl')?'&webgl':'');
  if(live)url.searchParams.set('check',Date.now());
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const desktop={width:1366,height:768};
  page=await browser.newPage({viewport:desktop,hasTouch:true});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{
    if(m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text()))errors.push(m.text().slice(0,400));
  });
  await page.addInitScript(()=>{
    localStorage.setItem('frontline.warcamp.arrival.v1','1');
    localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'medium',autoQuality:false,dynRes:false}));
  });
  const ready=()=>page.waitForFunction(()=>window.__game?.bootMs>0&&!!__game.camp);
  const panel=id=>page.locator('#wc-panel[data-page="'+id+'"]').waitFor();
  const button=id=>page.locator('#wc-panel [data-camp="'+id+'"]:visible').first();
  const state=()=>page.evaluate(()=>{
    const c=__game.career;
    return {fox:c.celebrationFor('fox'),rabbit:c.celebrationFor('rabbit'),owned:c.ownsCelebration('rabbit-heart'),laurels:c.laurels};
  });
  const snap=async name=>{
    if(name==='podium')await page.waitForFunction(()=>__game.honors.stage?.elapsed>=2.55);
    else await page.waitForFunction(()=>{
      const stage=__game.camp.fitting.stage;
      return stage?.gesture==='rabbit-heart'&&stage.elapsed%4.1>=2.55;
    });
    await page.screenshot({path:out+name+'.png'});
    console.log(name,await page.evaluate(()=>__game.gr.backend));
  };

  await page.goto(url.href);
  await ready();
  await page.evaluate(()=>__game.career.data.totals.matches=1);
  const initial=await state();
  assert.equal(initial.laurels,100);
  assert.equal(initial.owned,false);
  await page.keyboard.press('b');
  await panel('barracks');
  await button('celebrations').click();
  await panel('celebrations');
  await button('fit:class-medic').click();
  await button('fit:move-rabbit-heart').click();
  assert.equal(await page.locator('#wc-model-name').textContent(),'Heart Hop');
  await page.waitForFunction(()=>__game.camp.fitting.stage?.elapsed>.6);
  await button('fit:replay').click();
  assert.ok(await page.evaluate(()=>__game.camp.fitting.stage.elapsed<.6));
  await snap('desktop');
  assert.deepEqual(await state(),initial);
  await button('fit:unlock').click();
  assert.deepEqual(await state(),{...initial,owned:true,laurels:0});
  await button('fit:wear').click();
  const equipped={...initial,rabbit:'rabbit-heart',owned:true,laurels:0};
  assert.deepEqual(await state(),equipped);
  await page.reload();
  await ready();
  assert.deepEqual(await state(),equipped);

  await page.setViewportSize({width:390,height:844});
  url.searchParams.delete('notouch');
  url.searchParams.set('touch','');
  await page.goto(url.href);
  await ready();
  await page.keyboard.press('q');
  await panel('quick');
  await button('celebrations').tap();
  await panel('celebrations');
  await button('fit:class-medic').tap();
  assert.equal(await button('fit:move-rabbit-heart').getAttribute('aria-pressed'),'true');
  await button('fit:replay').tap();
  await snap('portrait');
  assert.deepEqual(await state(),equipped);

  // Accelerate a real conquest verdict with the medic on the center plinth.
  await page.setViewportSize(desktop);
  await page.evaluate(()=>{
    const g=__game;
    g.choice.cls='medic';
    g.startMatch(false,false,{...g.battle,mode:'conquest',map:'valley',teamSize:8,events:false});
    g.deploy();
    g.debug.skip(2);
    const m=g.match;
    Object.assign(m.player,{captures:5,score:1050});
    m.tickets[1-m.player.team]=0;
    m.update(.05);
    g.endT=.01;
  });
  const lead=page.locator('#vip-stage .vip-lead');
  await lead.waitFor();
  assert.match(await lead.locator('b').textContent(),/You/);
  assert.equal(await lead.locator('em').textContent(),'Heart Hop');
  await snap('podium');
  assert.deepEqual(errors,[]);
  console.log('Celebration preview, purchase, persistence and podium passed',out);
} catch(error) {
  await page?.screenshot({path:out+'failure.png'}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await server?.close();
}
