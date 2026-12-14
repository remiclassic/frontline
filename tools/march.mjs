import { strict as assert } from 'node:assert';
import { createServer, preview } from 'vite';
import { chromium } from 'playwright-core';

const config={host:'127.0.0.1',port:5597};
const production=process.argv.includes('--production');
const server=production?await preview({preview:config}):await createServer({server:{...config,hmr:false,watch:null},logLevel:'error'});
if(!production)await server.listen();
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300));});
  await page.addInitScript(()=>localStorage.setItem('frontline.settings.v1',JSON.stringify({quality:'low',autoQuality:false})));
  await page.goto(server.resolvedUrls.local[0]+'play.html?webgl&nowarm&notouch');
  const action=id=>page.locator('[data-camp="'+id+'"]');
  await action('march-play').waitFor().catch(async err=>{
    console.error(await page.evaluate(()=>document.body.innerText.slice(0,500)));
    throw err;
  });
  const snap=name=>page.screenshot({path:'node_modules/.march-check/'+name+'.jpg',quality:85});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    const photo=new Image();
    photo.src='./fields/titans-reach.jpg';
    await photo.decode();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await snap('brief');
  await page.setViewportSize({width:844,height:390});
  await snap('compact');
  await page.setViewportSize({width:1280,height:720});
  await action('all-modes').click();
  await action('march-menu').click();
  await action('march-role:medic').click();
  assert.equal(await action('march-role:medic').getAttribute('aria-pressed'),'true');
  await action('march-play').click();
  await page.waitForFunction(()=>window.__game.state==='playing');
  const result=await page.evaluate(()=>{
    const m=window.__game.match;
    return [m.battle.flagship,m.player.cls,m.player.team,m.squad.length,m.duration];
  });
  console.log(result);
  assert.deepEqual(result,[true,'medic',0,3,900]);
  await snap('opening');
  await page.evaluate(()=>{
    const m=window.__game.match;
    const a=m.objectives[0];
    m.player.pos.set(a.def.x,m.terrain.heightAt(a.def.x,a.def.z),a.def.z);
  });
  await page.locator('#sectorChoice[open]').waitFor();
  await page.evaluate(async()=>{
    const art=new Image();
    art.src=getComputedStyle(document.querySelector('#sectorChoice')).getPropertyValue('--heroes').split('"')[1];
    await art.decode();
    await Promise.all(document.querySelector('#sectorChoice').getAnimations({subtree:true}).map(a=>a.finished));
  });
  await snap('reward');
  for(const [width,height] of [[844,390],[390,844],[1280,720]]){
    await page.setViewportSize({width,height});
    const overflow=await page.locator('#sectorChoice').evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
    console.log('Upgrade overflow',width,height,overflow);
    if(width!==1280)await snap('reward-'+width);
  }
  await page.keyboard.press('2');
  await page.waitForFunction(()=>window.__game.match.rewards.ranks.Commander===1);
  // Skip the intervening sectors to exercise the last stand and replay flow.
  await page.evaluate(()=>{
    const m=window.__game.match;
    const g=m.objectives.at(-1);
    for(const o of m.objectives){o.owner=0;o.control=-1;}
    m.player.pos.set(g.def.x,m.terrain.heightAt(g.def.x,g.def.z),g.def.z);
    m.ev.emit('capture',{obj:g,team:0});
    m.mode.tick(m,24);
  });
  await page.locator('[data-act=again]:visible').first().waitFor();
  assert.equal(await page.evaluate(()=>window.__game.match.winner),0);
  await snap('victory');
  await page.locator('[data-act=again]:visible').first().click();
  await page.waitForFunction(()=>window.__game.state==='playing');
  assert.deepEqual(await page.evaluate(()=>{
    const m=window.__game.match;
    return [m.player.cls,m.squad.length,m.rewards.ranks.Commander,m.objectives[0].owner];
  }),['medic',3,0,-1]);
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
