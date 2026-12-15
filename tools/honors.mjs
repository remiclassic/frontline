// node tools/honors.mjs [--arena] [--touch] [--webgl]
// Disposable Chrome profile. Seed the performances, then use each mode's verdict.
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const touch=process.argv.includes('--touch');
const server=await createServer({cacheDir:'node_modules/.vite-honors'+(touch?'-touch':''),logLevel:'error',
  server:{host:'127.0.0.1',port:5387,watch:null,hmr:false}});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,
    viewport:touch?{width:844,height:390}:{width:1366,height:768}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{
    if(m.type()==='error'||/validationerror|shader_error|context_lost/i.test(m.text()))errors.push(m.text().slice(0,400));
  });
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',
    JSON.stringify({quality:'low',autoQuality:false,dynRes:false})));
  const boot=async mode=>{
    const flags='&debug&nowarm&'+(touch?'touch':'notouch')+(process.argv.includes('--webgl')?'&webgl':'');
    await page.goto(server.resolvedUrls.local[0]+'play.html?'+mode+flags);
    await page.waitForFunction(()=>window.__game?.bootMs>0);
  };
  const click=sel=>touch?page.locator(sel).tap():page.locator(sel).click();
  const stage=page.locator('#vip-stage');
  const lineup=async()=>{
    await stage.locator('.vip-continue').waitFor();
    assert.ok(await page.evaluate(()=>!!__game.honors.stage));
    assert.equal(await page.locator('#touch.show').count(),0);
    const winners=stage.locator('.vip-winner:visible');
    const moves=await winners.locator('em').allTextContents();
    assert.ok(moves.length>0&&moves.length<=3);
    assert.equal(new Set(moves).size,moves.length);
    return winners.allTextContents();
  };
  const clean=async()=>{
    assert.ok(await page.evaluate(()=>!__game.honors.stage));
    assert.equal(await page.locator('#vip-stage,.vip-replay').count(),0);
    assert.deepEqual(errors,[]);
  };

  await boot('map=valley');
  await page.evaluate(()=>{
    const g=__game;
    g.career.setLook('celebration','wave');
    g.startMatch(false,false,{...g.battle,teamSize:8,mode:'conquest',map:'valley',events:false});
    g.deploy();
    g.debug.skip(2);
    const m=g.match,[a,b]=m.teams[m.player.team].filter(s=>s.ai&&s.spawnCount);
    Object.assign(m.player,{captures:5,score:1050});
    Object.assign(a,{revives:4,score:540});
    Object.assign(b,{kills:7,score:700});
    m.tickets[1-m.player.team]=0;
    m.update(.05);
    g.endT=.01;
  });
  const first=await lineup();
  assert.equal(first.length,3);
  assert.equal(await stage.locator('.vip-lead span').textContent(),'5 captures');
  assert.equal(await stage.locator('.vip-lead em').textContent(),'Royal wave');
  await page.keyboard.press('Escape');
  await stage.waitFor({state:'hidden'});
  await page.locator('#results.show #resSb').waitFor();
  await click('.vip-replay');
  assert.deepEqual(await lineup(),first);
  assert.equal(await page.evaluate(()=>__game.settings.stats.matches),1);
  await click('.vip-continue');
  await click('#results [data-act=again]');
  await page.waitForFunction(()=>__game.state==='deploy'&&!__game.match.over);
  await clean();

  await page.evaluate(()=>{
    const g=__game;
    g.quit();
    g.startZombies('normal');
    const m=g.match;
    Object.assign(m.squad[1],{kills:12,score:1200});
    m.kill(m.player);
    m.update(.05);
    g.endT=.01;
  });
  assert.match((await lineup()).join(' '),/12 undead slain/);
  await click('.vip-continue');
  await click('#results.hnReport [data-act=menu]');
  await page.waitForFunction(()=>__game.state==='menu');
  await clean();

  if(process.argv.includes('--arena')){
    await boot('arena');
    await click('[data-arena=watch]');
    await page.evaluate(()=>{
      const m=__game.camp.arena.match;
      m.phase='fight';
      m.score[0]=1;
      for(const f of m.fighters)if(f.team===1)f.hp=0;
      m.fighters[0].kos=5;
    });
    assert.match((await lineup()).join(' '),/5 knockouts/);
    await page.evaluate(()=>__game.honors.tick(9));
    await click('.ar-final [data-arena=watch]');
    await page.waitForFunction(()=>__game.camp.arena.match.phase==='ready');
    await clean();
    await page.evaluate(()=>{
      const m=__game.camp.arena.match;
      m.phase='fight';
      m.score[1]=1;
      m.time=.001;
      m.fighters[0].hp=50;
    });
    assert.match((await lineup()).join(' '),/100 HP at the bell/);
    await click('.vip-continue');
    await click('.ar-final [data-arena=rack]');
    await clean();
  }
  console.log('Round honors passed',await page.evaluate(()=>__game.gr.backend));
} finally {
  await browser?.close();
  await server.close();
}
